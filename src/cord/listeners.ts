import * as T from 'three'
import type {Engine} from '../engine'
import type {World} from '../world'
import {pilgrim} from '../materials/drapery'
import {Footing,roll,type Route} from './footing'
import {route} from './script'
import {Small,crown,prepare} from './small'
import {Glide,calm,hurry,flee} from './glide'
import type {Arch} from './ways'
import {warm} from './ghost'
import type {Gate} from '../world'

// The hooded ones. In a story room every head is bowed, and stays bowed:
// nobody glances at a passing visitor any more. A hood moves only for a pulse.
// A room that was built with nobody to stand with is given the few who stayed.
type Options={turns:boolean,small:boolean,tall:boolean,fade:number}
interface Hood{actor:T.Group,robe:T.Mesh,motion:T.Vector3,key:number,
  /** Answers a pulse. Those who walk a round of their own, and the tall one, never do. */
  hears:boolean,
  /** Brought by the story, and taken away with it. */
  ours:boolean,
  rest:number,bow:number,yaw:number,lean:number,down:number,from:number,until:number,
  /** Called to the edge: its place there, the way to it, where it stood before, and how the walk is going. */
  slot?:T.Vector3,road?:Route,stood?:{at:T.Vector3,yaw:number,home:unknown},wait:number,pace:number,top:number,stall:number,
  /** Where it was last frame, and how fast it is going (m/s): one who walks (a procession, a round of its own) is
   * where it will be in a few seconds as well as where it is. */
  was?:T.Vector3,vx:number,vz:number}
/** How the small one was going through an arch with the visitor (`carry`): metres it was behind them along its
 * breadcrumbs, which side of their way it was on (-1, 0 or 1), its speed (m/s), and whether it was in front of
 * them inside that passage. */
export type Carry={behind:number,side:number,speed:number,ahead:boolean,
  /** There was no small one going with them: none in that room, or not yet in it. */
  alone?:boolean}
/** One crossing, kept by the director until the next room is dressed: the arch gone through (in the room left),
 * the room left, and the small one's `carry` at that moment. */
export type Crossing=Carry&{from:string,gate:{x:number,y:number,z:number,yaw:number,width:number}}
/** What the room's stage will have the small one say next (scene.ts `due`). */
export type Due=''|'line'|'ask'|'recall'

const {sin,cos,atan2,hypot,abs,min,max,exp}=Math,{damp,clamp,smoothstep}=T.MathUtils
const wrap=(a:number)=>atan2(sin(a),cos(a))
// Where it makes for, coming round a walking visitor: [metres on, metres out] past their shoulder, then before them.
const shoulder=[[1.6,1.4],[1.6,1.1],[1.4,.95],[1.4,.7]] as const,before=[[3.2,1.2],[3.2,.95],[2.7,.9],[2.7,.7]] as const
const dusk=['#7b6f9c','#a8617a','#5d74b8','#b98a5e','#6f8d93','#8c5a9e']
const midnight='#0d1030'
// How far a hood comes down: at rest, further for a pulse, at the edge, and when someone stands with it.
const bowed=.3,dip=.15,gazing=.6,lowered=.74
/** Metres from the visitor's feet to its own, up and down as well as across, that anything is said from; the first
 * thing it ever says; and how far above or below them it may be (`Listeners.speakable`, the one test of it, which the
 * room's stage and its own going both ask of where it really is). */
export const reach=4.5,nigh=3.5
const level=1.5
// Where it makes for, to say something: nearest the middle of the band first; where nowhere in that will do; never
// further than `target`, nor for the first meeting than `meets`. There it has arrived within `there` of it.
const talk=[3.7,3.45,3.95,3.2,4.2],talkWide=[4.3,4.14,3,2.9],talkNear=[2.6,2.2,2,1.8,1.5,1.35,1.2],target=4.3,meets=3.35,there=.08
// Seconds it has had something to say to somebody standing and could not be seen to say it, after which it goes further
// than it otherwise would: nearer (the first meeting), higher off its floor (`stretch`), or lower to it (`stoop`).
const vainly=1.5
// The Processional Way, where yes and no are taught: 3.0 to 3.7 m off, and nobody within `clearance` of the line
// between (waited for a while, as far as 4.1: scene.ts `limit`).
const teachAt=[3.4,3.2,3.6,3,3.7],teachFar=[3.9,4.1]
export const clearance=.8
// Seconds it looks for a place nobody will walk by before it makes do with one nobody is walking by now.
const gaps=4
// At the keys of the organ, for its own line there and for nothing else: the desk hides its hem, and it is near enough
// to be seen to the breast: its hood, and a point so many metres up it.
const breast=.95
// Metres it will lift itself off its floor, at the most, to be whole in the picture of somebody looking a little up.
const toes=.7,stretch=1.21
// And metres it will sink toward its floor, at the most, for somebody looking down at the ground, whose picture ends
// below its hood however near it stands: its hem gathers on the floor, as a child gets down to be looked at. Further
// for somebody sitting, whose eyes are lower than its hood is. (And always so much, wherever it stands: come to rest a hand
// nearer than it meant to, or breathing, its hood is not in and out of the top of the frame.)
const stoop=.35,sat=.5,yields=.1
// Going before somebody who walks on, with something to say to them: metres on ahead of them along their way, metres to
// one side of it; and how much slower or faster than they go it may be, at the most, to speak (m/s).
const leads=[3.25,2.7,2.2,3.8,1.7,1.4],abreast=[1.05,.75,.45,0],apace=.6
// How much faster than they walk it goes by them, to come round before them (m/s).
const past=2.1
// Rooms whose own thing is to rise, where it has something to say once the visitor has: it goes up to them for it.
// Metres ahead, metres aside, and how far below their eyes its hem hangs.
const risen=new Set(['temple','spores'])
const airs=[3.2,3.5,2.9,3.8,2.4,1.9,1.5],asides=[.8,.4,1.2,0],unders=[2.5,1.7,.9]
// Seconds it looks along the way home, once their word has been said.
const lingers=1.2
// Metres from the way through within which the one who turns stands; further off, only where they are seen from it.
const away=8
// A place it could not be seen from or could not reach is let alone: within this of it, for so many seconds, until the
// visitor has gone so far, or looked round so far (cosine of 20 degrees).
const barRoom=.55,barFor=5,barGone=1.6,barTurn=.94
// Seconds from when it turns its face away for a no until it has it back (`mirror`; a nod has weight, small.ts).
const averted=2.45
// The first meeting: where it waits, [metres ahead of the door, metres aside], all told no further than `meets`.
// (Where those are in the way of a procession, straight ahead between its files, or further aside.)
const meeting=[[3.27,.7],[3.27,-.7],[3.22,.9],[3.22,-.9],[3.17,1.05],[3.17,-1.05],[3.35,0],[2.96,1.55],[2.96,-1.55]] as const
// Where its hem may fall in the picture: as a rule above the foot of the frame by a tenth; and with something to say
// almost to the foot of it, if need be, so that it can be near enough to be heard by somebody looking level.
const hemRule=-.9,hemMeet=-.97

/** The way straight from `a` to (x,z) open by `ok`, looked at every quarter metre. */
const straight=(a:{x:number,z:number},x:number,z:number,ok:(x:number,z:number)=>boolean)=>{
  const n=Math.ceil(hypot(x-a.x,z-a.z)/.25)
  for(let i=1;i<=n;i++)if(!ok(a.x+(x-a.x)*i/n,a.z+(z-a.z)*i/n))return false
  return true
}
export class Listeners{
  /** Metres at which the tall one leaves. 0 and it stays where it is put. */
  shy=7
  /** Where the thing under this room's picture stands, if there is one. Whoever turns is whoever stands by it:
   * it is theirs. Set before attach. */
  by?:T.Vector3
  /** All of that thing, as it stands: nobody the story places is stood in it. Set with `by`. */
  span?:T.Box3
  /** The small one has something to say: it comes round to where the visitor is looking, turns to them and looks
   * up. At the edge it only turns round. */
  speaking=false
  /** It has something to say in this room that waits on nothing the visitor does. Whoever walks straight in is not
   * followed then but gone before, along `route` (the gold), so that it is in their picture when the time comes. */
  leads=false
  /** They stand at the table laid for two, or have sat down at it, and it has something to say to them there: it comes
   * round while they do, to where they will see it once they have: the height of their eye above the floor by then, and
   * how far up or down they will be looking (pull.ts). */
  seated?:{eye:number,pitch:number}
  /** A question it lets them walk away from (the Violet Rift): it does not come round in front of them, but goes on behind. */
  lets=false
  /** The arch ahead is held until they have answered (hold.ts), and they are coming up to it: it goes before them right up to
   * the arch, to stand between. */
  stands=false
  /** And at the arch itself: the line from the opening to them that it stands on (Hold.line). */
  between?:{x:number,z:number,ox:number,oz:number,gate:Gate}
  private post=new T.Vector2();private posted=-9;private shutOut=-9;private kept=0;private coming?:Gate
  route?:()=>T.Vector3[]|undefined
  /** The visitor has never given a pulse, and one is wanted. It asks without a word: it comes round as if to
   * speak, looks at their chest, where the cord leaves them, then round at the nearest hood, and back. */
  coax=false
  /** The last room. A line the small one cannot cross: a place, and how near it may come to it. */
  bar?:{x:number,z:number,r:number}
  /** And how it keeps the visitor company there. 'home': walking beside them, a little ahead, where it can be seen.
   * 'left': it can follow no further, and stands looking after them. */
  company:''|'home'|'left'=''
  /** The act the night has reached. In the first two they are at peace, to look at: heads level, a slow sway, and
   * some drifting together. In the third and fourth they hold their heads lower, a little turned toward the way
   * the visitor came in. Set before attach. */
  act=0
  /** 0..1: every hood in the room lifts its head to the sky. Once in the whole night. */
  skyward=0
  /** 0..1: the small one lifts its head to look up at what is over the room (the wonder rooms, on arrival). */
  marvel=0
  /** Residents to stand in a room where nobody turns (under the open sky of the city). Set before attach. */
  crowd=0
  /** The visitor has let the cord go: the small one walks to where it lies, on its own side of the line, and
   * takes it up. `cradle`: it is looking down at it in its hands. */
  fetch?:T.Vector3
  cradle=false
  /** It is standing where the cord lay. */
  fetched=false
  /** An overlook in this room: where the eye is, up there. Whoever goes up to it does not go up alone. */
  aloft?:T.Vector3
  private drifts:{h:Hood,x:number,z:number,left:number,room:number}[]=[];private paired=false
  private flank=0;private shut=false;private fore=new T.Vector2()
  private w?:World
  private ground?:Footing
  private options:Options={turns:false,small:false,tall:false,fade:0}
  private hoods:Hood[]=[]
  private gaits:((t:number)=>void)[]=[]
  private chosen?:Hood;private child?:Hood;private elder?:Hood
  private clock=0;private turned=-1;private placed=false
  // The visitor: where, how fast, which way.
  private at=new T.Vector3();private speed=0;private way=new T.Vector2()
  // The small one: where the visitor has walked (x, their feet, z), how fast it is going, how long it has been held up,
  // and how long it has been a long way behind, unseen and getting no nearer.
  private crumbs:T.Vector3[]=[];private step=0;private stuck=0;private lost=0
  // Coming through the arch behind the visitor (arrive): the way it comes, from the passage's mist over the sill and out
  // into the room to where the visitor came in; how far along that it is (below 0: still in the dark behind the mist,
  // unseen), how fast, where the sill is along it, which side of the arch it keeps to, and whether it has looked back.
  private inbound?:{pts:T.Vector3[],at:number[],s:number,v:number,sill:number,side:number,glanced:boolean}
  /** The room it was last in had it (the first meeting is in a room come to without it), the arch this room was come
   * in by, the first meeting itself, and where it would rather wait than where it was found (aside). */
  private had=false;private door?:Arch;private first=false;private berth?:T.Vector2;private came=false
  // Coming round in front of a walking visitor for something it has to say: which side of them it comes round.
  private rounding=0
  /** What the small one is doing this moment (for the checks: analysis/qa/cord/r21/A). */
  doing=''
  /** The ticket's `known` (Ticket.known), set by the director before `attach`. 'met' is put in it the moment the
   * first thing the small one ever says is said; a room come back to, or a reload, is then no first meeting. */
  known?:string[]
  /** The first thing it ever said has been said, on this ticket. (Another ticket is another visitor: `attach`.) */
  get met(){return this.greeted||!!this.known?.includes('met')}
  private greeted=false;private knew?:string[]
  // The first thing it ever says is still to be said, and this is where: nearer than anything else is.
  private get greets(){return this.w?.id===route[7]&&!this.met}
  /** A teaching beat is wanted: how near the visitor it is to stand for it, with nobody in the way. 0: none is. Set
   * every frame by the room's stage (scene.ts). */
  teach=0
  // The first meeting: where it waits (none once it has spoken, or the visitor has gone off).
  private waits?:T.Vector2
  // Where its hem may fall in the picture (hemRule, hemMeet).
  private hemLow=hemRule
  // Its place in sight was given up: not looked for again before `retry`, and then on the other side first (`flip`).
  private retry=0;private flip=0
  // Seconds it has stood at a place with something to say and nothing could be said from there; and the places let
  // alone for that, or for never having been reached: when, and where the visitor stood and looked.
  private unseenAt=0;private barred:{x:number,z:number,at:number,px:number,pz:number,fx:number,fz:number}[]=[]
  // On the way to a place: the nearest it has come to it (by the way round, while it goes round), and when it last
  // came nearer (pushed to and fro by those it works past, it can keep moving and never arrive). `makeshift`: where
  // it teaches from is not clear of everybody, and a clear place is looked for now and then.
  private closest=Infinity;private gained=0;private rounded=false;private makeshift=false;private landed=false;private sought=0
  // At the organ's keys it has been seen to the breast, and says its line from there: held until it is said.
  private atKeys=false
  // How far it has lifted itself off its floor to be seen whole, or sunk toward it (`tiptoe`), and the most it may, up
  // and down, where it now stands; and since when it has had something to say and not been seen to say it.
  private toe=0;private rises=toes;private sinks=yields;private vain=0
  // Which way they looked last frame, and for how long they have looked that way.
  private eyed=new T.Vector3();private fixed=0
  // It has just asked something: until when it keeps its place for it, unless they walk past it.
  private holding=0
  // Since when a teaching beat has been waiting on it.
  private lessonAt=0
  // The visitor's own steps, kept when the crumbs are not: where they went a ledge up or down, it can.
  private tread:T.Vector3[]=[]
  // The way home, looked along once their word has been said: which way, for how much longer, how long it has been
  // seen doing it, and whether it may do it once more for somebody who had their back to it.
  private home=new T.Vector2();private homing=0;private wistful=0;private homeSeen=0;private homeAgain=false
  // Behind the visitor and getting nowhere: how long; and the walkable way round to them it takes meanwhile, from where.
  private slow=0;private road?:Route;private roadAt=new T.Vector3(Infinity,0,0);private roadWhen=-9;private via=new T.Vector2();private viaWhen=-9
  // The Luminous Grove: the cord that was let go, its middle (found once, by name), and what the small one does about it:
  // 0 not yet, 1 going to it, 2 looking down at it, 3 looking up at the visitor, 4 done.
  private coil?:T.Vector3|null;private kneel=new T.Vector3();private mourn=0;private mourned=0
  // And its place in the visitor's sight: where that is (null: there is none here), where the visitor stood when
  // it was chosen, how long they have stood, and whether it was chosen to say something.
  private spot?:T.Vector2|null;private anchor=new T.Vector2();private stood=0;private asked=false
  private gaze=new T.Vector3()
  // How tall it stands, the way the visitor was looking when its place was chosen and when that was, and two
  // points of it in their picture.
  private crown=1.15;private bearing=new T.Vector3();private chose=0;private top=new T.Vector3();private hem=new T.Vector3()
  // How long it has been asking for a pulse without a word, and where it is looking meanwhile.
  private plea=0;private glance=new T.Vector3();private soon=new T.Vector3()
  // Its own way across the floor, metres a second.
  private pace=new T.Vector2()
  // What it is (small.ts), and how it is carried (glide.ts): it has no feet.
  private being?:Small;private flight=new Glide()
  // Up at an overlook with the visitor: where it hangs there, where they stood when that was chosen, and whether it is up.
  private perch=new T.Vector3();private perchedAt=new T.Vector2(Infinity,Infinity);private high=false;private perchEye=0;private perchWhen=0;private adrift=0
  // How the tall one held its head when it was first stood in this room, and how far it leans with what it does since.
  private poise=NaN;private tilt=0
  // The tall one: which way is out, how far it has gone, how fast, and its hover.
  private out=new T.Vector3();private gone=-1;private glide=0;private lift=0;private sway=0;private watched=0
  // Its arch, and how far short of it it stands.
  private arch=new T.Vector3();private far=1.8
  // What everyone was called to the edge to look at.
  private focus=new T.Vector3()
  // Something a body did, where, how far it carries and until when.
  private heard=new T.Vector3();private hearing=0;private heeding=-1
  // How the small one last answered back (1 its head dips, 2 its face turns away) and when; and until when every
  // robe in the room stirs.
  private mirrored=-9;private reply:0|1|2=0;private stirred=-9;private flutter=0
  constructor(private e:Engine){}
  /** The one who turns in this room, once chosen: on the first frame, when the room has shown who stands in it. */
  get one(){return this.chosen?.actor}
  get small(){return this.child?.actor}
  get tall(){return this.elder?.actor}

