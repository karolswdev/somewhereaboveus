import * as T from 'three'
import type {Engine} from '../engine'
import type {World} from '../world'
import type {Slate} from './slate'
import type {Below} from './below'
import type {Listeners} from './listeners'
import type {Strip} from './strip'
import type {Beat} from './script'

// The pull to stay. Twice in the city the place offers what the waking world
// holds back, and does not say so. Under the open sky of the City Above Clouds
// the gold ends in the middle of the avenue: look up for a while and the hour
// stops, every hood on the avenue lifts its head with yours, the light holds and
// the room goes quiet and warm. At the Ovoid Terrace the table laid for two lets
// you sit. Either way, when you come back to yourself the hour is still the
// wall's: it jumps on by however long you were away from it.
const {damp}=T.MathUtils
/** Where the gold ends under the open sky: the middle of the avenue. */
const sky:Record<string,[x:number,z:number]>={cloud:[0,2.2]}
/** The two chairs of the breakfast table, where it stands (leaks/three.ts): the near one, and the one left askew. */
const chairs:[number,number,number][]=[[.53,0,0],[-.6,0,.04]]
/** Seconds of looking up, or of standing at a chair, before the place answers. */
const wait=2.9
/** Seconds of standing at a chair before the table is there: nobody sits down at nothing. */
const setting=.7
/** Seconds into it before the small one says its line; and, sitting, how far down the eye has come by then. */
const breath=1.6,down=.5
/** How far the eye comes down, sitting; and, as it does, how far down (rad) it is still looking: across the table at the
 * other chair. Whoever stood looking at the plates would be left looking into their lap. */
const sitting=.62,across=-.28

