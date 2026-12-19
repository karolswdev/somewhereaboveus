import * as T from 'three'
import {bubblesInAir} from '../materials/soap'
import {footwaves} from '../materials/weather'
import {projection,vert} from '../materials/surfaces'
import {pigmentMap} from '../materials/pigment'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {type World,type Pt} from '../world'
import {Landscape,step,folds,signs,pi,sin,cos,min,max,abs} from './exteriorKit'
import {barrow} from './fallsCrown'
import {crownBubbles,crownSpores,crownPyramids,crownCloud} from './mistCrown'

export function bubbles(w:World){
  const l=new Landscape(w)
  w.light('#e4bce2','#8873af',1.33,'#f8c7c7',2.45,[16,12,4])
  w.sky('#211e48','#957ab4','#ff9d8b')
  w.fog('#774a85',23,97)
  // Ease the last metre of the climb into a level stone landing. Beyond
  // the threshold the river goes under the floor of the passage.
  w.floor=(_,z)=>{
    const rise=Math.max(0,-z-3)
    const blend=Math.min(1,Math.max(0,(rise-14)/1.9))
    return (Math.min(rise,14)+.95*blend*(2-blend))**1.65*.054
  }
  const eye=(z:number)=>w.floor(0,z)+1.67
  l.route([0,1.67,16],[0,2.1,-3],51,[[0,1.4,11],[.35,1.56,5],[0,1.67,-3],[0,eye(-9),-9],[0,eye(-14),-14],[0,eye(-19),-19]],[-10,10,-20,23],'#ee9dce','#df7199')
  barrow(w,0,21.8,w.mat('#4a885c','grass'),'',null,6.8)
  l.land(w.mat('#4a885c','grass'),(x,z)=>min(16,w.floor(x,z)*Math.exp(-abs(x)*.04))+max(0,abs(x)-5)**1.39*(.27+.11*sin(z*.24))-.1,70,80)
  for(const s of signs){
    const rock=w.mat('#192439','rock')
    w.ball(rock,s*22,2,-13,10,12,18)
  }
  w.arch('#21162e',0,-2,-12,29,18,3,7)
  // Seen from above the arch and its two shoulders were bare dark slabs.
  // Turf has crept over them: a saddle of grass along the crown of the arch,
  // ragged where it gives out on the flanks, and a green cap on each rock.
  const turf=w.mat('#4a885c','grass')
  const saddle=new T.BufferGeometry(),sod:number[]=[],seam:number[]=[]
  for(let i=0;i<=96;i++){
    const a=pi*(.2+.6*i/96),reach=min(1,6*min(i,96-i)/96)
    for(let j=0;j<=6;j++){
      const v=j/6-.5,r=17.58+.14*(.5+.5*sin(a*9+j*1.7))*reach
      const fray=reach<1?.5*sin(j*2.4+(i<48?0:1.3))*(1-reach):0
      sod.push(r*cos(a+.05*fray),1.5+r*sin(a+.05*fray),-12+7.16*v*(.55+.45*reach))
    }
    if(i)for(let j=0;j<6;j++){const k=(i-1)*7+j;seam.push(k,k+7,k+1,k+1,k+7,k+8)}
  }
  saddle.setAttribute('position',new T.Float32BufferAttribute(sod,3));saddle.setIndex(seam);saddle.computeVertexNormals()
  w.mesh(saddle,turf).castShadow=false
  for(const s of signs){
    const cap=w.mesh(new T.SphereGeometry(1,32,10,0,2*pi,0,.82),turf,s*22,2,-13)
    cap.scale.set(10.08,12.08,18.08);cap.castShadow=false
  }
  const path=new T.PlaneGeometry(8,51,2,170).rotateX(-pi/2).translate(0,0,1.5)
  const pos=path.attributes.position
  for(let i=0;i<pos.count;i++){
    const z=pos.getZ(i)
    pos.setY(i,w.floor(0,z)-.13*step(18.9,19.5,-z))
  }
  // Planar reflection on the approach, transitioning to a sky reflection
  // as the river leaves the plane and climbs through the far arch.
  w.floorReflection(0)
  const river=new T.ShaderMaterial({uniforms:{...w.u,...w.wakes.uniforms,mouths:w.openings,axes:w.axes,grain:{value:pigmentMap}},vertexShader:vert,
    fragmentShader:/* glsl */`
    varying vec3 wp;uniform float tm;
    uniform sampler2D grain;
    ${projection}
    ${footwaves}
    uniform vec4 mouths[6],axes[6];
    void main(){
      vec2 p=wp.xz;
      float openWater=1.;
      for(int i=0;i<6;i++){
        vec4 g=mouths[i];
        if(g.w<=0.)break;
        vec2 d=p-g.xz,n=axes[i].xy;
        float u=abs(dot(d,vec2(n.y,-n.x)))-1.34*g.w;
        openWater*=smoothstep(.36,1.14,max(u,dot(d,n)));
      }
      vec2 flow=texture2D(grain,p*vec2(.088,.21)-vec2(.014,.028)*tm).rg-.5;
      vec3 foot=footWake(p)*openWater;
      vec2 crossflow=texture2D(grain,p.yx*vec2(.17,.089)+vec2(-.021,.013)*tm+.05*flow).ra-.5;
      vec2 slope=(.079*flow+.047*crossflow)*openWater+.25*foot.xy;
      float incline=.0891*pow(max(0.,-wp.z-3.),.65)*clamp((wp.z+18.9)/1.9,0.,1.);
      vec3 N=normalize(vec3(slope.x,1.,incline+slope.y));
      vec3 V=normalize(cameraPosition-wp),R=reflect(-V,N);
      float fresnel=.27+.65*pow(1.-clamp(dot(N,V),0.,1.),3.);
      vec3 image=reflectFloor(vec3(p.x,0.,p.y),slope*vec2(.112,.185));
      vec3 sky=mix(vec3(.5,.31,.59),vec3(.041,.026,.13),smoothstep(.08,.98,R.y));
      vec3 env=mix(image,sky,smoothstep(.015,.61,incline));
      vec3 color=mix(vec3(.26,.061,.32),vec3(.53,.19,.48),smoothstep(-4.,4.,p.x));
      color+=vec3(.17,.067,.21)*R.y;
      float spec=pow(max(0.,dot(R,normalize(vec3(.24,.51,-1.)))),128.);
      float stripe=pow(max(0.,1.-abs(R.y-.15)),11.);
      color=color*(1.-fresnel*.68)+env*fresnel*1.35;
      color+=vec3(1.,.72,1.3)*(spec*.46+stripe*.112+foot.z);
      gl_FragColor=vec4(color,1.);
    }`})
  const causeway=w.mesh(path,river)
  causeway.castShadow=false;w.pools.push(causeway)

  const soap=new T.ShaderMaterial({uniforms:{tm:w.u.tm,grain:{value:pigmentMap},wave:w.resonance.wave,bloom:w.resonance.bloom},
    transparent:true,depthWrite:false,vertexShader:/* glsl */`
    varying vec3 n,p;varying float phase;
    void main(){
      p=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;
      phase=modelMatrix[3].x*1.4+modelMatrix[3].z*.14;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,fragmentShader:/* glsl */`
    varying vec3 n,p;varying float phase;
    uniform sampler2D grain;
    uniform float tm,bloom;
    uniform vec4 wave;
    void main(){
      vec3 N=normalize(n),V=normalize(cameraPosition-p),R=reflect(-V,N);
      // Dream Resonance passes through each film as a travelling change of
      // thickness, so its colours race round the sphere as the front crosses.
      float age=tm-wave.w,front=length(p-wave.xyz)-age*6.5;
      float shimmer=age>0.&&age<8.?exp(-front*front*.16)*(1.-smoothstep(3.5,8.,age)):0.;
      float trail=age>0.&&age<8.?smoothstep(2.6,0.,abs(front+1.6))*(1.-smoothstep(3.5,8.,age)):0.;
      float incidence=clamp(dot(N,V),0.,1.);
      float rim=pow(1.-incidence,2.);
      float swirl=texture2D(grain,vec2(N.x+.42*N.z,N.y)*.19+vec2(phase,.024*tm)).r;
      // Round-trip phase through a draining soap film at three wavelengths.
      float thickness=407.-91.*N.y+41.*sin(phase)+82.*(swirl-.5)+330.*shimmer+90.*trail*sin(front*2.4+N.y*5.)+60.*bloom*sin(tm*1.3+phase);
      float path=2.*thickness*sqrt(1.33*1.33-1.+incidence*incidence);
      vec3 film=.5-.5*cos(6.283185*path/vec3(645.,527.,451.));
      vec3 dome=mix(vec3(.62,.19,.28),vec3(.29,.26,.74),smoothstep(-.76,.86,R.y));
      float key=max(0.,dot(R,normalize(vec3(-.43,.78,.28))));
      float fill=max(0.,dot(R,normalize(vec3(.78,.28,-.45))));
      float gleam=pow(key,245.)+pow(fill,350.)*.63;
      float softbox=pow(key,12.)+.32*pow(fill,18.);
      float arch=pow(max(0.,1.-abs(R.y-.71)),23.);
      vec3 color=dome*(.37+film*.94)+.16*film;
      color+=vec3(.58,.68,1.)*(softbox*.55+arch*.21+rim*.59);
      color+=vec3(2.4,2.22,2.89)*gleam;
      color+=vec3(.9,.38,.21)*rim*max(-N.y,0.);
      color+=film*(.8*shimmer+.42*trail+.2*bloom)+vec3(.7,.82,1.2)*rim*shimmer*.7;
      gl_FragColor=vec4(color,min(1.,.22+rim*.68+gleam+.22*softbox+.13*arch+.2*shimmer+.1*trail));
    }`})
  const skin=new T.SphereGeometry(1,48,32),bead=new T.SphereGeometry(1,18,12)
  const orbs:T.Mesh[]=[]
  for(let i=0;i<80;i++){
    const x=(i%2===0?-1:1)*(.9+w.rand()*7.8),z=-16+w.rand()*33
    const radius=.035+w.rand()**3*1.24
    const orb=w.mesh(radius>.31?skin:bead,soap,x,w.floor(x,z)+radius+.4+w.rand()*6,z)
    orb.scale.setScalar(radius)
    orbs.push(orb)
  }
  // Keep a few films at arm's length over the walkable center of the river.
  for(const [x,y,z,r] of [[.33,1.58,11.9,.37],[-.61,1.48,6.85,.56],[.19,1.72,.47,.29],[1.27,1.26,-6,.62]]){
    const orb=w.mesh(skin,soap,x,y+w.floor(x,z),z)
    orb.scale.setScalar(r);orbs.push(orb)
  }
  bubblesInAir(w,orbs)
  // Recycle a small set of films, born in pairs as a wet step releases.
  const buds=Array.from({length:32},()=>{
    const orb=w.mesh(bead,soap)
    orb.name='Wake bubble';orb.visible=false
    return {orb,birth:-100,x:0,z:0,r:0,phase:0}
  })
  let cursor=0
  w.bud=(x,z,strength)=>{
    for(let i=0;i<2;i++){
      const b=buds[cursor++%buds.length]
      b.birth=w.u.tm.value+i*.14
      b.x=x+(i?1:-1)*.083;b.z=z
      b.r=(.063+w.rand()*.097)*(.7+.4*strength);b.phase=w.rand()*6.28
    }
  }
  w.tick(t=>{
    for(const {orb,birth,x,z,r,phase} of buds){
      const a=t-birth
      orb.visible=a>=0&&a<6.5
      if(!orb.visible)continue
      const lift=step(0,.66,a)
      orb.scale.setScalar(r*lift*step(6.5,4.7,a))
      orb.position.set(x+lift*.28*sin(a*1.46+phase),w.floor(x,z)+a*(.38+1.35*r)+r*lift,z+.14*a+.13*lift*cos(phase+a))
    }
  })
  crownBubbles(w)
  w.sound('pool',1,0,5,.65);w.sound('hum',0,4,-18,.47)
  // The banks were bare from the path to the skyline: meadow grass in tufts,
  // and here and there a pale flower the colour of the river.
  const bank=(x:number,z:number)=>min(16,w.floor(x,z)*Math.exp(-abs(x)*.04))+max(0,abs(x)-5)**1.39*(.27+.11*sin(z*.24))-.1
  const blades:number[]=[],petals:number[]=[]
  for(let i=0;i<2600;i++){
    const x=(w.rand()>.5?1:-1)*(4.25+13*w.rand()**1.5),z=-21+w.rand()*45
    const y=bank(x,z)-.02,h=.07+w.rand()*.11
    for(let j=0;j<7;j++){
      const a=x+w.rand()*.3-.15,b=z+w.rand()*.22-.11
      blades.push(a-.013,y,b,a+.013,y,b,a-.05+w.rand()*.07,y+h*(.68+w.rand()*.52),b+.045)
    }
    if(i%6===0){
      const a=x+.1,t=y+h+.07,r=.034
      petals.push(a-r,t,z,a+r,t,z,a,t+r*1.5,z, a-r,t,z,a,t-r*1.5,z,a+r,t,z)
      blades.push(a-.006,y,z,a+.006,y,z,a,t,z)
    }
  }
  for(const [list,m] of [[blades,new T.MeshStandardMaterial({color:'#5f9a5c',side:T.DoubleSide})],
    [petals,new T.MeshBasicMaterial({color:'#f6c1ea',side:T.DoubleSide})]] as const){
    const tufts=new T.BufferGeometry()
    tufts.setAttribute('position',new T.Float32BufferAttribute(list,3))
    tufts.computeVertexNormals()
    w.mesh(tufts,m).castShadow=false
  }
}

function town(w:World,l:Landscape,pale:boolean){
  const facade=w.mat(pale?'#d4adbb':'#ef9baa','plaster')
  const glass=w.mat(pale?'#75526c':'#793984','ceramic')
  const cap=w.mat('#ff783c','ceramic')
  for(let j=0;j<20;j++){
    const x=sin(j*3.8)*28,z=-32-w.rand()*15
    const h=7+w.rand()*15
    if(j%4===0){
      l.needle(facade,x,-1,z,2,h*1.22)
      continue
    }
    w.box(facade,x,h*.5-1,z,4.14,h+2,4.14)
    for(let i=0;i<6;i++)w.box(glass,x-1.62+i*.64,h*.5,z+2.1,.35,h-.6,.06)
    for(let i=0;i<h;i++)w.box(facade,x,i,z+2.19,4.19,.25,.16)
    if(j%3===0)w.cyl(cap,x,h+2,z,.33,1.89,4.13)
    else if(j%3===1){
      w.box(facade,x,h+.95,z,2.34,2,2.34)
      w.cyl(facade,x,h+3.83,z,.07,1.25,4.31,5)
    }
    else w.ball(cap,x,h+.12,z,1.3)
  }
}

export function spores(w:World){
  const l=new Landscape(w)
  w.light('#f1b1ff','#ad728b',1.52,'#ffa484',2.18,[18,12,1])
  w.sky('#100731','#635aa6','#915780')
  w.fog('#bc8fb2',20,97);l.ridge('#502d40',20,55)
  l.route([0,1.67,17],[0,3.8,-3],53,[[0,1.6,12],[0,1.59,6],[-.5,1.73,1],[.3,1.68,-7],[0,1.67,-15],[0,1.67,-21]],[-6,6,-22,27],'#df7273','#bd8093')
  barrow(w,0,25.8,w.mat('#416044','grass'),'#a58aa6',{flare:'#ffb0c8'},5.9)
  const moss=w.mat('#416044','grass')
  const ebony=w.mat('#312335','rock')
  w.box(ebony,0,-1.67,1,16,3.2,54)
  w.box(w.mat('#855e83','rock'),0,-.17,0,4.3,.34,56)
  w.box(moss,0,-.36,20,20,.65,13)
  w.mesh(new T.RingGeometry(5,11,64),new T.MeshStandardMaterial({color:'#3e2238',side:T.DoubleSide}),0,8.5,18).rotation.x=pi/2
  // Under the cap, gills: fine ribs running from the oculus to the rim, every
  // other one stopping short, lit a little by the ember ring.
  const gills:T.BufferGeometry[]=[]
  for(let i=0;i<72;i++){
    const a=2*pi*i/72,from=i%2?6.6:5.25
    // Where a stalk's trumpet meets the cap the gills stop short of it.
    const stalk=[.983,2.159,4.124,5.3].some(b=>abs(Math.atan2(sin(a-b),cos(a-b)))<.29)
    if(stalk&&i%2)continue
    const len=(stalk?5.35:10.85)-from
    gills.push(new T.BoxGeometry(.05,.16,len).translate(0,0,from+len/2).rotateY(a).translate(0,8.42,18))
  }
  const underside=new T.MeshStandardMaterial({color:'#6b3a55',emissive:'#ff4a22',emissiveIntensity:.042,roughness:.9})
  w.mesh(mergeGeometries(gills),underside).castShadow=false
  // The canopy is a roof to a levitating visitor, oculus included.
  w.ceiling=(x,z)=>Math.hypot(x,z-18)<11.3?8.5:Infinity
  w.mesh(new T.CylinderGeometry(5,5,.8,64,1,true),new T.MeshStandardMaterial({color:'#f88762',emissive:'#ff3c18',emissiveIntensity:.31,side:T.DoubleSide}),0,8.9,18)
  for(const s of signs)for(const d of signs){
    // Each post is a stalk: a swollen foot, a slender waist, and a trumpet
    // that opens into the canopy, with one ember collar where it flares.
    l.lathe('#ad969f',s*6,-.1,18+d*4,1,8.62,[[1.2,0],[1.1,.025],[.86,.07],[.66,.17],[.52,.42],[.5,.62],[.58,.78],[.84,.9],[1.3,.965],[1.75,.995],[1.75,1]])
    const collar=w.mesh(new T.TorusGeometry(.6,.03,8,48),w.mat('#ff8a62','flat',1.25),s*6,6.72,18+d*4)
    collar.rotation.x=pi/2;collar.castShadow=false
    w.round(s*6,18+d*4,.92)
  }
  town(w,l,false)
  for(let i=0;i<36;i++){
    const x=(i%2?-1:1)*(9+w.rand()*23)
    l.rock(ebony,x,-3,-34+w.rand()*46,3+w.rand()*4,5+w.rand()*9,5,.36)
  }
  // Dimpled exine and a warm transmitted fringe. The triplanar fields also
  // cover the spines so each grain has a continuous, pore-covered membrane.
  function pollen(purple:boolean){
    return new T.ShaderMaterial({
      uniforms:{grain:{value:pigmentMap},purple:{value:Number(purple)},tm:w.u.tm,bloom:w.resonance.bloom,wave:w.resonance.wave},
      vertexShader:/* glsl */`
      varying vec3 wp,N,local;
      void main(){
        local=position;
        N=normalize(mat3(modelMatrix)*normal);
        float bump=sin(position.x*11.+position.y*4.)*sin(position.z*14.-position.y*10.);
        vec3 p=position*(1.+.017*bump+.023*sin(position.z*5.+position.x*2.));
        wp=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
      fragmentShader:/* glsl */`
      varying vec3 wp,N,local;
      uniform sampler2D grain;
      uniform float purple,tm,bloom;
      uniform vec4 wave;
      void main(){
        vec3 n=normalize(N),V=normalize(cameraPosition-wp);
        vec3 p=local*.155;
        vec3 w=local*local;
        w=w*w;w/=dot(vec3(1.),w);
        vec3 cell=texture2D(grain,p.yz).rgb*w.x+texture2D(grain,p.xz).rgb*w.y+texture2D(grain,p.xy).rgb*w.z;
        float relief=.016*cell.r+.015*cell.b+.008*cell.g;
        vec3 dx=dFdx(wp),dy=dFdy(wp);
        vec3 a=cross(dy,n),b=cross(n,dx);
        float det=dot(dx,a);
        vec3 perturb=sign(det)*(dFdx(relief)*a+dFdy(relief)*b)/max(abs(det),1.e-7);
        vec3 bump=normalize(n-perturb);
        vec3 key=normalize(vec3(.9,.81,.42));
        float wrap=clamp(.47+.56*dot(key,bump),0.,1.);
        float fringe=pow(1.-clamp(dot(n,V),0.,1.),2.);
        float wax=pow(max(0.,dot(normalize(key+V),bump)),29.);
        float vein=smoothstep(.32,.68,cell.b)*(.24+.76*cell.r);
        vec3 rind=mix(vec3(.86,.024,.044),vec3(.51,.129,.76),purple);
        vec3 flesh=mix(vec3(1.19,.154,.092),vec3(.78,.295,1.16),purple);
        vec3 edge=mix(vec3(1.,.26,.19),vec3(1.,.66,1.36),purple);
        vec3 color=mix(rind,flesh,.39*cell.r+vein*.45);
        color*=mix(.18,1.06,wrap*wrap)*(.64+.62*cell.r+.19*cell.g);
        color+=edge*(fringe*(.29+.79*wrap)+wax*.34+.12*vein);
        color+=vec3(.12,.049,.18)*max(0.,dot(bump,vec3(-.85,.49,.19)));
        // Every grain keeps a faint ember. A note makes the whole drift
        // beat together: three slowing pulses of light from within.
        float beat=tm-wave.w;
        float pulse=bloom*pow(.5+.5*cos(beat*3.9-.4),2.);
        float core=pow(clamp(dot(n,V),0.,1.),1.6);
        vec3 ember=mix(vec3(1.,.42,.12),vec3(.74,.4,1.2),purple);
        color+=ember*(.05+.04*sin(tm*.6+wp.x))*(.4+.6*vein);
        color+=ember*pulse*(.3+.66*core+.6*vein)+edge*pulse*fringe*.8;
        float haze=smoothstep(20.,97.,length(cameraPosition-wp));
        gl_FragColor=vec4(mix(color,vec3(.5,.267,.446),haze*(1.-.5*pulse)),1.);
      }`
    })
  }
  const pink=pollen(true),red=pollen(false)
  const skin=new T.SphereGeometry(1,48,32)
  const points=[[.184,.88],[.163,.973],[.098,1.13],[.067,1.33],[.016,1.67],[0,1.71]]
  const spine=new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),10)
  const spikes=[]
  for(let j=0;j<47;j++){
    const d=new T.Vector3().setFromSphericalCoords(1,Math.acos(1-(2*j+1)/47),j*2.39996)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d)
    const shape=spine.clone(),pos=shape.attributes.position
    for(let i=0;i<pos.count;i++){
      const t=pos.getY(i)-.88
      pos.setY(i,.88+t*(.96+.29*sin(j*6.84)))
      pos.setX(i,pos.getX(i)+t*t*.089*cos(j*3.23))
    }
    shape.computeVertexNormals()
    spikes.push(shape.applyQuaternion(q))
  }
  const spines=mergeGeometries(spikes)
  for(let i=0;i<33;i++){
    const spiky=i%5===0||i===4||i===7||i===16,x=(i%2?1:-1)*(1.57+w.rand()*7.32),y=1.6+w.rand()*7,z=13-w.rand()*42
    const r=.26+w.rand()*1.08
    // Keep the near corner open and separate the large floating clusters.
    const near=z>7&&r>.76
    const sphere=w.mesh(skin,spiky?pink:red,x,near?y+3.46:y,near?z-18:z)
    if(i===18)sphere.position.x-=2.68
    if(i===6)sphere.position.y-=1.05
    sphere.scale.setScalar(r)
    if(spiky)sphere.add(new T.Mesh(spines,pink))
    l.wave(sphere,.27,.54)
    w.tick(t=>sphere.rotation.y=t*.087)
  }
  l.clouds('#d7add8',-1.16,-21,14)
  w.point('#ffb6b5',-3,5,11,53,18)
  l.meadow(2.4,6,-15,14,820)
  for(const s of signs){
    for(let i=0;i<18;i++){
      const z=10-i*1.56,x=s*(5.8+w.rand()*2)
      l.rock(moss,x,-.92,z,2.1,1.15+w.rand(),2.31)
    }
    for(let i=0;i<6;i++) w.mist('#f4b8ff',s*(4+i*2),1,-16+i*4,11,4,.27)
  }
  crownSpores(w)
  w.sound('wind',0,3,2);w.sound('hum',4,4,-14,.6)
}

