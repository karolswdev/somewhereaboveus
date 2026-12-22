import * as T from 'three'
import type {World} from '../world'
import type {Story} from './director'
import {word,stands,route,beatOf,type Ask,type Answer,type Beat,type Verb} from './script'
import {archTo} from './ways'
import {nigh,clearance,type Due} from './listeners'

// What the small one says and asks in the room the night has reached. A room
// is taken in order: its line, the thing only a body can do there (or the
// first pulse), its question, and the earlier room it brings back. Every step
// that is missing is passed over, but a question is not: it is asked again
// until it is answered, less and less often, and while it is not the arch to
// the next room does not take them (hold.ts). Only their own pulse is an
// answer: nothing the small one shows them, and no silence, is ever counted.
export type Device='keys'|'touch'|'pad'
/** What a control is known by. Shown to someone who has never used it: the pulse early (with its one word), the rest
 * after a long wait. A finger gets a gesture instead. */
export const letters:Record<'pulse'|'rise'|'slow',Record<Device,string>>={
  pulse:{keys:'E',touch:'double-tap',pad:'X'},rise:{keys:'L',touch:'',pad:'LB'},slow:{keys:'T',touch:'',pad:'A'}}
/** Seconds: in a room before its line; waiting before a letter; before a verb is no longer waited for;
 * (How long a question stands is `stands`, script.ts.) */
export const patience=40
const settle=4.5,enough=16
/** Seconds a room where a pulse matters is given before someone who has never given one is shown how. Until then the small
 * one asks for it without a word (listeners.ts). */
const letter=20
/** The first thing it ever says is said nearer than anything else (`nigh`, listeners.ts), once it has looked a second
 * at their cord (`gazed`, seconds). */
const gazed=1
/** Seconds the small one is to have been in the picture, near enough, turned to them and not going out of it, before it asks anything:
 * a question is not opened on somebody's glance as they turn; and how fast (rad/s) the visitor may be looking round
 * for that to count. */
const steadied=.4,turningRound=1.4
/** Right beside them (nearer than `beside` metres, and not because that is where it has come to be seen), or still behind them where they have only glanced back at it, it
 * waits longer: to ask, it comes round to where they are looking. */
const beside=2.4,lingered=1.5
/** Seconds a question stands once it has been left alone before (the first time, `stands`), and a lesson; then the quiet
 * spell before it is asked again, longer each time. */
const again=32,lesson=60,spells=[16,32,60,100]
/** Seconds into a question that the small one first shows how it is answered, its head and the keys together: a lesson, at
 * once it has been read, or sooner once they have it wrong; any other only where it was left alone before or holds them
 * at the arch. And the seconds until it is shown again: a lesson, longer each time; any other, `seldom`. */
const shown=2.3,sooner=1.3,reminds=6,reshown=[8,13,20,30],seldom=24
/** Its nod and its face turned away, for the keys: seconds until the first goes down (with its own small sound), and
 * between the two. Between the nod and the turn, where both are shown. */
const taps=.13,apart=.32,between=2.7
/** Seconds after a pulse by which what it brought has come, stood and gone (strip.ts): a lesson is not begun over it. */
const passed=3.9
/** Seconds into a question before a pulse is an answer to it and not one that was already on its way. */
const early=.45
/** Seconds within which a second pulse makes it a no. A finger gives two taps to a pulse, and is given longer. */
const pauses:Record<Device,number>={keys:1.2,pad:1.2,touch:1.7}
/** Held at the arch: seconds before what holds them is asked whether or not the small one has been able to come round,
 * and before the room's first line is let go of for it. */
const forced=5.5,passes=8
/** The two teaching questions at the Processional Way are asked, and the no is shown, from no further than `taught`
 * metres and with no resident near the line from the visitor to it (`clearance`, listeners.ts): this is where yes and
 * no are learnt, and it has to read the first time. After `fussy` seconds of waiting it may be as far as `further`;
 * nobody is ever let stand in the way of it. */
