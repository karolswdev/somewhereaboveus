// Audio buffers here contain only generated noise, impulse responses and transfer curves.
export function gain(c: BaseAudioContext, level: number, out: AudioNode) {
  const node = c.createGain()
  node.gain.value = level
  node.connect(out)
  return node
}

export function filter(c: BaseAudioContext, type: BiquadFilterType, hz: number, out: AudioNode, q = .65) {
  const node = c.createBiquadFilter()
  node.type = type
  node.frequency.value = hz
  node.Q.value = q
  node.connect(out)
  return node
}

export function hall(c: BaseAudioContext, seconds: number, out: AudioNode) {
  const reverb = c.createConvolver()
  const ir = c.createBuffer(2, Math.ceil(c.sampleRate * seconds), c.sampleRate)
  // Independent late reflections, with a 27 ms gap before the diffuse field.
  for (let k = 0; k < 2; k++) {
    const channel = ir.getChannelData(k)
    for (let i = Math.floor(c.sampleRate * .027); i < channel.length; i++) {
      channel[i] = (2 * Math.random() - 1) * Math.exp(-6.91 * i / channel.length)
    }
  }
  reverb.buffer = ir
  reverb.connect(out)
  return reverb
}

const partials = {
  glass: [1, .014, .172, .002, .025],
  choir: [1, .58, .48, .13, .11, .13, .09, .05],
  brass: [.60, 1, .18, .78, .074, .063, .045, .031],
  keys: [1, .33, .075, .047, .026],
  tine: [1, .075, .12, .016, .027, .01],
  pedal: [1, .13, .07, .018],
  celesta: [1, .088, .026, .18, .015, .068],
  vowel: [1, .37, .16, .055, .029, .016],
  bowed: [1, .74, .44, .28, .29, .16, .075, .084, .057, .045, .023],
  alto: [1, .48, .18, .24, .12, .028, .016, .009],
  bass: [1, .52, .054, .03],
  sine: [1]
}

// Voss-McCartney pink noise. Update one octave per sample and crossfade
// the loop seam before playback. All indoor emitters share the same buffer.
function makePink(c: BaseAudioContext) {
  const buffer = c.createBuffer(1, c.sampleRate * 9, c.sampleRate)
  const seam = Math.floor(c.sampleRate / 2)
  const samples = new Float32Array(buffer.length + seam)
  const octaves = new Float32Array(12)
  const white = () => 2 * Math.random() - 1
  let sum = 0
  for (let i = 1; i <= samples.length; i++) {
    const octave = 31 - Math.clz32(i & -i)
    if (octave < octaves.length) {
      sum -= octaves[octave]
      octaves[octave] = white()
      sum += octaves[octave]
    }
    samples[i - 1] = (sum + white()) / 13
  }
  const out = buffer.getChannelData(0)
  out.set(samples.subarray(0, buffer.length))
  for (let i = 0; i < seam; i++) {
    const a = i * Math.PI / (2 * seam)
    out[i] = Math.cos(a) * samples[buffer.length + i] + Math.sin(a) * out[i]
  }
  return buffer
}

export class Synth {
  readonly c: BaseAudioContext
  readonly noise: AudioBuffer
  readonly pink: AudioBuffer
  private tape: GainNode
  private motors: OscillatorNode[] = []
  private staged?: AudioScheduledSourceNode[]
  private active = new Set<() => void>()
  private waves = new Map<string, PeriodicWave>()