/** Four stone faces, each punctured by the same tapered, shadow-lined aperture. */
function monument(w:World,x:number,y:number,z:number,r:number,h:number,yaw:number,tone:string){
  const stone=w.mat(tone,'plaster')
  const recess=w.mat('#231938','rock')
  const course=w.mat('#745677','plaster')
  const length=Math.hypot(r,h)
  const wall=new T.Shape()
  wall.moveTo(-r,0);wall.lineTo(r,0);wall.lineTo(0,length);wall.closePath()
  const windowY=length*.61
  const voidShape=new T.Path()
  voidShape.moveTo(-.44,windowY+.27);voidShape.lineTo(.44,windowY+.27)
  voidShape.lineTo(0,windowY-.46);voidShape.closePath()
  wall.holes.push(voidShape)
  const skin=new T.ExtrudeGeometry(wall,{depth:.23,bevelEnabled:false}).translate(0,0,-.23)
  const faces:T.Mesh[]=[]
  const group=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)
  for(let i=0;i<4;i++){
    const m=group.clone().multiply(new T.Matrix4().makeRotationY(i*pi*.5))
      .multiply(new T.Matrix4().makeTranslation(0,0,r)).multiply(new T.Matrix4().makeRotationX(-Math.atan2(r,h)))
    faces.push(w.mesh(skin.clone().applyMatrix4(m),stone))
    w.mesh(new T.PlaneGeometry(1.26,1.32).translate(0,windowY,-.234).applyMatrix4(m),recess)
    for(let j=1;j<24;j++){
      const v=length*j/24
      if(abs(v-windowY)<.43)continue
      const segment=new T.PlaneGeometry(2*r*(1-v/length),.023).translate(0,v,.004)
      w.mesh(segment.applyMatrix4(m),course)
    }
  }
  w.resonance.sacred(x,y+h*.54,z,faces)
  skin.dispose()
}

