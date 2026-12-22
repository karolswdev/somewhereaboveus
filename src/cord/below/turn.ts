import {sample} from './samples'

// THE TAPE TURNING OVER: what is heard as a pulse lets the older recording through. It used to be the object's own
// recording switched on in one step, through a channel that pressed its noise up, over a room pulled down 10 dB in the
// same instant, and laid over itself by every further pulse: a block of hiss. Now one small sound turns the tape, and
// the object comes up behind it, as the picture does, and sinks again.
//
// Every sound here is a cut from a CC0 recording of a real thing (public/sound/story/turn/, SOURCES.md there).
// The object recordings (samples.ts) are not touched: a better one over the same name is all it takes to change one.

/** The three ways it can sound.
 *  backwards: one soft note of an old upright piano, played backwards into itself, so that it is never struck.
 *  printed: a hand chime at half speed, heard faintly a moment before it sounds, as a wound tape prints through.
 *  felt: the piano's pedal lifting its dampers and a deck's key going down, both small and in felt. No note. */
export type Kind='backwards'|'printed'|'felt'
/** THE SWITCH. */
export const turning:Kind='backwards'

/** What each is made of: its files, what each sounds at (Hz; none: it has no pitch), how loud, and the lowest note asked for. */
const kinds:Record<Kind,{files:string[],hz?:number[],level:number,low?:number}>={
  backwards:{files:['back0','back1','back2','back3','back4','back5'],hz:[174.4,195.8,219.9,247.1,277.4,311.9],level:.62,low:170},
  printed:{files:['print0','print1','print2','print3','print4','print5'],hz:[131.9,147.9,165.4,186.4,207.9,233.5],level:.6,low:128},
  felt:{files:['felt0','felt1','felt2'],level:1.15}
}
/** The dampers coming down again as it goes. */
const falls=['fall0','fall1'],fallen=.5
/** Pulses close together are not the same note again: the root of the room's chord, its fifth, its third. */
const degrees=[0,4,2]
/** Seconds: after this long without one, the next pulse begins at the root again. */
const apart=4.5

/** Recordings that are one steady noise from end to end. They are kept low and dark, a thing going on in another room:
 * at the level of the others they are hiss. Take a name out once it has a recording that is not. */
const steady=new Set(['hum','mower','car','brushes','engine','tyres','kettle','cabin','tubes','tap','room','platform'])
/** An empty tape. Nothing is under it, and nothing is what is heard. */
const blank=new Set(['static'])
/** Seconds the object is heard past what was asked for: it sinks with the picture, and is gone as the last of the thing
 * itself goes (strip.ts: a pulse's `rise` and `linger`, then `cues.tone`). */
const linger=1.05

/** `from`, `up`: when it is first heard, and when it is fully there. `sinks`: over how long it goes. */
interface Through{name:string,src:AudioBufferSourceNode,gain:GainNode,level:number,from:number,up:number,sinks:number,until:number,free():void}

