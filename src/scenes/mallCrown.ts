import * as T from 'three'
import type {World} from '../world'
import {crown,finish,travertine,gilt,brassTone,kit,motes,lightCone,starGlass} from '../materials/crown'
import {emergeGeometry} from '../materials/emergeAssets'
import {vestment} from '../materials/drapery'
import {pigmentMap} from '../materials/pigment'
import {journey} from '../journey'
import {beltSpeed} from '../rides'
import {pi,sides,robes,flat,pool} from './interiorForms'

const {sin,cos,atan2,hypot}=Math
const {damp,smoothstep,clamp,lerp}=T.MathUtils
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending} as const
const col=(c:string)=>({value:new T.Color(c)})

/** What the atrium is feeling. Every living surface reads from here. */
export type Atrium={
  /** 0 before the visitor enters, 1 once the room has drawn its first breath. */
  breath:{value:number}
  unfurl:{value:number}
  shaft:{value:number}
  dust:{value:number}
  /** Per-oculus awakening, keyed by the lens's Z. */
  lenses:Map<number,{radiance:{value:number},turn:{value:number},awake:number}>
  /** Share of the other realms already walked, 0..1. */
  memory:number
  /** Twin-disc harmonic convergence, 0..1, and where its shafts stand. */
  converge:{value:number}
  focus:{x:number,z:number,born:number}
}
export function atrium():Atrium{
  const others=['emerge','sanctum','organ','ritual','valley','pyramids','forest','cloud','spires','masks','apex','disc']
  return {breath:{value:1},unfurl:{value:1},shaft:{value:.4},dust:{value:1},lenses:new Map(),memory:journey.share(others),converge:{value:0},focus:{x:0,z:8,born:-100}}
}

// ---------------------------------------------------------------- structure

/** Fluted travertine piers, the rounded terracotta cornice, brass and
 * smoked-glass balustrades, and the warm coves that graze them. */
