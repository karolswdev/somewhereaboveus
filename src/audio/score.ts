import { Synth, gain, filter, hall } from './synth'
import { Emerge, cathedral, durationV, scaleV } from './emerge'
import { Spires, spiresEighth, spiresTuning } from './spires'

const movements = ['I', 'II', 'III', 'IV', 'V', 'VI'] as const
export type Movement = 'Auto' | typeof movements[number]
const scales = [
  [50,52,53,55,57,59,60,62], // D Dorian
  [54,56,57,59,61,62,64,66], // F# minor
  [50,52,54,55,57,59,61,62], // D major
  [52,53,55,57,59,60,62,64], // E Phrygian
  scaleV(0,0), // V follows its live harmony
  [50,52,53,55,57,59,60,62]  // D Dorian
]
const tuning = [17,-31,55,31,11,spiresTuning]
const bells = [
  50,57,60,64,65,67,72,53, 60,64,67,72,74,76,72,69,
  57,64,67,71,72,77,79,60, 67,71,81,79,77,76,72,69
]
const clouds = [
  [26, 42, 48, 64, 76], [29, 48, 57, 63, 65], [33, 52, 60, 64, 67], [36, 55, 59, 64, 79]
]
const horns = [[50,54,57,59,61], [49,53,57,59,61], [45,49,52,54,54], [45,49,52,54,54]]
const keys = [[55,59,62],[55,58,62],[50,54,57,61]]
const eighth = [.24525, .315625, .33542, 2.855 / 8]
const hz = (note: number, cents: number) => 440 * 2 ** ((note - 69 + cents / 100) / 12)

function glide(param: AudioParam, value: number, t: number, duration: number) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t)
  else {
    const held = param.value
    param.cancelScheduledValues(t)
    param.setValueAtTime(held, t)
  }
  param.setTargetAtTime(value, t, duration)
}

// A phrase is always 32 eighth notes. Crossings change voicing and acoustics
// independently of the transport, including when a tail crosses a tempo change.
export class Score {
  private synth: Synth
  private emerge: Emerge
  private spires: Spires
  private aura: GainNode
  private ascent: GainNode
  private late: ReturnType<typeof cathedral>
  private attunement = 0
  private ascendancy = 0
  private inHall = false
  private nextAura = 0
  private nextAscent = 0
  private harmony = scaleV(0,0)
  private halo: GainNode
  private discVoices: GainNode
  private nextHalo = 0
  private base = { wet: .36, cutoff: 2400, choir: .84 }
  private height = 0
  private dream = 0
  private disc = 0
  private lead: GainNode
  private pads: GainNode
  private shimmer: GainNode
  private brass: GainNode
  private bass: GainNode
  private percussion: GainNode
  private space: GainNode
  private swell: GainNode
  private air: BiquadFilterNode
  private heads: {mod: OscillatorNode, pan: StereoPannerNode}[] = []
  private time: number
  private section = 0
  private cycle = 0
  private step = 0

  private mode: Movement
  private queue: { time: number, section: number, harmony?: number[], beat: boolean, sources: AudioScheduledSourceNode[] }[] = []
  private audible: number

