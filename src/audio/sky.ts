import { Synth, filter, gain } from './synth'
import type { Score } from './score'
import type { Emitter } from './index'
import { spiresEighth } from './spires'

type Point = { x:number, y:number, z:number }
type Anchor = (p:Point, range:number, out:AudioNode) => PannerNode
type Source = AudioScheduledSourceNode
type Jet = { water:GainNode, bell:PannerNode }
const ramp=(x:number)=>{
  x=Math.max(0,Math.min(1,x))
  return x*x*(3-2*x)
}

// Room-owned continuous sources use the same fade and audio-clock cleanup
// as the other realms. Each object has a fixed world-space anchor. Only the
// rushing air and the sliding surface are relative to the rider's ears.
export class Sky {
  private bed: GainNode
  private motion: GainNode
  private response: GainNode
  private wind?: GainNode
  private vents: { whistle:BiquadFilterNode, surface:BiquadFilterNode, pan:StereoPannerNode, sign:number }[]=[]
  private lastProgress=0
  private jets: Jet[]=[]
  private reply=-20
  private lift=0
  private entered=false
  private next=0
  private voice=0
  private orb?: { point:Point, pan:PannerNode }

  constructor(private s:Synth,private score:Score,id:string,bus:GainNode,emitters:Emitter[],pan:Anchor,sources:Source[]){
    const c=s.c
    this.bed=gain(c,1,bus)
    this.motion=gain(c,id==='spires'?0:1,bus)
    this.response=gain(c,1,bus)
    const noise=(pink=false)=>{
      const src=c.createBufferSource()
      src.buffer=pink?s.pink:s.noise
      src.loop=true
      src.start(0,Math.random()*src.buffer.duration)
      sources.push(src)
      return src
    }
    if(id==='spires'){
      // Long falls have a low, continuous impact under the dispersed spray.
      for(const src of emitters.filter(x=>x.kind==='falls')){
        const water=pan(src,12,this.bed)
        water.rolloffFactor=.67
        const jet=noise()
        jet.connect(filter(c,'lowpass',690,gain(c,.22*src.gain,water)))
        jet.connect(filter(c,'bandpass',1970,gain(c,.059*src.gain,water),.86))
        noise(true).connect(filter(c,'bandpass',114,gain(c,.22*src.gain,water),1.25))
      }
      this.wind=gain(c,.55,this.bed)
      for(const sign of [-1,1]){
        const air=c.createStereoPanner()
        air.pan.value=sign*.82
        air.connect(this.wind)
        const gust=noise()
        gust.connect(filter(c,'lowpass',380,gain(c,.145,air)))
        gust.connect(filter(c,'bandpass',sign<0?540:730,gain(c,.041,air),3.7))
        const ear=c.createStereoPanner()
        ear.pan.value=sign*.67
        ear.connect(this.motion)
        const whistle=filter(c,'bandpass',320,gain(c,.185,ear),11)
        const surface=filter(c,'bandpass',1650,gain(c,.073,ear),3.5)
        const draft=noise()
        draft.connect(filter(c,'lowpass',620,gain(c,.29,ear)))
        draft.connect(whistle)
        noise().connect(surface)
        this.vents.push({whistle,surface,pan:ear,sign})
      }
    }else if(id==='masks'){
      const masks=emitters.filter(x=>x.kind==='pool')
      for(const src of masks){
        const water=gain(c,.33,pan(src,4.7,this.motion))
        const jet=noise()
        jet.connect(filter(c,'bandpass',1280,gain(c,.12*src.gain,water),1.12))
        jet.connect(filter(c,'bandpass',3110,gain(c,.047*src.gain,water),1.32))
        jet.connect(filter(c,'lowpass',410,gain(c,.092*src.gain,water)))
        this.jets.push({water,bell:pan(src,5.4,this.response)})
      }
    }else if(id==='apex'){
      // Muted city behind glass, with an electrical edge at the pod.
      const hum=noise(true)
      hum.connect(filter(c,'bandpass',94,gain(c,.36,this.bed),2))
      hum.connect(filter(c,'bandpass',343,gain(c,.095,this.bed),2.6))
      const point=emitters.find(x=>x.kind==='hum')
      if(point){
        this.orb={point,pan:pan(point,3.8,this.response)}
        const glow=pan(point,2.4,this.motion)
        noise().connect(filter(c,'bandpass',2810,gain(c,.028,glow),3))
        noise(true).connect(filter(c,'bandpass',182,gain(c,.104,glow),6))
      }
    }
  }

