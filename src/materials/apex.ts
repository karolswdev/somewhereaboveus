import * as T from 'three'
import {pigmentMap} from './pigment'
import {spiresGeometry} from './spiresAssets'
import type {World} from '../world'

const {PI,sin,cos}=Math
const TAU=PI*2
const shade=/* glsl */`
varying vec3 local,n,eye;
void main(){
  local=position;
  vec4 p=modelViewMatrix*vec4(position,1.);
  eye=-p.xyz;
  n=normalMatrix*normal;
  gl_Position=projectionMatrix*p;
}`

// A corona of hot bubbles climbs through the core. The outer shell reflects
// two distant strips of light from the curved façade of the observatory.
function plasma(w:World,energy:T.IUniform){
  return new T.ShaderMaterial({
    uniforms:{energy,time:w.u.tm},vertexShader:shade,
    fragmentShader:/* glsl */`
    varying vec3 local,n,eye;
    uniform float energy,time;
    void main(){
      vec3 N=normalize(n),V=normalize(eye),p=normalize(local);
      vec3 R=reflect(-V,N);
      float rim=1.-clamp(dot(N,V),0.,1.);
      float bulge=.4+.2*cos(time*2.7)+.09*sin(time*6.);
      float pole=length(p.xz)+.042*sin(11.*p.y-time*6.+4.*p.z)+.058*cos(4.*p.x-time*3.);
      float flame=exp(-max(0.,p.y+.15)*2.8)*smoothstep(.42,.89,pole);
      flame*=.62+.23*sin(p.z*8.+p.y*3.-time*2.)+.15*sin(p.x*11.+time);
      vec3 gas=mix(vec3(.29,.006,.56),vec3(.48,.054,.61),.6-.4*p.y);
      gas+=vec3(.15,.024,.39)*rim+vec3(1.37,.78,3.)*pow(rim,5.);
      gas+=vec3(.095,.26,.31)*flame*bulge;
      gas+=vec3(.21,.02,.56)*energy*(.35+flame+rim);
      gas+=vec3(1.,1.45,2.)*pow(max(0.,dot(R,normalize(vec3(-.69,.67,-.23)))),95.);
      gl_FragColor=vec4(gas,1.);
    }`})
}

// One draw for both the persistent points inside the shell and the travelling
// fountain. Each seed has its own delay, cone, velocity and extinction time.
function fountain(w:World,clock:T.IUniform){
  const g=new T.BufferGeometry(),pts=[]
  for(let i=0;i<3200;i++)pts.push(w.rand(),w.rand(),w.rand())
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  const m=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{time:w.u.tm,clock},
    vertexShader:/* glsl */`
    uniform float time,clock;
    varying float alpha,pigment;
    void main(){
      float seed=position.z;
      float angle=position.x*6.283185;
      float f=position.y;
      float size=fract(seed*126.33);
      float t=max(0.,clock-.97*seed*seed);
      float activeBurst=step(-.001,clock)*(1.-smoothstep(1.25,2.4,t));
      float residual=step(.876,seed);
      float offset=fract(time*.37+position.z*63.);
      float h=(offset-.5)*.81;
      float r=sqrt(.184-h*h)*(.87+.16*size);
      float rad=.145+t*(.16+f*f*2.73);
      float halo=step(.49,seed)*step(seed,.87);
      rad+=halo*.28;
      vec3 dir=vec3(sin(angle),0.,cos(angle));
      vec3 p=dir*mix(rad,r,residual)+vec3(0.,mix(.303+t*(.58+(1.-f)*2.89+size*1.21)-1.47*t*t,h,residual),0.);
      p.y-=halo*(.22+.43*size+.31*t);
      p+=.022*sin(vec3(16.,12.,17.)*time+121.*position);
      vec4 v=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*v;
      float scintillation=.2+pow(.5+.5*cos(time*11.+seed*283.),4.);
      alpha=scintillation*mix(activeBurst*smoothstep(.001,.08,t),.35*sin(3.14159*offset),residual);
      alpha*=smoothstep(-1.5,-.4,p.y);
      pigment=fract(f*137.);
      gl_PointSize=clamp((9.+29.*size)/(max(1.,-v.z)),1.6,22.);
    }`,
    fragmentShader:/* glsl */`
    varying float alpha,pigment;
    void main(){
      vec2 p=gl_PointCoord-.5;
      float k=exp(-dot(p,p)*27.)+.65*exp(-abs(p.x*p.y)*340.-dot(p,p)*8.);
      gl_FragColor=vec4(mix(vec3(.93,.41,6.),vec3(2.6,.68,4.),pigment),k*alpha);
    }`})
  const obj=new T.Points(g,m)
  obj.name='Crown fountain'
  obj.frustumCulled=false
  return obj
}