export function architecture(w:World){
  const stone=travertine(w),brass=gilt(w)
  const pier=kit(w,'Pier',stone,24),capital=kit(w,'PierBrass',brass,24,false)
  const band=kit(w,'FasciaBand',finish(w,'terracotta',{rough:.8,glow:.34}),28)
  const trim=kit(w,'FasciaTrim',brass,28,false)
  const post=kit(w,'RailBrass',brass,112,false)
  const pane=kit(w,'RailGlass',new T.MeshStandardMaterial({color:'#463657',transparent:true,opacity:.34,roughness:.06,
    metalness:.35,side:T.DoubleSide,depthWrite:false,emissive:'#231a3a',emissiveIntensity:.5}),112,false)
  const key=kit(w,'Keystone',stone,18,false)
  const cream='#f1e4cf',orange='#e67a2e'
  // Uplight washing the three visible faces of every pier.
  const graze=new T.ShaderMaterial({...additive,side:T.DoubleSide,uniforms:{tm:w.u.tm},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float tm;void main(){
      float across=1.-pow(abs(v.x*2.-1.),2.4);
      float rise=pow(1.-v.y,1.9)*smoothstep(0.,.05,v.y);
      gl_FragColor=vec4(1.,.66,.34,across*rise*.5);}`})
  const washes=new T.InstancedMesh(new T.PlaneGeometry(.6,2.9),graze,64)
  washes.count=0;washes.frustumCulled=false;washes.name='Pier uplight'
  w.scene.add(washes)
  const wash=(x:number,z:number,yaw:number)=>{
    washes.setMatrixAt(washes.count++,new T.Matrix4().makeRotationY(yaw).setPosition(x,1.95,z))
  }
  const slot=flat(w,'#ffd9a2',1.55)
  for(const s of sides){
    const x=s*9,face=s>0?pi:0
    for(let i=0;i<=9;i++){
      const z=-27+i*6
      pier(x,0,z,cream);capital(x,0,z,brassTone)
      wash(x-s*.352,z,-s*pi/2)
      for(const t of sides)wash(x,z+t*.382,t>0?0:pi)
      w.box(slot,x-s*.5,.012,z,.05,.02,.46).castShadow=false
    }
    // The rear gallery, behind the visitor on arrival, stands on the same
    // piers as the long sides, not on bare drums.
    for(const i of [0,1]){
      const px=s*(4.5+7*i)
      pier(px,0,31,cream,pi/2,[1,1.075,1]);capital(px,0,31,brassTone,pi/2,[1,1.075,1])
      wash(px,30.62,pi)
    }
    for(let i=0;i<9;i++){
      const z=6*(i-4)
      band(x,0,z,orange,face);trim(x,0,z,brassTone,face)
      key(x,11.76,z,cream,-s*pi/2,[1,1,1.86])
    }
    // Recessed ribbon cove under the cornice lip.
    w.box(flat(w,'#ffc88c',1.3),s*8.78,4.05,0,.075,.018,54).castShadow=false
    pool(w,'#ff9a52',s*8.5,.02,0,1.7,27.5,.1)
    for(let k=0;k<36;k++){
      const z=-27+.75+1.5*k
      post(s*8.94,5.2,z,brassTone,face);pane(s*8.94,5.2,z,'#ffffff',face)
    }
    // Rear rail to either side of the escalator landing; the front rail is continuous.
    for(let k=0;k<3;k++){
      const span=4.85/3,cx=s*(span*(k+.5))
      post(cx,5.2,-27.02,brassTone,-pi/2,[1,1,span/1.5]);pane(cx,5.2,-27.02,'#ffffff',-pi/2,[1,1,span/1.5])
    }
    post(s*8.445,5.2,-27.02,brassTone,-pi/2,[1,1,.74]);pane(s*8.445,5.2,-27.02,'#ffffff',-pi/2,[1,1,.74])
    for(let k=0;k<6;k++){
      const cx=s*(.75+1.5*k)
      post(cx,5.2,27.02,brassTone,pi/2);pane(cx,5.2,27.02,'#ffffff',pi/2)
    }
    // The cornice returns across both ends of the atrium.
    for(const end of sides){
      const turn=end<0?-pi/2:pi/2,z=end*27.26
      if(end>0){
        for(const cx of [1.5,4.5,7.5]){band(s*cx,0,z,orange,turn,[1,1,.5]);trim(s*cx,0,z,brassTone,turn,[1,1,.5])}
      }else{
        band(s*2.425,0,z,orange,turn,[1,1,4.85/6]);trim(s*2.425,0,z,brassTone,turn,[1,1,4.85/6])
        band(s*8.445,0,z,orange,turn,[1,1,1.11/6]);trim(s*8.445,0,z,brassTone,turn,[1,1,1.11/6])
      }
      w.box(flat(w,'#ffc88c',1.3),s*4.5,4.05,end*27.04,9,.018,.075).castShadow=false
    }
  }
  washes.instanceMatrix.needsUpdate=true
}

// ------------------------------------------------------------------ ceiling

const rows:[number,number,boolean][]=[[-36,-30,false],[-30,-24,false],[-24,-16,true],[-16,-10,false],[-10,-2,true],
  [-2,4,false],[4,12,true],[12,18,false],[18,26,true],[26,32,false],[32,36,false]]
const bays:[number,number][]=[[-9,-4],[-4,4],[4,9]]
const soffit=12.5

function pressedGlass(w:World,lens:{radiance:{value:number},turn:{value:number}},memory:number){
  return new T.ShaderMaterial({side:T.DoubleSide,vertexColors:true,
    uniforms:{pigment:{value:pigmentMap},radiance:lens.radiance,turn:lens.turn,memory:{value:memory}},
    vertexShader:`varying vec3 lp,N,wp;varying float relief;
      void main(){lp=position;relief=color.r;N=normalize(mat3(modelMatrix)*normal);
        vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 lp,N,wp;varying float relief;
      uniform sampler2D pigment;uniform float radiance,turn,memory;
      void main(){
        float r=length(lp.xz),a=atan(lp.x,lp.z);
        vec3 core=vec3(1.55,2.3,3.05)*(1.14-.5*smoothstep(.02,.34,r));
        float vein=.5+.5*sin(r*15.+cos(a*12.)*.45);
        vec3 body=mix(vec3(.3,.37,1.22),vec3(.5,.23,.78),vein*.62);
        body=mix(body,vec3(1.02,.26,.13),smoothstep(.555,.6,r)*(1.-smoothstep(.665,.715,r)));
        // Slow prismatic caustics: two warped sheets turning against each other.
        float ang=a+turn;
        vec2 q=vec2(cos(ang),sin(ang))*r,q2=vec2(cos(a-turn*.6),sin(a-turn*.6))*r;
        float c1=texture2D(pigment,q*.83+.31).r,c2=texture2D(pigment,q2*1.29+.07).g;
        float web=pow(clamp(1.-abs(c1-c2)*4.6,0.,1.),4.);
        float band=fract(ang*.4775+r*1.3+c1*.8);
        vec3 prism=band<.34?mix(vec3(.24,.42,1.5),vec3(1.3,.42,.62),band/.34):
          band<.67?mix(vec3(1.3,.42,.62),vec3(1.35,1.08,.52),(band-.34)/.33):mix(vec3(1.35,1.08,.52),vec3(.24,.42,1.5),(band-.67)/.33);
        body+=prism*web*(.62+.55*memory)*smoothstep(.3,.42,r);
        body*=.58+.5*relief;
        float flute=.5+.5*cos(a*96.+sin(a*13.)*3.);
        body*=mix(1.,.5+.72*flute*flute,smoothstep(.83,.97,r));
        body+=vec3(.36,.45,.6)*smoothstep(.93,1.,r);
        // Glancing light picks out the pressed relief.
        vec3 n=normalize(N),v=normalize(cameraPosition-wp);
        body+=vec3(.5,.62,.95)*pow(1.-abs(dot(n,v)),3.)*.55;
        vec3 c=mix(core,body,smoothstep(.29,.36,r));
        gl_FragColor=vec4(c*radiance,1.);
      }`})
}

/** Tiered coffers, night-glass fissures and the pressed-glass oculi. */
export function skyCeiling(w:World,a:Atrium){
  const naveLids:[number,number,number,number][]=[],aisles:[number,number,number,number][]=[]
  const lining=w.mat('#2b2438','metal',.1),edge=w.mat('#a07a4c','metal',.32)
  const shell=(m:Parameters<World['box']>[0],x:number,y:number,z:number,sx:number,sy:number,sz:number)=>{
    const b=w.box(m,x,y,z,sx,sy,sz);b.castShadow=false;return b
  }
  shell('#08070c',0,13.72,0,18.6,.2,72)
  // Close the coffers at both ends, above the room's walls.
  for(const s of sides)shell('#0b0910',0,13.2,s*36.1,33.4,1.5,.2)
  for(const s of sides){
    shell('#0b0910',s*12.9,soffit+.1,0,7.8,.2,72)
    shell('#15111c',s*9.12,13.05,0,.24,1.3,72)
  }
  for(const x of [-9,-4,4,9]){
    shell(lining,x,12.31,0,.5,.38,72)
    shell(edge,x,12.115,0,.34,.018,72)
  }
  for(const [z] of rows.slice(1)){
    shell(lining,0,12.31,z,18,.38,.5)
    shell(edge,0,12.115,z,18,.018,.34)
  }
  const lamp=flat(w,'#fff0e2',1.4)
  for(let z=-33;z<=33;z+=3)for(const x of [-9,-4,4,9])shell(lamp,x,12.1,z,.1,.03,.1)
  const coffer=kit(w,'Coffer',finish(w,'coffer',{rough:.86,glow:.07}),33,false)
  const stars=starGlass(w)
  const brass=gilt(w,brassTone)
  for(const [z0,z1,lensed] of rows)for(const [x0,x1] of bays){
    const cx=(x0+x1)/2,cz=(z0+z1)/2,sx=x1-x0-.5,sz=z1-z0-.5
    const nave=x0===-4
    if(nave&&lensed){
      const radius=cz===-6||cz===8?3.45:3.1
      const panel=new T.Shape()
      panel.moveTo(-sx/2,-sz/2);panel.lineTo(sx/2,-sz/2);panel.lineTo(sx/2,sz/2);panel.lineTo(-sx/2,sz/2);panel.closePath()
      const hole=new T.Path();hole.absarc(0,0,radius*.99,0,2*pi,false);panel.holes.push(hole)
      const plate=w.mesh(new T.ShapeGeometry(panel,72).rotateX(pi/2),lining,cx,soffit,cz)
      plate.castShadow=false
      const lens={radiance:{value:1},turn:{value:cz*.37},awake:0}
      a.lenses.set(cz,lens)
      for(const [name,m] of [['Oculus',pressedGlass(w,lens,a.memory)],['OculusRibs',brass]] as const){
        const part=new T.Mesh(crown(name),m)
        part.position.set(cx,soffit,cz);part.scale.set(radius,3.2,radius)
        // Nothing in the ceiling may shadow the mezzanine wall.
        part.castShadow=part.receiveShadow=false
        part.name=name+' '+cz
        w.scene.add(part)
      }
      w.glow('#95a8ff',cx,soffit-.5,cz,radius*2.25,cz===-6?.34:.24)
      continue
    }
    coffer(cx,soffit,cz,nave?'#4b3f63':'#3f3350',0,[sx/2,1.1,sz/2])
    const lid=w.mesh(new T.PlaneGeometry(sx*.7,sz*.7).rotateX(pi/2),nave?stars:w.mat('#0d0b14','plaster'),cx,soffit+1.09,cz)
    lid.castShadow=false
    if(!nave)shell(lamp,cx,soffit+1.05,cz,.16,.04,.16)
    ;(nave?naveLids:aisles).push([cx,cz,sx*.7,sz*.7])
  }
  return {lids:[...naveLids,...aisles],y:soffit+1.05}
}

/** The descending cobalt-and-gold shaft, its floor pool and the dust it lights. */
export function shaftOfLight(w:World,a:Atrium){
  const z=-6
  lightCone(w,0,z,12.3,.04,.6,7.7,'#5a7cff','#ff9f62',a.shaft,a.unfurl)
  const inner={value:.2}
  lightCone(w,0,z,12.3,.04,.42,4.5,'#a5c2ff','#ffd9a8',inner,a.unfurl)
  const wash=(c:string,r:number,gain:number)=>{
    const power={value:gain}
    const m=new T.ShaderMaterial({...additive,uniforms:{tint:col(c),power},
      vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;uniform vec3 tint;uniform float power;
        void main(){float f=1.-smoothstep(0.,1.,length(v));gl_FragColor=vec4(tint*power,f*f);}`})
    const disc=w.mesh(new T.PlaneGeometry(r*2,r*2).rotateX(-pi/2),m,0,.05,z)
    disc.castShadow=false
    return power
  }
  const broad=wash('#798bff',10,.9),bright=wash('#b8d2ff',4.6,.34)
  const lamp=w.point('#769cff',0,5,z,167,17)
  const field=motes(w,{count:1300,centre:[0,6.3,-3],size:[17.4,12.2,60],tint:'#ffd8a0',tint2:'#a9c0ff',
    rise:.03,sway:.34,pixels:30,energy:a.dust,cone:[0,z,12.3,.6,7.7]})
  field.points.name='Atrium dust'
  w.tick(()=>{
    const b=a.breath.value,open=a.unfurl.value
    inner.value=.48*a.shaft.value
    broad.value=.9*(.22+.78*open*b);bright.value=.34*(.1+.9*open*b)
    lamp.intensity=167*(.25+.75*open*b)
  })
}

