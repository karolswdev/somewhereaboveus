import * as T from 'three'
import type {Engine} from '../engine'
import type {World} from '../world'
import {Drape} from './drape'
import type {Arch} from './ways'

// The cord is kept as a string, not as a trail. It is tied to the arch, runs
// straight wherever the floor between is clear, and is knotted only where the
// visitor walked out of its sight; under slight tension each knot then creeps
// toward the straight line until a wall holds it. This file keeps that string
// on the plan, and the pull along it. How it hangs is drape.ts, what it is
// drawn with is strand.ts, and the floor it lies on is read by relief.ts.
const {clamp,damp,smoothstep}=T.MathUtils
/** Where the cord still bends. `still`: it can come no straighter where it lies. */
type Knot={x:number,z:number,still:boolean}
/** How far into the arch the cord is carried: to where the passage has become its own dark. */
const depth=2.42

/** The cord: a thread of light from the visitor back along the floor to the arch they came in by. */
export class Thread{
  /** 0 slack, 1 taut. */
  taut=0
  /** Metres per second added to the visitor's motion, toward `from`. Zero unless the story sets `drag`.
   * It draws along the cord, corner by corner, so it never hauls the visitor into a wall.
   * Below zero it holds the visitor back from the arch instead: in the last passage the way home is the heavy one. */
  drag=0
  visible=true
  /** The act the night has reached, and so what the cord is like: bright and loose in the first, all but gone from
   * notice in the second, and from the third drawn thin and taut, and humming; tightest in the fourth. */
  act=1
  /** Optional: a walkable line between two floor points. Without it a cord whose
   * visitor is carried out of its sight (a ride, a flight over a wall) takes the straight line. */
  route?:(ax:number,az:number,bx:number,bz:number)=>T.Vector3[]|undefined
  private w?:World
  private drape=new Drape()
  // Arch first. Between any two neighbours the floor is clear.
  private knots:Knot[]=[]
  private door=new T.Vector3()
  private tail=new T.Vector3()
  // Into the room, square to the arch, and half the width of its opening. Zero where the cord is tied to no arch.
  private inward=new T.Vector3()
  private half=0
  // Where the visitor last stood in sight of the newest knot, and last asked.
  private seen=new T.Vector3()
  private asked=new T.Vector3()
  private foot:Knot={x:0,z:0,still:true}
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
  // What the ribbon was last built from, so that a cord at rest is not rebuilt.
  private laid=new T.Vector4()
  private heft=-1
  private stale=true
  private ctrl:number[]=[]
  constructor(private e:Engine){}
  /** The ribbon itself, for whoever needs to know whether it is drawn. */
  get mesh(){return this.drape.strand.cord}
  /** The cord enters the room at `arch` (the arch the visitor came in by, as ways.ts `archFrom` resolves it). */
  attach(w:World,arch:Arch){
    const from=arch.at,p=this.e.camera.position,d=Math.hypot(p.x-from.x,p.z-from.z)
    this.w=w;this.gone=-1;this.fall=0;this.kept=false;this.hand=undefined;this.tension=clamp(this.taut,0,1);this.stale=true;this.eye=p.y
    this.door.copy(from);this.tail.copy(from);this.half=0
    // An arch stands on the room's edge, and behind it a short passage goes dark. Carry the cord in
    // through it to where the dark is whole, so that it leaves the room instead of ending on the sill.
    const gate=arch.gate??w.gates.find(g=>Math.hypot(g.x-from.x,g.z-from.z)<2.5)
    let sill=from.y
    if(gate){
      const nx=Math.sin(gate.yaw),nz=Math.cos(gate.yaw),near=(p.x-gate.x)*nx+(p.z-gate.z)*nz>=0?1:-1
      this.inward.set(nx*near,0,nz*near);this.half=gate.width/2
      this.door.set(gate.x,gate.y,gate.z)
      this.tail.set(gate.x-nx*near*depth,gate.y,gate.z-nz*near*depth)
      sill=gate.y+.038
    }
    // The first knot is the nearest clear floor inside the sill.
    const k:Knot={x:from.x,z:from.z,still:true}
    for(let i=0;i<12&&d>.5&&w.blocked(k.x,this.floor(k.x,k.z)+1.67,k.z);i++){k.x+=(p.x-from.x)*.25/d;k.z+=(p.z-from.z)*.25/d}
    this.knots=[k]
    this.seen.set(k.x,0,k.z);this.asked.set(k.x,0,k.z)
    this.drape.attach(w,this.e.renderer,sill)
  }
  /** Metres of cord lying between the visitor and the arch. */
  get paid(){
    let d=0,{x,z}=this.foot
    for(let i=this.knots.length-1;i>=0;i--){const k=this.knots[i];d+=Math.hypot(k.x-x,k.z-z);x=k.x;z=k.z}
    return d
  }
  /** Which way the cord leaves the visitor, along the floor: the first step of the way back. */
  home(out:T.Vector3){
    const k=this.knots[this.knots.length-1]
    return k?out.set(k.x-this.foot.x,0,k.z-this.foot.z).normalize():out.set(0,0,0)
  }
  /** The point `metres` back along the cord from the hip, on the floor, into `out`: past its far end, that end (in
   * the dark of the arch). The walk home, the stay search and the small one's `carry` all follow the cord by it. */
  along(metres:number,out:T.Vector3){
    const w=this.w,k=this.knots,a=this.end
    if(!w)return out.copy(a)
    const pts:[number,number][]=[[a.x,a.z]]
    for(let i=k.length-1;i>=0;i--)pts.push([k[i].x,k[i].z])
    if(this.half)pts.push([this.door.x,this.door.z],[this.tail.x,this.tail.z])
    let left=Math.max(0,metres)
    for(let i=1;i<pts.length;i++){
      const [ax,az]=pts[i-1],[bx,bz]=pts[i],d=Math.hypot(bx-ax,bz-az)
      if(d>=left&&d>0){const x=ax+(bx-ax)*left/d,z=az+(bz-az)*left/d;return out.set(x,this.floor(x,z),z)}
      left-=d
    }
    const [x,z]=pts[pts.length-1]
    return out.set(x,this.half?this.door.y:this.floor(x,z),z)
  }
  /** The first pulse of the night: one bright bead runs down the cord from the hip to the arch. (Stream B fills it.) */
  kick(){}
  /** Let go. The near end drops where it is, and over two seconds the light runs out of the cord toward the arch. */
  part(keep=false){if(this.w&&this.gone<0){this.gone=0;this.kept=keep}}
  /** Let go with `part(true)`, it is taken up: its near end is lifted to `at` and held there. */
  grip(at:T.Vector3){this.hand=at.clone()}
  /** And goes dark in those hands anyway: the light runs out of it toward the arch. */
  drain(){this.kept=false}
  /** Story Mode is over, or the room is: no cord, and no pull left on the visitor. */
  detach(){this.w=undefined;this.drape.detach();this.e.pull=undefined}
  /** Once a frame, after the visitor has moved. `weight` 0..1 thickens and brightens the cord, and hangs it lower. */
  update(dt:number,weight:number){
    const w=this.w,e=this.e,p=e.camera.position,free=this.gone>=0,{cord,pool}=this.drape.strand
    if(!w||w!==e.world){e.pull=undefined;return}
    weight=clamp(weight,0,1)
    if(free){
      if(!this.kept)this.gone+=dt
      if(this.hand){
        // Taken up: the end is drawn into somebody's hands, and whatever lay beyond them comes after it.
        const k=1-Math.exp(-dt*3.2)
        this.end.lerp(this.hand,k);this.fall=0;this.stale=true
      }else{
        // Nothing holds it up any more.
        this.fall+=9.8*dt
        this.end.y=Math.max(this.drape.ground(this.end.x,this.end.z,this.end.y),this.end.y-this.fall*dt)
      }
    }else{
      // Tied at the hip: below the eye, a little behind it and to one side. Looked back along,
      // the cord leaves from the corner of the picture and never runs straight up the middle of it.
      const yaw=e.camera.rotation.y,sin=Math.sin(yaw),cos=Math.cos(yaw)
      this.end.set(p.x+.1*sin-.29*cos,p.y-.42-.14*weight,p.z+.1*cos+.29*sin)
      if(!e.flight.active&&!w.altitude)this.eye=p.y
      this.follow(w,p)
    }
    this.haul(w,p,dt,free)
    this.settle(dt)
    // Loose while the night is young; from the third act drawn thin and taut, whatever the weight says. (The last
    // passage sets its own.)
    const act=this.act,set=clamp(this.taut,0,1),goal=free?0:act===1?Math.min(set,.2):act===3?Math.max(set,.62):act===4?Math.max(set,.86):set
    this.tension=Math.abs(this.tension-goal)<.001?goal:damp(this.tension,goal,free?7:3.2,dt)
    cord.visible=pool.visible=this.visible&&this.gone<2
    if(cord.visible){this.lay(weight);this.mood(weight)}
  }
  // What it looks like by act, over what the weight has made of it (drape.ts).
  private mood(weight:number){
    const u=this.drape.strand.u,t=this.tension,a=this.act,free=this.gone>=0
    // Act II: dimmer, thinner and slower, easy to forget. III and IV: thin as wire, humming between its holds.
    const [glow,girth,shine,pace,hum]=a===1?[1.25,1.05,1.2,1,0]:a===2?[.5,.72,.5,.6,0]:a===3?[1,.66,.85,1.15,1.6]:a===4?[1.1,.56,.8,1.3,2.4]:[1,1,1,1,1]
    u.glow.value=(.8+.45*weight+.25*t)*glow
    u.girth.value=(.024+.02*weight)*girth
    u.strand.value=(.002+.002*weight)*Math.min(1,girth*1.2)
    u.shine.value=(.3+.12*weight)*shine
    u.pace.value=(1.25-.4*weight)*pace
    u.hum.value=free?0:(.011+.007*weight)*smoothstep(t,.55,1)*hum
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
    const w=this.w!,n=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/.3))
    let y=this.floor(ax,az)
    for(let i=0;i<=n;i++){
      const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,h=this.floor(x,z)
      // A wall, a body, or a drop no thread would lie across.
      if(Math.abs(h-y)>.8||w.blocked(x,h+1.67,z))return false
      y=h
    }
    return true
  }
  // Pay the cord out behind the visitor. A new knot is tied only where the
  // last one passes out of sight; everything between two knots is a straight run.
  private follow(w:World,p:T.Vector3){
    const k=this.knots,last=k[k.length-1],seen=this.seen
    this.foot.x=p.x;this.foot.z=p.z
    if(Math.hypot(p.x-this.asked.x,p.z-this.asked.z)<.12)return
    // Carried, or over a wall or open sky: the cord waits where it last lay.
    if(w.rides.active||w.blocked(p.x,this.floor(p.x,p.z)+1.67,p.z))return
    this.asked.set(p.x,0,p.z)
    if(!this.clear(last.x,last.z,p.x,p.z)){
      if(Math.hypot(seen.x-last.x,seen.z-last.z)>.05)k.push({x:seen.x,z:seen.z,still:false})
      // Carried off out of sight: ask the way, and keep only its corners.
      const way=Math.hypot(seen.x-p.x,seen.z-p.z)>2?this.route?.(seen.x,seen.z,p.x,p.z):undefined
      if(way)for(let i=1;i<way.length-1;i++){
        const o=k[k.length-1]
        if(!this.clear(o.x,o.z,way[i+1].x,way[i+1].z))k.push({x:way[i].x,z:way[i].z,still:false})
      }
      // A cord tied this many times is a scribble: let the oldest bends go.
      if(k.length>40)k.splice(1,k.length-40)
      this.stale=true
    }
    seen.set(p.x,0,p.z)
    if(k.length>1)k[k.length-1].still=false
  }
  // The pull on the visitor runs along the cord, never through a wall.
  private haul(w:World,p:T.Vector3,dt:number,free:boolean){
    const k=this.knots,e=this.e,drag=Math.abs(this.drag),back=this.drag<0,near=Math.max(.15,drag*dt*1.5)
    if(free||!drag){e.pull=undefined;return}
    // Reeled in, a corner reached is a corner let go.
    while(k.length>1&&Math.hypot(k[k.length-1].x-p.x,k[k.length-1].z-p.z)<near){k.pop();this.seen.set(p.x,0,p.z);this.stale=true}
    const t=k[k.length-1],d=Math.hypot(t.x-p.x,t.z-p.z)||1,way=back?-1:1,bx=way*(t.x-p.x)/d,bz=way*(t.z-p.z)/d,air=e.flight.active||w.altitude>0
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
    let v=drag*(k.length>1||back?1:smoothstep(d,.1,.7))
    for(let i=0;i<3&&(w.blocked(p.x+x*v*dt,p.y,p.z,air)||w.blocked(p.x+x*v*dt,p.y,p.z+z*v*dt,air));i++)v*=.4
    e.pull=this.pull.set(x*v,0,z*v)
  }
  // Slight tension: every knot creeps toward the straight line between its
  // neighbours and is untied when it gets there. Walls hold it back.
  private settle(dt:number){
    const k=this.knots,step=(1.6+7*this.tension)*dt
    for(let i=k.length-1;i>0;i--){
      const c=k[i]
      if(c.still)continue
      const a=k[i-1],b=k[i+1]??this.foot,ux=b.x-a.x,uz=b.z-a.z
      const u=clamp(((c.x-a.x)*ux+(c.z-a.z)*uz)/(ux*ux+uz*uz+1e-6),0,1)
      const reach=(x:number,z:number)=>Math.hypot(x-a.x,z-a.z)+Math.hypot(x-b.x,z-b.z),now=reach(c.x,c.z)
      let moved=Math.hypot(a.x+ux*u-c.x,a.z+uz*u-c.z)<.04&&this.clear(a.x,a.z,b.x,b.z)
      if(moved)k.splice(i,1)
      // Straight in if it can; failing that, back along either run toward the corner that holds it.
      else for(let m=0;m<3&&!moved;m++){
        const tx=m?m>1?b.x:a.x:a.x+ux*u,tz=m?m>1?b.z:a.z:a.z+uz*u,d=Math.hypot(tx-c.x,tz-c.z)
        if(d<.001)continue
        const f=Math.min(1,step/d),x=c.x+(tx-c.x)*f,z=c.z+(tz-c.z)*f
        if(reach(x,z)<now-1e-4&&this.clear(a.x,a.z,x,z)&&this.clear(x,z,b.x,b.z)){c.x=x;c.z=z;moved=true}
      }
      if(moved){a.still=i<2;b.still=false;this.stale=true}
      else c.still=true
    }
    this.foot.still=true
  }
  // The string on the plan, body first: the knots, newest first, then across the sill and into the arch.
  private lay(weight:number){
    const k=this.knots,c=this.ctrl,a=this.end,tense=this.tension,free=this.gone>=0,was=this.laid
    if(!free&&!this.stale&&tense===was.w&&weight===this.heft&&(a.x-was.x)**2+(a.y-was.y)**2+(a.z-was.z)**2<1e-8)return
    was.set(a.x,a.y,a.z,tense);this.heft=weight;this.stale=false
    c.length=0
    c.push(a.x,a.z)
    for(let i=k.length-1;i>0;i--)c.push(k[i].x,k[i].z)
    const held=k.length-1+this.through(c),t=this.tail
    const door=Math.hypot(t.x-c[c.length-2],t.z-c[c.length-1])>.05?c.length/2:-1
    if(door>0)c.push(t.x,t.z)
    this.drape.lay(c,held,door-1,a,tense,weight,this.kept?-1:this.gone)
  }
  // Across the sill. A string drawn into an arch goes straight for the dark where the opening
  // lets it and bears on the jamb where it does not; only failing both is it held at the first knot.
  // Returns 1 if that knot is still a corner of the string.
  private through(c:number[]){
    const k=this.knots[0],d=this.door,t=this.tail,n=this.inward,i=c.length,px=c[i-2],pz=c[i-1]
    const out=(px-d.x)*n.x+(pz-d.z)*n.z,back=(t.x-d.x)*n.x+(t.z-d.z)*n.z
    if(this.half&&out>.3&&Math.hypot(k.x-d.x,k.z-d.z)<.3){
      const f=out/(out-back),reach=this.half-.4
      const across=clamp((px+(t.x-px)*f-d.x)*n.z-(pz+(t.z-pz)*f-d.z)*n.x,-reach,reach)
      for(const part of [1,.5]){
        const x=d.x+n.z*across*part,z=d.z-n.x*across*part
        if(this.clear(x+n.x*.06,z+n.z*.06,px,pz)){c.push(x,z);return 0}
      }
    }
    c.push(k.x,k.z)
    if(Math.hypot(d.x-k.x,d.z-k.z)>.05)c.push(d.x,d.z)
    return 1
  }
}

/** Flight under the cord's weight. It is never taken away: for most of the night nothing changes, and by the
 * last rooms a visitor who stops rising sinks a hand's breadth a second. The rest of the weight is the pull and the heart. */
export function burden(e:Engine,w:World,weight:number){
  if(w!==e.world)return
  e.flight.sink=.2*smoothstep(weight,.62,1)
  e.flight.low=0
}
