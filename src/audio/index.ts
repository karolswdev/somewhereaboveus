import { Score, type Movement } from './score'
import { Synth, gain, filter, hall } from './synth'
import { Sky } from './sky'
export type { Movement } from './score'

type Point = { x: number, y: number, z: number }
export type Emitter = Point & { kind: 'falls' | 'pool' | 'wind' | 'hum', gain: number }
type Gate = Point & {target:string}
type Environment = {
  attunement?: number
  ascendancy?: number
  altitude?: number
  timeScale?: number
  rides?: { cocoon?: number, choir?: number, wind?: number, active?: boolean, progress?: number }
}
export type SoundKind = 'resonance' | 'monolith' | 'organ' | 'bubble' | 'brush' | 'rustle' | 'wade' | 'lap' | 'splash' | 'shutter' | 'shimmer' | 'swell' | 'arrival' | 'convergence' | 'threshold' | 'filament' | 'handoff' | 'print' | 'projector'
type Levels = { voice:number, music: number, ambience: number, master: number, muted: boolean }
const rooms = ['mall','arcade','lobby','suite','wardrobe','procession','curtain','organ','cathedral','maze','emerge','apex']
const baths = ['ritual','pool','gallery','terrace','masks']
const night = ['pyramids','forest','temple','citadel','gorge']
const paved = ['canal','villa','cloud','bubbles','spores','park','spires','citadel','gorge']
// Each original room answers Dream Resonance with its own overtone, voiced
// on the current chord: [timbre, scale degrees, octave multiple, level, release].
type Timbre = 'glass' | 'choir' | 'celesta' | 'vowel' | 'bowed' | 'tine' | 'keys' | 'sine'
const overtones: Record<string, [Timbre, number[], number, number, number]> = {
  mall: ['glass', [4, 7], 4, .03, 5.4], arcade: ['celesta', [2, 4, 7], 8, .022, 3.6],
  lobby: ['glass', [0, 4], 8, .024, 4.6], suite: ['vowel', [2, 4], 2, .034, 4.8],
  wardrobe: ['choir', [4], 4, .02, 4.2], procession: ['bowed', [0, 4], 1, .03, 6.2],
  curtain: ['celesta', [4, 7, 9], 8, .018, 4.4], organ: ['keys', [0, 4, 7], 2, .034, 5.6],
  cathedral: ['bowed', [0, 2], .5, .042, 7], ritual: ['choir', [0, 4], 2, .03, 6],
  pool: ['tine', [2, 7], 4, .03, 3.8], gallery: ['glass', [2, 4], 8, .02, 4.2],
  valley: ['vowel', [4, 7], 2, .03, 5.2], reservoir: ['tine', [0, 4], 2, .034, 4.4],
  citadel: ['bowed', [2, 4], 1, .03, 6], bubbles: ['celesta', [0, 2, 4, 7], 8, .016, 2.8],
  spores: ['vowel', [0, 2], 4, .022, 4.6], desert: ['sine', [4, 7], 2, .04, 6.4],
  park: ['tine', [0, 4, 7], 4, .026, 3.4], gorge: ['glass', [4, 9], 4, .026, 6.2],
  pyramids: ['sine', [0, 4], 1, .05, 7.2], forest: ['celesta', [2, 7], 4, .022, 4.8],
  temple: ['choir', [0, 4, 7], 4, .018, 5.6], canal: ['tine', [2, 4], 4, .026, 4.2],
  villa: ['keys', [0, 4], 2, .03, 4.6], cloud: ['vowel', [0, 4, 7], 2, .028, 6.6]
}
const clamp = (x: number) => Number.isFinite(x) ? Math.min(1, Math.max(x, 0)) : 0
// Avoid sending endless sub-audible automation changes as damped values settle.
const control = (x: number) => Math.round(clamp(x) * 512) / 512

// Each room owns only its direct sound. Shared tails continue after its sources fade.
class Room {
  readonly surface: 'tile' | 'stone' | 'soil'
  readonly bus: GainNode
  private sources: AudioScheduledSourceNode[] = []
  private pools: PannerNode[] = []
  private synth: Synth
  private foot = 0
  private distance = 0
  private drop = 0
  private score: Score
  private sky?: Sky
  private slide?: GainNode
  private wind?: GainNode
  private reverb: ConvolverNode
  private windSpeed = 0
  private previews: {gate: Gate, level: GainNode, target: number}[] = []
  private last = new Map<SoundKind, number>()
  private id: string