// ----------------------------------------------------------------- vitrines

type Tale={near:{value:number},memory:{value:number},clock:{value:number}}
type Jewel={tint?:string,rim?:string,glow?:number,gloss?:number,inner?:number,painted?:boolean,mono?:boolean}
/** Showcase lighting for small precious things: a concealed top light, a
 * rim that answers the visitor, and a rose-gold aura for remembered realms. */
function jewel(st:Tale,{tint='#ffffff',rim='#ffd9ae',glow=0,gloss=.35,inner=0,painted=true,mono=false}:Jewel={}){
  return new T.ShaderMaterial({side:T.DoubleSide,vertexColors:painted,
    uniforms:{near:st.near,memory:st.memory,clock:st.clock,tint:col(tint),rim:col(rim),glow:{value:glow},gloss:{value:gloss},inner:{value:inner}},
    vertexShader:`varying vec3 N,wp,lp,paint;
      void main(){lp=position;paint=${mono?'vec3(dot(color.rgb,vec3(.4,.45,.15))*1.12)':painted?'color.rgb':'vec3(1.)'};N=mat3(modelMatrix)*normal;
        vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 N,wp,lp,paint;
      uniform float near,memory,clock,glow,gloss,inner;uniform vec3 tint,rim;
      void main(){
        vec3 v=normalize(cameraPosition-wp),n=normalize(N);
        if(dot(n,v)<0.)n=-n;
        float nv=dot(n,v),top=.5+.5*n.y;
        vec3 base=tint*paint;
        vec3 c=base*(.2+.66*top*top+.34*nv)*(.98+.5*near);
        c+=rim*pow(1.-nv,2.6)*(.5+1.05*near);
        c+=vec3(1.,.93,.82)*pow(max(0.,reflect(-v,n).y),22.)*gloss*(.6+.7*near);
        c+=base*glow*(1.+.7*near);
        c+=vec3(1.,.86,.7)*inner*smoothstep(0.,1.,lp.y)*(.62+.38*sin(clock*.9+lp.y*7.))*(.7+.6*near);
        c+=vec3(1.,.63,.44)*memory*(.07+.5*pow(1.-nv,1.6));
        gl_FragColor=vec4(c,1.);
      }`})
}
/** Additive sprite or sheet whose strength a vitrine can drive. */
function lumen(st:Tale,body:string,tint:string,strength=1,extra:Record<string,{value:unknown}>={}){
  return new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms:{near:st.near,memory:st.memory,clock:st.clock,tint:col(tint),strength:{value:strength},pigment:{value:pigmentMap},...extra},
    vertexShader:`varying vec2 v;varying vec3 N,wp;void main(){v=uv;N=mat3(modelMatrix)*normal;
      vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec2 v;varying vec3 N,wp;uniform float near,memory,clock,strength;uniform vec3 tint;uniform sampler2D pigment;
      void main(){vec2 p=v*2.-1.;float a=0.;vec3 c=tint;${body}
        gl_FragColor=vec4(c,a*strength*(.9+.55*near));}`})
}
const halo='float r=dot(p,p);a=(exp(-r*5.)*.6+exp(-r*22.)*.4)*(1.-smoothstep(.8,1.,r));'

type Case={group:T.Group,tale:Tale,x:number,y:number,z:number,turn:number}
type Scene=(c:Case,w:World)=>((t:number)=>void)|void
const put=<M extends T.Object3D>(g:T.Group,o:M,x=0,y=0,z=0,scale:number|[number,number,number]=1)=>{
  o.position.set(x,y,z)
  if(typeof scale==='number')o.scale.setScalar(scale);else o.scale.set(...scale)
  g.add(o);return o
}
const piece=(name:string,m:T.Material)=>new T.Mesh(crown(name),m)
const sprite=(m:T.Material,size:number)=>new T.Mesh(new T.PlaneGeometry(size,size),m)
const sill=.55