export function sage(w:World){
  const c=new T.Group()
  c.position.set(10.5,.35,4)
  c.name='Ecstatic sage'
  c.rotation.y=-PI/2
  w.scene.add(c)
  w.sound('hum',10.5,2.52,4,1)
  const part=(name:string,roughness:number,metalness=0)=>{
    const m=new T.MeshStandardMaterial({roughness,metalness,vertexColors:true,side:T.DoubleSide})
    const obj=new T.Mesh(spiresGeometry('Apex'+name),m)
    obj.name='Ecstatic '+name
    obj.castShadow=obj.receiveShadow=true
    c.add(obj)
    return obj
  }
  part('Chair',.65)
  part('Tiara',.31,.24)
  const torso=part('Gown',.92)
  const head=part('Face',.74)
  head.scale.setScalar(1.296)
  head.add(part('Cap',.57))
  head.position.set(0,1.226,.016)
  const right=part('Forearm',.79)
  const left=right.clone()
  c.add(left)
  left.scale.x=-1
  left.position.set(-.383,.812,.15)
  right.position.set(.383,.812,.15)
  const energy={value:0},clock={value:-1}
  const orb=new T.Mesh(new T.SphereGeometry(.434,56,40),plasma(w,energy))
  orb.position.y=2.17
  orb.name='Crown orb'
  const jet=fountain(w,clock)
  orb.add(jet)
  c.add(orb)
  const warm=w.point('#ffe1b9',9.36,1.97,4.33,1.06,2.85)
  const light=w.point('#a166ff',9.94,2.32,3.68,1.32,3.6)
  const glow=w.glow('#7428ff',10.46,2.61,4,2.4,.42)
  const flash=w.glow('#944bff',10.5,3.08,4,2.95,.36)
  const center=new T.Vector3(10.5,2.52,4)
  w.tick(t=>{
    const elapsed=t-w.resonance.start
    const age=clock.value=elapsed>=0&&elapsed<3.25&&w.resonance.origin.distanceTo(center)<6.7?elapsed:-1
    const pulse=energy.value=T.MathUtils.smoothstep(age,0,.24)*(1-T.MathUtils.smoothstep(age,.79,2.96))
    light.intensity=.68+.071*sin(2.6*t)+pulse*.71
    warm.intensity=1.06+pulse*.38
    flash.visible=pulse>.01
    flash.scale.setScalar(pulse)
    glow.scale.setScalar(1+.06*sin(t*3)+.48*pulse)
    right.rotation.x=-.489*pulse+.01*sin(t*1.88)
    left.rotation.x=right.rotation.x*.92
    right.rotation.y=.106*pulse
    left.rotation.y=-.113*pulse
    head.rotation.x=-.053-.046*pulse+.016*sin(t*1.81)+.024*pulse*sin(t*18)
    head.rotation.y=.057*sin(t*.71)
    const breath=.004*sin(t*1.81)+.008*pulse*sin(t*18)
    torso.scale.y=1+breath
    head.position.y=1.226+breath
    c.userData.burst=pulse
  })
}

export function prism(w:World,y:number){
  const m=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,
    uniforms:{time:w.u.tm},vertexShader:shade,
    fragmentShader:/* glsl */`
    varying vec3 local,n,eye;
    uniform float time;
    void main(){
      vec3 N=normalize(n),V=normalize(eye),R=reflect(-V,N);
      float f=1.-abs(dot(N,V));
      float channel=.5+.5*sin(local.y*3.1+time*.87+R.x*4.);
      vec3 color=mix(vec3(.12,.45,.97),vec3(1.,.18,.44),channel);
      color+=vec3(1.,.62,.35)*pow(f,2.);
      color+=vec3(.86,.95,1.34)*exp(-9.*length(local));
      gl_FragColor=vec4(color,.26+.36*f);
    }`})
  const group=new T.Group()
  group.name='Triangular prism'
  const geo=new T.ConeGeometry(1.18,1.81,3).toNonIndexed()
  geo.computeVertexNormals()
  group.add(new T.Mesh(geo,m))
  const edge=w.mat('#ffd1ac','flat',1.8)
  for(let j=0;j<3;j++){
    const a=TAU*j/3,b=TAU*(j+1)/3
    group.add(w.tube(edge,[[0,.905,0],[1.18*sin(a),-.905,1.18*cos(a)]],.008,2))
    group.add(w.tube(edge,[[1.18*sin(a),-.905,1.18*cos(a)],[1.18*sin(b),-.905,1.18*cos(b)]],.011,2))
  }
  group.position.set(0,y,3)
  w.scene.add(group)
  const heart=w.ball(w.mat('#ffd59b','flat',4.6),0,y,3,.092)
  heart.userData.live=true
  w.glow('#ffc68c',0,y,3,2.14,.47)
  w.tick(t=>{
    group.rotation.y=.21*t
    group.position.y=heart.position.y=y+.099*sin(t*.997)
  })
}

