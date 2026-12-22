import * as T from 'three'
import type {World} from '../world'
import type {Story} from './director'
import {word,stands,type Ask,type Answer,type Verb} from './script'
import {archTo} from './ways'
import {nigh,clearance,type Due} from './listeners'

// What the small one says and asks in the room the night has reached. A room
// is taken in order: its line, the thing only a body can do there (or the
// first pulse), its question, and the earlier room it brings back. Every step
// that is missing is passed over, and nothing here holds a door shut: a
// visitor who walks on has simply not been asked.
export type Device='keys'|'touch'|'pad'
/** What a control is known by. Shown to someone who has never used it: the pulse early (with its one word), the rest
 * after a long wait. A finger gets a gesture instead. */
export const letters:Record<'pulse'|'rise'|'slow',Record<Device,string>>={
  pulse:{keys:'E',touch:'double-tap',pad:'X'},rise:{keys:'L',touch:'',pad:'LB'},slow:{keys:'T',touch:'',pad:'A'}}
/** Seconds: in a room before its line; waiting before a letter; before a verb is no longer waited for;
 * and the window in which a second pulse makes it no. (How long a question stands is `stands`, script.ts.) */
export const patience=40
const settle=4.5,enough=16,pause=1.2
/** Seconds a question may stand before someone who has never pulsed is shown how, and how long a room where a
 * pulse matters is given before they are. Until then the small one asks for it without a word (listeners.ts). */
const unanswered=14,letter=20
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
/** Seconds the small one waits on the question nobody could say yes to before it answers it itself. */
const unsure=6
/** The two teaching questions at the Processional Way are asked, and the no is shown, from no further than `taught`
 * metres and with no resident near the line from the visitor to it (`clearance`, listeners.ts): this is where yes and
 * no are learnt, and it has to read the first time. After `fussy` seconds of waiting it may be as far as `further`;
 * nobody is ever let stand in the way of it. */
const taught=3.8,further=4.2,fussy=12
/** Seconds a turn of its face away takes (listeners.ts), and how much of one may go unseen: more, and it is turned
 * again. No is kept as shown once two have been seen whole. */
const turning=2.2,unseen=.25
/** Vesper Falls: seconds after the bicycle and its bell have come through that its line may be said. */
const rang=1.6
/** The World Disc: seconds the room below is looked at, once it can be made out, before it is asked about; seconds
 * left after a pulse given down to it for what answers to play; and seconds over the edge after which it is asked
 * anyway, once the room has come near. */
const watch=5,stirs=3,longest=40
/** The pulse in the first minute: seconds after the Skymall has opened before it is shown to someone who has not stood
 * near the hoods yet, and how near that is; and seconds into the Processional Way before it is shown again. */
const bloom=12,hoods=5.5,leads=8

