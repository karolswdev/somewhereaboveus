import * as T from 'three'
import {type World,type Pt} from '../world'
import {pigmentMap} from '../materials/pigment'
import {diamondSky,guide} from '../materials/celestial'
import {Landscape,step,folds} from './exteriorKit'
import {ring} from './interiorForms'

const {sin,cos,hypot,PI,abs}=Math
const R=17
const meadows=(x:number,z:number)=>{
  const r=hypot(x,z)
  return step(16.6,12.7,r)*(.79+.67*folds(x*1.41,z*1.75)+.32*sin(x*.53-z*.46)
    +1.31*Math.exp(-((x+4)**2+(z+7)**2)*.054))
}
const deck=(z:number)=>13.2*T.MathUtils.clamp((z-16.5)/28.5,0,1)
const bridge=(x:number,z:number)=>z>=15.8&&z<=51&&abs(x)<(z>=44.7?2.54:1.52)
export const inVoid=(x:number,z:number)=>hypot(x,z)>16.74&&!bridge(x,z)

// Project the pigment along all three axes. Bands wrap the equator and
// the ocean planets retain small islands even when viewed from behind.
function sphereMaterial(w:World,style:number){
  return new T.ShaderMaterial({
    // Dream Resonance: each world's rim of air glows with the note.
    uniforms:{tex:{value:pigmentMap},style:{value:style},tm:w.u.tm,bloom:w.resonance.bloom},
    vertexShader:`varying vec3 q,n,v;void main(){
      q=position;
      n=normalMatrix*normal;
      vec4 p=modelViewMatrix*vec4(position,1.);
      v=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader:`varying vec3 q,n,v;
      uniform sampler2D tex;uniform float style,tm,bloom;
      vec3 field(vec3 p){
        vec3 a=abs(normalize(q));a*=a;a*=a;a/=dot(a,vec3(1));
        return a.x*texture2D(tex,p.yz).rag+a.y*texture2D(tex,p.xz).rag+a.z*texture2D(tex,p.xy).rag;
      }
      void main(){
        vec3 u=normalize(q),N=normalize(n),V=normalize(v);
        vec3 field1=field(u*.76),grain=field(u*3.13);
        float terrain=field1.r+.32*(grain.r-.5);
        vec3 water=vec3(.018,.064,.37)*(.48+.92*grain.g);
        vec3 land=mix(vec3(.065,.14,.098),vec3(.35,.34,.19),smoothstep(.42,.85,terrain));
        vec3 col=mix(water,land,smoothstep(.55,.565,terrain));
        col=mix(col,vec3(.7,.74,.92),smoothstep(.57,.81,field(u*1.1+vec3(.03*tm,1.,2.)).r+.13*(grain.b-.5)));
        vec3 aura=vec3(.115,.19,.66);
        if(style>0.5){
          col=style<1.5?vec3(.89,.132,.066):vec3(.019,.48,.142);
          col*=.67+field1.r*.57+.12*sin(63.*u.y+5.*grain.r);
          aura=style<1.5?vec3(1.,.28,.21):vec3(.06,.68,.26);
        }
        float edge=pow(1.-clamp(dot(N,V),0.,1.),2.9);
        vec3 L=normalize(mat3(viewMatrix)*vec3(-.72,.47,.45));
        float illumination=.11+1.23*max(.0,dot(N,L));
        gl_FragColor=vec4(col*illumination+aura*edge*(.93+1.7*bloom)+.17*pow(max(0.,dot(N,normalize(L+V))),42.),1.);
      }`
  })
}
function satellites(w:World){
  const skin=new T.SphereGeometry(1,60,44)
  const bead=new T.SphereGeometry(1,14,10)
  const materials=[0,1,2].map(i=>sphereMaterial(w,i))
  const orbits=[
    [-15,12.6,-9,2.95,0],[14,12.8,-7,2.84,1],
    [-17,-10,7,2.74,1],[17,-10,6,2.58,2],
    [-5,-21,14,3.01,0],[9,-22,14,2.43,1],
    [-26,17,26,2.02,2],[30,5.25,24,3.16,0]
  ]
  for(const [i,[x,y,z,r,kind]] of orbits.entries()){
    const orb=w.mesh(skin,materials[kind])
    w.orbits.push(orb)
    orb.name='Satellite '+i;orb.userData.live=true;orb.castShadow=false
    orb.scale.setScalar(r)
    orb.rotation.z=i===1?-.86:.45
    if(kind===1){
      const disk=new T.Mesh(new T.RingGeometry(1.13,1.76,128),new T.ShaderMaterial({
        side:T.DoubleSide,transparent:true,depthWrite:false,
        vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`varying vec2 p;void main(){
          float t=(length(p)-1.13)/.63;
          float bands=.44+.28*cos(t*22.)+.16*sin(t*92.)+.12*cos(t*134.);
          gl_FragColor=vec4(1.,.41,.32,(.33+.67*bands)*(1.-smoothstep(.86,1.,t))*smoothstep(0.,.09,t));
        }`
      }))
      disk.rotation.x=PI*.5-.16
      orb.add(disk)
    }
    if(kind===2||i===1){
      for(let j=0;j<21;j++){
        const a=2.39996*j,h=(j+.5)/10.5-1,d=Math.sqrt(1-h*h)
        const tint=['#ef4e86','#87d5ff','#e296ee','#594db3'][j%4]
        const spore=new T.Mesh(bead,new T.MeshStandardMaterial({color:tint,emissive:tint,emissiveIntensity:.31,metalness:.39,roughness:.19}))
        spore.scale.setScalar(.05+.073*w.rand());spore.position.set(sin(a)*d,h,cos(a)*d)
        orb.add(spore)
      }
    }
    const glow=w.glow(['#546fff','#ee4930','#2cea9c'][kind],x,y,z,r*4,.135)
    w.tick(t=>{
      const a=t*(i%2?.0083:-.0072)
      orb.position.set(x*cos(a)-z*sin(a),y+.77*sin(t*.097+i),z*cos(a)+x*sin(a))
      orb.rotation.y=t*.024
      glow.position.copy(orb.position)
    })
  }
}
function island(w:World){
  const skin=new T.RingGeometry(.001,R,196,84).rotateX(-PI*.5)
  const p=skin.attributes.position
  for(let i=0;i<p.count;i++)p.setY(i,meadows(p.getX(i),p.getZ(i)))
  skin.computeVertexNormals()
  const grass=w.mat('#779f44','grass',.068)
  w.mesh(skin,grass)
  const profile=[]
  for(let j=0;j<=60;j++){
    const u=j/60
    profile.push(new T.Vector2(R*Math.sqrt(u),-7.7*(1-u)**.47))
  }
  const bowl=new T.LatheGeometry(profile,180)
  const sea=new T.MeshStandardMaterial({color:'#19267f',roughness:.41,emissive:'#131a56',emissiveIntensity:.88})
  sea.onBeforeCompile=s=>{
    s.uniforms.grain={value:pigmentMap}
    s.vertexShader='varying vec3 ocean;\n'+s.vertexShader.replace('#include <project_vertex>','ocean=position;\n#include <project_vertex>')
    s.fragmentShader='uniform sampler2D grain;varying vec3 ocean;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float cloud=texture2D(grain,ocean.xz*.19).r*.71+.29*texture2D(grain,ocean.xz*.61).r;
      outgoingLight+=vec3(.23,.17,.56)*smoothstep(.59,.87,cloud)+vec3(.025,.35,.27)*exp(3.12*ocean.y);
      #include <opaque_fragment>`)
  }
  w.mesh(bowl,sea)
  ring(w,w.mat('#83ffbe','flat',.35),0,-.041,0,R-.025,.056)
  const haze=new T.Mesh(new T.TorusGeometry(R,.69,28,192),new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec3 v;void main(){v=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;void main(){gl_FragColor=vec4(.19,1.,.49,.128*pow(abs(normalize(v).z),4.));}`
  }))
  haze.rotation.x=PI/2;w.scene.add(haze)
}
function miniatures(w:World){
  const l=new Landscape(w)
  const gold=w.mat('#ffd99d','metal',.34)
  const rose=w.mat('#ff85bf','ceramic',.44),cream=w.mat('#ffdcec','plaster',.19)
  for(const [i,[x,z,h]] of [[-8,-9,3.15],[6,-8,3.76],[11,1,4.2],[-6,8,2.7],[-2,-3,2.51],[7,4,1.76],[-12,1,1.61],[3,10,1.13],[-5,-12,1.27],[8,-3,1.31],[-6,3,.8],[5,-1,1.2]].entries()){
    const y=meadows(x,z),s=h*.31
    const gem=w.mat(['#ff497e','#ff9965','#ff669e','#a18bff'][i%4],'flat',.98)
    w.cyl(rose,x,y-.12,z,s,s*1.29,.61,36)
    ring(w,gold,x,y+.205,z,s*.82,.056)
    if(i%4===0){
      w.box(cream,x,y+h*.5,z,s*.51,h,s*.47)
      w.box(gem,x,y+h*.52,z+s*.24,s*.158,h*.94,.032)
    }else if(i%4===3){
      l.lathe(rose,x,y,z,s,h,[[.9,0],[.85,.13],[.44,.24],[.14,.42],[.046,.76],[.02,.98]])
      w.ball(gem,x,y+h,z,.103)
    }else{
      for(const j of [-1,0,1]){
        const a=h*(1-abs(j)*.41)
        w.cyl(cream,x+s*.47*j,y+.31*a,z,s*.124,s*.21,.65*a,9)
        w.cyl(j?rose:gem,x+s*.47*j,y+.816*a,z,.009,s*.147,.42*a,9)
        w.ball(gold,x+s*.47*j,y+a,z,.058)
      }
    }
    w.glow('#ff639f',x,y+h*.63,z,h*.97,.32)
    // Collision tests the eye (1.67 m above the feet), so each volume here
    // reaches that far above the thing it guards; a floater still clears it.
    w.round(x,z,s*.88,-10,y+h+1.8)
  }
  for(const [x,z,r] of [[-8,-3,1.61],[4,6,1.85],[-3,12,1.1],[10,-5,1.4],[-11,5,1.11],[3,-7,1.29]]){
    const y=meadows(x,z)+.37
    w.cyl(cream,x,y-.5,z,r,r*.75,.94,48)
    ring(w,rose,x,y,z,r,.082)
    w.water(x,y,z,r*2,r*2,'#4457dc',true)
    w.round(x,z,r,-5,y+1.9)
  }
  for(let i=0;i<36;i++){
    const a=2.4*i,r=5+10*w.rand(),x=sin(a)*r,z=cos(a)*r,y=meadows(x,z)
    if(abs(x)<2||abs(z)<1.86||w.walls.some(([u,v,d])=>hypot(u-x,v-z)<d+1.11))continue
    const h=1.27+w.rand()*1.65
    l.pine(x,y-.16,z,h,.92)
    w.round(x,z,.15,-4,y+h+1.7)
  }
  // Low groves shelter the spires. Break up the scale with crowns, tiny
  // colonnaded villages and deep shadow under the canopy.
  for(const [x,z,r] of [[-11,6,1],[-3,9,.75],[6,9,1.15],[-7,-1,.88],[10,-6,1],[3,-10,.91],[-12,-6,.94],[12,4,.86]]){
    const base=meadows(x,z)
    w.cyl('#372633',x,base+.72*r,z,.071*r,.15*r,1.85*r,9)
    for(let i=0;i<32;i++){
      const a=i*2.4,v=w.rand(),u=.87*Math.sqrt(v)
      const g=new T.IcosahedronGeometry(r*(.28+.28*w.rand()),1)
      w.mesh(g,['#305331','#54863b','#355936','#43602d'][i%4],x+cos(a)*r*u,base+r*(2.61-v*1.14+w.rand()*.49),z+sin(a)*r*u)
    }
    // The crown hangs from knee to well overhead: the whole grove is solid.
    w.round(x,z,r*1.05,-4,base+3.6*r+1.7)
  }
  for(const [x,z] of [[-8.3,4.6],[6.4,-5.7],[9.1,7.3],[-4.5,-6.1],[-5,12]]){
    const y=meadows(x,z)
    for(let i=0;i<5;i++){
      const a=1.257*i,dx=x+cos(a)*.67,dz=z+sin(a)*.67
      w.cyl(i%2?rose:cream,dx,y+.11,dz,.37,.45,1.08,14)
      w.ball(i%2?gold:rose,dx,y+.64,dz,.38,.22,.38)
      for(let j=0;j<6;j++)w.cyl(gold,dx+.37*cos(j*1.047),y+.38,dz+.37*sin(j*1.047),.048,.053,.5,6)
    }
    w.round(x,z,1.04,-4,y+2.7)
  }
}
function crossing(w:World){
  const stepStone=w.mat('#433762','metal',.14),thread=w.mat('#dfb2ff','flat',.92)
  // Dream Resonance: the rim, the gems and the stair's thread glow fuller.
  w.resonance.swell(1.2,thread,w.mat('#83ffbe','flat',.35),...['#ff497e','#ff9965','#ff669e','#a18bff'].map(c=>w.mat(c,'flat',.98)))
  const tile=w.mat('#242243','ceramic',.2)
  w.cyl(tile,0,12.94,47.78,3.13,2.6,.52,72)
  ring(w,thread,0,13.21,47.78,3.11,.018)
  for(let i=0;i<32;i++){
    const z=16.5+i*.9,y=deck(z),angle=-Math.atan((deck(z+.46)-deck(z-.46))/.92)
    const plate=w.cyl(i%3?tile:stepStone,0,y-.095,z,1.62,1.53,.174,48)
    plate.scale.z=.277;plate.rotation.x=angle
    for(const s of [-1,1]){
      const x=s*1.26
      w.ball(thread,x,y+.025,z,.054)
      if(i%5===1)w.glow('#c9cdff',x,y+.067,z,.62,.48)
    }
  }
  for(const s of [-1,1]){
    const path:Pt[]=[]
    for(let i=0;i<=28;i++)path.push([s*1.26,deck(16+i),16+i])
    w.tube(thread,path,.012,70)
  }
}
export function disc(w:World){
  w.light('#ffe6fa','#726396',1.22,'#fff0c8',2.24,[-18,13,9])
  w.sky('#030219','#010108',null,true)
  diamondSky(w,177,160)
  w.bounds=[-49,49,-49,55]
  w.floor=(x,z)=>bridge(x,z)?deck(z):meadows(x,z)
  w.voidAt=inVoid
  w.underpass=-8.25
  w.fov=46;w.start=[0,14.87,45];w.look=[0,-.8,0]
  const eye=(z:number):Pt=>[0,w.floor(0,z)+1.67,z]
  w.path=[w.start,eye(43),eye(39),eye(34),eye(28),eye(22),eye(17),eye(13),eye(7),eye(2),eye(-4),eye(-10),eye(-14.32)]
  w.gaze=w.path.map(([,,z])=>[0,1.8,z-16])
  w.gaze[0]=w.look
  island(w)
  crossing(w)
  miniatures(w)
  satellites(w)
  w.gate(w.prev,0,13.2,49.12,'#cd95e1',3.3,4.28,PI)
  w.gate(w.next,0,0,-14.32,'#ef917e',3.24,4.5)
  w.gate('apex',10.48,0,10.48,'#ec93d5',3.2,4.6,-PI*.75)
  w.gate('ritual',14.15,0,0,'#ffb170',3.2,4.6,-PI/2)
  w.gate('curtain',-14.12,0,0,'#83baee',3.21,4.7,PI/2)
  guide(w,[[-3.2,8.65,33],[-6,10,19],[2,5.7,11],[8,7.26,4],[12,7,-10],[21,8.7,-8]])
  w.sound('wind',0,7,18,.61);w.sound('hum',0,1,-2,.52)
}
