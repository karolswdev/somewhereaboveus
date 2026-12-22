// The car in Silver Pools, once its model has come (leak-gallery.glb). Two things a model cannot carry: its wipers go,
// over the wet glass and back, as they went for whoever sat behind them; and the day comes in at its windows.
import * as T from 'three'
import type {World} from '../../world'

/** Radians from upright: the foot of the stroke, the top of it, and where the blades were modelled. */
const down=1.38,up=.12,made=.92
/** Seconds over and back. */
const beat=1.75

/** A blade, standing on its pivot; and where its tip lies on the glass along the stroke, foot to top, evenly, seen from there. */
type Blade={o:T.Object3D,way:T.Vector3[],rest:T.Vector3}
const at=(way:T.Vector3[],f:number,into:T.Vector3)=>{
  const k=Math.min(way.length-2,Math.floor(f*(way.length-1)))
  return into.lerpVectors(way[k],way[k+1],f*(way.length-1)-k).normalize()
}

export function wipe(w:World,scene:T.Object3D){
  const blades:Blade[]=[]
  scene.traverse(o=>{
    const flat=o.userData.way as number[]|undefined
    if(!flat||flat.length<6)return
    const way=Array.from({length:flat.length/3},(_,i)=>new T.Vector3().fromArray(flat,i*3))
    blades.push({o,way,rest:at(way,(down-made)/(down-up),new T.Vector3())})
  })
  if(!blades.length)return
  // Left switched off: it lights the car on its own stage, and nothing of the room. (It stands among the seats.)
  const day=new T.PointLight('#e9ecf6',.9,3.4,1.2)
  day.position.set(0,1.12,-1.62);day.visible=false
  scene.add(day)
  const tip=new T.Vector3()
  let t=0
  w.tick((_,dt)=>{
    if(!scene.parent)return
    t=(t+dt)%beat
    // A crank turns them: slow at both ends, quickest across the middle.
    const f=.5-.5*Math.cos(t/beat*2*Math.PI)
    for(const {o,way,rest} of blades)o.quaternion.setFromUnitVectors(rest,at(way,f,tip))
  })
}
