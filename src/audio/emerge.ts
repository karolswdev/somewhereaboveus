import { Synth, filter, gain } from './synth'

// Movement V. See specs/emerge_soundtrack_spec.json for the two clocks,
// the measured pitch centers and the changes in stereo width.
const b = [47,49,51,52,54,56,58,59]
const ab = [44,46,48,49,51,53,55,56]
const d = [50,52,54,55,57,59,61,62]
const e = [52,54,56,57,59,61,63,64]
const cSharpMinor = [49,51,52,54,56,57,59,61]
const pitch = (note:number, drift = 0) => 440 * 2 ** ((note - 69 + (.11 + drift/100)) / 12)

export function durationV(phrase: number) {
  return (phrase < 6 ? 10.75 : phrase === 6 ? 18.15 : 9.815) / 32
}

// Interactive notes follow the audible harmony, including its borrowed
// chords. The independently scheduled look-ahead must not retune them.
export function scaleV(phrase: number, step: number) {
  if (phrase === 5 && step < 11) return d
  if (phrase === 6) return ab
  if (phrase < 6) return step < (phrase === 5 ? 22 : 16) ? b : ab
  return phrase % 2 ? e : cSharpMinor
}

export class Emerge {
  constructor(private s:Synth, private lead:GainNode, private pads:GainNode,
    private bass:GainNode, private shimmer:GainNode) {}

  private strings(t: number, notes: number[], level: number, span: number, width: number) {
    for (const sign of [-1,1]) {
      const pan=this.s.c.createStereoPanner()
      pan.pan.value=sign*width
      pan.connect(this.pads)
      const voices=notes.map((note,i)=>{
        const offset=sign*(width*11 + Math.random()*2)
        const weight = width > .86 && i < 2 ? .54 : 1
        return this.s.tone(i%2 ? 'alto' : 'bowed',pan,t+.055*i,pitch(note,offset),
          level*weight, .38 + .13*i + Math.random()*.15, span - 1.15, 5.3, sign*27)
      })
      this.s.after(voices,()=>pan.disconnect())
    }
  }

  private threshold(t: number, n: number) {
    // At 64.5 s the rolled attacks fall away. In their place a pair of
    // slowly bending vowels echo up an octave, then hang in the room.
    if (!(n%8)) {
      const i=n/8
      const root=[63,68,75,80][i]
      const voice=this.s.tone('alto',this.pads,t,pitch(root),.067-i*.009,1.05,3.8,5.6)
      voice.frequency.setValueAtTime(pitch(root-1),t).exponentialRampToValueAtTime(pitch(root),t+1.12)
      this.s.tone('sine',this.shimmer,t+.23,pitch(root,7),.063,1.34,2.4,6.15)
    }
    if (!n) this.strings(t,[56,63,68],.029,9.1,.83)
    if (n===16) this.strings(t,[56,61,63,68],.021,9.2,.72)
    if (n%4===0) this.s.tone('vowel',this.lead,t,pitch(n%8?75:68),.031,.22,.46,3.2)
  }