const taught=3.8,further=4.2,fussy=12
/** Vesper Falls: seconds after the bicycle and its bell have come through that its line may be said. */
const rang=1.6
/** The World Disc: seconds the room below is looked at, once it can be made out, before it is asked about; seconds
 * left after a pulse given down to it for what answers to play; and seconds over the edge after which it is asked
 * anyway, once the room has come near. */
const watch=5,stirs=3,longest=40
/** The pulse in the first minute: seconds after the Skymall has opened before it is shown to someone who has not stood
 * near the hoods yet, and how near that is; and seconds into the Processional Way before it is shown again. */
const bloom=12,hoods=5.5,leads=8

/** What a room can want an answer to. */
type Wanted='ask'|'teach'|'no'

export class Scene{
  /** Organ notes played and bubbles burst since the room was built. */
  notes=0;popped=0
  private mark=0
  /** A question standing. `kind`: one of the nine ('ask'), the yes being taught ('teach'), or the no ('no'). `demos`: how
   * often its answer has been shown, `next`: when it is next. `turn`: both are being shown, and the no is due then. */
  private q?:{ask:Ask,kind:Wanted,at:T.Vector3,since:number,knocks:number,last:number,demos:number,next:number,turn:number}
  /** An answer has been given. The small one gives it back first (listeners.ts), and then, `at`, says its line: or
   * asks again, where what it was teaching was not yet taken. Anything it says waits until it is seen saying it.
   * `stay`: the room's stage is not done with yet. */
  private reply?:{at:number,text:string,again?:Ask,stay?:boolean,from?:T.Vector3}
  /** When what was left alone may be asked again; and since when they have been held at the arch for it. */
  private quiet=0;private held=0
  /** They have this moment walked off from a question for the first time, out of the small one's sight, and its answer to
   * silence has not been said (director.ts, the Violet Rift). Read once. */
  unsaid=false
  /** Seconds the small one has been steadily in the picture and near; and which way the visitor was looking. */
  private steady=0;private look=new T.Vector3();private was=new T.Vector3()
  /** The visitor's word has been said at the line in the maze, and the small one has looked the way home. */
  private homed=false
  /** When the last pulse was given; and how long the small one has been looking at the visitor's cord before the first
   * thing it ever says. */
  private knocked=-9;private gazing=0
  private rode=false;private rose=false;private did=false;private hinted=false;private wording=false
  /** When the small one was first wanted in sight for what comes next (0: it is not), and whether the pulse's letter is up. */
  private wanted=0;private lettered=false
  /** Seconds the Skymall has been open to the visitor. */
  private opened=0
  constructor(private s:Story){}
  /** A question stands, or the one word is being typed. */
  get asking(){return !!this.q||!!this.reply||this.wording}
  /** The night has been left standing at a question, and the visitor is in the room after it (sent there: no arch lets them
   * by). It is asked there. */
  get away(){const s=this.s,w=s.w;return !!w&&!s.here&&!s.data.ending&&route[s.data.at+1]===w.id&&!!this.open}
  /** The beat the night has reached, whichever room they are in. */
  get beat():Beat|undefined{return this.away?beatOf[route[this.s.data.at]]:this.s.beat}
  /** What the room the night has reached still wants an answer to, asked yet or not: its question, or one of the two lessons.
   * Nothing once it has its answer. While there is any, the arch to the next room does not take them. */
  get open():Wanted|undefined{
    const d=this.s.data,b=beatOf[route[d.at]]
    if(d.ending||d.stage>2)return
    if(b.ask&&!d.answers[b.ask.id])return 'ask'
    if(b.teach&&!d.known.includes('yes'))return 'teach'
    if(b.teachNo&&!d.known.includes('no'))return 'no'
  }
  /** The way on is held for it, for somebody in this room. */
  get holds(){return (this.s.here||this.away)&&!!this.s.listeners.small&&!!this.open}
  private key(kind:Wanted){return kind==='ask'?this.beat!.ask!.id:kind}
  /** It is time to ask what is open: not in the quiet after it was left alone, unless they have come to the arch. */
  private get time(){return this.s.clock>=this.quiet||this.s.hold.near}
  /** The small one has something to say and is coming round to say it. */
  get calling(){return this.wanted>0}
  /** The small one has something to say in this room that waits on nothing the visitor does. */
  get pending(){
    const s=this.s,d=s.data,beat=this.beat
    if(!beat||!s.here&&!this.away||this.q||s.slate.busy||s.passage.phase)return false
    return d.stage===0?!!beat.line:d.stage===2||this.pressing?!!this.open&&this.time:d.stage===3&&!!beat.recall&&!d.recalls.includes(beat.recall.room)
  }
  /** What the current stage will have the small one say next, read without changing anything: '' when nothing
   * is coming (or a question already stands), 'line' for a line, 'ask' for a question, 'recall' for an earlier room.
   * Listeners comes round in front of a walking visitor for it (stream A); scene.ts keeps it true (stream C). */
  get due():Due{
    const s=this.s,d=s.data,beat=this.beat,w=s.w
    if(!beat||!w||!s.here&&!this.away||s.passage.phase||w.id==='disc'&&s.here||this.q||this.wording)return ''
    if(this.reply)return this.reply.again?'ask':this.reply.text?'line':''
    switch(this.pressing&&d.stage?2:d.stage){
      case 0:return beat.line?'line':''
      case 1:return beat.after&&(beat.verb?this.done(beat.verb,w):this.pulsed(w))?'line':''
      case 2:return this.open&&this.time?'ask':''
      case 3:return beat.recall&&!d.recalls.includes(beat.recall.room)?'recall':''
    }
    return ''
  }
  /** On their way out with the question of the room still unasked: whatever comes before it here is passed over. */
  private get pressing(){return this.holds&&this.s.data.stage<2&&this.s.hold.near}
  /** A room has been built. */
  enter(){
    this.notes=this.popped=this.mark=this.wanted=0
    this.q=this.reply=undefined;this.quiet=this.held=0;this.unsaid=false
    this.steady=0;this.homed=false
    this.rode=this.rose=this.did=this.hinted=this.wording=this.lettered=false
    // A lesson not taken is still to be given, however far the ticket says this room had got.
    const d=this.s.data
    if(this.s.here&&d.stage>2&&this.s.beat?.teach&&!(d.known.includes('yes')&&d.known.includes('no')))d.stage=2
    this.knocked=-9;this.opened=this.gazing=0
  }
  /** A pulse while a question stands is part of its answer. */
  knock(){
    const s=this.s,kind=this.open
    this.knocked=s.clock
    // At the arch, and it is between askings: whoever knows what they were asked may simply answer.
    if(!this.q&&!this.reply&&kind&&this.holds&&s.hold.taut&&this.key(kind) in s.data.open&&!s.slate.busy){this.put(kind);this.q!.since-=2*early}
    const q=this.q
    if(q&&s.clock-q.since>=early){q.knocks++;q.last=s.clock;s.slate.pressed(q.knocks)}
    return !!q||!!this.reply
  }
  frame(dt:number,w:World,p:T.Vector3){
    const s=this.s,d=s.data,beat=this.beat!,slate=s.slate
    this.unsaid=false
    this.held=this.holds&&s.hold.taut?this.held+dt:0
    if(w.rides.active)this.rode=true
    // Sea of Pyramids: hold still long enough and the room leaks by itself.
    if(s.here&&beat.verb==='hold'&&s.still>8&&!this.did){this.did=true;s.leak(3.2,.8)}
    if(s.veiled)this.did=true
    // Someone who has never given a pulse is shown how, with its one word, until they first do: in the Skymall once
    // the picture has opened, as they first stand near the hoods or after a while; at the Processional Way again,
    // a few seconds in; after that, after a wait in any room, or sooner while a question stands that cannot be
    // answered without it. Never in the rooms between, and never again once it has been given.
    if(!d.ending&&!d.known.includes('pulse')){
      if(s.bloomed)this.opened+=dt
      if(!this.lettered&&s.here&&!this.q&&this.unknown(w,p)){this.lettered=true;slate.hint(letters.pulse[s.device()],'pulse')}
    }else this.lettered=false
    this.answer(dt,p)
    s.tool=''
    this.heedful(dt,w)
    // What it was given back is given back first; then its line, or the question again: where it can be seen saying it.
    const r=this.reply
    // Nothing that was waiting to be said once nobody stayed for it is said after they have walked off.
    if(r?.from&&r.text&&p.distanceTo(r.from)>11&&!this.seen())r.text=''
    // (Asked only once the slate is clear: the words come up on this frame, not a breath after it was seen.)
    if(r&&s.clock>=r.at&&(!r.text&&!r.again||slate.ready)&&(r.again?this.shows()&&s.listeners.attending||this.held>forced:!r.text||this.seen()||r.stay&&this.held>forced)){
      this.reply=undefined;this.wanted=0
      if(r.again){this.put(r.again.id as Wanted);this.q!.next=s.clock+sooner}
      else{
        if(r.text)void slate.say(r.text)
        if(r.stay)this.mark=s.clock
        else this.step()
      }
    }
    if(this.reply)return
    if(!s.here&&!this.away||s.passage.phase)return
    if(w.id==='disc'&&s.here){this.edge(w);return}
    // (Nor in the breath after the last words: a line put up then would wait it out, and they may have turned from it.)
    if(!slate.ready||this.q||s.album.showing)return
    // Come to the arch before the room's own order had got to its question: that is asked now. (The first thing it ever says
    // is waited for a while even there.)
    if(this.pressing&&(d.stage||!beat.line||this.held>passes)){while(d.stage<2)this.step()}
    switch(d.stage){
      case 0:
        if(beat.line){
          // Not in the doorway. And the first thing it ever says, it says close, once it has looked at their cord.
          if(s.age<(s.hold.near?1:Math.max(settle,this.lead(w)))||!(w.id==='procession'?this.gaze(dt):this.seen()))return
          this.wanted=0
          void slate.say(beat.line)
        }
        return this.step()
      case 1:{
        const v=beat.verb,need=v==='rise'||v==='slow'?v:!v&&beat.after?'pulse':undefined,waited=s.clock-this.mark
        s.tool=v==='rise'?'Levitate':v==='slow'?'Dream Time':''
        if(v?this.done(v,w):!beat.after||this.pulsed(w)){
          // Said once it is done, as soon as the small one can be seen saying it. (At Vesper Falls, once the bell has rung.)
          if(beat.after&&(s.age<this.lead(w)||w.id==='citadel'&&s.clock-s.leaked<rang||!this.seen()))return
          this.wanted=0
          if(beat.after)void slate.say(beat.after)
          if(this.hinted)slate.hint('')
          return this.step()
        }
        if(need&&!this.hinted&&!this.lettered&&waited>patience&&!d.known.includes(need)){this.hinted=true;slate.hint(letters[need][s.device()],need==='pulse'?'pulse':'')}
        else if(need&&this.hinted&&d.known.includes(need))slate.hint('')
        // Nobody is kept from the rest of the room by it.
        if(v&&(beat.ask||beat.recall)&&waited>enough)this.step()
        return
      }
      case 2:{
        // The Processional Way: once the older recording has been through and gone, the small one asks something the
        // visitor can see for themselves, and nods with the one key: that is how yes is learnt. Then something they can
        // see is not so, and its face turns away with two. Neither is ever said back, and neither is done with until the
        // visitor has given it themselves. Anywhere else, the room's question.
        const kind=this.open
        if(!kind)return this.step()
        if(!this.time)return
        const near=s.hold.near,first=!(this.key(kind) in d.open)
        // (Nobody waits on the older recording who has seen it, or stands about, or is on their way out.)
        if(kind!=='ask'&&s.clock-this.knocked<=passed&&!near||kind!=='ask'&&first&&!near&&!d.leaks.includes(w.id)&&s.clock-this.mark<enough)return
        // Not in the doorway: the room is seen first, and the small one is looked at when it asks. A breath is
        // left after whatever was said or done before it. The wait is only the earliest it can come.
        // (And it has been in their picture a moment, not caught in it as they turn.)
        if(this.held<forced&&(s.clock-this.mark<(this.mark>1?near?1:2.5:0)||s.age<this.lead(w)||!(kind==='ask'?this.seen():this.shows())||
          this.steady<(kind==='ask'&&(!s.listeners.round||s.listeners.off<beside&&s.listeners.doing!=='spot')?lingered:steadied)))return
        this.put(kind)
        return
      }
      case 3:{
        const r=beat.recall
        if(r&&!d.recalls.includes(r.room)){
          if(s.clock-this.mark<3||s.age<this.lead(w)||!this.seen())return
          this.wanted=0
          // An earlier room over this one, and the one line that changes it.
          s.album.show(r.room)
          void slate.say(r.then,{hold:5.5})
          d.recalls.push(r.room)
        }
        return this.step()
      }
    }
  }
  // When the pulse is shown, in the room the night has reached.
  private unknown(w:World,p:T.Vector3){
    const s=this.s,at=s.data.at
    if(at===0)return w.id==='mall'&&s.bloomed&&(this.opened>bloom||w.actors.some(({position:a,userData:u})=>!u.walking&&
      Math.hypot(a.x-p.x,a.z-p.z)<hoods&&Math.abs(a.y-p.y)<4))
    if(at<7)return false
    if(at===7)return s.age>leads
    return s.age>letter
  }
  // The question goes up, and is open from now on, whatever becomes of them: until they answer it.
  private put(kind:Wanted){
    const s=this.s,b=this.beat!,d=s.data
    const ask=kind==='ask'?b.ask!:{id:kind,q:kind==='teach'?b.teach!:b.teachNo!,yes:'',no:'',none:'',held:['','']} as Ask,key=this.key(kind)
    const before=d.open[key]
    this.wanted=0
    this.q={ask,kind,at:s.e.camera.position.clone(),since:s.clock,knocks:0,last:0,demos:0,turn:0,
      // Shown at once where it is being taught; where it was asked before, once they have had time; else only at the arch.
      next:s.clock+(kind!=='ask'?shown:reminds)}
    if(before===undefined){d.open[key]=0;s.save()}
    if(this.lettered||kind!=='ask'){this.lettered=false;s.slate.hint('')}
    s.slate.ask(ask.q);s.listeners.hold()
  }
  private step(){
    this.s.data.stage++
    this.mark=this.s.clock;this.wanted=0
    this.s.save()
  }
  // It comes round to where the visitor is looking before it says a thing (listeners.ts), and it is waited for for as
  // long as that takes: it is whole in their picture, turned to them, in the room, and near enough, wherever it really is
  // (`Listeners.speakable`, the one test of that). Never out of frame, and never on a timer. Where it is not in the
  // room at all, nothing is said.
  private seen(most?:number){
    this.wanted||=this.s.clock
    return this.s.listeners.speakable(most)&&this.s.listeners.attending
  }
  // The teaching beats: seen, near, and with nobody standing in the way of it or beside it.
  private shows(){
    this.wanted||=this.s.clock
    return this.s.listeners.speakable(this.limit,clearance)
  }
  private get limit(){return this.wanted&&this.s.clock-this.wanted>fussy?further:taught}
  // Kept every frame: how long the small one has been steadily in the picture; how near a teaching beat wants it; and,
  // in the maze, the moment after the visitor's word has been said, when it looks the way home.
  private heedful(dt:number,w:World){
    const s=this.s,l=s.listeners,look=s.e.camera.getWorldDirection(this.look)
    const round=dt>0?Math.acos(T.MathUtils.clamp(look.dot(this.was),-1,1))/dt:0
    this.was.copy(look)
    this.steady=round<turningRound&&l.speakable()&&l.faced&&l.attending?this.steady+dt:0
    l.teach=this.beat?.teach&&(this.q||this.reply||this.open&&this.due==='ask'&&!s.slate.busy)?this.limit:0
    if(w.id==='maze'&&!this.homed&&s.passage.told&&!s.passage.guides){
      this.homed=true
      l.homeward(s.thread.home(this.look))
    }
  }
  // How it is answered, shown while it waits: its head dips and one key goes down, or its face turns away and two do. A lesson
  // shows the one it is about; anything else both, a yes and then a no, so that neither is asked for. Begun only where it can
  // be seen, and let go of the moment they answer. Nothing it shows is ever an answer.
  private show(){
    const s=this.s,q=this.q!,l=s.listeners,key=letters.pulse[s.device()]
    if(q.knocks)return
    if(q.turn){
      if(s.clock<q.turn)return
      q.turn=0
      l.mirror(2);this.sound(2);s.slate.answer(key,'pulse',2,taps,apart,2.4)
      return
    }
    if(s.clock<q.next||q.kind==='ask'&&!s.data.open[q.ask.id]&&!s.hold.taut)return
    // (Where it cannot come to be seen, the keys at least are.)
    const seen=q.kind==='ask'?l.speakable()&&l.attending:l.speakable(this.limit)&&l.attending
    if(!seen&&s.clock<q.next+4)return
    q.next=s.clock+(q.kind==='ask'?seldom:reshown[Math.min(q.demos++,reshown.length-1)])
    const n=q.kind==='no'?2:1
    l.mirror(n);this.sound(n)
    // (A lesson's keys stay up until it is taken.)
    s.slate.answer(key,'pulse',n,n===1?.35:taps,apart,q.kind==='ask'?2.2:0)
    if(q.kind==='ask')q.turn=s.clock+between
  }
  // Its small sound, with the room drawn back a little so that it is heard.
  private sound(n:1|2){const b=this.s.below;b.under(.55,n===1?.9:1.2);b.answer(n)}
  // A pulse has been given here that brings what the room's line waits on. At Vesper Falls, the bell: it rang.
  private pulsed(w:World){
    return w.id==='citadel'?this.s.leaked>=0:this.s.pulses>0
  }
  // The Processional Way, where it is met: close enough, and in the picture, it looks down at the cord where it
  // leaves the visitor's hip for a second, and then up at them to say it. Looked away from, it looks up again.
  private gaze(dt:number){
    const l=this.s.listeners,small=l.small
    if(!small)return false
    if(!this.seen(nigh)){
      if(this.gazing){this.gazing=0;l.lower(small,0)}
      return false
    }
    if(!this.gazing)l.lower(small,.6)
    if((this.gazing+=dt)<gazed)return false
    this.gazing=0;l.lower(small,0);l.greet()
    return true
  }
  // Seconds a room is looked at before it is asked about. Less where the way on is only a few steps off, so that
  // nobody walking straight on is through the far arch before the question: at a walk they are not yet half way.
  private lead(w:World){
    const [sx,,sz]=w.start,arch=archTo(w,w.next)
    return arch?T.MathUtils.clamp(.42*Math.hypot(arch.x-sx,arch.z-sz)/3.55-.5,.3,settle+2):settle+2
  }
  /** The visitor has gone through an arch: back the way they came, or on, with everything here answered. A question still
   * standing stays open, and is asked when they are back. */
  walked(){
    // Whatever it was about to say back is not carried into the next room. (The answer is already kept.)
    this.reply=undefined
    if(!this.q)return
    this.q=undefined
    this.s.slate.ask('');this.s.slate.hint('')
  }
  // One pulse is yes, once the window for a second has passed; two within it are no. Each is heard, quietly, and the small
  // one gives it back before it says anything. Left alone, or walked away from out of its sight, it is neither: the first
  // time it says what it says to silence, if it is seen to; and the question stays open behind that.
  private answer(dt:number,p:T.Vector3){
    const q=this.q,s=this.s,d=s.data
    if(!q)return
    this.show()
    const key=this.key(q.kind),times=d.open[key]??0,stood=s.hold.taut&&this.holds
    // (At the arch it stands for as long as they do. Going along with them, before them, it has not been left.)
    if(stood){q.since=Math.max(q.since,s.clock-8);q.at.copy(p)}
    // (The one it lets them walk away from, director.ts: that is what it is about.)
    const lets=q.ask.id==='off'
    const walked=p.distanceTo(q.at)>(lets?6:11)&&!s.listeners.framed&&!(lets?s.hold.taut:s.hold.near),wait=q.kind!=='ask'?lesson:times?again:stands(q.ask.id,d.known.includes('pulse'))
    const a:Answer|undefined=q.knocks>1?2:q.knocks?(s.clock-q.last>pauses[s.device()]?1:undefined):s.clock-q.since>wait||walked?0:undefined
    if(a===undefined)return
    this.q=undefined
    s.slate.ask('')
    if(!a){
      s.slate.hint('')
      d.open[key]=Math.min(times+1,99)
      this.quiet=s.clock+spells[Math.min(times,spells.length-1)]
      this.mark=s.clock
      s.save()
      if(q.kind!=='ask'||times)return
      // (Walked away from and not seen: nothing is said.)
      if(walked&&!this.seen()){this.wanted=0;this.unsaid=true;return}
      this.reply={at:s.clock+(walked?0:.5),text:q.ask.none,from:q.at,stay:true}
      return
    }
    s.below.answer(a)
    if(q.kind!=='ask'){
      // One pulse for the gold and two for the rain are theirs, and the lesson is taken. The other way about it is not: to
      // the gold it turns its face away as they did; for the rain it looks up to see. Then it asks again.
      const right=a===(q.kind==='teach'?1:2)
      if(right){
        s.listeners.mirror(a);s.slate.hint('')
        const away=this.away
        delete d.open[key];d.known.push(q.kind==='teach'?'yes':'no');s.save()
        this.reply={at:s.clock+(a===1?1.3:2.3),text:'',stay:true}
        if(!this.open){s.hold.release();if(away)this.on()}
      }else{
        s.slate.hint('')
        if(a===2)s.listeners.mirror(2);else s.listeners.peer(1.7)
        this.reply={at:s.clock+2.4,text:'',again:q.ask}
      }
      return
    }
    s.listeners.mirror(a);s.slate.hint('')
    // Kept at once: the reply may wait for the small one to be seen, and nobody may stay for it.
    const away=this.away
    d.answers[q.ask.id]=a
    delete d.open[key]
    s.save()
    s.hold.release()
    this.reply={at:s.clock+1.35,text:a===1?q.ask.yes:q.ask.no,stay:away}
    if(away)this.on()
  }
  // The last of what the room before wanted, given here: the night goes on from this room's beginning.
  private on(){this.mark=this.s.clock;this.quiet=0;this.s.advance()}
  private done(v:Verb,w:World){
    const s=this.s
    // Risen once is risen: come down again before the small one could be seen saying what it has to, it still says it.
    return v==='rise'?this.rose||=s.e.flight.active&&w.altitude>1.4:v==='slow'?w.timeScale<.6&&!s.slow:v==='wade'?w.presence.wet&&w.presence.active:
      v==='ride'?this.rode&&!w.rides.active:v==='pop'?this.popped>0:v==='notes'?this.notes>=3:this.did
  }
  // The World Disc: when they have all come to the edge beside the visitor, the small one asks, and one word is taken.
  private edge(w:World){
    const s=this.s,d=s.data,slate=s.slate
    s.tool=s.down<0?'Levitate':''
    // Not before the room below has been looked at for a while, nor while anyone is still on the way (within reason).
    if(d.stage>=4||s.down<(s.listeners.settled?11:26)||this.wording||slate.busy)return
    // And not before the room can be made out and has been looked at for a few seconds; nor while what a pulse sent
    // down there is still answering. Over the edge long enough, it is asked anyway.
    if((s.watched<watch||s.clock-s.sent<stirs)&&s.down<longest)return
    this.wording=true
    slate.ask(s.beat!.line!)
    void slate.word().then(typed=>{
      // Leaving the edge in the middle of it leaves the question for another night.
      if(s.w!==w)return
      this.wording=false
      slate.ask('')
      d.word=typed
      void slate.say(typed?word.kept:word.empty)
      d.stage=4
      s.save()
      // The gold led to the edge. From here it leads on.
      s.relay()
    })
  }
}
