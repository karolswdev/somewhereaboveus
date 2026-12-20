import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Every Blender casting is asked for at once, so the kits arrive side by
// side rather than one after another. index.html preloads the same files.
const names=['spires','second','emerge','vestments','night','foliage','geology',
  'skymall_crown','crown_interiors','crown_ceremony','crown_exteriors','crown_gardens','crown_grove'] as const
const loader=new GLTFLoader()
const pending=new Map(names.map(name=>[name,loader.loadAsync('/models/'+name+'.glb')]))
// A failure is reported by whichever module awaits the kit.
for(const p of pending.values())p.catch(()=>{})
export const casting=(name:typeof names[number])=>pending.get(name)!
