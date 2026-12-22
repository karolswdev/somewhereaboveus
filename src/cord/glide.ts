// How the small one moves. It has no feet: it is carried a hand above the floor, and nothing it does is sudden.
// Whatever the room asks of it (keep up, come round, stop at the line, go up to an overlook) is asked here and eased
// here: it gathers speed slowly and loses it slowly, goes no faster than an unhurried walk unless it has fallen
// behind (then it rises a little and drifts), turns its hood before its body, and comes to rest like something
// settling on air. Plain arithmetic, no three.js, so that analysis/cord-glide.mjs can run it without a picture.

const {hypot,min,max,sqrt,atan2,sin,cos,exp}=Math
const wrap=(a:number)=>atan2(sin(a),cos(a))
const clamp=(v:number,a:number,b:number)=>v<a?a:v>b?b:v
const ease=(v:number,a:number,b:number)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}

/** Metres a second: an unhurried walk, and the most it ever drifts at in anybody's sight, when it has fallen a long way
 * behind. Wholly out of the picture, keeping up with somebody (`pursue`), it may go as fast as `flee`. */
export const calm=1.3,hurry=3.7,flee=7
// m/s²: the most it gathers speed by, sheds it by, and is swung round a bend by. Seconds a change of mind takes.
const gather=1,shed=1.4,swing=1.2,settle=.8,brake=.62
// The same, keeping up with somebody: it gathers and sheds speed harder, and brakes for where it stops harder too, so
// that a follower is never held below the walk of whoever it follows. Seconds the cap takes to change, seen or unseen.
const chaseGather=3.5,chaseShed=4,chaseSwing=3,chaseBrake=1.6,chaseSettle=.35,blend=.4
// Its body turns at most this fast (rad/s), and gathers that turn this slowly (rad/s²). Its hood goes first.
const spin=1.1,twist=2.2,lead=.62
// Seconds it takes to give its mind to somebody as it goes, and to its way again.
const mind=.5