const tales:{realms:string[],hue:string,build:Scene}[]=[
  {realms:['pyramids'],hue:'#b65a86',build:({group:g,tale:st})=>{
    put(g,piece('Plinth',jewel(st,{tint:'#2a1d33',gloss:.5})),0,sill,-.72,[2.9,.34,2.5])
    const rose=jewel(st,{tint:'#f6b9d2',rim:'#ffc4e6',glow:.62})
    const eye=jewel(st,{tint:'#ffd27a',glow:2.6,painted:false})
    const orb=jewel(st,{tint:'#ffcf73',glow:1.3,gloss:1.2,painted:false})
    const ball=new T.SphereGeometry(1,14,10)
    for(const [x,z,s,yaw] of [[-.56,-.52,.6,.3],[.05,-1.,.78,-.2],[.6,-.56,.55,.5],[-.03,-.3,.42,-.4]]){
      const y=sill+.218
      put(g,piece('MiniPyramid',rose),x,y,z,s).rotation.y=yaw
      put(g,piece('MiniAperture',eye),x,y,z,s).rotation.y=yaw
      put(g,new T.Mesh(ball,orb),x,y+.655*s,z,.034*s+.012)
    }
    const mist=put(g,new T.Mesh(new T.PlaneGeometry(2.7,2.3).rotateX(-pi/2),lumen(st,`
      float r=length(p),ang=atan(p.y,p.x);
      float swirl=texture2D(pigment,vec2(ang*.318+r*.7-clock*.021,r*.9-clock*.013)).r;
      float wisp=texture2D(pigment,vec2(ang*.159-clock*.012,r*1.7+swirl*.3)).g;
      a=pow(max(0.,swirl+.2),2.)*(.5+wisp)*(1.-smoothstep(.45,1.,r))*.95;
      c=mix(tint,vec3(.78,.62,1.),wisp);`,'#ff9fc6',.85)),0,sill+.27,-.7)
    mist.renderOrder=2
    put(g,sprite(lumen(st,halo,'#d77bb0',.5),2.6),0,1.6,-1.38)
  }},
  {realms:['wardrobe'],hue:'#8a3344',build:({group:g,tale:st,x,y,z,turn},w)=>{
    const robe=vestment(w,'Gown2','#4a3bc4')
    const cloth=robe.material as T.MeshStandardMaterial
    cloth.emissive=new T.Color('#4a38e0');cloth.emissiveIntensity=.85
    robe.scale.set(.56,.52,.5);robe.rotation.y=turn
    robe.castShadow=robe.receiveShadow=false
    w.scene.add(robe)
    const ox=x+sin(turn)*-.72,oz=z+cos(turn)*-.72
    put(g,sprite(lumen(st,halo,'#8f7bff',.95),2.7),0,1.95,-1.3)
    put(g,new T.Mesh(new T.PlaneGeometry(1.1,.9).rotateX(-pi/2),lumen(st,'float r=dot(p,p);a=(1.-smoothstep(.1,1.,r))*.5;','#8f74ff',1.1)),0,sill+.012,-.72)
    return t=>robe.position.set(ox,y+1.02+.045*sin(t*.62),oz)
  }},
  {realms:['organ','temple'],hue:'#3c4f94',build:({group:g,tale:st})=>{
    put(g,piece('Plinth',jewel(st,{tint:'#e9dcc6'})),0,sill,-.72,[.95,.62,.95])
    // Five dichroic rings, each its own colour of the spectrum.
    const rings=([[.64,'#7df0ff'],[.56,'#ff9ad8'],[.48,'#ffc66a'],[.4,'#a9b4ff'],[.32,'#ff9a5c']] as const).map(([r,tint])=>
      put(g,new T.Mesh(new T.TorusGeometry(r,.0135,8,72),jewel(st,{tint,rim:'#ffffff',gloss:1.4,glow:1.35,painted:false})),0,1.72,-.72))
    const crystal=put(g,piece('CrystalSpire',new T.ShaderMaterial({side:T.DoubleSide,
      uniforms:{near:st.near,memory:st.memory,clock:st.clock},
      vertexShader:`varying vec3 N,wp,lp;void main(){lp=position;N=mat3(modelMatrix)*normal;
        vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:`varying vec3 N,wp,lp;uniform float near,memory,clock;
        void main(){vec3 v=normalize(cameraPosition-wp),n=normalize(N);float nv=abs(dot(n,v));
          vec3 spectrum=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+lp.y*1.1+nv*.9+clock*.05));
          vec3 c=spectrum*(.5+.7*near)+vec3(1.)*pow(nv,9.)*.5+vec3(.9,.95,1.2)*pow(1.-nv,2.)*.6;
          gl_FragColor=vec4(c+vec3(1.,.6,.42)*memory*.3,1.);}`})),0,1.17,-.72,[.62,1.02,.62])
    const sparks=new T.BufferGeometry()
    sparks.setAttribute('position',new T.Float32BufferAttribute(Array.from({length:54*3},(_,i)=>sin(i*91.7+(i%3)*2.1)*.5+.5),3))
    const glints=put(g,new T.Points(sparks,new T.ShaderMaterial({...additive,uniforms:{clock:st.clock,near:st.near},
      vertexShader:`uniform float clock,near;varying vec3 hue;varying float e;
        void main(){float a=position.x*6.2832+clock*.13,b=(position.y-.5)*2.6;
          vec3 p=vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b))*(.42+.34*position.z);
          vec4 q=modelViewMatrix*vec4(p,1.);
          e=pow(.5+.5*sin(clock*(1.1+2.*position.z)+position.x*60.),6.)*(.5+.8*near);
          hue=.55+.45*cos(6.2832*(vec3(0.,.33,.67)+position.y+clock*.03));
          gl_PointSize=clamp(15./-q.z,1.,6.);gl_Position=projectionMatrix*q;}`,
      fragmentShader:`varying vec3 hue;varying float e;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(hue,e*exp(-r*r*5.));}`})),0,1.72,-.72)
    glints.frustumCulled=false
    put(g,sprite(lumen(st,halo,'#8fd0ff',.7),2.5),0,1.75,-1.36)
    return t=>{
      rings[0].rotation.set(.42,t*.19,.2)
      rings[1].rotation.set(t*.23,.6,1.1+.1*sin(t*.3))
      rings[2].rotation.set(1.2,t*-.31,t*.17)
      rings[3].rotation.set(t*-.27,1.9,.5+t*.11)
      rings[4].rotation.set(.3+t*.34,t*.21,2.2)
      crystal.rotation.y=t*.12
    }
  }},
  {realms:['masks','emerge'],hue:'#8a5a2c',build:({group:g,tale:st})=>{
    put(g,piece('Plinth',jewel(st,{tint:'#4a3a36',gloss:.5})),0,sill,-.78,[1.05,1.22,1.05])
    const face=put(g,new T.Mesh(emergeGeometry('Oracle'),jewel(st,{tint:'#fff1dc',rim:'#ffc27a',gloss:.9,glow:.34,mono:true})),0,2.02,-.74,2.25)
    const cone=put(g,new T.Mesh(new T.CylinderGeometry(.1,.78,2.3,28,1,true),lumen(st,`
      float facing=pow(abs(dot(normalize(N),normalize(cameraPosition-wp))),1.6);
      a=facing*smoothstep(0.,.2,v.y)*(.25+.75*v.y)*.5;`,'#ffb45c',.7)),0,2.42,-.74)
    cone.renderOrder=2
    const nimbus=put(g,new T.Mesh(new T.TorusGeometry(.66,.02,10,72),jewel(st,{tint:'#ffc874',rim:'#fff2cf',gloss:1.2,glow:2.1,painted:false})),0,2.02,-.92)
    put(g,sprite(lumen(st,halo,'#ffa650',.8),2.5),0,2.05,-1.3)
    put(g,new T.Mesh(new T.PlaneGeometry(1.5,1.5).rotateX(-pi/2),lumen(st,halo,'#ffb86a',.7)),0,sill+.79,-.78)
    return t=>{
      face.position.y=nimbus.position.y=2.02+.05*sin(t*.55)
      face.rotation.set(.05*sin(t*.31),.16*sin(t*.23),0)
    }
  }},
  {realms:['disc','villa','cloud'],hue:'#5d3452',build:({group:g,tale:st})=>{
    put(g,piece('Basin',jewel(st,{tint:'#35283c',gloss:.8})),0,sill,-.74,[2.25,1.5,2.05])
    const mirror=put(g,new T.Mesh(new T.CircleGeometry(.98,48).rotateX(-pi/2),new T.ShaderMaterial({
      uniforms:{sun:{value:new T.Vector2()},moon:{value:new T.Vector2()},near:st.near,memory:st.memory},
      vertexShader:`varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 q;uniform vec2 sun,moon;uniform float near,memory;
        void main(){vec3 c=vec3(.012,.008,.03)+vec3(.05,.03,.09)*(1.-length(q));
          vec2 d=(q-sun)*vec2(1.,1.9);c+=vec3(1.5,.5,.14)*exp(-dot(d,d)*22.)*(.7+.5*near);
          d=(q-moon)*vec2(1.,1.9);c+=vec3(.6,.7,1.1)*exp(-dot(d,d)*32.)*(.6+.5*near);
          gl_FragColor=vec4(c+vec3(.5,.3,.2)*memory*.12,1.);}`})),0,sill+.105,-.74,[1,1,.91])
    const sun=put(g,new T.Mesh(new T.SphereGeometry(.33,28,20),new T.ShaderMaterial({
      uniforms:{clock:st.clock,near:st.near,pigment:{value:pigmentMap}},
      vertexShader:`varying vec3 lp,N,wp;void main(){lp=position;N=mat3(modelMatrix)*normal;
        vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:`varying vec3 lp,N,wp;uniform float clock,near;uniform sampler2D pigment;
        void main(){float nv=abs(dot(normalize(N),normalize(cameraPosition-wp)));
          float bands=texture2D(pigment,vec2(atan(lp.x,lp.z)*.16+clock*.01,lp.y*2.4)).r;
          vec3 c=mix(vec3(1.5,.34,.07),vec3(2.2,1.05,.3),bands)*(.55+.6*nv)*(.85+.3*near);
          gl_FragColor=vec4(c,1.);}`})),0,1.8,-.74)
    const ring=put(g,piece('ArmillaryRing',jewel(st,{tint:'#f0b878',gloss:1.2,glow:.25})),0,1.8,-.74,.54)
    const glow=put(g,sprite(lumen(st,halo,'#ff7d2c',.75),1.7),0,1.8,-.74)
    const moon=put(g,piece('Crescent',jewel(st,{tint:'#dfe6ff',rim:'#ffffff',gloss:1.1,glow:.5,painted:true})),0,1.8,-.74,[.62,.62,.26])
    const m=mirror.material as T.ShaderMaterial
    return t=>{
      const a=t*.21
      const sx=.62*cos(a),sz=.4*sin(a)
      sun.position.set(sx,2.0+.12*sin(a),-.74+sz)
      ring.position.copy(sun.position);ring.rotation.set(1.25,t*.15,.3)
      glow.position.copy(sun.position);glow.position.z-=.05
      moon.position.set(-sx*1.1,2.12-.12*sin(a),-.74-sz*1.1)
      moon.rotation.set(0,0,.5+.2*sin(a))
      m.uniforms.sun.value.set(sun.position.x,-(sun.position.z+.74)/.91)
      m.uniforms.moon.value.set(moon.position.x,-(moon.position.z+.74)/.91)
    }
  }},
  {realms:['gallery','pool','reservoir'],hue:'#2b3f8e',build:({group:g,tale:st})=>{
    put(g,piece('Basin',jewel(st,{tint:'#cfd3e6',gloss:1})),0,sill,-.7,[2.4,1.6,2.0])
    put(g,new T.Mesh(new T.CircleGeometry(1.03,48).rotateX(-pi/2),new T.ShaderMaterial({
      uniforms:{clock:st.clock,near:st.near,memory:st.memory},
      vertexShader:`varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 q;uniform float clock,near,memory;
        void main(){float r=length(q-vec2(0.,-.42));
          float rings=.5+.5*sin(r*26.-clock*3.1);
          vec3 c=vec3(.1,.16,.72)*(.75+.4*near)+vec3(.4,.55,1.3)*pow(rings,5.)*exp(-r*2.4)*.8;
          gl_FragColor=vec4(c+vec3(.8,.45,.3)*memory*.14,1.);}`})),0,sill+.112,-.7,[1,1,.83])
    const veil=put(g,new T.Mesh(new T.PlaneGeometry(1.7,2.45,10,1),lumen(st,`
      float fall=texture2D(pigment,vec2(v.x*2.6,v.y*.32+clock*.33)).r;
      float thread=texture2D(pigment,vec2(v.x*9.+fall*.05,v.y*.6+clock*.55)).g;
      a=(pow(max(0.,fall+.28),2.4)*.8+pow(max(0.,thread+.1),5.)*1.6)*smoothstep(0.,.1,v.x)*(1.-smoothstep(.9,1.,v.x))*(.5+.5*v.y);
      c=mix(tint,vec3(1.3),pow(max(0.,thread+.1),5.));`,'#bcd0ff',1.5)),0,sill+1.32,-1.24)
    veil.renderOrder=2
    put(g,piece('Monolith',jewel(st,{tint:'#d9c08e',gloss:1.2,glow:.2})),0,sill+2.52,-1.3,[5.4,.09,1.1])
    put(g,sprite(lumen(st,halo,'#9fb8ff',.7),1.9),0,sill+.3,-.95)
  }},
  {realms:['valley','spires'],hue:'#6d6684',build:({group:g,tale:st})=>{
    put(g,piece('Plinth',jewel(st,{tint:'#d8cbb8'})),0,sill,-.72,[2.1,.3,2.1])
    const pearl=jewel(st,{tint:'#f7efe0',rim:'#ffe0f0',gloss:1.1,glow:.42,inner:1.4})
    const city=put(g,piece('NeedleCluster',pearl),0,sill+.19,-.72,[1.75,2.55,1.75])
    put(g,sprite(lumen(st,halo,'#ffd9c4',.5),2.8),0,1.9,-1.36)
    put(g,new T.Mesh(new T.PlaneGeometry(2.,2.).rotateX(-pi/2),lumen(st,`
      float r=length(p),ang=atan(p.y,p.x);
      a=pow(max(0.,texture2D(pigment,vec2(ang*.16+clock*.008,r*.8-clock*.01)).r+.2),2.)*(1.-smoothstep(.4,1.,r));`,'#ffe6d2',.5)),0,sill+.23,-.72).renderOrder=2
    return t=>{city.rotation.y=.2*sin(t*.07)}
  }},
  {realms:['sanctum'],hue:'#541a3e',build:({group:g,tale:st})=>{
    put(g,piece('Plinth',jewel(st,{tint:'#2b2230',gloss:.6})),0,sill,-.74,[1.5,.3,1.5])
    put(g,piece('Monolith',jewel(st,{tint:'#3a2040',rim:'#ff5a96',gloss:1.4,glow:.35})),0,sill+.19,-.74,[1.5,1.95,1.5]).rotation.y=.35
    const beamBody=`float facing=abs(dot(normalize(N),normalize(cameraPosition-wp)));
      float pulse=.75+.25*sin(v.y*30.-clock*2.2);
      a=pow(facing,.6)*pulse;c=mix(vec3(1.5,.12,.3),vec3(.75,.3,1.5),v.y);`
    const axis=new T.Vector3(.86,.34,.1).normalize()
    const quat=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),axis)
    for(const [r,k] of [[.012,2.3],[.05,.36]]){
      const beam=put(g,new T.Mesh(new T.CylinderGeometry(r,r,3.1,10,1,true),lumen(st,beamBody,'#ff2a5a',k)),0,1.72,-.74)
      beam.quaternion.copy(quat);beam.renderOrder=3
    }
    for(const side of sides){
      const p=axis.clone().multiplyScalar(side*.3)
      put(g,sprite(lumen(st,halo,side<0?'#ff3d6a':'#b45cff',.8),.5),p.x,1.72+p.y,-.74+p.z+.24)
    }
    put(g,sprite(lumen(st,halo,'#d8386f',.62),2.6),0,1.7,-1.36)
  }}
]

