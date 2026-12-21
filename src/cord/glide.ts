// How the small one moves. It has no feet: it is carried a hand above the floor, and nothing it does is sudden.
// Whatever the room asks of it (keep up, come round, stop at the line, go up to an overlook) is asked here and eased
// here: it gathers speed slowly and loses it slowly, goes no faster than an unhurried walk unless it has fallen
// behind (then it rises a little and drifts), turns its hood before its body, and comes to rest like something
// settling on air. Plain arithmetic, no three.js, so that analysis/cord-glide.mjs can run it without a picture.

const {hypot,min,max,sqrt,atan2,sin,cos,exp}=Math
const wrap=(a:number)=>atan2(sin(a),cos(a))
const clamp=(v:number,a:number,b:number)=>v<a?a:v>b?b:v
const ease=(v:number,a:number,b:number)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}

/** Metres a second: an unhurried walk, and the most it ever drifts at, when it has fallen a long way behind. */
export const calm=1.3,hurry=3.7
// m/s²: the most it gathers speed by, sheds it by, and is swung round a bend by. Seconds a change of mind takes.
const gather=1,shed=1.4,swing=1.2,settle=.8,brake=.62
// Its body turns at most this fast (rad/s), and gathers that turn this slowly (rad/s²). Its hood goes first.
const spin=1.1,twist=2.2,lead=.62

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
  get speed(){return hypot(this.vx,this.vz)}
  /** Put somewhere, facing `yaw`, already going at (vx,vz) if it is put behind somebody walking. Only where nobody is looking. */
  place(yaw:number,vx=0,vz=0){this.vy=this.ax=this.az=this.turn=this.ahead=this.rising=0;this.vx=vx;this.vz=vz;this.yaw=yaw}
  /** One frame across the floor. (ux,uz) the way it would go (a unit, or nothing), `want` how fast the room would have
   * it go, `left` metres from where it would stop (catching up, how far it has fallen behind), `face` the way it
   * would face once it has slowed. Returns the step it takes this frame. */
  steer(dt:number,ux:number,uz:number,want:number,left:number,face:number):[number,number]{
    if(dt<=0)return [0,0]
    // Calm unless it has a long way to make up; and slowing all the way to where it stops.
    const room=max(0,left),top=min(want,calm+(hurry-calm)*ease(room,2.6,9),sqrt(2*brake*max(0,room-.04)))
    const n=hypot(ux,uz)||1,tx=ux/n*top,tz=uz/n*top
    let ax=(tx-this.vx)/settle,az=(tz-this.vz)/settle
    const v=this.speed
    if(v>.15){
      // Along the way it is going, and across it, each held to what a floating thing could do.
      const fx=this.vx/v,fz=this.vz/v,along=clamp(ax*fx+az*fz,-shed,gather),across=clamp(az*fx-ax*fz,-swing,swing)
      ax=along*fx-across*fz;az=along*fz+across*fx
    }else{const a=hypot(ax,az);if(a>gather){ax*=gather/a;az*=gather/a}}
    // And no push comes all at once.
    const k=1-exp(-dt*4.2)
    this.ax+=(ax-this.ax)*k;this.az+=(az-this.az)*k
    this.vx+=this.ax*dt;this.vz+=this.az*dt
    const now=this.speed
    if(now>hurry){this.vx*=hurry/now;this.vz*=hurry/now}
    if(top<=0&&now<.012){this.vx=this.vz=this.ax=this.az=0}
    this.face(dt,face)
    // It rises a little when it drifts fast, and sinks back to a hand's width as it slows: a spring, a little soft.
    const high=.1+.22*ease(this.speed,calm*.95,hurry)
    this.rising+=((high-this.lift)*9-this.rising*3.6)*dt;this.lift+=this.rising*dt
    return [this.vx*dt,this.vz*dt]
  }
  /** Something is in the way along x or z: that way it stops, not quite at once. */
  halt(x:boolean,z:boolean,dt:number){
    const k=exp(-dt*14)
    if(x){this.vx*=k;this.ax=0}
    if(z){this.vz*=k;this.az=0}
  }
  /** Its body comes round to `face`, or to where it is going while it goes; its hood is turned there first. */
  private face(dt:number,face:number){
    const v=this.speed,going=ease(v,.22,.6),aim=v>.05?face+wrap(atan2(this.vx,this.vz)-face)*going:face
    const err=wrap(aim-this.yaw)
    this.turn+=clamp(clamp(err*1.7,-spin,spin)-this.turn,-twist*dt,twist*dt)
    this.yaw=wrap(this.yaw+this.turn*dt)
    const want=clamp(wrap(aim-this.yaw),-lead,lead)
    this.ahead+=clamp((want-this.ahead)*(1-exp(-dt*3.4)),-1.4*dt,1.4*dt)
  }
  /** Up or down toward `to`, from `y`: floating free (up to an overlook, down from one), or keeping to its floor,
   * step by step. Either way it never changes how fast it is rising all at once. Returns where it is. */
  rise(dt:number,y:number,to:number,free:boolean){
    if(dt<=0)return y
    const [gain,most,push]=free?[.85,1.6,gather]:[7,2.6,14],want=clamp((to-y)*gain,-most,most)
    this.vy+=clamp(want-this.vy,-push*dt,push*dt)
    return y+this.vy*dt
  }
}