  constructor(synth: Synth, out: AudioNode, mode: Movement = 'Auto') {
    this.mode = mode
    this.section = this.audible = mode === 'Auto' ? 0 : movements.indexOf(mode)
    this.synth = synth
    const c = synth.c
    this.time = c.currentTime + .09
    this.air = filter(c, 'lowpass', 2400, out)
    this.swell = gain(c, 1, this.air)
    this.space = gain(c, .36, this.swell)
    const chamber = hall(c, 6.85, filter(c, 'lowpass', 3300, this.space))
    this.lead = gain(c, 1, this.swell)
    this.pads = gain(c, .84, filter(c, 'lowpass', 1420, this.swell))
    this.brass = gain(c, .84, this.swell)
    this.bass = gain(c, 1, this.swell)
    this.percussion = gain(c, .8, out)
    this.shimmer = gain(c, .72, chamber)
    this.emerge = new Emerge(synth, this.lead, this.pads, this.bass, this.shimmer)
    this.spires = new Spires(synth, this.lead, this.pads, this.bass, this.shimmer)
    this.late = cathedral(c, chamber, this.air)
    this.aura = gain(c, 0, this.air)
    this.ascent = gain(c, 0, this.air)
    this.aura.connect(chamber)
    this.ascent.connect(gain(c, 1.36, chamber))
    this.discVoices = gain(c, 0, this.pads)
    this.halo = gain(c, 0, this.swell)
    this.halo.connect(chamber)
    this.lead.connect(chamber)
    this.pads.connect(filter(c, 'lowpass', 1780, chamber))
    this.brass.connect(gain(c, 1.53, chamber))

    // Two slow, independently modulated tape heads. Keep the sub centered.
    for (const sign of [-1, 1]) {
      const pan = c.createStereoPanner()
      pan.pan.value = sign
      pan.connect(this.swell)
      const delay = c.createDelay(.1)
      delay.delayTime.value = sign < 0 ? .022 : .033
      const mod = c.createOscillator()
      mod.frequency.value = sign < 0 ? .29 : .43
      const depth = c.createGain()
      depth.gain.value = .0024
      mod.connect(depth).connect(delay.delayTime)
      mod.start()
      this.pads.connect(gain(c, .6, delay))
      this.brass.connect(gain(c, .73, delay))
      this.lead.connect(gain(c, .13, delay))
      delay.connect(pan)
      this.heads.push({mod, pan})
    }
  }

  dispose() {
    this.late.dispose()
    for (const {mod, pan} of this.heads) {
      mod.stop()
      mod.disconnect()
      pan.disconnect()
    }
  }

  room(wet: number, cutoff: number, choir: number, sub: number, drums: number, inHall = false) {
    const t = this.synth.c.currentTime
    this.inHall = inHall
    this.base = { wet, cutoff, choir }
    this.mix(t)
    glide(this.bass.gain, sub, t, .8)
    glide(this.percussion.gain, drums, t, .68)
  }

  // The score clock never slows. Alter the hall and spectral balance around
  // each room's own settings while leaving the rhythmic timeline untouched.
  private mix(t: number) {
    const {wet, cutoff, choir} = this.base
    const aura = this.attunement + (this.inHall ? .36 : 0)
    const rise = this.ascendancy
    glide(this.space.gain, wet + .19 * this.dream + .14 * this.height + .09 * aura, t, .4)
    glide(this.air.frequency, cutoff * (1 - .25 * this.dream - .07 * this.height), t, .27)
    glide(this.pads.gain, choir * (1 + .26 * this.disc), t, .44)
    glide(this.shimmer.gain, .72 + .28 * this.height + .31 * this.disc + .18 * aura + .21 * rise, t, .4)
    glide(this.aura.gain, aura, t, .61)
    // On release the world has already eased out. Let the syllable stop
    // promptly while the diffuse reflections continue ringing.
    glide(this.ascent.gain, rise, t, rise > 0 ? .21 : .095)
    glide(this.late.depth.gain, .17 * aura + .19 * rise, t, .51)
    glide(this.late.feedback.gain, .62 + .14 * this.attunement + .042 * rise, t, .57)
    glide(this.halo.gain, Math.max(this.disc, this.height), t, .34)
    glide(this.discVoices.gain, this.disc, t, .27)
  }