/** Aubergine shopfronts under the mezzanine, with an arched opening per bay. */
function shopfront(w:World,x:number,y:number,z:number,s:number,width:number,height:number,m:T.Material){
  const face=new T.Shape()
  face.moveTo(-width/2,0);face.lineTo(width/2,0);face.lineTo(width/2,height);face.lineTo(-width/2,height);face.closePath()
  const opening=new T.Path()
  opening.moveTo(-1.75,sill);opening.lineTo(1.75,sill);opening.lineTo(1.75,1.95)
  opening.absarc(0,1.95,1.75,0,pi,false);opening.lineTo(-1.75,sill)
  face.holes.push(opening)
  const wall=w.mesh(new T.ExtrudeGeometry(face,{depth:.16,bevelEnabled:false,curveSegments:28}),m,x,y,z)
  wall.rotation.y=-s*pi/2
  return wall
}

/** Eight bespoke vitrines, sixteen below and eight above. Each foreshadows
 * a realm, answers a nearby visitor, and remembers where they have been. */
export function vitrines(w:World,a:Atrium){
  const brass=gilt(w)
  const frame=kit(w,'VitrineFrame',brass,24,false)
  const wallM=w.mat('#5a3148','plaster',.2),kiosk=w.mat('#5c3246','plaster',.2)
  const count=24
  const shell=crown('VitrineNiche').clone()
  shell.userData.shared=false
  const aura=new T.InstancedBufferAttribute(new Float32Array(count*2),2)
  aura.setUsage(T.DynamicDrawUsage)
  shell.setAttribute('aura',aura)
  const niches=new T.InstancedMesh(shell,new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,
    vertexShader:`attribute vec2 aura;varying vec3 lp,hue;varying float relief;varying vec2 feel;
      void main(){lp=position;relief=color.r;hue=instanceColor;feel=aura;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 lp,hue;varying float relief;varying vec2 feel;
      void main(){
        float lip=smoothstep(-.5,-.07,lp.z);
        float heart=exp(-(lp.x*lp.x*.9+(lp.y-1.9)*(lp.y-1.9)*.55));
        vec3 c=hue*relief*(.34+.95*heart+.62*feel.x)*(1.-.4*lip);
        c+=mix(hue,vec3(1.,.8,.6),.5)*heart*relief*.22;
        c+=mix(hue,vec3(1.,.82,.62),.6)*lip*lip*(.1+.5*feel.x);
        c+=vec3(1.,.62,.42)*feel.y*relief*(.2+.14*lip);
        gl_FragColor=vec4(c,1.);}`}),count)
  niches.count=0;niches.frustumCulled=false;niches.name='Vitrine niches'
  w.scene.add(niches)
  const glass=new T.InstancedMesh(crown('VitrineGlass'),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{tm:w.u.tm},
    vertexShader:`varying vec3 N,wp;varying vec2 v;void main(){v=uv;N=mat3(modelMatrix)*mat3(instanceMatrix)*normal;
      vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 N,wp;varying vec2 v;uniform float tm;
      void main(){
        vec3 view=normalize(cameraPosition-wp);
        float f=pow(1.-abs(dot(normalize(N),view)),3.);
        float sheen=pow(.5+.5*sin((v.x*1.7+v.y*.9)*6.+view.z*5.+view.x*5.),14.)*.07;
        gl_FragColor=vec4(mix(vec3(.5,.6,1.),vec3(1.,.9,.8),v.y),.012+.3*f+sheen*.5);}`}),count)
  glass.count=0;glass.frustumCulled=false;glass.renderOrder=4;glass.name='Vitrine glass'
  w.scene.add(glass)

  const cases:{tale:Tale,x:number,y:number,z:number,i:number,update?:(t:number)=>void,group:T.Group,ready:number,kind:number}[]=[]
  const m=new T.Matrix4()
  const install=(s:number,y:number,z:number,kind:number)=>{
    const x=s*14.95,turn=-s*pi/2
    const {realms,hue,build}=tales[kind]
    const tale={near:{value:0},memory:{value:realms.some(journey.has)?1:0},clock:{value:kind*7.3+z}}
    frame(x,y,z,'#c79a5c',turn)
    const i=niches.count++
    m.makeRotationY(turn).setPosition(x,y,z)
    niches.setMatrixAt(i,m);niches.setColorAt(i,new T.Color(hue))
    glass.setMatrixAt(glass.count++,m)
    const group=new T.Group()
    group.position.set(x,y,z);group.rotation.y=turn
    group.name='Vitrine '+kind;group.userData.tale=tale
    w.scene.add(group)
    const update=build({group,tale,x,y,z,turn},w)??undefined
    group.traverse(o=>{o.castShadow=o.receiveShadow=false})
    cases.push({tale,x,y,z,i,update,group,ready:0,kind})
    // A little of each window's light reaches the floor in front of it.
    pool(w,hue,x-s*1.5,y+.025,z,2.2,2.6,.3)
    w.box(flat(w,hue,.95),x-s*.02,y+3.95,z,.05,.045,3.7).castShadow=false
  }
  for(const s of sides){
    let slot=0
    for(let i=0;i<9;i++){
      const z=6*(i-4)
      if(i===4){
        // The side portals stand in an open bay between two returns.
        for(const t of sides)w.box(wallM,s*15.72,2,z+t*3,1.56,4,.16)
        continue
      }
      shopfront(w,s*14.95,0,z,s,6,4,wallM)
      w.box(w.mat('#a57c4c','metal',.3),s*14.93,.09,z,.04,.18,6).castShadow=false
      install(s,0,z,s<0?slot:(slot+4)%8)
      slot++
      w.solid(s*15.8,z,2.2,5.5,-1,4.85)
    }
    for(const [n,i] of [1,3,5,7].entries()){
      const z=6*(i-4)
      shopfront(w,s*15,5.2,z,s,4.5,4.4,kiosk)
      for(const t of sides)w.box(kiosk,s*15.75,7.4,z+t*2.17,1.5,4.4,.16)
      w.box(kiosk,s*15.75,9.68,z,1.66,.16,4.5)
      w.box(w.mat('#a57c4c','metal',.3),s*14.95,9.63,z,.1,.07,4.6).castShadow=false
      install(s,5.2,z,s<0?[2,6,0,4][n]:[5,1,7,3][n])
      w.solid(s*15.75,z,1.7,4.6,5)
    }
  }
  niches.instanceMatrix.needsUpdate=glass.instanceMatrix.needsUpdate=true
  if(niches.instanceColor)niches.instanceColor.needsUpdate=true
  w.tick((t,dt)=>{
    const p=w.camera.position
    for(const c of cases){
      const s=Math.sign(c.x)
      const d=hypot(p.x-(c.x-s*.35),p.z-c.z)
      const level=Math.abs(p.y-1.67-c.y)<2.4?1:0
      const close=level*(1-smoothstep(d,1.5,2.6))
      // In a convergence every window swells in sympathy, wherever the visitor stands.
      const target=Math.max(close,.9*a.converge.value)
      const st=c.tale
      const before=st.near.value
      st.near.value=damp(before,target,target>before?3.2:1.5,dt)
      // Its motion slows and deepens while someone is looking.
      st.clock.value+=dt*(1-.58*st.near.value)
      aura.setXY(c.i,st.near.value,st.memory.value)
      c.group.visible=hypot(p.x-c.x,p.z-c.z)<46
      if(c.group.visible)c.update?.(st.clock.value)
      if(before<.5&&st.near.value>=.5&&close>.4&&t>c.ready){
        c.ready=t+7
        w.play('shimmer',{x:c.x-s*.3,y:c.y+1.9,z:c.z},.75+.25*st.memory.value)
      }
    }
    aura.needsUpdate=true
  })
  return cases
}

