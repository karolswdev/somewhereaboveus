import type {Soundtrack} from '../audio'
import type {Sound} from './script'
import {R,Voice,type Kit} from './below/voice'
import {loadSamples,playSample,preloadSample,loading} from './below/samples'
import {Turn} from './below/turn'

// Below is everything the score is not: one channel, dry, band-limited, made
// of noise and plain tones. Nothing here is tuned to the dream's key, nothing
// rings on after it stops, and nothing exists until the story asks for it.
interface Chain extends Kit{c:BaseAudioContext,out:GainNode,lofi:AudioNode,pulse:GainNode,nodes:AudioNode[],voices:Set<Voice>,leaks:Set<Voice>,
  closed:boolean,duck(level:number,seconds?:number):void}

/** Seconds a sound something is said about is waited for, if it is asked for before it has been decoded. */
const late=.75

export class Below{
  private chain?:Chain
  private drone?:{gain:GainNode,stop(at:number):void}
  /** What was asked for; `update` makes it so. A weight below zero is no heart at all. */
  private weight=-1
  private want=0
  private level=0
  private humming=0
  private next=0
  private ducked=0
  /** The tape turning over under a pulse (below/turn.ts), and seconds over which the room comes back from what holds it down. */
  private turned?:Turn;private easing=.35
  /** Until when a pulse has the room leaning back (the audio clock). And a sound `ring` has begun, that is not heard yet. */
  private leaning=0;private coming?:{at:number,rung:(heard:boolean)=>void}
  // The warm hush: how much is wanted, how much there is, and its air.
  private calmed=0;private calming=0;private air?:{gain:GainNode,stop(at:number):void}
  constructor(private audio:Soundtrack){}
  /** The tape is running: a sound asked for now will be heard. */
  get ready(){return !!this.audio.tape()}
  private open(){
    const tape=this.audio.tape()
    if(!tape)return
    if(this.chain?.c===tape.c)return this.chain
    // First use, or the context was replaced and the old graph went with it.
    this.forget()
    const {c,noise,duck}=tape,nodes:AudioNode[]=[],grit=new Map<string,AudioBuffer>()
    const node=<N extends AudioNode>(n:N,to:AudioNode)=>{nodes.push(n);n.connect(to);return n}
    const out=node(c.createGain(),tape.out)
    // 95 Hz to 5.6 kHz through a soft knee: a phone held up in the room, not a microphone.
    const top=node(c.createBiquadFilter(),out),knee=node(c.createWaveShaper(),top),lofi=node(c.createBiquadFilter(),knee)
    top.type='lowpass';top.frequency.value=5600;top.Q.value=.5
    lofi.type='highpass';lofi.frequency.value=95
    const curve=new Float32Array(1025)
    for(let i=0;i<curve.length;i++)curve[i]=Math.tanh(1.5*(i/512-1))/Math.tanh(1.5)
    knee.curve=curve
    // The heart is felt more than heard: it skips that channel and keeps its lows.
    const soft=node(c.createBiquadFilter(),out),pulse=node(c.createGain(),soft)
    soft.type='lowpass';soft.frequency.value=230;pulse.gain.value=0
    const dust=(perSec:number,decay:number)=>{
      const key=perSec+':'+decay
      let b=grit.get(key)
      if(b)return b
      grit.set(key,b=c.createBuffer(1,c.sampleRate*3,c.sampleRate))
      const ch=b.getChannelData(0),k=Math.exp(-1/(decay*c.sampleRate)),p=perSec/c.sampleRate
      for(let i=0,y=0;i<ch.length;i++){
        if(R()<p)y=(R()<.5?-1:1)*R()**2
        ch[i]=y;y*=k
      }
      return b
    }
    void loadSamples(c)
    this.turned=new Turn(c,out,key=>this.audio['score']?.pitch(key))
    return this.chain={c,noise,duck,dust,out,lofi,pulse,nodes,voices:new Set(),leaks:new Set(),closed:false}
  }
  private forget(){
    this.chain=this.drone=undefined
    this.level=this.humming=this.next=this.ducked=this.calming=0
    this.air=this.turned=this.coming=undefined
    this.leaning=0;this.easing=.35
  }
  /** A warm hush: the room and the score drawn down, and under them a soft low air, for as long as it is wanted. 0 lets it go. */
  calm(level:number){this.calmed=Math.round(Math.min(Math.max(level,0),1)*64)/64}
  private get bed(){return 1-.62*this.calming}
  private voice(ch:Chain,to:AudioNode,t:number,e?:number){
    const v=new Voice(ch.c,to,ch,t,e,gone=>{
      ch.voices.delete(gone);ch.leaks.delete(gone)
      if(ch.closed&&!ch.voices.size)for(const n of ch.nodes)n.disconnect()
    })
    ch.voices.add(v)
    return v
  }
  /** The visitor's heart: 56 a minute and all but inaudible at 0, 92 and plainly there at 1.
   *  Past 1 (to 1.5) it only gets louder and a little faster: the last passage. Below 0 it stops. */
  heart(weight:number){this.weight=weight>=0?Math.round(Math.min(weight,1.5)*128)/128:-1}
  /** Two seconds of somewhere ordinary, with the dream pulled down about 10 dB under it.
   *  `under` is what is left of the dream meanwhile: 0 when the tape has not started, 1 where the fair is its own sound. */
  leak(sound:Sound,seconds:number,gain=1,under=.32){this.play(sound,seconds,gain,under)}
  /** A pulse lets the older recording through: the tape turns over, and `sound` comes up behind it for `seconds` and
   * sinks. The room only leans back for it (`under` is asked for as in `leak`, and most of the way is not gone), slowly,
   * and comes slowly forward again. `turn` false: it has turned already (`ring`, waiting). When the object is heard, on the
   * audio clock; nothing where it cannot be. `since`: seconds ago that the pulse was given, where it had to be waited for. */
  through(sound:Sound,seconds:number,gain=1,under=.32,turn=true,since=0){
    const ch=seconds>0&&gain>0?this.open():undefined
    if(!ch)return
    const {from,end}=this.turned!.play(sound,Math.min(Math.max(seconds,.5),60),gain,turn,since)
    if(!turn&&from===undefined)return
    ch.duck(Math.min(1-(1-under)*.6,this.bed),.25)
    this.ducked=Math.max(this.ducked,end-.7);this.leaning=Math.max(this.leaning,end)
    this.easing=.7
    return from
  }
  /** A sound that will be needed in this room is fetched now, ahead of the rest. */
  preload(sound:Sound){
    preloadSample(sound)
    this.open()
  }
  /** The same as a leak, for a sound that something is then said about. Not decoded yet, it is waited for a moment and
   * never played later than that. `rung` is called once: true as it is heard; false where it will not be (no sound yet,
   * no recording, too late, or let go by `hush`). Never after `silence` or `unring`: the room is gone. */
  ring(sound:Sound,seconds:number,gain:number,under:number,rung:(heard:boolean)=>void,waiting?:number){
    // (`waiting`: until when it is waited for, asked again from `update`. A new pulse is timed from itself.)
    const now=performance.now(),by=waiting??now+late*1000,waited=waiting!==undefined,since=(now-by)/1000+late
    this.due=undefined
    if(waited&&now>=by-20){rung(false);return}
    // (A context that is not running would take it and play it whenever it next is.)
    const c=this.open()?.c,live=c?.state==='running'
    const at=live?this.through(sound,seconds,gain,under,!waited,since):undefined
    if(at!==undefined){this.coming={at,rung};return}
    if(!c||gain<=0||live&&!loading(c,sound)){rung(false);return}
    this.due={sound,seconds,gain,under,rung,by}
  }
  /** The room is going: whatever was still being waited for is not wanted any more, and what a pulse brought through
   * goes with it. (Not what the passage home has going: that is `leak`.) */
  unring(){
    this.due=this.coming=undefined
    const now=this.chain?.c.currentTime??0
    if(this.leaning>now){this.turned?.hush();if(this.ducked)this.ducked=now}
    this.leaning=0
  }
  private due?:{sound:Sound,seconds:number,gain:number,under:number,rung:(heard:boolean)=>void,by:number}
  private play(sound:Sound,seconds:number,gain:number,under:number){
    const ch=seconds>0&&gain>0?this.open():undefined
    if(!ch)return false
    const t=ch.c.currentTime+.02,d=Math.min(Math.max(seconds,.5),60)
    const h=playSample(ch.c,sound,ch.lofi,t,{gain:Math.min(gain,2)*.8,seconds:d,loop:true,fadeIn:.03,fadeOut:Math.min(.4,d/3)})
    if(!h)return false
    this.played.add(h);setTimeout(()=>this.played.delete(h),(d+1)*1000)
    ch.duck(under,.06)
    this.ducked=Math.max(this.ducked,t+d-.12)
    return true
  }
  private played=new Set<{stop(at:number):void}>()
  /** Whatever is leaking stops inside a quarter of a second: the visitor has stepped away from it. The heart goes on. */
  hush(){
    const due=this.due??this.coming
    this.due=this.coming=undefined
    due?.rung(false)
    const ch=this.chain
    if(!ch||!ch.leaks.size&&!this.played.size&&!(this.leaning>ch.c.currentTime))return
    const now=ch.c.currentTime
    for(const h of this.played)h.stop(now)
    this.played.clear()
    this.turned?.hush();this.leaning=0
    for(const v of ch.leaks){
      const g=v.bus.gain
      if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(now)
      else g.cancelScheduledValues(now)
      g.setTargetAtTime(0,now,.06)
      v.stop(now+.3)
    }
    ch.leaks.clear()
    if(this.ducked)this.ducked=now
  }
  /** A cassette deck engaging: the key goes down, the head comes up to the tape, the motor takes it. */
  clunk(){
    const ch=this.open()
    if(ch)playSample(ch.c,'clunk',ch.lofi,ch.c.currentTime+.02,{gain:.9,fadeIn:.005})
  }
  /** An answer, heard as small as it can be: yes is one warm low tone, no is two muted taps. */
  answer(a:1|2){
    const ch=this.open()
    if(ch)playSample(ch.c,a===1?'yes':'no',ch.lofi,ch.c.currentTime+.03,{gain:.5,fadeIn:.005})
  }
  /** The dream's own sound draws back to `level` for `seconds`, and comes again: a hush, with nothing under it. */
  quiet(level:number,seconds:number){
    const ch=this.open()
    if(!ch)return
    ch.duck(level,.25)
    this.ducked=Math.max(this.ducked,ch.c.currentTime+seconds)
  }
  private spoken=0
  /** The small one's voice (speech.ts): the room draws back a little to `level` for `seconds`, unless something
   * older is already holding it lower (a leak, a hush, a pull). */
  under(level:number,seconds:number){
    const ch=this.open()
    if(!ch||ch.leaks.size||this.ducked>ch.c.currentTime&&this.ducked!==this.spoken)return
    ch.duck(Math.min(level,this.bed),.25)
    this.ducked=this.spoken=Math.max(this.ducked,ch.c.currentTime+seconds)
  }
  /** One slow wave on a beach nobody is on: it gathers, turns over and draws back down the sand. */
  swell(){
    const ch=this.open()
    if(ch)playSample(ch.c,'wave',ch.lofi,ch.c.currentTime+.05,{gain:.55,seconds:8,fadeIn:1.5,fadeOut:2.5})
  }
  /** The tubes, for as long as they are wanted. 0 lets them go. */
  hum(gain:number){this.want=gain>0?Math.round(Math.min(gain,1)*128)/128:0}
  /** Everything stops, quickly and without a click, and stays stopped until it is asked for again. */
  silence(){
    this.due=this.coming=undefined
    const ch=this.chain,ducked=this.ducked
    if(ch){const now=ch.c.currentTime;this.drone?.stop(now);this.air?.stop(now);for(const h of this.played)h.stop(now);this.played.clear();this.turned?.silence()}
    this.drone=undefined
    this.weight=-1;this.want=0
    this.forget()
    if(!ch)return
    const now=ch.c.currentTime
    if(ducked||this.calmed)ch.duck(1,.3)
    this.calmed=0
    ch.out.gain.setValueAtTime(1,now).linearRampToValueAtTime(0,now+.06)
    ch.closed=true
    if(!ch.voices.size)for(const n of ch.nodes)n.disconnect()
    for(const v of [...ch.voices])v.stop(now+.08)
  }
  /** Timed on the audio clock, so neither a slowed hour nor a long frame moves a beat. */
  update(_dt:number){
    const d=this.due
    if(d)this.ring(d.sound,d.seconds,d.gain,d.under,d.rung,d.by)
    const w=this.weight,ch=w<0&&!this.want&&!this.calmed&&!this.calming?this.chain:this.open()
    if(!ch)return
    const now=ch.c.currentTime,k=this.coming
    if(k&&now>=k.at){this.coming=undefined;k.rung(true)}
    if(this.ducked&&now>=this.ducked){this.ducked=0;ch.duck(this.bed,this.easing);this.easing=.35}
    if(this.calmed!==this.calming){
      if(!this.air){
        // Air in a warm room: noise with everything bright taken out of it.
        this.air=playSample(ch.c,'air',ch.lofi,now,{gain:1,loop:true,seconds:Infinity,fadeIn:.01})
      }
      this.air?.gain.gain.setTargetAtTime(this.calmed*.35,now,.9)
      this.calming=this.calmed
      if(!this.ducked)ch.duck(this.bed,1.1)
      if(!this.calmed){this.air?.stop(now+3);this.air=undefined}
    }
    // A long sound is made a few seconds at a time (below/sounds.ts): whatever has come due is made now.
    for(const v of ch.voices)v.tend(now)
    if(this.want!==this.humming){
      if(!this.drone)this.drone=playSample(ch.c,'tubes',ch.lofi,now,{gain:1,loop:true,seconds:Infinity,fadeIn:.01})
      this.drone?.gain.gain.setTargetAtTime(this.want*.5,now,.12)
      if(!this.want){this.drone?.stop(now+1);this.drone=undefined}
      this.humming=this.want
    }
    const level=w<0?0:.05+.475*w**1.5
    if(level!==this.level)ch.pulse.gain.setTargetAtTime(this.level=level,now,level?.4:.03)
    if(w<0)return
    if(this.next<now)this.next=now+.03
    // Scheduled most of a second ahead: a room being built must not make the heart miss.
    for(const full=Math.min(w,1);this.next<now+.9;this.next+=60/(56+36*full+24*(w-full))*(1+.03*(R()-.5))){
      playSample(ch.c,'heart',ch.pulse,this.next,{gain:1,fadeIn:.003,fadeOut:.05,rate:1+.12*full})
    }
  }
}
