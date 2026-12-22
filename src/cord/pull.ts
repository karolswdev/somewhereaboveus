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
/** Seconds into it before the small one says its line; and, sitting, how far down the eye has come by then. */
const breath=1.6,down=.5
/** Metres: how near the small one stands to say it to someone sitting. */
const beside=4.5
/** How far the eye comes down, sitting. */
const sitting=.62

export class Pull{
  /** Where the gold ends in this room, short of the arch, until the place has been taken up on it. */
  end?:T.Vector3
  /** The light holds: the hour of the room is all but stopped. */
  holds=false
  private kind:''|'look-up'|'sit'=''
  private line?:string
  private w?:World
  private seats:T.Vector3[]=[]
  private table=new T.Vector3()
  private t=0;private linger=0;private on=false;private since=0;private said=false;private sky=0;private seat=0
  private where=new T.Vector3()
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
      table.getWorldPosition(this.table)
    }
  }
  /** The room is going, or Story Mode is: everything as it was. */
  detach(){
    // (Nothing is laid again in a room that is going.)
    this.end=undefined
    if(this.on)this.let()
    if(this.sky)this.strip.gild(0)
    this.e.flight.seat=this.seat=this.sky=0
    this.listeners.skyward=this.listeners.crowd=0
    this.w=this.end=undefined;this.kind='';this.seats=[];this.t=this.since=0;this.said=false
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
        if(!this.said&&this.since>breath&&this.line&&this.listeners.small&&!this.slate.busy){this.said=true;void this.slate.say(this.line)}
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
          if(this.calling&&a&&a.visible&&l.shown&&l.framed&&Math.hypot(a.position.x-p.x,a.position.z-p.z)<=beside){this.said=true;void this.slate.say(this.line!)}
        }
      }else{
        const at=this.seats.find(s=>Math.hypot(p.x-s.x,p.z-s.z)<.8)
        this.t=at&&foot&&!moving?this.t+dt:0
        if(at&&this.t>wait){this.where.set(p.x,0,p.z);this.take()}
      }
      this.seat=damp(this.seat,this.on?sitting:0,this.on?2.4:4,dt)
      e.flight.seat=this.seat<.002?0:this.seat
    }
  }
  // The place answers: the hour stops where it is, and the room goes quiet and warm.
  private take(){
    this.on=true;this.since=0
    this.slate.stop(true)
    this.below.calm(1)
    if(this.kind==='look-up')this.holds=true
    // Sat down at the table, those standing near come a little nearer.
    else this.listeners.draw(this.table)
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