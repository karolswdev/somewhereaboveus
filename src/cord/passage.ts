import * as T from 'three'
import type {Engine} from '../engine'
import type {World,Gate} from '../world'
import type {Ticket} from './state'
import type {Strip} from './strip'
import type {Thread} from './thread'
import type {Below} from './below'
import type {Slate} from './slate'
import type {Listeners} from './listeners'
import {saidBack,passage} from './script'
import type {Album} from './recall'
import {archTo} from './ways'
import {crown} from './small'

// The last passage. Nothing is asked and nothing is timed. Ahead is an arch,
// and walking through it costs nothing but what stops short of it: the small
// one, which has followed all night, can come no nearer than a line a few
// metres from it, and there it says the one thing it has of the visitor's.
// That is staying. Behind is the cord, and walking back along it is work,
// most of a minute of it, and for as long as the visitor keeps at it the night
// rewinds: bars travel down the screen, the frame leans between them, and what
// the visitor said about their own life passes one line at a time, each over
// the room it was said in, with the tape all but held under the words and the
// small one walking beside them. Then the cord takes over. It turns them round
// and draws them out backward through the arch they came in by, and for eight
// seconds the rooms of the night pass over the one they are leaving, faster
// and faster, until the tape runs off the reel. The picture is the dream's to
// the last frame. Then black.
const {clamp,damp,lerp,smoothstep}=T.MathUtils
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
/** Seconds of walking back before the cord does the rest. */
const work=40
/** Said back: seconds before an answer is due that the small one gives its mind to the visitor, as it goes (it is seen to
 * turn from half a second after that, and has come round by the words); how long the tape is held for the words, and it
 * keeps its face to them; and the most an answer waits for that face. */
const heed=3,hushed=4.4,patience=1.5
/** Metres short of the arch they came in by that the walk back brings them, and no nearer until the cord takes them:
 * the small one goes before them, and there has to be floor for it there, a few steps off, to be seen whole. */
const berth=5.5
/** The last seconds of the walk, with nothing left to say back: in these they are brought on past it, to so many metres
 * from the arch, so that as they are turned round it is seen left standing in the room. */
const passing=9,door=1.6
/** Metres from the arch ahead at which the small one stops. */
const line=6.5
/** Staying: seconds over which a visitor walking into the small one's line is brought to rest; after their word has
 * been read, the breath before a step can count; and how long that fresh step toward the arch must be kept up. A step
 * is fresh once they have let go of the way they were walking for `loose` seconds. */
const rest=.6,ready=.8,step=.4,loose=.15
/** Metres from the small one, all told, that it is seen taking up the cord, and at the most; and back along the cord
 * from where the visitor lets go, at least and at most, that it takes it up (their walk eases on past that, `own/ease`
 * metres, and never so far that they end up further from it than `held`). */
const holdAt=3,held=3.2,fetchFrom=2.6,fetchTo=3,ease=3
/** Seconds: the cord held up and lit in its hands from when it starts to say so; the light running out of it; and
 * the visitor kept looking at it, dark, before they are turned back to the arch. */
const lit=3.2,drains=2.2,dark=.8
/** Metres: however fast they came, nobody is brought to rest nearer the arch than this. */
const nearest=line-2.5
/** The rooms that pass over the picture once the cord has them, and the seconds each is given: faster and faster,
 * and the one the night began in last. That one is held while the tape runs out. */
const homeward:[room:string,seconds:number][]=[['terrace',1.6],['park',1.35],['procession',1.1],['mall',2.05]]
/** Seconds of the room they are leaving before the first of those (they are turned round in `turned`, and then the
 * small one is seen left standing at the sill with nothing over it), the seconds the tape takes to run out at the
 * end, and how far into the arch they are drawn. */
const lead=2.95,turned=1.45,out=1.1,into=2.25
const total=lead+homeward.reduce((s,h)=>s+h[1],0)
const two=(n:number)=>String(n).padStart(2,'0')
const spot=new T.Vector3()
const ones=['','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen',
  'fifteen','sixteen','seventeen','eighteen','nineteen'],tens=['','','twenty','thirty','forty','fifty']
/** How long the visitor has really been away, the way the small one says it aloud (public/voice/small): to the
 * minute within the hour, then to the nearest hour it has words for, and past ten hours only that it was long. */