  motion(height: number, dream: number, disc: number, attunement = 0, ascendancy = 0) {
    const c = this.synth.c, t = c.currentTime
    if (height !== this.height || dream !== this.dream || disc !== this.disc ||
      attunement !== this.attunement || ascendancy !== this.ascendancy) {
      this.height = height
      this.dream = dream
      this.disc = disc
      this.attunement = attunement
      this.ascendancy = ascendancy
      this.mix(t)
    }
    // Both layers use the audible chord. They belong to the transport,
    // so the Hall can dissolve into the Disc without cutting a syllable.
    if ((attunement > .01 || this.inHall) && t >= this.nextAura) {
      this.nextAura = t + 2.71
      for (const sign of [-1,1]) {
        const pan = c.createStereoPanner()
        pan.pan.value = sign * .73
        pan.connect(this.aura)
        const root = this.pitch(sign < 0 ? 0 : 4)
        const notes = [
          this.synth.tone('alto', pan, t, root*2, .032, 1.32, 1.98, 5.2),
          this.synth.tone('sine', pan, t+.24, root*4+sign*.82, .015, 1.26, 1.46, 4.77),
          this.synth.tone('glass', pan, t+.46, root*8, .006, 1.57, .81, 5.8)
        ]
        this.synth.after(notes, () => pan.disconnect())
      }
    }
    if (ascendancy < .005) this.nextAscent = 0
    else if (t >= this.nextAscent) {
      this.nextAscent = t + 2.12
      const chord = [0,2,4,7,1].map((degree,i)=>this.pitch(degree)*(i===4 ? 4 : 2))
      for (const sign of [-1,1]) {
        const pan = c.createStereoPanner()
        pan.pan.value = sign * .65
        pan.connect(this.ascent)
        const voices = chord.map((frequency,i)=>{
          const when = t + i*.12
          const target = frequency * 2**(sign*6/1200)
          const voice = this.synth.tone(i%2 ? 'bowed' : 'alto',pan,when,target,.062-.006*i,
            .88+i*.13,1.35,5.78)
          voice.frequency.setValueAtTime(target * .962, when)
            .exponentialRampToValueAtTime(target, when+.91+i*.08)
          return voice
        })
        this.synth.after(voices, () => pan.disconnect())
      }
    }
    // A soft choir for the floor lights, and higher, slowly beating partials
    // above the floor. Stereo voices overlap even in the sparse piano bars.
    if (Math.max(height, disc) < .02 || t < this.nextHalo) return
    this.nextHalo = t + 1.65
    for (const sign of [-1, 1]) {
      const pan = c.createStereoPanner()
      pan.pan.value = sign * .76
      pan.connect(this.halo)
      const hz = this.pitch(sign < 0 ? 0 : 4)
      const notes = [
        this.synth.tone('sine', pan, t, hz * 4, .032, .71, 1.06, 3.75),
        this.synth.tone('sine', pan, t, hz * 4 + sign * .61, .016, .88, .91, 4.1),
        this.synth.tone('glass', pan, t + .09, hz * 8, .009, .65, .71, 4.16)
      ]
      this.synth.after(notes, () => pan.disconnect())
      if (disc > .01) {
        // Keep the vocal layer on the ensemble bus. It can fade off the
        // disc independently even when the visitor rises into the shimmer.
        const voice = c.createStereoPanner()
        voice.pan.value = sign * .53
        voice.connect(this.discVoices)
        const note = this.synth.tone('choir', voice, t, hz * 2, .038, .52, .97, 3.9)
        this.synth.after([note], () => voice.disconnect())
      }
    }
  }

  private sync() {
    const now = this.synth.c.currentTime
    while (this.queue.length && this.queue[0].time <= now) {
      const event = this.queue.shift()!
      this.audible = event.section
      if (event.harmony) this.harmony = event.harmony
    }
    return this.audible
  }

  get activeMovement() { return movements[this.sync()] }

  pitch(key: number) {
    const index = this.sync()
    // Degrees past the top of a shorter scale carry on into the next octave.
    const scale=index===4 ? this.harmony : scales[index], n=scale.length
    return hz(scale[((key%n)+n)%n], tuning[index]) * 2**Math.floor(key/n)
  }

  select(mode: Movement) {
    if (mode === this.mode) return
    this.mode = mode
    if (mode === 'Auto') return // Finish what is playing, then continue the journey.
    const dest = movements.indexOf(mode)
    const now = this.synth.c.currentTime
    this.sync()
    // Leave the audible beat intact. Only replace unsounded notes in the
    // look-ahead window and retain the acoustic tails of all earlier voices.
    const next = this.queue.findIndex(e => e.beat && e.time >= now + .04)
    if (next >= 0) {
      if (this.queue[next].section === dest && dest === this.section) return
      this.time = this.queue[next].time
      for (const event of this.queue.splice(next))
        for (const src of event.sources) src.stop(now)
    } else if (dest === this.section) return
    else this.time = Math.max(now + .04, this.time)
    glide(this.swell.gain, 1, this.time, .09)
    this.section = dest
    this.step = this.cycle = 0
    this.schedule(now + 2.4)
  }

