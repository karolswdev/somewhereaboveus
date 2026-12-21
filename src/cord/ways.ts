import * as T from 'three'
import type {World,Gate} from '../world'
import {Ground,Prints} from './trail'

// The prints worn into a room's floor. Gold ones lead inward, from the arch
// the visitor came in by to the next, and one more trail leaves that line to
// end at the feet of somebody bowed. None of them come back. After a visitor
// has gone home there is one line of blue, leading out: their own.
const stride=.74,gold='#ffb85a',blue='#bcd8ff'
/** The long open rooms of the country (16 to 20), where the gold kept to the middle of every open stretch and
 * wandered: there it is drawn taut, straight wherever a person could walk straight. */
const taut=new Set(['reservoir','citadel','bubbles','spores','desert'])

/** The arch in this room that leads to `to`: the one on the floor, if there are two. */
export function archTo(w:World,to:string){
  return w.gates.find(g=>g.target===to&&Math.abs(g.y-w.floor(g.x,g.z))<1.5)??w.gates.find(g=>g.target===to)
}
/** The arch the visitor came in by, as the cord and the small one both take it: where it stands, and the gate itself
 * where there is one (none: the room's start, on its floor). */
export type Arch={at:T.Vector3,gate?:Gate}
/** The arch the visitor has just come in by: `gate` if it is given (one of this room's own); otherwise the one from
 * the room they left if it stands by the door, or the nearest. The one resolver for the cord and the small one. */
export function archFrom(w:World,from:string,gate?:Gate):Arch{
  const [sx,,sz]=w.start,far=(g:Gate)=>Math.hypot(g.x-sx,g.z-sz)
  const back=gate??w.gates.find(g=>g.target===from&&far(g)<12)??[...w.gates].sort((a,b)=>far(a)-far(b))[0]
  return back?{at:new T.Vector3(back.x,back.y,back.z),gate:back}:{at:new T.Vector3(sx,w.floor(sx,sz),sz)}
}

/** The height a room is read from for gold that leads to `to`. An arch on a landing: the room is read from up
 * there, so the gold climbs to it and does not end underneath. Otherwise the room is read as the visitor finds it. */
export function eyeFor(w:World,to:Gate|T.Vector3|undefined){
  return to&&!(to instanceof T.Vector3)&&to.y-w.floor(to.x,to.z)>1.5?to.y+1.67:undefined
}

