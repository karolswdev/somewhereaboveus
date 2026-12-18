import type { Synth } from './synth'

// VI. Four turns of the same climb. The third brings the descending
// answer into the rests, and the last leaves the high register open.
export const spiresEighth = .3925
export const spiresTuning = 43
const hz = (note:number, cents = 0) => 440 * 2 ** ((note - 69 + (spiresTuning+cents)/100) / 12)
const bass = [29,31,33,26]
const figures = [57,60,67,64,0,0,67,64,55,60,67,0,72,0,71,0]
const extension = [0,0,0,0,71,62,60,0,76,0,0,0,0,0,0,0,79,0,0,0,59,60,0,0,71,0,0,0,0,0,0,0]

export class Spires {
  constructor(private s:Synth, private lead:GainNode, private pads:GainNode,
    private sub:GainNode, private reflections:GainNode) {}

  private pedal(t:number, note:number, span:number) {
    // The strongest bass partials are one and two octaves above the
    // fundamental. A shallow bend lives underneath the shared tape motors.
    this.s.tone('sine', this.sub, t, hz(note), .097, .087, span-.31, 1.87)
    for (const octave of [12,24]) {
      const root = hz(note+octave)
      const voice = this.s.tone('pedal', this.sub, t+.018, root, octave===12 ? .132 : .114,
        .068, span-.26, 1.8)
      voice.frequency.setValueAtTime(root*.993,t+.018)
        .exponentialRampToValueAtTime(root*1.009,t+span*.23)
        .exponentialRampToValueAtTime(root*.989,t+span*.61)
        .exponentialRampToValueAtTime(root,t+span*.96)
    }
  }

  private air(t:number, note:number, span:number) {
    // Hold E and G across each bass change. Let the third voice follow
    // the root so the chord changes without breaking its upper edge.
    for (const sign of [-1,1]) {
      const ear = this.s.c.createStereoPanner()
      ear.pan.value = sign*.71
      ear.connect(this.pads)
      const sources = [note,64,67].map((n,i)=>this.s.tone(i ? 'vowel':'alto',ear,t+i*.039,
        hz(n,sign*(4+i)),[.036,.044,.038][i],.41+.12*i,span-.57,3.8,sign*26))
      this.s.after(sources,()=>ear.disconnect())
    }
  }

  play(t:number, step:number) {
    // Preserve the 1.4 s suspended pickup as two selectable beats.
    if (step < 4) {
      if (!step) {
        this.air(t,57,1.64)
        this.s.tone('sine',this.lead,t,hz(50),.057,.18,.84,3.6)
        this.s.tone('vowel',this.lead,t,hz(57),.086,.16,.68,2.4,-51)
      }
      return
    }
    const n=(step-4)%32, phrase=Math.floor((step-4)/32)
    const bar=Math.floor(n/8), beat=n%8, passing=phrase%2===0
    if (!beat) {
      this.pedal(t,bass[bar],bar===3 && passing ? 6*spiresEighth : 8*spiresEighth)
      this.air(t,[57,60,60,57][bar],8*spiresEighth)
      // The last two turns open up around 675 Hz. Float the octave into
      // the space behind the bell instead of raising the entire mix.
      if (phrase>=2) this.s.tone('sine',this.lead,t+.16,hz(76,-6),.022,.64,1.67,3.2,12)
    }
    if (n===30 && passing) this.pedal(t,28,2*spiresEighth)

    const note=figures[n%16]
    if (note) {
      const amount=(beat===0 ? .179 : note>67 ? .12 : note===67 ? .126 : .15)*(.965+Math.random()*.07)
      this.s.tone('tine',this.lead,t,hz(note),amount,.018,.225,2.14,9)
      this.s.tone('sine',this.lead,t+.004,hz(note+19),amount*.154,.006,.02,.67)
      this.s.tone('sine',this.reflections,t+.22,hz(note,-4),amount*.58,.18,.3,2.75)
    }
    if (phrase<2) return
    const reply=extension[n]
    if (reply) {
      this.s.tone('glass',this.lead,t,hz(reply),reply>71 ? .124 : .078,.022,.21,2.55)
      this.s.tone('tine',this.reflections,t+.09,hz(reply-12),.071,.054,.21,3.7)
    }
    if (phrase===3 && (n===12 || n===22)) {
      const turn=this.s.tone('vowel',this.lead,t,hz(79),.064,.14,.53,2.3)
      turn.frequency.setValueAtTime(hz(79),t)
        .exponentialRampToValueAtTime(hz(74),t+.75)
        .exponentialRampToValueAtTime(hz(76),t+1.07)
    }
  }
}
