import type {Sound} from '../script'
import {R,type Strike,type Voice} from './voice'

// One recipe for every Sound in the script: the ordinary thing a room was
// copied from, heard plainly for a moment. Each is written against the time it
// starts (t), the time it ends (e) and how long that is (d), and must still
// say what it is in half a second or in sixty.

/** Seconds ahead of the clock that a sound's events are made. A leak held beside somebody lasts most of a minute,
 * and made all at once a skipping rope is a thousand nodes in one frame. A few seconds' worth are made, and the
 * rest as they come due (below.ts tends every voice each frame). */
const ahead=3
/** Something that happens again and again from `from` until `until`: `each` makes what happens at x (the i-th)
 * and returns when the next one is. */
function again(v:Voice,from:number,until:number,each:(x:number,i:number)=>number){
  let x=from,i=0
  const more=()=>{
    for(const reach=v.c.currentTime+ahead;x<until&&x<reach;)x=each(x,i++)
    if(x<until)v.later(x-ahead/2,more)
  }
  more()
}

/** A transformer on the mains: mostly twice the supply, with its laminations buzzing over that. */
function mains(v:Voice,level:number){
  const g=v.gain(level)
  v.osc('sine',50,v.gain(.08,g));v.osc('sine',100,v.gain(.14,g))
  v.osc('sawtooth',100,v.filter('bandpass',600,.7,v.gain(.5,g)))
  return g
}
/** Tubes on that transformer: a thin fizz, switched at twice mains. */
export function tubes(v:Voice,level:number){
  const fizz=v.gain(.1,mains(v,level))
  v.noise(v.filter('bandpass',3700,1.1,fizz));v.lfo('square',100,.08,fizz.gain)
}
/** Something drives by: road noise that opens and closes, and (with `motor`) an engine note that bends as it goes. */
function pass(v:Voice,at:number,len:number,level:number,open:number,motor:number){
  const mid=at+len*.46,end=at+len-.04,g=v.gain(0),f=v.filter('lowpass',open*.3,.6,g)
  g.gain.setValueAtTime(level*.03,at).exponentialRampToValueAtTime(level,mid).exponentialRampToValueAtTime(level*.03,end).linearRampToValueAtTime(0,at+len)
  f.frequency.setValueAtTime(open*.3,at).exponentialRampToValueAtTime(open,mid).exponentialRampToValueAtTime(open*.25,end)
  v.noise(f,at,at+len)
  if(!motor)return
  const o=v.osc('sawtooth',motor*1.06,v.filter('lowpass',420,.7,v.gain(.3,g)),at,at+len)
  o.frequency.setValueAtTime(motor*1.06,mid-len*.08).linearRampToValueAtTime(motor*.94,mid+len*.08)
}
/** The rhythm of someone talking with the words taken out: two bands that move, in phrases, the last syllable let fall. */
function talk(v:Voice,to:AudioNode,from:number,e:number,level:number){
  again(v,from,e-.12,x=>{
    for(let n=3+Math.floor(R()*5);n>0&&x<e-.12;n--){
      const len=.08+R()*.12,l=level*(.5+.5*R())*(n===1?.6:1)
      v.puff(x,len,430+R()*330,3.5,l,.35,'bandpass',to).linearRampToValueAtTime(380+R()*300,x+len)
      v.puff(x,len,1100+R()*900,4,l*.6,.3,'bandpass',to).linearRampToValueAtTime(900+R()*1100,x+len)
      x+=len+.02+R()*.05
    }
    return x+.22+R()*.3
  })
}