  constructor(synth: Synth, score: Score, dry: GainNode, reverb: ConvolverNode, id: string, emitters: Emitter[], gates: Gate[]) {
    this.score = score
    this.id = id
    this.reverb = reverb
    this.synth = synth
    const c = synth.c
    const indoor = rooms.includes(id), wet = baths.includes(id), dark = night.includes(id)
    this.surface = wet ? 'tile' : indoor || paved.includes(id) ? 'stone' : 'soil'
    this.bus = gain(c, 0, dry)
    const send = gain(c, wet ? .9 : id === 'organ' ? .92 : indoor ? .54 : .11, reverb)
    this.bus.connect(send)
    this.bus.gain.setTargetAtTime(1, c.currentTime, .43)
    if (id === 'emerge') score.room(.84, 2670, 1.05, .86, .46, true)
    else if (id === 'spires') score.room(.38, 2430, .86, .96, .72)
    else if (id === 'apex') score.room(.56, 2630, .94, .94, .69)
    else if (id === 'masks') score.room(.64, 3250, .86, .92, .75)
    else if (id === 'sanctum') score.room(.6, 2230, .98, .93, .57)
    else if (wet) score.room(.73, 3760, .64, .82, .76)
    else if (indoor) {
      const nave = id === 'organ' || id === 'cathedral' || id === 'maze'
      score.room(nave ? .89 : .49, nave ? 2590 : 3090, nave ? 1.18 : .92, .91, id === 'arcade' ? 1 : .86)
    } else if (id === 'disc') score.room(.83, 2950, 1.11, .83, .56)
    else if (dark) score.room(.6, 1620, 1.07, 1.1, .59)
    else score.room(.24, 2150, .75, .94, .72)
    const ambient: Emitter['kind'] = indoor || wet ? 'hum' : 'wind'
    this.bed(ambient, this.bus, .45)
    const spatial: (PannerNode | StereoPannerNode)[] = []
    const anchor = (p: Point, range: number, out:AudioNode = this.bus) => {
      const pan = this.pan(p, range, out)
      spatial.push(pan)
      return pan
    }
    if (id==='spires' || id==='masks' || id==='apex')
      this.sky = new Sky(synth, score, id, this.bus, emitters, anchor, this.sources)
    for (const source of emitters) {
      const {kind, gain: amount} = source
      if ((id==='spires' && kind==='falls') || (id==='masks' && kind==='pool') || (id==='apex' && kind==='hum')) continue
      const pan = anchor(source, kind === 'falls' ? 6 : 3.5)
      pan.rolloffFactor = .63
      this.bed(kind, pan, Math.max(0, Math.min(2, amount)))
      if (kind === 'pool') this.pools.push(pan)
    }
    if (id === 'pool' || id === 'gallery') {
      this.slide = gain(c, 0, this.bus)
      this.bed('falls', this.slide, 1.8)
    }
    if (id === 'park') {
      // Separate noise offsets on either side give the car an open-air draft.
      this.wind = gain(c, 0, this.bus)
      for (const sign of [-1, 1]) {
        const ear = c.createStereoPanner()
        ear.pan.value = sign * .85
        ear.connect(this.wind)
        this.bed('wind', ear, 1.65)
        spatial.push(ear)
      }
    }
    if (id === 'mall') {
      for (const sign of [-1,1]) this.resonance(anchor({x:sign * 6.37, y:2.6, z:-20.5}, 3.2), true)
    }
    if (id === 'ritual') this.resonance(anchor({x:0, y:1.55, z:0}, 3.4), false)
    for (const gate of gates) {
      const pan = anchor({...gate, y:gate.y + 1.67}, 4.5)
      const water = baths.includes(gate.target) || ['canal','reservoir','bubbles','valley','citadel'].includes(gate.target)
      const interior = rooms.includes(gate.target)
      const filterNode = filter(c, 'lowpass', water ? 1180 : interior ? 480 : 650, pan)
      const level = gain(c, 0, filterNode)
      pan.connect(gain(c, interior || water ? .62 : .28, reverb))
      this.previews.push({gate, level, target:0})
      this.bed(interior ? 'hum' : water ? 'falls' : 'wind', level, interior ? .96 : water ? .39 : .83)
    }
    this.synth.after(this.sources, () => {
      for (const src of this.sources) src.disconnect()
      for (const pan of spatial) pan.disconnect()
      this.bus.disconnect()
      send.disconnect()
    })
  }

  private pan(pos: Point, range: number, out:AudioNode = this.bus) {
    const node = this.synth.c.createPanner()
    node.distanceModel = 'inverse'
    node.refDistance = range
    node.rolloffFactor = 1.16
    node.positionX.value = pos.x
    node.positionY.value = pos.y
    node.positionZ.value = pos.z
    node.connect(out)
    return node
  }

  private resonance(out: AudioNode, belt: boolean) {
    const c = this.synth.c
    const noise = c.createBufferSource()
    noise.buffer = this.synth.pink
    noise.loop = true
    noise.start(0, Math.random() * noise.buffer.duration)
    const breath = gain(c, 1, out)
    const pulse = c.createOscillator()
    pulse.frequency.value = belt ? 2.185 : .107
    const depth = c.createGain()
    depth.gain.value = belt ? .27 : .39
    pulse.connect(depth).connect(breath.gain)
    pulse.start()
    this.sources.push(noise, pulse)
    if (belt) {
      noise.connect(filter(c, 'bandpass', 133, gain(c, .27, breath), 4))
      noise.connect(filter(c, 'bandpass', 710, gain(c, .088, breath), 2.5))
    } else {
      const sub = filter(c, 'lowpass', 85, gain(c, .73, breath))
      noise.connect(filter(c, 'highpass', 42, sub))
      noise.connect(filter(c, 'bandpass', 2850, gain(c, .058, breath), 1.5))
    }
  }