export class Scene{
  /** Organ notes played and bubbles burst since the room was built. */
  notes=0;popped=0
  private mark=0
  /** A question standing. `kind`: one of the nine ('ask'), the yes being taught ('teach'), or the no being shown ('no'). */
  private q?:{ask:Ask,kind:'ask'|'teach'|'no',at:T.Vector3,since:number,knocks:number,last:number}
  /** An answer has been given. The small one gives it back first (listeners.ts), and then, `at`, says its line: or
   * asks again, where what it was teaching was not yet taken. Anything it says waits until it is seen saying it.
   * `stay`: the room's stage is not done with yet. */
  private reply?:{at:number,text:string,again?:Ask,stay?:boolean,from?:T.Vector3}
  /** The no it shows itself, two turns of its face away: how many have been seen whole, when the one under way began
   * (-1: none is), how much of it has gone unseen, and the earliest the next may begin. */
  private demo?:{seen:number,since:number,hidden:number,next:number}
  /** Seconds the small one has been steadily in the picture and near; and which way the visitor was looking. */
  private steady=0;private look=new T.Vector3();private was=new T.Vector3()
  /** The visitor's word has been said at the line in the maze, and the small one has looked the way home. */
  private homed=false
  /** The yes has been taught in this room, the no shown; when the last pulse was given; and how long the small one
   * has been looking at the visitor's cord before the first thing it ever says. */
  private taught=false;private told=false;private knocked=-9;private gazing=0
  private rode=false;private rose=false;private did=false;private hinted=false;private wording=false
  /** When the small one was first wanted in sight for what comes next (0: it is not), and whether the pulse's letter is up. */
  private wanted=0;private lettered=false
  /** Seconds the Skymall has been open to the visitor. */
  private opened=0
  constructor(private s:Story){}
  /** A question stands, or the one word is being typed. */
  get asking(){return !!this.q||!!this.reply||!!this.demo||this.wording}
  /** The small one has something to say and is coming round to say it. */
  get calling(){return this.wanted>0}
  /** The small one has something to say in this room that waits on nothing the visitor does. */
  get pending(){
    const s=this.s,d=s.data,beat=s.beat
    if(!beat||!s.here||this.q||s.slate.busy||s.passage.phase)return false
    return d.stage===0?!!beat.line:d.stage===2?!!beat.ask&&!(beat.ask.id in d.answers):d.stage===3&&!!beat.recall&&!d.recalls.includes(beat.recall.room)
  }
  /** What the current stage will have the small one say next, read without changing anything: '' when nothing
   * is coming (or a question already stands), 'line' for a line, 'ask' for a question, 'recall' for an earlier room.
   * Listeners comes round in front of a walking visitor for it (stream A); scene.ts keeps it true (stream C). */
  get due():Due{
    const s=this.s,d=s.data,beat=s.beat,w=s.w
    if(!beat||!w||!s.here||s.passage.phase||w.id==='disc'||this.q||this.wording)return ''
    if(this.demo)return 'line'
    if(this.reply)return this.reply.again?'ask':this.reply.text?'line':''
    switch(d.stage){
      case 0:return beat.line?'line':''
      case 1:return beat.after&&(beat.verb?this.done(beat.verb,w):this.pulsed(w))?'line':''
      case 2:{
        const open=!!beat.ask&&!(beat.ask.id in d.answers)
        return open||beat.teach&&!this.taught||beat.teachNo&&!this.told?'ask':''
      }
      case 3:return beat.recall&&!d.recalls.includes(beat.recall.room)?'recall':''
    }
    return ''
  }
  /** A room has been built. */
  enter(){
    this.notes=this.popped=this.mark=this.wanted=0
    this.q=this.reply=this.demo=undefined
    this.steady=0;this.homed=false
    this.rode=this.rose=this.did=this.hinted=this.wording=this.lettered=false
    // What was taught stays taught: a room come back to, or a reload, does not teach it again.
    const k=this.s.data.known
    this.taught=k.includes('yes');this.told=k.includes('no')
    this.knocked=-9;this.opened=this.gazing=0
  }
  /** A pulse while a question stands is part of its answer. */
  knock(){
    const q=this.q,s=this.s,again=s.clock-this.knocked<=pause
    this.knocked=s.clock
    if(q){q.knocks++;q.last=s.clock}
    // Shown the no, they give it back: two pulses. It is theirs then, and is answered as any no is.
    if(this.demo&&again){
      if(this.demo.since<0)s.listeners.mirror(2)
      s.below.answer(2)
      this.demo=undefined;this.learnt('no');this.reply={at:s.clock+turning+.1,text:''}
      return true
    }
    return !!q||!!this.reply||!!this.demo
  }
  frame(dt:number,w:World,p:T.Vector3){
    const s=this.s,d=s.data,beat=s.beat!,slate=s.slate
    if(w.rides.active)this.rode=true
    // Sea of Pyramids: hold still long enough and the room leaks by itself.
    if(beat.verb==='hold'&&s.still>8&&!this.did){this.did=true;s.leak(3.2,.8)}
    if(s.veiled)this.did=true
    // Someone who has never given a pulse is shown how, with its one word, until they first do: in the Skymall once
    // the picture has opened, as they first stand near the hoods or after a while; at the Processional Way again,
    // a few seconds in; after that, after a wait in any room, or sooner while a question stands that cannot be
    // answered without it. Never in the rooms between, and never again once it has been given.
    if(!d.ending&&!d.known.includes('pulse')){
      if(s.bloomed)this.opened+=dt
      if(!this.lettered&&s.here&&this.unknown(w,p)){this.lettered=true;slate.hint(letters.pulse[s.device()],'pulse')}
    }else this.lettered=false
    this.answer(p)
    s.tool=''
    this.heedful(dt,w)
    if(this.demo){this.show(dt);return}
    // What it was given back is given back first; then its line, or the question again: where it can be seen saying it.
    const r=this.reply
    // Nothing that was waiting to be said once nobody stayed for it is said after they have walked off.
    if(r?.from&&r.text&&p.distanceTo(r.from)>11&&!this.seen())r.text=''
    // (Asked only once the slate is clear: the words come up on this frame, not a breath after it was seen.)
    if(r&&s.clock>=r.at&&(!r.text&&!r.again||slate.ready)&&(r.again?this.shows()&&s.listeners.attending:!r.text||this.seen())){
      this.reply=undefined;this.wanted=0
      if(r.again){this.q={ask:r.again,kind:'teach',at:p.clone(),since:s.clock,knocks:0,last:0};slate.ask(r.again.q);s.listeners.hold()}
      else{
        if(r.text)void slate.say(r.text)
        if(r.stay)this.mark=s.clock
        else this.step()
      }
    }
    if(this.reply)return
    if(!s.here||s.passage.phase)return
    if(w.id==='disc'){this.edge(w);return}
    // (Nor in the breath after the last words: a line put up then would wait it out, and they may have turned from it.)
    if(!slate.ready||this.q||s.album.showing)return
    switch(d.stage){
      case 0:
        if(beat.line){
          // Not in the doorway. And the first thing it ever says, it says close, once it has looked at their cord.
          if(s.age<Math.max(settle,this.lead(w))||!(w.id==='procession'?this.gaze(dt):this.seen()))return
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
        // visitor can see for themselves, and waits for one pulse. That is how yes is learnt. Then something they can
        // see is not so, and no is shown: by the visitor, or by the small one itself. Neither is ever said back.
        const open=!!beat.ask&&!(beat.ask.id in d.answers)
        const kind=open?'ask':beat.teach&&!this.taught?'teach':beat.teachNo&&!this.told?'no':undefined
        if(!kind)return this.step()
        if(kind!=='ask'&&!(d.leaks.includes(w.id)&&s.clock-this.knocked>3.4))return
        const ask=kind==='ask'?beat.ask!:{id:kind,q:kind==='teach'?beat.teach!:beat.teachNo!,yes:'',no:'',none:'',held:['','']} as Ask
        // Not in the doorway: the room is seen first, and the small one is looked at when it asks. A breath is
        // left after whatever was said or done before it. The wait is only the earliest it can come.
        // (And it has been in their picture a moment, not caught in it as they turn.)
        if(s.clock-this.mark<(this.mark>1?2.5:0)||s.age<this.lead(w)||!(kind==='ask'?this.seen():this.shows())||this.steady<(kind==='ask'&&(!s.listeners.round||s.listeners.off<beside&&s.listeners.doing!=='spot')?lingered:steadied))return
        this.wanted=0
        this.q={ask,kind,at:p.clone(),since:s.clock,knocks:0,last:0}
        slate.ask(ask.q);s.listeners.hold()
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
    return this.q?s.clock-this.q.since>unanswered:s.age>letter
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
    l.teach=s.beat?.teach&&s.here&&s.data.stage===2&&(this.asking||(!this.taught||!this.told)&&s.data.leaks.includes(w.id)&&!s.slate.busy)?this.limit:0
    if(w.id==='maze'&&!this.homed&&s.passage.told&&!s.passage.guides){
      this.homed=true
      l.homeward(s.thread.home(this.look))
    }
  }
  // The no it shows itself: the two muted taps and its face turned away, twice, each begun where it can be seen and
  // seen whole. One that was hidden is turned again. Only a crossing, or their own no, lets it go.
  private show(dt:number){
    const s=this.s,m=this.demo!
    if(m.since<0){
      if(!this.shows()||s.clock<m.next)return
      if(!m.seen)s.below.answer(2)
      s.listeners.mirror(2)
      m.since=s.clock;m.hidden=0
      return
    }
    if(!s.listeners.speakable(this.limit))m.hidden+=dt
    if(s.clock-m.since<turning)return
    m.since=-1;m.next=s.clock+.1
    if(m.hidden>unseen||++m.seen<2)return
    this.demo=undefined
    this.learnt('no')
    this.step()
  }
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
  /** The visitor has gone on through an arch. A question still standing was left alone, and nothing is said of it. */
  walked(){
    const q=this.q
    // Whatever it was about to say back is not carried into the next room. (The answer is already kept.)
    if(!q){this.reply=this.demo=undefined;return}
    this.q=this.reply=undefined
    this.s.slate.ask('')
    if(q.kind==='ask')this.s.data.answers[q.ask.id]=0
    this.step()
  }
  // One pulse is yes, once the window for a second has passed; two within it are no. Left alone, or walked away
  // from, it is neither. Each is heard, quietly, and the small one gives it back before it says anything. Walked
  // away from, the exchange ends quietly: its reply is said only if the small one is seen, there and then.
  private answer(p:T.Vector3){
    const q=this.q,s=this.s
    if(!q)return
    const walked=q.kind!=='no'&&p.distanceTo(q.at)>11,wait=q.kind==='no'?unsure:stands(q.ask.id,s.data.known.includes('pulse'))
    const a:Answer|undefined=q.knocks>1?2:q.knocks?(s.clock-q.last>pause?1:undefined):s.clock-q.since>wait||walked?0:undefined
    if(a===undefined)return
    this.q=undefined
    s.slate.ask('')
    if(q.kind==='no'){
      // Asked something the visitor can see is not so. Two pulses: their no, given back as any no is. One, or none:
      // it answers it itself, the two muted taps and its face turned away, twice. (Only a crossing lets it go.)
      // (Kept as learnt once it has been shown whole: at once if it was theirs, after its second turn if not.)
      this.told=true
      if(a===2)this.learnt('no')
      if(a!==2){this.demo={seen:0,since:-1,hidden:0,next:s.clock};this.wanted=s.clock;return}
      s.below.answer(2);s.listeners.mirror(2)
      this.reply={at:s.clock+2.3,text:''}
      return
    }
    if(a)s.below.answer(a)
    s.listeners.mirror(a)
    if(q.kind==='teach'){
      // Yes: its head dips, and that is all. No: it turns its face away, and asks again. Left alone, it is let go,
      // and no is not shown either: there was no yes to show it after.
      if(a===1)this.learnt('yes')
      else if(!a)this.taught=this.told=true
      this.reply=a===2?{at:s.clock+2.3,text:'',again:q.ask}:{at:s.clock+(a?1.3:0),text:'',stay:true}
      return
    }
    // Kept at once: the reply may wait for the small one to be seen, and nobody may stay for it.
    s.data.answers[q.ask.id]=a
    s.save()
    // (Walked away from and not seen: nothing is said.)
    const text=[q.ask.none,q.ask.yes,q.ask.no][a]
    this.reply=walked&&!a?{at:s.clock,text:this.seen()?text:''}:{at:s.clock+(a?1.35:.5),text,from:a?undefined:q.at}
  }
  // The yes has been taught, or the no shown: kept with the ticket.
  private learnt(what:'yes'|'no'){
    const k=this.s.data.known
    if(what==='yes')this.taught=true;else this.told=true
    if(!k.includes(what)){k.push(what);this.s.save()}
  }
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