// ------------------------------------------------------------------- people

/** Pilgrims who ride both escalators, walkers on the floor and watchers at
 * the brass rail. `witness` is 0..1 while the atrium is revealing itself. */
export type Witness={amount:number,x:number,z:number,hold:number}
export function pilgrims(w:World,witness:Witness){
  // One closed circuit: up the right escalator, across the rear gallery,
  // down the left, then through the foot of the shaft.
  const route:[number,number,number,boolean][]=[
    [6.37,0,-3.5,false],[6.37,0,-14,false],[6.37,5.2,-27,true],[6.37,5.2,-29.7,false],[-6.37,5.2,-29.7,false],
    [-6.37,5.2,-27,false],[-6.37,0,-14,true],[-6.37,0,-3.5,false],[-2.4,0,2.6,false],[2.4,0,2.6,false]]
  const legs=route.map((a,i)=>{
    const b=route[(i+1)%route.length]
    return {a,b,length:hypot(b[0]-a[0],b[2]-a[2]),glide:b[3]}
  })
  const total=legs.reduce((sum,l)=>sum+l.length,0)
  const riders=[robes[0],robes[3],robes[4]].map((c,i)=>{
    const actor=w.figure(6.37,0,-3.5,c,0,undefined,1,true)
    actor.name='Escalator pilgrim '+(i+1)
    return {actor,travel:total*(i/3+.07*i),glide:false,yaw:0}
  })
  const strollers=([[-5,0,-10,-5,0,-2,robes[0]],[5,0,10,5,0,2,robes[2]]] as const).map(([x0,y,z0,x1,,z1,c],i)=>{
    const actor=w.figure(x0,y,z0,c,0,undefined,1,true)
    actor.name='Floor walker '+(i+1)
    return {actor,x0,z0,x1,z1,phase:i*2.3+.6,yaw:0}
  })
  for(const [x,z,c] of [[-9.72,-9,robes[1]],[9.72,-2.5,robes[5]],[9.72,-11.6,robes[2]]] as const){
    const watcher=w.figure(x,5.2,z,c,atan2(-x,-6-z))
    watcher.name='Balcony watcher'
    w.round(x,z,.34,5.2,7.4)
  }
  for(const s of sides)w.figure(s*3,0,-26,robes[3+s],s*.8)
  const turnTo=(from:number,to:number,k:number)=>from+atan2(sin(to-from),cos(to-from))*k
  w.tick((t,dt)=>{
    for(const r of riders){
      // On the level they stop for a convergence; the moving stairs carry on.
      r.travel+=dt*beltSpeed*(r.glide?1:1-smoothstep(witness.hold,.05,.6))
      let d=T.MathUtils.euclideanModulo(r.travel,total)
      for(const leg of legs){
        if(d>leg.length){d-=leg.length;continue}
        const u=d/leg.length,{a,b}=leg
        r.actor.position.set(lerp(a[0],b[0],u),lerp(a[1],b[1],u),lerp(a[2],b[2],u))
        r.actor.userData.glide=r.glide=leg.glide
        const ahead=atan2(b[0]-a[0],b[2]-a[2]),p=r.actor.position
        const facing=turnTo(ahead,atan2(witness.x-p.x,witness.z-p.z),leg.glide?0:smoothstep(witness.hold,.2,.9))
        r.yaw=turnTo(r.yaw,facing,1-Math.exp(-dt*3.2))
        r.actor.rotation.y=r.yaw
        break
      }
    }
    for(const s of strollers){
      // Walkers slow to a standstill, then turn to face what has woken.
      s.phase+=dt*.124*(1-smoothstep(Math.max(witness.amount,witness.hold),.05,.5))
      const u=(1-cos(s.phase))*.5
      const x=lerp(s.x0,s.x1,u),z=lerp(s.z0,s.z1,u)
      s.actor.position.set(x,0,z)
      const heading=atan2(s.x1-s.x0,s.z1-s.z0)+pi*(.5-.5*Math.tanh(sin(s.phase)*12))
      const facing=turnTo(heading,atan2(witness.x-x,witness.z-z),Math.max(.55*smoothstep(witness.amount,.2,.9),.92*smoothstep(witness.hold,.2,.9)))
      s.yaw=turnTo(s.yaw,facing,1-Math.exp(-dt*2.4))
      s.actor.rotation.y=s.yaw
    }
    for(const actor of w.actors)if(!actor.userData.walking)actor.userData.witness=witness
  })
}

