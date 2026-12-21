import * as T from 'three'
import type {Engine} from '../engine'
import type {Gate,World} from '../world'
import {Drape,fine,type Hung} from './drape'
import {Route,type Crumb} from './route'
import type {Arch} from './ways'

// The cord is a record of the walk. From the dark of the arch the visitor came in by, it lies on the floor wherever
// they actually went (route.ts keeps that); it settles for a moment where it is laid and then never moves. Only the
// newest 2.4 m is alive: a short chain hung from the hip (Tether, below) that swings as the body goes, breathes when
// it stands, and lies down onto the walk behind. The hip is on the body, not the head: looking round moves nothing.
// This file keeps the walk, the chain, and the pull along it. How it lies on the floor is drape.ts, what it is drawn
// with strand.ts, and the floor itself is read by relief.ts.
const {clamp,damp,smoothstep}=T.MathUtils
/** How far into the arch the cord is carried: to where the passage has become its own dark. */
const depth=2.42
/** The live chain: 17 points over the newest 2.4 m, stepped at 1/120 s. */
const links=17,reach=2.4,tick=1/120
/** Slack in the chain, by act: loose in the first, drawn in by the fourth. (Act 0: the night is over.) */
const slackBy=[.06,.06,.05,.03,.02,.02]
/** Drawn no further than this along the walk; it is dark long before. */
const window=38
/** The hip, from the eye: down, to the left, and behind, on the body's own heading. */
const hipDown=.7,hipLeft=.22,hipBack=.05
/** Held in somebody's hands (`hold`): the first 0.75 m hangs from the grip as one curve, out 0.25 m toward whoever is
 * looking and 0.32 m down, and comes back up to the other hand, 0.3 m along (across the picture, so it reads as a loop
 * and not as a line folded on itself). */
const loop=.75,loopOut=.25,loopDown=.32,loopBack=.3
/** The swing, in the first act: on the first steps taken in a room and on a sharp turn, for 0.7 s, the hanging stretch
 * swings out and up from the hip to where it grazes the lower left of the picture of somebody looking ahead (0.4 m deep,
 * across the corner of the frame, in from outside it and out again), and falls back: what a newcomer catches out of
 * the corner of an eye, at about 15% of its light there (strand.ts).
 * (Swung out only 0.12 to 0.18 m, as first asked, it never reaches the picture: the hip is 0.7 m below the eye.) */
const swingFor=.7,swingDeep=.4,swingFrom=new T.Vector2(-1.12,-.5),swingTo=new T.Vector2(-.42,-1.12)

/** The live end of the cord. Point 0 is held at the hip (or wherever the end is, let go), the last lies on the walk. */
class Tether{
  readonly x=new Float32Array(links*3)
  readonly v=new Float32Array(links*3)
  /** Where each point would hang at rest this frame, and last frame. */
  readonly rest=new Float32Array(links*3)
  readonly was=new Float32Array(links*3)
  /** Each link's length at rest, and the floor under each point. */
  readonly seg=new Float32Array(links-1)
  readonly floor=new Float32Array(links)
  /** How much each point hangs (1) or lies (0): a hanging point trails a little as the body goes; a lying one does not. */
  readonly loose=new Float32Array(links)
  private acc=0
  private clock=0
  /** Seconds into a swing (-1: none). */
  swing=-1
  /** Straight to rest, still: a new room, or a jump. */
  snap(){this.x.set(this.rest);this.was.set(this.rest);this.v.fill(0);this.acc=0}
  step(dt:number,slack:number){
    const {x,v,rest,was,seg,floor,loose}=this,last=links-1
    this.acc=Math.min(this.acc+dt,4*tick)
    const steps=Math.floor(this.acc/tick)
    this.acc-=steps*tick
    for(let s=0;s<steps;s++){
      const f=(s+1)/steps,h=tick
      this.clock+=h
      for(let i=1;i<last;i++){
        const o=i*3,m=loose[i]
        // a = 100 (rest - x) - 18 (v - v_rest) + drift. A hanging point is let trail its rest a little.
        for(let k=0;k<3;k++){
          const r=was[o+k]+(rest[o+k]-was[o+k])*f,vr=(rest[o+k]-was[o+k])/Math.max(dt,1e-4)*(1-.2*m)
          let a=100*(r-x[o+k])-18*(v[o+k]-vr)
          // It breathes: a few millimetres, where it hangs.
          if(k!==1)a+=100*.003*m*Math.sin(this.clock*(.9+.07*i)+i*1.7)*(k?1:-1)
          v[o+k]+=a*h;x[o+k]+=v[o+k]*h
        }
      }
      // Held at both ends: the hip, and where it lies down onto the walk.
      for(const i of [0,last])for(let k=0;k<3;k++)x[i*3+k]=was[i*3+k]+(rest[i*3+k]-was[i*3+k])*f
      // Never longer than it is, with the act's slack; never through the floor.
      for(let pass=0;pass<3;pass++){
        for(let i=0;i<last;i++){
          const a=i*3,b=a+3,dx=x[b]-x[a],dy=x[b+1]-x[a+1],dz=x[b+2]-x[a+2],d=Math.hypot(dx,dy,dz),most=seg[i]*(1+slack)
          if(d<=most||d<1e-6)continue
          const over=(d-most)/d,wa=i===0?0:i+1===last?1:.5,wb=i===0?1:i+1===last?0:.5
          x[a]+=dx*over*wa;x[a+1]+=dy*over*wa;x[a+2]+=dz*over*wa
          x[b]-=dx*over*wb;x[b+1]-=dy*over*wb;x[b+2]-=dz*over*wb
        }
        for(let i=1;i<last;i++)if(x[i*3+1]<floor[i]){x[i*3+1]=floor[i];if(v[i*3+1]<0)v[i*3+1]=0}
      }
    }
    was.set(rest)
  }
  /** Settled: nothing moving, everything at rest. */
  get still(){
    let m=0
    for(let i=0;i<this.v.length;i++)m=Math.max(m,Math.abs(this.v[i]),Math.abs(this.x[i]-this.rest[i])*4)
    return m<.002
  }
}

