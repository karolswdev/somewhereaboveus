import * as T from 'three'
import {casting} from './castings'

const {scene}=await casting('emerge')
const castings=new Map<string,T.BufferGeometry>()
scene.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const g=o.geometry as T.BufferGeometry
  g.userData.shared=true
  castings.set(o.name,g)
})
export function emergeGeometry(name:string){
  const g=castings.get(name)
  if(!g)throw new Error('Missing casting in emerge.glb · '+name)
  return g
}