type Recipe=(v:Voice,t:number,e:number,d:number)=>void
export const recipes:Record<Sound,Recipe>={
  // Skymall, late opening. The tubes, and one that never quite catches.
  hum:(v,t,e)=>{
    tubes(v,1)
    again(v,t+.25+R()*.4,e,x=>{v.hit(x,2600,2,.2,.03);return x+.5+R()*1.4})
  },
  // The wings of a school stage. A big room with nobody in it, and its boards taking up.
  hall:(v,t,e)=>{
    v.noise(v.filter('lowpass',230,.5,v.gain(.3)))
    again(v,t+.2+R()*.2,e-.2,x=>{
      const n=5+Math.floor(R()*5),hz=380+R()*300
      for(let i=0,y=x;i<n;y+=.055*(1-i/(n+3)),i++)v.thump(y,hz*(1+.03*i),.3,.035,.8)
      if(R()<.6)v.thump(x+.55,96,.35,.13,.7)
      return x+1+R()*1.5
    })
  },
  // A fence away, somebody's Saturday. The note sags each time it turns at the end of a row.
  mower:v=>{
    const out=v.gain(.7),far=v.filter('lowpass',1000,.6,out),chop=v.gain(.3,far),o=v.osc('sawtooth',54,v.filter('bandpass',215,1.1,far))
    v.noise(v.filter('bandpass',540,.8,chop));o.connect(v.gain(.3,chop.gain))
    v.lfo('sine',.23,2.6,o.frequency);v.lfo('sine',.31,.16,out.gain)
  },
  // A station roof. The horn says something to everyone and the roof keeps the words.
  platform:(v,t,e)=>{
    v.noise(v.filter('lowpass',200,.5,v.gain(.12)))
    v.hit(t+.04,1300,3,.25,.05)
    talk(v,v.filter('bandpass',1000,1.2,v.filter('lowpass',1700,.7)),t+.2,e,1)
  },
  // A hotel lobby. The car winds down, the chime, the doors roll back and fetch up.
  lift:(v,t,e)=>{
    mains(v,.1)
    again(v,t+.04,e-.3,x=>{
      v.puff(x,.6,250,3,.4,.15).exponentialRampToValueAtTime(120,x+.58)
      v.ring([1130,2770,4390],[[x+.55,.22]],.2)
      v.puff(x+.95,.72,640,.9,.35,.2)
      v.thump(x+.95,118,.3,.08);v.thump(x+1.68,88,.5,.12);v.hit(x+1.68,1500,2,.22,.05)
      return x+4.4
    })
  },
  // The sun room. A pendulum clock on the wall, the same half-second all afternoon.
  tick:(v,t,e)=>{
    again(v,t+.1,e-.03,(x,i)=>{
      const k=i%2?.78:1
      v.hit(x,2700*k,3,.6,.02);v.hit(x+.004,1100*k,3,.35,.04);v.thump(x,620*k,.12,.025,.8)
      return x+.5
    })
  },
  // A hall of coats. One pushed along the rail: the hook scrapes, the wire shoulders knock on.
  hangers:(v,t,e)=>{
    again(v,t+.06,e-.15,x=>{
      v.puff(x,.18+R()*.1,3300+R()*900,5,.25,.2).exponentialRampToValueAtTime(2400,x+.26)
      for(let i=0,n=2+Math.floor(R()*3);i<n;i++){
        const hz=2300+R()*1900
        v.ring([hz,hz*1.47,hz*2.09],[[x+.14+i*(.06+R()*.07),.2*(1-i/5)]],.05+R()*.05)
      }
      return x+.4+R()*.4
    })
  },
  // The kitchen floor. A radio two doors away: a small speaker, a wall, a tune that will not hold still.
  radio:(v,t,e)=>{
    const box=v.filter('bandpass',1150,1.3,v.filter('lowpass',1500,.6))
    for(const [hz,rate,dev] of [[410,.83,55],[655,1.37,80]]){
      const g=v.gain(.1,box),o=v.osc('triangle',hz,g)
      v.lfo('sine',rate,dev,o.frequency);v.lfo('sine',5.3+rate,6,o.frequency);v.lfo('sine',rate*2.9,.07,g.gain)
    }
    talk(v,box,t+.1,e,.5)
    v.noise(v.filter('highpass',2600,.7,v.gain(.012)))
  },
  // The gap in the curtains. One car, the length of the street.
  car:(v,t,e)=>again(v,t,e-.3,x=>{pass(v,x,Math.min(3.8,e-x),1,1300,92);return x+5.5+R()*3}),
  // A church, mid-hymn. Somebody near the back, twice, and the quiet closing over it.
  cough:(v,t,e)=>{
    const one=(x:number,l:number)=>{
      v.puff(x,.22,1250,1.1,l,.07).exponentialRampToValueAtTime(620,x+.2)
      v.puff(x,.16,2500,1.8,l*.4,.06).exponentialRampToValueAtTime(1500,x+.15)
      v.thump(x,170,l*.5,.07)
    }
    v.noise(v.filter('lowpass',240,.5,v.gain(.07)))
    again(v,t+.15,e-.2,x=>{one(x,.8);one(x+.31,.5);if(R()<.4)one(x+.6,.28);return x+2.8+R()*2})
  },
  // A church step. Handfuls of rice: each lands in a third of a second and skitters.
  rice:(v,t,e)=>{
    const g=v.gain(.15)
    v.dust(v.filter('bandpass',4300,.9,v.filter('highpass',1800,.7,g)),320,.0005)
    v.dust(v.filter('bandpass',2300,2,v.gain(.4,g)),30,.001)
    again(v,t+.05,e,x=>{g.gain.setTargetAtTime(1,x,.03).setTargetAtTime(.15,x+.14,.2);return x+.7+R()*.4})
  },
  // Public baths. The attendant's whistle, and the far wall saying it once, duller.
  whistle:(v,t,e)=>{
    const far=v.filter('lowpass',2100,.6,v.gain(.4))
    const blow=(x:number,to:AudioNode)=>{
      const pea=v.gain(1,v.shape(.22,x,.36,.015,.04,to)),o=v.osc('sine',2870,pea,x,x+.37)
      v.lfo('sine',33,160,o.frequency,x,x+.37);v.lfo('sine',33,.3,pea.gain,x,x+.37)
      v.noise(v.filter('bandpass',2900,3,v.gain(.6,pea)),x,x+.37)
    }
    v.noise(v.filter('bandpass',700,.6,v.gain(.04)))
    again(v,t+.1,e-.3,x=>{blow(x,v.bus);blow(x+.3,far);return x+2.5+R()})
  },
  // A car wash, from the back seat. Wet cloth comes round and slaps the glass; the roller motor under it.
  brushes:(v,t,e)=>{
    const cab=v.filter('lowpass',2600,.6),spray=v.gain(.16,cab)
    v.osc('sawtooth',47,v.filter('lowpass',190,.8,v.gain(.15,cab)))
    v.noise(v.filter('highpass',1700,.6,spray));v.lfo('sine',2.7,.07,spray.gain)
    again(v,t+.05,e-.1,x=>{
      v.puff(x,.3,500,.8,.5,.35,'bandpass',cab).exponentialRampToValueAtTime(1500,x+.13).exponentialRampToValueAtTime(600,x+.3)
      v.thump(x+.1,105,.2,.09,.6,cab)
      return x+.36+R()*.04
    })
  },
  // A bus at its stop. A big diesel ticking over, one cylinder lazy, and the brakes letting go of their air.
  engine:(v,t,_e,d)=>{
    const g=v.gain(1),knock=v.gain(.3,g),o=v.osc('sawtooth',31,v.filter('lowpass',250,1.2,v.gain(.4,g)))
    v.noise(v.filter('bandpass',1250,1.4,knock));o.connect(v.gain(.3,knock.gain))
    v.noise(v.filter('bandpass',420,1,v.gain(.25,g)))
    v.lfo('square',31/4,.07,g.gain);v.lfo('sine',.9,.7,o.frequency)
    v.puff(t+d*.6,Math.min(.5,d*.3),4200,.7,.2,.06,'highpass')
  },
  // A lawn. The arm knocks the jet round a notch at a time, then rattles all the way back.
  sprinkler:(v,t,e)=>{
    v.noise(v.filter('highpass',3200,.6,v.gain(.08)))
    again(v,t+.08,e-.05,x=>{
      for(let i=0;i<8&&x<e-.05;i++,x+=.19){v.hit(x,2100,5,.45,.03);v.hit(x+.012,4600,1,.28,.12,'highpass')}
      for(let i=0;i<9&&x<e-.05;i++,x+=.058)v.hit(x,1700,4,.32,.025)
      return x
    })
  },
  // The weir path at dusk. A bicycle coming up behind: the freewheel, and the thumb bell, twice.
  bell:(v,t,e)=>{
    v.osc('sawtooth',17,v.filter('bandpass',3100,4,v.gain(.2)))
    again(v,t+.12,e-.25,x=>{
      const s:Strike[]=[]
      for(const y of [x,x+.42])for(let i=0;i<7;i++)s.push([y+i*.034,i?.16+.07*R():.28])
      v.ring([2210,3540,5330],s,.17)
      return x+2.4+R()*1.5
    })
  },
  // Bath time. The tap full on: the stream, the drumming where it lands, the air it drags under.
  tap:v=>{
    const air=v.filter('bandpass',560,7,v.gain(.7))
    v.noise(v.filter('bandpass',2400,.5,v.gain(.28)));v.noise(v.filter('lowpass',420,.7,v.gain(.3)));v.noise(air)
    v.lfo('sawtooth',6.7,190,air.frequency);v.lfo('sawtooth',10.3,130,air.frequency)
  },
  // Under the porch. The screen door: its spring stretches, it claps to and chatters on the frame.
  screen:(v,t,e)=>{
    again(v,t+.05,e-.3,x=>{
      const o=v.osc('sawtooth',30,v.filter('bandpass',760,6,v.shape(1.5,x,.55,.1,.1)),x,x+.56)
      o.frequency.setValueAtTime(30,x).exponentialRampToValueAtTime(78,x+.55)
      for(const [i,gap] of [0,.17,.27,.33].entries()){
        const y=x+.9+gap,l=.8*.5**i
        v.thump(y,128,l*.4,.09);v.hit(y,2300,1.2,l*.7,.1);v.hit(y+.01,650,2,l*.4,.07)
      }
      return x+3.2+R()
    })
  },
  // The pavement. A skipping rope: over, crack, and both feet down.
  rope:(v,t,e)=>{
    again(v,t+.08,e-.1,x=>{
      v.puff(x,.24,700,2,.3,.75).exponentialRampToValueAtTime(2600,x+.2)
      v.hit(x+.22,3100,1.5,.5,.035);v.hit(x+.223,900,2,.25,.05)
      v.thump(x+.31,140,.2,.07);v.hit(x+.31,1400,1,.12,.05)
      return x+.47
    })
  },
  // Tents in the dark. A zip run up, the nylon settling, and after a while run down again.
  zip:(v,t,e)=>{
    again(v,t+.1,e-.25,(x,i)=>{
      const len=.5+R()*.2,[a,b]=i%2?[250,110]:[95,270]
      const f=v.filter('bandpass',a*20,2.2,v.shape(.5,x,len,.04,.05)),o=v.osc('sawtooth',a,f,x,x+len+.01)
      o.frequency.setValueAtTime(a,x).exponentialRampToValueAtTime(b,x+len)
      f.frequency.setValueAtTime(a*20,x).exponentialRampToValueAtTime(b*14,x+len)
      v.noise(v.gain(.12,f),x,x+len+.01)
      v.puff(x+len+.08,.25,1200,.7,.12,.3)
      return x+1.4+R()*.8
    })
  },
  // Street lamps through trees. Somebody walking home on the pavement, hard heels, not hurrying.
  steps:(v,t,e)=>{
    again(v,t+.12,e-.1,(x,i)=>{
      const l=.65+.3*R(),k=i%2?.92:1
      v.thump(x,220*k,.2*l,.07,.6);v.hit(x+.01,1900*k,1.4,.7*l,.06);v.hit(x+.085,880,.8,.35*l,.13)
      return x+.52+R()*.03
    })
  },
  // A birthday. The match dragged along the box, taking, and then just burning.
  match:(v,t)=>{
    const rasp=v.gain(.6,v.shape(.5,t+.1,.2,.02,.03)),flame=v.gain(0),flick=v.gain(1,flame)
    v.noise(v.filter('bandpass',3800,1.5,rasp),t+.1,t+.31);v.lfo('sawtooth',110,.35,rasp.gain,t+.1,t+.31)
    v.puff(t+.28,.55,4800,.5,.6,.1,'lowpass').exponentialRampToValueAtTime(700,t+.75)
    flame.gain.setValueAtTime(0,t+.4).linearRampToValueAtTime(.14,t+.75)
    v.noise(v.filter('lowpass',380,.6,flick),t+.4);v.lfo('sawtooth',8.3,.3,flick.gain,t+.4);v.lfo('sine',13.1,.25,flick.gain,t+.4)
    v.dust(v.filter('bandpass',2800,1,v.gain(.25)),6,.002,t+.5)
  },
  // A street after rain. Tyres on the wet: mostly hiss, the spray hanging after each one, the gutters still running.
  tyres:(v,t,e)=>{
    v.dust(v.filter('highpass',2800,.7,v.gain(.06)),30,.001)
    again(v,t,e-.3,x=>{
      const len=Math.min(3.2,e-x)
      pass(v,x,len,.5,5200,0);v.puff(x+len*.2,len*.8,2600,.6,.4,.35,'highpass')
      return x+2.2+R()*2
    })
  },
  // The rented house. A kettle on the ring: the roar climbs, the bubbles knock, and it finds its whistle.
  kettle:(v,t,_e,d)=>{
    const g=v.gain(.06),f=v.filter('bandpass',380,.6,g),w=v.gain(0),o=v.osc('sine',2150,w,t+d*.5)
    g.gain.setValueAtTime(.06,t).linearRampToValueAtTime(.45,t+d*.75)
    f.frequency.setValueAtTime(380,t).exponentialRampToValueAtTime(1500,t+d*.8)
    v.noise(f);v.dust(v.filter('lowpass',700,1,v.gain(1.5,g)),60,.004)
    w.gain.setValueAtTime(0,t+d*.55).linearRampToValueAtTime(.2,t+d*.92)
    o.frequency.setValueAtTime(2150,t+d*.55).exponentialRampToValueAtTime(2640,t+d*.95)
    v.lfo('sine',47,28,o.frequency,t+d*.5);v.noise(v.filter('bandpass',2500,8,v.gain(1.5,w)),t+d*.5)
  },
  // A window seat. The air going past the skin, the vent overhead, two engines not quite together.
  cabin:v=>{
    const pair=v.filter('lowpass',330,.7,v.gain(.09))
    v.noise(v.filter('lowpass',900,.5,v.gain(.5)));v.noise(v.filter('bandpass',3100,.8,v.gain(.05)))
    v.osc('sawtooth',118,pair);v.osc('sawtooth',119.3,pair)
  },
  // A wet windscreen. The flasher relay, closing high and opening low, and the engine waiting with it.
  indicator:(v,t,e)=>{
    v.osc('sawtooth',27,v.filter('lowpass',150,.8,v.gain(.05)));v.noise(v.filter('lowpass',300,.5,v.gain(.05)))
    again(v,t+.1,e-.03,(x,i)=>{
      const k=i%2?.68:1
      v.hit(x,2300*k,3,.7,.02);v.hit(x+.006,900*k,3,.3,.04);v.thump(x,520*k,.2,.025,.8)
      return x+.357
    })
  },
  // A hall table. Two gongs and a clapper between them: ring-ring, and nobody comes.
  phone:(v,t,e)=>{
    again(v,t+.08,e-.2,x=>{
      const a:Strike[]=[],b:Strike[]=[]
      for(const y of [x,x+.6])for(let i=0;i<10;i++)(i%2?b:a).push([y+i*.04,.2])
      v.ring([1380,2890,4470],a,.1);v.ring([1610,3310,5090],b,.1)
      return x+3
    })
  },
  // The attic. A set left on a channel that closed down: hiss, crackle, the frame buzz. Nothing under it.
  static:v=>{
    v.noise(v.filter('highpass',420,.5,v.gain(.3)));v.dust(v.gain(.5),25,.0008)
    v.osc('sawtooth',50,v.filter('bandpass',1500,.7,v.gain(.04)))
  },
  // Breakfast. Tea stirred, the china dull with the tea in it, then the spoon knocked twice on the rim.
  spoon:(v,t,e)=>{
    again(v,t+.1,e-.1,x=>{
      const cup:Strike[]=[]
      for(let n=5+Math.floor(R()*3);n>0&&x<e-.1;n--,x+=.2+R()*.06){cup.push([x,.15+.12*R()]);v.hit(x,2600,2,.1,.03)}
      v.ring([1930,3370,5210],cup,.06);v.ring([2760,4450],[[x+.12,.3],[x+.3,.24]],.14)
      return x+1+R()
    })
  },
  // The room below. Something on standby, the air, a car two streets off. It is the quietest thing here.
  room:(v,t,e)=>{
    mains(v,.09);v.noise(v.filter('lowpass',260,.5,v.gain(.1)))
    again(v,t+(e-t)*.12,e-.3,x=>{pass(v,x,Math.min(5.5,e-x),.22,520,0);return x+9+R()*7})
  }
}
// Measured, not heard: analysis/cord-sounds.mjs renders every recipe and these bring them to one loudness.
export const trim:Record<Sound,number>={hum:.6,hall:1,mower:.5,platform:1.8,lift:.8,tick:1.4,hangers:.8,radio:.9,car:.55,cough:.7,rice:.55,
  whistle:.7,brushes:.65,engine:.6,sprinkler:1.1,bell:.6,tap:.6,screen:.75,rope:1.1,zip:1,steps:1,match:.6,tyres:.45,kettle:.5,cabin:.65,
  indicator:1.1,phone:.6,static:.5,spoon:.65,room:1}