export class Pull{
  /** Where the gold ends in this room, short of the arch, until the place has been taken up on it. */
  end?:T.Vector3
  /** The light holds: the hour of the room is all but stopped. */
  holds=false
  private kind:''|'look-up'|'sit'=''
  private line?:string
  private w?:World
  private seats:T.Vector3[]=[];private laid?:T.Object3D
  private table=new T.Vector3()
  private t=0;private linger=0;private on=false;private since=0;private said=false;private sky=0;private seat=0
  private where=new T.Vector3()
  // The look as it was left last frame while sitting down (none once they look about for themselves).
  private look?:number
  constructor(private e:Engine,private slate:Slate,private below:Below,private listeners:Listeners,private strip:Strip,private relay:()=>void,
    private free:()=>boolean){}
  /** Sat down, and the small one has still to say what the place is offering: it comes round to where it is seen. */
  get calling(){return this.kind==='sit'&&this.on&&!this.said&&!!this.line&&this.since>breath&&this.seat>down&&this.free()}
  /** A room is built. `table`: the thing under its picture, where it has one. `quiet`: the small one has nothing
   * more to say (a night that has ended). */
  attach(w:World,beat:Beat,table?:T.Object3D,quiet=false){
    this.detach()
    const pull=beat.pull
    if(!pull)return
    this.w=w;this.kind=pull.verb;this.line=quiet?undefined:pull.line
    // Under the sky there are people on the avenue: it is the one thing they all do.
    if(pull.verb==='look-up')this.listeners.crowd=5
    const spot=sky[w.id]
    if(pull.verb==='look-up'&&spot)this.end=new T.Vector3(spot[0],w.floor(spot[0],spot[1]),spot[1])
    if(pull.verb==='sit'&&table){
      table.updateMatrixWorld(true)
      this.seats=chairs.map(([x,y,z])=>table.localToWorld(new T.Vector3(x,y,z)))
      table.getWorldPosition(this.table);this.laid=table
    }
  }
  /** The room is going, or Story Mode is: everything as it was. */
  detach(){
    // (Nothing is laid again in a room that is going.)
    this.end=undefined
    if(this.on)this.let()
    if(this.sky)this.strip.gild(0)
    this.strip.stay(false)
    this.e.flight.seat=this.seat=this.sky=0
    this.listeners.skyward=this.listeners.crowd=0;this.listeners.seated=undefined
    this.w=this.end=undefined;this.kind='';this.seats=[];this.laid=undefined;this.t=this.since=0;this.said=false
  }
  /** Every frame of the room. */
  frame(dt:number,p:T.Vector3){
    const w=this.w,e=this.e
    if(!w||w!==e.world||!this.kind)return
    if(this.kind==='look-up'){
      const [x,z]=sky[w.id]??[p.x,p.z],near=Math.hypot(p.x-x,p.z-z)<(this.on?5:3.4)&&w.altitude<.5,up=e.pitch
      this.t=near&&up>(this.on?.42:.72)?this.t+dt:0
      if(!this.on&&this.t>wait)this.take()
      else if(this.on&&!this.t)this.let()
      if(this.on){
        this.since+=dt
        // The small one is the only one who says anything, and it says this looking up with them.
        if(!this.said&&this.since>breath&&this.line&&this.listeners.small&&this.slate.ready){this.said=true;void this.slate.say(this.line)}
      }
      // Looked down again, the visitor catches them still looking up a moment; then their heads come down.
      this.linger-=dt
      this.sky=damp(this.sky,this.on||this.linger>0?1:0,this.on?1.1:.9,dt)
      this.listeners.skyward=this.sky<.002?0:this.sky
      this.strip.gild(.22*this.sky)
    }else{
      const v=e.velocity,moving=Math.hypot(v.x,v.z)>.35,foot=!e.flight.active&&!w.altitude
      if(this.on){
        // Any step, and they are up again.
        if(moving||!foot||Math.hypot(p.x-this.where.x,p.z-this.where.z)>.3)this.let()
        else{
          this.since+=dt
          // Said once they have settled into it, by the small one beside them where they can see it, and only when it
          // has nothing else to say or ask: a question, a reply or an earlier room goes before it.
          const l=this.listeners,a=l.small
          if(this.calling&&a&&this.slate.ready&&l.speakable()&&l.attending){this.said=true;void this.slate.say(this.line!)}
          this.settle(dt)
        }
      }else{
        const at=this.seats.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<.8)
        // (Come down from the air to a table still as large as it is from up there, they wait for it to go and come back.)
        this.t=at&&foot&&!moving&&(this.laid?.scale.x??1)<1.01?this.t+dt:0
        if(at&&this.t>wait){this.where.set(p.x,0,p.z);this.take()}
      }
      // The table comes up while they stand at it, pulse or no pulse, and is there for as long as they sit.
      this.strip.stay(this.on||this.t>setting)
      // It comes round while they stand at the chair and sit down, not once it is time to say it.
      const comes=(this.on||this.t>.4)&&!this.said&&!!this.line&&this.free()
      this.listeners.seated=comes?{eye:this.on&&this.since>breath?p.y-w.floor(p.x,p.z):1.65-sitting,pitch:this.on&&this.look===undefined?e.pitch:Math.max(e.pitch,across)}:undefined
      this.seat=damp(this.seat,this.on?sitting:0,this.on?2.4:4,dt)
      e.flight.seat=this.seat<.002?0:this.seat
    }
  }
  // The place answers: the hour stops where it is, and the room goes quiet and warm.
  private take(){
    this.on=true;this.since=0;this.look=this.e.pitch
    this.slate.stop(true)
    this.below.calm(1)
    if(this.kind==='look-up')this.holds=true
    // Sat down at the table, those standing near come a little nearer.
    else this.listeners.draw(this.table)
  }
  // Sitting down, the look comes up with them, to the chair across the table. The first move of their own ends that.
  private settle(dt:number){
    const e=this.e
    if(this.look===undefined)return
    if(Math.abs(e.pitch-this.look)>.002||this.since>2.2||e.pitch>=across-.004){this.look=undefined;return}
    this.look=e.pitch+=(across-e.pitch)*(1-Math.exp(-3*dt))
  }
  // Back: the hour comes back, as the wall has kept it.
  private let(){
    this.on=this.holds=false;this.t=0;this.linger=2.4
    this.slate.stop(false)
    this.below.calm(0)
    // Under the sky the gold goes on from here, to the arch.
    if(this.end){this.end=undefined;this.relay()}
  }
}