  constructor(c: BaseAudioContext) {
    this.c = c
    this.pink = makePink(c)
    // One continuous transport for the entire score. Frequencies and depths
    // in cents reproduce the three components of the original tape curve.
    this.tape = c.createGain()
    for (const [frequency, cents] of [[.72, 6], [1.83, 2.8], [5.78, 2]]) {
      const motor = c.createOscillator()
      motor.frequency.value = frequency
      motor.connect(gain(c, cents, this.tape))
      motor.start()
      this.motors.push(motor)
    }
    this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate)
    const ch = this.noise.getChannelData(0)
    for (let i = 0; i < ch.length; i++) ch[i] = 2 * Math.random() - 1
    for (const [name, series] of Object.entries(partials)) {
      this.waves.set(name, c.createPeriodicWave(new Float32Array(series.length + 1), [0, ...series]))
    }
  }

  // Only release a shared output after the last source finishes. The audio
  // clock pauses on suspension, so wall-clock cleanup timers would cut tails.
  after(sources: AudioScheduledSourceNode[], release: () => void) {
    let remaining = sources.length
    const ended = () => { if (--remaining === 0) finish() }
    const finish = () => {
      this.active.delete(finish)
      for (const src of sources) src.removeEventListener('ended', ended)
      release()
    }
    this.active.add(finish)
    for (const src of sources) src.addEventListener('ended', ended)
  }

  dispose() {
    for (const finish of this.active) finish()
    for (const motor of this.motors) {
      motor.stop()
      motor.disconnect()
    }
    this.tape.disconnect()
  }

  // Keep the sources for one scheduled eighth together. Unplayed notes
  // can be withdrawn at a beat boundary without touching any live tails.
  stage(write: () => void) {
    const group: AudioScheduledSourceNode[] = []
    this.staged = group
    try { write() } finally { this.staged = undefined }
    return group
  }

  // The return shares the outgoing chord's tuning. Schedule it on the audio
  // clock so slow motion and a busy render thread cannot stretch the echo.
  resonate(out: AudioNode, chord: number[], strength: number, reply: boolean) {
    const [root, third, fifth] = chord
    const t = this.c.currentTime + (reply ? .45 : 0)
    if (reply) return [
      this.tone('glass', out, t, fifth * 2, .066 * strength, .13, .15, 5.2),
      this.tone('choir', out, t + .05, root * 4, .035 * strength, .38, .25, 4.2),
      this.tone('sine', out, t + .024, third * 4, .012 * strength, .22, .21, 4.7)
    ]
    return [
      this.tone('glass', out, t, root * 2, .104 * strength, .042, .26, 4.1),
      this.tone('sine', out, t + .011, fifth * 4, .021 * strength, .062, .08, 3.75),
      this.tone('choir', out, t + .019, root, .091 * strength, .29, .42, 4.5),
      this.tone('choir', out, t + .052, third, .059 * strength, .33, .24, 4.8),
      this.tone('choir', out, t + .037, fifth, .056 * strength, .41, .32, 4.3)
    ]
  }

  shutter(out: AudioNode, strength: number) {
    const t = this.c.currentTime
    // Mirror lift, second curtain and the return spring.
    this.burst(out, t, 1550, .13 * strength, .083)
    this.tone('sine', out, t, 327, .039 * strength, .001, .004, .102, 470)
    this.burst(out, t + .022, 4380, .071 * strength, .056)
    this.burst(out, t + .077, 2350, .12 * strength, .105)
    this.tone('sine', out, t + .078, 239, .025 * strength, .001, .006, .166, 335)
    this.burst(out, t + .105, 870, .046 * strength, .24, 2.8)
  }

  tone(wave: keyof typeof partials, bus: AudioNode, t: number, freq: number, level: number,
       attack: number, hold: number, release: number, scoop = 0) {
    const osc = this.c.createOscillator()
    osc.setPeriodicWave(this.waves.get(wave)!)
    osc.frequency.value = freq
    this.tape.connect(osc.detune)
    if (scoop) osc.detune.setValueAtTime(scoop, t).setTargetAtTime(0, t, .025)
    const env = gain(this.c, 0, bus)
    const end = t + attack + hold + release
    env.gain.setValueAtTime(0, t)
      .linearRampToValueAtTime(level, t + attack)
      .linearRampToValueAtTime(.8 * level, t + attack + hold)
      .exponentialRampToValueAtTime(.00001, end)
    osc.connect(env)
    this.after([osc], () => {
      // Some WebKit versions reject an already detached AudioParam.
      try { this.tape.disconnect(osc.detune) } catch { /* release the voice below */ }
      osc.disconnect()
      env.disconnect()
    })
    this.staged?.push(osc)
    osc.start(t)
    osc.stop(end + .01)
    return osc
  }

  burst(bus: AudioNode, t: number, hz: number, level: number, decay: number, q = .8, attack = .003) {
    const env = gain(this.c, 0, bus)
    env.gain.setValueAtTime(0, t).linearRampToValueAtTime(level, t + attack)
      .exponentialRampToValueAtTime(.00001, t + decay)
    const src = this.c.createBufferSource()
    src.buffer = this.noise
    const band = filter(this.c, 'bandpass', hz, env, q)
    src.connect(band)
    this.after([src], () => {
      src.disconnect()
      band.disconnect()
      env.disconnect()
    })
    this.staged?.push(src)
    src.start(t, Math.random() * 2, decay)
    return src
  }
}
