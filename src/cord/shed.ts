import * as T from 'three'
import type {World} from '../world'

// CORDS THAT WERE LET GO. In the Luminous Grove a cord lies coiled on the
// boards, on the lit edge of the walk, and its loose end runs in across the
// gold: whoever comes along the prints steps over it. It is the visitor's own
// cord with the light gone out of it, one dull grey filament, a couple of
// millimetres thick, that ends in nothing. And the small one has a stub of its
// own, a hand's length, frayed and dead, trailing just past its hem where the
// visitor's goes on glowing. Nothing is said about either.
//
// Drawn as the living cord is (strand.ts): a ribbon turned to the lens along
// the line, never under a pixel and a half across, so it reads as a thread at
// any distance and never as a tube. Unlike the living one it has no light of its
// own: it is lit by the room as the floor it lies on is.

const {PI,sin,cos}=Math
/** Dull: the visitor's cord with the light gone out of it. */
const ash='#959592'
/** What it shows where little light falls on it: grey, as a dull thing is in a dark room, never a glow. */
const dim='#565759'
/** Half its thickness, in metres: about two millimetres across. */
const half=.001
/** The least it is ever drawn, in pixels either side of its middle: wide enough to be found from the walk. */
const least=1.25
const u={view:{value:720},least:{value:least}}
let cloth:T.MeshLambertMaterial|undefined
const dull=()=>cloth??=filament()

function filament(){
  const m=new T.MeshLambertMaterial({color:ash,emissive:dim,transparent:true,depthWrite:false,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,u)
    s.vertexShader='attribute vec3 prev,next;attribute vec4 edge;uniform float view,least;varying float across,core,fade;\n'+s.vertexShader.replace('#include <project_vertex>',/* glsl */`
      vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
      vec3 side=cross((modelViewMatrix*vec4(next-prev,0.)).xyz,mvPosition.xyz);
      float l=length(side),pixel=-mvPosition.z*2./(projectionMatrix[1][1]*view);
      // Its own thickness where that is more than a pixel and a half; otherwise a pixel and a half. A pixel more
      // either side for its edge to fall off in.
      float w=max(edge.y,least*edge.w*pixel),reach=w+pixel;
      mvPosition.xyz+=(l>1e-9?side/l:vec3(1.,0.,0.))*reach*edge.x;
      across=edge.x*reach/pixel;core=w/pixel;fade=edge.z;
      gl_Position=projectionMatrix*mvPosition;`)
    s.fragmentShader='varying float across,core,fade;\n'+s.fragmentShader.replace('#include <alphamap_fragment>',
      '#include <alphamap_fragment>\n  diffuseColor.a*=clamp(core+.5-abs(across),0.,1.)*fade;')
  }
  m.customProgramCacheKey=()=>'dead-filament'
  return m
}

/** Lines of points, each with its thickness (half, metres) and how much of it is there (0..1) along it (u 0..1);
 * `fine` scales the least it is drawn on screen (a thread finer than the cord it came from). */