export function pyramids(w:World){
  const l=new Landscape(w)
  w.light('#879aff','#67537a',1.25,'#b1ceff',4.26,[-22,10,8])
  w.sky('#020423','#1c2b85',null,true)
  w.celestial('moon',[-.56,.36,-1],.028,'#d7eaff')
  w.fog('#384578',19,159)
  l.skyline(w.mat('#15172b','rock'),-3,19,66,2.77)
  const ground=(x:number,z:number)=>{
    const bank=step(-6,16,z+x*.25)
    return -4.65+bank*(4.88+.46*folds(x*.74,z*.68)-x*.156)+.085*folds(x*1.53,z)
       +1.02*Math.exp(-((z-12)**2)/24)*step(3,-7,x)
  }
  w.floor=ground
  const eye=(x:number,z:number):Pt=>[x,ground(x,z)+1.67,z]
  l.route(eye(0,22),[0,2.57,-6],43,[eye(.11,16),eye(1,11),eye(2.4,6),eye(2.8,0),eye(2.6,-7),eye(2,-14)],[-7.6,7.6,-15,29],'#6c7399','#544b71',2.62,3.24)
  w.gaze=[w.look,[-2,3,-14],[4,2,-17],[-1,1,-17],[-2,1,-19],[2,-3,-14],[2,-3,-18]]
  l.terrain(ground,122,105,-9,(x,y,z,up)=>{
    const color=new T.Color('#1c3c39').lerp(new T.Color('#699768'),step(-2,1,y)*(.73+.24*folds(x,z)))
    return color.multiplyScalar(up*.9+.17)
  },'grass',228,180)
  l.meadow(.15,10,4,26,1950)
  const slate=w.mat('#312e45','rock')
  l.escarpment(0,ground(0,27.8),27.8,3.8,4.8,pi,slate,3.4)
  w.gate('sanctum',-6.57,ground(-6.57,19),19,'#ea8765',3.38,4.54,pi/2)
  const threshold=ground(2,-14)
  const masonry=w.mat('#4b4561','rock')
  w.box(masonry,2,threshold+3.46,-15.5,4.86,.89,2.94)
  for(const sign of signs){
    const x=2+sign*1.93
    w.box(masonry,x,threshold+1.39,-15.48,.96,3.59,2.95)
    w.solid(x,-15.48,.96,2.95)
    for(let i=0;i<5;i++){
      const d=(5-i)*.54
      w.box(masonry,2+sign*(2.39+d*.5),threshold-.38+i*.75,-15.7,d,.85,3.03)
    }
  }
  const towers=[
    [-12.29,-18,5.43,11.38,.54,'#ecadd8'],
    [-4.54,-20,6.12,12.41,.7,'#ebc4da'],
    [4.4,-28,6.7,11.3,.59,'#e6b4d8'],
    [12.6,-16.78,5,10,.63,'#eaa4c9']
  ] as const
  for(const [x,z,r,h,angle,tone] of towers){
    monument(w,x,-5.22,z,r,h,angle,tone)
    w.round(x,z,r*1.17)
    w.mist('#84adf4',x,-2.67,z+1.22,19,4.1,.37)
    w.mist('#9dbfff',x,-.66,z-6,29,6.8,.41)
  }
  for(const [x,z,h] of [[-5.3,14.4,21],[4.4,14.8,23],[-9.32,9.3,14],[9.25,8.8,23],[-12.6,3,20],[-12.36,8.6,14]]){
    const base=ground(x,z)
    const bark=w.mat('#2a2123','wood')
    w.cyl(bark,x,base+h*.39,z,h*.009,h*.019,h*.83,12)
    l.pine(x,base+h*.135,z,h*.76,1.18)
    w.round(x,z,h*.019)
    for(let j=0;j<5;j++){
      const a=j*1.257,bx=x+cos(a),bz=z+sin(a)
      w.tube(bark,[[x,base+1,z],[x+.43*cos(a),base+.14,z+.43*sin(a)],[bx,ground(bx,bz)-.19,bz]],.11,7)
    }
  }
  for(let i=0;i<25;i++){
    const x=(i%2?-1:1)*(8+w.rand()*19),z=w.rand()*21+3.6
    l.pine(x,ground(x,z)-.29,z,8+w.rand()*14)
  }
  for(let i=0;i<40;i++){
    const x=w.rand()*15-7,z=8+w.rand()*12
    w.mesh(new T.IcosahedronGeometry(.043+w.rand()*.23,1),slate,x,ground(x,z)-.03,z).scale.y=.48
  }
  crownPyramids(w,towers,ground)
  w.point('#b0c1ff',1,5,10,37,19)
  w.mist('#869acd',3,-1.23,-11,11,3.46,.44)
  w.mist('#bccdff',2,-3.85,-13,28,2.1,.48)
  w.mist('#838ddf',-5,-2.71,-4,25,5.5,.36)
  w.sound('wind',3,2,7);w.sound('hum',-6,1,-7,.6)
}