  private bed(kind: Emitter['kind'], bus: AudioNode, scale: number) {
    const c = this.synth.c
    const level = gain(c, 1, bus)
    const drift = c.createOscillator()
    drift.frequency.value = .055 + .23 * Math.random()
    const mod = c.createGain()
    mod.gain.value = kind === 'wind' ? .6 : .21
    drift.connect(mod).connect(level.gain)
    drift.start()
    this.sources.push(drift)
    const source = c.createBufferSource()
    source.buffer = kind === 'hum' ? this.synth.pink : this.synth.noise
    source.loop = true
    source.playbackRate.value = .7 + Math.random() * .28
    if (kind === 'hum') {
      // Low air resonances excited by broadband room tone. The faint
      // variation per emitter keeps nearby spaces from ringing in unison.
      const soft = filter(c, 'lowpass', 640, gain(c, .104 * scale, level))
      source.connect(filter(c, 'highpass', 38, soft))
      source.connect(filter(c, 'bandpass', 84 + 24 * Math.random(), gain(c, .088 * scale, level), 2.1))
    } else if (kind === 'wind') {
      source.connect(filter(c, 'lowpass', 340, gain(c, .149 * scale, level)))
      source.connect(filter(c, 'bandpass', 730, gain(c, .02 * scale, level), 2.8))
    } else {
      const falls = kind === 'falls'
      source.connect(filter(c, 'lowpass', falls ? 1420 : 580, gain(c, (falls ? .155 : .067) * scale, level)))
      source.connect(filter(c, 'bandpass', falls ? 3470 : 2160, gain(c, .031 * scale, level)))
    }
    source.start(0, Math.random() * source.buffer.duration)
    this.sources.push(source)
  }

