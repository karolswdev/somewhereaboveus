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
// Metres from the visitor it says anything from: where it makes for (nearest the middle of the band first), where it
// may make for if nowhere in that band will do, and the most it ever stays at to speak. One range for all of it, inside
// the stage's own reach (scene.ts), so that it never waits framed where nothing can be said.
const talk=[3.7,3.45,3.95,3.2,4.2],talkWide=[4.4,3,2.9],speaks=4.4
// The Processional Way, where yes and no are taught: 3.0 to 3.8 m off, and nobody within 0.8 m of the line between.
const teachAt=[3.4,3.2,3.6,3,3.8],clearance=.8
// The first meeting: where it waits, [metres ahead of the door, metres aside], nearest the review's 3.35 and 0.7 first.
// (Where those are in the way of a procession, straight ahead between its files, or further aside.)
const meeting=[[3.35,.7],[3.35,-.7],[3.35,.9],[3.35,-.9],[3.3,1.05],[3.3,-1.05],[3.35,0],[3.1,1.55],[3.1,-1.55]] as const
// Where its hem may fall in the picture: as a rule above the foot of the frame by a tenth, and at the first meeting
// almost to the foot of it, so that it can be close enough to be met at any reasonable pitch.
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
  /** The first thing it ever said has been said (this night, or kept with the ticket). */
  get met(){return this.greeted||!!this.known?.includes('met')}
  private greeted=false
  // The first meeting: where it waits (none once it has spoken, or the visitor has gone off), and when it began to
  // look at their cord (scene.ts `gaze`, through `lower`).
  private waits?:T.Vector2;private looked=-1
  // Where its hem may fall in the picture (hemRule, hemMeet).
  private hemLow=hemRule
  // Its place in sight was given up: not looked for again before `retry`, and then on the other side first (`flip`).
  private retry=0;private flip=0
  // A place it reached with something to say and was still not seen from (somebody between, or its hem below the
  // words): seconds it has stood there so, and the places given up for that until the visitor moves on.
  private unseenAt=0;private shunned:T.Vector2[]=[]
  // On the way to a place: the nearest it has come to it, and when it last came nearer (pushed to and fro by those it
  // works past, it can keep moving and never arrive).
  private nearest=Infinity;private gained=0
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
  private perch=new T.Vector3();private perchedAt=new T.Vector2(Infinity,Infinity);private high=false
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
    // The small one's model is asked for on the first room of the story, long before it joins.
    void prepare().catch(()=>{})
    this.clock=this.speed=this.step=this.stuck=this.glide=this.lift=this.sway=this.stood=this.watched=this.chose=0
    this.spot=undefined;this.asked=this.placed=this.paired=this.fetched=this.cradle=false;this.drifts.length=0;this.fetch=undefined;this.skyward=0
    this.turned=this.gone=this.heeding=-1
    this.mirrored=this.stirred=-9;this.flutter=0;this.reply=0;this.marvel=0;this.poise=NaN;this.tilt=0;this.high=false;this.perchedAt.set(Infinity,Infinity)
    this.inbound=this.door=this.berth=undefined;this.first=this.came=false;this.lost=this.rounding=0
    this.waits=undefined;this.looked=-1;this.hemLow=hemRule;this.retry=this.flip=this.slow=this.unseenAt=0;this.shunned.length=0;this.road=undefined;this.roadWhen=this.viaWhen=-9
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
  private outside(x:number,z:number,room=.6){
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
    const by=this.by,off=(h:Hood)=>by?hypot(h.actor.position.x-by.x,h.actor.position.z-by.z):Infinity
    const girth=this.span?.getSize(this.gaze).setY(0).length()!/2||1
    const next=route[route.indexOf(w.id as typeof route[number])+1]??w.next,arch=w.gates.find(g=>g.target===next)
    // Theirs only if they already stand right by it, where a pulse given beside it finds them.
    let mine=by&&standing.filter(h=>from(h)>3.4&&off(h)<girth+3.2&&this.outside(h.actor.position.x,h.actor.position.z,.3)).sort((a,b)=>off(a)-off(b))[0]
    const place=by&&!mine&&ground.by(by.x,by.z,[this.at,...w.actors.map(a=>a.position)],girth,arch)
    if(place){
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
    const close=mine?[]:far.filter(({actor:{position:a}})=>ground.off(a.x,a.z,arch)<8),known=close.length?close:far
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
    // The first meeting (scene.ts `gaze`): it looks down at the visitor's cord for a second, then up, and says the first
    // thing it ever says. Its head comes up for that, in the picture and near; or because it is no longer either, and
    // nothing is said. The first is the meeting done: it is kept with the ticket.
    if(h!==this.child||!this.first)return
    if(amount>0){if(this.looked<0)this.looked=this.clock;return}
    const a=actor.position,said=this.looked>=0&&this.clock-this.looked>.9&&this.framed&&hypot(a.x-this.at.x,a.z-this.at.z)<=3.5
    this.looked=-1
    if(!said||this.greeted)return
    // (It stays where it was met, whole in the picture as it was, until it has said it.)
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
  /** A place it is making for is one it can speak from: near enough. (Who may come between was asked when it was chosen.) */
  private within(p:T.Vector3,spot:T.Vector2,most:number){
    return hypot(spot.x-p.x,spot.y-p.z)<=most+.2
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
    this.speaking=false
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
    const on=min(this.speed,4),vx=(this.way.x*on-this.pace.x)*1.1,vz=(this.way.y*on-this.pace.y)*1.1
    return this.fills(this.soon.set(c.position.x+vx,c.position.y,c.position.z+vz),this.gaze,a.x,a.y,a.z)>0
  }
  /** The same, this moment: whoever is walking may be about to pass it. */
  get framed(){
    const a=this.child?.actor.position,c=this.e.camera
    if(!a)return true
    if(!this.placed||!this.child!.actor.visible||hypot(a.x-this.at.x,a.z-this.at.z)>11||this.fills(c.position,c.getWorldDirection(this.gaze),a.x,a.y,a.z)<=0)return false
    // With nobody standing, or passing, between.
    return !this.hoods.some(({actor:b})=>b!==this.child!.actor&&b.visible&&this.hides(c.position,a.x,a.z,b,true))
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
    const c=this.e.camera,top=this.project(p,f,x,y+this.crown,z,this.top),hem=this.project(p,f,x,y,z,this.hem)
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
      if(h===this.child&&this.reply&&t-this.mirrored<2.2){
        const u=t-this.mirrored
        // Large enough to be read from across a room: a whole nod, a whole turn of the head and shoulders away.
        if(this.reply===1)bow+=1.05*live*Math.sin(Math.PI*clamp(u/1.4,0,1))
        else{yaw=live*(h.key>.5?1:-1)*1.3*smoothstep(u,0,.8)*(1-smoothstep(u,1.5,2.2));bow+=.16*live}
      }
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
    const stop=abs(y-a.y)>.3||w.blocked(x,y+1.67,z)||hypot(x-this.at.x,z-this.at.z)<1.3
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
    let [sx,sz]=g.steer(dt,d>1e-4?dx/d:0,d>1e-4?dz/d:0,blocked?min(want,.4):want,left,face)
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
  // A hand above whatever floor is under it, eased; come down from somewhere high, it sinks slowly.
  private keep(dt:number,fast=1){
    const a=this.child!.actor.position,f=this.w!.floor(a.x,a.z)
    // (Down a flight of stairs at a run it may be a step or two behind its floor: it keeps on stepping, it does not float.
    // Keeping up with somebody, it steps as quickly as they do, down the steepest flight: `fast`.)
    a.y=this.flight.rise(dt,a.y,f,abs(a.y-f)>1.2,fast)
  }
  /** Somewhere it may walk on to, a step from where it is: from its height, or from the floor under it (on stairs,
   * hurrying, it may be a step behind it). */
  private fits(x:number,z:number){
    const a=this.child!.actor.position,g=this.ground!,w=this.w!,f=w.floor(a.x,a.z)
    if(g.fits(x,z,a.y)||g.fits(x,z,f))return true
    // (Further than a step down or up a steep flight, each half of the way there is a step: a ledge is not.)
    const m=w.floor((a.x+x)/2,(a.z+z)/2)
    return abs(m-f)<.5&&g.fits(x,z,m)
  }
  // How it holds its head to look up at the visitor: plainly up, as a child looks up at somebody taller, and a little
  // more the nearer it is.
  private up(p:T.Vector3,a:T.Vector3,gap:number){return -clamp(.3+atan2(p.y-a.y-.95,gap)*1.1,.22,.62)}
  /** Up at an overlook it is beside the visitor, in the air if there is no floor there: a little to one side and
   * ahead, looking down with them, and up at them when it has something to say. Nothing is returned elsewhere. */
  private soar(h:Hood,dt:number,p:T.Vector3,live:number){
    const o=this.aloft,w=this.w!,a=h.actor.position,g=this.flight
    // It goes up as soon as they do: from the moment their feet leave the floor anywhere near the place, not once
    // they are up there.
    const off=p.y-1.67-w.floor(p.x,p.z)>.5||this.e.flight.active
    const near=!!o&&live>0&&!w.rides.active&&(hypot(p.x-o.x,p.z-o.z)<7&&p.y>o.y-4.5||off&&hypot(p.x-o.x,p.z-o.z)<18)
    if(!near){
      if(!this.high)return
      // Come away again: it sinks back to the floor under it, slowly, and follows from there.
      if(a.y-w.floor(a.x,a.z)>.45){this.waft(0,0,0,0,atan2(p.x-a.x,p.z-a.z),dt,()=>true);this.keep(dt);return .14}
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
  /** A place in the visitor's sight for the small one: ahead of them and to one side, on their own floor, with
   * nothing between. It is short, and at their feet it is a hood at the foot of the frame: so it stands off along
   * their sightline, far enough that its hem is in the picture (and clear of the words, which lie low, when it has
   * something to say), and under a lowered gaze not so near that its hood leaves by the top. */
  private ahead(p:T.Vector3,a:T.Vector3,close:boolean,strict=false){
    const w=this.w!,ground=this.ground!,c=this.e.camera,f=c.getWorldDirection(this.gaze),n=hypot(f.x,f.z)
    this.bearing.copy(f);this.chose=this.clock
    // Looking straight up or down, there is no floor in the picture to stand on.
    if(n<.2)return null
    const fx=f.x/n,fz=f.z/n,y=w.floor(p.x,p.z),side=this.flip||(fx*(a.z-p.z)-fz*(a.x-p.x)>0?1:-1)
    this.flip=0
    const half=Math.tan(c.fov*Math.PI/360),eye=max(.6,p.y-y),tilt=atan2(-f.y,n)
    // How near it may stand with its hem at the foot of the frame, under a gaze so far down. Somebody looking right up
    // at the room has no floor in their picture for it to stand on at all: it stands where they will find it whole when
    // they look down again. And under a lowered gaze, not so near that its hood leaves by the top.
    const low=Math.atan(.88*half)+tilt,seen=low>.06&&eye/Math.tan(low)+.25<9.5
    const down=seen?tilt:0,high=down-Math.atan(.84*half),most=min(9.5,high>.03?(eye-this.crown)/Math.tan(high):99)
    // Beside the words on a wide picture; inside the frame on a narrow one.
    const lean=min(close?.36:.48,(close?.5:.62)*c.aspect*half)
    // Somewhere it can stand, seen from where they stand, with nothing round a corner or behind a pillar between.
    const can=(x:number,z:number,sill:boolean)=>{
      const floor=w.floor(x,z)
      // Its own floor may be a step or a flight below theirs, if they can see it whole on it.
      if(abs(floor-y)>2.5||!(sill?ground.passes(x,z,floor,undefined,.9)&&abs(floor-y)<.5:ground.fits(x,z,floor))||ground.reach(x,z)===Infinity||!this.outside(x,z))return false
      if(seen&&this.fills(p,f,x,floor,z)<=0)return false
      return [.3,.55,.8].every(u=>{const qx=p.x+(x-p.x)*u,qz=p.z+(z-p.z)*u,f=w.floor(qx,qz);return ground.fits(qx,qz,f)||sill&&ground.passes(qx,qz,f)})
    }
    const hidden=(x:number,z:number)=>this.hoods.some(({actor:b})=>b!==this.child?.actor&&b.visible&&this.hides(p,x,z,b))
    // As far off as it says things from (`talk`), whatever that leaves of its hem in the picture: so that, with nothing
    // to say yet, it is already where it will be when it has. To one side first, then nearer their own line; a little
    // nearer or further only where nothing in that band will do (and, with nothing to say, further still).
    // Where yes and no are learnt (`strict`), 3.0 to 3.8 m, with nobody within 0.8 m of the line between, nor anybody
    // walking who will be in the next few seconds; then less clear; then as anywhere.
    // Last of all, somebody stood a few steps short of an arch, looking at it, with nowhere else in their picture: it
    // stands in front of the arch, on the room's side of its threshold, never in its mouth.
    const near=close&&this.first&&!this.met
    const bands:[band:readonly number[],room:number][]=near?[[[3.3,3.1,3.45,2.95],0]]:strict?[[teachAt,clearance],[teachAt,.6],[talk,0],[talkWide,0]]:
      close?[[talk,0],[talkWide,0]]:[[talk,0],[talkWide,0],[[5,5.6,6.2],0]]
    for(const sill of [false,true])for(const alone of [true,false])for(const [band,room] of bands)for(const part of strict?[1,.5,.08,0]:[1,.5,.08])for(const d of band)for(const turn of [side,-side]){
      const l=lean*part,far=d/hypot(1,l),off=far*l*turn,x=p.x+fx*far-fz*off,z=p.z+fz*far+fx*off
      if(far>most||this.shunned.some(b=>hypot(b.x-x,b.y-z)<.7)||!can(x,z,sill)||alone&&(strict?!this.open(p,x,z,.45,0):hidden(x,z))||alone&&room&&!this.open(p,x,z,room))continue
      return new T.Vector2(x,z)
    }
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
    const clear=(x:number,z:number)=>(this.fits(x,z)||ground.passes(x,z,a.y,undefined,.9))&&hypot(x-p.x,z-p.z)>.6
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
    if(this.met&&!this.speaking)this.hemLow=hemRule
    if(this.waits){
      const [sx,,sz]=w.start
      // (Or the visitor, stood still, a step further back than the first line carries: it comes to them, `ahead`.)
      if(live<=0||this.met&&!this.speaking||hypot(p.x-sx,p.z-sz)>2.5||gap<1.3||!this.met&&!this.speaking&&gap>3.46&&this.stood>1)this.waits=undefined
      else{
        this.waft(0,0,0,0,atan2(dx,dz),dt,clear);crumbs.length=0
        this.keep(dt)
        this.doing='meet'
        return this.step>.35?.14:this.up(p,a,gap)
      }
    }
    const grief=this.grieve(dt,p,live,clear)
    if(grief!==undefined)return grief
    const says=(this.speaking||this.coax)&&this.speed<1.2,wants=live>0&&!this.shut&&w.altitude<.3&&!w.rides.active&&(says||this.stood>1.5)
    const told=says||this.leads,strict=w.id===route[7]
    // One range to speak from: no further than the stage will say anything from (the first thing it ever says, nearer
    // still), and in the Processional Way, where yes and no are learnt, with nobody near the line between.
    const most=this.first&&!this.met?3.48:speaks,heard=gap<=most&&(!strict||this.open(p,a.x,a.z))
    // (Once it is there it is held there for the whole of it: only somebody actually come between moves it.)
    const kept=gap<=most+.1&&(!strict||this.open(p,a.x,a.z,clearance*.6,0))
    // With something to say it is not left out of the picture: if the visitor has looked elsewhere since its place
    // was chosen, another is; and if it was staying where it was and has stopped being seen there (somebody came
    // between), another is.
    const strayed=says&&this.clock-this.chose>.6&&(this.e.camera.getWorldDirection(this.gaze).dot(this.bearing)<.975||this.spot===null)&&!this.faced
    // A place is kept for as long as the visitor stays where they were. It is looked for again when there is
    // something to say and the visitor has turned from it, or it stands where it cannot be heard.
    if(!wants||hypot(p.x-this.anchor.x,p.z-this.anchor.y)>1.6||says&&!this.asked&&!this.faced||strayed||told&&this.spot===null&&!kept&&this.clock-this.chose>.6||told&&this.spot&&this.clock-this.chose>.6&&!this.within(p,this.spot,most))this.spot=undefined
    this.asked=says
    if(wants&&this.spot===undefined&&this.clock>=this.retry){
      // (Walked on from where it was not seen: those places may do again.)
      if(hypot(p.x-this.anchor.x,p.z-this.anchor.y)>1.6)this.shunned.length=0
      this.anchor.set(p.x,p.z)
      // Where it is will do, if it is whole in their picture: unless it has something to say and is not where that can
      // be said from.
      const stays=this.faced&&(!told||heard)
      // (The way they were looking is kept all the same: turned from where it stands, it comes round.)
      if(stays){this.e.camera.getWorldDirection(this.bearing);this.chose=this.clock}
      const to=stays?null:this.ahead(p,a,told,strict)
      // Nowhere for it this moment: looked for again in a breath, not left for good.
      if(!stays&&!to)this.retry=this.clock+.6
      this.spot=to??(stays?null:undefined)
      this.stuck=0;this.nearest=Infinity;this.gained=this.clock
    }
    const spot=wants?this.spot:undefined
    if(spot){
      let sx=spot.x-a.x,sz=spot.y-a.z
      const left=hypot(sx,sz),going=left>.15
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
      const moved=this.waft(sx,sz,going?3.4:0,left,atan2(dx,dz),dt,round2?.[2]??clear)
      this.held(from,a,sx,sz,going&&left>.3,dt,!!round2&&straight(a,spot.x,spot.y,clear))
      // Shut out of it (or edging along something at a crawl): it gives that place up, and another is looked for in
      // a breath, on the visitor's other side first.
      if(going&&moved<dt*.15){
        if((this.stuck+=dt)>(round2?3:1.2)){
          const f=this.e.camera.getWorldDirection(this.gaze)
          this.flip=f.x*(spot.y-p.z)-f.z*(spot.x-p.x)>0?-1:1
          this.spot=undefined;this.retry=this.clock+.6;this.stuck=0
        }
      }
      else if(moved>1e-4)this.stuck=0
      // Kept moving for two and a half seconds without coming a third of a metre nearer: that place is given up too, the
      // visitor's other side first.
      if(left<this.nearest-.3){this.nearest=left;this.gained=this.clock}
      else if(going&&left>.3&&this.clock-this.gained>2.5&&this.spot===spot){
        const f=this.e.camera.getWorldDirection(this.gaze)
        this.flip=f.x*(spot.y-p.z)-f.z*(spot.x-p.x)>0?-1:1
        this.shunned.push(spot.clone());if(this.shunned.length>6)this.shunned.shift()
        this.spot=undefined;this.retry=this.clock+.3;this.stuck=0
      }
      // Come to its place with something to say, and still not seen from there for a second and a half: that place
      // is given up for another, and not chosen again while the visitor stays where they are.
      if(told&&!going&&!this.framed){
        if((this.unseenAt+=dt)>1.5){
          this.unseenAt=0;this.shunned.push(spot.clone());if(this.shunned.length>6)this.shunned.shift()
          this.spot=undefined;this.retry=this.clock+.3
        }
      }else this.unseenAt=0
      crumbs.length=0
      this.keep(dt)
      this.doing='spot'
      return this.step>.35?.14:this.up(p,a,gap)
    }
    const fore=(a.x-p.x)*way.x+(a.z-p.z)*way.y,unseen=this.unseen(a)
    // With something to say to somebody on the move, and before them already: it goes on before them along the gold,
    // off to the side it is on, and is there to turn round when the time comes.
    const line=this.leads&&moving&&fore>.5&&gap<16&&w.altitude<.3&&!w.rides.active?this.route?.():undefined
    let nearest=0,best=Infinity
    if(line)for(let k=0;k<line.length;k++){const d=hypot(line[k].x-p.x,line[k].z-p.z);if(d<best){best=d;nearest=k}}
    // (Only with the gold near enough to go before them along: off it, it comes round in front of them as for anything.)
    const leading=!!line&&line.length>2&&best<5
    if(leading){
      const near=nearest
      let end=line.length-1,i=0,run=0
      // Never into the arch the gold leaves by.
      for(let back=0;end>near&&back<2.4;end--)back+=hypot(line[end].x-line[end-1].x,line[end].z-line[end-1].z)
      for(i=near;i<end&&run<7;i++)run+=hypot(line[i+1].x-line[i].x,line[i+1].z-line[i].z)
      const q=line[i],o=line[max(0,i-1)],n=hypot(q.x-o.x,q.z-o.z)||1,ux=(q.x-o.x)/n,uz=(q.z-o.z)/n
      // (A narrow picture has not a metre to spare beside the gold.)
      const c=this.e.camera,side=((a.x-q.x)*uz-(a.z-q.z)*ux>0?1:-1)*min(1,2.3*Math.tan(c.fov*Math.PI/360)*c.aspect)
      let tx=q.x+uz*side-a.x,tz=q.z-ux*side-a.z
      if(!ground.fits(a.x+tx,a.z+tz,a.y)){tx=q.x-a.x;tz=q.z-a.z}
      // Further on already than it need be, it waits for them to come up.
      // (Going before somebody walking, the place it makes for goes on ahead as fast as they come.)
      const d=hypot(tx,tz),on=d>.3&&tx*way.x+tz*way.y>0
      this.waft(tx,tz,on?4.6:0,on?d+this.speed*1.5:0,atan2(dx,dz),dt,clear,unseen,this.speed+1)
      crumbs.length=0;this.stuck=0
      this.keep(dt)
      this.doing='leads'
      return this.step>.5?.14:this.up(p,a,gap)
    }
    // Its words are up and it is in their picture, near enough to be heard: it has stopped, and turned to them, until
    // they are past it. (Further off than that it does not stand and wait: it comes round, nearer.)
    if(this.speaking&&!this.leads&&live>0&&fore>.5&&this.framed&&kept){
      this.waft(0,0,0,0,atan2(dx,dz),dt,clear);crumbs.length=0
      this.keep(dt)
      this.doing='held'
      return this.up(p,a,gap)
    }
    // Something to say to somebody walking on, with it behind them or beside them: it comes round, past their shoulder
    // on the side it is on and well clear of their way, and on until it is a few steps in front of them, off the
    // gold, turned to them. (Then, where it goes before them, it goes before them along the gold, above.)
    // It walks where the visitor walked, so it never tries a wall the visitor went round.
    if(gap<2.1)crumbs.length=0
    else this.record(p)
    const round=(this.due!==''||this.speaking)&&moving&&!this.shut&&gap<16&&w.altitude<.3&&!w.rides.active&&(!this.coax||this.due!=='')
    const roundOk=(x:number,z:number)=>(this.fits(x,z)||ground.passes(x,z,a.y))&&hypot(x-p.x,z-p.z)>.6
    // (A long way behind, it catches up along their way first: round the shoulder is from a step or two back.)
    if(round&&(fore<.5||!this.leads||!leading)&&(fore>-2.6||gap<3)&&this.stuck<.4){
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
        const moved=this.waft(tx-a.x,tz-a.z,this.speed+1.3*d,d+this.speed*1.5,fore>2?atan2(dx,dz):atan2(way.x,way.y),dt,roundOk,unseen,this.speed+1.2)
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
    const up=a.y-w.floor(a.x,a.z)>.85,aloft=up||!w.rides.onCoaster&&!!crumbs[0]&&crumbs[0].y-w.floor(crumbs[0].x,crumbs[0].z)>.45
    // (And never into the visitor: come up behind somebody who has stopped, it stops behind them.)
    const near=(x:number,z:number)=>hypot(x-p.x,z-p.z)>.85||gap<.85
    const ok=aloft?(x:number,z:number)=>near(x,z)&&!w.blocked(x,a.y+1,z,true):(x:number,z:number)=>near(x,z)&&(this.fits(x,z)||ground.passes(x,z,a.y,this.door?.gate))
    // Looked for a few crumbs on, where the way there is clear: it does not trace every step of a straight walk.
    let k=0
    for(let i=min(2,crumbs.length-1);i>0;i--){
      const q=crumbs[i]
      if([.25,.5,.75,1].every(u=>ok(a.x+(q.x-a.x)*u,a.z+(q.z-a.z)*u))){k=i;break}
    }
    if(k)crumbs.splice(0,k)
    let tx=0,tz=0,want=0,left=0,chase:number|undefined
    const along=this.trail(a,p),behind=along-2.3-4*(1-live)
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
    // Getting nowhere behind them for a breath: the way round (`detour`).
    const q0=crumbs[0]??p,round2=!aloft&&live>0&&want>.3&&gap>=1.4&&!w.rides.active?this.detour(a,p,ok,(x,z)=>near(x,z)):undefined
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
    if(!aloft)this.keep(dt,1.7)
    this.doing='follow'
    return this.step>.35?.14:live>0?this.up(p,a,gap):bowed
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
    this.crumbs.length=0;this.spot=undefined;this.doing='coil'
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
    if(!this.road||this.clock-this.roadWhen>.4&&hypot(x0-this.roadAt.x,z0-this.roadAt.z)>1){this.road=ground.flood(x0,z0);this.roadAt.set(x0,0,z0);this.roadWhen=this.clock}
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
    if(!held&&!mode||live<=0){this.flank=0;return}
    const w=this.w!,ground=this.ground!,f=this.e.camera.getWorldDirection(this.gaze),n=hypot(f.x,f.z)||1
    const gx=p.x-a.x,gz=p.z-a.z,gap=hypot(gx,gz)||1
    // It keeps to the side it was already on, and to where the visitor is looking: a glance aside does not send it running.
    if(!this.flank){this.flank=f.x*(a.z-p.z)-f.z*(a.x-p.x)>0?1:-1;this.fore.set(f.x/n,f.z/n)}
    this.fore.set(damp(this.fore.x,f.x/n,2.2,dt),damp(this.fore.y,f.z/n,2.2,dt))
    let tx=a.x,tz=a.z,top=0
    if(mode==='left'){}
    else if(held&&bar){
      const ux=(p.x-bar.x)/(far||1),uz=(p.z-bar.z)/(far||1)
      tx=bar.x+ux*bar.r-uz*.9*this.flank;tz=bar.z+uz*bar.r+ux*.9*this.flank;top=gap>7?4.2:2.6
    }else{
      const {x:fx,y:fz}=this.fore
      tx=p.x+fx*2.5-fz*1.15*this.flank;tz=p.z+fz*2.5+fx*1.15*this.flank;top=3.4
    }
    const dx=tx-a.x,dz=tz-a.z,left=hypot(dx,dz),going=left>(this.step>.05?.1:held?.9:.3),now=off(a.x,a.z)
    // Never over the line, through the visitor, or onto floor that is not there. (Beside somebody walking, the place it
    // keeps goes on as fast as they do.)
    const moved=this.waft(dx,dz,going?top:0,left+(mode==='home'?this.speed*1.5:0),atan2(gx,gz),dt,
      (x,z)=>this.fits(x,z)&&hypot(x-p.x,z-p.z)>.8&&!(bar&&off(x,z)<bar.r-.02&&off(x,z)<now))
    // A tree in its way: it comes round to the visitor's other side. A doorway in its way: it can follow no further.
    if(going&&moved<1e-4){if(!ground.doorway(tx,tz)&&(this.stuck+=dt)>.6&&!held){this.flank=-this.flank;this.stuck=0}}
    else if(moved>1e-4)this.stuck=0
    this.crumbs.length=0;this.spot=undefined
    this.keep(dt)
    return this.step>.35?.14:this.up(p,a,gap)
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
