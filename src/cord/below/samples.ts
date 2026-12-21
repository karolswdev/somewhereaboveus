// Real recordings of ordinary things, in place of anything synthesized.
// Each lives at /sound/story/<name>.ogg (see public/sound/story/README.md). A name with no file is silence:
// nothing in Story Mode is ever made from oscillators or noise again.

export const sampleNames=['hum','hall','mower','platform','lift','tick','hangers','radio','car','cough','rice','whistle','brushes','engine',
  'sprinkler','bell','tap','screen','rope','zip','steps','match','tyres','kettle','cabin','indicator','phone','static','spoon','room',
  'clunk','heart','wave','chime','yes','no','tubes','air'] as const
export type SampleName=typeof sampleNames[number]

const cache=new Map<BaseAudioContext,Map<string,AudioBuffer|null>>()
const pending=new Map<BaseAudioContext,Promise<void>>()

/** Fetch and decode every recording once per audio context. Missing files are remembered as silence. */
export function loadSamples(c:BaseAudioContext){
  let p=pending.get(c)
  if(p)return p
  const got=new Map<string,AudioBuffer|null>()
  cache.set(c,got)
  p=Promise.all(sampleNames.map(async name=>{
    try{
      const r=await fetch(`/sound/story/${name}.ogg`)
      if(!r.ok||!(r.headers.get('content-type')||'').includes('audio')){got.set(name,null);return}
      got.set(name,await c.decodeAudioData(await r.arrayBuffer()))
    }catch{got.set(name,null)}
  })).then(()=>{})
  pending.set(c,p)
  return p
}

export function sample(c:BaseAudioContext,name:string){return cache.get(c)?.get(name)??undefined}

/** Play a recording into `to` from `t`, fading in and out, for at most `seconds` (looping if asked). Returns its gain, or nothing if there is no such recording. */
export function playSample(c:BaseAudioContext,name:string,to:AudioNode,t:number,o:{gain?:number,seconds?:number,loop?:boolean,rate?:number,fadeIn?:number,fadeOut?:number}={}){
  const buf=sample(c,name)
  if(!buf)return
  const src=c.createBufferSource(),g=c.createGain()
  src.buffer=buf;src.loop=!!o.loop;src.playbackRate.value=o.rate??1
  const level=o.gain??1,fi=o.fadeIn??.04,fo=o.fadeOut??.25
  const d=o.loop?(o.seconds??60):Math.min(o.seconds??buf.duration/(o.rate??1),buf.duration/(o.rate??1))
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+fi)
  if(isFinite(d)){g.gain.setValueAtTime(level,Math.max(t+fi,t+d-fo));g.gain.linearRampToValueAtTime(0,t+d)}
  src.connect(g).connect(to)
  src.start(t);if(isFinite(d))src.stop(t+d+.05)
  src.onended=()=>{src.disconnect();g.disconnect()}
  return {gain:g,stop:(at:number)=>{g.gain.cancelScheduledValues(at);g.gain.setTargetAtTime(0,at,.06);try{src.stop(at+.3)}catch{}}}
}