  play(kind: Exclude<SoundKind, 'shutter'>, pos: Point, value: number) {
    const s = this.synth, t = s.c.currentTime
    const cooldown = kind === 'shimmer' ? .5 : kind === 'swell' ? 3 : kind === 'convergence' ? 9 : kind === 'threshold' ? 2.4 : kind === 'filament' ? .22 : kind === 'rustle' ? .85 : kind === 'brush' ? .36 : kind === 'wade' ? .12 : kind === 'lap' ? .085 : 0
    if (t - (this.last.get(kind) ?? -1) < cooldown) return
    this.last.set(kind, t)
    const p = this.pan(pos, kind === 'monolith' || kind === 'swell' || kind === 'arrival' || kind === 'convergence' ? 8 : kind === 'organ' ? 3.2 : 1.95)
    const v = clamp(value)
    const sources: AudioScheduledSourceNode[] = []
    if (kind === 'resonance' || kind === 'monolith') {
      const chord = [0, 2, 4].map(key => this.score.pitch(key))
      const answer = kind === 'monolith'
      if (!answer) this.sky?.resonate(pos)
      // The stone reply reaches the listener primarily as room reflections.
      p.connect(gain(s.c, answer ? 1.24 : .74, this.reverb))
      sources.push(...s.resonate(p, chord, v, answer))
      const voice = overtones[this.id]
      if (voice && !answer) {
        const [timbre, degrees, octave, level, release] = voice
        degrees.forEach((key, i) => sources.push(s.tone(timbre, p, t + .34 + .13 * i,
          this.score.pitch(key) * octave, level * v, .22 + .05 * i, .3, release)))
      }
    } else if (kind === 'projector') {
      // A few perforations catching at the gate. The same 24 Hz
      // mechanism is audible in the projectionist's recovered cuts.
      p.connect(gain(s.c,.42,this.reverb))
      for(let j=0;j<7;j++){
        const level=.094*Math.sin((j+1)*Math.PI/8)*v
        sources.push(s.burst(p,t+j/24,1240,level,.052))
      }
      sources.push(s.tone('sine',p,t,144,.034*v,.038,.16,.28))
    } else if (kind === 'print') {
      p.connect(gain(s.c, .72, this.reverb))
      sources.push(s.burst(p,t,225,.29*v,.27),s.burst(p,t+.028,2630,.066*v,.19),
        s.tone('sine',p,t,159,.059*v,.002,.004,.31,240))
    } else if (kind === 'shimmer') {
      // Pressed glass answering a footstep: a few high partials, barely there.
      const root = this.score.pitch([0, 2, 4, 7][Math.floor(Math.random() * 4)]) * 8
      p.connect(gain(s.c, .9, this.reverb))
      sources.push(
        s.tone('glass', p, t, root, .017 * v, .05, .12, 2.6),
        s.tone('celesta', p, t + .09, root * 1.5, .009 * v, .03, .06, 2.1),
        s.tone('sine', p, t + .17, root * 2.003, .005 * v, .08, .1, 3.1)
      )
    } else if (kind === 'swell' || kind === 'arrival') {
      // A warm chord that opens slowly and leaves through the hall.
      const arriving = kind === 'arrival'
      const [root, third, fifth] = [0, 2, 4].map(key => this.score.pitch(key))
      p.connect(gain(s.c, arriving ? 1.5 : 1.1, this.reverb))
      const attack = arriving ? 1.7 : 1.25, level = (arriving ? .034 : .046) * v
      sources.push(
        s.tone('vowel', p, t, root, level, attack, 1.4, 5.2),
        s.tone('choir', p, t + .12, fifth, level * .7, attack * 1.1, 1.2, 5.6),
        s.tone('vowel', p, t + .2, third * 2, level * .46, attack * 1.2, 1., 5.),
        s.tone('glass', p, t + attack * .8, root * 4, level * .34, .5, .4, 6.2),
        s.tone('sine', p, t, root * .5, level * .9, attack, 1.6, 4.4)
      )
    } else if (kind === 'convergence') {
      // Root, fifth and octave stacked into one long breath of the hall.
      const root = this.score.pitch(0), fifth = this.score.pitch(4)
      p.connect(gain(s.c, 1.6, this.reverb))
      const level = .036 * v
      sources.push(
        s.tone('sine', p, t, root * .5, level, 2.2, 2.4, 7.6),
        s.tone('vowel', p, t, root, level, 2.4, 2.2, 7.8),
        s.tone('choir', p, t + .3, fifth, level * .8, 2.6, 2., 7.4),
        s.tone('vowel', p, t + .7, root * 2, level * .6, 2.6, 1.8, 7.),
        s.tone('choir', p, t + 1.2, fifth * 2, level * .34, 2.8, 1.6, 6.6),
        s.tone('glass', p, t + 2.6, root * 4, level * .3, .7, .6, 6.8),
        s.tone('glass', p, t + 3.4, fifth * 4, level * .2, .7, .6, 6.2)
      )
    } else if (kind === 'threshold') {
      // The air of a doorway: one soft partial of the room beyond.
      const root = this.score.pitch([0, 4, 2][Math.floor(clamp(value) * 2.99)])
      p.connect(gain(s.c, 1.2, this.reverb))
      sources.push(
        s.tone('vowel', p, t, root, .012, 1.1, .8, 3.4),
        s.tone('sine', p, t + .2, root * 3, .004, .9, .6, 3.)
      )
    } else if (kind === 'handoff') {
      // Paper clicks twice, metal rattles and glass keeps a clear high tail.
      if(value===1||value===2){
        const glass=value===2, hz=this.score.pitch(glass?5:1)*4
        for(const [j,ratio] of (glass?[1,2.01,3.98]:[1,1.31,2.68,1.09]).entries())
          sources.push(s.tone('sine',p,t+j*(glass?.009:.061),hz*ratio,.039/(1+j),.002,.02,glass?1.62:.26))
      }else{
        const cloth=value===3
        for(let i=0;i<(cloth?5:2);i++)
          sources.push(s.burst(p,t+i*(cloth?.058:.109),cloth?760+i*115:2400-i*860,.043,cloth?.63:.085))
      }
    } else if (kind === 'filament') {
      const root = this.score.pitch(Math.round(clamp(value/7)*7)) * 4
      p.connect(gain(s.c, 1.1, this.reverb))
      sources.push(
        s.tone('glass', p, t + .12, root, .012, .08, .2, 3.6),
        s.tone('sine', p, t + .3, root * 1.5, .005, .2, .3, 4.2)
      )
    } else if (kind === 'organ') {
      const root = this.score.pitch(Math.round(clamp(value/7)*7))
      sources.push(
        s.tone('keys', p, t, root, .178, .052, .55, 4.4),
        s.tone('choir', p, t + .009, root * 2.004, .041, .16, .43, 4.2),
        s.tone('sine', p, t, root * 1.5, .066, .13, .4, 3.3),
        s.tone('sine', p, t, root * .5, .072, .077, .51, 3.7)
      )
    } else if (kind === 'bubble') {
      const root = this.score.pitch([0,2,4,7][Math.floor(Math.random()*4)]) * 4
      sources.push(
        s.tone('sine', p, t, root, .063 * v, .009, .032, .97, -605),
        s.tone('glass', p, t + .027, root * 1.5, .039 * v, .036, .01, 1.41),
        s.burst(p, t, 1550, .066 * v, .17)
      )
    } else if (kind === 'lap') {
      // The robe draws water up gently. A short lower wash rolls back
      // towards the hem, followed by little pockets of escaping air.
      const amount = .06 + v * .16, pitch = .78 + Math.random() * .46
      const returnTime = .14 + .18 * Math.random()
      sources.push(
        s.burst(p, t, 290 * pitch, amount * .72, 1.3, .92, .17),
        s.burst(p, t + .085, 1010 * pitch, amount * .27, .93, .88, .11),
        s.burst(p, t + returnTime, 470 * pitch, amount * .39, .87, .97, .12)
      )
      // Short, rising pitches at random intervals as different-sized
      // bubbles break. Scatter the brighter drops around the second crest.
      for (let i=0; i<8+Math.floor(v*8); i++) {
        const when = t + .05 + Math.random() * (returnTime + .24)
        const hz = 265 + 1570 * Math.random() ** 2
        const level = amount * (.08 + .084 * Math.random()) * Math.sqrt(400/hz)
        const bubble = s.tone('sine', p, when, hz, level, .002, .003, .095)
        bubble.frequency.setValueAtTime(hz, when).exponentialRampToValueAtTime(hz*1.41, when+.022)
        if (i < v * 7) sources.push(s.burst(p, when, hz * 2.4, amount * .15, .16))
        sources.push(bubble)
      }
    } else if (kind === 'brush' || kind === 'rustle') {
      const weight = v * (kind === 'brush' ? .079 : .042)
      for (let i=0; i<5; i++)
        sources.push(s.burst(p, t + .047*i, 1100 + Math.random()*1580,
          weight * Math.sin((i+1)*Math.PI/6), .4 + Math.random()*.22))
    } else {
      const landing = kind === 'splash'
      const weight = (landing ? .61 : .32) * v
      sources.push(
        s.burst(p, t, 280, weight, landing ? 1.1 : .53),
        s.burst(p, t + .036, 865, weight * .6, landing ? 1.45 : .78),
        s.burst(p, t + .079, 1950, weight * .39, landing ? 1.82 : .48)
      )
      // Scatter the return wash behind the impact. Droplets sit under it
      // with smaller pitch bends than the bubble chimes.
      for (let i=0; i<(landing ? 8 : 3); i++)
        sources.push(s.burst(p, t + .11 + i*.073, 430 + Math.random()*970,
          weight * .18 * Math.exp(-i*.26), .52 + Math.random()*.38))
      for (let n=0; n<(landing ? 17 : 5); n++)
        sources.push(s.tone('sine', p, t + Math.random()*(landing ? .64 : .21),
          265 + Math.random()*(landing ? 1290 : 510), weight * .031, .006, .009, .18, -310))
    }
    s.after(sources, () => p.disconnect())
  }

