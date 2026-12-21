import * as T from 'three'
import type {World} from '../world'

// CORDS THAT WERE LET GO. In one corner of the Luminous Grove, off the
// boards, a cord lies coiled on the ground like a skin something has crawled
// out of: dull, unlit, and ending in nothing. And the small one has a stub of
// its own, a hand's length, frayed and dead, trailing just past its hem where
// the visitor's goes on glowing. Nothing is said about either.

const {PI,sin,cos}=Math
/** Dull: the colour of the visitor's cord with the light gone out of it. */
const ash='#a49e92'
let cloth:T.MeshLambertMaterial|undefined
const dull=()=>cloth??=new T.MeshLambertMaterial({color:ash})

/** A tube along `pts` whose radius follows `r(u)` from 0 at its start to 1 at its end, flattened a little where it lies. */
function hose(pts:T.Vector3[],segments:number,r:(u:number)=>number,flat=.62){
  const path=new T.CatmullRomCurve3(pts),g=new T.TubeGeometry(path,segments,1,7,false),pos=g.attributes.position,c=new T.Vector3(),v=new T.Vector3()
  for(let i=0;i<=segments;i++){
    const u=i/segments
    path.getPointAt(u,c)
    for(let j=0;j<=7;j++){
      const k=i*8+j
      v.fromBufferAttribute(pos,k).sub(c).multiplyScalar(r(u))
      v.y*=flat
      pos.setXYZ(k,c.x+v.x,c.y+v.y,c.z+v.z)
    }
  }
  g.computeVertexNormals()
  return g
}

/** The Luminous Grove: the shed cord, on the open ground off the right-hand rail, between two of its lamps, where it can be
 * seen from the boards over the rail (further out it was behind a shrub). Returns what takes it away again. */
export function shed(w:World){
  const x0=4.6,z0=6.2,y0=w.floor(x0,z0),pts:T.Vector3[]=[]
  // Two loose turns, the inner one lying over the outer, and a tail that runs off toward the trees and gives out.
  for(let i=0;i<=34;i++){
    const u=i/34,a=u*PI*4.3+.4,rad=.46-.24*u
    pts.push(new T.Vector3(x0+cos(a)*rad,y0+.03+.035*u+.02*sin(a*3),z0+sin(a)*rad))
  }
  const last=pts[pts.length-1]
  for(const [dx,dz] of [[.18,.1],[.45,.12],[.8,.02],[1.1,-.16],[1.32,-.2]])pts.push(new T.Vector3(last.x+dx,y0+.025,last.z+dz))
  // Thinner along its length, and at the very end, nothing.
  const g=hose(pts,140,u=>.024*(1-.35*u)*(u<.93?1:1-(u-.93)/.07*.92))
  const mesh=new T.Mesh(g,dull())
  mesh.name='A cord that was let go';mesh.castShadow=false;mesh.receiveShadow=true
  w.scene.add(mesh)
  return ()=>{mesh.removeFromParent();g.dispose()}
}

let frayed:T.BufferGeometry|undefined
/** The small one's own: from under its hem, out behind it, a few frayed threads, and dead. In its own units (it stands at .62). */
export function stub(small:T.Group){
  if(small.getObjectByName('Its stub'))return
  if(!frayed){
    const parts:T.BufferGeometry[]=[hose([0,-.16,-.32,-.48,-.64,-.8,-.93].map((z,i)=>new T.Vector3(.08+.03*sin(i*1.7),.04,z-.32)),28,u=>.034*(1-.2*u),.7)]
    // The end is not cut: it comes apart.
    for(const [a,l] of [[-.5,.1],[-.15,.14],[.2,.12],[.55,.09]]){
      const e=new T.Vector3(.08+sin(a)*l,.04,-1.25-cos(a)*l)
      parts.push(new T.CylinderGeometry(.004,.009,l,4).rotateX(PI/2).rotateY(-a).translate((.08+e.x)/2,.04,(-1.25+e.z)/2))
    }
    for(const p of parts){p.deleteAttribute('uv');if(p.index)parts[parts.indexOf(p)]=p.toNonIndexed()}
    frayed=mergeAll(parts)
  }
  const m=new T.Mesh(frayed,dull())
  m.name='Its stub';m.castShadow=false
  small.add(m)
}
function mergeAll(gs:T.BufferGeometry[]){
  const out=new T.BufferGeometry(),pos:number[]=[],nor:number[]=[]
  for(const g of gs){
    const n=g.index?g.toNonIndexed():g
    pos.push(...n.attributes.position.array);nor.push(...n.attributes.normal.array)
  }
  out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('normal',new T.Float32BufferAttribute(nor,3))
  return out
}
