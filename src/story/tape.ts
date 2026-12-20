import type {Soundtrack} from '../audio'

// Everything the tape plays is made here, from noise and sine waves, and
// passed through one narrow, slightly overdriven channel. No recorded voice.
export type Cue='tap'|'step'|'wet'|'knock'|'clunk'|'rewind'|'pop'|'card'|'breath'
export class Tape{
  private chain?:{c:AudioContext,input:GainNode,hiss:GainNode,duck:(l:number,s?:number)=>void}
  /** Roughly what the needles should read, 0..1. */
  level=0
  constructor(private audio:Soundtrack){}
  private open(){
    if(this.chain)return this.chain
    const t=this.audio.tape()
    if(!t)return
    const {c,out,noise}=t
    // 180 Hz to 4.2 kHz with a soft knee: a quarter-inch machine at 3¾ ips.
    const shaper=c.createWaveShaper()
    const curve=new Float32Array(1025)
    for(let i=0;i<curve.length;i++)curve[i]=Math.tanh(2.2*(i/512-1))/Math.tanh(2.2)
    shaper.curve=curve
    const low=c.createBiquadFilter();low.type='lowpass';low.frequency.value=4200;low.Q.value=.5
    const high=c.createBiquadFilter();high.type='highpass';high.frequency.value=170
    const input=c.createGain()
    input.connect(high);high.connect(shaper);shaper.connect(low);low.connect(out)
    const source=c.createBufferSource()
    source.buffer=noise;source.loop=true
    const tone=c.createBiquadFilter();tone.type='highpass';tone.frequency.value=2400
    const hiss=c.createGain();hiss.gain.value=0
    source.connect(tone);tone.connect(hiss);hiss.connect(low)
    source.start()
    return this.chain={c,input,hiss,duck:t.duck}
  }
  get ready(){return !!this.open()}
  get now(){return this.chain?.c.currentTime??0}
  /** Hiss up, room down: the machine is playing. */
  roll(on:boolean,depth=.3){
    const ch=this.open()
    if(!ch)return
    ch.hiss.gain.setTargetAtTime(on?.05:0,ch.c.currentTime,on?.25:.5)
    ch.duck(on?depth:1,on?.35:.7)
  }
  /** A card on the floor nearby: only the hiss, by distance. */
  whisper(amount:number){
    const ch=this.open()
    if(ch)ch.hiss.gain.setTargetAtTime(.034*amount,ch.c.currentTime,.2)
  }
  private burst(at:number,hz:number,q:number,gain:number,decay:number,pan:number,type:BiquadFilterType='bandpass'){
    const ch=this.chain!,c=ch.c
    const src=c.createBufferSource()
    src.buffer=this.audio.tape()!.noise
    const f=c.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q
    const g=c.createGain()
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gain,at+.004)
    g.gain.exponentialRampToValueAtTime(.0001,at+decay)
    const p=c.createStereoPanner();p.pan.value=pan
    src.connect(f);f.connect(g);g.connect(p);p.connect(ch.input)
    src.start(at,Math.random()*4);src.stop(at+decay+.05)
    src.onended=()=>p.disconnect()
  }
  private thump(at:number,hz:number,gain:number,decay:number,pan:number,drop=.6){
    const ch=this.chain!,c=ch.c
    const o=c.createOscillator(),g=c.createGain(),p=c.createStereoPanner()
    o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(hz*drop,at+decay)
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(gain,at+.003)
    g.gain.exponentialRampToValueAtTime(.0001,at+decay)
    p.pan.value=pan
    o.connect(g);g.connect(p);p.connect(ch.input)
    o.start(at);o.stop(at+decay+.05)
    o.onended=()=>p.disconnect()
  }
  /** Schedule one sound, `delay` seconds from now. pan -1..1, gain 0..1. */
  cue(kind:Cue,delay=0,gain=1,pan=0){
    const ch=this.open()
    if(!ch||gain<=0)return
    const at=ch.c.currentTime+Math.max(0,delay)
    switch(kind){
      // A pencil on the microphone body. Two of these open every take.
      case 'tap':this.burst(at,2900,5,.5*gain,.05,pan);this.thump(at,410,.22*gain,.07,pan,.8);break
      // Leather on a hard floor, from across a room.
      case 'step':this.thump(at,150,.5*gain,.13,pan,.55);this.burst(at+.012,1900,1.4,.2*gain,.07,pan);this.burst(at+.09,900,.8,.07*gain,.16,pan);break
      case 'wet':this.burst(at,700,.7,.3*gain,.3,pan);this.burst(at+.05,2600,1.2,.16*gain,.2,pan);this.thump(at,120,.3*gain,.14,pan);break
      // Knuckles on wood.
      case 'knock':this.thump(at,240,.75*gain,.11,pan,.7);this.burst(at,1300,3,.3*gain,.045,pan);break
      // The transport lever.
      case 'clunk':this.thump(at,84,.8*gain,.2,pan,.5);this.burst(at+.03,3300,2,.24*gain,.035,pan);this.burst(at+.11,1500,2,.1*gain,.05,pan);break
      case 'pop':this.burst(at,3600,.6,.5*gain,.09,pan,'highpass');this.thump(at,520,.3*gain,.06,pan,.4);break
      case 'card':this.burst(at,5200,.9,.12*gain,.11,pan,'highpass');break
      case 'breath':this.burst(at,1100,.5,.07*gain,.9,pan);break
      case 'rewind':{
        // Tape dragged backwards over the heads: a rising chatter.
        const c=ch.c,src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain()
        src.buffer=this.audio.tape()!.noise
        f.type='bandpass';f.Q.value=7
        f.frequency.setValueAtTime(500,at);f.frequency.exponentialRampToValueAtTime(3800,at+1.5)
        const flutter=c.createOscillator(),depth=c.createGain()
        flutter.frequency.setValueAtTime(9,at);flutter.frequency.linearRampToValueAtTime(34,at+1.5)
        depth.gain.value=.2*gain
        g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.3*gain,at+.2)
        g.gain.setValueAtTime(.3*gain,at+1.3);g.gain.linearRampToValueAtTime(0,at+1.6)
        flutter.connect(depth);depth.connect(g.gain)
        src.connect(f);f.connect(g);g.connect(ch.input)
        src.start(at,Math.random()*4);src.stop(at+1.7);flutter.start(at);flutter.stop(at+1.7)
        src.onended=()=>g.disconnect()
      }
    }
    const peak=kind==='rewind'?.5:kind==='card'||kind==='breath'?.15:.9*gain
    window.setTimeout(()=>{this.level=Math.max(this.level,peak)},delay*1000)
  }
  update(dt:number){this.level=Math.max(0,this.level-dt*(this.level>.3?3.5:1.2))}
  stop(){
    if(!this.chain)return
    this.roll(false)
  }
}