  /** Called when a room is built. `options` is kept, so fade may be changed while the room stands. */
  attach(w:World,options:Options){
    this.detach()
    this.w=w;this.options=options
    // Another ticket is another visitor: nothing it has said was said to them, and it has gone nowhere with them.
    if(this.known!==this.knew){this.knew=this.known;this.greeted=this.had=false}
    // The small one's model is asked for on the first room of the story, long before it joins.
    void prepare().catch(()=>{})
    this.clock=this.speed=this.step=this.stuck=this.glide=this.lift=this.sway=this.stood=this.watched=this.chose=0
    this.spot=undefined;this.asked=this.placed=this.paired=this.fetched=this.cradle=false;this.drifts.length=0;this.fetch=undefined;this.skyward=0
    this.turned=this.gone=this.heeding=-1
    this.mirrored=this.stirred=this.peered=this.posted=this.shutOut=-9;this.between=this.coming=undefined;this.flutter=0;this.reply=0;this.marvel=0;this.poise=NaN;this.tilt=0;this.high=false;this.perchedAt.set(Infinity,Infinity)
    this.inbound=this.door=this.berth=undefined;this.first=this.came=false;this.lost=this.rounding=0
    this.waits=undefined;this.hemLow=hemRule;this.retry=this.flip=this.slow=this.unseenAt=0;this.barred.length=0;this.road=undefined;this.roadWhen=this.viaWhen=-9
    this.teach=this.homing=this.adrift=this.sought=0;this.holding=this.perchWhen=this.toe=this.lessonAt=this.vain=0;this.rises=toes;this.sinks=yields;this.seated=undefined;this.rounded=false;this.homeAgain=this.atKeys=this.makeshift=false;this.tread.length=0
    this.coil=undefined;this.mourn=this.mourned=0;this.roadAt.set(Infinity,0,0)
    this.at.set(...w.start)
    // `deaf`: one the story stood here who answers nothing, ever.
    w.actors.forEach((actor,i)=>this.enrol(actor,i,!actor.userData.walking&&!actor.userData.deaf,actor.userData.walking?.2:bowed))
    const ground=this.ground=new Footing(w),[sx,,sz]=w.start
    if(options.small){
      // A being of its own (small.ts), not a resident's robe cut down. Its place is found once the floor has been read
      // (below). Until then it is not in the room.
      // Its cloth is made ready as soon as it is dressed (the model is asked for on the first room of the story), while
      // the room is still dissolving in, not on the frame it is first seen; hidden or not, it is all compiled.
      const being=this.being=new Small(()=>{
        if(this.being!==being)return
        const seen=actor.visible;actor.visible=true
        warm(this.e,actor,w.scene,()=>this.being===being&&this.w===w&&this.e.world===w)
        actor.visible=seen
      }),actor=being.group
      // The warmth in its hood is one of the room's lights from the start (small.ts says why).
      actor.position.set(sx,w.floor(sx,sz),sz);w.scene.add(actor,being.light);w.actors.push(actor)
      this.child=this.enrol(actor,901,true,.16,true)!
      this.crown=crown;this.flight.place(0)
      // Its hem can be heard when it passes close.
      Object.assign(this.child.actor,{name:'The small one',visible:false}).userData.walking=true
    }
    const to=route[route.indexOf(w.id as typeof route[number])+1]??w.next
    const gate=w.gates.find(g=>g.target===to&&abs(g.y-w.floor(g.x,g.z))<1.5)??w.gates.find(g=>g.target===to)
    if(options.tall&&gate){
      // In front of the next arch with its back to the room. The room is on an arch's +z side.
      const nx=sin(gate.yaw),nz=cos(gate.yaw)
      const actor=this.robed(midnight,gate.x+nx*1.8,gate.z+nz*1.8,atan2(-nx,-nz),1.75,902)
      actor.position.y=gate.y
      // Carried, not walking: the robe hangs still however far it travels.
      Object.assign(actor,{name:'The tall one'}).userData.glide=true
      // It touches nothing: no shadow where it would meet the floor. And its cloth can thin to nothing in the arch.
      actor.children[1].visible=false
      ;((actor.children[0] as T.Mesh).material as T.Material).transparent=true
      this.out.set(-nx,0,-nz);this.arch.set(gate.x,0,gate.z);this.far=1.8
      this.elder=this.enrol(actor,902,false,-.36,true)
    }
    // Heads are posed after the gait of every robe in the room: left alone,
    // each of those turns toward a passing visitor and nods to every note.
    const pose=()=>{for(const h of this.hoods){h.motion.x=h.bow;h.motion.y=h.yaw;h.motion.z=h===this.elder?0:this.flutter;h.robe.rotation.x+=h.lean}}
    // A room moves some of its figures (a procession, bathers), and that only
    // shows once it has run. So who stands, who is missing and who turns are
    // settled on a frame, before it is drawn: the first on which the floor has
    // been read to the end (plan.ts), which is while the room is still dissolving in.
    const settle=()=>{
      if(this.placed)return
      if(!ground.ready)return pose()
      // Whoever stands is stood first: the small one is not put where somebody stands between it and the door.
      if(options.turns||this.crowd)this.people(w,ground)
      if(this.child&&!this.came)this.meet(w,ground)
      w.gaits.push(pose)
      this.placed=true
      this.e.renderer.shadowMap.needsUpdate=true
    }
    w.gaits.push(settle)
    this.gaits.push(settle,pose)
  }
  /** Everybody the story stands in this room is standing in it. */
  get present(){return this.placed}
  /** What the room's stage will have it say next. Set by the director every frame, before `update`. */
  due:Due=''
  /** The small one is in the room and may be seen: placed, or come out of the passage's mist behind the visitor.
   * Still in the dark of the passage it is not (`present` may be true all the same: the room is dressed on time). */
  get shown(){return this.placed&&(!this.child||this.child.actor.visible)}
  /** How the small one is going with the visitor this moment, for the crossing they are making: how far behind them it
   * is along the way they walked (its breadcrumbs), which side of their way it is on, how fast it is going, and
   * whether it is in front of them, in the arch itself. */
  carry():Carry{
    const h=this.child,b=this.inbound
    if(!h||!this.placed&&!b)return {behind:0,side:0,speed:0,ahead:false,alone:true}
    const a=h.actor.position,p=this.at,dx=a.x-p.x,dz=a.z-p.z
    // Still coming through from the room before: as far behind as it still has to come.
    if(b)return {behind:this.inGap(b,p),side:b.side,speed:b.v,ahead:false}
    const side=Math.sign(dx*this.way.y-dz*this.way.x),fore=dx*this.way.x+dz*this.way.y
    return {behind:this.trail(a,p),side,speed:this.pace.length(),ahead:fore>.3&&!!this.ground?.doorway(a.x,a.z)}
  }
  /** The next room is dressed: `ctx` is the crossing that led into it (none after a checkpoint, the atlas or a
   * reload), `arch` the arch it came in by, the same one the cord is tied to. Called after `attach`.
   * It is never simply put in a room it has come to with the visitor: it comes through the arch behind them, as far
   * behind as it was, out of the mist they came out of. Only the first time, in the Processional Way, is it already
   * there: that is where it lives. */
  arrive(ctx:Crossing|undefined,arch:Arch){
    const w=this.w,h=this.child
    this.door=arch
    if(!w||!h)return
    // (Once it has said its first thing, kept with the ticket, a reload there is no first meeting: it comes in behind them.)
    this.first=w.id===route[7]&&!this.had&&!this.met
    this.hemLow=this.first?hemMeet:hemRule
    if(this.first||!arch.gate)return
    // Come with them. (Somewhere behind them, if it had not yet been seen in the room they left.)
    if(ctx)this.through(arch.gate,ctx.alone?Infinity:ctx.ahead?.8:ctx.behind,ctx.side,ctx.speed)
  }
  /** Every frame of the second half of a crossing, once the next room is up: it is already coming through. */
  entering(dt:number){
    const h=this.child
    if(!this.w||!h||!this.inbound)return
    this.enter(h,dt,this.at,1-clamp(this.options.fade,0,1))
    h.actor.rotation.y=this.flight.yaw
    this.being?.pose(dt,h.bow=damp(h.bow,.14,5,dt),h.yaw,this.flutter,this.flight,0)
  }
  /** Up at an overlook it has come up beside the visitor (and is not still on its way up). True where there is none. */
  get perched(){
    const a=this.child?.actor.position
    if(!this.aloft||!a)return true
    const p=this.e.camera.position,d=hypot(p.x-a.x,p.z-a.z)
    return this.high&&hypot(this.perch.x-a.x,this.perch.z-a.z)<.9&&abs(this.perch.y-a.y)<.6&&d>.5&&d<3.5&&abs(p.y-1.67-a.y)<1.2
  }
  /** Give the room back as it was built. */
  detach(){
    const w=this.w
    if(!w)return
    for(const g of this.gaits){const i=w.gaits.indexOf(g);if(i>=0)w.gaits.splice(i,1)}
    for(const h of this.hoods){
      const {actor,robe}=h
      if(h.ours){
        w.scene.remove(actor)
        const i=w.actors.indexOf(actor)
        if(i>=0)w.actors.splice(i,1)
        if(actor===this.being?.group){this.being.dispose();this.being=undefined;continue}
        // The robe's cut is the wardrobe's; its cloth and its shadow are ours.
        ;(robe.material as T.Material).dispose()
        const contact=actor.children[1] as T.Mesh
        contact.geometry.dispose();(contact.material as T.Material).dispose()
        continue
      }
      if(h.stood){actor.position.copy(h.stood.at);actor.rotation.y=h.stood.yaw;actor.userData.home=h.stood.home}
      h.motion.set(0,0,0)
    }
    this.hoods=[];this.gaits=[];this.crumbs.length=0
    this.had=!!this.child
    this.inbound=this.door=this.berth=undefined
    this.w=this.ground=this.chosen=this.child=this.elder=this.aloft=undefined
    this.e.renderer.shadowMap.needsUpdate=true
  }
  /** Not in the thing under this room's picture, nor within a step of it. */
  private outside(x:number,z:number,room=this.seated?.15:.6){
    const b=this.span
    return !b||x<b.min.x-room||x>b.max.x+room||z<b.min.z-room||z>b.max.z+room
  }
  private enrol(actor:T.Group,n:number,hears:boolean,rest:number,ours=false){
    const robe=actor.children[0] as T.Mesh|undefined,motion=robe?.userData.motion as T.Vector3|undefined
    if(!robe||!motion)return
    const key=roll(this.w!.id,n)
    // No two residents hold their heads quite alike.
    rest+=n>900?0:.07*(key-.5)
    // One the story stood with its head held otherwise.
    if(typeof actor.userData.up==='number')rest=-actor.userData.up
    const h:Hood={actor,robe,motion,key,hears,ours,rest,bow:rest,yaw:0,lean:0,down:0,from:0,until:-1,wait:0,pace:0,top:0,stall:0,vx:0,vz:0}
    this.hoods.push(h)
    return h
  }
  /** A robe of our own. It is cut to walk, so its own gait strides when it is moved and leaves the hood to us. */
  private robed(tint:string,x:number,z:number,yaw:number,scale:number,n:number){
    const w=this.w!,keep=w.gaits.length,actor=pilgrim(w,tint,roll(w.id,n+50)*6.28,true,null)
    this.gaits.push(...w.gaits.slice(keep))
    actor.scale.setScalar(scale)
    actor.position.set(x,w.floor(x,z),z);actor.rotation.y=yaw
    w.scene.add(actor);w.actors.push(actor)
    return actor
  }
  /** Who is standing in the room where a visitor could stand with them, who is missing, and which of them turns. */
  private people(w:World,ground:Footing){
    const [sx,,sz]=w.start,from=({actor:{position:a}}:Hood)=>hypot(a.x-sx,a.z-sz)
    const still=({position:a,userData:{home}}:T.Group)=>!!home&&abs(a.x-home[0])+abs(a.z-home[2])<.05
    const standing=this.hoods.filter(({actor:a,hears})=>hears&&a.visible&&still(a)&&ground.beside(a.position.x,a.position.y,a.position.z))
    // Built by those who remember least: a room with nobody in it still has the two or three who stayed.
    const tints=this.hoods.filter(h=>h.hears&&!h.ours).map(h=>'#'+(h.robe.material as T.MeshStandardMaterial).color.getHexString())
    const robes=tints.length?tints:dusk
    // Where something ordinary is under the picture, whoever stands by it is the one who turns: it is what they
    // remember. If nobody does, one of those who stayed is stood there, turned to where it was.
    const next=route[route.indexOf(w.id as typeof route[number])+1]??w.next,arch=w.gates.find(g=>g.target===next)
    // (Not where whoever turned there would be a room away from the way through and never seen from it: beyond the falls
    // of the Silver Pools. There it is one of those along the way.)
    const met=(x:number,z:number)=>ground.met(x,z,arch,away)
    const by=this.by,off=(h:Hood)=>by?hypot(h.actor.position.x-by.x,h.actor.position.z-by.z):Infinity
    const girth=this.span?.getSize(this.gaze).setY(0).length()!/2||1
    // Theirs only if they already stand right by it, where a pulse given beside it finds them.
    let mine=by&&standing.filter(h=>from(h)>3.4&&off(h)<girth+3.2&&this.outside(h.actor.position.x,h.actor.position.z,.3)&&met(h.actor.position.x,h.actor.position.z)).sort((a,b)=>off(a)-off(b))[0]
    const place=by&&!mine&&ground.by(by.x,by.z,[this.at,...w.actors.map(a=>a.position)],girth,arch)
    if(place&&met(place[0],place[1])){
      // In the room's own cloth, but never its darkest: whoever turns is to be seen standing there, against a night
      // sky as against a lit wall.
      const cloth=new T.Color(robes[Math.floor(roll(w.id,5)*robes.length)]),hsl=cloth.getHSL({h:0,s:0,l:0})
      if(hsl.l<.6)cloth.setHSL(hsl.h,min(hsl.s,.5),.6)
      const [x,z,yaw]=place,actor=this.robed('#'+cloth.getHexString(),x,z,yaw,.96+.12*roll(w.id,19),99)
      actor.name='Resident'
      const y=actor.position.y
      actor.userData.home=[x,y,z,.55,y+3.7]
      standing.push(mine=this.enrol(actor,99,true,bowed,true)!)
    }
    for(const [i,[x,z,yaw]] of ground.stations((w.id==='disc'?6:this.crowd||3)-standing.length,by?[by]:[]).entries()){
      const actor=this.robed(robes[Math.floor(roll(w.id,i+7)*robes.length)],x,z,yaw,.96+.12*roll(w.id,i+20),100+i)
      actor.name='Resident'
      // Like every pilgrim who stands where it was placed, it is a body.
      const y=actor.position.y
      actor.userData.home=[x,y,z,.55,y+3.7]
      standing.push(this.enrol(actor,100+i,true,bowed,true)!)
    }
    // Away from the door, and the same one every visit.
    const reach=max(0,...standing.map(from))
    const far=standing.filter(h=>from(h)>=min(9,.6*reach)).sort((a,b)=>from(a)-from(b)||a.key-b.key)
    // And one the way through passes: nobody is looked for across a room to be seen turning.
    const close=mine?[]:far.filter(({actor:{position:a}})=>ground.off(a.x,a.z,arch)<away),known=close.length?close:far
    this.chosen=mine??known[Math.floor(roll(w.id,0)*known.length)]
  }