export class Glide{
  /** Metres a second it is going, across the floor and up. */
  vx=0;vz=0;vy=0
  /** What it is speeding up or slowing down by, m/s². */
  private ax=0;private az=0
  /** Which way its body faces, and how fast that is changing. */
  yaw=0;turn=0
  /** How far its hood is turned ahead of its body (rad): toward wherever it is about to turn. */
  ahead=0
  /** How high it hangs above its floor (m), and how fast that is changing. A hand's width at rest. */
  lift=.1;private rising=0
  /** 0..1: how wholly it has been out of the picture, eased over `blend` seconds; with it the most it may go. */
  private unseen=0
  // Asked to keep up this frame (pursue): how wholly unseen it is, and the most it may go while seen.
  private chasing=false;private hidden=0;private seenCap=hurry;private seenWant=hurry
  /** 0..1: how wholly it looks where it is told to while it goes (`regard`), and whether it was asked to this frame. */
  private minding=0;private minded=false
  /** Turned back over its shoulder, its hood alone, for this many seconds more, by `back` (rad). */
  private glancing=0;private back=0
  get speed(){return hypot(this.vx,this.vz)}
  /** The most it may go this moment: `hurry` in sight, `flee` wholly out of it, blended. */
  get limit(){return this.seenCap+(flee-this.seenCap)*this.unseen}
  /** For the next `steer` only: it is keeping up with somebody. `scale` 1 while it is wholly out of the picture, 0
   * while any of it is in it; `seen` the most it may go while seen (hurry, unless what it keeps beside goes faster). */
  pursue(scale:number,seen=hurry){this.chasing=true;this.hidden=clamp(scale,0,1);this.seenWant=max(hurry,seen)}
  /** For the next frame only: it goes on as it was going, but turned to `face`, whichever way that is: somebody it
   * keeps beside, and has something to say to. Asked no more, it comes round to its way again. */
  regard(){this.minded=true}
  /** It is doing that now: its face is held to somebody, however fast it goes. */
  get minds(){return this.minding>.5}
  /** Its hood (only) turns back over its shoulder by `by` rad for `seconds`, and comes round again. */
  glance(by:number,seconds:number){this.back=by;this.glancing=seconds}
  /** Carried along a way already known to be clear, at (vx,vz) m/s: nothing is steered, but its body and hood come
   * round, and it rises and settles, as they would. */
  ride(dt:number,vx:number,vz:number,face:number){
    if(dt<=0)return
    this.ax=(vx-this.vx)/dt;this.az=(vz-this.vz)/dt;this.vx=vx;this.vz=vz
    // However fast it was carried, it is let down from that over a breath once it is steered again.
    const v=this.speed,cap=this.seenCap
    if(v>cap)this.unseen=max(this.unseen,clamp((v-cap)/(flee-cap),0,1))
    this.face(dt,face);this.float(dt)
  }
  /** Put somewhere, facing `yaw`, already going at (vx,vz) if it is put behind somebody walking. Only where nobody is looking. */
  place(yaw:number,vx=0,vz=0){this.vy=this.ax=this.az=this.turn=this.ahead=this.rising=this.unseen=this.glancing=this.minding=0;this.minded=false;this.vx=vx;this.vz=vz;this.yaw=yaw}
  /** One frame across the floor. (ux,uz) the way it would go (a unit, or nothing), `want` how fast the room would have
   * it go, `left` metres from where it would stop (catching up, how far it has fallen behind), `face` the way it
   * would face once it has slowed. Returns the step it takes this frame. */
  steer(dt:number,ux:number,uz:number,want:number,left:number,face:number):[number,number]{
    if(dt<=0)return [0,0]
    const chasing=this.chasing;this.chasing=false
    // Seen or unseen, the most it may go changes over a breath, never at once.
    this.unseen+=clamp((chasing?this.hidden:0)-this.unseen,-dt/blend,dt/blend)
    if(!chasing)this.seenWant=hurry
    this.seenCap+=clamp(this.seenWant-this.seenCap,-(flee-hurry)*dt/blend,(flee-hurry)*dt/blend)
    const limit=this.limit,k0=1+this.unseen,
      // (Wholly out of the picture it takes a bend harder, and picks up its speed again sooner after it.)
      [up,down,round,stop]=chasing?[chaseGather*k0,chaseShed*k0,chaseSwing*(1+2*this.unseen),chaseBrake]:[gather,shed,swing,brake]
    // Calm unless it has a long way to make up; and slowing all the way to where it stops. Keeping up with somebody,
    // as fast as that takes.
    const room=max(0,left),top=min(want,chasing?limit:calm+(hurry-calm)*ease(room,2.6,9),sqrt(2*stop*max(0,room-.04)))
    const n=hypot(ux,uz)||1,tx=ux/n*top,tz=uz/n*top
    const lag=chasing?chaseSettle/k0:settle
    let ax=(tx-this.vx)/lag,az=(tz-this.vz)/lag
    const v=this.speed
    if(v>.15){
      // Along the way it is going, and across it, each held to what a floating thing could do.
      const fx=this.vx/v,fz=this.vz/v,along=clamp(ax*fx+az*fz,-down,up),across=clamp(az*fx-ax*fz,-round,round)
      ax=along*fx-across*fz;az=along*fz+across*fx
    }else{const a=hypot(ax,az);if(a>up){ax*=up/a;az*=up/a}}
    // And no push comes all at once.
    const k=1-exp(-dt*(chasing?9*k0:4.2))
    this.ax+=(ax-this.ax)*k;this.az+=(az-this.az)*k
    this.vx+=this.ax*dt;this.vz+=this.az*dt
    const now=this.speed
    if(now>limit){this.vx*=limit/now;this.vz*=limit/now}
    if(top<=0&&now<.012){this.vx=this.vz=this.ax=this.az=0}
    this.face(dt,face)
    this.float(dt)
    return [this.vx*dt,this.vz*dt]
  }
  // It rises a little when it drifts fast, and sinks back to a hand's width as it slows: a spring, a little soft.
  private float(dt:number){
    const high=.1+.22*ease(this.speed,calm*.95,hurry)
    this.rising+=((high-this.lift)*9-this.rising*3.6)*dt;this.lift+=this.rising*dt
  }
  /** Something is in the way along x or z: that way it stops, not quite at once. */
  halt(x:boolean,z:boolean,dt:number){
    const k=exp(-dt*14)
    if(x){this.vx*=k;this.ax=0}
    if(z){this.vz*=k;this.az=0}
  }
  /** Its body comes round to `face`, or to where it is going while it goes; its hood is turned there first. */
  private face(dt:number,face:number){
    this.minding+=clamp((this.minded?1:0)-this.minding,-dt/mind,dt/mind);this.minded=false
    const v=this.speed,going=ease(v,.22,.6)*(1-ease(this.minding,0,1)),aim=v>.05?face+wrap(atan2(this.vx,this.vz)-face)*going:face
    const err=wrap(aim-this.yaw)
    this.turn+=clamp(clamp(err*1.7,-spin,spin)-this.turn,-twist*dt,twist*dt)
    this.yaw=wrap(this.yaw+this.turn*dt)
    // Glancing back, the hood goes further round than it ever leads, and quicker.
    const back=this.glancing>0,want=back?this.back:clamp(wrap(aim-this.yaw),-lead,lead),most=back?3.4:1.4
    if(back)this.glancing-=dt
    this.ahead+=clamp((want-this.ahead)*(1-exp(-dt*(back?6:3.4))),-most*dt,most*dt)
  }
  /** Up or down toward `to`, from `y`: floating free (up to an overlook, down from one), or keeping to its floor,
   * step by step. Either way it never changes how fast it is rising all at once. Returns where it is. */
  rise(dt:number,y:number,to:number,free:boolean,fast=1){
    if(dt<=0)return y
    // (`fast`: floating free a long way after somebody, out of their sight, it may rise or sink faster than it drifts;
    // stepping after somebody down a steep flight, it steps as fast as they do.)
    const [gain,most,push]=free?[.85,1.6*fast,gather*fast]:[7,2.6*fast,14*fast],want=clamp((to-y)*gain,-most,most)
    this.vy+=clamp(want-this.vy,-push*dt,push*dt)
    return y+this.vy*dt
  }
}
