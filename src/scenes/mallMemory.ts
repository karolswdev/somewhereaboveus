import * as T from 'three'
import {zones,type World} from '../world'
import {journey} from '../journey'
import {pigmentMap} from '../materials/pigment'
import type {Atrium} from './mallCrown'

// What Skymall keeps of the journey, and what two discs awake together
// do to the room. None of it is ever written on the screen.
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending} as const
const {sin,cos,hypot}=Math

/** A seeded stream, so every visitor finds the same sky. */
function stream(seed:number){
  let s=seed>>>0
  return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}

type Lid=[x:number,z:number,width:number,depth:number]
/** Hair-thin gold threads between the stars above the coffers. Each realm
 * the visitor has walked through lights one figure in the vault. */
export function constellations(w:World,a:Atrium,lids:Lid[],y:number){
  const realms=zones.map(z=>z.id).filter(id=>id!=='mall')
  const quads:number[]=[],along:number[]=[],lit:number[]=[],order:number[]=[]
  const stars:number[]=[],starLit:number[]=[],starPhase:number[]=[]
  // Nave lids come first in the list and carry two figures each.
  const slots=lids.flatMap((lid,i)=>i<7?[lid,lid]:[lid])
  let known=0
  realms.forEach((id,k)=>{
    const [cx,cz,width,depth]=slots[k%slots.length]
    const half=k<14?(k%2?-.25:.25):0
    const rand=stream(k*7919+17)
    const on=journey.has(id)?1:0
    if(on)known++
    // A short wandering chain with one branch: a figure, not a scribble.
    const points:[number,number][]=[]
    let angle=rand()*6.28
    let px=cx+width*(half+(rand()-.5)*.24),pz=cz+depth*(rand()-.5)*.5
    const count=4+Math.floor(rand()*3)
    for(let i=0;i<count;i++){
      points.push([px,pz])
      angle+=(rand()-.5)*2.1
      const reach=.75+rand()*.9
      px=T.MathUtils.clamp(px+cos(angle)*reach,cx+width*(half-.24),cx+width*(half+.24))
      pz=T.MathUtils.clamp(pz+sin(angle)*reach,cz-depth*.44,cz+depth*.44)
    }
    const edges:[number,number][]=points.slice(1).map((_,i)=>[i,i+1])
    const spur=1+Math.floor(rand()*(count-2))
    points.push([points[spur][0]+(rand()-.5)*1.1,points[spur][1]+(rand()-.5)*1.1])
    edges.push([spur,count])
    const rank=on?known:0
    for(const [i,j] of edges){
      const [x0,z0]=points[i],[x1,z1]=points[j]
      const length=hypot(x1-x0,z1-z0)||1,nx=-(z1-z0)/length*.05,nz=(x1-x0)/length*.05
      quads.push(x0-nx,y,z0-nz,x0+nx,y,z0+nz,x1+nx,y,z1+nz,x0-nx,y,z0-nz,x1+nx,y,z1+nz,x1-nx,y,z1-nz)
      along.push(0,-1,0,1,1,1,0,-1,1,1,1,-1)
      for(let v=0;v<6;v++){lit.push(on);order.push(rank)}
    }
    for(const [x,z] of points){
      stars.push(x,y-.01,z);starLit.push(on);starPhase.push(rand())
    }
  })
  const uniforms={tm:w.u.tm,born:{value:-1},breath:a.breath,converge:a.converge,total:{value:Math.max(1,known)}}
  const threadGeo=new T.BufferGeometry()
  threadGeo.setAttribute('position',new T.Float32BufferAttribute(quads,3))
  threadGeo.setAttribute('along',new T.Float32BufferAttribute(along,2))
  threadGeo.setAttribute('lit',new T.Float32BufferAttribute(lit,1))
  threadGeo.setAttribute('rank',new T.Float32BufferAttribute(order,1))
  const ignite=/* glsl */`
    uniform float tm,born,breath,converge,total;
    // Figures kindle one after another once the room has drawn breath.
    float ignite(float rank){
      float age=tm-born-1.2-5.5*(rank-1.)/total;
      return born<0.?0.:smoothstep(0.,2.6,age)*breath;
    }`
  const threads=new T.Mesh(threadGeo,new T.ShaderMaterial({...additive,side:T.DoubleSide,uniforms,
    vertexShader:/* glsl */`
      attribute vec2 along;attribute float lit,rank;varying vec2 v;varying float glow;
      ${ignite}
      void main(){v=along;glow=lit*ignite(rank);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:/* glsl */`
      varying vec2 v;varying float glow;uniform float tm,converge;
      void main(){
        // A hair of gold inside a faint breath of glow, so it survives distance.
        float core=exp(-v.y*v.y*22.)+.22*(1.-abs(v.y));
        float pulse=.72+.28*sin(v.x*9.-tm*.9);
        gl_FragColor=vec4(mix(vec3(1.,.6,.16),vec3(1.,.84,.5),core*core),core*pulse*glow*(.85+.8*converge));
      }`}))
  threads.frustumCulled=false;threads.name='Constellation threads';threads.renderOrder=3
  const starGeo=new T.BufferGeometry()
  starGeo.setAttribute('position',new T.Float32BufferAttribute(stars,3))
  starGeo.setAttribute('lit',new T.Float32BufferAttribute(starLit,1))
  starGeo.setAttribute('phase',new T.Float32BufferAttribute(starPhase,1))
  const points=new T.Points(starGeo,new T.ShaderMaterial({...additive,uniforms,
    vertexShader:/* glsl */`
      attribute float lit,phase;varying float e;varying vec3 hue;
      ${ignite}
      void main(){
        vec4 q=modelViewMatrix*vec4(position,1.);
        float twinkle=.7+.3*sin(tm*(.6+1.7*phase)+phase*40.);
        float woke=lit*ignite(1.+phase*total);
        // Unvisited stars stay faint and cool; remembered ones turn to gold.
        e=(.16+.2*breath+1.05*woke+.5*converge*lit)*twinkle;
        hue=mix(vec3(.62,.72,1.2),vec3(1.,.72,.3),woke);
        gl_PointSize=clamp((46.+90.*woke)/max(1.,-q.z),1.5,9.);
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:/* glsl */`
      varying float e;varying vec3 hue;
      void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(hue,(exp(-r*r*7.)+.3*exp(-r*r*1.8))*e*step(r,1.));}`}))
  points.frustumCulled=false;points.name='Constellation stars'
  w.scene.add(threads,points)
  w.tick(t=>{if(uniforms.born.value<0&&a.breath.value>.02)uniforms.born.value=t})
  return {known,total:realms.length}
}

/** The hush of gold and rose that crosses the whole terrazzo in a convergence. */
export function convergenceFloor(w:World,a:Atrium){
  const centre={value:new T.Vector2()},born={value:-100}
  const m=new T.ShaderMaterial({...additive,
    uniforms:{tm:w.u.tm,grain:{value:pigmentMap},power:a.converge,centre,born},
    vertexShader:/* glsl */`varying vec3 wp;varying vec2 v;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:/* glsl */`
      varying vec3 wp;varying vec2 v;uniform float tm,power,born;uniform vec2 centre;uniform sampler2D grain;
      void main(){
        vec2 p=wp.xz-centre;
        float d=length(p),age=tm-born,t=tm*.03;
        // A net of light slides under two slow rings leaving the twin shafts.
        float n1=texture2D(grain,wp.xz*.021+vec2(t,t*.6)*.3).r,n2=texture2D(grain,wp.xz*.033-vec2(t*.8,-t*.5)*.3).g;
        float web=pow(clamp(1.-abs(n1-n2)*3.2,0.,1.),2.2);
        float rings=0.;
        for(int i=0;i<3;i++){float k=d-mod(age*2.3+float(i)*13.,39.);rings+=exp(-k*k*.5);}
        float breath=.5+.5*sin(d*.9-tm*1.4);
        vec3 c=mix(vec3(1.,.74,.36),vec3(1.,.5,.62),smoothstep(3.,24.,d)+.25*n1);
        vec2 q=v*2.-1.;
        float edge=(1.-smoothstep(.86,1.,abs(q.x)))*(1.-smoothstep(.9,1.,abs(q.y)));
        float near=smoothstep(.4,2.2,distance(wp,cameraPosition));
        gl_FragColor=vec4(c,(web*(.2+.16*breath)+rings*.3)*power*edge*near);
      }`})
  const sheet=w.mesh(new T.PlaneGeometry(32.6,71).rotateX(-Math.PI/2),m,0,.04,0)
  sheet.castShadow=false;sheet.userData.live=true;sheet.name='Convergence floor'
  w.tick(()=>{
    sheet.visible=a.converge.value>.004
    centre.value.set(a.focus.x,a.focus.z);born.value=a.focus.born
  })
}

let arrivals=0
/** After three realms and more, a lone watcher sometimes keeps the far
 * rail above the escalators, looking down the length of the light. */
export function balconyWitness(w:World){
  const walked=journey.count-(journey.has('mall')?1:0)
  const here=walked>=3&&(arrivals+++walked)%3!==1
  if(!here)return
  // Beside the arch, not in it: the way through stays clear.
  const figure=w.figure(2.7,5.2,-27.75,'#2f2c7c',-.1,undefined,1.07,false,true)
  figure.name='Balcony witness'
  w.round(2.7,-27.75,.36,5.2,7.4)
  w.glow('#93a6ff',2.7,6.75,-27.6,1.5,.16)
  return figure
}