export class Turn{
  private kind:Kind
  private got=new Map<string,AudioBuffer>()
  private through?:Through
  private last=-9;private count=0;private round=0
  private live=new Set<{gain:GainNode,src:AudioBufferSourceNode}>()
  /** The dampers that have still to come down. */
  private falling?:{at:number,level:number,cut():void}
  /** `pitch`: the dream's own scale at this moment (audio/score.ts), so that the note belongs to the room. */
  constructor(private c:BaseAudioContext,private out:AudioNode,private pitch:(degree:number)=>number|undefined){
    const set=import.meta.env.DEV?(globalThis as {__turnKind?:Kind}).__turnKind:undefined
    this.kind=set&&set in kinds?set:turning
    for(const f of [...kinds[this.kind].files,...this.kind==='felt'?falls:[]])void this.load(f)
  }
  private async load(name:string){
    try{
      const r=await fetch(`/sound/story/turn/${name}.ogg`)
      if(r.ok&&(r.headers.get('content-type')||'').includes('audio'))this.got.set(name,await this.c.decodeAudioData(await r.arrayBuffer()))
    }catch{}
  }
  /** One sound, once, let go of when it ends. */
  private once(name:string,at:number,level:number,rate=1){
    const buffer=this.got.get(name)
    if(!buffer)return
    const src=this.c.createBufferSource(),gain=this.c.createGain(),one={src,gain}
    src.buffer=buffer;src.playbackRate.value=rate;gain.gain.value=level
    src.connect(gain).connect(this.out);src.start(at)
    this.live.add(one)
    const free=()=>{src.onended=null;src.disconnect();gain.disconnect();this.live.delete(one)}
    src.onended=free
    return {at,level,cut:()=>{src.stop();free()}}
  }
  /** The tape turns over now, and `name` is through for `seconds`. `turn` false: it has turned already, and only the
   * object is still wanted (it was not decoded). Returns when the object is first heard and when all of it has gone (the
   * audio clock); no `from` where it has no recording, or none yet. */
  play(name:string,seconds:number,gain:number,turn=true,since=0):{from?:number,end:number}{
    const now=this.c.currentTime+.02,end=now+Math.max(seconds-since,.5)+linger
    if(turn){
      this.turn(now,gain)
      if(this.kind==='felt'){
        if(this.falling&&this.falling.at>now)this.falling.cut()
        this.falling=this.once(falls[this.round%2],now+seconds+.1,fallen*Math.min(gain,1))
      }
    }
    return {from:blank.has(name)?now:this.object(name,now,end,gain,Math.max(0,.4-since)),end}
  }
  private turn(now:number,gain:number){
    this.count=now-this.last>apart?0:this.count+1
    this.last=now;this.round++
    const k=kinds[this.kind],level=k.level*Math.min(gain,1)*(this.count?.78:1)
    if(!k.hz){this.once(k.files[this.round%k.files.length],now,level);return}
    let hz=this.pitch(degrees[this.count%degrees.length])??147
    while(hz<k.low!)hz*=2
    while(hz>=k.low!*2)hz/=2
    // The nearest of the recorded notes, never moved by more than about a semitone.
    let best=0,off=9
    k.hz.forEach((f,i)=>{const d=Math.abs(Math.log2(hz/f));if(d<off){off=d;best=i}})
    this.once(k.files[best],now,level,hz/k.hz[best])
  }
  private object(name:string,now:number,end:number,gain:number,after:number){
    const t=this.through
    // Still through: it stays, for as long as this pulse asks. It is never laid over itself.
    if(t&&t.name===name&&now<t.until-.05){
      if(end>t.until)this.hold(t,now,end)
      return t.from
    }
    const buffer=sample(this.c,name)
    if(!buffer)return
    if(t)this.drop(t,now,.12)
    const c=this.c,still=steady.has(name),src=c.createBufferSource(),dark=c.createBiquadFilter(),g=c.createGain()
    dark.type='lowpass';dark.frequency.value=still?1100:4800;dark.Q.value=.5
    src.buffer=buffer;src.loop=true
    // What strikes is heard whole, once the tape has turned (`after`). What only goes on comes up slowly under it.
    const from=now+(still?Math.min(after,.12):after),rise=still?.75:.03,level=(still?.22:.6)*Math.min(gain,2)
    // (Nothing at all until then: a gain is 1 until it is told otherwise.)
    g.gain.value=0;g.gain.setValueAtTime(0,from);g.gain.linearRampToValueAtTime(level,from+rise)
    src.connect(dark).connect(g).connect(this.out);src.start(from)
    const free=()=>{src.onended=null;src.disconnect();dark.disconnect();g.disconnect();if(this.through===one)this.through=undefined}
    const one:Through={name,src,gain:g,level,from,up:from+rise,sinks:still?1.1:.8,until:0,free}
    this.through=one
    src.onended=free
    this.hold(one,now,end)
    return from
  }
  /** Held from now until it sinks, and gone by `end`. */
  private hold(t:Through,now:number,end:number){
    const g=t.gain.gain,down=Math.max(now,t.up,end-t.sinks)
    if(t.until){
      // Still coming up: it comes up as it was going to, and what was to follow is put off.
      if(now<t.up)g.cancelScheduledValues(t.up+.001)
      // There, or already sinking: from where it is, back up.
      else{this.still(g,now);g.linearRampToValueAtTime(t.level,Math.min(now+.25,down))}
    }
    g.setValueAtTime(t.level,down);g.linearRampToValueAtTime(0,end)
    t.until=end;t.src.stop(end+.05)
  }
  private drop(t:Through,at:number,seconds:number){
    if(this.through===t)this.through=undefined
    // Not begun: it never does.
    if(at<=t.from){t.src.stop();t.free();return}
    const g=t.gain.gain
    this.still(g,at)
    g.setTargetAtTime(0,at,seconds/2);t.until=at
    t.src.stop(at+seconds*3)
  }
  /** Whatever a level was doing, it stops where it is. */
  private still(g:AudioParam,at:number){
    if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(at)
    else{const v=g.value;g.cancelScheduledValues(at);g.setValueAtTime(v,at)}
  }
  /** The object goes, inside a quarter of a second, and the dampers come down with it. A note already in the air is left
   * to end. */
  hush(){
    const now=this.c.currentTime,f=this.falling
    this.falling=undefined
    if(this.through)this.drop(this.through,now,.12)
    if(f&&f.at>now){f.cut();this.once(falls[this.round%2],now+.02,f.level)}
  }
  /** Everything, at once and without a click. */
  silence(){
    this.hush()
    const now=this.c.currentTime
    for(const {src,gain} of this.live){gain.gain.setTargetAtTime(0,now,.02);src.stop(now+.15)}
  }
}
