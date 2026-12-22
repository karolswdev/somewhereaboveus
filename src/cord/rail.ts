import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import type {World} from '../world'
import {prime} from '../prime'

// Vestments. The hall of coats came out as robes, and in the story it is all
// one robe: the ones stood on stands down the far half of the room go from
// child-size, by the rails, to towering under the portrait, the way a visitor
// walks in. The last hanger of the rail, where the hanging ends and the
// standing begins, has nothing on it, and a pair of canvas shoes stands under
// it in the light. Nothing says whose.

/** The height the room cut every standing robe to, and what they are cut to here: the first and the last of a side. */
const cut=2.36,child=1.02,towering=3.18

/** The pair itself (public/models/cord/shoes.glb): made about the point between them, their toes to +x. */
const pair=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)

/** Returns what puts the room back as it was built: Story Mode may be left with the room still standing. */
export function rail(w:World){
  // The room hangs its gowns and stands its robes itself; they are known here by how they were cut.
  const cloth=w.scene.children.filter((o):o is T.Mesh=>o instanceof T.Mesh&&!!o.userData.motion)
  const hung=cloth.filter(o=>Math.abs(o.scale.z-.86)<1e-3),stood=cloth.filter(o=>o.scale.z===1&&Math.abs(o.position.y-.25)<1e-3)
  if(hung.length<8)return ()=>{}
  // Each side by itself, from the rails inward: a child's, then each a head taller than the last.
  const was=stood.map(o=>o.scale.clone())
  for(const side of [-1,1]){
    const row=stood.filter(o=>Math.sign(o.position.x)===side).sort((a,b)=>b.position.z-a.position.z)
    row.forEach((robe,i)=>{
      const u=row.length>1?i/(row.length-1):1,h=child+(towering-child)*u**.9
      // Narrower in the shoulder than it is short: a child's robe is not a small man's.
      robe.scale.set(.2+.8*h/cut,robe.scale.y*h/cut,.2+.8*h/cut)
    })
  }
  // On the right as they come in, the last of its rail: a bare hanger against the wall, with nothing hung beyond
  // it to hide it, and the first and smallest of the standing robes two steps on.
  const right=hung.filter(o=>o.position.x>0),mine=(right.length?right:hung).reduce((best,o)=>o.position.z<best.position.z?o:best)
  mine.visible=false
  const shoes=new T.Group(),side=Math.sign(mine.position.x)||1
  // Under the bare hanger, a step out from the wall, side by side as they were stepped out of.
  const x=mine.position.x-side*.42,z=mine.position.z+.12
  shoes.position.set(x,w.floor(x,z),z)
  shoes.rotation.y=side>0?0:Math.PI
  w.scene.add(shoes)
  let live=true
  // They come with the room, while it is still dissolving in.
  void pair.loadAsync('/models/cord/shoes.glb').then(({scene})=>{
    scene.traverse(o=>{
      const m=o as T.Mesh
      if(!m.isMesh)return
      m.castShadow=m.receiveShadow=true
      // Pale canvas, in the dimmest corner of the hall: given what the primitives' flat cream had.
      ;(m.material as T.MeshStandardMaterial).color.setScalar(1.5)
      for(const t of pictures(m))t.anisotropy=8
    })
    if(!live)return free(scene)
    shoes.add(scene,weight())
    prime(scene)
  },()=>{})
  return ()=>{
    if(!live)return
    live=false
    stood.forEach((robe,i)=>robe.scale.copy(was[i]))
    mine.visible=true
    shoes.removeFromParent()
    free(shoes)
  }
}
/** What the two of them keep the light off, where they touch the floor. */
function weight(){
  const n=48,dots=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i+.5)/n*.4-.2,z=(j+.5)/n*.32-.16
    dots[(j*n+i)*4+3]=165*Math.min(1,[-.066,.066].reduce((a,c)=>a+Math.exp(-(((x+.004)/.128)**6+((z-c)/.050)**4)),0))
  }
  const map=new T.DataTexture(dots,n,n)
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
  const mesh=new T.Mesh(new T.PlaneGeometry(.4,.32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map,color:'#000',transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))
  mesh.position.y=.004
  return mesh
}
const pictures=(m:T.Mesh)=>new Set(Object.values(m.material as T.MeshStandardMaterial).filter((t):t is T.Texture=>!!(t as T.Texture|null)?.isTexture))
/** The shape, the surface and its pictures: the room's own dispose knows only some of them. */
function free(root:T.Object3D){
  root.traverse(o=>{
    const m=o as T.Mesh
    if(!m.isMesh)return
    for(const t of pictures(m))t.dispose()
    ;(m.material as T.Material).dispose();m.geometry.dispose()
  })
}