export function cloud(w:World){
  const l=new Landscape(w)
  w.light('#c5a5d9','#9871a7',1.36,'#ffb9a2',2.45,[-16,18,6])
  w.sky('#160f35','#423672',null,true)
  w.fog('#9980a5',28,122)
  l.route([0,1.67,22],[0,4.87,-6],48,[[.4,1.55,17],[.15,1.6,9],[-1.3,1.45,2],[-1,1.64,-6],[0,1.67,-13],[0,1.67,-21]],[-11,11,-22,30],'#ff9b70','#c29ec5')
  w.box(w.mat('#586633','grass'),0,-.55,0,26.4,1,69)
  w.box(w.mat('#4a2f4c','rock'),0,-3.05,0,25.6,4,68.2)
  w.gate('terrace',-8.42,0,4.14,'#ecbac0',3.6,4.81,pi/2)
  w.gate('mall',9.4,0,3,'#ecbac0',3.6,4.81,-pi/2)
  const road=w.mat('#99709d','plaster')
  w.box(road,0,-.05,0,5,.11,65)
  w.box(road,0,-.04,3,26.4,.11,5)
  w.celestial('sun',[-5,37,-88],.073,'#ff4616',1.65)
  town(w,l,true)
  // A pair of colonnaded observatories terminate the avenue. The glazed
  // clerestory separates a shallow ribbed shell from its circular drum.
  const enamel=w.mat('#c796a6','ceramic',.18),brass=w.mat('#e8ac71','metal',.12)
  const marble=w.mat('#f4bcae','plaster',.17),plum=w.mat('#542f55','ceramic',.08)
  const window=w.mat('#ffab63','flat',.83)
  for(const side of signs){
    const sill=side===1?28.8:-21,z=sill+side*4.57
    w.cyl(plum,0,2.77,z,4.52,4.58,5.55,72)
    w.arch(marble,0,0,sill,4.02,5.03,.37,1.08)
    w.arch(brass,0,0,sill-.038*side,4.76,5.4,.046,1.12)
    w.cyl(marble,0,5.62,z,4.98,4.68,.37,84)
    w.cyl(window,0,5.84,z,4.84,4.84,.089,84)
    w.cyl(plum,0,6.17,z,4.476,4.51,.606,84)
    w.cyl(enamel,0,6.554,z,4.88,4.82,.21,84)
    w.cyl(brass,0,6.71,z,4.635,4.77,.113,84)
    const ribs=24
    for(let i=0;i<ribs;i++){
      const a=i*pi*2/ribs,x=sin(a),v=cos(a)
      if(v*side>0||abs(x)>.51){
        w.cyl(marble,x*4.684,2.71,z+v*4.684,.148,.176,5.44,12)
        w.cyl(brass,x*4.684,5.367,z+v*4.684,.238,.16,.252,12)
        w.cyl(marble,x*4.684,.17,z+v*4.684,.221,.243,.35,12)
      }
      w.box(marble,x*4.53,6.16,z+v*4.53,.129,.582,.19).rotation.y=a
      const rib:Pt[]=[]
      for(let j=0;j<=10;j++){
        const d=j/10,r=4.556-3.68*d
        rib.push([x*r,6.784+1.71*(1-(1-d)**2.12),z+v*r])
      }
      w.tube(brass,rib,.034,14)
    }
    const contour:T.Vector2[]=[]
    for(let j=0;j<=24;j++){
      const d=j/24
      contour.push(new T.Vector2(4.55-3.68*d,6.76+1.71*(1-(1-d)**2.12)))
    }
    w.mesh(new T.LatheGeometry(contour,96),enamel,0,0,z)
    w.cyl(plum,0,8.52,z,.921,1.249,.339,48)
    w.cyl(window,0,9.102,z,.694,.813,.867,48)
    for(let i=0;i<12;i++){
      const a=i*pi/6
      w.cyl(brass,sin(a)*.768,9.092,z+cos(a)*.768,.046,.069,.94,8)
    }
    w.cyl(brass,0,9.609,z,1.012,.972,.19,48)
    w.cyl(marble,0,9.91,z,.195,.927,.456,48)
    w.cyl(brass,0,10.964,z,.024,.153,1.82,24)
    w.glow('#ff9457',0,9.141,z-side*.889,3.8,.29)
    for(const s of signs)w.solid(3.42*s,sill+side*2.3,2.12,4.6)
  }
  for(const s of signs)for(let j=0;j<3;j++)w.round(s*(10+j),12-j*13,3.92)
  crownCloud(w)
  l.clouds('#c4b5de',-3.1,-25,12)
  for(const s of signs){
    w.box('#b3d979',s*2.59,0,9,.21,.08,39)
    for(const [z,d] of [[16.79,21.13],[-5.02,10.64]]){
      w.box(marble,s*3.114,-.013,z,.103,.162,d)
      w.box(plum,s*3.2,-.019,z,.086,.129,d)
    }
  }
  w.sound('wind',-9,3,5);w.sound('hum',0,2,-18,.46)
}