  schedule(until: number) {
    this.sync()
    this.time = Math.max(this.time, this.synth.c.currentTime + .01)
    while (this.time < until) {
      const n = this.step % 32, phrase = Math.floor(this.step / 32)
      const time = this.time, section = this.section
      const step = this.step++
      const end = this.step === (section===5 ? 132 : 32 * [8, 4, this.cycle % 2 ? 4 : 14, 8, 18][section])
      const harmony = section === 4 ? scaleV(phrase,n) : undefined
      this.time += section===5 ? (step<4 ? .35 : spiresEighth) : section===4 ? durationV(phrase) : eighth[section]
      const sources = this.synth.stage(() => {
        if (!section) this.mallets(time, n, phrase)
        else if (section === 1) this.fanfare(time, n, phrase)
        else if (section === 2) this.rhodes(time, n, phrase)
        else if (section === 3) this.celesta(time, n, phrase)
        else if (section === 4) this.emerge.play(time,n,phrase)
        else this.spires.play(time,step)
        if (end && !section) {
          this.cloud(time, [45, 50, 57, 64], 0, 3.6)
          this.synth.tone('sine', this.shimmer, this.time, hz(76, 8), .038, .43, 1.8, 3.8)
          this.time += 1.8
        }
      })
      this.queue.push({ time, section, harmony, beat: n % 2 === 0, sources })
      if (end) {
        this.step = 0
        if (this.mode === 'Auto') {
          this.section = (section + 1) % movements.length
          if (!this.section) this.cycle++
        } else this.section = movements.indexOf(this.mode)
      }
    }
  }

  private cloud(t: number, chord: number[], cents: number, duration: number) {
    chord.forEach((note, i) => {
      for (const d of [-7, 6]) {
        // The second half of the fanfare blooms outward as new voices enter.
        const voice = this.synth.c.createStereoPanner()
        voice.pan.value = Math.sign(d) * (cents < 0 ? .69 : .49)
        voice.connect(this.pads)
        const osc = this.synth.tone('choir', voice, t, hz(note, cents + d), (cents < 0 ? .067 : .033) + .005 * i,
          .32 + .15 * Math.random(), duration * .54, 2.95)
        this.synth.after([osc], () => voice.disconnect())
      }
    })
  }

  private mallets(t: number, n: number, phrase: number) {
    const note = bells[n]
    const entrance = phrase === 0 ? Math.min(.89, .04 + n / 29) : 1
    const velocity = entrance * (.35 + .65 * (note - 50) / 31) * (.93 + Math.random() * .14)
    this.synth.tone('glass', this.lead, t, hz(note, 17), .141 * velocity, .025, .134, .72, 13)
    if (n % 4 === 2) {
      this.synth.tone('sine', this.shimmer, t, hz(note + 12, 21), .025 * entrance, .18, .16, 1.94)
    }
    // Short, high-frequency surface noise around each attack.
    this.synth.burst(this.lead, t, 2670, .006, .21)
    if (phrase === 7 && n === 31) {
      this.synth.tone('sine', this.lead, t, hz(83, 17), .033, .13, .02, 4.1)
    }
    const change = [0,6,16,22].indexOf(n)
    if (change < 0 || phrase < 2 || (phrase === 7 && n >= 22)) return
    const [root, ...chord] = clouds[change]
    const duration = (change % 2 ? 10 : 6) * eighth[0]
    this.synth.tone('bass', this.bass, t, hz(root, 17), .092, .068, duration - .22, .82)
    if (change === 1) this.synth.tone('sine', this.bass, t, hz(41, 15), .077, .16, 1.99, .66)
    this.cloud(t, chord, 17, duration)
    if (phrase >= 4 && Math.random() > .38)
      this.synth.tone('glass', this.pads, t, hz(chord[3], 12), .074, .57, .41, 3.2)
  }

