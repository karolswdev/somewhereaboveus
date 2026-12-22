import * as T from 'three'

// Something that will walk into the picture later: drawn once, a piece a frame, where nobody sees it, while the room
// is still dissolving in. A program that is compiled is not yet ready: the driver finishes it, and its pictures are
// sent up, on the first frame it is really drawn, and that frame used to be the one the thing appeared in.
const queue:T.Object3D[]=[]
/** A layer nothing else uses. */
const alone=30
let plate:T.WebGLRenderTarget|undefined

/** Have everything under `root` drawn unseen, in the scene it stands in. */
export function prime(root:T.Object3D){
  root.traverse(o=>{if((o as T.Mesh).material)queue.push(o)})
}
/** Is anything still to be drawn so? */
export const priming=()=>queue.length>0
/** The next piece, after the picture is drawn. A piece is nothing much where the machine has met its programs before.
 * Where it has not, the first already holds the frame up: then the rest go with it, one stop and not a dozen. */
export function primeNext(r:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,flares:T.Light[]){
  if(!queue.length)return
  const from=performance.now()
  do{
    const o=queue.shift()!
    // A lamp that comes and goes in the room makes other programs of it: with the lamp the other way, then as it is.
    if(flares.length){
      for(const l of flares)l.visible=!l.visible
      try{unseen(o,r,scene,camera)}finally{for(const l of flares)l.visible=!l.visible}
    }
    unseen(o,r,scene,camera)
  }while(queue.length&&performance.now()-from>24)
}
/** One piece of it, through `camera`, onto a plate a few dots across with the formats of the picture itself. */
function unseen(o:T.Object3D,r:T.WebGLRenderer,scene:T.Scene,camera:T.Camera){
  const hidden:T.Object3D[]=[],lights:T.Object3D[]=[]
  let top=o
  for(let p:T.Object3D|null=o;p;p=p.parent){top=p;if(!p.visible)hidden.push(p)}
  // Its room has gone, or it has.
  if(top!==scene)return
  plate??=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:0,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)})
  const target=r.getRenderTarget(),mask=camera.layers.mask,shadows=r.shadowMap.needsUpdate,culled=o.frustumCulled,sorts=r.sortObjects
  // Lit by the lamps that light the room (they are part of its programs), and nothing else drawn.
  scene.traverseVisible(l=>{if((l as T.Light).isLight&&l.layers.test(camera.layers))lights.push(l)})
  try{
    for(const l of lights)l.layers.enable(alone)
    for(const p of hidden)p.visible=true
    o.layers.enable(alone);o.frustumCulled=false
    camera.layers.set(alone);r.shadowMap.needsUpdate=false
    // Unsorted: to sort it three would measure it once and for all, and its dust has not yet found its places.
    r.sortObjects=false
    r.setRenderTarget(plate)
    r.render(scene,camera)
  }finally{
    r.sortObjects=sorts
    r.shadowMap.needsUpdate=shadows;camera.layers.mask=mask
    o.frustumCulled=culled;o.layers.disable(alone)
    for(const p of hidden)p.visible=false
    for(const l of lights)l.layers.disable(alone)
    r.setRenderTarget(target)
  }
}
