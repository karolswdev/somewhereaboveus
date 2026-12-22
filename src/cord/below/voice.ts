// What every sound below is built from. A voice owns its nodes and lets them
// go together, so nothing made for a two-second leak is still wired a minute on.
export const R=Math.random
export type Strike=[at:number,level:number]
export interface Kit{noise:AudioBuffer,dust(perSec:number,decay:number):AudioBuffer}

/** Nodes that are made together and released together, once the last of their sources has ended. */
export class Voice{
  readonly bus:GainNode
  private nodes=new Set<AudioNode>()
  private sources=new Map<AudioScheduledSourceNode,number>()
  private left=0
  // What has still to be made, nearer its time: a long sound is not all built on its first frame.
  private waiting:[at:number,more:()=>void][]=[]
  /** `e` is when every source stops; a voice without one runs until it is stopped. */
  constructor(readonly c:BaseAudioContext,out:AudioNode,private kit:Kit,readonly t:number,readonly e:number|undefined,private gone:(v:Voice)=>void){
    this.bus=this.gain(0,out)
  }
  private node<N extends AudioNode>(n:N,to:AudioNode|AudioParam){this.nodes.add(n);n.connect(to as AudioNode);return n}
  // `own`: what was made for this one source alone. It is let go when the source ends, not when the voice does:
  // a tick held for a minute is a hundred of them.
  private run(s:AudioScheduledSourceNode,at:number,until:number|undefined,start:()=>void,own:AudioNode[]=[]){
    const end=this.e===undefined?until:Math.min(until??this.e,this.e)
    // Past the end it would never sound, and not every browser says that such a source has ended.
    if(end!==undefined&&at>=end)return
    this.sources.set(s,at);this.left++
    s.onended=()=>{
      this.sources.delete(s)
      if(own.length)for(const n of [s,...own]){n.disconnect();this.nodes.delete(n)}
      this.left--
      this.seal()
    }
    start()
    if(end!==undefined)s.stop(end)
  }
  /** A voice that scheduled nothing, and has nothing more to make, has nothing to wait for. */
  seal(){if(!this.left&&!this.waiting.length)this.free()}
  /** Something to be made nearer its time: `more` is called once the clock has reached `at`. */
  later(at:number,more:()=>void){this.waiting.push([at,more])}
  /** Every frame, with the audio clock: whatever has come due is made. */
  tend(now:number){
    if(this.left<0||!this.waiting.some(([at])=>at<=now))return
    const due=this.waiting.filter(([at])=>at<=now)
    this.waiting=this.waiting.filter(([at])=>at>now)
    for(const [,more] of due)more()
    this.seal()
  }
  private free(){
    if(this.left<0)return
    this.left=-1
    for(const n of this.nodes)n.disconnect()
    this.gone(this)
  }
  /** Cut every source at `at`. Whatever had not begun by then never will. */
  stop(at:number){
    if(this.left<0)return
    this.waiting.length=0
    for(const [s,from] of this.sources){
      if(from>=at&&s.onended){s.onended=null;this.left--}
      s.stop(at)
    }
    this.seal()
  }
  gain(level:number,to:AudioNode|AudioParam=this.bus){const g=this.node(this.c.createGain(),to);g.gain.value=level;return g}
  filter(type:BiquadFilterType,hz:number,q:number,to:AudioNode=this.bus){
    const f=this.node(this.c.createBiquadFilter(),to)
    f.type=type;f.frequency.value=hz;f.Q.value=q
    return f
  }
  private loop(buffer:AudioBuffer,to:AudioNode,at:number,until?:number,own?:AudioNode[]){
    const s=this.node(this.c.createBufferSource(),to)
    s.buffer=buffer;s.loop=true
    this.run(s,at,until,()=>s.start(at,R()*(buffer.duration-.1)),own)
  }
  noise(to:AudioNode,at=this.t,until=this.e,own?:AudioNode[]){this.loop(this.kit.noise,to,at,until,own)}
  /** Sparse clicks, `perSec` of them, each dying away in about `decay` seconds: grains, crackle, bubbles. */
  dust(to:AudioNode,perSec:number,decay:number,at=this.t,until=this.e){this.loop(this.kit.dust(perSec,decay),to,at,until)}
  osc(type:OscillatorType,hz:number,to:AudioNode|AudioParam,at=this.t,until=this.e,own?:AudioNode[]){
    const o=this.node(this.c.createOscillator(),to)
    o.type=type;o.frequency.value=hz
    this.run(o,at,until,()=>o.start(at),own)
    return o
  }
  lfo(type:OscillatorType,hz:number,depth:number,param:AudioParam,at=this.t,until=this.e){return this.osc(type,hz,this.gain(depth,param),at,until)}
  /** A level that comes up, holds and goes: nothing at `at`, nothing again `len` later. */
  shape(level:number,at:number,len:number,rise=.01,fall=.03,to:AudioNode=this.bus){
    const g=this.gain(0,to)
    g.gain.setValueAtTime(0,at).linearRampToValueAtTime(level,at+rise).setValueAtTime(level,at+len-fall).linearRampToValueAtTime(0,at+len)
    return g
  }
  /** Breath-shaped noise: it swells for `rise` of its length and falls away. Returns the band, so it can be swept. */
  puff(at:number,len:number,hz:number,q:number,level:number,rise=.3,type:BiquadFilterType='bandpass',to:AudioNode=this.bus){
    const g=this.gain(0,to),f=this.filter(type,hz,q,g)
    g.gain.setValueAtTime(0,at).linearRampToValueAtTime(level,at+len*rise).linearRampToValueAtTime(0,at+len)
    f.frequency.setValueAtTime(hz,at)
    this.noise(f,at,at+len+.01,[f,g])
    return f.frequency
  }
  /** Struck noise: a click, a slap or a knock, by where the band sits and how long it lasts. */
  hit(at:number,hz:number,q:number,level:number,decay:number,type:BiquadFilterType='bandpass',to:AudioNode=this.bus){
    const g=this.gain(0,to)
    g.gain.setValueAtTime(0,at).linearRampToValueAtTime(level,at+.003).exponentialRampToValueAtTime(.0001,at+decay)
    const f=this.filter(type,hz,q,g)
    this.noise(f,at,at+decay+.02,[f,g])
  }
  thump(at:number,hz:number,level:number,decay:number,drop=.6,to:AudioNode=this.bus,type:OscillatorType='sine'){
    const g=this.gain(0,to),o=this.osc(type,hz,g,at,at+decay+.02,[g])
    o.frequency.setValueAtTime(hz,at).exponentialRampToValueAtTime(hz*drop,at+decay)
    g.gain.setValueAtTime(0,at).linearRampToValueAtTime(level,at+.004).exponentialRampToValueAtTime(.0001,at+decay)
  }
  /** Struck metal or china: plain partials under one envelope, struck again at each [time, level]. */
  ring(hz:number[],strikes:Strike[],decay:number,to:AudioNode=this.bus){
    if(!strikes.length)return
    const env=this.gain(0,to),at=strikes[0][0],until=strikes[strikes.length-1][0]+decay*7
    for(const [x,l] of strikes)env.gain.setTargetAtTime(l,x,.0015).setTargetAtTime(0,x+.006,decay)
    // The partials end together, and the envelope goes with the last of them.
    hz.forEach((f,i)=>{
      const g=this.gain(.55**i,env)
      this.osc('sine',f,g,at,until,i<hz.length-1?[g]:[g,env])
    })
  }
}