  play(t: number,n: number,phrase: number) {
    if (phrase === 6) return this.threshold(t,n)
    if (phrase < 6) {
      const scale=scaleV(phrase,n)
      const roll=scale===b ? [54,59,61,63,66,70,71] : scale===ab ? [51,56,58,60,63,67,68] : [57,62,64,66,69,73,74]
      const step=phrase===5 ? n%11 : n%16
      if (!step) {
        const velocity=scale===d ? .053 : .036
        this.strings(t,[roll[0],roll[1],roll[2],roll[4],roll[5]],velocity,phrase===5?3.7:5.38,.88)
        // A slightly unstable fifth dominates the first half's spectrum.
        const center=pitch(roll[4])
        const thread=this.s.tone('vowel',this.lead,t,center,.057,.59,phrase===5?2.36:4.08,3.7)
        thread.frequency.setValueAtTime(center*.981,t).exponentialRampToValueAtTime(center*1.013,t+1.24)
          .exponentialRampToValueAtTime(center*.993,t+2.42).exponentialRampToValueAtTime(center,t+3.3)
      }
      if (step < 4) {
        // Bowed arpeggio with an answering voice fanning out in stereo.
        for (let i=0;i<2;i++) {
          const key=roll[(step*2+i)%7]
          const when=t+i*.156
          this.s.tone(i ? 'bowed' : 'alto',this.lead,when,pitch(key),.061,.107,.18,2.18,-31)
          this.s.tone('alto',this.shimmer,when+.31,pitch(key,7),.055,.23,.17,3.4)
        }
      }
      if (step===5) this.s.tone('glass',this.shimmer,t,pitch(roll[4]+12),.026,.22,.27,5)
      return
    }

    // The second half narrows towards a centered, very low pair of open
    // fifths. The same 9.815 s cell changes its bass at each repetition.
    const major=phrase%2===1, crest=phrase>=9 && phrase<=12, coda=phrase===17
    const base=major?28:25
    if (!n) {
      const chord=major?[52,56,59,63,66]:[49,56,59,63,64]
      this.strings(t,chord,coda?.022:crest?.042:.036,9.82,.38)
      this.s.tone('bass',this.bass,t,pitch(base),coda?.052:.088,.35,8.66,4.35)
      this.s.tone('sine',this.bass,t+.1,pitch(base+7),.053,.47,8.21,4.8)
      // Support the pedal on small speakers with the measured upper
      // octave pair, without needing to turn up the 35–41 Hz fundamentals.
      this.s.tone('vowel',this.bass,t+.18,pitch(base+24),.071,.55,8.21,4.1)
      this.s.tone('sine',this.bass,t+.47,pitch(56),.052,.82,7.53,4.3)
      this.s.tone('vowel',this.lead,t,pitch(63),.055,.61,8.1,5.2)
    }
    if (!(n%8) && !coda)
      this.s.tone('sine',this.bass,t,pitch(base+12),.036,.14,.53,2.71)
    const attack=[0,2,4,7,10,14,16,18,21,24,27,30].indexOf(n)
    if (attack>=0 && (!coda || n<17)) {
      const note=(major?[64,66,66,64,63,68,64,66,66,64,63,68]:[64,66,68,68,64,61,68,66,63,63,68,61])[attack]
      const accent=n%8===0 ? 1 : .76
      const volume=(coda?.071:.13)*accent*(.95+.1*Math.random())
      this.s.tone('keys',this.lead,t,pitch(note),volume,.038,.29,3.05,10)
      this.s.tone('glass',this.lead,t+.019,pitch(note+12,4),volume*.34,.068,.26,2.8)
      this.s.tone('sine',this.shimmer,t+.32,pitch(note+12),volume*.65,.24,.64,3.15)
    }
    if (crest && !(n%8)) {
      const note=(major?[78,80,78,83]:[80,75,76,75])[n/8]
      const upper=this.s.tone('vowel',this.lead,t,pitch(note),.067,.31,1.76,3.77)
      upper.frequency.setValueAtTime(pitch(note-2),t).exponentialRampToValueAtTime(pitch(note),t+.24)
    }
  }
}

// The diffuse hall is already decorrelated stereo. A quiet, damped return
// adds a longer tail progressively without allocating another impulse buffer.
export function cathedral(c:BaseAudioContext,hall:AudioNode,out:AudioNode) {
  const delay=c.createDelay(.5)
  delay.delayTime.value=.377
  const depth=gain(c,0,out)
  const feedback=gain(c,.62,delay)
  const damp=filter(c,'lowpass',1730,depth,-3)
  hall.connect(delay)
  delay.connect(damp)
  damp.connect(feedback)
  return {depth,feedback,dispose(){delay.disconnect();damp.disconnect();feedback.disconnect()}}
}
