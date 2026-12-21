import * as T from 'three'
import type {Engine} from '../engine'
import type {World} from '../world'

// Two residents the story walks on a line of their own. Both keep the room's
// clock (a slowed hour slows them), neither hears a pulse, and neither is a
// body: nobody can be shut in by them.

/** Out along a line and back, for ever, easing to a stop at each end. `pace` is metres a second at the middle. */
function walk(w:World,actor:T.Object3D,line:[number,number][],pace:number,phase:number){
  const at=[0]
  for(let i=1;i<line.length;i++)at.push(at[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  const length=at[at.length-1],k=2*pace/length
  let i=1
  w.tick(t=>{
    const s=length*(1-Math.cos(t*k+phase))*.5
    while(i<line.length-1&&at[i]<s)i++
    while(i>1&&at[i-1]>s)i--
    const [ax,az]=line[i-1],[bx,bz]=line[i],u=(s-at[i-1])/Math.max(1e-6,at[i]-at[i-1]),x=ax+(bx-ax)*u,z=az+(bz-az)*u
    actor.position.set(x,w.floor(x,z),z)
    // Facing the way it is going, and turning round where the line ends.
    actor.rotation.y=Math.atan2(bx-ax,bz-az)+Math.PI*(.5-.5*Math.tanh(Math.sin(t*k+phase)*12))
  })
}

/** The Skymall, while the night is young. Somebody crosses the mirror floor with nobody above to cast them:
 * they are in the glass and nowhere else. */
export function passer(w:World,e:Engine){
  // Pale, and across the dark of the floor short of the light: the glass is not a clear one.
  const actor=w.figure(-11.5,0,10.5,'#f6f1e8',0,undefined,1,true)
  // No shadow either: a shadow is drawn once and would stay where it fell.
  actor.traverse(o=>{o.castShadow=false})
  walk(w,actor,[[-11.5,10.5],[11.5,10.5]],.8,.3)
  // Only the floor's own camera finds them.
  w.scene.onBeforeRender=(_r,_s,camera)=>{actor.visible=camera!==e.camera}
}

/** The Ochre Basin. Far off the route somebody stands at the heart of a line drawn in the sand (exteriorPark.ts).
 * In the story they are still drawing it, out along the furrow and back. */
export function spiral(w:World){
  const cx=24,cz=13.5,n=w.actors.findIndex(a=>Math.hypot(a.position.x-cx,a.position.z-cz)<.6)
  if(n<0)return
  // A robe cut to stand cannot stride: the one that stood there gives its place to one that walks.
  const [stood]=w.actors.splice(n,1)
  stood.visible=false
  const line:[number,number][]=[]
  for(let i=0;i<=260;i++){
    const t=i/260,a=t*8*Math.PI,r=.9+6.3*t
    line.push([cx+r*Math.cos(a),cz-r*Math.sin(a)])
  }
  walk(w,w.figure(cx,stood.position.y,cz,'#f6e4d2',0,undefined,1,true),line,.62,0)
}
