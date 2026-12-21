import * as T from 'three'
import type {Engine} from '../engine'
import type {World} from '../world'
import {Thread} from './thread'
import {archFrom} from './ways'

// Two residents the story walks on a line of their own. Both keep the room's
// clock (a slowed hour slows them), neither hears a pulse, and neither is a
// body: nobody can be shut in by them.

/** Out along a line and back, for ever, easing to a stop at each end. `pace` is metres a second at the middle.
 * `going`, if given, is asked each frame how fast its own time runs (1: walking, 0: stood where it is). */
function walk(w:World,actor:T.Object3D,line:[number,number][],pace:number,phase:number,going?:(dt:number)=>number){
  const at=[0]
  for(let i=1;i<line.length;i++)at.push(at[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]))
  const length=at[at.length-1],k=2*pace/length
  let i=1,clock=NaN,last=0
  w.tick(t=>{
    // Its own time keeps the room's (a slowed hour slows it), unless it has stopped.
    if(clock!==clock)clock=t
    else clock+=Math.max(0,t-last)*(going?going(t-last):1)
    last=t
    const s=length*(1-Math.cos(clock*k+phase))*.5
    while(i<line.length-1&&at[i]<s)i++
    while(i>1&&at[i-1]>s)i--
    const [ax,az]=line[i-1],[bx,bz]=line[i],u=(s-at[i-1])/Math.max(1e-6,at[i]-at[i-1]),x=ax+(bx-ax)*u,z=az+(bz-az)*u
    actor.position.set(x,w.floor(x,z),z)
    // Facing the way it is going, and turning round where the line ends.
    actor.rotation.y=Math.atan2(bx-ax,bz-az)+Math.PI*(.5-.5*Math.tanh(Math.sin(clock*k+phase)*12))
  })
}

const smooth=(x:number)=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))

/** The Skymall, while the night is young. Somebody crosses the mirror floor with nobody above to cast them:
 * they are in the glass and nowhere else. Once the visitor has moved off where they came in, and has them in the middle
 * of the picture, they stop, and turn their head to the cord lying behind the visitor (1.5 m back along it) and hold
 * it there for a little over two seconds, and then walk on. Looked away from in the middle of it, they wait a moment
 * longer, once, for the visitor to look back. Nothing is said. `thread`: the night's cord (the last one made if not given). */
export function passer(w:World,e:Engine,thread:Thread|undefined=Thread.last){
  // Pale, and across the dark of the floor short of the light: the glass is not a clear one.
  const actor=w.figure(-11.5,0,10.5,'#f6f1e8',0,undefined,1,true)
  // No shadow either: a shadow is drawn once and would stay where it fell.
  actor.traverse(o=>{o.castShadow=false})
  const motion=(actor.children[0] as T.Mesh|undefined)?.userData.motion as T.Vector3|undefined
  const visitor=w.presence,anchor=archFrom(w,'').at,cord=new T.Vector3(),seen=new T.Vector3()
  // Where the visitor first stood once they had come in (not the room's start: the title's lens drifts off it).
  let ox=NaN,oz=NaN
  // -1: walking, not yet noticed; then seconds since it began to stop; the stop is over at `done`.
  // `turned`: where its look is, from the way it faces, followed without a jump even when the cord is behind it.
  // `waited`: seconds it has held its look for a visitor who looked away (once only, two seconds at most).
  let since=-1,look=0,head=0,bow=0,turned=NaN,waited=0,waiting=false
  const stop=.7,turn=.5,hold=2.2,done=stop+turn+hold+turn+.8
  // Its reflection, in the middle 70% of the visitor's picture: where it is seen in the glass, under the floor.
  const inSight=(part=.7)=>{
    const a=actor.position
    seen.set(a.x,a.y-.9,a.z).project(e.camera)
    if(!(seen.z<1&&Math.abs(seen.x)<part&&Math.abs(seen.y)<part))return false
    // And not hidden in the glass behind a planter or a column: the line to it, on the plan, is clear of them.
    const p=e.camera.position,d=Math.hypot(a.x-p.x,a.z-p.z)
    for(let s=1;s<d-.8;s+=.4){const x=p.x+(a.x-p.x)*s/d,z=p.z+(a.z-p.z)*s/d;if(w.blocked(x,a.y+.6,z))return false}
    return true
  }
  walk(w,actor,[[-11.5,10.5],[11.5,10.5]],.8,.3,dt=>{
    if(since<0){
      if(!visitor.active)return 1
      if(ox!==ox){ox=visitor.position.x;oz=visitor.position.z}
      if(Math.hypot(visitor.position.x-ox,visitor.position.z-oz)<.6||!inSight())return 1
      since=0
    }
    // Held at its look while the visitor is looking elsewhere: once, for up to two seconds.
    const u=since-stop-turn
    waiting=u>0&&u<hold&&!inSight(1)&&waited<2
    if(waiting)waited+=dt;else{if(waited>0)waited=2;since+=dt}
    // It slows to a stand, looks, and only once it has looked back round does it walk on.
    return since<stop?1-smooth(since/stop):since<done-.8?0:smooth((since-(done-.8))/.8)
  })
  // Where the cord lies behind the visitor: 1.5 m back along it, on the floor. (Without the cord, toward the arch.)
  const aim=()=>{
    if(thread?.mesh.parent===w.scene&&thread.paid>.5)return thread.along(1.5,cord)
    const p=visitor.position,dx=anchor.x-p.x,dz=anchor.z-p.z,d=Math.hypot(dx,dz),k=d>1.5?1.5/d:1
    return cord.set(p.x+dx*k,w.floor(p.x+dx*k,p.z+dz*k),p.z+dz*k)
  }
  // The head is set after every other gait of the room (the story's poses every hood): last, each frame.
  const lookAt=()=>{if(motion&&look>0){motion.y=head;motion.x=Math.max(motion.x,bow)}}
  w.tick((_t,dt)=>{
    if(since<0)return
    const u=since-stop,want=u<0?0:u<turn?smooth(u/turn):u<turn+hold?1:smooth(1-(u-turn-hold)/turn)
    look=since>=done?0:want
    if(!look){head=bow=0;turned=NaN;return}
    const a=actor.position,c=aim(),toward=wrap(Math.atan2(c.x-a.x,c.z-a.z)-actor.rotation.y)
    // Unwrapped from the last frame's, so that a cord passing round behind it holds it at the end of its turn; and
    // no quicker than a head turns, whatever the visitor does.
    turned=turned!==turned?toward:turned+Math.max(-3*dt,Math.min(3*dt,wrap(toward-turned)))
    const to=turned
    // The head comes round as far as a head turns, the body the rest (it has stopped: it can turn where it stands),
    // and it looks down to the floor where the cord lies, as steeply as that is near.
    const h=Math.max(-.9,Math.min(.9,to*.55)),body=(to-h)*look
    actor.rotation.y+=body
    head=h*look
    bow=Math.max(.3,Math.min(.6,Math.atan2(1.5,Math.hypot(c.x-a.x,c.z-a.z))))*look
    const i=w.gaits.indexOf(lookAt)
    if(i!==w.gaits.length-1){if(i>=0)w.gaits.splice(i,1);w.gaits.push(lookAt)}
  })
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
