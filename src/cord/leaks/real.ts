// The thing as it really was. Each leak is first built from primitives
// (one.ts .. seven.ts): that is where it stands, how big it is and what its
// box is. Its photograph follows: the same thing composed in Blender from
// photo-scanned objects and real surfaces (public/models/cord/leak-<room>.glb,
// sources in CREDITS.md), in the same frame, and fetched only for the room
// being stood in. When it arrives it takes the place of the primitives. If it
// never does, the primitives stay: nothing is ever left empty.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {World} from '../../world'
import type {RoomId} from '../script'

const loader=new GLTFLoader()

/** Every map a material carries: the room's own dispose frees only `map`. */
const maps=['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap','bumpMap'] as const

/** One plain PBR surface per material, with its maps: no clearcoat, sheen or transmission passes. */
function standard(m:T.Material,cache:Map<T.Material,T.MeshStandardMaterial>){
  let s=cache.get(m)
  if(s)return s
  const from=m as T.MeshStandardMaterial
  s=from.isMeshStandardMaterial&&!(from as T.MeshPhysicalMaterial).isMeshPhysicalMaterial?from:T.MeshStandardMaterial.prototype.copy.call(new T.MeshStandardMaterial(),from)
  if(s!==from){
    // Glass (a clock's cover, a lamp's lens) was drawn by transmission: here it is a thin clear film over what is behind it.
    if((from as T.MeshPhysicalMaterial).transmission>0){s.transparent=true;s.depthWrite=false;s.opacity=Math.min(s.opacity,.12)}
    from.dispose()
  }
  // A lamp's lens or a dial may be lit: no brighter than its own colour.
  s.emissiveIntensity=Math.min(s.emissiveIntensity,1)
  const held=maps.map(k=>s[k]).filter((t):t is T.Texture=>!!t)
  s.addEventListener('dispose',()=>{for(const t of held)t.dispose()})
  cache.set(m,s)
  return s
}

/** One draw per surface: the parts that share a material are baked into one mesh in the frame of the whole, as the
 * primitives were. What moves (the clock's hands) and what is mirrored stays its own. */
function bake(scene:T.Object3D){
  scene.updateMatrixWorld(true)
  const bins=new Map<string,T.Mesh[]>()
  scene.traverse(o=>{
    const m=o as T.Mesh
    if(!m.isMesh||Array.isArray(m.material)||/_hand$/.test(m.name)||m.matrixWorld.determinant()<0)return
    const key=`${m.material.uuid}|${Object.keys(m.geometry.attributes).sort()}|${!!m.geometry.index}`
    bins.set(key,[...bins.get(key)??[],m])
  })
  for(const parts of bins.values()){
    if(parts.length<2)continue
    const merged=mergeGeometries(parts.map(m=>m.geometry.clone().applyMatrix4(m.matrixWorld)))
    if(!merged)continue
    const one=new T.Mesh(merged,parts[0].material)
    for(const m of parts){m.removeFromParent();m.geometry.dispose()}
    scene.add(one)
  }
}

/** The wall clock keeps the real time with its own hands: each turned about the middle of the face. */
function keep(w:World,group:T.Object3D,scene:T.Object3D){
  const hands=(['hours','minute','second'] as const).map(n=>scene.getObjectByName(`wall_clock_${n}_hand`) as T.Mesh|undefined)
  if(hands.some(h=>!h))return
  group.updateMatrixWorld(true)
  const centre=group.localToWorld(new T.Vector3()),face=new T.Vector3(0,0,1).transformDirection(group.matrixWorld)
  const set=hands.map(h=>{
    const hand=h!,inv=hand.parent!.matrixWorld.clone().invert()
    const pivot=centre.clone().applyMatrix4(inv),axis=face.clone().transformDirection(inv).normalize()
    // Where it points at rest: its farthest point from the middle, clockwise from twelve.
    const p=hand.geometry.attributes.position,v=new T.Vector3(),tip=new T.Vector3()
    let far=-1
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).applyMatrix4(hand.matrix)
      const d=v.distanceToSquared(pivot)
      if(d>far){far=d;tip.copy(v)}
    }
    tip.sub(pivot).applyMatrix4(group.matrixWorld.clone().invert().multiply(hand.parent!.matrixWorld).setPosition(0,0,0))
    return {hand,pivot,axis,rest:Math.atan2(tip.x,tip.y),at:hand.position.clone(),turn:hand.quaternion.clone()}
  })
  const q=new T.Quaternion()
  let shown=-1
  w.tick(()=>{
    const tick=Math.floor(Date.now()/1000)
    if(tick===shown||!group.parent)return
    shown=tick
    const now=new Date(),s=now.getSeconds(),m=now.getMinutes()+s/60,h=now.getHours()%12+m/60
    ;[h/12,m/60,s/60].forEach((f,i)=>{
      const {hand,pivot,axis,rest,at,turn}=set[i]
      q.setFromAxisAngle(axis,-(f*2*Math.PI-rest))
      hand.position.copy(at).sub(pivot).applyQuaternion(q).add(pivot)
      hand.quaternion.copy(turn).premultiply(q)
    })
  })
}

/** Fetch the room's photograph and, when it comes, stand it in `group` in place of the primitives.
 * Resolves true once it stands there; false where there is none or it could not be had. */
export function photograph(room:RoomId,w:World,group:T.Group):Promise<boolean>{
  return loader.loadAsync(`/models/cord/leak-${room}.glb`).then(gltf=>{
    const scene=gltf.scene,cache=new Map<T.Material,T.MeshStandardMaterial>()
    bake(scene)
    scene.traverse(o=>{
      const m=o as T.Mesh
      if(!m.isMesh)return
      m.material=Array.isArray(m.material)?m.material.map(x=>standard(x,cache)):standard(m.material,cache)
      m.castShadow=m.receiveShadow=true
      // As the primitives were: drawn ahead of the room's waters and films of light, and hidden like a solid.
      m.renderOrder=-1
    })
    // The primitives go, all but nothing: their box was taken when the room was built and stays the thing's.
    for(const old of [...group.children]){
      old.removeFromParent()
      old.traverse(o=>{
        const m=o as T.Mesh
        if(!m.isMesh)return
        m.geometry.dispose()
        for(const x of [m.material].flat())x.dispose()
      })
    }
    group.add(scene)
    if(room==='suite')keep(w,group,scene)
    return true
  },()=>false)
}