  private fanfare(t: number, n: number, phrase: number) {
    const bar = Math.floor(n / 8), beat = n % 8
    if (beat >= 5) return
    if (phrase >= 2 && !beat)
      this.cloud(t, [[50,54,57],[49,53,56],[49,54,57],[49,52,57]][bar], -31, 2.56)
    const note = horns[bar][beat]
    const accent = .249 + Math.random() * .025
    const grace = bar >= 2 && beat === 3
    this.synth.tone('brass', this.brass, t, hz(note, -31), accent,
      .046, grace ? .053 : beat === 4 ? .17 : .14, grace ? .25 : 1.08, -64)
    if (grace) this.synth.tone('brass', this.brass, t + .157, hz(56, -31), .141, .04, .075, .38, -40)
    this.synth.tone('choir', this.pads, t + .01, hz(note + 12, -38), .052, .089, .23, 3)
  }

  // IV. The octave pedals, +31 cent drift and late drum entrance come
  // from the second film. The celesta and wordless answer trade places
  // above the Em7 / Fmaj7 change every two bars.
  private celesta(t: number, n: number, phrase: number) {
    const step = n % 16, bar = n % 8, f = n >= 16
    const beat = eighth[3], span = beat * 16
    const pitch = (note: number) => hz(note, tuning[3])
    const opening = phrase === 0, groove = phrase >= 5
    const exit = phrase === 7 && f
    if (!step) {
      const chord = opening ? [60,64,67,71,74] : f ? [57,60,64,72] : [55,59,64,74]
      this.cloud(t, chord, tuning[3], span * 1.57)
      // Slow, beating upper partials reach the listener only through the hall.
      this.synth.tone('sine', this.shimmer, t, pitch(chord[1]+12), .056, 1.3, 3.5, 6)
      if (!opening) {
        const bass = pitch(f ? 29 : 40)
        this.synth.tone('bass', this.bass, t, bass, f ? .152 : .129, .077, 4.68, 2.5, -12)
        this.synth.tone('sine', this.bass, t, bass*2, .066, .18, 4.6, 2.4)
      }
    }
    // Let the small bright hammer partial die away well before the body.
    const strike = (phrase % 2 ? [0,5,8,11,14] : [0,3,7,10,14]).indexOf(step)
    if (strike >= 0 && !(exit && step > 8)) {
      const line = opening ? [76,79,83,86,79] :
        f ? [81,76,72,79,76] : [83,79,74,76,71]
      const freq = pitch(line[phrase % 3 === 1 ? 4-strike : strike])
      const level = (strike === 0 ? .099 : .064) * (groove ? .82 : 1)
      this.synth.tone('celesta', this.lead, t, freq, level, .024, .085, 2.72, 12)
      this.synth.tone('sine', this.lead, t, freq * 2.73, level * .18, .008, .016, .57)
      this.synth.tone('glass', this.shimmer, t + beat * 1.5, freq / 2, level * .54, .08, .13, 2.1)
    }
    // A reedy vowel bends between sustained notes. Leave enough air for
    // the bells to come through on the alternate phrases.
    if (phrase >= 2 && (step === 2 || step === 9) && !exit) {
      const up = phrase % 2 === 0
      const line = f ? [69,72,76] : [67,71,74]
      const start = pitch(line[step === 2 ? 0 : 1])
      const end = pitch(line[step === 2 ? 1 : up ? 2 : 0])
      const voice = this.synth.tone('vowel', this.brass, t, start, up ? .068 : .05, .49, 1.52, 2.75)
      voice.frequency.setValueAtTime(start, t + 1.18).exponentialRampToValueAtTime(end, t + 1.62)
    }
    if (!groove || (exit && step >= 8)) return
    if (!bar || bar === 1 || bar === 5 || f && bar === 3) {
      const when = t + (bar ? beat / 2 : 0)
      const drum = this.synth.tone('bass', this.percussion, when, 126, .232, .005, .045, .34)
      drum.frequency.setValueAtTime(126, when).exponentialRampToValueAtTime(68, when+.036)
        .exponentialRampToValueAtTime(43, when+.17)
    }
    if (bar === 2 || bar === 6) {
      this.synth.tone('sine', this.percussion, t, 207, .093, .002, .008, .22, 185)
      this.synth.burst(this.percussion, t, 1690, .385, .4)
      this.synth.burst(this.shimmer, t + .017, 2600, .23, .6)
    }
    if (bar % 2) this.synth.burst(this.percussion, t, 4930, .081, .26, 1.4)
  }