export class Ways{
  readonly ground:Ground
  private gold:Prints
  private blue?:Prints
  /** The way the gold goes, from the door to where it leads. */
  line?:T.Vector3[]
  private runs:[number,number][]=[]
  private back?:[number,number]
  private next=0
  /** `to` is where the gold leads: the next arch, or wherever the story wants the visitor. `home`: they have been back. */
  constructor(private w:World,to:Gate|T.Vector3|undefined,home:boolean){
    let goal=to instanceof T.Vector3?to:undefined
    const ground=this.ground=new Ground(w,eyeFor(w,to)),[sx,,sz]=w.start
    if(to&&!goal){
      const g=to as Gate,near=ground.settle(g.x,g.z)
      // A step short of the threshold, on whichever side of it can be walked to.
      for(const side of [1.3,-1.3]){
        const x=g.x+Math.sin(g.yaw)*side,z=g.z+Math.cos(g.yaw)*side
        if(!goal&&ground.reachable(x,z))goal=new T.Vector3(x,0,z)
      }
      if(!goal&&Math.hypot(near.x-g.x,near.z-g.z)<6)goal=near
    }
    this.gold=new Prints(w,gold)
    const way=goal&&ground.path(sx,sz,goal.x,goal.z)
    const line=this.line=way&&taut.has(w.id)?straighten(w,ground,way):way
    if(!line)return
    this.runs.push(this.gold.lay(ground,line,Math.max(stride,length(line)/190)))
    if(!home)return
    // The same way, a step to one side where there is room for it, walked the other way.
    const out=[...line].reverse().map((p,i,all)=>{
      const a=all[Math.max(0,i-1)],b=all[Math.min(all.length-1,i+1)],n=Math.hypot(b.x-a.x,b.z-a.z)||1
      const x=p.x+(b.z-a.z)/n*.55,z=p.z-(b.x-a.x)/n*.55
      return ground.clear(x,z)?new T.Vector3(x,p.y,z):p
    })
    this.blue=new Prints(w,blue)
    // Not the dream's to dim: these were made by somebody who went back.
    this.blue.mesh.userData.plain=true
    this.back=this.blue.lay(ground,out,Math.max(stride,length(out)/190))
  }
  /** How far a place is from the gold. */
  off(x:number,z:number){
    return (this.line??[]).reduce((d,q)=>Math.min(d,Math.hypot(q.x-x,q.z-z)),Infinity)
  }
  /** One trail more: off the first where it passes nearest, and ending at this one's feet. */
  toward(actor:T.Object3D){
    const a=actor.position,line=this.line
    if(!line||this.runs.length>1)return false
    const from=line.reduce((best,p)=>Math.hypot(p.x-a.x,p.z-a.z)<Math.hypot(best.x-a.x,best.z-a.z)?p:best)
    const way=this.ground.path(from.x,from.z,a.x,a.z),end=way?.[way.length-1]
    // Only to somebody who can be walked up to, on the floor they stand on.
    if(!way||!end||way.length<3||Math.hypot(end.x-a.x,end.z-a.z)>2||Math.abs(end.y-a.y)>1)return false
    // The last print stops short of the hem.
    while(way.length>2&&Math.hypot(way[way.length-1].x-a.x,way[way.length-1].z-a.z)<.75)way.pop()
    this.runs.push(this.gold.lay(this.ground,way,stride))
    return true
  }
  /** The room is keeping its floor; these marks are leaving it. */
  dispose(){
    for(const prints of [this.gold,this.blue]){
      if(!prints)continue
      prints.mesh.removeFromParent()
      prints.mesh.geometry.dispose();(prints.mesh.material as T.Material).dispose()
    }
  }
  /** `clock` only paces the sound a print makes as it comes up. `fade`: how much of them is left to see. */
  update(dt:number,p:T.Vector3,clock:number,fade=1){
    const w=this.w
    for(const [prints,runs] of [[this.gold,this.runs],[this.blue,this.back?[this.back]:[]]] as const){
      if(!prints)continue
      for(const run of runs){
        // The blue came out the way the visitor is going in: it is met, not followed.
        const fresh=prints.lead(run,p,1,prints===this.blue)
        if(fresh<0||clock<this.next)continue
        this.next=clock+.3
        const [x,z]=prints.spots[fresh]
        w.play('print',{x,y:p.y-1.5,z},.5)
      }
      prints.update(dt,fade)
    }
  }
}
/** Can a person walk straight from a to b: open floor all the way, no step, and a shoulder's width clear of anything? */
function straight(w:World,ground:Ground,a:T.Vector3,b:T.Vector3){
  const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(d/.25)),ux=(b.x-a.x)/(d||1),uz=(b.z-a.z)/(d||1)
  let y=ground.floor(a.x,a.z)
  for(let i=1;i<=n;i++){
    const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n,h=ground.floor(x,z)
    if(Math.abs(h-y)>.3||!ground.reachable(x,z)||w.blocked(x,h+1.67,z)||w.blocked(x+uz*.35,h+1.67,z-ux*.35)||w.blocked(x-uz*.35,h+1.67,z+ux*.35))return false
    y=h
  }
  return true
}
/** The same way, drawn taut: from each corner on to the furthest point of it that can be walked to straight, and
 * filled in again every half metre so that whoever asks how far a place is from the gold is still told. */
function straighten(w:World,ground:Ground,line:T.Vector3[]){
  // Read every metre or so: the line is already walkable, and this is done in the frame the gold is laid.
  const keys=[line[0]]
  for(let i=1,run=0;i<line.length;i++){
    run+=Math.hypot(line[i].x-line[i-1].x,line[i].z-line[i-1].z)
    if(run>=1.2||i===line.length-1){keys.push(line[i]);run=0}
  }
  const corners=[keys[0]]
  for(let i=0;i<keys.length-1;){
    let j=i+1
    while(j+1<keys.length&&straight(w,ground,keys[i],keys[j+1]))j++
    corners.push(keys[j]);i=j
  }
  const out:T.Vector3[]=[corners[0]]
  for(let i=1;i<corners.length;i++){
    const a=corners[i-1],b=corners[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.5))
    for(let k=1;k<=n;k++){
      const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n
      out.push(new T.Vector3(x,ground.floor(x,z),z))
    }
  }
  return out
}
function length(line:T.Vector3[]){
  let d=0
  for(let i=1;i<line.length;i++)d+=Math.hypot(line[i].x-line[i-1].x,line[i].z-line[i-1].z)
  return d
}