/** The cord: a thread of light from the visitor back along the way they came to the arch they came in by. */
export class Thread{
  /** The night's cord, the last one made (rounds.ts reads it for the passer in the Skymall glass). */
  static last?:Thread
  /** 0 slack, 1 taut. */
  taut=0
  /** Metres per second added to the visitor's motion, toward the arch along the cord. Zero unless the story sets `drag`.
   * It draws along the walk, so it never hauls the visitor into a wall.
   * Below zero it holds the visitor back from the arch instead: in the last passage the way home is the heavy one. */
  drag=0
  visible=true
  /** The act the night has reached, and so what the cord is like: bright and loose in the first, all but gone from
   * notice in the second, and from the third drawn in and quicker; tightest in the fourth. Never a different shape. */
  act=1
  /** Optional: a walkable line between two floor points. A ride or a jump is filled in along it. */
  route?:(ax:number,az:number,bx:number,bz:number)=>T.Vector3[]|undefined
  /** Milliseconds the last update took, smoothed (the checks read it). */
  cost=0
  // The weight the night last gave it.
  private heft=0
  private w?:World
  private drape=new Drape()
  private walk=new Route()
  private tether=new Tether()
  private hung:Hung={x:new Float32Array(links),y:new Float32Array(links),z:new Float32Array(links),d:new Float32Array(links),
    hang:new Float32Array(links),key:new Float32Array(links),n:links}
  /** Where the visitor stands, as the last crumb of the walk (it is not kept). */
  private foot:Crumb={x:0,y:0,z:0,s:0,kind:'floor',level:0,locked:false,age:0,ox:0,oz:0,sag:NaN,rounded:false}
  // The body's end of the cord. Let go, it stays where it falls.
  private end=new T.Vector3()
  private pull=new T.Vector3()
  private side=1
  // The visitor's eye when last on foot: a room with a gallery is walked on whichever storey that is level with.
  private eye=0
  private tension=0
  private gone=-1
  private fall=0
  // Let go but still lit, until `drain`. And where somebody else's hands have taken it up.
  private kept=false
  private hand?:T.Vector3
  // Held up in those hands to be seen (`hold`), and how far into being held it has come (0..1).
  private holding=false
  private held=0
  // Which side of the grip the other hand is: chosen when it is taken up to be held, and kept.
  private loopSide=0
  // The chain as it hangs: a cursor along the readings, and a point.
  private cur=0
  private o3=new Float32Array(3)
  private toCam=new T.Vector3()
  private fwd=new T.Vector3()
  private bowed=new Float32Array(links)
  // The first steps in a room (seconds walked) and whether they have swung it, for the swing.
  private steps=0
  private swung=false
  // The body's heading every tenth of a second over the last half second.
  private headings=new Float32Array(6)
  private turnAt=0
  private since=9
  // The first pulse's bead: when it was sent, whether any of it was seen, and whether one more is owed for when the
  // cord is first seen. `looking`: seconds it has been in sight so far.
  private kicked=-1
  private kickSeen=false
  private owed=false
  private owedSent=false
  private looking=0
  private probe=new T.Vector3()
  // How fast the visitor went last frame, on the plan.
  private speed=0
  /** The body's heading: the way it has been going, eased; held still when it is not going anywhere. */
  private body=0
  private at=new T.Vector3()
  private moved=false
  // How the visitor is going: on foot, through the air, or carried by a ride; and where a ride or a flight began.
  private mode:'floor'|'air'|'ride'='floor'
  private pin?:Crumb
  // What the readings were last taken from.
  private read=-1
  private readFoot=new T.Vector3()
  private count=0
  private snapped=true
  constructor(private e:Engine){
    Thread.last=this
    this.walk.clear=(ax,az,bx,bz)=>this.clear(ax,az,bx,bz)
    this.walk.spot=(x,z,level)=>{const w=this.w;if(!w)return true;const h=this.floor(x,z);return Math.abs(h-level)<.3&&!w.blocked(x,h+1.67,z)}
  }
  /** The ribbon itself, for whoever needs to know whether it is drawn. */
  get mesh(){return this.drape.strand.cord}
  /** The cord enters the room at `arch` (the arch the visitor came in by, as ways.ts `archFrom` resolves it). Laid at
   * once from the dark of the passage across the sill to where the visitor stands, so it is whole on the first frame. */
  attach(w:World,arch:Arch){
    const p=this.e.camera.position
    this.w=w;this.gone=-1;this.fall=0;this.kept=false;this.hand=undefined;this.eye=p.y
    this.holding=false;this.held=0;this.loopSide=0;this.steps=0;this.swung=false;this.since=9;this.tether.swing=-1;this.turnAt=0;this.headings.fill(this.e.yaw)
    this.mode='floor';this.pin=undefined;this.read=-1;this.moved=false
    this.drape.strand.u.kick.value.set(-1e4,1)
    this.body=this.e.yaw;this.at.copy(p)
    const gate=arch.gate??w.gates.find(g=>Math.hypot(g.x-arch.at.x,g.z-arch.at.z)<2.5)
    this.seed(w,arch,gate,p)
    // Whatever the act and this room ask of it, from the first frame: it does not slacken or tighten in front of the
    // visitor. What was asked of it was asked in the last room, over the cord laid there; it is asked again here the
    // way the night asks it (director.ts cord()), over what lies here, before anybody sees it.
    const heft=this.heft
    this.taut=clamp(heft*.45+smoothstep(this.paid,14,48)*(.25+.5*heft),0,1)
    this.tension=this.goal()
    this.drape.attach(w,this.e.renderer,gate?gate.y+.038:arch.at.y)
    // Only the visitor's own eye sees it: never the mirror floors or the water.
    this.e.camera.layers.enable(2)
    this.snapped=true
  }
  /** Metres of cord lying between the visitor and the arch, in this room, along the way they came. */
  get paid(){
    const r=this.walk,k=r.last
    if(!k)return 0
    const f=this.foot
    return Math.hypot(f.x-k.x,f.z-k.z)+r.between(Math.max(0,r.door),r.n-1)
  }
  /** Which way the cord leaves the visitor, along the floor: the first step of the way back. */
  home(out:T.Vector3){
    const f=this.foot
    this.back(f.x,f.z,.9,out)
    return out.set(out.x-f.x,0,out.z-f.z).normalize()
  }
  /** The point `metres` back along the cord from the hip, on the floor, into `out`: past its far end, that end (in
   * the dark of the arch). The walk home, the stay search and the small one's `carry` all follow the cord by it. */
  along(metres:number,out:T.Vector3){
    if(!this.w)return out.copy(this.end)
    return this.back(this.end.x,this.end.z,metres,out)
  }
  /** The first pulse of the night: one bright bead runs down the cord from the hip to the arch, over about two seconds.
   * If none of it was in sight, one more is sent the first time the cord is in sight. */
  kick(){
    this.bead()
    // (The first pulse of a night: whatever was owed on an earlier one on this cord is forgotten.)
    this.kicked=0;this.kickSeen=false;this.owed=false;this.owedSent=false
  }
  private bead(){
    const u=this.drape.strand.u
    u.kick.value.set(u.tm.value,Math.max(4,u.span.value))
  }
  /** Let go. The near end drops where it is, and over two seconds the light runs out of the cord toward the arch. */
  part(keep=false){if(this.w&&this.gone<0){this.gone=0;this.kept=keep;this.tether.swing=-1;this.drape.strand.u.wisp.value=0}}
  /** Let go with `part(true)`, it is taken up: its near end is lifted to `at` and held there. */
  grip(at:T.Vector3){this.hand=at.clone()}
  /** And goes dark in those hands anyway: the light runs out of it toward the arch. */
  drain(){this.kept=false}
  /** Held up to be seen, in the hands that took it up with `grip` (or wherever its end is): its light comes right up to
   * the hands (it no longer fades in over its first 0.6 m but over 4 cm), its first 0.75 m hangs from the grip as one
   * curve 0.25 m out toward the camera and 0.32 m down and back up to the other hand, and that stretch is 45% brighter;
   * let go of with `drain`, its light runs out over 2.2 s. It eases in and out over a
   * fifth of a second; `drain` still runs the light out of it while it is held. */
  hold(on:boolean){this.holding=on}
  /** Story Mode is over, or the room is: no cord, and no pull left on the visitor. */
  detach(){this.w=undefined;this.holding=false;this.held=0;this.drape.detach();this.e.pull=undefined;this.e.camera.layers.disable(2)}
  /** Once a frame, after the visitor has moved. `weight` 0..1 brightens the cord and thickens it a little. */
  update(dt:number,weight:number){
    const w=this.w,e=this.e,p=e.camera.position,free=this.gone>=0,{cord}=this.drape.strand
    if(!w||w!==e.world){e.pull=undefined;return}
    const t0=performance.now()
    weight=this.heft=clamp(weight,0,1)
    dt=Math.min(dt,.1)
    if(free){
      if(!this.kept)this.gone+=dt
      if(this.hand){
        // Taken up: the end is drawn into somebody's hands, and whatever lay beyond them comes after it.
        this.end.lerp(this.hand,1-Math.exp(-dt*3.2));this.fall=0
        // Gathered up, not doubled back: the walk ends where the hands have taken it.
        this.walk.trim(this.end.x,this.end.z,8)
      }else{
        // Nothing holds it up any more.
        this.fall+=9.8*dt
        this.end.y=Math.max(this.drape.ground(this.end.x,this.end.z,this.end.y-.9),this.end.y-this.fall*dt)
      }
    }else{
      this.speed=Math.hypot(p.x-this.at.x,p.z-this.at.z)/Math.max(dt,1e-4)
      this.heading(dt,p)
      // Tied at the hip: below the eye, a little to the left and behind, on the body's heading.
      const s=Math.sin(this.body),c=Math.cos(this.body)
      this.end.set(p.x-hipLeft*c+hipBack*s,p.y-hipDown,p.z+hipLeft*s+hipBack*c)
      if(!e.flight.active&&!w.altitude)this.eye=p.y
      this.lay(w,p,dt)
    }
    this.walk.smoothNewest(dt)
    this.haul(w,p,dt,free)
    // The act decides how it feels, never what shape it is.
    const goal=this.goal()
    this.tension=Math.abs(this.tension-goal)<.001?goal:damp(this.tension,goal,free?7:3.2,dt)
    this.held=clamp(this.held+(this.holding?dt:-dt)/.2,0,1)
    this.drape.strand.u.held.value=this.held
    if(!free)this.sway(dt)
    // Held up to be seen, the light takes 2.2 s to run out of it rather than 1.85 s.
    cord.visible=this.visible&&this.gone<(this.holding?2.4:2)
    if(cord.visible){this.draw(w,dt,weight);this.mood(weight)}
    this.beads(dt)
    this.cost+=(performance.now()-t0-this.cost)*.1
  }
  // What it is to be at, by the act and by what the story has asked of it.
  private goal(){
    const act=this.act,set=clamp(this.taut,0,1)
    return this.gone>=0?0:act===1?Math.min(set,.2):act===3?Math.max(set,.62):act===4?Math.max(set,.86):set
  }
  // How bright, and how fast the beads come, by act and by weight.
  private mood(weight:number){
    const u=this.drape.strand.u,t=this.tension,a=this.act
    // Act II: dimmer and slower, easy to forget. III and IV: quicker.
    const [glow,pace]=a===1?[1.25,1]:a===2?[.55,.6]:a===3?[1,1.15]:a===4?[1.1,1.3]:[1,1]
    u.glow.value=(.8+.45*weight+.25*t)*glow
    u.pace.value=(1.25-.4*weight)*pace
  }
  // The swing (first act only): on the first half second of walking in a room, and on a turn of the body of over 60
  // degrees inside half a second while walking (no more than once every three seconds).
  private sway(dt:number){
    const t=this.tether,speed=this.speed,u=this.drape.strand.u
    if(t.swing>=0){t.swing+=dt;if(t.swing>swingFor)t.swing=-1}
    this.since+=dt
    const walking=speed>.5&&this.mode==='floor'
    this.steps=walking?this.steps+dt:0
    const hs=this.headings
    if((this.turnAt+=dt)>=.1){this.turnAt=0;hs.copyWithin(0,1);hs[5]=this.body}
    const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
    let turn=0
    for(let i=0;i<5;i++)turn=Math.max(turn,Math.abs(wrap(this.body-hs[i])))
    let go=false
    if(walking&&!this.swung&&this.steps>.5){this.swung=true;go=true}
    if(walking&&turn>Math.PI/3&&this.since>3){go=true;hs.fill(this.body)}
    if(go&&t.swing<0&&this.act===1){t.swing=0;this.since=0}
    if(this.act!==1)t.swing=-1
    u.wisp.value=t.swing<0?0:Math.sin(Math.PI*t.swing/swingFor)
  }
  // The first pulse's bead: was any of it in the picture? If not, one more the first time the cord is seen.
  private beads(dt:number){
    const u=this.drape.strand.u
    if(this.kicked>=0){
      // On the room's clock, as the bead itself runs; and where it is drawn.
      const age=u.tm.value-u.kick.value.x,d=age*u.kick.value.y*.5
      if(!this.kickSeen&&this.inView(d-.6,d+.6,1))this.kickSeen=true
      if(age>2.4||age<0){this.kicked=-1;if(!this.kickSeen&&!this.owedSent)this.owed=true}
    }
    if(!this.owed||this.gone>=0||this.paid<2){this.looking=0;return}
    // Seen: a good stretch of it, lit, in the picture, for a moment.
    if(!this.inView(.8,15,6)){this.looking=0;return}
    if((this.looking+=dt)>.3){this.owed=false;this.owedSent=true;this.bead()}
  }
  // At least `need` of the drawn points between `d0` and `d1` metres along it from the body are in the picture.
  private inView(d0:number,d1:number,need:number){
    const S=this.drape.strand,c=this.e.camera,q=this.probe,n=S.cord.geometry.drawRange.count/6+1
    if(!S.cord.visible||!S.cord.parent)return false
    let got=0
    for(let i=0;i<n&&i<S.mark.length/6;i++){
      const d=S.mark[i*6+1]
      if(d<d0||d>d1||!S.info[i*6+1])continue
      q.set(S.line[i*6+6],S.line[i*6+7],S.line[i*6+8]).project(c)
      if(q.z<1&&Math.abs(q.x)<.95&&Math.abs(q.y)<.95&&++got>=need)return true
    }
    return false
  }
  /** For the checks: the first pulse's bead was seen, one more is owed, it has been sent; the swing; how held it is. */
  get state(){return {kickSeen:this.kickSeen,owed:this.owed,owedSent:this.owedSent,swing:this.tether.swing,held:this.held}}
  // The body's heading follows the way it is going, at no more than 4 rad/s, and is held below 0.2 m/s.
  private heading(dt:number,p:T.Vector3){
    const vx=(p.x-this.at.x)/Math.max(dt,1e-4),vz=(p.z-this.at.z)/Math.max(dt,1e-4)
    if(Math.hypot(vx,vz)<.2||dt<=0)return
    const goal=Math.atan2(-vx,-vz),wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
    const d=wrap(goal-this.body)
    this.body=wrap(this.body+clamp(d*(1-Math.exp(-8*dt)),-4*dt,4*dt))
  }
  // The floor as the visitor walks it, whatever height they have since risen to.
  private floor(x:number,z:number){
    const w=this.w!,c=w.camera.position,y=c.y
    if(y===this.eye)return w.floor(x,z)
    c.y=this.eye
    const h=w.floor(x,z)
    c.y=y
    return h
  }
  private clear(ax:number,az:number,bx:number,bz:number){
    const w=this.w
    if(!w)return true
    const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.3))
    let y=this.floor(ax,az)
    for(let i=0;i<=n;i++){
      const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,h=this.floor(x,z)
      // A wall, a body, or a drop no thread would lie across.
      if(Math.abs(h-y)>.8||w.blocked(x,h+1.67,z))return false
      y=h
    }
    return true
  }
  // From the dark of the passage, across the sill, to where the visitor stands.
  private seed(w:World,arch:Arch,gate:Gate|undefined,p:T.Vector3){
    const r=this.walk,f=this.floor(p.x,p.z)
    r.reset()
    let x=arch.at.x,z=arch.at.z
    if(gate){
      const nx=Math.sin(gate.yaw),nz=Math.cos(gate.yaw),near=(p.x-gate.x)*nx+(p.z-gate.z)*nz>=0?1:-1,ix=nx*near,iz=nz*near
      const across=this.through(gate,ix,iz,p)
      const sx=gate.x+iz*across,sz=gate.z-ix*across
      r.push(sx-ix*depth,gate.y,sz-iz*depth,'gate',gate.y,true)
      r.push(sx,gate.y,sz,'gate',gate.y,true)
      r.door=r.n-1
      x=sx+ix*.3;z=sz+iz*.3
    }
    // On to the visitor: straight if the floor lets it, else the way round.
    const way=Math.hypot(p.x-x,p.z-z)>.5&&!this.clear(x,z,p.x,p.z)?this.route?.(x,z,p.x,p.z):undefined
    const pts=way&&way.length>1?[new T.Vector3(x,0,z),...way.slice(1,-1),new T.Vector3(p.x,0,p.z)]:[new T.Vector3(x,0,z),new T.Vector3(p.x,0,p.z)]
    for(let i=0;i<pts.length;i++){
      const a=pts[i],b=pts[i+1]
      if(!b){if(!r.n||Math.hypot(a.x-r.last.x,a.z-r.last.z)>.05){const h=this.floor(a.x,a.z);r.push(a.x,h,a.z,'floor',h,true)}break}
      const n=Math.max(1,Math.round(Math.hypot(b.x-a.x,b.z-a.z)/.2))
      for(let k=0;k<n;k++){const qx=a.x+(b.x-a.x)*k/n,qz=a.z+(b.z-a.z)*k/n,h=this.floor(qx,qz);r.push(qx,h,qz,'floor',h,true)}
    }
    // The last metre and a half of it is still settling, so that the first steps bend out of it rather than off it.
    for(let i=r.n-1,run=0;i>r.door+1&&run<1.5;i--){run+=Math.hypot(r.c[i].x-r.c[i-1].x,r.c[i].z-r.c[i-1].z);r.c[i].locked=false;r.c[i].age=0}
    this.place(p,f)
  }
  // Across the sill: where along the opening the walk goes through, as square to it as the opening lets it, clear of
  // the jambs; failing that, half way to the middle; failing that, the middle.
  private through(g:Gate,ix:number,iz:number,p:T.Vector3){
    const reach=Math.max(0,g.width/2-.4),across=clamp((p.x-g.x)*iz-(p.z-g.z)*ix,-reach,reach)
    for(const part of [1,.5]){
      const x=g.x+iz*across*part,z=g.z-ix*across*part
      if(this.clear(x+ix*.3,z+iz*.3,p.x,p.z))return across*part
    }
    return 0
  }
  private place(p:T.Vector3,level:number){
    const f=this.foot,k=this.walk.last
    f.x=p.x;f.z=p.z;f.y=f.level=level
    f.s=k?k.s+Math.hypot(p.x-k.x,p.z-k.z):0
  }
  // Where the flight or the ride being laid began, among the crumbs now (they move when the walk is thinned): -1 if gone.
  private get from(){
    const r=this.walk,k=this.pin
    if(!k)return -1
    for(let i=r.n-1;i>=0;i--)if(r.c[i]===k)return i
    return -1
  }
  // Lay the walk behind the visitor: on foot, in the air, or carried by a ride.
  private lay(w:World,p:T.Vector3,dt:number){
    const r=this.walk,e=this.e,a=this.end,level=this.floor(p.x,p.z)
    // Off the floor until the feet are back on it, flying or falling.
    const mode=w.rides.active?'ride':w.altitude>.25?'air':'floor',void_=!!w.voidAt?.(p.x,p.z)
    const jump=Math.hypot(p.x-this.at.x,p.z-this.at.z)
    const vx=(p.x-this.at.x)/Math.max(dt,1e-4),vz=(p.z-this.at.z)/Math.max(dt,1e-4)
    this.moved=jump>1e-4
    if(mode!==this.mode){
      const was=this.mode
      this.mode=mode
      if(was==='floor'){
        // Off the floor: where it left is pinned.
        const k=r.push(this.at.x,this.floor(this.at.x,this.at.z),this.at.z,'floor',this.floor(this.at.x,this.at.z),true)
        k.age=9;this.pin=k
      }else if(was==='air')this.landed(level)
      else this.alighted(p,level)
      if(mode!=='floor'&&was!=='floor')this.pin=r.last
    }else if(mode==='floor'&&jump>2.5)this.leapt(p,level)
    if(void_){
      // Over the edge of the world nothing is laid at all: the cord stays on the rim.
    }else if(mode==='floor'){
      if(!r.retract(p.x,p.z,vx,vz))r.record(p.x,level,p.z,level)
      r.cutLoop(p.x,level,p.z,dt,this.readY,vx,vz)
    }else{
      // In the air it is laid where the hip goes.
      r.record(a.x,a.y,a.z,this.floor(p.x,p.z),mode)
      if(mode==='ride'&&r.n-this.from>160)this.thin()
    }
    this.place(p,level)
    this.at.copy(p)
  }
  // Down from a flight: what was laid in the air sags, gently, toward the line between where it left the floor and
  // where it came down, never under the floor and never through anything it went over.
  private landed(level:number){
    const r=this.walk,c=r.c,i0=this.from,w=this.w!
    this.pin=undefined
    if(i0<0)return
    const run=r.between(i0,r.n-1)+1e-3,y0=c[i0].level,sag=Math.min(.6,.08*run)
    let s=0
    for(let i=i0+1;i<r.n;i++){
      const k=c[i]
      s+=Math.hypot(k.x-c[i-1].x,k.y-c[i-1].y,k.z-c[i-1].z)
      if(k.kind!=='air')continue
      const t=s/run,chord=y0+(level-y0)*t-sag*4*t*(1-t),goal=Math.max(k.level+.04,Math.min(k.y,chord))
      k.sag=w.blocked(k.x,goal+.05,k.z)?k.y:goal
    }
  }
  // Off a ride. Back where it was boarded: the ride's stretch goes. Somewhere else: the floor between is laid along the
  // walkable way, if there is one; if not, the ride's stretch is kept (a slide is one way).
  private alighted(p:T.Vector3,level:number){
    const r=this.walk,i0=this.from
    this.pin=undefined
    if(i0<0)return
    const b=r.c[i0]
    if(Math.hypot(b.x-p.x,b.z-p.z)<2.5){r.let(i0+1,r.n-1,i=>r.c[i].y);return}
    const way=this.route?.(b.x,b.z,p.x,p.z)
    if(!way||way.length<2){this.restart(p,level);return}
    r.let(i0+1,r.n-1,i=>r.c[i].y)
    this.fill(way)
  }
  // No way back over the floor from here: the old cord fades over half a second where it lies, and is laid again
  // from where the visitor now stands.
  private restart(p:T.Vector3,level:number){
    const r=this.walk
    r.drop(i=>this.restY(i))
    const k=r.push(p.x,level,p.z,'floor',level,true);k.age=9
  }
  // Moved further than a step in one frame, on foot: filled in along the walkable way. With none, the old cord fades
  // over half a second and the walk is laid again from here.
  private leapt(p:T.Vector3,level:number){
    const r=this.walk,k=r.last
    const way=k&&this.route?.(k.x,k.z,p.x,p.z)
    if(way&&way.length>1)this.fill(way)
    else this.restart(p,level)
  }
  private fill(way:T.Vector3[]){
    const r=this.walk
    for(let i=1;i<way.length;i++){
      const a=way[i-1],b=way[i],n=Math.max(1,Math.round(Math.hypot(b.x-a.x,b.z-a.z)/.2))
      for(let k=1;k<=n;k++){const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n,h=this.floor(x,z);r.push(x,h,z,'floor',h,true)}
    }
  }
  // A long ride is kept coarser: every other crumb of it goes.
  private thin(){
    const r=this.walk,c=r.c
    const i0=this.from
    if(i0<0)return
    let w=i0+1
    for(let i=i0+1;i<r.n;i++)if((i-i0)%2===0||i===r.n-1){const t=c[w];c[w]=c[i];c[i]=t;w++}
    r.n=w;r.version++
  }
  private readY=(i:number)=>this.restY(i)
  // Where the cord lies at crumb `i`, for a stretch being let go.
  private restY(i:number){const k=this.walk.c[i];return k.kind==='floor'?this.drape.ground(k.x,k.z,k.level):k.kind==='gate'?this.drape.sillY:k.y}
  // From (x, z), `metres` back along the walk, on the floor, into `out`.
  private back(x:number,z:number,metres:number,out:T.Vector3){
    const r=this.walk,c=r.c
    let left=Math.max(0,metres),px=x,pz=z,py=this.foot.level
    for(let i=r.n-1;i>=0;i--){
      const k=c[i],d=Math.hypot(k.x-px,k.z-pz)
      if(d>=left&&d>0){const f=left/d;return out.set(px+(k.x-px)*f,py+(k.level-py)*f,pz+(k.z-pz)*f)}
      left-=d;px=k.x;pz=k.z;py=k.level
    }
    return out.set(px,py,pz)
  }
  // The pull on the visitor runs along the walk, toward the place on it 0.9 m back, never through a wall.
  private haul(w:World,p:T.Vector3,dt:number,free:boolean){
    const e=this.e,drag=Math.abs(this.drag),back=this.drag<0
    if(free||!drag||!this.walk.n){e.pull=undefined;return}
    const q=this.back(p.x,p.z,.9,this.pull),d=Math.hypot(q.x-p.x,q.z-p.z)||1,way=back?-1:1,bx=way*(q.x-p.x)/d,bz=way*(q.z-p.z)/d
    const air=e.flight.active||w.altitude>0,left=this.paid
    let x=bx,z=bz
    // Brought up against a column, feel for the way round it: the side
    // that worked last time first, so the visitor is not shaken between two.
    // Held back, there is nothing to feel for: a wall behind only stops the slide.
    for(let i=1;i<7&&!back&&w.blocked(p.x+x*.15,p.y,p.z+z*.15,air);i++){
      if(i===4)this.side=-this.side
      const a=this.side*((i-1)%3+1)*.5
      x=bx*Math.cos(a)-bz*Math.sin(a);z=bx*Math.sin(a)+bz*Math.cos(a)
    }
    // Only the arch itself is come up to gently. A narrow place is taken
    // slowly, because the walker tries one axis at a time and would jam in it.
    let v=drag*(back?1:smoothstep(left,.1,.7))
    for(let i=0;i<3&&(w.blocked(p.x+x*v*dt,p.y,p.z,air)||w.blocked(p.x+x*v*dt,p.y,p.z+z*v*dt,air));i++)v*=.4
    e.pull=this.pull.set(x*v,0,z*v)
  }
  // Read the walk every five centimetres, hang the chain from the hip, and write the ribbon.
  private draw(w:World,dt:number,weight:number){
    const r=this.walk,D=this.drape,R=D.r,{s,y}=D,free=this.gone>=0,t=this.tether
    if(!r.n)return
    const onFoot=!free&&this.mode==='floor',f=this.foot
    // From where it is still drawn: 38 m back along the walk, or the dark of the arch.
    let i0=r.n-1
    for(let run=onFoot?Math.hypot(f.x-r.last.x,f.z-r.last.z):0;i0>0&&run<window;i0--)run+=Math.hypot(r.c[i0].x-r.c[i0-1].x,r.c[i0].z-r.c[i0-1].z)
    const crowd=this.crowd(w),was=this.crowded
    this.crowded=!!crowd
    // (Somebody was being walked round and now is not: the cord lies back where it was.)
    if(this.read!==r.version||crowd||was||Math.abs(this.readFoot.x-f.x)+Math.abs(this.readFoot.z-f.z)>1e-4||onFoot!==(this.readFoot.y>0)){
      this.count=r.sample(i0,onFoot?f:undefined,R,.05,fine)
      D.heights(this.count)
      const b=this.box
      b[0]=b[2]=Infinity;b[1]=b[3]=-Infinity
      for(let i=0;i<this.count;i++){const x=R.x[i],z=R.z[i];if(x<b[0])b[0]=x;if(x>b[1])b[1]=x;if(z<b[2])b[2]=z;if(z>b[3])b[3]=z}
      if(crowd)this.shy(crowd)
      this.read=r.version;this.readFoot.set(f.x,onFoot?1:0,f.z)
    }
    const n=this.count
    if(!n)return
    // The chain. Point 0 is the hip (or the end, let go); it comes down onto the walk and is pinned to it 2.4 m on.
    const a=this.end,last=n-1,ex=R.x[last],ey=y[last],ez=R.z[last],flat=Math.hypot(a.x-ex,a.z-ez)
    const slack=slackBy[this.act]??.02,span=flat<.8?0:Math.hypot(a.x-ex,a.y-ey,a.z-ez)
    const length=span?Math.max(reach,span+.6):reach,land=clamp(1.4+12.5*(.06-slack)+.4*this.tension,1.2,2.2)
    const {rest,floor,loose,seg}=t,o3=this.o3,held=this.held,cam=this.e.camera
    this.cur=last
    // Held up to be seen: from the grip, one curve out toward the eye and down and back up to the other hand 0.3 m
    // along; from there it falls as it would, eased back onto the chain it was by the time it lands.
    const toCam=this.toCam.set(cam.position.x-a.x,0,cam.position.z-a.z).normalize()
    if(held>0&&!this.loopSide){
      // The other hand is the one nearer the middle of the picture (nearer the body of whoever holds it, who is looked
      // at), so the loop hangs out to the side of the robe and what runs on from that hand falls along the robe.
      const look=cam.getWorldDirection(this.probe)
      this.loopSide=(look.x*-toCam.z+look.z*toCam.x)>=0?1:-1
    }else if(!held)this.loopSide=0
    const sd=this.loopSide,hx=a.x-toCam.z*loopBack*sd,hz=a.z+toCam.x*loopBack*sd
    let ox=0,oy=0,oz=0
    if(held>0){this.hangAt(a.x,a.y,a.z,ex,ey,ez,span,slack,land,loop);ox=hx-o3[0];oy=a.y-o3[1];oz=hz-o3[2]}
    // The swing (first act): the hanging stretch bowed out to a point at the lower left edge of the picture.
    const sw=t.swing>=0?Math.sin(Math.PI*t.swing/swingFor):0
    const fw=sw>0?cam.getWorldDirection(this.fwd):this.fwd
    for(let i=0;i<links;i++){
      const u=length*i/(links-1),o=i*3
      this.hangAt(a.x,a.y,a.z,ex,ey,ez,span,slack,land,u)
      let x=o3[0],yy=o3[1],z=o3[2]
      if(held>0){
        let px:number,py:number,pz:number
        if(u<=loop){
          const q=u/loop,b=Math.sin(Math.PI*q)
          px=a.x+(hx-a.x)*q+toCam.x*loopOut*b;pz=a.z+(hz-a.z)*q+toCam.z*loopOut*b;py=a.y-loopDown*b
        }else{
          const w=1-smoothstep(u,loop,loop+.9)
          px=x+ox*w;py=yy+oy*w;pz=z+oz*w
        }
        x+=(px-x)*held;yy+=(py-yy)*held;z+=(pz-z)*held
      }
      if(sw>0&&u<land){
        // (Most of the hanging stretch is carried all the way, so the bow lies along the edge rather than touching it.)
        const b=Math.min(1,1.8*Math.sin(Math.PI*u/land))*sw,g=clamp((u/land-.12)/.76,0,1)
        // Where along the corner this point of it goes: in from outside the frame, across, and out again.
        const v=this.probe.set(swingFrom.x+(swingTo.x-swingFrom.x)*g,swingFrom.y+(swingTo.y-swingFrom.y)*g,.5).unproject(cam).sub(cam.position).normalize()
        const k=swingDeep/Math.max(.2,v.dot(fw)),wx=cam.position.x+v.x*k,wy=cam.position.y+v.y*k,wz=cam.position.z+v.z*k
        x+=(wx-x)*b;yy+=(wy-yy)*b;z+=(wz-z)*b
        this.bowed[i]=b
      }else this.bowed[i]=0
      rest[o]=x;rest[o+1]=yy;rest[o+2]=z
      this.hung.key[i]=R.key[last]-u
    }
    // Where the drawn walk meets the chain.
    this.hangAt(a.x,a.y,a.z,ex,ey,ez,span,slack,land,length)
    const junction=this.cur
    for(let i=0;i<links-1;i++){const o=i*3;seg[i]=Math.hypot(rest[o+3]-rest[o],rest[o+4]-rest[o+1],rest[o+5]-rest[o+2])}
    for(let i=0;i<links;i++){
      const o=i*3,fl=D.ground(rest[o],rest[o+2],onFoot?f.level:R.lv[last])
      floor[i]=fl;loose[i]=smoothstep(rest[o+1]-fl,.03,.25)
    }
    if(this.snapped){t.snap();this.snapped=false}
    else{
      // A jump (a new room, a ride's end): straight to rest.
      let far=0
      for(let i=0;i<rest.length;i++)far=Math.max(far,Math.abs(rest[i]-t.was[i]))
      if(far>1.5)t.snap()
      t.step(dt,slack)
    }
    // Where it is swung out, it is where the swing puts it: the edge of the picture moves with the eye, faster than the
    // chain can follow.
    if(sw>0)for(let i=1;i<links;i++){const b=this.bowed[i],o=i*3;for(let k=0;k<3;k++)t.x[o+k]+=(rest[o+k]-t.x[o+k])*b}
    const h=this.hung
    let d=0
    for(let i=0;i<links;i++){
      const o=i*3
      h.x[i]=t.x[o];h.y[i]=t.x[o+1];h.z[i]=t.x[o+2]
      if(i)d+=Math.hypot(t.x[o]-t.x[o-3],t.x[o+1]-t.x[o-2],t.x[o+2]-t.x[o-1])
      h.d[i]=d;h.hang[i]=t.x[o+1]-floor[i]
    }
    // How far along it the loop held up ends, as it is now: the brighter stretch is that far.
    this.drape.strand.u.loopEnd.value=h.d[Math.min(links-1,Math.round(loop/length*(links-1)))]
    D.write(h,junction,0,d,r.fading,weight,this.kept?-1:this.holding?this.gone*1.85/2.2:this.gone)
  }
  // The chain from an end at (ax, ay, az) onto the walk ending at (ex, ey, ez): where the point `u` metres along it
  // rests, into `o3`. Points are asked in order along it: the cursor into the readings only goes back.
  private hangAt(ax:number,ay:number,az:number,ex:number,ey:number,ez:number,span:number,slack:number,land:number,u:number){
    const D=this.drape,R=D.r,{s,y}=D,o3=this.o3,last=this.count-1
    if(span&&u<span){
      // Too far from the walk to hang onto it (over the edge of the world, or in somebody's hands): across to it, sagging.
      const q=u/span
      o3[0]=ax+(ex-ax)*q;o3[2]=az+(ez-az)*q;o3[1]=ay+(ey-ay)*q-span*(.05+slack)*4*q*(1-q)
      return
    }
    const goal=s[last]-(span?u-span:u)
    let j=this.cur
    if(j>last||s[j]<goal)j=last
    while(j>0&&s[j]>goal)j--
    this.cur=j
    const k=Math.min(last,j+1),g=s[k]-s[j]||1,m=clamp((goal-s[j])/g,0,1)
    o3[0]=R.x[j]+(R.x[k]-R.x[j])*m;o3[1]=y[j]+(y[k]-y[j])*m;o3[2]=R.z[j]+(R.z[k]-R.z[j])*m
    if(!span){
      // Hung from the hip, it falls and lies down onto the walk `land` metres on.
      const q=1-Math.min(1,u/land),h=q*q
      o3[0]+=(ax-ex)*h;o3[2]+=(az-ez)*h;o3[1]+=(ay-ey)*h
    }
  }
  // The robed residents who are walking: the cord is pushed round their hems, 8 cm clear, and lies back once they pass.
  private moving:{x:number,z:number,r:number,lo:number,hi:number}[]=[]
  // Round what is drawn of the cord, on the plan.
  private box=[0,0,0,0]
  private crowded=false
  private crowd(w:World){
    const m=this.moving,b=this.box
    m.length=0
    for(const actor of w.actors){
      if(!actor.visible)continue
      const home=actor.userData.home as number[]|undefined,p=actor.position,r=(home?.[3]??.45)+.08
      if(home&&Math.abs(p.x-home[0])+Math.abs(p.z-home[2])<=.05)continue
      if(p.x<b[0]-r-.2||p.x>b[1]+r+.2||p.z<b[2]-r-.2||p.z>b[3]+r+.2)continue
      m.push({x:p.x,z:p.z,r,lo:home?home[1]-.4:p.y-.5,hi:home?home[4]:p.y+2.2})
    }
    return m.length?m:undefined
  }
  private shy(m:{x:number,z:number,r:number,lo:number,hi:number}[]){
    const {x,z}=this.drape.r,y=this.drape.y
    for(let i=0;i<this.count;i++)for(const a of m){
      const dx=x[i]-a.x,dz=z[i]-a.z,d=Math.hypot(dx,dz)
      if(d>=a.r||d<1e-4||y[i]<a.lo||y[i]>a.hi)continue
      x[i]+=dx/d*(a.r-d);z[i]+=dz/d*(a.r-d)
    }
  }
}

/** Flight under the cord's weight. It is never taken away: for most of the night nothing changes, and by the
 * last rooms a visitor who stops rising sinks a hand's breadth a second. The rest of the weight is the pull and the heart. */
export function burden(e:Engine,w:World,weight:number){
  if(w!==e.world)return
  e.flight.sink=.2*smoothstep(weight,.62,1)
  e.flight.low=0
}
