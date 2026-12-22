import * as T from 'three'
import type {Soundtrack} from '../audio'
import type {Below} from './below'
import {saidBack,word,passage,type Beat,type Answer} from './script'

// The small one's voice. A line it says is heard as well as read, where there is a take of it: a short recording
// already put through old tape (tools/voice/treat.sh, public/voice/), played from where it stands, with the room
// drawn back a little under it. The words never wait for it. A line with no take, or a take that is late, is only
// read, and nothing is fetched until a night is on.
const root=import.meta.env.BASE_URL+'voice/small/'
/** The take's level on the tape's own channel, and how far the room draws back under it. */
const LEVEL=1.7,UNDER=.72
/** Seconds: after a room is built before its takes are fetched; the latest a take may start after its words; the
 * breath between the words coming up and the voice. */
const AFTER=1.5,LATE=1.2,BREATH=.22
type Take={bytes:Promise<ArrayBuffer|null>,buffer?:Promise<AudioBuffer|null>}

/** Everything the small one may say in a room: the beat's own lines, and at the World Disc and in the last passage, theirs. */
export function heard(beat:Beat,answers:Record<string,Answer>,extra:string[]=[]){
  const a=beat.ask,out=[beat.line,beat.after,beat.teach,beat.teachNo,beat.recall?.then,beat.pull?.line,beat.overlook?.line,beat.tall,...extra]
  if(a)out.push(a.q,a.yes,a.no,a.none)
  if(beat.room==='disc')out.push(word.kept,word.empty)
  if(beat.room==='maze'){
    out.push(passage.threshold,passage.hold,passage.wake)
    out.push(...saidBack(answers).map(l=>l.text))
  }
  return out.filter((t):t is string=>!!t)
}

export class Speech{
  private book?:Promise<Record<string,string>>
  private takes=new Map<string,Take>()
  private now?:{src:AudioBufferSourceNode,gain:GainNode,pan?:PannerNode,from?:T.Object3D}
  /** Bumped when a night ends: whatever was on its way is not wanted. And the last line asked for. */
  private night=0;private asked=0;private room=0
  private at=new T.Vector3()
  constructor(private audio:Soundtrack,private below:Below){}
  private files(){
    return this.book??=fetch(root+'manifest.json').then(r=>r.ok?r.json():null)
      .then((j:{lines?:unknown}|null)=>j&&j.lines&&typeof j.lines==='object'?j.lines as Record<string,string>:{})
      .catch(()=>({} as Record<string,string>))
  }
  private take(text:string){
    let t=this.takes.get(text)
    if(!t){
      const bytes=this.files().then(book=>{
        const file=book[text]
        return typeof file==='string'&&/^[\w.-]+$/.test(file)?fetch(root+file).then(r=>r.ok?r.arrayBuffer():null):null
      }).catch(()=>null)
      this.takes.set(text,t={bytes})
    }
    // Decoded once the tape is running: a context is only made by a first touch.
    const c=this.audio.tape()?.c
    if(c&&!t.buffer)t.buffer=t.bytes.then(b=>b?c.decodeAudioData(b):null).catch(()=>null)
    return t
  }
  /** A room has been built: its lines are fetched a moment later, and every other room's are let go. */
  learn(texts:string[]){
    const want=new Set(texts),night=this.night,room=++this.room
    for(const k of [...this.takes.keys()])if(!want.has(k))this.takes.delete(k)
    // A room walked through inside the breath fetches nothing: only the room still stood in.
    setTimeout(()=>{if(night===this.night&&room===this.room)for(const t of want)this.take(t)},AFTER*1000)
  }
  /** Said by the small one, from `from` (or from nowhere in particular, a little nearer). */
  say(text:string,from?:T.Object3D){
    const tape=this.audio.tape()
    if(!tape||!text)return
    const t=this.take(text),since=tape.c.currentTime,night=this.night,asked=++this.asked
    void t.buffer?.then(b=>{
      const c=this.audio.tape()?.c
      if(!b||night!==this.night||asked!==this.asked||c!==tape.c||c.currentTime-since>LATE)return
      this.play(b,from)
    })
  }
  private play(b:AudioBuffer,from?:T.Object3D){
    const tape=this.audio.tape()!,c=tape.c,t=c.currentTime+BREATH
    this.hush(.12)
    // Somebody no longer standing anywhere is heard from nowhere in particular.
    if(!from?.parent)from=undefined
    const src=c.createBufferSource(),gain=c.createGain()
    src.buffer=b
    gain.gain.value=from?LEVEL:LEVEL*.8
    let pan:PannerNode|undefined
    if(from){
      // Gentle: full within two metres, and never less than about half, however far off it stands.
      pan=c.createPanner()
      pan.panningModel='equalpower';pan.distanceModel='linear'
      pan.refDistance=2;pan.maxDistance=26;pan.rolloffFactor=.55
      src.connect(gain).connect(pan).connect(tape.out)
    }else src.connect(gain).connect(tape.out)
    const v=this.now={src,gain,pan,from}
    this.place(true)
    src.onended=()=>{src.disconnect();gain.disconnect();pan?.disconnect();if(this.now===v)this.now=undefined}
    src.start(t)
    this.below.under(UNDER,BREATH+b.duration)
  }
  // Its head, as it stands now.
  private place(first=false){
    const v=this.now,pan=v?.pan
    if(!pan||!v.from?.parent)return
    const p=v.from.getWorldPosition(this.at),now=pan.context.currentTime
    p.y+=.9
    for(const [param,x] of [[pan.positionX,p.x],[pan.positionY,p.y],[pan.positionZ,p.z]] as const)
      first?param.setValueAtTime(x,now):param.setTargetAtTime(x,now,.05)
  }
  update(){this.place()}
  /** Whatever is being said stops, quickly and without a click. */
  hush(fade=.3){
    // (Nor is one still being fetched or decoded said after it.)
    this.asked++
    const v=this.now
    if(!v)return
    this.now=undefined
    const now=v.src.context.currentTime,g=v.gain.gain
    g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.setTargetAtTime(0,now,fade/3)
    try{v.src.stop(now+fade+.05)}catch{}
  }
  /** The night is over: nothing more is said, and nothing on its way arrives. */
  silence(){
    this.night++
    this.hush(.1)
    this.takes.clear()
  }
}