type Run={pts:T.Vector3[],half:(u:number)=>number,fade:(u:number)=>number,fine?:number}
function filaments(runs:Run[]){
  const pos:number[]=[],prev:number[]=[],next:number[]=[],edge:number[]=[],nor:number[]=[],index:number[]=[]
  let base=0
  for(const {pts,half,fade,fine=1} of runs){
    const n=pts.length
    for(let j=0;j<n;j++){
      const p=pts[j],a=pts[Math.max(0,j-1)],b=pts[Math.min(n-1,j+1)],t=j/(n-1)
      for(const side of [-1,1]){
        pos.push(p.x,p.y,p.z);prev.push(a.x,a.y,a.z);next.push(b.x,b.y,b.z);nor.push(0,1,0)
        edge.push(side,half(t),fade(t),fine)
      }
      // Wound so that the face turned to the lens is the front one: its normal (up) is the one lit.
      if(j<n-1)index.push(base+2*j,base+2*j+2,base+2*j+1,base+2*j+1,base+2*j+2,base+2*j+3)
    }
    base+=2*n
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('prev',new T.Float32BufferAttribute(prev,3))
  g.setAttribute('next',new T.Float32BufferAttribute(next,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  g.setAttribute('edge',new T.Float32BufferAttribute(edge,4))
  g.setIndex(index)
  g.computeBoundingSphere()
  return g
}
function mesh(g:T.BufferGeometry,name:string){
  const m=new T.Mesh(g,dull())
  m.name=name;m.castShadow=false;m.receiveShadow=true
  // Not something the room is built of: no floor is read off it, nobody is kept from standing on it.
  m.userData.plain=true
  // The picture it is drawn into (the mirror floors draw a smaller one).
  m.onBeforeRender=r=>{u.view.value=r.getRenderTarget()?.height??r.domElement.height}
  return m
}

/** The Luminous Grove: the shed cord, on the boards along the lit right-hand edge of the walk under a lamp, its loose
 * end turned in across the gold. Returns what takes it away again. */
export function shed(w:World){
  // The tiles of the walk stand a centimetre proud of the floor the room reports there.
  const cx=1.25,cz=7,lie=(x:number,z:number,up=0)=>new T.Vector3(x,w.floor(x,z)+.013+up,z)
  const pts:T.Vector3[]=[]
  // Three loose turns as it fell, none quite round nor on one centre, each lying a little over the last.
  const turns=3,n=200
  for(let i=0;i<=n;i++){
    const t=i/n,a=.6+t*turns*2*PI,r=.34-.08*t+.027*sin(a*1.7+1)
    pts.push(lie(cx+.06*sin(t*5.2)+cos(a)*r,cz+.05*cos(t*3.7)-.03+sin(a)*r*.9,.005*t))
  }
  // Then away from the coil, in across the walk and the gold down its middle, to where it gives out.
  const last=pts[pts.length-1]
  const tail=new T.CatmullRomCurve3([last,lie(last.x-.32,last.z+.06,.004),lie(.62,cz+.12,.003),lie(.2,cz-.02,.002),
    lie(-.22,cz+.1,.002),lie(-.55,cz+.02,.002),lie(-.78,cz-.1,.002)],false,'centripetal').getPoints(70)
  pts.push(...tail.slice(1))
  const all=pts.length,whole=n/all
  // Thinner toward its end, and at the very end, nothing.
  const g=filaments([{pts,half:t=>half*(t<whole?1:1-.45*(t-whole)/(1-whole)),fade:t=>1-T.MathUtils.smoothstep(t,.9,1)}])
  const m=mesh(g,'A cord that was let go')
  w.scene.add(m)
  return ()=>{m.removeFromParent();g.dispose()}
}

let frayed:T.BufferGeometry|undefined
/** The small one's own: from under its hem, out behind it along the floor, a few frayed threads, and dead. In its own
 * units (it stands at .62). */
export function stub(small:T.Group){
  if(small.getObjectByName('Its stub'))return
  if(!frayed){
    const along=[0,-.16,-.32,-.48,-.64,-.8,-.93].map((z,i)=>new T.Vector3(.08+.03*sin(i*1.7),.04,z-.32))
    const end=along[along.length-1],pts=new T.CatmullRomCurve3(along,false,'centripetal').getPoints(40)
    const runs:Run[]=[{pts,half:()=>half,fade:()=>1}]
    // The end is not cut: it comes apart, into threads finer than it, that give out.
    for(const [a,l] of [[-.5,.1],[-.15,.14],[.2,.12],[.55,.09]]){
      const tip=new T.Vector3(end.x+sin(a)*l,.04,end.z-cos(a)*l),mid=end.clone().lerp(tip,.5).add(new T.Vector3(.012*a,0,0))
      runs.push({pts:[end.clone(),mid,tip],half:()=>half*.4,fade:t=>.8*(1-T.MathUtils.smoothstep(t,.4,1)),fine:.55})
    }
    frayed=filaments(runs)
    // One stub for every room: a room being torn down must not take it along.
    frayed.userData.shared=true
  }
  small.add(mesh(frayed,'Its stub'))
}