  /** What is underfoot here: a few realms have their own ground. */
  private ground(pos: Point): Room['surface'] | 'wood' | 'carpet' | 'sand' {
    switch (this.id) {
      case 'suite': return 'wood'
      case 'wardrobe': return 'carpet'
      case 'cathedral': return Math.abs(pos.x) < 3 ? 'carpet' : this.surface
      case 'desert': return 'sand'
      case 'mall': {
        // The wine runner of the upper floor: both galleries, the two end
        // decks and the spur to the Forest gate.
        const x = Math.abs(pos.x), z = Math.abs(pos.z)
        const runner = (x > 10.95 && x < 13.45 && z < 31.6) || (z > 29.1 && z < 31.6 && x < 13.45) ||
          (x < 1.25 && pos.z < -31.6 && pos.z > -33.9)
        return pos.y > 5.5 && runner ? 'carpet' : this.surface
      }
      // Two woodland realms are walked mostly on masonry: the Forest's tiled
      // promenade and plaster walk, the Temple's flagged path, stair and terrace.
      case 'forest': return Math.abs(pos.x) < 2.1 && pos.z > -30 && pos.z < 20 ? 'stone' : this.surface
      case 'temple': return pos.z < -3 || (Math.abs(pos.x) < .93 && pos.z < 23.5) ? 'stone' : this.surface
      // The Spires' arrival runway is carpet laid on the stone deck.
      case 'spires': return Math.abs(pos.x) < 1.4 && pos.z > 14 && pos.z < 24 ? 'carpet' : this.surface
      case 'masks': {
        // The colonnade's centre runner and the two beside it.
        const x = Math.abs(pos.x)
        return (x < .63 && pos.z > 9.3 && pos.z < 65.1) || (Math.abs(x - 3.57) < .89 && pos.z > 12 && pos.z < 65.4) ? 'carpet' : this.surface
      }
      default: return this.surface
    }
  }