// Broad grazing reflections on the inner pane, kept faint enough that
// the district remains visible through the glass from inside and out.
export function glazing(){
  return new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,vertexShader:shade,
    fragmentShader:/* glsl */`
    varying vec3 n,eye,local;
    void main(){
      vec3 N=normalize(n),V=normalize(eye),r=reflect(-V,N);
      float f=pow(1.-abs(dot(N,V)),2.);
      float panel=pow(.5+.5*cos(24.*atan(local.x,local.z)),64.);
      float strip=pow(.5+.5*sin(18.*r.x+6.*r.y),17.);
      gl_FragColor=vec4(vec3(.17,.13,.26)+vec3(.18,.22,.21)*strip,.052+.16*panel+.11*f+.035*strip);
    }`})
}

// Cumulus caps over the continuous fog volume. Each crest advects in world
// coordinates so the turbulence flows from one puff into the next.
export function billows(w:World){
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:w.u.tm,grain:{value:pigmentMap}},
    vertexShader:`
    varying vec3 p,N,eye;
    uniform float time;
    void main(){
      vec4 site=instanceMatrix*vec4(position,1.);
      float phi=time*.53+instanceMatrix[3].x*1.38+instanceMatrix[3].z*2.8;
      site.xy+=vec2(.48*sin(phi),.27*cos(1.24*phi));
      p=site.xyz;
      N=normal;
      eye=cameraPosition-p;
      gl_Position=projectionMatrix*viewMatrix*site;
    }`,
    fragmentShader:`
    varying vec3 p,N,eye;
    uniform float time;
    uniform sampler2D grain;
    void main(){
      vec3 n=normalize(N);
      vec2 uv=vec2(p.x+p.z*.47,p.y-.14*p.z)*.162+vec2(-.023,-.067)*time;
      vec4 a=texture2D(grain,uv);
      vec4 b=texture2D(grain,uv*1.57+a.r*.084+vec2(time*.03,0.));
      float shape=dot(n,normalize(eye))*.74+a.r*.63+b.r*.52;
      float density=smoothstep(.86,1.39,shape);
      float near=smoothstep(1.6,4.1,length(eye));
      float back=.34+.32*n.y+.37*b.r+.19*a.a;
      vec3 tint=mix(vec3(.29,.21,.76),vec3(1.,.89,1.34),back);
      gl_FragColor=vec4(tint,near*density*.66);
    }`})
  const obj=new T.InstancedMesh(new T.SphereGeometry(1,20,12),m,26)
  for(let i=0;i<26;i++){
    const a=1.42+i*2.39,r=1.36+.7*w.rand(),h=.72+.59*w.rand()
    const pos=new T.Matrix4().makeScale(r,h,r*.91)
    const s=i%2?1:-1
    pos.setPosition(s*(2.581+.711*sin(a+1.17)+.74*w.rand()),.33+.67*w.rand(),-17-.58*i)
    obj.setMatrixAt(i,pos)
  }
  w.scene.add(obj)
}

// Drive each trailing shoe from the very same weighted stride poses as the
// moving hem. The feet alternately plant, roll onto the toe, then lift.
export function strides(w:World,actor:T.Group){
  const robe=actor.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
  const m=robe.material
  const prior=m.onBeforeCompile
  const key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-skyrun'
  m.alphaHash=true
  m.onBeforeCompile=(shader,renderer)=>{
    prior(shader,renderer)
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      float hem=1.-smoothstep(.0,.93,position.y);
      transformed.y+=hem*(.22+.047*sin(tm*6.4+position.x*5.)+.086*max(0.,-position.z));
      transformed.z-=hem*.39*max(0.,-position.z);
      #include <project_vertex>
    `)
  }
  const leather=w.mat('#211624','ceramic')
  const feet:{s:number,shoe:T.Mesh,shin:T.Mesh}[]=[]
  for(const s of [-1,1]){
    const shoe=w.ball(leather,0,0,0,.068,.074,.145)
    const shin=w.cyl(leather,0,0,0,.078,.049,.46,10)
    actor.add(shoe,shin)
    feet.push({s,shoe,shin})
  }
  w.gaits.push(()=>{
    let x=0,y=0
    const weights=robe.morphTargetInfluences!
    for(let i=0;i<6;i++){
      x+=weights[i]*cos(i*PI/3)
      y+=weights[i]*sin(i*PI/3)
    }
    for(const {s,shoe,shin} of feet){
      const offset=s*y*.313
      const lift=.118*Math.max(0,s*x)
      shoe.rotation.x=.52*Math.max(0,-s*y)
      shoe.position.set(s*.102,.079+lift,offset+.048)
      shin.position.set(s*.102,.279+lift,offset*.58)
      shin.rotation.x=-offset*1.92
    }
  })
}