// ---------------------------------------------------------- harmonic discs

type Disc={x:number,z:number,heat:{value:number}}
/** Pause on an inlaid disc, or sound Dream Resonance there, and a veil of
 * gold and violet rises to the lens above while the room turns to watch. */
export function harmonicDiscs(w:World,a:Atrium,discs:Disc[],witness:Witness){
  const links=discs.map(d=>{
    const lensZ=d.z<14?8:22
    const awake={value:0},unfurl={value:0},sheer={value:0},heart={value:0}
    const top=soffit-.2,h=top-.03
    const veil=lightCone(w,d.x,d.z,top,.03,.95,2.42,'#6f86ff','#b08cff',sheer,unfurl,true)
    // Lean the veil so its crown meets the lens.
    veil.mesh.geometry.applyMatrix4(new T.Matrix4().makeShear(0,0,-d.x/h,(lensZ-d.z)/h,0,0))
    veil.mesh.geometry.translate(-d.x/2,0,(lensZ-d.z)/2)
    // A warm core of gold and amber climbs inside the cool veil.
    const core=lightCone(w,d.x,d.z,top,.03,.22,1.25,'#ffd98a','#ffab3d',heart,unfurl,true)
    core.mesh.geometry.applyMatrix4(new T.Matrix4().makeShear(0,0,-d.x/h,(lensZ-d.z)/h,0,0))
    core.mesh.geometry.translate(-d.x/2,0,(lensZ-d.z)/2)
    const rising=motes(w,{count:220,centre:[d.x/2,6.2,(d.z+lensZ)/2],size:[5.6,12,5.6],tint:'#ffcf7a',tint2:'#9fa8ff',
      rise:.55,sway:.16,pixels:34,energy:awake,answer:.4})
    rising.points.name='Disc shimmer'
    return {d,lensZ,awake,unfurl,sheer,heart,veil,core,rising,dwell:0,until:-1,sung:false}
  })
  // One warm lamp serves whichever disc is most awake.
  const lamp=w.point('#ffc46a',0,2.2,8,0,9)
  let converging=-100
  w.lightDiscs=()=>{
    converging=-100
    for(const l of links)l.until=w.u.tm.value+11
  }
  w.resonance.heard(origin=>{
    if(origin.y>=3)return
    for(const l of links){
      // A note sung between a pair of discs wakes them both at once.
      const between=hypot(origin.x,origin.z-l.d.z)<1.5
      if(between||hypot(origin.x-l.d.x,origin.z-l.d.z)<2.6)l.until=w.u.tm.value+11
    }
  })
  w.tick((t,dt)=>{
    let most=0
    for(const lens of a.lenses.values())lens.awake=0
    for(const l of links){
      const on=l.d.heat.value>.82
      l.dwell=on?l.dwell+dt:0
      if(l.dwell>1.5)l.until=Math.max(l.until,t+7)
      const live=t<l.until
      if(live&&!l.sung){l.sung=true;w.onDiscLit?.();w.play('swell',{x:l.d.x,y:1.4,z:l.d.z},1)}
      if(!live&&l.awake.value<.02)l.sung=false
      l.awake.value=damp(l.awake.value,live?1:0,live?.95:.42,dt)
      l.unfurl.value=damp(l.unfurl.value,live?1:0,live?.8:.5,dt)
      const k=l.awake.value
      l.sheer.value=.34*k*(1+.5*a.converge.value);l.heart.value=.9*k*(1+.5*a.converge.value)
      l.veil.mesh.visible=l.core.mesh.visible=l.rising.points.visible=k>.004
      const lens=a.lenses.get(l.lensZ)
      if(lens)lens.awake=Math.max(lens.awake,k)
      if(k>most){most=k;witness.x=l.d.x;witness.z=l.d.z;lamp.position.set(l.d.x,2.2,l.d.z)}
    }
    // Two discs awake together lock the oculi into harmonic convergence.
    const awake=links.filter(l=>t<l.until)
    if(awake.length>1&&t-converging>16){
      converging=t
      const [p,q]=awake
      a.focus.x=(p.d.x+q.d.x)/2;a.focus.z=(p.d.z+q.d.z)/2;a.focus.born=t
      for(const l of awake)l.until=Math.max(l.until,t+10.5)
      w.play('convergence',{x:a.focus.x,y:3,z:a.focus.z},1)
    }
    const age=t-converging
    const locked=age>=0&&age<10
    a.converge.value=damp(a.converge.value,locked?1:0,locked?1.3:.5,dt)
    const c=a.converge.value
    witness.hold=c
    witness.amount=Math.max(most,c)
    if(c>.02){witness.x=a.focus.x;witness.z=a.focus.z}
    lamp.intensity=most*26*(1+.6*c)
    const primary=a.lenses.get(-6)
    if(primary)primary.awake=Math.max(primary.awake,most*.55)
    let side=1
    for(const lens of a.lenses.values()){
      // The pressed glass turns faster and burns deeper while a disc is awake;
      // in convergence neighbouring oculi wheel against one another.
      lens.awake=Math.max(lens.awake,c)
      lens.turn.value+=dt*(.034+.05*a.memory+.3*lens.awake)*(1+(side*1.9-1)*c)
      lens.radiance.value=(.5+.5*a.breath.value)*(1+.42*lens.awake+.1*a.memory+.34*c*(.8+.2*sin(t*2.1+side)))
      side=-side
    }
    a.shaft.value=.4+.3*c
  })
}

