import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'

// Real things from below: photographed CC0 models in public/models/cord, asked
// for only when the room that shows them is built (credits in CREDITS.md).
// Nothing is fetched while Story Mode is off.

let loader:GLTFLoader|undefined
/** The scene of public/models/cord/<name>.glb, a fresh copy each time, to be let go with `release`. */
export async function real(name:string):Promise<T.Group>{
  loader??=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const g=await loader.loadAsync('/models/cord/'+name+'.glb')
  return g.scene
}

const maps=['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap'] as const
/** Frees what `real` made: geometry, materials and their pictures. */
export function release(root:T.Object3D){
  root.removeFromParent()
  root.traverse(o=>{
    const m=o as T.Mesh
    if(!m.isMesh)return
    m.geometry.dispose()
    for(const k of [m.material].flat()){
      const r=k as unknown as Record<string,unknown>
      for(const t of maps)(r[t] as T.Texture|undefined)?.dispose?.()
      k.dispose()
    }
  })
}