  /** A pulse was given at p. Returns the one who turns, if any. In Act I every hood only dips. */
  pulse(p:T.Vector3){
    const o=this.options
    if(!this.w||o.fade>=1)return
    const one=o.turns?this.chosen:undefined
    for(const h of this.hoods){
      if(!h.hears||h===one)continue
      const a=h.actor.position,d=hypot(a.x-p.x,a.y+1.5-p.y,a.z-p.z)
      if(d>18&&!(one&&a.distanceTo(one.actor.position)<8))continue
      // It crosses the room like a sound: nearer hoods go first. A second pulse holds them down.
      const reached=this.clock+.03*min(d,18)
      if(this.clock>h.until)h.from=reached
      h.until=reached+.55
    }
    if(!one)return
    if(this.turned<0)this.turned=this.clock
    return one.actor
  }
  /** 0..1: this one's hood comes down and it looks at the floor. */
  lower(actor:T.Group,amount:number){
    const h=this.hoods.find(h=>h.actor===actor)
    if(!h)return
    h.down=clamp(amount,0,1)
  }
  /** The first thing it ever says is being said (scene.ts `gaze`, once it has looked at their cord, near and in the
   * picture): the first meeting is done, and kept with the ticket. It stays where it was met until it has said it. */
  greet(){
    if(!this.greets)return
    this.greeted=true
    if(this.known&&!this.known.includes('met'))this.known.push('met')
  }
  /** The gold is laid once everybody is standing, and it may run where the small one is waiting. It does not wait
   * on the prints: whoever follows them would walk through it. */
  aside(off:(x:number,z:number)=>number){
    const h=this.child,ground=this.ground,w=this.w
    // Only where it waits for the visitor (the first meeting): anywhere else it came in behind them, and follows.
    if(!h||!ground||!w||!this.first)return
    if(this.waits){
      // At its own place to be met at: kept, unless the gold runs through it; then the next of those places off it.
      const at=this.waits,[sx,,sz]=w.start,door=new T.Vector3(sx,0,sz)
      if(off(at.x,at.y)>=.6)return
      const ok=(x:number,z:number)=>this.outside(x,z)&&this.arrives(x,z)>0&&this.open(door,x,z,.6,0)
      const better=this.meetings(ground,ok).sort(([ax,az],[bx,bz])=>Number(off(bx,bz)>=.6)-Number(off(ax,az)>=.6))[0]
      if(better&&off(...better)>off(at.x,at.y)){this.waits=new T.Vector2(...better);this.berth=this.waits.clone()}
      return
    }
    // (A narrow picture has not that much room beside the gold: there it stands as far off it as can be seen whole.)
    const a=h.actor.position,[sx,,sz]=w.start,wish=this.wish(),room=min(1.3,max(.6,.85*min(...wish.map(([,side])=>abs(side)),9)))
    // Nor behind anybody who has been stood between it and the door.
    const door=new T.Vector3(sx,0,sz),seen=(x:number,z:number)=>!this.hoods.some(({actor:b})=>b!==h.actor&&b.visible&&this.hides(door,x,z,b))
    if(off(a.x,a.z)>=room&&seen(a.x,a.z))return
    const spot=ground.seek((x,z)=>off(x,z)>=room&&this.outside(x,z)&&this.arrives(x,z)>=0&&seen(x,z),wish)
    if(!spot)return
    // Never moved where it stands: it drifts over to the better place, as anybody waiting steps aside.
    this.berth=new T.Vector2(...spot)
  }
  /** Where the small one is found in a room it did not come into behind the visitor, once the floor has been read:
   * the first meeting, waiting where whoever comes through the door sees all of it, off the way through; or (a
   * checkpoint, the atlas, a reload) just out of the picture, beside or behind where the visitor stands, toward the
   * arch their cord is tied to, as if it had been there a moment already. Failing that, it comes out of the passage. */
  private meet(w:World,ground:Footing){
    const small=this.child!.actor,[sx,,sz]=w.start,y=w.floor(sx,sz)
    let spot:[number,number]|undefined
    if(this.first){
      // Its own place to be met at: a few steps ahead of the door and a little aside, near enough to be spoken from
      // (scene.ts says the first thing within 3.5 m) and whole in the picture of whoever comes in, its hem allowed down
      // almost to the foot of the frame. Not on the way through, nor behind anybody, so that it is never moved once seen.
      const next=route[route.indexOf(w.id as typeof route[number])+1]??w.next,off=ground.offFrom(w.gates.find(g=>g.target===next))
      const door=new T.Vector3(sx,0,sz),seen=(x:number,z:number)=>!this.hoods.some(({actor:b})=>b!==small&&b.visible&&this.hides(door,x,z,b))
      // (Between the files of a procession, nobody stands in front of it, though they pass beside the line to it.)
      const ok=(x:number,z:number)=>this.outside(x,z)&&this.arrives(x,z)>0&&this.open(door,x,z,.6,0)
      const places=this.meetings(ground,ok)
      spot=places.find(([x,z])=>off(x,z)>=.6)??places[0]
      if(!spot){
        const wish=this.wish(),room=min(1.3,max(.6,.85*min(...wish.map(([,side])=>abs(side)),9)))
        const fair=(x:number,z:number)=>this.outside(x,z)&&this.arrives(x,z)>=0
        spot=ground.seek((x,z)=>fair(x,z)&&off(x,z)>=room&&seen(x,z),wish)??ground.seek(fair,wish)
      }else this.waits=new T.Vector2(...spot)
    }else{
      const at=this.door?.at,fx=w.look[0]-sx,fz=w.look[2]-sz
      let bx=at?at.x-sx:-fx,bz=at?at.z-sz:-fz
      const n=hypot(bx,bz)
      if(n<.5){bx=-fx;bz=-fz}
      const m=hypot(bx,bz)||1;bx/=m;bz/=m
      look:for(const turn of [0,.5,-.5,1,-1,1.5,-1.5,2,-2])for(const far of [2.6,3.2,2.1,3.5]){
        const ux=bx*cos(turn)+bz*sin(turn),uz=bz*cos(turn)-bx*sin(turn),x=sx+ux*far,z=sz+uz*far
        if(ground.reach(x,z)<Infinity&&ground.fits(x,z,y)&&abs(w.floor(x,z)-y)<.5&&this.outside(x,z)&&this.arrives(x,z)===0&&ground.bare(x,z,.4)){spot=[x,z];break look}
      }
    }
    if(!spot&&this.door?.gate){
      // Nowhere to have been waiting: it comes out of the mist of the arch behind them, as they did.
      this.through(this.door.gate,Infinity,0,0)
      return
    }
    const [x,z]=spot??ground.entry((x,z)=>this.outside(x,z)&&this.arrives(x,z)>=0,this.wish())
    small.position.set(x,w.floor(x,z),z);small.rotation.y=atan2(sx-x,sz-z)
    this.flight.place(small.rotation.y)
    small.visible=true
  }
  /** The places to be met at (`meeting`), as [x,z], those it can stand at and `ok` allows, in order: with nobody
   * near the line from the door to it first. */
  private meetings(ground:Footing,ok:(x:number,z:number)=>boolean){
    const w=this.w!,[sx,,sz]=w.start,y=w.floor(sx,sz),fx=w.look[0]-sx,fz=w.look[2]-sz,n=hypot(fx,fz)||1,door=new T.Vector3(sx,0,sz)
    // Whoever is not a body standing in the room walks: a procession goes along the room's length, and the files it
    // walks in, aside from the door's line, are kept clear of, and not looked across.
    const files=this.hoods.filter(h=>h.hears&&h!==this.child&&h.actor.visible&&!h.actor.userData.home).map(({actor:{position:b}})=>(fx*(b.z-sz)-fz*(b.x-sx))/n)
    const all=meeting.filter(([,side])=>!files.some(f=>abs(f-side)<.75||f*side>0&&abs(f)<abs(side)))
      .map(([on,side])=>[sx+(fx*on-fz*side)/n,sz+(fz*on+fx*side)/n] as [number,number])
      .filter(([x,z])=>ground.reach(x,z)<Infinity&&ground.fits(x,z,y)&&abs(w.floor(x,z)-y)<.3&&ground.bare(x,z,.4)&&ok(x,z))
    return [...all.filter(([x,z])=>this.open(door,x,z)),...all.filter(([x,z])=>!this.open(door,x,z))]
  }
  /** How far a place is from the visitor to be spoken from: from their feet to it, in every direction. More than a
   * flight above or below them it is nowhere near. */
  private apart(p:{x:number,y:number,z:number},x:number,y:number,z:number){
    // (Sitting, their eye is lower and their feet are not.)
    const dy=y-(p.y+this.e.flight.seat-1.67)
    return abs(dy)>level?Infinity:hypot(x-p.x,dy,z-p.z)
  }
  /** The one test of whether it can say something now, from where it really is: it is in the room, whole in the
   * visitor's picture with nobody between, and no more than `most` metres from them, up and down included. `alone`:
   * and nobody within so much of the line between, or of it (the teaching). Asked by the room's stage before a word is said, and by
   * its own going (`follow`) of every place it stops at. */
  speakable(most=reach,alone=0){
    const a=this.child?.actor.position,p=this.at
    return !!a&&this.shown&&this.apart(p,a.x,a.y,a.z)<=most&&(this.framed||this.breasted)&&(!alone||this.clear(p,a,alone))
  }
  /** Metres from the visitor's feet to it, whichever way. */
  get off(){const a=this.child?.actor.position,p=this.at;return a?this.apart(p,a.x,a.y,a.z):Infinity}
  // Nobody within `room` of the line from the visitor to it, nor of it.
  private clear(p:T.Vector3,a:T.Vector3,room=clearance){
    const lx=a.x-p.x,lz=a.z-p.z,ll=lx*lx+lz*lz||1
    return !this.w!.actors.some(b=>{
      if(b===this.child?.actor||!b.visible)return false
      // (Beside or behind the visitor is not in the way: at their shoulder, 0.8 m off the line is out of the picture.
      // Beyond the small one, its nearness to it is what counts.)
      const q=b.position,u=min(1,((q.x-p.x)*lx+(q.z-p.z)*lz)/ll)
      return u>=.1&&abs(q.y-a.y)<3&&hypot(p.x+lx*u-q.x,p.z+lz*u-q.z)<room
    })
  }
  // At the organ, whose desk hides its hem: the visitor is at the keys, and it has their line for them, or is saying it.
  private get playing(){
    const w=this.w
    return w?.id==='organ'&&!!w.organ?.near()&&(this.due!==''||this.atKeys||this.stood>1)
  }
  // It stands by the keys where it is seen to the breast.
  private get beheld(){
    const a=this.child?.actor.position,c=this.e.camera
    return !!a&&this.child!.actor.visible&&this.playing&&this.bust(c.position,c.getWorldDirection(this.gaze),a.x,a.y,a.z)
  }
  /** It has come round to where they are looking, or goes before them: not merely caught in a look over their shoulder. */
  get round(){return !!this.spot||this.doing==='leads'||this.doing==='held'||this.doing==='post'||this.doing==='meet'||this.doing==='air'}
  /** It has just asked them something: it keeps its place a moment, whatever it was about, unless they walk past it. */
  hold(seconds=1.8){this.holding=this.clock+seconds}
  /** Its face is to the visitor, or near enough, and it has all but come to rest; or, with them walking, it goes along
   * with them as fast as they do, and will be where it can be heard for as long as it takes to say it. */
  get attending(){
    const a=this.child?.actor.position,p=this.at
    // (Its hood as it really is: turned away for a no, or round at somebody, it is not to them.)
    if(!a||this.reply===2&&this.clock-this.mirrored<averted||abs(wrap(atan2(p.x-a.x,p.z-a.z)-this.flight.yaw-this.flight.ahead-this.child!.yaw))>.8)return false
    if(this.speed<=.3)return this.step<.35
    const vx=this.pace.x-this.way.x*this.speed,vz=this.pace.y-this.way.y*this.speed
    return hypot(vx,vz)<apace&&this.apart(p,a.x+vx*1.8,a.y,a.z+vz*1.8)<=reach
  }
  // Enough to say the organ's line from, and nothing else: come to rest there, its face to them.
  private get breasted(){return (this.due==='line'&&this.step<.5&&this.attending||this.atKeys)&&this.beheld}
  // Seen so, standing at (x,y,z): its hood and its breast well inside the picture, nobody and nothing between.
  private bust(p:T.Vector3,f:T.Vector3,x:number,y:number,z:number){
    const d=hypot(x-p.x,z-p.z)
    if(d<.98||d>2.4)return false
    for(const up of [this.crown,breast]){
      const q=this.project(p,f,x,y+up,z,this.top)
      if(q.z<.5||abs(q.x)>.84||q.y<-.84||q.y>.88)return false
    }
    if(this.hoods.some(({actor:b})=>b!==this.child?.actor&&b.visible&&this.hides(p,x,z,b,true)))return false
    return this.sight(p,x,y+1.02,z)
  }
  // How far it lifts itself off a floor at `y` to be seen so over the edge of their picture; -1 where it cannot be.
  private peep(p:T.Vector3,f:T.Vector3,x:number,y:number,z:number){return [0,.12,.24,.36].find(up=>this.bust(p,f,x,y+up,z))??-1}
  // Nothing the room is built of stands between two places, at the height the look passes it.
  private sight(p:T.Vector3,x:number,y:number,z:number){
    const n=Math.ceil(hypot(x-p.x,y-p.y,z-p.z)/.12),walls=this.w!.walls
    for(const [a,c,ww,dd,lo,hi,round] of walls){
      // (Most of a room is nowhere near.)
      if(a+ww<min(x,p.x)||a-ww>max(x,p.x)||c+dd<min(z,p.z)||c-dd>max(z,p.z))continue
      for(let i=1;i<n;i++){
        const u=i/n,qx=p.x+(x-p.x)*u,qy=p.y+(y-p.y)*u,qz=p.z+(z-p.z)*u
        if(qy>=lo&&qy<=hi&&(round?hypot(qx-a,qz-c)<ww:abs(qx-a)<ww&&abs(qz-c)<dd))return false
      }
    }
    return true
  }
  // A place just chosen: nothing is yet held against it.
  private fresh(){this.stuck=this.unseenAt=this.slow=0;this.closest=Infinity;this.gained=this.clock;this.road=undefined;this.viaWhen=-9;this.rounded=this.landed=false}
  // A place is let go of, whichever way it failed: not looked at again for a while, and the visitor's other side first.
  private reject(p:T.Vector3,spot:T.Vector2){
    const f=this.e.camera.getWorldDirection(this.gaze),n=hypot(f.x,f.z)||1
    this.barred.push({x:spot.x,z:spot.y,at:this.clock,px:p.x,pz:p.z,fx:f.x/n,fz:f.z/n})
    if(this.barred.length>6)this.barred.shift()
    this.flip=f.x*(spot.y-p.z)-f.z*(spot.x-p.x)>0?-1:1
    this.spot=undefined;this.retry=this.clock+.3
  }
  /** Nobody within `room` of the line from `p` to a place (x,z), nor of the place itself just beyond it (a figure seen
   * against somebody's robe, or half behind it, does not read); nor anybody walking (the Processional Way's own
   * procession) who will be, any time in the next `until` seconds; nor who will walk through the place itself in the
   * next half minute. Measured from the middle of each of them. */
  private open(p:{x:number,z:number},x:number,z:number,room=clearance,until=10){
    const lx=x-p.x,lz=z-p.z,l2=lx*lx+lz*lz||1
    return !this.hoods.some(({actor:b,vx,vz})=>{
      if(b===this.child?.actor||!b.visible)return false
      const moving=until>0&&hypot(vx,vz)>.05
      for(let s=0;s<=(moving?30:0);s+=1){
        const bx=b.position.x+vx*s,bz=b.position.z+vz*s,u=((bx-p.x)*lx+(bz-p.z)*lz)/l2
        if(s>until){if(hypot(bx-x,bz-z)<room)return true;continue}
        if(u>.08&&u<1.3&&hypot(p.x+lx*min(u,1)-bx,p.z+lz*min(u,1)-bz)<room)return true
      }
      return false
    })
  }
  /** It comes through the arch `g` behind the visitor: from the mist at the back of the passage (2.4 m in), over the sill
   * and out into the room to where the visitor came in, half a metre to the `side` it was on. Started as far along that
   * as it is `behind` them, going at `speed`: if that is still behind the mist, it is unseen until it has come that far. */
  private through(g:Gate,behind:number,side:number,speed:number){
    const w=this.w!,[sx,,sz]=w.start,fy=w.floor(sx,sz)
    let nx=sin(g.yaw),nz=cos(g.yaw)
    // The room is on the arch's +z side; whichever side the visitor was put, that is the way in.
    if((sx-g.x)*nx+(sz-g.z)*nz<0){nx=-nx;nz=-nz}
    const o=(side||0)*clamp(g.width/2-.3,0,.5),px=nz*o,pz=-nx*o,depth=hypot(sx-g.x,sz-g.z)
    // (From behind the passage's far veil, 2.5 m in, with room for all of it: it is never seen to appear.)
    const pts=[new T.Vector3(g.x-nx*2.9+px,g.y,g.z-nz*2.9+pz),new T.Vector3(g.x+px,g.y,g.z+pz)]
    // Straight out of the arch first, as the visitor came; then round to where they stand (the apex's arch is to one
    // side of it).
    const out=min(1.6,depth-.6)
    if(out>.3){const x=g.x+nx*out+px,z=g.z+nz*out+pz;pts.push(new T.Vector3(x,w.floor(x,z),z))}
    pts.push(new T.Vector3(sx+px*1.2,fy,sz+pz*1.2))
    const at=[0]
    for(let i=1;i<pts.length;i++)at.push(at[i-1]+hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z))
    const total=at[at.length-1]
    // Never at the visitor's heels on arrival, never so far back that it is a long wait, and never part-way along: it
    // comes the whole way through the passage.
    const s=clamp(total-max(behind,1.6),-6,0)
    this.inbound={pts,at,s,v:clamp(speed,.8,flee),sill:2.9,side:side||(roll(w.id,77)>.5?1:-1),glanced:false}
    this.came=true
    this.crumbs.length=0;this.crumbs.push(new T.Vector3(sx,fy,sz))
    const small=this.child!.actor
    this.flight.place(atan2(nx,nz),nx*this.inbound.v,nz*this.inbound.v)
    small.visible=false
    this.go(this.inbound)
  }
  // Where it is along its way in.
  private go(b:NonNullable<typeof this.inbound>){
    const a=this.child!.actor.position,{pts,at}=b,s=clamp(b.s,0,at[at.length-1])
    let i=1
    while(i<at.length-1&&at[i]<s)i++
    const u=(s-at[i-1])/((at[i]-at[i-1])||1),p=pts[i-1],q=pts[i]
    a.x=p.x+(q.x-p.x)*u;a.z=p.z+(q.z-p.z)*u
    // Level with the sill in the passage; then its own floor, eased.
    if(s<=b.sill+.05)a.y=p.y+(q.y-p.y)*u
    return atan2(q.x-p.x,q.z-p.z)
  }
  /** How far it still is behind the visitor while it comes in: the rest of its way in, then the way they walked. */
  private inGap(b:NonNullable<typeof this.inbound>,p:T.Vector3){
    const end=b.pts[b.pts.length-1],a=this.child!.actor.position,rest=b.at[b.at.length-1]-b.s
    const along=rest+this.walked(end,p)
    return b.s>b.sill?min(along,hypot(p.x-a.x,p.z-a.z)):along
  }
  // Metres from a place to the visitor along their breadcrumbs.
  private walked(from:{x:number,z:number},p:T.Vector3){
    const c=this.crumbs
    if(!c.length)return hypot(p.x-from.x,p.z-from.z)
    let d=hypot(c[0].x-from.x,c[0].z-from.z)
    for(let i=1;i<c.length;i++)d+=hypot(c[i].x-c[i-1].x,c[i].z-c[i-1].z)
    return d+hypot(p.x-c[c.length-1].x,p.z-c[c.length-1].z)
  }
  /** How far behind the visitor it is: along their breadcrumbs, and never less than the straight distance. */
  private trail(a:T.Vector3,p:T.Vector3){
    const straight=hypot(p.x-a.x,p.z-a.z)
    return this.crumbs.length?max(straight,min(this.walked(a,p),straight*3)):straight
  }
  // The visitor's own way across the floor, a crumb every 0.4 m, for it to come after.
  private record(p:T.Vector3){
    const c=this.crumbs,last=c[c.length-1]
    if(!last||hypot(p.x-last.x,p.z-last.z)>.4){c.push(new T.Vector3(p.x,p.y-1.67,p.z));if(c.length>160)c.shift()}
  }
  // Their own steps, for as long as they walk: where they went down off the boards, or up onto them, so can it.
  private follows(p:T.Vector3,moved:number){
    const t=this.tread,last=t[t.length-1],w=this.w!
    if(moved>1.2)t.length=0
    if(w.altitude>.3||w.rides.active||last&&hypot(p.x-last.x,p.z-last.z)<=.3)return
    t.push(new T.Vector3(p.x,w.floor(p.x,p.z),p.z));if(t.length>70)t.shift()
  }
  // On the visitor's own steps (within `beside` of the line of them), at the height they went there, a ledge up or down
  // from where it is or less: a walker went this way.
  private trod(x:number,z:number,beside=.4){
    const t=this.tread,a=this.child!.actor.position,w=this.w!,f=w.floor(x,z)
    if(abs(f-a.y)>.85&&abs(f-w.floor(a.x,a.z))>.85)return false
    for(let i=t.length-1;i>0;i--){
      const p=t[i-1],q=t[i],lx=q.x-p.x,lz=q.z-p.z,l2=lx*lx+lz*lz
      if(l2>1)continue
      const u=clamp(((x-p.x)*lx+(z-p.z)*lz)/(l2||1),0,1)
      if(hypot(p.x+lx*u-x,p.z+lz*u-z)<beside&&min(abs(f-p.y),abs(f-q.y))<.3)return !w.blocked(x,f+1.67,z)&&!w.blocked(x,f+.9,z)&&!this.ground!.doorway(x,z)
    }
    return false
  }
  // The furthest along of their last steps that it can go straight to from where it is, more than half a step off.
  private footstep(a:T.Vector3,ok:(x:number,z:number)=>boolean){
    const t=this.tread
    for(let i=t.length-1;i>=max(0,t.length-40);i--){
      const q=t[i],d=hypot(q.x-a.x,q.z-a.z)
      if(d>.35&&d<2.4&&straight(a,q.x,q.z,ok))return q
    }
  }
  /** One frame of coming in through the arch behind the visitor, at the pace it takes to keep up with them (as fast
   * as `flee` while wholly out of their picture, no faster than `hurry` while any of it is in it). Once it is out of
   * the arch and up with them, it follows as it does anywhere. Returns how its head is held. */
  private enter(h:Hood,dt:number,p:T.Vector3,live:number){
    const b=this.inbound!,actor=h.actor,a=actor.position,g=this.flight,c=this.e.camera
    this.record(p)
    const gap=this.inGap(b,p),unseen=!actor.visible||this.fills(c.position,c.getWorldDirection(this.gaze),a.x,a.y,a.z)===0
    g.pursue(unseen?1:0)
    // How fast it would go: as fast as they walk, and more the further behind it is; braking only for its own place behind them.
    // (Never stopped short of the room's side of the threshold, from where it can walk on: see `clear` in follow.)
    const want=clamp(this.speed+1.3*(gap-2.3),b.s<b.sill+1?.8:0,unseen?flee:hurry)
    b.v+=clamp(want-b.v,-4*dt,3.5*dt)
    // (A long frame is not a long step: nothing it does is ever more than a short step at once.)
    b.s+=min(b.v*dt,.28)
    if(b.s<0){actor.visible=false;return h.rest}
    if(!actor.visible){
      // It steps out of the mist the way the visitor did.
      actor.visible=true
      this.e.renderer.shadowMap.needsUpdate=true
    }
    const yaw=this.go(b)
    if(b.s>b.sill+.05)a.y=g.rise(dt,a.y,this.w!.floor(a.x,a.z),false)
    g.ride(dt,sin(yaw)*b.v,cos(yaw)*b.v,yaw)
    // Over the sill it looks back once, at the passage, as anyone does at a door they have just come through.
    if(!b.glanced&&b.s>=b.sill){b.glanced=true;g.glance(1.35*b.side,.6)}
    this.step=g.speed
    const end=b.at[b.at.length-1],close=hypot(p.x-a.x,p.z-a.z)
    if(b.s>=end||b.s>b.sill+1&&close<2.6||live<=0&&b.s>b.sill+1){
      // Through, and up with them: from here it follows, already going the way it was.
      this.inbound=undefined
      this.stuck=this.lost=0
    }
    return this.step>.35?.14:h.rest
  }
  /** Something only a body does happened at `point` (a ripple, a car that really goes somewhere): for `seconds`
   * every hood within `reach` of it turns its head that way. Call it for as long as it goes on. */
  /** The small one gives back the answer it was given, before it says anything: yes, its head dips once; no, it
   * turns its face away; nothing, and it goes on looking at the visitor. */
  mirror(answer:0|1|2){this.reply=answer;this.mirrored=this.clock}
  /** It lifts its head to look at what is over them for so long, and back at them: told that it is raining, it looks. */
  peer(seconds:number){this.peered=this.clock;this.peers=seconds;this.reply=0}
  private peered=-9;private peers=0
  /** For `seconds` every robe in the room stirs, as cloth does in a rush of air. No head lifts for it. */
  stir(seconds=2.4){this.stirred=Math.max(this.stirred,this.clock+seconds)}
  heed(point:T.Vector3,reach=14,seconds=1.6){
    this.heard.copy(point);this.hearing=reach;this.heeding=this.clock+seconds
  }
  /** Every standing resident comes to the edge that faces `point`, on either side of the visitor who is looking at
   * it, and looks down with them. The way from the visitor to the edge is left open; the small one stands nearest. */
  gather(point:T.Vector3){
    const ground=this.ground,w=this.w,at=this.at
    if(!ground||!w||this.options.fade>=1)return
    this.focus.copy(point)
    const far=hypot(point.x-at.x,point.z-at.z)||1,fx=(point.x-at.x)/far,fz=(point.z-at.z)/far
    const stands=(x:number,z:number)=>!w.blocked(x,w.floor(x,z)+1.67,z)
    /** `short` of the last floor on the way to the point (half a step), `side` metres to the visitor's right. */
    const brink=(side:number,short=.5)=>{
      const ox=at.x-fz*side,oz=at.z+fx*side
      let last=-Infinity
      for(let s=-9;s<40;s+=.2)if(stands(ox+fx*s,oz+fz*s))last=s
      for(let s=last-short,back=0;back<8;back++,s-=.25)if(stands(ox+fx*s,oz+fz*s))return {x:ox+fx*s,z:oz+fz*s}
    }
    const take=(h:Hood,x:number,z:number,road:Route,walk:number)=>{
      const {actor}=h
      h.stood??={at:actor.position.clone(),yaw:actor.rotation.y,home:actor.userData.home}
      // On the way it is nobody's obstacle, and it never becomes one again.
      actor.userData.home=undefined
      h.slot=new T.Vector3(x,0,z);h.road=road
      // About six seconds, and not all on the same beat. From across a wide room it takes longer: nobody runs.
      h.top=clamp(walk/5,.7,3.2)
      h.wait=this.clock+h.key;h.stall=h.pace=0
    }
    // The small one is at the edge with the rest, and nearest: on the right of the way there, within reach. It goes
    // to the very lip, as a child does, where whoever looks down over it can still see it.
    const child=this.child,place=child&&brink(.85,0)
    if(child&&place){
      const road=ground.flood(place.x,place.z),{x,z}=child.actor.position
      take(child,place.x,place.z,road,ground.walk(road,x,z))
      child.wait=this.clock
    }
    const called=new Set(this.hoods.filter(h=>h.hears&&h!==child&&(h.actor.userData.home||h.slot)))
    // The first two stand wide enough apart to be seen past, and near enough to be seen: closer on a narrow screen.
    // Whoever is beside the small one leaves it room.
    const first=clamp(.5+.55*this.e.camera.aspect,1.1,1.38)
    for(let i=0;called.size&&i<called.size+8;i++){
      const side=first+1.55*(i>>1),spot=brink(i%2?-side:side+(place?.35:0))
      if(!spot)continue
      // Whoever has least far to come takes the place nearest the visitor.
      const road=ground.flood(spot.x,spot.z),walk=({actor:{position:a}}:Hood)=>ground.walk(road,a.x,a.z)
      const h=[...called].reduce((best,h)=>walk(h)<walk(best)?h:best)
      // Someone on a gallery of their own cannot come down.
      if(walk(h)===Infinity)continue
      called.delete(h)
      take(h,spot.x,spot.z,road,walk(h))
    }
  }
  /** The visitor has come away from the edge. The small one comes with them; the rest stay looking. */
  leave(){
    const h=this.child
    if(h)h.slot=h.road=undefined
    this.crumbs.length=0
    this.speaking=this.lets=this.stands=false;this.between=undefined
  }
  /** The small one is whole in the visitor's picture, hood and hem, and near enough to be seen looking up. True
   * where there is none. */
  get faced(){
    const a=this.child?.actor.position,c=this.e.camera
    if(!a)return true
    if(!this.framed)return false
    // And will be for the next second: somebody walking past it has not stopped to be spoken to.
    if(this.speed<.4)return true
    c.getWorldDirection(this.gaze)
    // (Going before them, it is as far off in a second as it is now.)
    const on=this.doing==='leads'?this.speed:min(this.speed,4),vx=(this.way.x*on-this.pace.x)*1.1,vz=(this.way.y*on-this.pace.y)*1.1
    return this.fills(this.soon.set(c.position.x+vx,c.position.y,c.position.z+vz),this.gaze,a.x,a.y,a.z)>0
  }
  /** The same, this moment: whoever is walking may be about to pass it. */
  get framed(){
    const a=this.child?.actor.position,c=this.e.camera
    if(!a)return true
    if(!this.placed||!this.child!.actor.visible||hypot(a.x-this.at.x,a.z-this.at.z)>11||this.fills(c.position,c.getWorldDirection(this.gaze),a.x,a.y,a.z)<=0||!this.sight(c.position,a.x,a.y+1,a.z))return false
    // With nobody standing, or passing, between.
    // (Somebody on the floor under the line between two who are up in the air is not between them.)
    const p=c.position,l2=(a.x-p.x)**2+(a.z-p.z)**2||1
    return !this.hoods.some(({actor:b})=>{
      if(b===this.child!.actor||!b.visible||!this.hides(p,a.x,a.z,b,true))return false
      const q=b.position,u=clamp(((q.x-p.x)*(a.x-p.x)+(q.z-p.z)*(a.z-p.z))/l2,0,1)
      return p.y+(a.y-p.y)*u<q.y+2.1*b.scale.y
    })
  }
  /** It is asking for a pulse this moment: looking at where the cord leaves the visitor. */
  get pleading(){return this.plea>0&&this.plea%5.6>1&&this.plea%5.6<2.5}
  // Where a point falls in a picture taken from `p` along `f`: across and up as fractions of the frame from its
  // middle, and (z) how far in front of the lens.
  private project(p:T.Vector3,f:T.Vector3,x:number,y:number,z:number,out:T.Vector3){
    const c=this.e.camera,half=Math.tan(c.fov*Math.PI/360),n=hypot(f.x,f.z)||1e-6,rx=-f.z/n,rz=f.x/n
    const vx=x-p.x,vy=y-p.y,vz=z-p.z,front=vx*f.x+vy*f.y+vz*f.z||1e-6
    return out.set((vx*rx+vz*rz)/(front*half*c.aspect),(-rz*f.y*vx+(rz*f.x-rx*f.z)*vy+rx*f.y*vz)/(front*half),front)
  }
  // How the small one sits in such a picture, standing at (x,y,z): 1 whole and with room round it, 0 not in it at
  // all, -1 cut by its edge.
  private fills(p:T.Vector3,f:T.Vector3,x:number,y:number,z:number){
    const c=this.e.camera,top=this.project(p,f,x,y+this.stature,z,this.top),hem=this.project(p,f,x,y,z,this.hem)
    if(top.z<.5||hem.z<.5)return top.z<.5&&hem.z<.5?0:-1
    // (Half a metre either side of it: turned, its train is that wide.)
    const wide=.5/(hem.z*Math.tan(c.fov*Math.PI/360)*c.aspect),across=abs(top.x)
    if(across+wide<.95&&top.y<.92&&hem.y>this.hemLow)return 1
    return across-wide>1.02||hem.y>1.02||top.y<-1.02?0:-1
  }
  // The same, in the picture a visitor comes through the door with.
  private arrives(x:number,z:number){
    const w=this.w!,[sx,sy,sz]=w.start
    return this.fills(this.top.set(sx,sy,sz).clone(),this.glance.set(w.look[0]-sx,w.look[1]-sy,w.look[2]-sz).normalize(),x,w.floor(x,z),z)
  }
  // Places to wait where whoever comes through the door sees all of it: off along the way they are looking, far
  // enough that its hem is in the picture, and to one side (a narrow picture has not much side to it).
  private wish(){
    const w=this.w!,c=this.e.camera,[sx,sy,sz]=w.start,half=Math.tan(c.fov*Math.PI/360)
    const up=atan2(w.look[1]-sy,hypot(w.look[0]-sx,w.look[2]-sz)),low=Math.atan(.84*half)-up,spots:[number,number][]=[]
    if(low<.1)return spots
    const least=max(3.4,(sy-w.floor(sx,sz))/Math.tan(low))
    // A little further than it need be: whoever walks straight in has it whole before them for longer.
    for(const lean of [min(.4,.45*c.aspect*half),min(.26,.3*c.aspect*half)])for(const k of [1.25,1.45,1.08,1.7,2]){
      const far=least*k
      if(far<9.2)spots.push([far,far*lean],[far,-far*lean])
    }
    return spots
  }
  /** Everyone called to the edge has come to it. */
  get settled(){
    return this.hoods.every(({slot,stall,actor:{position:a}})=>!slot||stall>2.5||hypot(slot.x-a.x,slot.z-a.z)<.25)
  }
  /** Every frame of a story room. dt is the visitor's own time, so slowing the hour does not slow a hood. */
  update(dt:number,p:T.Vector3){
    if(!this.w)return
    const t=this.clock+=dt,live=1-clamp(this.options.fade,0,1)
    const mx=p.x-this.at.x,mz=p.z-this.at.z,moved=hypot(mx,mz)
    // A visitor who is suddenly somewhere else was carried there, not walking.
    if(moved>1.2){this.speed=0;this.crumbs.length=0}
    else if(dt>0)this.speed=damp(this.speed,moved/dt,8,dt)
    if(moved>1e-4)this.way.set(mx/moved,mz/moved)
    this.at.copy(p)
    this.follows(p,moved)
    const look=this.e.camera.getWorldDirection(this.gaze)
    if(look.dot(this.eyed)>.999)this.fixed+=dt
    else{this.fixed=0;this.eyed.copy(look)}
    // A robe stirs and settles: quick at first, then slower, like cloth after a gust.
    this.flutter=damp(this.flutter,t<this.stirred?live*(.8+.2*sin(t*5.3)):0,t<this.stirred?6:1.1,dt)
    if(this.placed&&!this.paired){this.paired=true;if(this.act&&this.act<3)this.pair()}
    for(const d of this.drifts)this.drift(d,dt)
    for(const h of this.hoods){
      const a=h.actor.position
      if(h!==this.child&&dt>0){
        if(h.was&&hypot(a.x-h.was.x,a.z-h.was.z)<1){h.vx=damp(h.vx,(a.x-h.was.x)/dt,3,dt);h.vz=damp(h.vz,(a.z-h.was.z)/dt,3,dt)}
        ;(h.was??=new T.Vector3()).copy(a)
      }
      let bow=h.rest+.014*sin(t*.37+h.key*40),yaw=0
      if(h===this.child){
        const x=a.x,z=a.z
        this.doing=''
        if(this.inbound){bow=this.enter(h,dt,p,live);this.doing='inbound'}
        else if(this.placed)bow=this.soar(h,dt,p,live)??(h.slot?this.beside(h,dt,p,live):this.last(h,dt,p,live)??this.follow(h,dt,p,live))
        h.actor.rotation.y=this.flight.yaw
        if(dt>0)this.pace.set((a.x-x)/dt,(a.z-z)/dt)
      }
      else if(h===this.elder)this.hover(h,dt,p,live)
      else if(h.slot)bow=this.walk(h,dt)
      else if(h===this.chosen&&this.turned>=0){
        // About twenty degrees toward the visitor, and the head comes up a little. Then it holds.
        const k=live*smoothstep(t-this.turned,0,1.3)
        yaw=k*clamp(wrap(atan2(p.x-a.x,p.z-a.z)-h.actor.rotation.y),-.35,.35)
        bow-=.16*k
      }
      if(t<this.heeding&&h.hears&&h!==this.child&&!h.slot&&hypot(a.x-this.heard.x,a.z-this.heard.z)<this.hearing){
        yaw=live*clamp(wrap(atan2(this.heard.x-a.x,this.heard.z-a.z)-h.actor.rotation.y),-.6,.6)
        bow-=.1*live
      }
      if(h.hears&&h!==this.child&&h!==this.elder&&!h.slot&&!h.actor.userData.walking){
        const act=this.act,[dx,,dz]=this.w.start
        // Early on, serene: the head level and a slow sway, nothing hurried.
        if(act&&act<3){bow-=.17*live;if(!yaw)yaw=live*.07*sin(t*.17+h.key*31)}
        // Later, longing: the head lower, and turned a little toward where the visitor came in.
        else if(act===3||act===4){
          bow+=.11*live
          if(!yaw)yaw=live*.6*clamp(wrap(atan2(dx-a.x,dz-a.z)-h.actor.rotation.y),-.42,.42)
        }
        // Under an open sky, once, every head comes up.
        // (High enough to be seen from across the avenue, and one after another, not on one beat.)
        const up=live*smoothstep(this.skyward,.22*h.key,.22*h.key+.78)
        if(up){bow+=(-.78-bow)*up;yaw*=1-up}
      }
      if(h===this.child){
        // Asked for a pulse, standing in the visitor's picture: up at them, down at their chest, round at the
        // nearest hood, and back. Nothing is said.
        const asks=this.coax&&live>0&&!h.slot&&this.step<.25&&this.faced
        // (Somebody passing between them only interrupts it.)
        this.plea=asks?this.plea+dt:this.coax?this.plea:0
        const u=this.plea%5.6,to=u>2.5&&u<4.3?this.nearby(a):undefined
        if(asks&&u>1&&u<2.5)bow+=.34
        if(to){yaw=clamp(wrap(atan2(to.x-a.x,to.z-a.z)-h.actor.rotation.y),-.95,.95);bow=-.06}
      }
      if(h===this.child&&this.marvel)bow+=(-.62-bow)*this.marvel*live
      if(h===this.child&&t-this.peered<this.peers+.4)bow+=(-.74-bow)*live*smoothstep(t-this.peered,0,.4)*(1-smoothstep(t-this.peered,this.peers,this.peers+.4))
      if(h===this.child&&this.reply&&t-this.mirrored<2.2){
        const u=t-this.mirrored
        // Large enough to be read from across a room: a whole nod, a whole turn of the head and shoulders away.
        if(this.reply===1)bow+=1.05*live*Math.sin(Math.PI*clamp(u/1.4,0,1))
        else{yaw=live*(h.key>.5?1:-1)*1.3*smoothstep(u,0,.8)*(1-smoothstep(u,1.5,2.2));bow+=.16*live}
      }
      // Its face goes to the way home before its body has come round.
      if(h===this.child&&this.homing>0)yaw=clamp(wrap(atan2(p.x+this.home.x*5-a.x,p.z+this.home.y*5-a.z)-h.actor.rotation.y-this.flight.ahead),-1.1,1.1)
      if(t>h.from&&t<h.until)bow+=dip*live
      const down=h.down*live
      h.bow=damp(h.bow,bow+(lowered-bow)*down,5,dt)
      h.yaw=damp(h.yaw,yaw*(1-down),3.2,dt)
      h.lean=damp(h.lean,.07*down+(h===this.elder?this.tilt:0),3,dt)
      if(h===this.child)this.being?.pose(dt,h.bow,h.yaw,this.flutter,this.flight,this.speaking&&live>0?1:0)
    }
  }
  /** Hoods near `point` drift a little nearer it (somebody has sat down at a table): `most` metres at the most, and
   * never nearer than `room`. */
  draw(point:T.Vector3,most=1.2,room=1.9){
    for(const h of this.hoods){
      const a=h.actor.position
      if(h.hears&&h!==this.child&&h!==this.elder&&!h.slot&&h.actor.visible&&hypot(a.x-point.x,a.z-point.z)<12)
        this.drifts.push({h,x:point.x,z:point.z,left:most,room})
    }
  }
  // While the night is young, two or three who stand near one another drift together, slowly, as if for company.
  private pair(){
    const free=this.hoods.filter(h=>h.hears&&h!==this.child&&h!==this.elder&&h!==this.chosen&&h.actor.visible&&h.actor.userData.home&&!h.actor.userData.walking)
    const taken=new Set<Hood>()
    for(const h of free.sort((a,b)=>a.key-b.key)){
      if(taken.has(h)||taken.size>=4)continue
      const a=h.actor.position,o=free.filter(o=>o!==h&&!taken.has(o)).map(o=>({o,d:hypot(o.actor.position.x-a.x,o.actor.position.z-a.z)}))
        .filter(({d})=>d>2.4&&d<7).sort((x,y)=>x.d-y.d)[0]?.o
      if(!o)continue
      taken.add(h);taken.add(o)
      const b=o.actor.position,x=(a.x+b.x)/2,z=(a.z+b.z)/2
      this.drifts.push({h,x,z,left:1.1,room:.9},{h:o,x,z,left:1.1,room:.9})
    }
  }
  // A few centimetres a second, round nothing: it stops at a wall, a step, or the visitor.
  private drift(d:{h:Hood,x:number,z:number,left:number,room:number},dt:number){
    const {h}=d,w=this.w!,{actor}=h,a=actor.position,gap=hypot(d.x-a.x,d.z-a.z)
    if(d.left<=0||gap<=d.room||h.slot)return
    const v=min(.07*dt,d.left,gap-d.room),x=a.x+(d.x-a.x)/gap*v,z=a.z+(d.z-a.z)/gap*v,y=w.floor(x,z)
    const home=actor.userData.home as number[]|undefined
    actor.userData.home=undefined
    // (Nor onto the gold: it is a body there, in the way of whoever follows it.)
    const gold=this.route?.(),onto=!!gold?.some(q=>hypot(q.x-x,q.z-z)<1.3&&hypot(q.x-x,q.z-z)<hypot(q.x-a.x,q.z-a.z))
    const stop=onto||abs(y-a.y)>.3||w.blocked(x,y+1.67,z)||hypot(x-this.at.x,z-this.at.z)<1.3
    actor.userData.home=home
    if(stop){d.left=0;return}
    h.stood??={at:a.clone(),yaw:actor.rotation.y,home}
    a.set(x,y,z);d.left-=v
    // It is a body where it now stands.
    if(home)actor.userData.home=[x,y,z,...home.slice(3)]
  }
  /** One step toward its place at the edge. Returns how the head is held. */
  private walk(h:Hood,dt:number,to=this.focus,room=1.5){
    const w=this.w!,{actor}=h,a=actor.position,slot=h.slot!,left=hypot(slot.x-a.x,slot.z-a.z)
    if(this.clock<h.wait)return h.rest
    const arrived=h.stall>2.5||left<.25
    let face=atan2(to.x-a.x,to.z-a.z)
    if(!arrived){
      const [tx,tz]=left<1.2?[slot.x,slot.z]:this.ground!.toward(h.road!,a.x,a.z),to=atan2(tx-a.x,tz-a.z)
      h.pace=damp(h.pace,min(h.top,.5+left*1.2),1.6,dt)
      h.stall+=dt
      for(const turn of [0,.5,-.5,1,-1,1.5,-1.5]){
        const x=a.x+sin(to+turn)*h.pace*dt,z=a.z+cos(to+turn)*h.pace*dt,y=w.floor(x,z)
        // Never through a wall, off a ledge, into the visitor or into one another: round them, or wait.
        if(abs(y-a.y)>.6||w.blocked(x,y+1.67,z)||hypot(x-this.at.x,z-this.at.z)<room)continue
        if(this.hoods.some(({slot,actor:{position:b}})=>slot&&b!==a&&hypot(b.x-x,b.z-z)<min(.9,hypot(b.x-a.x,b.z-a.z))))continue
        a.x=x;a.z=z;face=to+turn;h.stall=0
        break
      }
      a.y=damp(a.y,w.floor(a.x,a.z),10,dt)
    }
    actor.rotation.y+=wrap(face-actor.rotation.y)*(1-exp(-dt*(arrived?2.2:5)))
    return arrived?gazing:h.rest
  }
  /** The small one at the edge: it looks down with the rest, and turns round and up to the visitor to speak. */
  private beside(h:Hood,dt:number,p:T.Vector3,live:number){
    const a=h.actor.position,gap=hypot(p.x-a.x,p.z-a.z),says=this.speaking&&live>0
    const bow=this.edge(h,dt,says?p:this.focus)
    // Left standing there while the visitor goes off along the edge, it is a follower again.
    if(bow===gazing&&gap>7){h.slot=h.road=undefined;return h.rest}
    return says&&bow===gazing?this.up(p,a,gap):bow
  }
  /** Its way to its place at the edge: carried there, as everywhere, never through a wall, off a ledge or into the
   * visitor, and slowing all the way. Returns how the head is held. */
  private edge(h:Hood,dt:number,to:T.Vector3){
    const w=this.w!,a=h.actor.position,slot=h.slot!,left=hypot(slot.x-a.x,slot.z-a.z),waits=this.clock<h.wait
    const arrived=h.stall>2.5||left<.25,[tx,tz]=left<1.2?[slot.x,slot.z]:this.ground!.toward(h.road!,a.x,a.z)
    const ok=(x:number,z:number)=>{const y=w.floor(x,z);return abs(y-a.y)<=.6&&!w.blocked(x,y+1.67,z)&&hypot(x-this.at.x,z-this.at.z)>=.7}
    const moved=this.waft(tx-a.x,tz-a.z,arrived||waits?0:h.top,left,atan2(to.x-a.x,to.z-a.z),dt,ok)
    if(!arrived&&!waits)h.stall=moved>1e-4?0:h.stall+dt
    this.keep(dt)
    return waits?h.rest:arrived?gazing:h.rest
  }
  /** The small one is carried, never walked: toward (dx,dz) at up to `want` m/s, `left` metres short of where it would
   * stop, wherever `ok` lets it be, turning to `face` as it slows (glide.ts eases all of it). Returns how far it went. */
  private waft(dx:number,dz:number,want:number,left:number,face:number,dt:number,ok:(x:number,z:number)=>boolean,chase?:number,seen?:number){
    const g=this.flight,a=this.child!.actor.position,d=hypot(dx,dz),v=g.speed
    // Something in the way a little ahead: it slows before it, rather than stopping at it. (Looked for no further than
    // a short way on: going fast, a bend is not a wall.)
    const ahead=v>.3?min(.45,1.2/v):0,blocked=v>.3&&!ok(a.x+g.vx*ahead,a.z+g.vz*ahead)
    if(chase!==undefined)g.pursue(chase,seen)
    // (Only swinging wide of a way that is clear where it means to go: it slows for the bend, and does not stop for it.)
    const bend=blocked&&d>1e-4&&ok(a.x+dx/d*min(ahead,d),a.z+dz/d*min(ahead,d))?chase===undefined?1.1:2.2:.4
    let [sx,sz]=g.steer(dt,d>1e-4?dx/d:0,d>1e-4?dz/d:0,blocked?min(want,bend):want,left,face)
    let moved=0
    // (A long frame is not a long step: nothing it does is ever more than a short step at once.)
    const most=hypot(sx,sz);if(most>.28){sx*=.28/most;sz*=.28/most}
    // Somebody's robe has drifted onto it where it stood: for as long as it is inside one, robes do not hold it, or it
    // could never come out.
    const inside=(sx||sz)&&!ok(a.x,a.z)?this.hoods.filter(h=>h.actor.userData.home&&h!==this.child).map(h=>[h.actor,h.actor.userData.home] as const):[]
    for(const [b] of inside)b.userData.home=undefined
    // A long step is taken a quarter metre at a time, each tried: nothing is passed through for being gone past fast.
    const n=Math.ceil(hypot(sx,sz)/.25)||1,ux=sx/n,uz=sz/n
    for(let i=0;i<n&&(ux||uz);i++){
      if(ok(a.x+ux,a.z+uz)){a.x+=ux;a.z+=uz;moved+=hypot(ux,uz)}
      else if(ok(a.x+ux,a.z)){a.x+=ux;moved+=abs(ux);g.halt(false,true,dt);break}
      else if(ok(a.x,a.z+uz)){a.z+=uz;moved+=abs(uz);g.halt(true,false,dt);break}
      else{
        // Square against something (a robe, a pillar): it edges round it, half a step aside, rather than stopping dead.
        const l=min(.25,max(hypot(ux,uz)*.6,dt*.9)),head=atan2(ux,uz),turn=[.8,-.8,1.4,-1.4].find(t=>ok(a.x+sin(head+t)*l,a.z+cos(head+t)*l))
        if(turn!==undefined){a.x+=sin(head+turn)*l;a.z+=cos(head+turn)*l;moved+=l}
        else g.halt(true,true,dt)
        break
      }
    }
    for(const [b,home] of inside)b.userData.home=home
    this.step=g.speed
    return moved
  }
  // 1 while the small one is wholly out of the visitor's picture, 0 while any of it is in it.
  private unseen(a:T.Vector3){
    const c=this.e.camera
    return !this.child!.actor.visible||this.fills(c.position,c.getWorldDirection(this.gaze),a.x,a.y,a.z)===0?1:0
  }
  // How tall it stands. (Going along with somebody it hangs a little higher than it does at rest: glide.ts, `lift`.)
  private get stature(){return this.crown+(this.speed>.3?max(0,this.flight.lift-.1):0)}
  // How far off its floor it lifts itself to be whole in the picture of somebody looking level, or a little up, standing
  // at (x,z), whose floor is `y`: nobody comes through a door looking at the ground, and near enough to be heard its
  // hem would be under the foot of the frame. It has no feet; it floats a little higher. Below 0, how far it sinks toward
  // its floor to be whole in the picture of somebody looking down, whose frame ends lower than its hood.
  private tiptoe(p:T.Vector3,f:T.Vector3,x:number,z:number,y:number,up=this.rises,down=this.sinks){
    const n=hypot(f.x,f.z)
    if(n<.2)return 0
    const front=((x-p.x)*f.x+(z-p.z)*f.z)/n,tilt=atan2(f.y,n),half=Math.atan(.92*Math.tan(this.e.camera.fov*Math.PI/360))
    if(front<.8)return 0
    const lift=p.y-front*Math.tan(half-tilt)-y
    // (Down a flight or a slope from them, as high as the floor they stand on, or nearly: it does not go down out of sight.)
    if(lift>0)return front<1?0:min(lift,max(up,min(p.y-1.67-y,1.7)))
    // (A hand's breadth more than need be: it breathes, and near them its hood leans over the place it stands on.)
    return down?clamp(p.y+front*Math.tan(tilt+half)-(this.speed>.3?.08:.06)-y-this.stature,-down,0):0
  }
  // The height it would be at, seen as it means to be, at a place it is going to.
  private stance(p:T.Vector3,f:T.Vector3,{x,y:z}:T.Vector2){const y=this.w!.floor(x,z);return y+this.tiptoe(p,f,x,z,y)}
  // Whether it would still be whole in their picture at a place it is going to. (Looking where there is no floor to stand
  // on, no other would do better.)
  private suits(p:T.Vector3,f:T.Vector3,at:T.Vector2){
    if(this.seated)p=this.sitting(p,f=f.clone())
    return this.playing||this.fills(p,f,at.x,this.stance(p,f,at),at.y)>0||this.floorless(p,true,f)
  }
  // Where their eye will be once they have sat down; and `f`, the way they will be looking, made so.
  private sitting(p:T.Vector3,f:T.Vector3){
    const {eye,pitch}=this.seated!,n=hypot(f.x,f.z)||1,k=cos(pitch)/n
    f.set(f.x*k,sin(pitch),f.z*k)
    return new T.Vector3(p.x,this.w!.floor(p.x,p.z)+eye,p.z)
  }
  // A hand above whatever floor is under it, eased; come down from somewhere high, it sinks slowly.
  private keep(dt:number,fast=1){
    const a=this.child!.actor.position,f=this.w!.floor(a.x,a.z)
    // (Down a flight of stairs at a run it may be a step or two behind its floor: it keeps on stepping, it does not float.
    // Keeping up with somebody, it steps as quickly as they do, down the steepest flight: `fast`.)
    a.y=this.flight.rise(dt,a.y,f+this.toe,abs(a.y-f-this.toe)>1.2,fast)
  }
  /** Somewhere it may walk on to, a step from where it is: from its height, or from the floor under it (on stairs,
   * hurrying, it may be a step behind it). */
  private fits(x:number,z:number){
    const a=this.child!.actor.position,g=this.ground!,w=this.w!,f=w.floor(a.x,a.z)
    if(g.fits(x,z,a.y)||g.fits(x,z,f))return true
    // (Further than a step down or up a steep flight, every hand's breadth of the way there is a step: a ledge is not.)
    const d=hypot(x-a.x,z-a.z),n=Math.ceil(d/.15)
    if(n<2||d>1.5)return false
    let y=f
    for(let i=1;i<n;i++){const m=w.floor(a.x+(x-a.x)*i/n,a.z+(z-a.z)*i/n);if(abs(m-y)>=.5)return false;y=m}
    return g.fits(x,z,y)
  }
  // How it holds its head to look up at the visitor: plainly up, as a child looks up at somebody taller, and a little
  // more the nearer it is.
  private up(p:T.Vector3,a:T.Vector3,gap:number){return -clamp(.3+atan2(p.y-a.y-.95,gap)*1.1,.22,.62)}
  /** Up at an overlook it is beside the visitor, in the air if there is no floor there: a little to one side and
   * ahead, looking down with them, and up at them when it has something to say. And in a room whose own thing is to
   * rise, it goes up to a visitor who has, if it has something to say to them. Nothing is returned elsewhere. */
  private soar(h:Hood,dt:number,p:T.Vector3,live:number){
    const o=this.aloft,w=this.w!,a=h.actor.position,g=this.flight
    // It goes up as soon as they do: from the moment their feet leave the floor anywhere near the place, not once
    // they are up there.
    const off=p.y-1.67-w.floor(p.x,p.z)>.5||this.e.flight.active
    const near=!!o&&live>0&&!w.rides.active&&(hypot(p.x-o.x,p.z-o.z)<7&&p.y>o.y-4.5||off&&hypot(p.x-o.x,p.z-o.z)<18)
    // (Kept up there until it is said, or they have come down again.)
    const alt=p.y-1.67-w.floor(p.x,p.z)
    if(!near&&risen.has(w.id)&&live>0&&!w.rides.active&&(this.due==='recall'||this.due==='line'||this.high&&this.speaking)&&alt>(this.high?.8:1.4))return this.hang(dt,p)
    if(!near){
      if(!this.high)return
      // Come away again: it sinks back to the floor under it, slowly, and follows from there.
      this.toe=0
      // (To somewhere it can stand, the nearest there is, and through nothing on the way down.)
      if(a.y-w.floor(a.x,a.z)>.45){
        if(this.clock-this.perchWhen>.4){this.perchWhen=this.clock;this.landing(a,p)}
        const q=this.perch,dx=q.x-a.x,dz=q.z-a.z,left=hypot(dx,dz),open=(x:number,z:number)=>!w.blocked(x,a.y+.3,z,true)&&!w.blocked(x,a.y+1,z,true),inside=!open(a.x,a.z)
        this.waft(dx,dz,left>.15?hurry:0,left,atan2(p.x-a.x,p.z-a.z),dt,(x,z)=>inside||open(x,z),0)
        // (Not down onto a place it cannot stand, while there is a better one near.)
        if(left<.5||a.y-w.floor(a.x,a.z)>1.6)this.keep(dt);else this.flight.rise(dt,a.y,a.y,true)
        return .14
      }
      this.high=false;this.crumbs.length=0;this.spot=undefined
      return
    }
    this.high=true
    const yaw=this.e.yaw,fx=-sin(yaw),fz=-cos(yaw),y=p.y-1.67
    // Its place up there, beside them on whichever side is open; chosen again only when they move.
    if(hypot(p.x-this.perchedAt.x,p.z-this.perchedAt.y)>1.2||abs(y-this.perch.y)>.8&&this.perch.y<y){
      this.perchedAt.set(p.x,p.z)
      const spots=[[1.15,.45],[-1.15,.45],[1.3,-.3],[-1.3,-.3],[.9,1.1],[-.9,1.1]].map(([side,fore])=>[p.x+fx*fore-fz*side,p.z+fz*fore+fx*side])
      const [x,z]=spots.find(([x,z])=>!w.blocked(x,y+.3,z,true)&&!w.blocked(x,y+1,z,true))??spots[0]
      this.perch.set(x,max(y,w.floor(x,z)),z)
    }
    // While they are still rising, it rises beside them, at their own height, not to where they will stop.
    if(this.perch.y>y+.3)this.perch.y=max(y,w.floor(this.perch.x,this.perch.z))
    const q=this.perch,dx=q.x-a.x,dz=q.z-a.z,dy=q.y-a.y,left=hypot(dx,dz)
    const face=this.speaking?atan2(p.x-a.x,p.z-a.z):atan2(fx,fz),unseen=this.unseen(a)
    // Up first, then across: it rises beside whatever it is beside rather than through it. Never put there: carried,
    // faster while it is out of their picture.
    this.waft(dx,dz,flee*(1-clamp((dy-.4)/2.5,0,1)),left+max(0,dy),face,dt,()=>true,unseen)
    a.y=g.rise(dt,a.y,q.y,true,unseen?2.5:1)
    return this.speaking?this.up(p,a,hypot(p.x-a.x,p.z-a.z)):gazing
  }
  // Where to come down to (into `perch`): the nearest place to it that can be stood at and walked to, clear of them.
  private landing(a:T.Vector3,p:T.Vector3){
    const g=this.ground!,w=this.w!,q=this.perch,c=g.cell,n=Math.ceil(5/c)
    let best=Infinity
    q.set(a.x,0,a.z)
    for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
      const [x,z]=g.at(g.index(a.x+i*c,a.z+j*c)),d=hypot(x-a.x,z-a.z)
      if(d>=best||hypot(x-p.x,z-p.z)<1||g.reach(x,z)===Infinity||!g.fits(x,z,w.floor(x,z)))continue
      best=d;q.set(x,0,z)
    }
  }
  // Up in the air in front of a visitor who has risen, whole in their picture, a little below their eyes.
  private hang(dt:number,p:T.Vector3){
    const w=this.w!,a=this.child!.actor.position,g=this.flight,c=this.e.camera,q=this.perch,open=(x:number,y:number,z:number)=>!w.blocked(x,y+.3,z,true)&&!w.blocked(x,y+1,z,true)
    const f=c.getWorldDirection(this.gaze),n=hypot(f.x,f.z)
    // Its place is chosen again when they have moved, or it would not be seen there any more for half a second.
    this.adrift=this.high&&(this.fills(c.position,f,q.x,q.y,q.z)<=0||this.apart(p,q.x,q.y,q.z)>target||!this.sight(p,q.x,q.y+1,q.z)||hypot(q.x-a.x,q.z-a.z)<.5&&abs(q.y-a.y)<.3&&!this.speakable())?this.adrift+dt:0
    if((!this.high||hypot(p.x-this.perchedAt.x,p.z-this.perchedAt.y)>1.2||abs(p.y-this.perchEye)>.8||this.adrift>.5)&&(!this.high||this.clock-this.perchWhen>.3)){
      this.perchWhen=this.clock
      const yaw=this.e.yaw,fx=n>.2?f.x/n:-sin(yaw),fz=n>.2?f.z/n:-cos(yaw),side=fx*(a.z-p.z)-fz*(a.x-p.x)>0?1:-1
      // (How far under their eyes its hem is best, the way they are looking; then what else will do.)
      const level=Math.atan(.75*Math.tan(c.fov*Math.PI/360))+atan2(-f.y,max(n,.01))
      let found=false
      look:for(const far of airs)for(const under of [clamp(far*Math.tan(min(level,1.35)),.3,3.1),...unders])for(const aside of asides)for(const turn of [side,-side]){
        const x=p.x+fx*far-fz*aside*turn,z=p.z+fz*far+fx*aside*turn,y=max(p.y-under,w.floor(x,z))
        if(this.fills(c.position,f,x,y,z)<=0||this.apart(p,x,y,z)>target||!open(x,y,z)||!this.sight(p,x,y+1,z))continue
        if(![.35,.7].every(u=>!w.blocked(p.x+(x-p.x)*u,p.y+(y+.6-p.y)*u,p.z+(z-p.z)*u,true)))continue
        q.set(x,y,z);found=true
        break look
      }
      // (Looking where there is no such place: it stays near them, for when they look up or down again.)
      if(!found&&!this.high)q.set(a.x,max(p.y-unders[0],w.floor(a.x,a.z)),a.z)
      else if(!found)q.y=max(p.y-unders[0],w.floor(q.x,q.z))
      if(found){this.perchedAt.set(p.x,p.z);this.perchEye=p.y}
      this.adrift=0
    }
    this.high=true;this.toe=this.crumbs.length=0;this.spot=undefined;this.doing='air'
    const dx=q.x-a.x,dz=q.z-a.z,dy=q.y-a.y,left=hypot(dx,dz),unseen=this.unseen(a)
    // Up and across at once, through nothing solid (and out of anything it finds itself in); round the visitor, past
    // the side its place is on, where it would come up through them.
    const inside=!open(a.x,a.y,a.z),level=a.y>p.y-3.4
    let tx=dx,tz=dz
    const u=left>.3?clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(left*left),0,1):0
    if(level&&u>0&&u<1&&hypot(a.x+dx*u-p.x,a.z+dz*u-p.z)<1.1){
      const k=(q.x-p.x)*dz-(q.z-p.z)*dx>0?1:-1
      tx=p.x+dz/left*k*1.4-a.x;tz=p.z-dx/left*k*1.4-a.z
    }
    const moved=this.waft(tx,tz,left>.1?flee:0,left+max(0,dy)*.5,atan2(p.x-a.x,p.z-a.z),dt,(x,z)=>(inside||open(x,a.y,z))&&w.floor(x,z)<a.y+.03&&(!level||hypot(x-p.x,z-p.z)>.7||hypot(x-p.x,z-p.z)>hypot(a.x-p.x,a.z-p.z)),unseen)
    // (Shut out of it at that height: a little higher, over whatever it is.)
    this.stuck=left>.5&&dy<.6&&moved<dt*.15?this.stuck+dt:max(0,this.stuck-dt)
    a.y=max(g.rise(dt,a.y,q.y+(this.stuck>.8?1.2:0),true,2.5),w.floor(a.x,a.z)-.03)
    return this.up(p,a,hypot(p.x-a.x,p.z-a.z))
  }
  // The visitor is looking so far up that no floor is in their picture as near as it would stand: within 9.5 m, or with
  // something to say, near enough to say it. (Then they see it to the waist there, and all of it as soon as they look.)
  private floorless(p:T.Vector3,close:boolean,f=this.e.camera.getWorldDirection(this.gaze)){
    const c=this.e.camera,n=hypot(f.x,f.z),toes=this.vain>vainly?stretch:this.rises
    if(n<.2)return true
    const y=this.w!.floor(p.x,p.z)
    // (Straight ahead of them as far off as it would ever stand to speak, and lifted as far as it goes.)
    const far=this.greets?meets:target-.1
    if(close)return f.y>0&&this.project(p,f,p.x+f.x/n*far,y+toes,p.z+f.z/n*far,this.hem).y<=hemMeet
    const low=Math.atan(.88*Math.tan(c.fov*Math.PI/360))+atan2(-f.y,n)
    return low<=.06||max(.6,p.y-y)/Math.tan(low)+.25>=9.5
  }
  /** A place in the visitor's sight for the small one: ahead of them and to one side, on their own floor, with
   * nothing between. It is short, and at their feet it is a hood at the foot of the frame: so it stands off along
   * their sightline, far enough that its hem is in the picture (and clear of the words, which lie low, when it has
   * something to say), and under a lowered gaze not so near that its hood leaves by the top. `only`: nowhere but a
   * place to teach from with nobody in the way of it. */
  private ahead(p:T.Vector3,a:T.Vector3,close:boolean,strict=false,only=false):T.Vector2|null{
    const w=this.w!,ground=this.ground!,c=this.e.camera,f=c.getWorldDirection(this.gaze)
    const own=p
    if(this.seated)p=this.sitting(p,f)
    const n=hypot(f.x,f.z)
    this.bearing.copy(f);this.chose=this.clock
    // Looking straight up or down, there is no floor in the picture to stand on.
    if(n<.2)return null
    const fx=f.x/n,fz=f.z/n,y=w.floor(p.x,p.z),side=this.flip||(fx*(a.z-p.z)-fz*(a.x-p.x)>0?1:-1)
    this.flip=0
    const half=Math.tan(c.fov*Math.PI/360),eye=max(.6,p.y-y),tilt=atan2(-f.y,n)
    // Somebody looking right up at the room has no floor in their picture for it to stand on at all: it stands where
    // they will find it whole when they look down again. And under a lowered gaze, not so near that its hood leaves by
    // the top.
    const above=this.floorless(p,close,f)
    let seen=close||!above
    const down=seen?tilt:0,high=down-Math.atan(.84*half),most=min(9.5,high>.03?(eye-this.crown)/Math.tan(high):99)
    // Beside the words on a wide picture; inside the frame on a narrow one.
    const lean=min(close?.36:.48,(close?.5:.62)*c.aspect*half)
    // Somewhere it can stand, seen from where they stand, with nothing round a corner or behind a pillar between.
    const greets=this.greets,most3=greets?meets:close?this.teach?this.teach-there:target:Infinity
    // (Nothing has done for a while, or they look at the ground: it would go to more trouble to be seen.)
    const vain=close&&this.vain>vainly,up=vain?stretch:toes
    let bend=0,easy=true
    const can=(x:number,z:number,sill:boolean)=>{
      const floor=w.floor(x,z),lift=close?this.tiptoe(p,f,x,z,floor,up,bend):0
      // (With something to say, near enough to say it from, up and down as well: from their feet to where it will be.)
      if(close&&this.apart(own,x,floor+lift,z)>most3)return false
      // Its own floor may be a step or a flight below theirs, if they can see it whole on it.
      if(abs(floor-y)>2.5||!(sill?ground.passes(x,z,floor,undefined,.9)&&abs(floor-y)<.5:ground.fits(x,z,floor))||ground.reach(x,z)===Infinity||!this.outside(x,z))return false
      if(seen&&this.fills(p,f,x,floor+lift,z)<=0)return false
      // (Near, a hand is a good part of the picture: it comes to rest a little past where it meant to, and is whole there too.)
      if(seen&&close&&easy&&hypot(x-p.x,z-p.z)<2.8){
        const k=(z-p.z)*fx-(x-p.x)*fz>0?.2:-.2,nx=x-fx*.2-fz*k,nz=z-fz*.2+fx*k
        if(this.fills(p,f,nx,floor+this.tiptoe(p,f,nx,nz,floor,up,max(bend,yields)),nz)<=0)return false
      }
      return [.3,.55,.8].every(u=>{const qx=p.x+(x-p.x)*u,qz=p.z+(z-p.z)*u,f=w.floor(qx,qz);return ground.fits(qx,qz,f)||sill&&ground.passes(qx,qz,f)})
    }
    const hidden=(x:number,z:number,before=false)=>this.hoods.some(({actor:b})=>b!==this.child?.actor&&b.visible&&this.hides(p,x,z,b,before))
    // Let alone lately: until a while has passed, or they have moved on or looked round.
    this.barred=this.barred.filter(b=>this.clock-b.at<barFor&&hypot(p.x-b.px,p.z-b.pz)<barGone&&fx*b.fx+fz*b.fz>barTurn)
    const barred=(x:number,z:number)=>this.barred.some(b=>hypot(b.x-x,b.z-z)<barRoom)
    // At the keys of the organ, beside them, where it is seen to the breast: on its own side first.
    if(this.playing){
      let best=Infinity,bx=0,bz=0
      for(let i=-29;i<=29;i++)for(let j=-29;j<=29;j++){
        const ox=i*.08,oz=j*.08,d=hypot(ox,oz),on=ox*fx+oz*fz,out=oz*fx-ox*fz
        if(d<1||d>2.35||on<d*.6)continue
        const x=p.x+ox,z=p.z+oz,off=abs(d-1.7)+abs(abs(out)/d-.52)+(out*side>0?0:.15)
        if(off>=best||barred(x,z)||this.peep(p,f,x,y,z)<0)continue
        const floor=w.floor(x,z)
        if(abs(floor-y)<.2&&ground.fits(x,z,floor)&&ground.reach(x,z)<Infinity&&this.outside(x,z)){best=off;bx=x;bz=z}
      }
      if(best<Infinity)return new T.Vector2(bx,bz)
    }
    // As far off as it says things from (`talk`), whatever that leaves of its hem in the picture: so that, with nothing
    // to say yet, it is already where it will be when it has. To one side first, then nearer their own line; a little
    // nearer or further only where nothing in that band will do (and, with nothing to say, further still).
    // Where yes and no are learnt (`strict`), 3.0 to 3.8 m, with nobody within 0.8 m of the line between, nor anybody
    // walking who will be in the next few seconds; then less clear; then as anywhere.
    // Last of all, somebody stood a few steps short of an arch, looking at it, with nowhere else in their picture: it
    // stands in front of the arch, on the room's side of its threshold, never in its mouth.
    // With something to say, and nowhere at all in that band (a colonnade, a narrow stair): nearer, and as far to the
    // side as their picture goes.
    // To teach from: where nobody will come by for ten seconds; once that has been looked for a while, where nobody is
    // now; further off when it has been waited for long enough. (`until`: the seconds looked ahead.)
    const off=this.teach>teachFar[1]?[teachAt,teachFar]:[teachAt],clears=(until:number)=>off.map(band=>[band,clearance,until] as const)
    const teaches=[...clears(10),...(this.teach&&this.clock-this.lessonAt>gaps?clears(0):[])]
    // (The first meeting has its own distance; where they look at the ground and cannot see it there, nearer.)
    // Under a look at the ground its hood leaves by the top anywhere in that band: then nearer still (`talkNear`), and
    // where even that will not do, sunk toward its floor (`stoop`), nearest first.
    const bands:(readonly [band:readonly number[],room:number,until:number])[]=greets?[[[3.3,3.1,3.2,2.95],0,0],...(vain?[[talkNear,clearance,8],[talkNear,0,0]] as const:[])]:
      only?teaches:strict?[...teaches,[teachAt,.6,10],[talk,0,0],[talkWide,0,0],[talkNear,0,0]]:
      close?[[talk,0,0],[talkWide,0,0],[talkNear,0,0]]:[[talk,0,0],[talkWide,0,0],[[5,5.6,6.2],0,0]]
    const sides=strict||greets?[1,.5,.25,.08,0]:close?[1,.5,.08,0,1.5,2]:[1,.5,.08],middle=[0,.08,.25,.5,1]
    this.makeshift=false
    // (With something to say, somewhere it is seen whole if there is one, however they look; and only then the other.)
    const low=close&&!above&&!only&&tilt>.15&&(!greets||vain)?this.seated||this.e.flight.seat>.3?sat:stoop:0
    // (Near, somewhere with room to come to rest first; and where the picture is too narrow for that, wherever it fits.)
    for(const [depth,room2] of [[0,1],...(low?[[low,1]]:[]),...(close&&!above?[[0,0]]:[]),...(low?[[low,0]]:[])])for(const whole of close&&above?[true,false]:[seen])for(const sill of only?[false]:[false,true])for(const alone of only?[true]:[true,false])for(const [band,room,until] of depth?[[[...talkNear,1.05,3,3.45],0,0] as const]:bands)for(const hem of close?[hemRule,hemMeet]:[hemRule])for(const part of room2?sides:middle)for(const d of band)for(const turn of [side,-side]){
      this.hemLow=hem;seen=whole;bend=depth;easy=room2>0
      const l=lean*part,far=d/hypot(1,l),off=far*l*turn,x=p.x+fx*far-fz*off,z=p.z+fz*far+fx*off
      // (`most` is only a quick guess at how far off its hood is still in the picture: with something to say, `can` knows.)
      if(!close&&far>most||barred(x,z)||!can(x,z,sill)||alone&&(strict?!this.open(p,x,z,.45,0):hidden(x,z))||alone&&room&&!this.open(p,x,z,room,until))continue
      // (Never, to say something, where somebody will be stood right in front of it.)
      if(!alone&&close&&hidden(x,z,true))continue
      this.makeshift=this.teach>0&&!(alone&&room>=clearance)
      if(close){this.hemLow=hemMeet;this.rises=up;this.sinks=max(depth,yields)}
      return new T.Vector2(x,z)
    }
    if(close)this.hemLow=hemMeet
    // Everywhere there is has been let alone: the first of those may do again.
    if(!only&&this.barred.length){this.barred.shift();this.retry=min(this.retry,this.clock+.15)}
    return null
  }
  // The hood the small one looks round at: the one who would turn, if it stands near; or whoever is nearest.
  private nearby(a:T.Vector3){
    const one=this.options.turns?this.chosen?.actor.position:undefined
    if(one&&one.distanceTo(a)<16)return one
    let best:T.Vector3|undefined,far=22
    for(const {actor:{position:b,visible},hears} of this.hoods){
      const d=hypot(b.x-a.x,b.z-a.z)
      if(hears&&visible&&b!==a&&d>1&&d<far){far=d;best=b}
    }
    return best
  }
  // Somebody stands on the line from the visitor to a place, or on the place itself.
  // `before`: only if they are nearer than it, and near enough the line to cover it.
  private hides(p:T.Vector3,x:number,z:number,{position:b,scale}:T.Group,before=false){
    const lx=x-p.x,lz=z-p.z,u=clamp(((b.x-p.x)*lx+(b.z-p.z)*lz)/(lx*lx+lz*lz),0,1)
    return u>.12&&(!before||u<.92)&&hypot(p.x+lx*u-b.x,p.z+lz*u-b.z)<(before?.25:.45)+.4*scale.x
  }
  /** The small one keeps a few steps behind while the visitor walks. When they stop it comes round to where they
   * are looking, as a child does, and looks up at them; it comes nearer the middle when it has something to say. */
  private follow(h:Hood,dt:number,p:T.Vector3,live:number){
    const w=this.w!,ground=this.ground!,{actor}=h,a=actor.position,{crumbs,way}=this
    const dx=p.x-a.x,dz=p.z-a.z,gap=hypot(dx,dz)||1,moving=live>0&&this.speed>.3
    // Round the visitor, never through them. (Past their elbow in a narrow walk, as a child slips by.)
    // (Come through an arch and stopped in the mouth of it, because they did: it may go on out of there.)
    const mouth=!this.fits(a.x,a.z)&&!ground.passes(a.x,a.z,a.y,undefined,.9)?-.2:.9
    const clear=(x:number,z:number)=>(this.fits(x,z)||ground.passes(x,z,a.y,undefined,mouth))&&hypot(x-p.x,z-p.z)>.6
    this.stood=this.speed>.3?0:this.stood+dt
    // A better place to wait than where it was found (aside): it drifts over to it, unless the visitor is coming on.
    if(this.berth){
      const bx=this.berth.x-a.x,bz=this.berth.y-a.z,bl=hypot(bx,bz)
      if(bl<.15||moving&&gap<6||!this.first||live<=0)this.berth=undefined
      else{
        this.waft(bx,bz,calm,bl,atan2(dx,dz),dt,clear);crumbs.length=0
        this.keep(dt)
        this.doing='berth'
        return this.step>.35?.14:this.up(p,a,gap)
      }
    }
    // The first meeting: it waits at its own place, turned to whoever has come in, until it has spoken; unless they go
    // off from the door, or come right up to it.
    if(this.waits){
      const [sx,,sz]=w.start
      // (Or the visitor, stood still, a step further back than the first line carries: it comes to them, `ahead`.)
      if(live<=0||this.met&&!this.speaking||hypot(p.x-sx,p.z-sz)>2.5||gap<1.3||!this.met&&gap>nigh-.04&&this.stood>1||this.unseenAt>vainly){this.vain=this.unseenAt>vainly?vainly+.01:0;this.waits=undefined;this.unseenAt=0}
      else{
        // (Or a step in, looking at it, and it is not whole in their picture from there: it comes to where it is. Looking
        // about them as they come in, they are given longer.)
        this.unseenAt=this.due!==''&&this.stood>.3&&!this.speakable(this.met?reach:nigh)?this.unseenAt+dt*(this.glimpsed||this.fixed>.6?1:.33):0
        this.waft(0,0,0,0,atan2(dx,dz),dt,clear);crumbs.length=0
        this.keep(dt)
        this.doing='meet'
        return this.step>.35?.14:this.up(p,a,gap)
      }
    }
    const grief=this.grieve(dt,p,live,clear)
    if(grief!==undefined)return grief
    const says=(this.speaking||this.coax||!!this.seated)&&this.speed<=.3,wants=live>0&&!this.shut&&w.altitude<.3&&!w.rides.active&&(says||this.stood>1.5)
    const told=says||this.leads,strict=w.id===route[7],teach=this.teach
    this.hemLow=told||this.greets||this.speaking||this.due!==''?hemMeet:hemRule
    const look=this.e.camera.getWorldDirection(this.gaze),fy=w.floor(a.x,a.z)
    if(!says&&!told&&!this.speaking){this.rises=toes;this.sinks=yields}
    this.toe=damp(this.toe,this.playing?max(0,this.peep(p,look,a.x,fy,a.z)):(says||moving&&!this.lets&&(told||this.speaking||this.due!==''))&&gap<5?this.tiptoe(p,look,a.x,a.z,fy):0,moving?5:2.2,dt)
    this.vain=told&&live>0&&this.stood>0&&!this.speakable(this.greets?nigh:reach)?this.vain+dt:0
    // At the organ's keys it is seen to the breast, and that will do there; and once it says its line it stays.
    const beheld=this.beheld,seen=this.faced||beheld
    this.atKeys=this.speaking&&(this.atKeys||this.breasted)&&beheld
    if(!teach||this.due==='')this.lessonAt=this.clock
    // One range to speak from, asked of where it is itself: what the stage will say anything from (`speakable`). In the
    // Processional Way, where yes and no are learnt, with nobody near the line between.
    const lesson=teach>0&&this.due!=='',most=this.greets?nigh:lesson&&!this.makeshift?teach:reach,far3=this.apart(p,a.x,a.y,a.z),
      // (Somebody will walk by there before long, but nobody is near it now: that is time enough to ask.)
      now=lesson&&this.clock-this.lessonAt>gaps&&gap>2.6&&seen&&far3<=teach-.05&&this.clear(p,a),heard=far3<=most-.05&&(now||!strict||this.open(p,a.x,a.z))
    if(now&&this.spot&&this.makeshift){this.spot=null;this.makeshift=false;this.chose=this.clock}
    if(this.clock<this.holding&&live>0&&seen&&far3<=reach&&!moving){
      this.waft(0,0,0,0,atan2(dx,dz),dt,clear,this.step>.8?0:undefined);crumbs.length=0
      if(!this.spot)this.spot=null
      this.anchor.set(p.x,p.z);this.asked=true
      this.keep(dt)
      this.doing='held'
      return this.up(p,a,gap)
    }
    if(this.between&&!this.lets&&live>0&&(this.due!==''||this.speaking)){
      const stand=this.guard(dt,p,a,look,clear)
      if(stand!==undefined)return stand
    }
    if(this.coming){
      // Let go of while it was still on its way out of the arch: it comes the rest of the way into the room.
      const g=this.coming,nx=sin(g.yaw),nz=cos(g.yaw),into=(a.x-g.x)*nx+(a.z-g.z)*nz,x=g.x+nx*1.5-a.x,z=g.z+nz*1.5-a.z
      if(into>.9||into<-3.2)this.coming=undefined
      else{
        this.waft(x,z,2.2,9,atan2(dx,dz),dt,(x,z)=>abs((x-g.x)*nz-(z-g.z)*nx)<g.width*.5-.2)
        if(into<.05)a.y=g.y;else this.keep(dt,1.7)
        crumbs.length=0;this.spot=undefined;this.doing='post'
        return this.up(p,a,gap)
      }
    }
    // (Once it is there it is held there for the whole of it: only somebody actually come between moves it.)
    const kept=far3<=most&&(teach?this.clear(p,a,this.speaking&&this.due!=='ask'?clearance*.6:clearance):!strict||this.open(p,a.x,a.z,clearance*.6,0))
    // With something to say it is not left out of the picture: if the visitor has looked elsewhere since its place
    // was chosen, another is; and if it was staying where it was and has stopped being seen there (somebody came
    // between), another is.
    const strayed=says&&this.clock-this.chose>.6&&(!this.seated&&this.e.camera.getWorldDirection(this.gaze).dot(this.bearing)<.975||this.spot===null)&&!seen
    // (Nor is a place gone on to that it would no longer be seen from: they have sat down since, or looked at the ground.)
    // A place is kept for as long as the visitor stays where they were. It is looked for again when there is
    // something to say and the visitor has turned from it, or it stands where it cannot be heard.
    if(!wants||hypot(p.x-this.anchor.x,p.z-this.anchor.y)>1.6||says&&!this.asked&&!seen||strayed||told&&this.spot===null&&!kept&&this.clock-this.chose>.6||
      told&&this.spot&&this.clock-this.chose>.6&&(this.apart(p,this.spot.x,this.stance(p,look,this.spot),this.spot.y)>most-.05||!this.suits(p,look,this.spot)))this.spot=undefined
    this.asked=says
    if(wants&&this.spot===undefined&&this.clock>=this.retry){
      this.anchor.set(p.x,p.z)
      // Where it is will do, if it is whole in their picture: unless it has something to say and is not where that can
      // be said from.
      const stays=seen&&(!told||heard)
      // (The way they were looking is kept all the same: turned from where it stands, it comes round.)
      if(stays){this.e.camera.getWorldDirection(this.bearing);this.chose=this.clock;this.makeshift=false}
      const to=stays?null:this.ahead(p,a,told,strict)
      // Nowhere for it this moment: looked for again in a breath, not left for good.
      if(!stays&&!to)this.retry=max(this.retry,this.clock+(this.barred.length?.15:.6))
      this.spot=to??(stays?null:undefined)
      this.fresh()
    }
    // Teaching from a place not clear of everybody: a clear one is looked for now and then, and gone to once there is.
    if(wants&&this.spot&&this.makeshift&&teach&&this.clock-this.sought>1.2){
      this.sought=this.clock
      const to=this.ahead(p,a,true,true,true)
      if(to){this.spot=to;this.fresh()}else this.makeshift=true
    }
    const spot=wants?this.spot:undefined
    if(spot){
      let sx=spot.x-a.x,sz=spot.y-a.z
      const left=hypot(sx,sz)
      // (Come to it, it lets itself come to rest there, a hand past it or not, and does not hunt about for it. What
      // counts then is where it is.)
      // (Near them a hand past it can be out of the picture: there it comes back.)
      const tight=told&&hypot(spot.x-p.x,spot.y-p.z)<2.4
      if(left<(told?there:.15)||left<(tight?.13:.35)&&left>this.closest+.02&&!this.rounded)this.landed=true
      else if(left>(tight?.19:.5))this.landed=false
      // (Near them and already seen from where it is, that will do: it does not go in and out of the picture finding the spot.)
      if(tight&&left<.35&&this.step<.4&&this.speakable(most,lesson&&!this.makeshift?clearance:0)){spot.set(a.x,a.z);this.landed=true}
      const going=!this.landed
      // (With the visitor on the way there, round them: past their elbow, on the side it is on, first.)
      const u=left>.3?clamp((dx*sx+dz*sz)/(left*left),0,1):0
      if(u>0&&u<1&&hypot(a.x+sx*u-p.x,a.z+sz*u-p.z)<1){
        const k=sx*dz-sz*dx>0?-1:1,ox=-sz/left*k,oz=sx/left*k
        if(clear(p.x+ox*1.1,p.z+oz*1.1)){sx=p.x+ox*1.1-a.x;sz=p.z+oz*1.1-a.z}
      }
      // (Held up on the way: round, by the way the room's plan knows, down a ledge if that is the way.)
      const round2=going?this.detour(a,spot,clear,(x,z)=>hypot(x-p.x,z-p.z)>.6):undefined,from=this.soon.copy(a)
      if(round2){sx=round2[0];sz=round2[1]}
      // (Braking for the place itself, so that it comes to rest on it rather than past it and back.)
      // (Coming round from behind them to say something, it does not dawdle where they cannot see it.)
      const brisk=told&&going&&left>1.2&&this.unseen(a)>0
      const moved=this.waft(sx,sz,going?brisk?4.6:3.4:0,max(.1,left-this.step*.6),atan2(dx,dz),dt,round2?.[2]??clear,brisk?1:undefined)
      this.held(from,a,sx,sz,going&&left>.3,dt,!!round2&&straight(a,spot.x,spot.y,clear))
      // It is let go of, and another looked for in a breath, on the visitor's other side first (`reject`), when: it is
      // shut out of it (or edging along something at a crawl);
      let lost=false
      if(going&&moved<dt*.15)lost=(this.stuck+=dt)>(round2?3:1.2)
      else if(moved>1e-4)this.stuck=0
      // it has kept moving for two and a half seconds and come no nearer, by the way it is going, or been a long time
      // about it;
      const rest=round2&&this.road?ground.walk(this.road,a.x,a.z):left
      if(!!round2!==this.rounded){this.rounded=!!round2;this.closest=Infinity}
      if(rest<this.closest-min(.3,this.closest*.4)||this.closest===Infinity){this.closest=rest;this.gained=this.clock}
      else if(going&&this.clock-this.gained>2.5)lost=true
      if(going&&this.clock-this.chose>10)lost=true
      // or it stands there, with something to say, and has not been seen from there, or near enough, for a second and
      // a half. (Longer while they look where there is no floor to stand on: it is there when they look down again.)
      if(told&&!going&&!(this.speakable(most,lesson&&!this.makeshift?clearance:0)||beheld))lost=(this.unseenAt+=dt*(this.floorless(p,true)?.3:1))>1.5||lost
      else this.unseenAt=0
      if(lost)this.reject(p,spot)
      crumbs.length=0
      this.keep(dt)
      this.doing='spot'
      return this.step>.35?.14:this.up(p,a,gap)
    }
    const fore=(a.x-p.x)*way.x+(a.z-p.z)*way.y,unseen=this.unseen(a)
    // With something to say to somebody on the move, and before them already: it goes on before them, a few steps on, as
    // fast as they walk and turned to them, for as long as they walk and it has something to say or an answer to wait for.
    if(moving&&fore>.5&&(this.leads||this.due!==''||this.speaking)&&this.escort(dt,p,a,fore,unseen,clear)){
      this.keep(dt,1.7)
      this.doing='leads'
      return this.up(p,a,gap)
    }
    // Its words are up and it is in their picture, near enough to be heard: it has stopped, and turned to them, until
    // they are past it. (Further off than that it does not stand and wait: it comes round, nearer.)
    if(this.speaking&&live>0&&fore>.5&&(this.framed||this.breasted)&&kept){
      this.waft(0,0,0,0,atan2(dx,dz),dt,clear);crumbs.length=0
      this.keep(dt)
      this.doing='held'
      return this.up(p,a,gap)
    }
    // Something to say to somebody walking on, with it behind them or beside them: it comes round, past their shoulder
    // on the side it is on and well clear of their way, and on until it is a few steps in front of them, off the
    // gold, turned to them. (Then, where it goes before them, it goes before them along the gold, above.)
    // It walks where the visitor walked, so it never tries a wall the visitor went round.
    // (Kept where they have just gone a ledge up or down: that is where it goes up or down after them.)
    if(gap<2.1&&abs(p.y-1.67-a.y)<.45)crumbs.length=0
    else this.record(p)
    const round=(this.due!==''||this.speaking)&&moving&&!this.lets&&!this.shut&&gap<16&&w.altitude<.3&&!w.rides.active&&(!this.coax||this.due!=='')
    const roundOk=(x:number,z:number)=>(this.fits(x,z)||ground.passes(x,z,a.y))&&hypot(x-p.x,z-p.z)>.6
    // (A long way behind, it catches up along their way first: round the shoulder is from a step or two back.)
    if(round&&(fore>-2.6||gap<3)&&this.stuck<.4){
      const rx=-way.y,rz=way.x
      if(!this.rounding)this.rounding=(a.x-p.x)*rx+(a.z-p.z)*rz>0?1:-1
      const gold=this.route?.(),off=(x:number,z:number)=>gold?.reduce((m,q)=>min(m,hypot(q.x-x,q.z-z)),Infinity)??Infinity
      // Past the shoulder first, a little more than an arm's length out; then a few steps on, in front, off the gold.
      // Its own side first; then nearer their line, where the way is narrow (tables, a balustrade); then the other side.
      const at=(on:number,out:number,k:number)=>[p.x+way.x*on+rx*out*k,p.z+way.y*on+rz*out*k] as const
      const open=(x:number,z:number)=>[.25,.5,.75,1].every(u=>roundOk(a.x+(x-a.x)*u,a.z+(z-a.z)*u))
      const tries=fore<1?shoulder:before
      let tx=NaN,tz=NaN
      pick:for(const k of [this.rounding,-this.rounding])for(const gilt of fore>=1?[true,false]:[false])for(const [on,out] of tries){
        const [x,z]=at(on,out,k)
        if(gilt&&off(x,z)<.8||!open(x,z))continue
        tx=x;tz=z;this.rounding=k
        break pick
      }
      // (Only where the way round is open: otherwise it comes on along the visitor's own way, below, until it is.)
      if(!Number.isNaN(tx)){
        const d=hypot(tx-a.x,tz-a.z)
        // (The place goes on ahead as fast as they walk: it does not brake for it.)
        const moved=this.waft(tx-a.x,tz-a.z,this.speed+max(1.3*d,past),d+this.speed*4,fore>2?atan2(dx,dz):atan2(way.x,way.y),dt,roundOk,unseen,this.speed+past)
        // (Getting nowhere, at a crawl along a wall, is being held up all the same.)
        this.stuck=moved<dt*.4&&d>.3?this.stuck+dt:0;this.lost=0
        this.keep(dt)
        this.doing='round'
        return this.step>.5&&fore<2?.14:this.up(p,a,gap)
      }
    }
    if(!round)this.rounding=0
    // Up in the air after them (they slid, or flew): it floats after them, at their height, through nothing solid.
    // (A step or a ledge of up to 0.8 m above its floor that it is still being let down from, not in the air.)
    const up=a.y-w.floor(a.x,a.z)-max(0,this.toe)>.85,aloft=up||!w.rides.onCoaster&&!!crumbs[0]&&crumbs[0].y-w.floor(crumbs[0].x,crumbs[0].z)>.45
    // (And never into the visitor: come up behind somebody who has stopped, it stops behind them.)
    const near=(x:number,z:number)=>hypot(x-p.x,z-p.z)>.85||gap<.85
    const ok=aloft?(x:number,z:number)=>near(x,z)&&!w.blocked(x,a.y+1,z,true):(x:number,z:number)=>near(x,z)&&(this.fits(x,z)||ground.passes(x,z,a.y,this.door?.gate)||this.trod(x,z))
    // Looked for a few crumbs on, where the way there is clear: it does not trace every step of a straight walk.
    let k=0
    for(let i=min(2,crumbs.length-1);i>0;i--){
      const q=crumbs[i]
      if(straight(a,q.x,q.z,ok)){k=i;break}
    }
    if(k)crumbs.splice(0,k)
    let tx=0,tz=0,want=0,left=0,chase:number|undefined
    // (On a flight of stairs with them it keeps a step nearer, and out of their sight and falling behind there it takes
    // the steps quicker.)
    const flight=moving&&!aloft&&abs(p.y-1.67-a.y)>.4,along=this.trail(a,p),behind=along-(flight?1.9:2.3)-4*(1-live)
    if(gap<1.4&&live>0&&!(moving&&fore<-.3)){
      // In the visitor's way: it drifts aside and back. (Behind somebody walking off, it is in nobody's way.)
      const side=(way.y*dx-way.x*dz>0?1:-1)*min(1,this.speed)
      tx=-dx/gap*.5-way.y*side;tz=-dz/gap*.5+way.x*side;want=calm;left=1.5
    }else if(live>0&&(crumbs.length||gap>2.3||moving)){
      const q=crumbs[0]??p
      tx=q.x-a.x;tz=q.z-a.z
      // Keeping up: as fast as they go, and faster the further behind; out of their picture as fast as `flee`.
      // A little further back each day the place forgets the visitor. Stopped, they are drifted up to, and no nearer.
      chase=unseen
      // (Nearer than its place behind them, it still sets off as they do, only a little slower.)
      if(moving){want=max(0,this.speed+(behind<0?.4:1.3)*behind);left=along+this.speed*1.5}
      else{want=behind>0?calm+1.3*max(0,behind-3):0;left=behind}
    }
    // Getting nowhere behind them for a breath: the way round (`detour`). At once, where their next steps go up or down a
    // ledge and it cannot go straight there after them. But first, where it cannot go straight on, the furthest of
    // their own steps that it can go straight to: they went that way, and so can it.
    const q0=crumbs[0]??p
    let back:T.Vector3|undefined
    if(!aloft&&live>0&&want>.3&&gap>=1.4&&!straight(a,q0.x,q0.z,ok)){
      back=this.footstep(a,ok)
      if(back){tx=back.x-a.x;tz=back.z-a.z}
      else if(this.slow<=.45&&crumbs.length){
        let y=w.floor(a.x,a.z),ledge=false
        for(let i=0;i<min(2,crumbs.length);i++){const d=abs(crumbs[i].y-y);ledge||=d>=.5&&d<=.85;y=crumbs[i].y}
        if(ledge)this.slow=.46
      }
    }
    const round2=!back&&!aloft&&live>0&&want>.3&&gap>=1.4&&!w.rides.active?this.detour(a,p,ok,(x,z)=>near(x,z)):undefined
    if(round2){tx=round2[0];tz=round2[1]}
    const path=round2?.[2]??ok,from=this.soon.copy(a)
    const d=hypot(tx,tz)
    if(want&&d<.3&&gap>=1.4&&crumbs.length&&!round2)crumbs.shift()
    const moved=this.waft(tx,tz,want,left,live>0?atan2(dx,dz):this.flight.yaw,dt,path,chase)
    if(aloft){const q=crumbs[0];a.y=this.flight.rise(dt,a.y,max(w.floor(a.x,a.z),q?q.y:p.y-1.67),true,unseen?2.5:1)}
    if(want>.5&&d>.3&&moved<dt*.3){if((this.stuck+=dt)>.5&&crumbs.length>1&&!round2){crumbs.shift();this.stuck=.3}}
    else if(moved>1e-4)this.stuck=0
    this.held(from,a,tx,tz,want>.5&&d>.3&&!aloft&&gap>=1.4,dt,!!round2&&straight(a,q0.x,q0.z,ok))
    // Shut out for a long while, a long way behind, and nobody looking either where it is or where it would be: set
    // down on the visitor's own way, a few steps back along it. Nothing else ever moves it but its own going.
    this.lost=live>0&&along>12&&moved<dt*max(.5,this.speed*.5)?this.lost+dt:0
    if(this.lost>=4&&unseen&&!w.rides.active)this.recover(p)
    if(!aloft)this.keep(dt,flight&&unseen&&along>3.5?2.2:1.7)
    this.doing='follow'
    return this.step>.35?.14:live>0?this.up(p,a,gap):bowed
  }
  /** Between them and the arch they are held at: a few steps before them, on the arch's own side, a little off their line to
   * it, wherever along it they stand; whole in their picture. Nothing, where there is no such place or they look
   * elsewhere: it comes to where they are looking then, as it does anywhere. */
  private guard(dt:number,p:T.Vector3,a:T.Vector3,look:T.Vector3,clear:(x:number,z:number)=>boolean){
    const w=this.w!,ground=this.ground!,{x:gx,z:gz,ox,oz,gate}=this.between!,far=hypot(p.x-gx,p.z-gz)
    if(far<2.6||w.rides.active||w.altitude>.6||this.clock-this.shutOut<2)return
    const wide=min(1,2.3*Math.tan(this.e.camera.fov*Math.PI/360)*this.e.camera.aspect),side=(a.x-p.x)*oz-(a.z-p.z)*ox>0?1:-1
    this.hemLow=hemMeet;this.rises=stretch;this.sinks=stoop
    // Kept in their own terms (metres before them, metres aside), so that it goes along with them as they come.
    const at=(on:number,out:number)=>[p.x-ox*on+oz*out,p.z-oz*on-ox*out] as const
    const good=(on:number,out:number)=>{
      const [x,z]=at(on,out),y=w.floor(x,z),h=y+this.tiptoe(p,look,x,z,y,stretch,stoop)
      return on<=far-.45&&(ground.fits(x,z,y)||ground.passes(x,z,y,undefined,.35))&&this.outside(x,z,.3)&&this.apart(p,x,h,z)<=reach-.1&&this.fills(p,look,x,h,z)>0&&
        !this.hoods.some(({actor:b})=>b!==this.child?.actor&&b.visible&&this.hides(p,x,z,b))
    }
    const q=this.post
    if(this.clock-this.posted>.6||!good(q.x,q.y)){
      let found=false
      pick:for(const out of [.6,.3,0,-.3,-.6,.95,-.95])for(const on of [3.45,3.25,3.05,2.85,2.6,3.7])if(good(on,out*wide*side)){q.set(on,out*wide*side);found=true;break pick}
      // (Looked for again in a breath, not every frame.)
      if(!found){this.shutOut=this.clock-1.7;return}
    }
    this.posted=this.clock
    // (In the passage too, if that is where it comes from.)
    const nx=sin(gate.yaw),nz=cos(gate.yaw),within=(x:number,z:number)=>{
      const into=(x-gate.x)*nx+(z-gate.z)*nz
      return into>-3.1&&into<.6&&abs((x-gate.x)*nz-(z-gate.z)*nx)<gate.width*.5-.35
    }
    const ok=(x:number,z:number)=>within(x,z)||clear(x,z)
    const [x,z]=at(q.x,q.y),gap=hypot(p.x-a.x,p.z-a.z),fore=-(a.x-p.x)*ox-(a.z-p.z)*oz,face=atan2(p.x-a.x,p.z-a.z),unseen=this.unseen(a)
    // Come to a stand there with it shut in behind them (a stair, a walk between two basins), and nobody looking: it does not
    // push by. It comes out of the dark of the arch to them, as it comes into every room.
    this.kept=fore<.8&&this.speed<.9?this.kept+dt:0
    if(this.kept>1.1&&unseen){
      this.kept=this.stuck=0
      a.set(gate.x-nx*2.95,gate.y,gate.z-nz*2.95)
      this.flight.place(atan2(nx,nz),nx*1.6,nz*1.6)
      this.crumbs.length=0;this.toe=0;this.coming=gate
      this.doing='post'
      return .14
    }
    let tx=x-a.x,tz=z-a.z
    const left=hypot(tx,tz),u=left>.3?clamp(((p.x-a.x)*tx+(p.z-a.z)*tz)/(left*left),0,1):0
    // (Round them, past the shoulder it is by.)
    if(u>0&&u<1&&hypot(a.x+tx*u-p.x,a.z+tz*u-p.z)<.95){
      const k=[side,-side].find(k=>clear(p.x+oz*1.1*k,p.z-ox*1.1*k))
      if(k){tx=p.x+oz*1.1*k-ox*.3-a.x;tz=p.z-ox*1.1*k-oz*.3-a.z}
    }
    if(fore>1)this.flight.regard()
    // As fast as they come, and what it takes to be there besides; quicker while it is still by their shoulder.
    const d=hypot(tx,tz)||1,own=left<.12&&this.speed<.2?0:min(1.5*left+(fore<1.5?past:0),4.4),vx=this.way.x*this.speed+tx/d*own,vz=this.way.y*this.speed+tz/d*own,v=hypot(vx,vz)
    const from=this.soon.copy(a),moved=this.waft(vx,vz,v,this.speed>.3?v*4:left,face,dt,ok,unseen,this.speed+past)
    this.stuck=left>.4&&hypot(a.x-from.x,a.z-from.z)<dt*.2&&moved<dt*.2?this.stuck+dt:0
    if(this.stuck>.9){this.stuck=0;this.shutOut=this.clock;return}
    this.crumbs.length=0;this.spot=undefined;this.anchor.set(p.x,p.z)
    const into=(a.x-gate.x)*nx+(a.z-gate.z)*nz
    if(into>.9)this.coming=undefined
    if(into<.05)a.y=gate.y
    else this.keep(dt,1.7)
    this.doing='post'
    return this.step>.5&&fore<2?.14:this.up(p,a,gap)
  }
  /** Going before somebody who walks, for something it has to say: a few metres (`leads`) on along the gold, if that is the way they
   * are going, or straight on, and a step to the side it is on, off the gold. It keeps the pace they walk at, so that it
   * is as far off when it has asked as when it began to, and once it is out in front it goes with its face to them.
   * False where there is nowhere before them for it: it does what it would do for anything else. */
  private escort(dt:number,p:T.Vector3,a:T.Vector3,fore:number,unseen:number,clear:(x:number,z:number)=>boolean){
    const w=this.w!,ground=this.ground!,{way}=this,gap=hypot(p.x-a.x,p.z-a.z)
    // (A question they may walk away from: as long as it takes to have asked it.)
    if(this.lets&&this.clock>=this.holding||this.shut||gap>16||w.altitude>=.3||w.rides.active||this.options.fade>=1)return false
    const line=this.route?.()
    let near=0,best=Infinity
    if(line)for(let k=0;k<line.length;k++){const d=hypot(line[k].x-p.x,line[k].z-p.z);if(d<best){best=d;near=k}}
    // Never into the arch the gold leaves by; and only for somebody going along it.
    const along=!!line&&line.length>2&&best<2
    let end=(line?.length??1)-1
    if(along)for(let back=0;end>near&&back<(this.stands||this.speaking?0:2.4);end--)back+=hypot(line[end].x-line[end-1].x,line[end].z-line[end-1].z)
    // The place so many metres before them: where, which way the way goes there, and whether it goes on as they do (not at
    // the end of it); and a few places on from there, where it will be in the next second (x, z, and the way there).
    const place=(far:number)=>{
      const o={x:p.x+way.x*far,z:p.z+way.y*far,ux:way.x,uz:way.y,on:1,next:[] as [number,number,number,number][]}
      if(!along||!line)return o
      let i=near,run=0
      for(;i<end&&run<far;i++)run+=hypot(line[i+1].x-line[i].x,line[i+1].z-line[i].z)
      const q=line[i],b=line[max(0,i-1)],n=hypot(q.x-b.x,q.z-b.z)||1
      if(((q.x-p.x)*way.x+(q.z-p.z)*way.y)/(hypot(q.x-p.x,q.z-p.z)||1)<=.7)return o
      // (Its points are half a step apart: between two of them, so that it does not go by jerks.)
      const over=run>far?(run-far)/n:0
      o.x=q.x-(q.x-b.x)*over;o.z=q.z-(q.z-b.z)*over;o.ux=(q.x-b.x)/n;o.uz=(q.z-b.z)/n;o.on=run<far-.05?0:1
      for(let k=i,m=0;k<end&&m<3.6;k++){
        const a=line[k],b=line[k+1],n=hypot(b.x-a.x,b.z-a.z)||1
        m+=n;o.next.push([b.x,b.z,(b.x-a.x)/n,(b.z-a.z)/n])
      }
      return o
    }
    const c=this.e.camera,look=c.getWorldDirection(this.gaze),wide=min(1,2.3*Math.tan(c.fov*Math.PI/360)*c.aspect)
    const stands=(x:number,z:number)=>ground.fits(x,z,w.floor(x,z))&&ground.reach(x,z)<Infinity&&this.outside(x,z,.3)
    const heard=(this.greets?nigh:this.teach||reach)-.1
    const shows=(x:number,z:number)=>{const y=w.floor(x,z),h=y+this.tiptoe(p,look,x,z,y,stretch,stoop);return this.apart(p,x,h,z)<=heard&&this.fills(p,look,x,h,z)>0}
    // (Not through the thing under this room's picture, unless it is in it already.)
    const inside=!this.outside(a.x,a.z,.3),open=(x:number,z:number)=>clear(x,z)&&(inside||this.outside(x,z,.3))
    this.rises=stretch;this.sinks=stoop
    let tx=NaN,tz=NaN,on=1
    // Where it is whole in their picture, if there is such a place; and where the way narrows a little further on (a
    // bridge, a gap between two basins), it comes in to it before it is there.
    const places=leads.map(place)
    pick:for(const [seen,sure] of [[1,1],[1,0],[0,1],[0,0]])for(const q of places)for(const out of abreast){
      const mine=(a.x-q.x)*q.uz-(a.z-q.z)*q.ux>0?1:-1
      for(const k of out?[mine,-mine]:[1]){
        const s=out*wide*k,x=q.x+q.uz*s,z=q.z-q.ux*s
        // (Its other side only while that is not across their way, right before them.)
        if(k!==mine&&out&&fore<1.6||!stands(x,z)||seen&&!shows(x,z)||sure&&!q.next.every(([x,z,ux,uz])=>stands(x+uz*s,z-ux*s))||!straight(a,x,z,open))continue
        tx=x-a.x;tz=z-a.z;on=q.on
        break pick
      }
    }
    if(Number.isNaN(tx))return false
    // As fast as they go, and what it takes to be there besides.
    let vx=way.x*this.speed*on+tx*1.4,vz=way.y*this.speed*on+tz*1.4
    const v=hypot(vx,vz),face=atan2(p.x-a.x,p.z-a.z),d=hypot(tx,tz)
    // (Something is in the way it would drift: straight for its place, which is clear.)
    if(d>.3&&v>.1&&!straight(a,a.x+vx/v*.9,a.z+vz/v*.9,open)){vx=tx/d*v;vz=tz/d*v}
    // (Turned to them as it goes, once it is past them: glide.ts, `regard`.)
    if(fore>1)this.flight.regard()
    const moved=this.waft(vx,vz,v,v*4,face,dt,open,unseen,this.speed+1.2)
    this.crumbs.length=0;this.stuck=v>.8&&moved<dt*.3?this.stuck+dt:0
    return true
  }
  /** The Luminous Grove: a cord somebody let go lies coiled on the boards. Once, when the visitor has come within 4.5 m
   * of it, the small one goes and stops beside it, 0.65 m off, looks down at it for 1.8 s, and then up at the visitor
   * for 0.8 s. Nothing is said. Left more than 6 m behind on the way there it lets it be (and may go again); left once
   * it is there, that was all of it. Returns how its head is held while it does this; nothing otherwise. */
  private grieve(dt:number,p:T.Vector3,live:number,clear:(x:number,z:number)=>boolean){
    const w=this.w!,a=this.child!.actor.position
    if(this.mourn>=4||live<=0||this.mourn===0&&this.clock<this.mourned)return
    if(this.coil===undefined){
      if(w.id!=='forest'){this.coil=null;return}
      // Laid after the room is dressed (shed.ts); its middle is that of its turns, the first part of it.
      const m=w.scene.getObjectByName('A cord that was let go') as T.Mesh|undefined,at=m?.geometry.getAttribute('position')
      if(!m||!at)return
      const n=max(1,Math.floor(at.count*.4)),c=new T.Vector3()
      for(let i=0;i<n;i++)c.x+=at.getX(i),c.y+=at.getY(i),c.z+=at.getZ(i)
      this.coil=m.localToWorld(c.divideScalar(n))
    }
    const c=this.coil
    if(!c)return
    const gap=hypot(p.x-a.x,p.z-a.z),g=this.flight
    if(this.mourn===0){
      if(hypot(p.x-c.x,p.z-c.z)>4.5||this.speaking||this.coax||this.due!==''||this.inbound||gap>6)return
      // Beside it, on whichever side it comes from, off the visitor's own line to it, on the boards it lies on.
      const toward=atan2(p.x-c.x,p.z-c.z),from=wrap(atan2(a.x-c.x,a.z-c.z)-toward)>0?1:-1,y=w.floor(c.x,c.z)
      const turns=[1,.6,1.6,2.2,3.14].flatMap(t=>[t*from,-t*from])
      const t=turns.find(t=>{const x=c.x+sin(toward+t)*.65,z=c.z+cos(toward+t)*.65;return clear(x,z)&&abs(w.floor(x,z)-y)<.25&&hypot(x-p.x,z-p.z)>.9})
      // (No room by it just now, the visitor over it: a breath later.)
      if(t===undefined){this.mourned=this.clock+1;return}
      this.kneel.set(c.x+sin(toward+t)*.65,y,c.z+cos(toward+t)*.65)
      this.mourn=1;this.mourned=this.clock
    }
    // Left behind: on the way there, it lets it be for now; there, that was all of it.
    if(gap>6||this.speaking){this.mourn=this.mourn===1?0:4;return}
    const k=this.kneel,face=this.mourn===3?atan2(p.x-a.x,p.z-a.z):atan2(c.x-a.x,c.z-a.z)
    this.crumbs.length=0;this.spot=undefined;this.doing='coil';this.toe=damp(this.toe,0,2.2,dt)
    if(this.mourn===1){
      const dx=k.x-a.x,dz=k.z-a.z,left=hypot(dx,dz)
      // (Somewhere it cannot get to in a few seconds is somewhere it does not go.)
      if(this.clock-this.mourned>9){this.mourn=4;return}
      // (Come to rest by it, near enough where it meant to: there.)
      if(left<.15||left<.45&&g.speed<.12){this.mourn=2;this.mourned=this.clock}
      else{this.waft(dx,dz,calm,left,face,dt,clear);this.keep(dt);return g.speed>.35?.14:.3}
    }
    this.waft(0,0,0,0,face,dt,clear);this.keep(dt)
    if(this.mourn===2){
      // Down at it, as at something of its own.
      if(this.clock-this.mourned>1.8){this.mourn=3;this.mourned=this.clock}
      return .95
    }
    // Then up at the visitor; and that is all.
    if(this.clock-this.mourned>.8)this.mourn=4
    return this.up(p,a,gap)
  }
  /** Held up: making less than 0.3 m/s toward where it is going (tx,tz from `from`) when it means to go (`trying`), for
   * long enough, sends it the way round (`detour`); round, with the way straight there clear again (`free`), it is not. */
  private held(from:T.Vector3,a:T.Vector3,tx:number,tz:number,trying:boolean,dt:number,free:boolean){
    const n=hypot(tx,tz)||1,along=((a.x-from.x)*tx+(a.z-from.z)*tz)/n
    if(trying&&along<dt*.3)this.slow+=dt
    else if(!trying||this.slow<=.45||free){this.slow=0;this.road=undefined;this.viaWhen=-9}
  }
  /** Getting nowhere for a breath (an edge it will not step off as it is, a rail, a bench, the boards of the Grove): the
   * way round to `to` that the room's plan knows a walker can take (Footing.flood, toward), a metre at a time, until the
   * way straight there is clear again; and on that way it steps down (or up) a ledge of up to 0.8 m, let down onto the
   * floor below as it is anywhere (glide.ts `rise`), never dropped. Returns the way to go and where it may be, or
   * nothing while it is not held up or there is no such way. */
  private detour(a:T.Vector3,to:{x:number,y?:number,z?:number},ok:(x:number,z:number)=>boolean,clear:(x:number,z:number)=>boolean):[number,number,(x:number,z:number)=>boolean]|undefined{
    if(this.slow<=.45)return
    const ground=this.ground!,w=this.w!,x0=to.x,z0=to.z??to.y!
    if(!this.road||hypot(x0-this.roadAt.x,z0-this.roadAt.z)>(this.clock-this.roadWhen>.4?.3:1)){this.road=ground.flood(x0,z0);this.roadAt.set(x0,0,z0);this.roadWhen=this.clock}
    const road=this.road,path=(x:number,z:number)=>{
      if(ok(x,z))return true
      const f=w.floor(x,z)
      return clear(x,z)&&abs(f-a.y)<=.8&&ground.reach(x,z,road)<Infinity&&ground.fits(x,z,f)
    }
    // Of the places of the plan within a couple of metres that it can go straight to from where it is, the one with
    // least far left to go. (Not merely the nearest place of the plan: that may be on the far side of a rail.)
    const c=ground.cell,clearTo=(x:number,z:number)=>straight(a,x,z,path)
    if(hypot(x0-a.x,z0-a.z)<1.5&&clearTo(x0,z0))return [x0-a.x,z0-a.z,path]
    // (Chosen again a few times a second, or once it is there.)
    const v=this.via
    if(this.clock-this.viaWhen<.25&&hypot(v.x-a.x,v.y-a.z)>.3)return [v.x-a.x,v.y-a.z,path]
    let best=Infinity,bx=NaN,bz=NaN
    for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
      const [x,z]=ground.at(ground.index(a.x+i*c,a.z+j*c)),far=road.far[ground.index(x,z)]+hypot(x-a.x,z-a.z)
      if(far<best&&hypot(x-a.x,z-a.z)>.3&&clearTo(x,z)){best=far;bx=x;bz=z}
    }
    if(Number.isNaN(bx))return
    v.set(bx,bz);this.viaWhen=this.clock
    return [bx-a.x,bz-a.z,path]
  }
  // The last resort: a crumb 6 to 9 m back along the visitor's way, out of their picture, where it can stand.
  private recover(p:T.Vector3){
    const crumbs=this.crumbs,a=this.child!.actor.position,ground=this.ground!,w=this.w!,c=this.e.camera,f=c.getWorldDirection(this.gaze)
    let back=hypot(p.x-crumbs[crumbs.length-1]?.x,p.z-crumbs[crumbs.length-1]?.z)||0
    for(let i=crumbs.length-1;i>=0;i--){
      if(i<crumbs.length-1)back+=hypot(crumbs[i+1].x-crumbs[i].x,crumbs[i+1].z-crumbs[i].z)
      if(back<6)continue
      if(back>9)break
      const q=crumbs[i],y=w.floor(q.x,q.z)
      // (Out of their picture, and behind them besides: a figure's edge is not all of it.)
      if(!ground.fits(q.x,q.z,y)||this.fills(c.position,f,q.x,y,q.z)!==0||(q.x-p.x)*f.x+(q.z-p.z)*f.z>-1)continue
      a.set(q.x,y,q.z)
      const n=crumbs[i+1]??p,yaw=atan2(n.x-q.x,n.z-q.z)
      this.flight.place(yaw,sin(yaw)*min(this.speed,calm),cos(yaw)*min(this.speed,calm))
      crumbs.splice(0,i+1)
      this.lost=this.stuck=this.step=0
      return
    }
  }
  /** The last room. Past the line it cannot cross, the small one stops on it, a step to one side of the way the
   * visitor went, turned to them and looking up. Walked home, it walks beside them and a little ahead, where it
   * can be seen, for as long as there is floor for it. Left, it stands and looks after them. Nothing is returned
   * where none of that holds, and it follows as it does anywhere. */
  private last(h:Hood,dt:number,p:T.Vector3,live:number){
    const bar=this.bar,mode=this.company,{actor}=h,a=actor.position,off=(x:number,z:number)=>bar?hypot(x-bar.x,z-bar.z):Infinity
    const fetch=this.fetch
    if(fetch&&live>0){
      this.homing=0;this.homeAgain=false
      // Sent for the cord the visitor let go of: it walks to where it lies, on its own side of the line, and takes it up.
      const ground=this.ground!,dx=fetch.x-a.x,dz=fetch.z-a.z,left=hypot(dx,dz),going=left>.3&&this.stuck<1.5,gx=p.x-a.x,gz=p.z-a.z
      const moved=this.waft(dx,dz,going?1.8:0,left-.25,atan2(gx,gz),dt,(x,z)=>this.fits(x,z))
      if(going&&moved<1e-4)this.stuck+=dt
      else if(moved>1e-4)this.stuck=0
      this.fetched=!going&&this.step<.2
      this.crumbs.length=0;this.spot=undefined
      this.keep(dt)
      return this.step>.35?.14:this.cradle?.52:this.up(p,a,hypot(gx,gz))
    }
    const far=off(p.x,p.z),held=!!bar&&(far<bar.r||off(a.x,a.z)<bar.r-.3)
    // Near the line it does not come round in front of the visitor: that would be over it.
    this.shut=!!bar&&far<bar.r+4
    if(live<=0||!held&&!mode&&this.homing<=0){this.flank=0;this.homing=0;return}
    const w=this.w!,ground=this.ground!,f=this.e.camera.getWorldDirection(this.gaze),n=hypot(f.x,f.z)||1
    const gx=p.x-a.x,gz=p.z-a.z,gap=hypot(gx,gz)||1
    // It keeps to the side it was already on, and to where the visitor is looking: a glance aside does not send it running.
    if(!this.flank){this.flank=f.x*(a.z-p.z)-f.z*(a.x-p.x)>0?1:-1;this.fore.set(f.x/n,f.z/n)}
    this.fore.set(damp(this.fore.x,f.x/n,2.2,dt),damp(this.fore.y,f.z/n,2.2,dt))
    let tx=a.x,tz=a.z,top=0
    // (Looking the way home, and they have already set off: it finishes the look where it stands.)
    if(mode==='left'||!held&&!mode){}
    else if(held&&bar){
      const ux=(p.x-bar.x)/(far||1),uz=(p.z-bar.z)/(far||1)
      tx=bar.x+ux*bar.r-uz*.9*this.flank;tz=bar.z+uz*bar.r+ux*.9*this.flank;top=gap>7?4.2:2.6
    }else{
      const {x:fx,y:fz}=this.fore
      // (Far enough ahead that somebody looking level has all of it in the picture; and less to one side in a narrow one.)
      // (But well out past their shoulder until it is before them: nearer, they would be in its way.)
      const c=this.e.camera,wide=Math.tan(c.fov*Math.PI/360)*c.aspect
      // (As far to the side as leaves all of it, its half metre and its train, inside a picture that wide; a little further
      // on where that is no room at all.)
      const on=clamp(.95/wide,3.2,3.9),side=((a.x-p.x)*fx+(a.z-p.z)*fz<1?1.15:clamp(.9*on*wide-.56,.12,1.3))*this.flank
      tx=p.x+fx*on-fz*side;tz=p.z+fz*on+fx*side;top=3.4
    }
    const dx=tx-a.x,dz=tz-a.z,left=hypot(dx,dz),going=left>(this.step>.05?.1:held?.9:.3),now=off(a.x,a.z)
    // Never over the line, through the visitor, or onto floor that is not there. (Beside somebody walking, the place it
    // keeps goes on as fast as they do.)
    const moved=this.waft(dx,dz,going?top:0,left+(mode==='home'?this.speed*1.5:0),this.homeface(dt,a,p,held)??atan2(gx,gz),dt,
      // (Come upon at arm's length, as somebody turns round and walks back into it, it may still draw off from them.)
      (x,z)=>this.fits(x,z)&&hypot(x-p.x,z-p.z)>min(.8,hypot(gx,gz))&&!(bar&&off(x,z)<bar.r-.02&&off(x,z)<now))
    // A tree in its way: it comes round to the visitor's other side. A doorway in its way: it can follow no further.
    if(going&&moved<1e-4){if(!ground.doorway(tx,tz)&&(this.stuck+=dt)>.6&&!held){this.flank=-this.flank;this.stuck=0}}
    else if(moved>1e-4)this.stuck=0
    this.crumbs.length=0;this.spot=undefined;this.toe=damp(this.toe,0,2.2,dt)
    this.keep(dt)
    return this.homing>0?.1:this.step>.35&&!this.flight.minds?.14:this.up(p,a,gap)
  }
  /** Their word has been said at the line it cannot cross: the small one looks along the way home, `way` (a unit, from
   * the visitor), as far as the cord can be seen to go, for 1.2 s, and then at the visitor again. Nothing is said. */
  homeward(way:{x:number,z:number}){
    this.home.set(way.x,way.z);this.homing=4;this.wistful=this.homeSeen=0;this.homeAgain=true
  }
  // Its hood, at least, is in the visitor's picture (beside them at the line, its hem is seldom).
  private get glimpsed(){
    const a=this.child!.actor.position,c=this.e.camera,q=this.project(c.position,c.getWorldDirection(this.gaze),a.x,a.y+.95,a.z,this.top)
    return q.z>.4&&abs(q.x)<.9&&abs(q.y)<.9
  }
  // Which way it faces while it does; nothing otherwise. Its hood goes first and its body after (`update`). Somebody
  // who had their back to it the whole time has it once more, when they first turn round to it at the line.
  private homeface(dt:number,a:T.Vector3,p:T.Vector3,held:boolean){
    // (Not once it has turned to them to give an answer back.)
    if(this.company==='home'&&this.flight.minds){this.homing=0;this.homeAgain=false;return}
    if(this.homing<=0){
      // (Set off at once, they went by it: it has it once more on the way, when it has come out before them.)
      if(!this.homeAgain||this.speaking||!this.glimpsed||!held&&(this.company!=='home'||this.off<1.8))return
      this.homeAgain=false
      if(this.homeSeen>.6)return
      this.homing=4;this.wistful=0
    }
    const to=atan2(p.x+this.home.x*5-a.x,p.z+this.home.y*5-a.z),h=this.child!
    this.homing-=dt
    // (Counted from when its face is there.)
    // (And only while it is seen: out of their picture it is not a look at all.)
    if(abs(wrap(to-h.actor.rotation.y-this.flight.ahead-h.yaw))<.4&&this.glimpsed&&(this.homeSeen+=dt,this.wistful+=dt)>lingers)this.homing=0
    return to
  }
  /** The tall one is stood where the story wants it, facing `yaw`, with its head back by `up`. It stays there
   * wherever `shy` is 0. */
  stand(x:number,z:number,yaw:number,up=.36){
    const h=this.elder,w=this.w
    if(!h||!w)return
    h.actor.position.set(x,w.floor(x,z)+this.lift,z);h.actor.rotation.y=yaw+this.sway
    // What it does with its head after it is first stood, it does further than it is asked, and leans with it, so that
    // it is seen from across the room: back as it looks up, over what it looks down at.
    if(Number.isNaN(this.poise))this.poise=up
    const head=clamp(this.poise+(up-this.poise)*1.35,-.62,.82)
    h.rest=h.bow=-head
    this.tilt=-.11*clamp(head-this.poise,0,.6)+.07*clamp(this.poise-head,0,1)
    // Stood further into the room than it stands by itself, it has further to go to be gone.
    if(this.shy)this.far=max(1.8,(this.arch.x-x)*this.out.x+(this.arch.z-z)*this.out.z)
  }
  /** The tall one hangs a hand above the floor, looking up, and is through the arch before it can be reached. */
  private hover(h:Hood,dt:number,p:T.Vector3,live:number){
    const {actor,robe}=h,a=actor.position,t=this.clock
    // Added to wherever it has been put, so the story may stand it somewhere else.
    const lift=.12+.03*sin(t*.47),sway=.06*sin(t*.21+1)
    a.y+=lift-this.lift;actor.rotation.y+=sway-this.sway
    this.lift=lift;this.sway=sway
    if(this.gone<0){
      // It has always just turned away: it goes as it is come near, but never before it has been seen going.
      // Unseen, it waits until the visitor is almost on it.
      const d=hypot(p.x-a.x,p.z-a.z),f=this.e.camera.getWorldDirection(this.gaze),n=hypot(f.x,f.z)
      const seen=d>.5&&n>.2&&((a.x-p.x)*f.x+(a.z-p.z)*f.z)/(d*n)>.78
      this.watched=seen?this.watched+dt:0
      if(this.shy&&live>0&&abs(p.y-1.67-a.y)<5&&(d<this.shy&&this.watched>.7||d<min(3,this.shy)))this.gone=0
      return
    }
    if(!actor.visible)return
    this.glide=damp(this.glide,1.5,1.3,dt)
    // Nobody catches it up, at a walk or a run: come nearer than it lets anyone while it goes, it is carried on
    // ahead of them at their own pace, and is out in the arch the sooner.
    const gap=hypot(p.x-a.x,p.z-a.z),behind=(p.x-a.x)*this.out.x+(p.z-a.z)*this.out.z<0
    const d=max(this.glide*dt,behind?min(clamp(this.shy-.6,2.4,3.8)-gap,9*dt):0),cloth=robe.material as T.MeshStandardMaterial
    this.gone+=d
    a.addScaledVector(this.out,d)
    // It reaches the arch (1.8 m off, as a rule) and is already going out like a breath on glass.
    cloth.opacity=1-smoothstep(this.gone,this.far-1,this.far+.8)
    robe.castShadow=cloth.opacity>.5
    actor.visible=cloth.opacity>0
  }
}