// ---------------------------------------------------------- arrival breath

/** Two and a half seconds in which the room wakes around a new visitor.
 * It only ever moves light and lens, so control is never taken away. */
export function arrivalBreath(w:World,a:Atrium){
  let began=-1,held=false,lens=0,freed=false
  const settle=()=>{a.breath.value=a.unfurl.value=a.dust.value=1;w.lens=0}
  w.arrival={
    hold(){held=true;began=-1;freed=false;a.breath.value=0;a.unfurl.value=0;a.dust.value=.2;lens=w.lens=6.5},
    begin(){if(held){held=false;began=w.u.tm.value}},
    // Any look or step hands the lens straight back; the light finishes alone.
    release(){if(!held)freed=true}
  }
  w.tick((t,dt)=>{
    if(held||began<0)return
    const u=clamp((t-began)/2.5,0,1)
    const ease=u*u*u*(u*(u*6-15)+10)
    a.breath.value=ease
    a.unfurl.value=smoothstep(u,.08,.92)
    a.dust.value=.2+.8*smoothstep(u,.25,1)
    // The lens narrows with the breath, and lets go at once if the visitor moves.
    if(w.presence.active&&w.presence.speed>.25)freed=true
    lens=freed?lens*Math.exp(-dt*14):Math.min(lens,6.5*(1-ease))
    w.lens=lens<.01?0:lens
    if(u>=1){began=-1;settle()}
  })
}