  update(dt: number, speed: number, pos: Point, wet: boolean, ride: number, altitude = 0, rides?: Environment['rides']) {
    const s = this.synth, t = s.c.currentTime
    const wind = control(rides?.wind ?? 0)
    this.sky?.update(pos, !!rides?.active, clamp(rides?.progress ?? 0), wind)
    for (const preview of this.previews) {
      const {x,y,z} = preview.gate
      const d = Math.hypot(pos.x-x, pos.y-y-1.67, pos.z-z)
      const a = clamp((4.5 - d)/3.7), close = clamp((2 - d)/1.4)
      // Over the last two metres the far room swells around the listener.
      const target = a*a*(3-2*a) * (1 + .6*close*close*(3-2*close))
      if (target !== preview.target) {
        preview.target = target
        preview.level.gain.setTargetAtTime(target, t, .077)
      }
    }
    if (this.slide && (ride > 0 || this.slide.gain.value > .0001))
      this.slide.gain.setTargetAtTime(clamp(ride), t, .09)
    if (this.wind && wind !== this.windSpeed) {
      this.windSpeed = wind
      this.wind.gain.setTargetAtTime(wind, t, .19)
    }
    const contact = 1 - clamp(altitude / 1.4)
    if (wet || ride > 0 || rides?.active || !contact) this.distance = 0
    else this.distance += dt * Math.min(speed, 6)
    if (speed > .35 && this.distance >= 1.48) {
      this.distance = 0
      const ground = this.ground(pos)
      const soil = ground === 'soil', tile = ground === 'tile'
      const p = s.c.createStereoPanner()
      p.pan.value = this.foot++ % 2 ? .14 : -.14
      p.connect(this.bus)
      const vel = contact * clamp(speed / 3.4) * (.8 + Math.random() * .2)
      const footstep = ground === 'wood' ? [
        // Parquet: a dry knock with the board's own note, heel then toe.
        s.burst(p, t, 330, .2 * vel, .14, 1.4),
        s.burst(p, t + .012, 1900, .04 * vel, .07),
        s.tone('sine', p, t, 172, .06 * vel, .002, .004, .16, 180),
        s.tone('sine', p, t + .085, 214, .022 * vel, .002, .003, .1, 120)
      ] : ground === 'carpet' ? [
        // Pile swallows the click and leaves a soft low press.
        s.burst(p, t, 170, .22 * vel, .2, .7, .008),
        s.tone('sine', p, t, 82, .04 * vel, .004, .006, .2, 120)
      ] : ground === 'sand' ? [
        // Dry sand gives under the foot and runs a moment after it.
        s.burst(p, t, 820, .11 * vel, .36, .6, .03),
        s.burst(p, t + .05, 2300, .035 * vel, .3, .7, .04),
        s.burst(p, t + .16, 1300, .03 * vel, .22, .6, .03)
      ] : [
        s.burst(p, t, soil ? 470 : 225, .28 * vel, .32),
        s.burst(p, t + .028, soil ? 1360 : 2630, (soil ? .045 : .066) * vel, soil ? .48 : .19),
        s.tone('sine', p, t, tile ? 159 : 103, .052 * vel, .002, .004, .31, 240)
      ]
      s.after(footstep, () => p.disconnect())
    }
    if (this.pools.length && t > this.drop) {
      this.drop = t + .6 + Math.random() * 2.8
      const pan = this.pools[Math.floor(Math.random() * this.pools.length)]
      s.burst(pan, t, 1930, .10, 1.08)
      for (let i = 0; i < 6; i++) {
        const hz = 340 + Math.random() * 1110
        s.tone('sine', pan, t + Math.random() * .3, hz, .017, .007, .01, .23, -640)
      }
    }
  }

  fade() {
    const t = this.synth.c.currentTime
    this.bus.gain.setTargetAtTime(0, t, .31)
    for (const {level} of this.previews) level.gain.setTargetAtTime(0, t, .18)
    for (const src of this.sources) src.stop(t + 2.34)
  }
}

export class Soundtrack {
  private ctx?: AudioContext
  private synth?: Synth
  private score?: Score
  private master?: GainNode
  private recording?: GainNode
  private bed?: GainNode
  private speech?:{source:AudioBufferSourceNode,fader:GainNode,start:number}
  // The recorder's moving-coil meter reads the last 40 ms of the tape.
  tapeLevel(){
    const buffer=this.speech?.source.buffer
    if(!this.speech||!buffer||!this.ctx)return 0
    const samples=buffer.getChannelData(0)
    const end=Math.min(samples.length,Math.floor((this.ctx.currentTime-this.speech.start)*buffer.sampleRate))
    let squared=0,count=0
    for(let i=Math.max(0,end-Math.round(.04*buffer.sampleRate));i<end;i+=8){
      squared+=samples[i]*samples[i];count++
    }
    return Math.min(1,4.7*Math.sqrt(squared/Math.max(1,count)))
  }
  private take=-1
  private buffer?:Promise<AudioBuffer|undefined>
  private revision=0

