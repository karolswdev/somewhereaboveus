import * as T from 'three'
import type {World} from '../world'
import type {Story} from './director'
import {word,type Ask,type Answer,type Verb} from './script'
import {archTo} from './ways'
import type {Due} from './listeners'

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
 * that a question stands; and the window in which a second pulse makes it no. */
export const patience=40
const settle=4.5,enough=16,open=75,pause=1.2
/** Seconds a visitor may stand where the small one cannot come into their picture before it says a thing anyway;
 * how long a question may stand before someone who has never pulsed is shown how; and how long a room where a
 * pulse matters is given before they are. Until then the small one asks for it without a word (listeners.ts). */
const round=6,unanswered=14,letter=20
/** The pulse in the first minute: seconds after the Skymall has opened before it is shown to someone who has not stood
 * near the hoods yet, and how near that is; and seconds into the Processional Way before it is shown again. */
const bloom=12,hoods=5.5,leads=8

export class Scene{
  /** Organ notes played and bubbles burst since the room was built. */
  notes=0;popped=0
  private mark=0
  private q?:{ask:Ask,at:T.Vector3,since:number,knocks:number,last:number,teach?:boolean}
  /** An answer has been given. The small one gives it back first (listeners.ts), and then, `at`, says its line: or
   * asks again, where what it was teaching was not yet taken. */
  private reply?:{at:number,text:string,again?:Ask}
  /** The answer has been taught in this room; and when the last pulse was given. */
  private taught=false;private knocked=-9
  private rode=false;private did=false;private hinted=false;private wording=false
  /** When the small one was first wanted in sight for what comes next (0: it is not), and whether the pulse's letter is up. */
  private wanted=0;private lettered=false
  /** Seconds the Skymall has been open to the visitor. */
  private opened=0
  constructor(private s:Story){}
  /** A question stands, or the one word is being typed. */
  get asking(){return !!this.q||!!this.reply||this.wording}
  /** The small one has something to say and is coming round to say it. */
  get calling(){return this.wanted>0}
  /** The small one has something to say in this room that waits on nothing the visitor does. */
  get pending(){
    const s=this.s,d=s.data,beat=s.beat
    if(!beat||!s.here||this.q||s.slate.busy||s.passage.phase)return false
    return d.stage===0?!!beat.line&&!beat.stops:d.stage===2?!!beat.ask&&!(beat.ask.id in d.answers):d.stage===3&&!!beat.recall&&!d.recalls.includes(beat.recall.room)
  }
  /** What the current stage will have the small one say next, read without changing anything: '' when nothing
   * is coming (or a question already stands), 'line' for a line, 'ask' for a question, 'recall' for an earlier room.
   * Listeners comes round in front of a walking visitor for it (stream A); scene.ts keeps it true (stream C). */
  get due():Due{
    const s=this.s,d=s.data,beat=s.beat,w=s.w
    if(!beat||!w||!s.here||s.passage.phase||w.id==='disc'||this.q||this.wording)return ''
    if(this.reply)return this.reply.again?'ask':this.reply.text?'line':''
    switch(d.stage){
      case 0:return beat.line?'line':''
      case 1:return beat.after&&(beat.verb?this.done(beat.verb,w):s.pulses>0)?'line':''
      case 2:{
        const open=!!beat.ask&&!(beat.ask.id in d.answers)
        return open||beat.teach&&!this.taught?'ask':''
      }
      case 3:return beat.recall&&!d.recalls.includes(beat.recall.room)?'recall':''
    }
    return ''
  }
  /** A room has been built. */
  enter(){
    this.notes=this.popped=this.mark=this.wanted=0
    this.q=this.reply=undefined
    this.rode=this.did=this.hinted=this.wording=this.lettered=this.taught=false
    this.knocked=-9;this.opened=0
  }
  /** A pulse while a question stands is part of its answer. */
  knock(){
    const q=this.q
    this.knocked=this.s.clock
    if(q){q.knocks++;q.last=this.s.clock}
    return !!q||!!this.reply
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
    // What it was given back is given back first; then its line, or the question again.
    const r=this.reply
    if(r&&s.clock>=r.at){
      this.reply=undefined
      if(r.again){this.q={ask:r.again,at:p.clone(),since:s.clock,knocks:0,last:0,teach:true};slate.ask(r.again.q)}
      else{if(r.text)void slate.say(r.text);this.step()}
    }
    if(this.reply)return
    if(!s.here||s.passage.phase)return
    if(w.id==='disc'){this.edge(w);return}
    if(slate.busy||this.q||s.album.showing)return
    const near=this.beside(p)
    switch(d.stage){
      case 0:
        // Vesper Falls: it stops at the visitor's first pulse here, not before. Then the small one says so.
        if(beat.stops&&!s.stops.dry){
          if(!s.stops.stopped&&s.pulses>0)s.stops.stop()
          return
        }
        if(beat.line){
          if(s.age<settle&&!beat.stops||!near||!this.faced())return
          void slate.say(beat.line)
        }
        return this.step()
      case 1:{
        const v=beat.verb,need=v==='rise'||v==='slow'?v:!v&&beat.after?'pulse':undefined,waited=s.clock-this.mark
        s.tool=v==='rise'?'Levitate':v==='slow'?'Dream Time':''
        if(v?this.done(v,w):!beat.after||s.pulses>0){
          // It is answered at once, or as near as the small one can be seen saying it.
          if(beat.after&&!this.faced(1.5))return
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
        // visitor can see for themselves, and waits for one pulse. That is how yes is learnt. It is never said back.
        const teach=!(beat.ask&&!(beat.ask.id in d.answers))&&beat.teach&&!this.taught?beat.teach:undefined
        if(teach&&!(d.leaks.includes(w.id)&&s.clock-this.knocked>3.4))return
        const ask=teach?{id:'teach',q:teach,yes:'',no:'',none:'',held:['','']} as Ask:beat.ask
        if(ask&&(teach||!(ask.id in d.answers))){
          // Not in the doorway: the room is seen first, and the small one is looked at when it asks. A breath is
          // left after whatever was said or done before it.
          // Where the way on is only steps off, it asks whoever is walking past it, and hardly waits for whoever
          // has turned from it at the door: there is no later.
          const lead=this.lead(w),soon=lead<1.5
          if(!near||s.clock-this.mark<(this.mark>1?2.5:0)||s.age<lead||!this.faced(soon?.4:round,soon))return
          this.q={ask,at:p.clone(),since:s.clock,knocks:0,last:0,teach:!!teach}
          slate.ask(ask.q)
          return
        }
        return this.step()
      }
      case 3:{
        const r=beat.recall
        if(r&&!d.recalls.includes(r.room)){
          if(s.clock-this.mark<3||!this.faced())return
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
  // It comes round to where the visitor is looking before it says a thing (listeners.ts), and it is waited for
  // while they are on the move or looking somewhere it cannot stand: three times `limit`, at most. A visitor who
  // has stood `limit` seconds where it cannot come into their picture is told anyway.
  private faced(limit=round,passing=false){
    const s=this.s,l=s.listeners
    this.wanted||=s.clock
    const waited=s.clock-this.wanted
    if(!(passing?l.framed:l.faced)&&waited<(passing?limit:3*limit)&&(waited<limit||s.still<limit))return false
    this.wanted=0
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
    if(!q)return
    this.q=this.reply=undefined
    this.s.slate.ask('')
    if(!q.teach)this.s.data.answers[q.ask.id]=0
    this.step()
  }
  // One pulse is yes, once the window for a second has passed; two within it are no. Left alone, or walked away
  // from, it is neither. Each is heard, quietly, and the small one gives it back before it says anything.
  private answer(p:T.Vector3){
    const q=this.q,s=this.s
    if(!q)return
    const a:Answer|undefined=q.knocks>1?2:q.knocks&&s.clock-q.last>pause?1:s.clock-q.since>open||p.distanceTo(q.at)>11?0:undefined
    if(a===undefined)return
    this.q=undefined
    s.slate.ask('')
    if(a)s.below.answer(a)
    s.listeners.mirror(a)
    if(q.teach){
      // Yes: its head dips, and that is all. No: it turns its face away, and asks again.
      this.taught=a!==2
      this.reply=a===2?{at:s.clock+2.3,text:'',again:q.ask}:{at:s.clock+(a?1.3:0),text:''}
      return
    }
    s.data.answers[q.ask.id]=a
    this.reply={at:s.clock+(a?1.35:.5),text:[q.ask.none,q.ask.yes,q.ask.no][a]}
  }
  private done(v:Verb,w:World){
    const s=this.s
    return v==='rise'?s.e.flight.active&&w.altitude>1.4:v==='slow'?w.timeScale<.6&&!s.slow:v==='wade'?w.presence.wet&&w.presence.active:
      v==='ride'?this.rode&&!w.rides.active:v==='pop'?this.popped>0:v==='notes'?this.notes>=3:this.did
  }
  /** The small one is within sight, or has not joined yet. */
  private beside(p:T.Vector3){
    const a=this.s.listeners.small?.position
    return !a||Math.hypot(a.x-p.x,a.z-p.z)<10
  }
  // The World Disc: when they have all come to the edge beside the visitor, the small one asks, and one word is taken.
  private edge(w:World){
    const s=this.s,d=s.data,slate=s.slate
    s.tool=s.down<0?'Levitate':''
    // Not before the room below has been looked at for a while, nor while anyone is still on the way (within reason).
    if(d.stage>=4||s.down<(s.listeners.settled?11:26)||this.wording||slate.busy)return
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