  private descend(t:number,y:number,active:boolean,progress:number,wind:number){
    const p=active?progress:0
    const gust=.35+.55*ramp(y/46)+.079*Math.sin(t*.57)
    this.wind!.gain.setTargetAtTime(gust,t,.32)
    if(p===this.lastProgress)return
    // The chute supplies velocity from the travelled spline distance.
    // Retain a smaller pitch rise while traversing the constant-speed helix.
    const speed=active ? .75*wind+.25*ramp(p/.8)*(1-ramp((p-.81)/.19)) : 0
    const turn=Math.sin(p*4*Math.PI)
    this.motion.gain.setTargetAtTime(active ? .085+.91*Math.sqrt(speed) : 0,t,.092)
    for(const {sign,pan,surface,whistle} of this.vents){
      whistle.frequency.setTargetAtTime((318+845*speed+56*turn)*(1+sign*.044),t,.08)
      surface.frequency.setTargetAtTime((1510+2460*speed)*(1+sign*.112),t,.12)
      pan.pan.setTargetAtTime(sign*.63+turn*.28,t,.093)
    }
    if(this.lastProgress>.84&&!active){
      // Soft air cushion. A descending sub and two broad, delayed sighs
      // replace hard impact noise when the slide gives way to cloud.
      const pitch=this.score.pitch(0)/2
      const root=this.s.tone('sine',this.response,t,pitch,.134,.072,.16,2.7)
      root.frequency.setValueAtTime(pitch*1.65,t).exponentialRampToValueAtTime(pitch,t+.22)
      this.s.tone('vowel',this.response,t+.06,pitch*2,.055,.16,.29,2.78)
      this.s.burst(this.response,t,420,.194,1.9,.76,.093)
      this.s.burst(this.response,t+.14,1820,.076,2.28,.93,.22)
    }
    this.lastProgress=p
  }

  private chime(index:number,t:number,v:number){
    const {bell}=this.jets[index]
    const root=this.score.pitch([0,2,4,6,7][index%5])*4
    this.s.tone('glass',bell,t,root,.105*v,.012,.13,2.67)
    this.s.tone('sine',bell,t+.008,root*2.003,.036*v,.021,.063,1.56)
    this.s.tone('vowel',bell,t+.072,root/2,.055*v,.21,.23,2.64)
    this.s.burst(bell,t,2100,.075*v,.38)
  }

  private sing(t:number,v:number){
    this.reply=t
    this.lift=v*v
    this.next=t+2.15
    for(let i=0;i<this.jets.length;i++)this.chime(i,t+i*spiresEighth*.5,v)
  }

  private crackle(t:number,steps:number,v:number){
    const pan=this.orb!.pan
    for(let i=0;i<steps;i++){
      const when=t+i*.065+Math.random()*.058
      const hz=1900+Math.random()*3480
      const strength=(.55+.45*Math.random())*v
      this.s.burst(pan,when,hz,.23*strength,.042+Math.random()*.062,1.16,.001)
      this.s.burst(pan,when+.011+Math.random()*.018,hz*.62,.13*strength,.035,.68,.001)
      this.s.tone('glass',pan,when,hz*.72,.012*strength,.001,.002,.073)
    }
  }

  resonate(pos:Point){
    const t=this.s.c.currentTime
    if(this.jets.length&&Math.hypot(pos.x,pos.z)<14.5)this.sing(t,1)
    if(this.orb){
      const p=this.orb.point
      if(Math.hypot(pos.x-p.x,pos.y-p.y,pos.z-p.z)<6.7){
        this.crackle(t,20,1)
        this.next=t+1.55
      }
    }
  }

  update(pos:Point,active:boolean,progress:number,wind:number){
    const t=this.s.c.currentTime
    if(this.wind)this.descend(t,pos.y,active,progress,wind)
    if(this.orb&&t>this.next){
      this.next=t+.18+Math.random()*.52
      this.crackle(t,1+Math.floor(Math.random()*3),.31)
    }
    if(!this.jets.length)return
    // Measure against the circular basin center. Individual water columns
    // deliberately sit at unequal offsets from the rim.
    const d=Math.hypot(pos.x,pos.z)
    const near=ramp((11-d)/4)
    if(!this.entered&&near>.21){
      this.entered=true
      if(t>this.reply+1.5)this.sing(t,.57)
    }
    if(d>11.8)this.entered=false
    if(near>.15&&t>this.next){
      this.next=t+spiresEighth*3
      this.chime((this.voice++*3)%this.jets.length,t,.38*near)
    }
    for(let i=0;i<this.jets.length;i++){
      const phase=t-this.reply-i*spiresEighth*.5
      const pulse=this.lift*ramp(phase/.19)*(1-ramp((phase-.66)/1.74))
      const level=.28+near*(.4+.12*Math.sin(t*2.3+.89*i))+.93*pulse
      this.jets[i].water.gain.setTargetAtTime(level,t,.094)
    }
  }
}