  cue(n:number){
    const c=this.ctx
    if(!c||n<0||this.take===n&&this.buffer)return
    this.take=n
    this.buffer=fetch('/tape/'+String(n).padStart(3,'0')+'.mp3')
      .then(r=>r.ok?r.arrayBuffer():Promise.reject())
      .then(bytes=>c.decodeAudioData(bytes)).catch(()=>undefined)
  }
  stopTape(){
    this.revision++
    const c=this.ctx
    if(!c||!this.speech)return
    const {source,fader}=this.speech
    fader.gain.setTargetAtTime(0,c.currentTime,.028)
    source.stop(c.currentTime+.14)
    this.speech=undefined
    this.bed?.gain.setTargetAtTime(1,c.currentTime,.31)
  }
  async speak(n:number){
    this.stopTape()
    this.cue(n)
    const revision=this.revision
    const c=this.ctx,buffer=await this.buffer
    if(!c||!this.recording||!buffer||revision!==this.revision||n!==this.take)return 0
    return this.runTape(buffer,.42)
  }
  async playMinute(buffer:Promise<AudioBuffer>){
    this.stopTape()
    const token=this.revision
    const mixed=await buffer.catch(()=>undefined)
    if(!mixed||token!==this.revision)return 0
    return this.runTape(mixed,.094)
  }
  private runTape(buffer:AudioBuffer,under:number){
    const c=this.ctx
    if(!c||!this.recording)return 0
    const source=c.createBufferSource(),fader=gain(c,.84,this.recording)
    source.buffer=buffer
    source.connect(fader)
    this.speech={source,fader,start:c.currentTime}
    if(this.levels.voice)this.bed?.gain.setTargetAtTime(under,c.currentTime,.105)
    source.onended=()=>{
      source.disconnect();fader.disconnect()
      if(this.speech?.source!==source)return
      this.speech=undefined
      this.bed?.gain.setTargetAtTime(1,c.currentTime,.38)
    }
    source.start()
    return buffer.duration
  }
  private heardAt=-1
  glimpse(i:number,k:number){
    const c=this.ctx,s=this.synth,score=this.score
    if(!c||!s||!score||!this.ambience||c.currentTime-this.heardAt<.15)return
    const now=this.heardAt=c.currentTime
    const notes=[[[0,4],[0,4,7]],[[6,1],[0,2,4,7]],[[0,2],[4,2,7]],[[4,0],[7,9]],[[0,2,4],[7,4]],[[0,7],[4,2,0]]][i][k]
    const timbre=(['glass','vowel','bowed','tine','sine','celesta'] as const)[i]
    const pan=c.createStereoPanner()
    pan.pan.value=k?.48:-.48
    pan.connect(this.ambience)
    if(this.reverb)pan.connect(this.reverb)
    const tones=notes.map((n,j)=>s.tone(timbre,pan,now+j*.17,score.pitch(n)*4,.023,.14,.08,1.9))
    tones.at(-1)!.addEventListener('ended',()=>pan.disconnect())
  }
  private veil?: BiquadFilterNode
  private cocoon = 0
  private music?: GainNode
  private ambience?: GainNode
  private reverb?: ConvolverNode
  private room?: Room
  private timer?: number
  private resuming?: AudioContext
  private zone = 'mall'
  private gates: Gate[] = []
  private line?:{hum:OscillatorNode,level:GainNode,load:number}
  private mode: Movement = 'Auto'
  private emitters: Emitter[] = []
  private levels: Levels = { voice:1, master: .75, music: 1, ambience: .75, muted: false }

  // Shared transformer on the environment bus. No extra oscillator for
  // a visitor in Free Explore. Leave headroom for the room's own instruments.
  current(load:number){
    const c=this.ctx
    if(!c||!this.ambience||(!load&&!this.line))return
    if(!this.line){
      const hum=c.createOscillator(),level=gain(c,0,this.ambience)
      hum.type='triangle'
      hum.connect(level)
      hum.start()
      this.line={hum,level,load:0}
    }
    const line=this.line
    if(line.load===load)return
    line.load=load
    line.hum.frequency.setTargetAtTime(82.407*2**(load/12),c.currentTime,.25)
    line.level.gain.setTargetAtTime(load*.0023,c.currentTime,.23)
  }

  get movement() { return this.mode }
  get activeMovement() { return this.score?.activeMovement ?? (this.mode === 'Auto' ? 'I' : this.mode) }

  setMovement(mode: Movement) {
    if (!['Auto','I','II','III','IV','V','VI'].includes(mode)) return
    this.mode = mode
    this.score?.select(mode)
  }

  play(kind: SoundKind, pos: Point, value: number) {
    if (kind !== 'organ' && kind !== 'handoff' && !(value > 0)) return
    if (kind === 'shutter') {
      if (this.ambience) this.synth?.shutter(this.ambience, clamp(value))
    } else this.room?.play(kind, pos, value)
  }

  resume(gesture = false) {
    const c = this.ctx
    if (!c || this.levels.muted || (c.state !== 'suspended' && String(c.state) !== 'interrupted')) return
    // A browser may hold a background resume pending until a user gesture.
    // Avoid accumulating promises in the frame loop, but always allow that gesture.
    if (this.resuming === c && !gesture) return
    this.resuming = c
    void c.resume().catch(() => {
      // The next interaction can retry if the browser denied autoplay.
    }).finally(() => { if (this.resuming === c) this.resuming = undefined })
  }

  private fill = () => {
    const c = this.ctx
    if (!c || c.state === 'closed') return
    this.resume()
    this.score?.schedule(c.currentTime + 2.4)
  }

