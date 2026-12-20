import type {Print} from './prints'
import {assemble,editList} from './minute'
import type {Soundtrack} from '../audio'

// One channel for film text and directions. Replacing a take cancels its
// decoder, its captions and any reply still waiting to give way to it.
export function intertitles(line:HTMLElement,direction:HTMLElement,audio:Soundtrack,finished:(take:number)=>void=()=>{}){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let start=0,hold=0,first=false,outgoing=0
  let showing=false,clip=-1,revision=0,witness=-1,pause=0,replyHold=0
  let pending='',swapAt=0,reply=''
  let lines:string[]=[]
  let reel:ReturnType<typeof editList>|undefined
  const now=()=>performance.now()/1000
  const queued:Parameters<typeof say>[]=[]
  function follow(...take:Parameters<typeof say>){
    if(lines.length)queued.push(take)
    else say(...take)
  }
  function clear(){
    queued.length=0
    revision++;audio.stopTape()
    lines=[];reply='';reel=undefined
    line.textContent=''
    line.classList.remove('unspoken')
    line.style.opacity='0'
    direction.style.opacity='0'
    showing=false
  }
  async function minute(answers:number[],morning:boolean,prints:Print[]){
    clear()
    const token=revision
    reel=editList(answers,morning)
    start=Infinity
    await audio.playMinute(assemble(reel,morning,prints))
    if(token===revision)start=now()
  }
  function hint(value:string){
    pending=value
    const old=direction.textContent||''
    if(!old||lines.length||reduced.matches||old.replace(/\d+/g,'')===value.replace(/\d+/g,'')){
      direction.textContent=value
      swapAt=0
    }else if(!swapAt){
      direction.style.opacity='0'
      swapAt=now()+.18
    }
  }
  function say(text:string,opening=false,take=-1,before='',voice=-1,linger=false){
    if(!text){clear();return}
    reel=undefined
    revision++;audio.stopTape();clip=take;witness=voice;audio.cue(voice>=0?voice:take)
    first=opening
    lines=text.length>90?text.split(/(?<=[.!?])\s+/):[text]
    reply=before
    hold=1.35+text.split(/\s+/).length*.32
    outgoing=reduced.matches?0:Number(line.style.opacity)*.19
    replyHold=2.55
    pause=opening?.92:linger&&!reduced.matches?1.06:.18
    start=now()+outgoing+pause
    direction.style.opacity='0'
    showing=false
  }
  function update(){
    const t=now()
    if(swapAt&&t>=swapAt){
      direction.textContent=pending
      swapAt=0
    }
    if(reel){
      const seconds=t-start
      if(seconds>=60){clear();return}
      const cue=reel.find(c=>seconds>=c.at&&seconds<c.at+c.seconds)
      const text=cue?.caption??''
      if(line.textContent!==text)line.textContent=text
      const u=cue?Math.min(1,(seconds-cue.at)*3,(cue.at+cue.seconds-seconds)*3):0
      line.style.opacity=String(reduced.matches?Number(!!cue):u*u*(3-2*u))
      return
    }
    if(!lines.length){
      if(!swapAt)direction.style.opacity='1'
      return
    }
    let age=t-start
    if(age<0){
      const remaining=-age-pause
      line.style.opacity=String(Math.max(0,Math.min(outgoing,remaining))/.19)
      return
    }
    const rise=reduced.matches?0:first?.48:.26
    const fall=reduced.matches?0:.32
    if(reply&&age>=replyHold){
      reply='';showing=false;pause=.18
      audio.cue(clip)
      start=t+pause
      line.style.opacity='0'
      return
    }
    if(!showing){
      showing=true
      start=t;age=0
      const sound=reply?witness:clip
      if(sound>=0){
        const token=revision
        void audio.speak(sound).then(duration=>{
          if(token!==revision||!duration)return
          if(reply)replyHold=now()-start+duration+.12
          else hold=Math.max(2,now()-start+duration+.08)
        })
      }
    }
    let left=(reply?replyHold:rise+hold+fall)-age
    if(left<=0){
      finished(clip)
      const next=queued.shift()
      if(next){
        line.style.opacity='0'
        say(...next)
      }else clear()
      return
    }
    let caption=reply||lines[0]
    if(!reply&&lines.length>1){
      // Divide the longer closing takes at sentence boundaries.
      const unit=hold/lines.join('').length
      for(const [j,part] of lines.entries()){
        const length=unit*part.length
        if(age<length||j===lines.length-1){
          caption=part
          if(j<lines.length-1)left=length-age
          break
        }
        age-=length
      }
    }
    if(line.textContent!==caption){
      line.classList.toggle('unspoken',clip===-1&&caption.startsWith('“'))
      line.textContent=caption
    }
    const u=Math.min(1,rise?age/rise:1,fall?left/fall:1)
    line.style.opacity=String(u*u*(3-2*u))
  }
  clear()
  return {say,follow,clear,update,hint,minute,get playing(){return !!lines.length||!!reel},
    get elapsed(){return reel?Math.max(0,now()-start):-1}}
}