  private rhodes(t: number, n: number, phrase: number) {
    const bar = Math.floor(n / 8), beat = n % 8
    const drums = this.cycle % 2 === 0 && ((phrase >= 2 && phrase < 6) || (phrase >= 8 && phrase < 12))
    const answer = phrase >= 4 && phrase < 12
    const intensity = phrase < 2 ? .38 : drums ? .93 : .875
    // D is common to all three voicings. Sustain it under the spacious
    // opening bars so the last key decay stays audible in dry rooms.
    if (phrase < 2 && !beat)
      this.synth.tone('choir', this.pads, t, hz(50, 55), .034, .33, 8 * eighth[2] - .12, 1.65)
    if (!beat && bar !== 3) {
      keys[bar].forEach((note, i) => this.synth.tone('keys', this.lead,
        t + .01 * i, hz(note, 55), (drums ? .125 : .112) * intensity, .019, .29, bar === 2 ? 12 : 5.2, 23))
    }
    if (beat % 2 === 0 && (answer || bar % 2 === 0)) {
      let note = [62,66,73,69][beat / 2]
      if (answer && bar === 1 && beat === 4) note = 76
      if (answer && beat === 6 && Math.random() < .38) note = bar % 2 ? 74 : 64
      const amount = drums ? .132 : .164
      this.synth.tone('keys', this.lead, t, hz(note, 55), amount * intensity, .021, .26, 4.5, 18)
    }
    // Tape-stop dip at the end of the quiet prelude, then the drum machine.
    if (phrase === 1 && n === 30 && this.cycle % 2 === 0) {
      const glide = this.synth.tone('keys', this.lead, t, hz(69, 55), .043, .025, .25, .48)
      glide.frequency.setValueAtTime(hz(69,55), t).exponentialRampToValueAtTime(175,t + .49)
    }
    if (phrase === 7 && n === 30) {
      // A gliding, vowel-like cry precedes the return of the drums.
      const call = this.synth.tone('brass', this.pads, t, 468, .115, .085, .092, .86)
      call.frequency.setValueAtTime(468, t).exponentialRampToValueAtTime(710, t + .12)
        .exponentialRampToValueAtTime(579, t + .44)
    }
    if (phrase >= 6 && phrase < 8 && !beat) {
      for (let i=0; i<4; i++) {
        const when = t + Math.random() * 1.7
        this.synth.tone('sine', this.lead, when, 2130 + 800 * Math.random(), .011, .04, .023, .26, -450)
        this.synth.burst(this.lead, when, 3300, .04, .64, 2)
      }
    }
    if (!drums) return
    if (beat === 0 || beat === 5 || beat === 1 || (beat === 6 && bar % 2)) {
      const start = t + (beat === 1 || beat === 6 ? eighth[2] * 2/3 : 0)
      const kick = this.synth.tone('bass', this.percussion, start, 170, .455, .003, .064, .22)
      kick.frequency.setValueAtTime(170, start).exponentialRampToValueAtTime(74, start + .036)
        .exponentialRampToValueAtTime(39, start + .112)
      this.swell.gain.setValueAtTime(1, start).linearRampToValueAtTime(.26, start + .01)
        .linearRampToValueAtTime(1, start + .25)
    }
    if (beat === 2 || beat === 6) {
      this.synth.tone('sine', this.percussion, t, 256, .35, .001, .009, .145, 300)
      this.synth.tone('sine', this.percussion, t, 1183, .075, .001, .008, .14)
      this.synth.burst(this.percussion, t, 3670, 1.01, .286)
    }
    if (beat % 2) this.synth.burst(this.percussion, t, 7600, .204, .36, 1.6)
    if (beat === 4) {
      this.synth.burst(this.percussion, t + .053, 3580, .23, .62, 6)
      this.synth.tone('sine', this.lead, t + .05, 1134, .075, .023, .071, .83, 130)
    }
  }
}