  async start() {
    if (this.ctx) return this.resume(true)
    const c = this.ctx = new AudioContext()
    const unlocked = c.resume()
    this.master = gain(c, 0, c.destination)
    // Bounded transfer keeps even overlapping drum, reverb and portal peaks below full scale.
    const tape = c.createWaveShaper()
    const curve = new Float32Array(4097)
    for (let i=0; i<curve.length; i++) curve[i] = .91 * Math.tanh(4.29 * (i / 2048 - 1))
    tape.curve = curve
    tape.connect(this.master)
    // Both sides of the water curtain share this filter, including the
    // environmental reverb tails. At Nyquist the low-pass is transparent.
    this.veil = filter(c, 'lowpass', c.sampleRate / 2, tape, .68)
    this.recording=gain(c,this.levels.voice/3,tape)
    const input = this.bed = gain(c,1,gain(c, 1 / 3, this.veil))
    this.music = gain(c, this.levels.music, input)
    this.ambience = gain(c, this.levels.ambience, input)
    this.reverb = hall(c, 3.53, this.ambience)
    this.synth = new Synth(c)
    this.score = new Score(this.synth, this.music, this.mode)
    this.setZone(this.zone, this.emitters, this.gates)
    this.master.gain.setTargetAtTime(this.levels.muted ? 0 : this.levels.master, c.currentTime, .48)
    c.addEventListener('statechange', this.fill)
    this.fill()
    this.timer = window.setInterval(this.fill, 100)
    await unlocked
  }

  setZone(id: string, emitters: Emitter[] = [], gates: Gate[] = []) {
    this.gates = gates
    this.resume()
    this.zone = id
    this.emitters = emitters
    if (!this.synth || !this.score || !this.ambience || !this.reverb) return
    this.room?.fade()
    this.room = new Room(this.synth, this.score, this.ambience, this.reverb, id, emitters, gates)
  }

  setLevels(changes: Partial<Levels>) {
    const l = this.levels
    if(changes.voice!==undefined)l.voice=clamp(changes.voice)
    if (changes.master !== undefined) l.master = clamp(changes.master)
    if (changes.music !== undefined) l.music = clamp(changes.music)
    if (changes.ambience !== undefined) l.ambience = clamp(changes.ambience)
    if (changes.muted !== undefined) l.muted = changes.muted
    if (!this.ctx) return
    const now = this.ctx.currentTime
    this.master?.gain.setTargetAtTime(l.muted ? 0 : l.master, now, .02)
    this.music?.gain.setTargetAtTime(l.music, now, .05)
    this.ambience?.gain.setTargetAtTime(l.ambience, now, .05)
    this.recording?.gain.setTargetAtTime(l.voice/3,now,.04)
  }

  update(dt: number, pos: Point, dir: Point, speed: number, wet = false, ride = 0, environment?: Environment) {
    if (!this.ctx) return
    this.resume()
    const l = this.ctx.listener, now = this.ctx.currentTime
    l.positionX.setTargetAtTime(pos.x, now, .035)
    l.positionY.setTargetAtTime(pos.y, now, .035)
    l.positionZ.setTargetAtTime(pos.z, now, .035)
    l.forwardX.setTargetAtTime(dir.x, now, .035)
    l.forwardY.setTargetAtTime(dir.y, now, .035)
    l.forwardZ.setTargetAtTime(dir.z, now, .035)
    const altitude = Math.max(0, environment?.altitude ?? 0)
    const height = control(Math.sqrt(Math.max(0, altitude - 1.4) / 8))
    const dream = control((1 - (environment?.timeScale ?? 1)) / .65)
    const rides = environment?.rides
    const cocoon = control(rides?.cocoon ?? 0)
    if (this.veil && cocoon !== this.cocoon) {
      const open = this.ctx.sampleRate / 2
      this.veil.frequency.setTargetAtTime(open * (780 / open) ** cocoon, now, .095)
      this.cocoon = cocoon
    }
    this.score?.motion(height, dream, control(rides?.choir ?? 0),
      control(environment?.attunement ?? 0), control(environment?.ascendancy ?? 0))
    this.room?.update(dt, speed, pos, wet, ride, altitude, rides)
  }

  dispose() {
    window.clearInterval(this.timer)
    if (!this.ctx) return
    this.ctx.removeEventListener('statechange', this.fill)
    this.resuming = undefined
    this.score?.dispose()
    this.synth?.dispose()
    this.stopTape()
    this.recording?.disconnect()
    this.bed?.disconnect()
    this.buffer=undefined
    this.master?.disconnect()
    this.veil?.disconnect()
    this.veil = undefined
    this.cocoon = 0
    this.music?.disconnect()
    this.ambience?.disconnect()
    this.reverb?.disconnect()
    if (this.ctx.state !== 'closed') void this.ctx.close()
    this.master = this.music = this.ambience = this.reverb = undefined
    this.ctx = this.room = this.synth = this.score = undefined
  }
}