export function span(ms:number){
  const m=Math.max(1,Math.round(ms/60000)),h=m/60
  if(m<60)return m===1?'a minute':(m<20?ones[m]:tens[Math.floor(m/10)]+(m%10?'-'+ones[m%10]:''))+' minutes'
  if(h>=10)return 'a long time'
  const n=[1,1.5,2,3,4,5,6,8].reduce((a,b)=>Math.abs(b-h)<Math.abs(a-h)?b:a)
  return n===1?'an hour':n===1.5?'an hour and a half':ones[n]+' hours'
}

export class Passage{
  /** The visitor has this moment gone through the arch ahead. Whoever dresses the room they come out in reads it once. */
  landing=false
  private state:''|'open'|'home'|'woke'=''
  private effort=0
  private lines:{text:string,still:string}[]=[]
  // Brought to rest at the line: since when (-1 not), how far from the arch they may come, when their word had been
  // read (-1 not yet), the seconds they have not been pushing on, whether they let go since, and of a fresh push.
  private clock=0;private halt=-1;private edge=0;private read=-1;private idle=0;private freed=false;private push=0
  // The way the cord took them home, from where they stood to the arch: points, and the metres to each.
  private way:T.Vector3[]=[];private ways:number[]=[]
  private said=0
  // Seconds the answer that is due has waited for the small one to be seen, facing them.
  private late=0
  private named=false
  private t=0
  private rest=0
  // A key pressed in the last black once everything there is up, but before it has had its time.
  private asked=false
  // The title has been asked for: once is enough.
  private leaving=false
  private toned=0
  private gold?:T.Vector3
  private door?:Gate
  private room?:World
  private dir=new T.Vector3()
  // Where the cord took them from, and which way they were looking.
  private from=new T.Vector3()
  private turn=new T.Vector2()
  // The tape: whether the visitor is walking it back this frame, how fully it has taken (0..1), where its bars are,
  // and the seconds it is still held for something being said.
  private back=false
  private wind=0
  private spool=0
  private hush=0
  // One still of each room that will pass (by room), and of each answer (by '?' and its question), the ones waiting to, the one that is up, and the seconds before the next.
  private stills=new Map<string,T.Texture>()
  private reel:{still:string,life:number,peak:number}[]=[]
  private shown?:{age:number,life:number,peak:number,on:number}
  private wait=0
  // Gone on through: how long since the cord was let go, the room it was let go in, when the small one took it up,
  // when it spoke, and whether that has still to be said.
  private letting=-1;private there?:World;private gripped=-1;private spoke=-1;private owed=false;private hand=new T.Vector3()
  // And while that happens the visitor is shown it: seconds since letting go, when they were turned back to the arch,
  // whether they have been taken through it, the arch, the way they were going and looking, and who they look back at.
  private guide=-1;private onwardAt=-1;private went=false;private ahead?:Gate;private past=false;private facing=1
  private glide=new T.Vector3();private eye=new T.Vector2();private behind=new T.Vector3()
  /** Taken on through the arch ahead, once the cord has gone dark behind them (director.ts sends them). */
  onward?:(to:string)=>void
  constructor(private e:Engine,private night:{data:Ticket,save():void},private strip:Strip,private thread:Thread,
    private below:Below,private slate:Slate,private listeners:Listeners,private album:Album){
    album.figure=()=>{const actor=listeners.small;return actor&&{actor,camera:e.camera,glass:e.world.mirror?.position.y}}
  }
  /** '': no choice stands. 'open': it does. 'home': drawn out backward, the night running back. 'woke': the last black. */
  get phase(){return this.state}
  /** Set to '' from outside when Story Mode is left: the tape stops where it is and the picture is the dream's again. */
  set phase(p){
    this.state=p
    if(!p)this.still()
  }
  /** The visitor is carried: their own steps count for nothing. */
  get carries(){return this.state==='home'||this.state==='woke'}
  /** Let go, the visitor is turned to see it, and then taken on: their own steps wait. The room's hour slows. */
  get guides(){return this.guide>=0}
  /** Past the small one's line, after it has said their word, and while they are shown what they let go of: the room's hour slows. */
  get slows(){return this.guide>=0||this.state==='open'&&this.past}
  /** Their word has been said at the line, and read: the cord sends its bead home, and the small one looks after it. */
  get told(){return this.state==='open'&&this.read>=0}
  /** The maze stands and the choice has not been made tonight. */
  attach(w:World){
    const d=this.night.data,g=archTo(w,w.next)
    this.room=w
    this.gold=g&&new T.Vector3(g.x,g.y,g.z)
    this.ahead=g;this.guide=-1;this.past=false
    this.door=archTo(w,w.prev)
    this.state='open';this.effort=this.said=this.late=this.wind=this.hush=this.wait=0;this.back=this.named=false
    this.halt=this.read=-1;this.idle=this.push=0;this.freed=false
    // Only what they answered: two yeses and one plain no at the most (script.ts). A question left alone is not said
    // back. (A line there is no take of yet is read, at the same pace.)
    const said=saidBack(d.answers)
    this.lines=said.map(l=>({text:l.text,still:'?'+l.id}))
    // The small one can come no nearer the arch ahead than this.
    this.listeners.bar=g&&{x:g.x,z:g.z,r:line}
    // The way out is the night as the directory keeps it, one small still to a room. An answer comes back over what the
    // visitor was looking at when they were asked, where this browser saw it; else over the directory's still of the room.
    const dressed=(still:T.Texture)=>{
      still.colorSpace=T.SRGBColorSpace;still.generateMipmaps=false;still.minFilter=T.LinearFilter
      return still
    }
    const load=new T.TextureLoader(),atlas=(room:string)=>'/atlas/'+room+'.webp'
    const put=(key:string,url:string)=>{if(!this.stills.has(key))this.stills.set(key,dressed(load.load(url)))}
    for(const l of said){
      const seen=this.album.moment(l.id),key='?'+l.id
      if(!seen){put(key,atlas(l.room));continue}
      if(this.stills.has(key))continue
      const still=dressed(new T.CanvasTexture(seen))
      this.stills.set(key,still)
      // Handed to the card now, as the room is entered, not on the frame it first shows.
      this.e.renderer.initTexture(still)
    }
    for(const [room] of homeward)put(room,atlas(room))
  }
  /** The room is going. A choice not made is not held against anyone. */
  detach(){
    if(this.state==='open')this.phase=''
    this.listeners.fetch=undefined
    if(this.letting>=0&&this.gripped>=0)this.thread.hold(false)
    this.thread.drag=0;this.halt=-1
    this.listeners.bar=undefined;this.listeners.company=''
    this.room=undefined;this.guide=-1
  }
  /** Through the arch: the heart stops where it is, the cord parts, and nothing weighs anything. The gilding is left as it is. */
  stay(){
    const d=this.night.data
    this.phase='';this.thread.drag=0
    this.thread.part();this.below.heart(-1)
    this.landing=true
    d.ending='stayed'
    this.night.save()
  }
  /** Every frame of the maze while the choice stands. */
  frame(dt:number){
    if(this.state!=='open')return
    const {e,thread,strip,slate,listeners}=this,p=e.camera.position
    const v=e.velocity,own=Math.hypot(v.x,v.z),k=Math.min(1,this.effort/work)
    thread.home(this.dir)
    const along=own>.4?(v.x*this.dir.x+v.z*this.dir.z)/own:0
    if(along>.3){
      thread.rewind()
      // However near the arch is, it is forty seconds away: the cord gives only as fast as that.
      this.effort+=dt
      // (Never so slowly that the cord does not take it for a step back along it: route.ts `retract`.)
      const short=lerp(berth,door,smoothstep(this.effort,work-passing,work-3))
      const give=clamp((thread.paid-short)/Math.max(1,work-this.effort),.021,1.5)
      thread.drag=-Math.max(0,own*along-give)
      // The tape runs back only for as long as they walk it back. Standing still, the picture stands.
      this.back=true
    }else thread.drag=0
    // Standing, or walking on, the cord is drawn tight behind them. Walked back along, it has nothing to pull
    // against: it comes down under its own weight and they follow it home across the floor.
    thread.taut=along>.3?.18:1
    // The arch ahead is the warmest thing in the place, until the visitor has turned from it.
    const g=this.gold,near=g?Math.hypot(p.x-g.x,p.z-g.z):Infinity
    this.past=this.named&&near<line&&this.wind<.06
    strip.gild(g?(1-smoothstep(near,4,28))*(1-smoothstep(k,0,.25)):0)
    // The heart is loudest at the arch itself, and on the way home.
    this.below.heart(1+.5*Math.max(k,1-smoothstep(near,2.5,line+2)))
    // Walked home, the small one walks beside them where it can be seen, for as long as it can follow.
    // (And to the end of what it is saying, should they stop to hear it.)
    listeners.company=this.wind>.06||this.hush>0?'home':''
    this.clock+=dt
    // At the line the small one cannot cross the visitor is brought to rest beside it, the cord drawn tight behind
    // them, and it says the one thing it has of theirs (once). Walked well back from it, the next time is the same.
    if(this.halt>=0&&near>line+1.5){this.halt=-1;this.push=this.idle=0;this.freed=false}
    if(this.halt<0&&near<line&&listeners.small){this.halt=this.clock;this.edge=near;this.push=this.idle=0;this.freed=false}
    if(this.halt>=0){
      if(!this.named&&!slate.busy){
        this.named=true
        const name=this.night.data.word
        // Their own word is read, never heard.
        void slate.say(name?name+'.':passage.threshold,{hold:3,mute:!!name})
      }
      if(this.named&&this.read<0&&!slate.busy){this.read=this.clock;thread.beckon()}
      // Eased to a stop: whatever they gain on the arch is given less and less, and after `rest` seconds none.
      const give=1-smoothstep(this.clock-this.halt,0,rest)
      if(near<this.edge&&g){
        const r=Math.max(nearest,this.edge-(this.edge-near)*give),x=g.x+(p.x-g.x)*r/near,z=g.z+(p.z-g.z)*r/near
        if(!e.world.blocked(x,p.y,z)){p.x=x;p.z=z;this.edge=r}
      }
      // Staying is a fresh step: once the word has been read, and a breath after, they let go of the way they were
      // walking and push on toward the arch again. Holding on through all of it only stands them at the line, and
      // a step taken while the word is still up does not count.
      const toward=g&&own>.4?(v.x*(g.x-p.x)+v.z*(g.z-p.z))/(own*Math.max(near,1e-3)):0,pushing=toward>.5&&along<=.3
      const armed=this.read>=0&&this.clock-this.read>=ready
      this.idle=pushing?0:this.idle+dt
      if(armed&&this.idle>loose)this.freed=true
      this.push=pushing&&this.freed&&near<line?this.push+dt:0
      // Gone on past it, into the light of the arch: the cord is let go of there, and nothing weighs anything.
      if(this.push>=step&&this.wind<.06){this.let(p);return}
    }
    // Each answer comes back over the room it was given in, and the tape is held for it. The small one, walking beside
    // them, turns to them a little before, and keeps its face to them until it has been said and read. (It is begun
    // only while they walk: stopped, it waits for them, as the tape does.)
    const due=this.said<this.lines.length?work*(this.said+.5)/(this.lines.length+1):Infinity
    if(listeners.company&&(this.hush>0||this.effort>due-heed))listeners['flight'].regard()
    if(this.effort>=due&&this.back&&!slate.busy&&(this.meets()||(this.late+=dt)>=patience)){
      const answer=this.lines[this.said++]
      this.late=0
      this.reel.push({still:answer.still,life:4.7,peak:.6})
      this.hush=hushed
      void slate.say(answer.text,{hold:1.9})
    }
    // Not before the last of it has been said, and read.
    if(this.effort>=work&&this.said>=this.lines.length&&!slate.busy)this.take()
  }
  // It is seen, hood and breast, and its face is to them.
  private meets(){
    const l=this.listeners,a=l.small?.position,c=this.e.camera,p=c.position
    if(!a)return true
    const g=l['flight'],inside=(up:number)=>{
      const q=spot.set(a.x,a.y+up,a.z).project(c)
      return q.z<1&&Math.abs(q.x)<.88&&Math.abs(q.y)<.9
    }
    return Math.abs(wrap(Math.atan2(p.x-a.x,p.z-a.z)-g.yaw-g.ahead))<.5&&inside(crown)&&inside(.7)&&l['sight'](p,a.x,a.y+1,a.z)
  }
  // The visitor has let go. The small one goes back to the cord, on its own side of the line, and takes it up.
  private let(p:T.Vector3){
    const {thread,listeners}=this,g=this.gold!,at=new T.Vector3(),e=this.e,v=e.velocity,own=Math.min(3.55,Math.hypot(v.x,v.z))
    // Back along the cord the way they really came, on its own side of the line: as far as leaves it a few steps from
    // where their walk will ease out, seen whole, holding it.
    let s=clamp(holdAt-(own>.2?own:.8)/ease,fetchFrom,fetchTo)
    for(;s<fetchTo&&Math.hypot(thread.along(s,at).x-g.x,at.z-g.z)<line+.35;s+=.1);
    s=Math.min(s,fetchTo)
    thread.along(s,at)
    thread.part(true)
    listeners.fetch=at;listeners.cradle=false
    this.letting=0;this.gripped=this.spoke=-1;this.owed=!!listeners.small;this.there=this.room
    this.stay()
    // The walk eases out from the way they were going, and they are turned to look back.
    // (Eased out no further than leaves it `held` metres off, all told.)
    const run=Math.min(own>.2?own:.8,Math.max(0,held-s)*ease)
    if(own>.2)this.glide.set(v.x,0,v.z).setLength(run);else this.glide.set(g.x-p.x,0,g.z-p.z).setLength(run)
    this.eye.set(e.yaw,e.pitch)
    const small=listeners.small?.position
    if(small)this.behind.set(small.x,small.y+.5,small.z);else this.behind.set(at.x,p.y-1.2,at.z)
    this.halt=-1
    // Which side of the arch they let go on: the way in is from there, even once they are half through it.
    const a=this.ahead
    this.facing=a&&(p.x-a.x)*Math.sin(a.yaw)+(p.z-a.z)*Math.cos(a.yaw)<0?-1:1
    this.guide=0;this.onwardAt=-1;this.went=false
  }
  // It holds the cord a moment, says so, and it goes dark in its hands anyway. Whoever is through the arch before
  // that has the words on the other side of the wall.
  private holding(dt:number){
    const {listeners,thread,slate}=this,small=listeners.small,t=this.letting+=dt
    if(this.e.world!==this.there||!small){
      if(this.gripped>=0){thread.hold(false);this.gripped=-1}
      if(this.owed&&t>3.2){this.owed=false;this.letting=-1;void slate.say(passage.hold,{hold:2.6})}
      return
    }
    if(this.gripped<0&&listeners.fetched){
      this.gripped=t
      // Held, the cord is seen to be: its end is not faded into the hands, and it hangs toward the visitor, brighter.
      thread.hold(true)
    }
    if(this.gripped<0)return
    const a=small.position,yaw=small.rotation.y,k=t-this.gripped
    // Gathered against its chest, where the loop is seen against the robe as the light goes out of it. A little to
    // one side of its middle: the cord it took up runs straight back from it along the walk, so from where the visitor
    // was turned round to look, a cord held dead centre hangs behind its own robe and is not seen.
    thread.grip(this.hand.set(a.x+Math.sin(yaw)*.22+Math.cos(yaw)*.42,a.y+.9,a.z+Math.cos(yaw)*.22-Math.sin(yaw)*.42))
    if(this.spoke<0&&k>1.1&&!slate.busy){this.spoke=t;void slate.say(passage.hold,{hold:2.6})}
    const said=this.spoke<0?-1:t-this.spoke
    // Down at it in its hands, up to say it, and down again as the light goes out of it.
    listeners.cradle=this.spoke<0||said>2.6
    if(said>lit)thread.drain()
    if(said>1.8)this.owed=false
    if(said>lit+drains+dark+.2)this.unhold()
  }
  // Done with: the cord is let go of by the story too.
  private unhold(){
    this.letting=-1
    this.thread.hold(false)
  }
  // Let go: time slows, the walk eases, and the visitor is turned gently round to see the small one lift the cord,
  // say so, and the light run out of it in its hands. Then back round to the arch, and drawn on into its light.
  private lead(dt:number){
    const {e,listeners}=this,c=e.camera,p=c.position,a=this.ahead,w=e.world,t=this.guide+=dt
    if(w!==this.there||!a){this.guide=-1;return}
    const nx=this.facing*Math.sin(a.yaw),nz=this.facing*Math.cos(a.yaw)
    const small=listeners.small?.position,said=this.spoke>=0&&this.letting>=0?this.letting-this.spoke:-1
    // Back round once the light has gone out of it (or it never came for it, or too long has passed).
    if(this.onwardAt<0&&(this.spoke<0&&t>15||said>lit+drains+dark||!small&&t>3||this.letting<0&&this.spoke>=0))this.onwardAt=t
    const turning=this.onwardAt>=0
    // Their own way, slower and slower, never into the arch: a step or so, no more (at a walk, 1.2 m).
    const run=Math.exp(-ease*t)*dt,x=p.x+this.glide.x*run,z=p.z+this.glide.z*run
    if(!turning&&Math.hypot(x-a.x,z-a.z)>2.2&&!w.blocked(x,p.y,z)){p.x=x;p.z=z}
    if(small)this.behind.lerp(spot.set(small.x,small.y+.5,small.z),1-Math.exp(-dt*5))
    const b=this.behind,by=Math.atan2(p.x-b.x,p.z-b.z),bp=clamp(Math.atan2(b.y-p.y,Math.hypot(b.x-p.x,b.z-p.z)),-.5,.05)
    const back=turning?1-smoothstep(t,this.onwardAt,this.onwardAt+1.9):smoothstep(t,.4,2.6)
    // Ahead is their own look until they have been turned back to the arch, and then the light inside it.
    const tx=a.x-nx*3,tz=a.z-nz*3,fy=turning?Math.atan2(p.x-tx,p.z-tz):this.eye.x
    const fp=turning?clamp(Math.atan2(a.y+1.7-p.y,Math.hypot(tx-p.x,tz-p.z)),-.25,.15):this.eye.y
    e.yaw=fy+wrap(by-fy)*back;e.pitch=lerp(fp,bp,back)
    c.rotation.set(e.pitch,e.yaw,0)
    e.velocity.setScalar(0)
    // The arch is the warmest thing here: a little less so with their back to it, all of it as they go in.
    const into=turning?smoothstep(t,this.onwardAt+1.2,this.onwardAt+3.4):0
    this.strip.gild(Math.max(lerp(1,.6,back),into))
    if(!turning||t<this.onwardAt+1.2)return
    // In front of it first if they stood off to one side, then through it.
    const along=(p.x-a.x)*nx+(p.z-a.z)*nz,aside=(p.x-a.x)*nz-(p.z-a.z)*nx
    const fx=Math.abs(aside)>.6&&along>.8?a.x+nx*1.3:a.x-nx*1.5,fz=Math.abs(aside)>.6&&along>.8?a.z+nz*1.3:a.z-nz*1.5
    const d=Math.hypot(fx-p.x,fz-p.z)||1,step=Math.min(d,(.3+1.4*into)*dt)
    p.x+=(fx-p.x)/d*step;p.z+=(fz-p.z)/d*step
    if(!this.went&&along<.4&&Math.abs(aside)<a.width*.45){this.went=true;this.onward?.(a.target)}
  }
  // The cord takes over.
  private take(){
    const {e,slate}=this
    this.state='home';this.t=0
    // Nothing of the instruments is wanted on the way out: the same quiet the unattended tour keeps.
    document.body.classList.add('drift-quiet')
    this.strip.gild(0);this.thread.taut=1;this.thread.drag=0
    // From here the picture is no one room's. The counter goes, and stays gone.
    slate.room('')
    // The small one can follow no further.
    this.listeners.company='left'
    this.from.copy(e.camera.position);this.turn.set(e.yaw,e.pitch)
    this.trace()
    this.reel=homeward.map(([room,life])=>({still:room,life,peak:.92}))
    this.shown=undefined;this.wait=lead
    void slate.say(passage.gone.replace('{span}',span(this.night.data.awayMs)),{hold:2.6})
  }
  // The way out is the way the cord lies: from where they stand, back along it to the arch they came in by, and on
  // into the arch. Read once, as the cord takes them.
  private trace(){
    const d=this.door,from=this.from,way=this.way,ways=this.ways
    way.length=ways.length=0
    if(!d)return
    const side=(from.x-d.x)*Math.sin(d.yaw)+(from.z-d.z)*Math.cos(d.yaw)>=0?1:-1,nx=side*Math.sin(d.yaw),nz=side*Math.cos(d.yaw)
    const add=(x:number,z:number)=>{
      const b=way[way.length-1],gap=b?Math.hypot(x-b.x,z-b.z):0
      if(b&&gap<.05)return
      ways.push((ways[ways.length-1]??0)+gap);way.push(new T.Vector3(x,0,z))
    }
    add(from.x,from.z)
    const q=new T.Vector3(),far=this.thread.paid+6
    // Until it reaches the face of the arch.
    for(let s=.5;s<far;s+=.5){
      this.thread.along(s,q)
      if((q.x-d.x)*nx+(q.z-d.z)*nz<.4)break
      add(q.x,q.z)
    }
    add(d.x+nx*.4,d.z+nz*.4);add(d.x-nx*into,d.z-nz*into)
  }
  // It has them by the hip: it turns them round and draws them out backward through the arch they came in by, along
  // the cord, eyes still on the room as it goes and on whoever is left standing in it, and the room falls away.
  private carry(){
    const {e}=this,c=e.camera,d=this.door,w=e.world,t=this.t,from=this.from,way=this.way,ways=this.ways
    // Taken somewhere else on the way (a bracket key, the Atlas): the tape runs out wherever they are.
    if(!d||w!==this.room||way.length<2)return
    const side=(from.x-d.x)*Math.sin(d.yaw)+(from.z-d.z)*Math.cos(d.yaw)>=0?1:-1,nx=side*Math.sin(d.yaw),nz=side*Math.cos(d.yaw)
    const go=.74*smoothstep(t,0,3.3)+.26*smoothstep(t,2.4,total),m=go*ways[ways.length-1]
    let i=1
    while(i<ways.length-1&&ways[i]<m)i++
    const a=way[i-1],b=way[i],k=clamp((m-ways[i-1])/Math.max(1e-6,ways[i]-ways[i-1]),0,1)
    c.position.set(lerp(a.x,b.x,k),lerp(from.y,d.y+1.67,smoothstep(t,0,1.7)),lerp(a.z,b.z,k))
    // Down the room, and a little toward the small one if it is standing there.
    const small=this.listeners.small?.position,near=small&&Math.hypot(small.x-d.x,small.z-d.z)<9?c.aspect<.8?.94:.72:0
    const ax=lerp(d.x+nx*16,small?.x??0,near),az=lerp(d.z+nz*16,small?.z??0,near),turn=smoothstep(t,.1,turned)
    // Down at it while it is close, so that it is seen whole; level again as the room draws away.
    const down=small&&near?clamp(Math.atan2(small.y+.8-c.position.y,Math.hypot(small.x-c.position.x,small.z-c.position.z)),-.5,-.13):-.13
    e.yaw=this.turn.x+wrap(Math.atan2(c.position.x-ax,c.position.z-az)-this.turn.x)*turn
    e.pitch=lerp(this.turn.y,lerp(-.13,down,.85),turn)
    c.rotation.set(e.pitch,e.yaw,0)
    e.velocity.setScalar(0)
    w.lens=15*smoothstep(t,1.4,total)**2
  }
  private wake(){
    const d=this.night.data,now=new Date()
    this.state='woke';this.rest=0;this.asked=false;this.toned=1.2
    d.ending='returned'
    this.night.save()
    // The tape stops. What is left is the room the visitor is sitting in.
    this.slate.dark(true)
    this.below.hush();this.below.heart(-1);this.below.clunk()
    this.still()
    this.slate.wake(two(now.getHours())+':'+two(now.getMinutes()),d.word||null)
    // The title they wake to is the room the night began in.
    const url=new URL(location.href)
    url.searchParams.set('scene','mall')
    history.replaceState(history.state,'',url)
    for(const name of ['keydown','pointerdown'] as const)window.addEventListener(name,this.up,{capture:true})
  }
  // The tape is let go of: no bars, nothing exposed over the picture, the lens as it was, and the stills handed back.
  private still(){
    const u=this.e.deck.film.u
    u.rewind.value=u.expose.value=u.wound.value=this.wind=this.hush=this.wait=0
    u.reel.value=null
    this.back=false;this.reel=[];this.shown=undefined
    if(this.room)this.room.lens=0
    this.listeners.company=''
    if(this.state!=='woke'){
      document.body.classList.remove('drift-quiet')
      for(const name of ['keydown','pointerdown'] as const)window.removeEventListener(name,this.up,{capture:true})
    }
    for(const still of this.stills.values())still.dispose()
    this.stills.clear()
  }
  // Nothing more happens here, and no key is the room's any more: not the Atlas, not a still of what is behind the
  // black. A panel a pad has opened keeps its own. When they are ready, any key is the title again.
  private up=(event:Event)=>{
    if(this.state!=='woke'||document.querySelector('dialog[open]'))return
    event.stopPropagation()
    this.rouse(event instanceof KeyboardEvent&&event.repeat)
  }
  /** The title again, once the last black has had its time (17 s). Asked for a little sooner, with the last word up
   * already (14 s, WAKE in slate.ts), it is kept and done then: nobody is left pressing at a black that does not
   * answer (a key only still held down from the walk is not asking). Called for a hand with no key to press too (a
   * pad's pulse). */
  rouse(held=false){
    if(held||this.state!=='woke'||this.rest<14)return
    if(this.rest>=17)this.finish()
    else this.asked=true
  }
  // The title, by a new page. A press kept from before and another on the same frame are one going.
  private finish(){
    this.asked=false
    if(this.leaving)return
    this.leaving=true
    // (Stopped before it went, it can be asked for again.)
    setTimeout(()=>{this.leaving=false},3000)
    location.reload()
  }
  /** Every frame the visitor is in a room (not behind a panel): the cord let go of, held, going dark, and the visitor
   * shown it, all on the cord's own clock. */
  after(dt:number){
    if(this.letting>=0)this.holding(dt)
    if(this.guide>=0)this.lead(dt)
  }
  /** Story Mode is left, the night started over or another ticket put in its place: nothing of a hold is carried on. */
  cancel(){
    if(this.letting>=0&&this.gripped>=0)this.thread.hold(false)
    this.letting=this.guide=this.gripped=this.spoke=-1;this.owed=false;this.there=undefined;this.listeners.fetch=undefined
  }
  /** Every frame, whatever else is going on: the tape and the last black keep their own time, behind a panel too. */
  always(dt:number){
    if(this.state==='woke'){
      this.rest+=dt
      if(this.asked&&this.rest>=17&&!document.querySelector('dialog[open]')){this.finish();return}
      // Room tone under the black, with the dream shut off behind it.
      if(this.rest>this.toned){this.toned=this.rest+50;this.below.leak('room',52,.8,0)}
      return
    }
    if(!this.state)return
    const u=this.e.deck.film.u,home=this.state==='home',running=home||this.back,k=Math.min(1,this.effort/work)
    this.back=false
    let fast=0,last=0
    if(home){
      this.t+=dt
      fast=smoothstep(this.t,0,total-out);last=smoothstep(this.t,total-out,total)
      this.carry()
      // The instruments stay down the whole way, and the heart is as loud as it gets.
      document.body.classList.add('drift-quiet')
      this.slate.stir()
      this.below.heart(1.5)
    }
    // While something is being said back the tape is all but held: the words are read over a picture that keeps still.
    this.hush=Math.max(0,this.hush-dt)
    const calm=home?0:smoothstep(this.hush,0,.9)
    this.wind=running?damp(this.wind,1,home?2.6:1.9,dt):this.wind<.004?0:damp(this.wind,0,2.6,dt)
    // Walked back, it is slow and faint at first. Once the cord has them it only gathers, and then runs off the reel.
    this.spool+=dt*this.wind*(1-.86*calm)*(.14+.26*k+2.9*fast*fast)
    u.spool.value=this.spool
    u.rewind.value=this.wind*(.26+.3*k+.44*fast)*(1-.62*calm)+last
    this.expose(dt,u)
    if(home&&this.t>=total)this.wake()
  }
  // One earlier room at a time comes up over the picture. Walked back, it comes slowly and goes. Drawn out, each
  // cuts in over the last, and the last of them is held until the tape has run out.
  private expose(dt:number,u:Engine['deck']['film']['u']){
    let s=this.shown
    const home=this.state==='home'
    if(!s){
      if(this.wait>0){this.wait-=dt;u.expose.value=0;return}
      const next=this.reel.shift(),still=next&&this.stills.get(next.still)
      if(!next){u.expose.value=0;return}
      s=this.shown={age:0,life:next.life,peak:still?.image?next.peak:0,on:0}
      if(still)u.reel.value=still
    }
    s.age+=dt
    // (Once it is up it stays for the words, though they stop to read them and the tape stops with them.)
    s.on=home?this.wind:Math.max(s.on,this.wind)
    const x=s.age/s.life,held=home&&!this.reel.length,flicker=.88+.12*Math.sin(this.spool*41)*Math.sin(this.spool*17.3)
    u.expose.value=s.peak*smoothstep(x,0,home?.13:.24)*(held?1:1-smoothstep(x,home?.87:.64,1))*flicker*s.on
    u.wound.value=Math.min(x,1)
    if(x>=1&&!held)this.shown=undefined
  }
}
