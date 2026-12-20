import * as T from 'three'
import type {Engine} from './engine'
import type {Soundtrack} from './audio'
import type {World} from './world'
import {Progress,doors,type Step} from './story/save'
import {main,loose,minute,quiet,route,total,title,byNumber,linesOf,slot,type Take} from './story/script'
import {Tape} from './story/tape'
import {Words} from './story/words'
import {Ground,Prints} from './story/trail'
import {station,bay,listener,looseCard} from './story/rig'

type Phase='idle'|'approach'|'reading'|'act'|'ask'|'lead'|'desk'|'slate'|'minute'|'ended'
const deskSpot=new T.Vector3(11.35,0,-12)
const fixed:Record<string,[number,number]>={masks:[0,6],disc:[0,11],spires:[0,17.4]}
const smooth=T.MathUtils.smoothstep
const album='skymall.lastCall.memories',sources=[1,3,6,12,14]

export class Story extends Progress{
  active=false
  readonly tape:Tape
  readonly words:Words
  private w?:World
  private ground?:Ground
  private prints?:Prints
  private ghost?:Prints
  private phase:Phase='idle'
  private take?:Take
  private mic=new T.Vector3()
  private spot=new T.Vector3()
  private rig?:ReturnType<typeof station>
  private desk?:ReturnType<typeof bay>
  private small?:ReturnType<typeof listener>
  private card?:{mesh:T.Mesh,take:Take,at:T.Vector3}
  private one?:{actor:T.Group,held:number,tapAt:number}
  private her?:T.Group
  private path?:T.Vector3[]
  private pathGoal?:T.Vector3
  private repathAt=0
  private still=0
  private clock=0
  private phaseTime=0
  private knocks=0
  private lastKnock=0
  private rode=false
  private stride=0
  private steps:{x:number,z:number,t:number}[]=[]
  private rolling=0
  private secs=0
  private recall=0
  private recallGoal=0
  private lit=-1
  private printAt=0
  private heardNotes=''
  /** After the ending a question can be put again, for the replies not yet heard. */
  private again=false
  // What the walker saw in the rooms that are later recalled: small stills,
  // kept beside the ticket. A recall shows the walker their own view again.
  private memories:Record<string,string>={}
  private remembered=false
  /** Test harness only: how many times faster the pencil writes. */
  haste=1
  /** Main reads these. */
  slow=false
  listening=false
  constructor(private e:Engine,audio:Soundtrack,slate:HTMLElement,line:HTMLElement,hint:HTMLElement,private device:()=>'keys'|'touch'|'pad',
    private picture:HTMLElement,private snap:()=>string){
    super()
    this.tape=new Tape(audio)
    this.words=new Words(slate,line,hint)
    try{this.memories=JSON.parse(localStorage.getItem(album)??'{}')}catch{}
  }
  get label(){return this.started?'Continue story':'Story Mode'}
  get destination(){return this.data.at>=route.length?'mall':route[this.data.at]}
  /** After a clean take 60 the walker makes no sound. */
  get silent(){return this.active&&this.data.last===1}
  get summary(){
    if(!this.started)return 'Last Call · A found recording'
    if(this.ended)return 'Last Call · '+this.percent+'% · take 60 '+(this.data.last===1?'clean':'spoiled')
    return 'Last Call · take '+(main[this.data.at]?.n||60)+' of 60'
  }
  /** A control the walker may need and has no other way to reach on this device. */
  get tool(){
    if(this.phase!=='act'||!this.take)return
    return this.take.act==='rise'?'Levitate':this.take.act==='slow'?'Dream Time':undefined
  }
  get wantsNotes(){return this.phase==='act'&&this.take?.act==='notes'}
  begin(){this.active=true;this.save()}
  leave(){
    this.active=false
    this.words.clear();this.tape.stop()
    this.teardown()
  }
  restart(){
    this.erase();this.teardown();this.words.clear()
    this.memories={}
    try{localStorage.removeItem(album)}catch{}
  }
  private teardown(){
    const w=this.w
    if(w){
      for(const o of [this.rig?.group,this.desk?.group,this.small,this.card?.mesh,this.prints?.mesh,this.ghost?.mesh])if(o){
        o.visible=false
        if(o===this.small)w.actors.splice(w.actors.indexOf(o as T.Group),1)
      }
      w.recall=0
      for(const a of w.actors)a.userData.witness=undefined
    }
    this.rig=this.desk=this.small=this.card=this.one=this.prints=this.ghost=this.path=undefined
    this.w=this.ground=this.take=undefined
    this.phase='idle';this.slow=this.listening=false
    this.picture.style.opacity='0'
    this.rolling=this.recall=this.recallGoal=0;this.steps=[]
  }
  /** Leaving a room: nothing half-read may hold the story up. */
  unloaded(){
    this.words.flush()
    this.tape.stop()
    this.w=undefined
    this.teardown()
  }
  /** A world has been built. Dress it for wherever the reel has reached. */
  loaded(){
    if(!this.active)return
    const w=this.e.world
    if(this.w===w)return
    this.teardown()
    this.w=w
    const ground=this.ground=new Ground(w)
    this.prints=new Prints(w)
    this.ghost=new Prints(w)
    this.ghost.tint('#a9cdff')
    const d=this.data,here=route.indexOf(w.id)
    this.prints.tint(d.at>=19?'#c4dcff':'#ffb85a')
    const start=new T.Vector3(w.start[0],0,w.start[2])
    // Where the microphone stands in this room.
    if(w.id==='mall'){
      this.desk=bay()
      this.desk.group.position.set(13.13,0,-12)
      this.desk.group.rotation.y=-Math.PI/2
      w.scene.add(this.desk.group)
      w.solid(13.13,-12,1.1,2.9,0,1.3)
      ground.close(13.13,-12,1.2);ground.close(13.13,-13.2,1);ground.close(13.13,-10.8,1)
      this.mic.set(12.6,0,-12);this.spot.copy(deskSpot)
    }else{
      // The walker's spot is chosen first, on ground that can be stood on.
      // The stand goes just beyond it, wherever there is room.
      const p=fixed[w.id]?new T.Vector3(fixed[w.id][0],0,fixed[w.id][1]):this.e.track.getPointAt(.48)
      const at=ground.settle(p.x,p.z)
      this.spot.copy(at)
      const toward=Math.atan2(at.x-start.x,at.z-start.z)
      let yaw=toward
      for(const turn of [0,.6,-.6,1.2,-1.2,1.9,-1.9,2.6,-2.6,Math.PI]){
        const a=toward+turn,x=at.x+Math.sin(a)*.7,z=at.z+Math.cos(a)*.7
        const cx=x+Math.cos(a)*.62,cz=z-Math.sin(a)*.62
        if(ground.clear(x,z)&&ground.clear(cx,cz)&&Math.abs(w.floor(x,z)-at.y)<.25){yaw=a;break}
      }
      this.mic.set(at.x+Math.sin(yaw)*.7,at.y,at.z+Math.cos(yaw)*.7)
      if(here>=0&&here<=d.at){
        this.rig=station()
        this.rig.group.position.copy(this.mic)
        // The tape cross in the stand's own frame lies toward the walker.
        this.rig.group.rotation.y=yaw+Math.PI
        w.scene.add(this.rig.group)
        w.round(this.mic.x,this.mic.z,.16,at.y,at.y+1.7)
        const r=this.rig.group.rotation.y,cx=this.mic.x+.62*Math.cos(r),cz=this.mic.z-.62*Math.sin(r)
        w.solid(cx,cz,.5,.5,at.y,at.y+.6)
        ground.close(this.mic.x,this.mic.z,.2);ground.close(cx,cz,.4)
      }
    }
    // The small one keeps to the microphone from the Processional Way on.
    if(here>=7&&here<=d.at&&d.at>=7||w.id==='mall'&&d.at>=route.length){
      const s=this.small=listener(w)
      // Beside the stand, clear of the walker's spot and of the case.
      const r=this.rig?.group.rotation.y??0
      let side=new T.Vector3(11.75,0,-13.6)
      if(w.id!=='mall'){
        side=ground.settle(this.mic.x-1.3*Math.cos(r),this.mic.z+1.3*Math.sin(r))
        for(const [turn,reach] of [[-1.57,1.3],[-2.3,1.5],[-.9,1.6],[3.14,1.5],[2.4,1.7],[-1.57,2.2],[3.14,2.4]]){
          const x=this.mic.x+Math.sin(r+turn)*reach,z=this.mic.z+Math.cos(r+turn)*reach
          if(ground.clear(x,z)&&Math.hypot(x-this.spot.x,z-this.spot.z)>1.25){side=new T.Vector3(x,w.floor(x,z),z);break}
        }
      }
      s.position.copy(side)
      s.rotation.y=Math.atan2(start.x-side.x,start.z-side.z)
      s.userData.home=[side.x,side.y,side.z,.42,side.y+2.6]
      w.scene.add(s);w.actors.push(s)
      ground.close(side.x,side.z,.45)
    }
    // If the walker told her to put the robe on, she is at the desk in it,
    // until a clean take lets her go.
    this.her=undefined
    if(w.id==='mall'&&d.at>=route.length&&d.answers[51]===1&&d.last!==1){
      this.her=w.figure(12.1,0,-10.2,'#8a4a52',-2.2,undefined,1.04)
      ground.close(12.1,-10.2,.5)
    }
    ground.survey()
    // A loose card, if this room has one the walker has not read.
    const spare=loose.find(l=>l.room===w.id&&!d.takes.includes(l.n))
    if(spare){
      const at=ground.hide([start,this.mic],spare.n*7919)
      if(at){
        const mesh=looseCard()
        mesh.position.set(at.x,at.y+.02,at.z)
        w.scene.add(mesh)
        this.card={mesh,take:spare,at}
      }
    }
    if(this.ended&&!d.quiet.includes(w.id))this.findQuiet(w,start)
    // Where the reel stands in this room.
    this.take=undefined
    this.again=false
    if(d.at>=route.length){
      this.phase=w.id==='mall'?'desk':here===route.length-1&&!this.ended?'lead':'idle'
      if(this.ended&&here>0&&main[here].ask){this.take=main[here];this.again=true;this.phase='approach'}
    }
    else if(here===d.at){
      this.take=main[here]
      if(d.stage===1){
        this.phase=this.take.ask?'ask':'act'
        this.rolling=1
      }else this.phase='approach'
    }else if(here===d.at-1)this.phase='lead'
    else this.phase='idle'
    this.phaseTime=this.still=this.knocks=0;this.rode=false;this.heardNotes=''
    this.remembered=false
    this.aim()
  }
  private findQuiet(w:World,start:T.Vector3){
    const standing=w.actors.filter(a=>a.userData.home&&a!==this.small&&a.visible)
    let actor=standing.sort((a,b)=>b.position.distanceToSquared(start)-a.position.distanceToSquared(start))[Math.min(1,standing.length-1)]
    if(!actor){
      const at=this.ground!.hide([start,this.mic],4057)
      if(!at)return
      actor=w.figure(at.x,at.y,at.z,'#7b6f9c',Math.atan2(start.x-at.x,start.z-at.z))
    }
    this.one={actor,held:0,tapAt:0}
  }
  private aim(){
    const w=this.w!,p=this.e.camera.position
    const goal=this.phase==='approach'||this.phase==='desk'&&!this.ended?this.spot:
      this.phase==='lead'?this.exit(w):undefined
    this.pathGoal=goal
    this.path=goal&&this.ground!.path(p.x,p.z,goal.x,goal.z)
    // From the doors of the mall the steps go straight up the hall first,
    // in plain view, and only then turn under the gallery.
    if(goal&&w.id==='mall'&&goal===this.spot&&p.z>6&&Math.abs(p.x)<7){
      const up=this.ground!.path(p.x,p.z,.6,1),on=this.ground!.path(.6,1,goal.x,goal.z)
      if(up&&on)this.path=[...up,...on]
    }
    this.lit=-1
    if(this.path)this.prints!.lay(w,this.path,.74,this.data.at>=19)
    else this.prints!.lay(w,[],.74)
  }
  private exit(w:World){
    const to=this.data.at>=route.length?'mall':route[this.data.at]
    const g=w.gates.find(g=>g.target===to&&Math.abs(g.y-w.floor(g.x,g.z))<1.5)??w.gates.find(g=>g.target===to)
    if(!g)return
    // A step short of the threshold, on whichever side of it can be walked to.
    for(const side of [1.3,-1.3]){
      const x=g.x+Math.sin(g.yaw)*side,z=g.z+Math.cos(g.yaw)*side
      if(this.ground!.reachable(x,z))return new T.Vector3(x,0,z)
    }
    const near=this.ground!.settle(g.x,g.z)
    return Math.hypot(near.x-g.x,near.z-g.z)<6?near:undefined
  }
  private slateFor(take:Take,suffix=''){
    return (take.n?'Take '+take.n:'No take')+'  ·  '+title(take.room)+suffix
  }
  private log(n:number){
    if(n&&!this.data.takes.includes(n))this.data.takes.push(n)
  }
  /** Her taps fade from the tape as the night goes on. */
  private get presence(){return Math.max(0,1-this.data.at/30)}
  private roll(on:boolean){
    if(on===this.rolling>0)return
    this.rolling=on?1:0
    this.tape.cue('clunk',0,.7)
    this.tape.roll(on)
  }
  private read(){
    const take=this.take!,d=this.data,w=this.w!
    this.phase='reading';this.phaseTime=0
    this.roll(true)
    this.tape.cue('tap',.8,this.presence);this.tape.cue('tap',1.02,this.presence*.8)
    // What the tape has: the walk the walker has just made.
    const recent=this.steps.slice(-8)
    let at=1.7
    for(let i=0;i<Math.max(5,recent.length);i++){
      const gap=recent[i+1]?T.MathUtils.clamp(recent[i+1].t-recent[i].t,.3,.85):.56
      const pan=recent[i]?T.MathUtils.clamp((recent[i].x-this.mic.x)*.2,-1,1):(i%2?.25:-.25)
      this.tape.cue('step',at,.55+.06*i,pan)
      const k=i
      window.setTimeout(()=>{if(this.w===w)this.small?.nod(.26+.02*k)},at*1000)
      at+=gap
    }
    if([1,3,6,12,14].includes(take.n))
      d.walks[take.n]=this.steps.slice(-10).map(s=>[Math.round((s.x-this.mic.x)*10),Math.round((s.z-this.mic.z)*10)] as Step)
        .filter(([x,z])=>Math.abs(x)<400&&Math.abs(z)<400)
    if(!this.again){
      this.log(take.n)
      if(take.act||take.ask)d.stage=1
      else{d.at++;d.stage=0}
      this.save()
    }
    this.prints!.clear()
    this.words.say(this.again?take.lines:linesOf(take,d.answers),this.slateFor(take),()=>{
      if(this.take!==take)return
      if(take.ask){this.phase='ask';this.phaseTime=0;this.knocks=0}
      else if(take.act){this.phase='act';this.phaseTime=0;this.still=0}
      else this.finish(take)
    })
  }
  private resolve(take:Take,extra:string[]=[]){
    const d=this.data
    this.phase='reading'
    this.words.hint('')
    const control=take.ask?'knock':take.act!
    if(!d.known.includes(control))d.known.push(control)
    if(!this.again){d.at++;d.stage=0}
    this.save()
    const lines=[...extra,...(this.again?[]:take.after??[])].map(l=>l.replace('{notes}',d.notes.split('').join(', ')))
    this.words.say(lines,this.slateFor(take),()=>this.finish(take))
  }
  private finish(take:Take){
    if(this.take!==take||!this.w)return
    const end=()=>{
      if(this.take!==take)return
      this.roll(false)
      this.phase=this.again?'idle':'lead';this.phaseTime=0
      this.aim()
    }
    const r=take.recall
    if(!r||this.again){end();return}
    // The reel runs back. One earlier line, and what it meant.
    const old=byNumber.get(r.n)!
    this.picture.style.backgroundImage='url('+(this.memories[r.n]??'/atlas/'+old.room+'.webp')+')'
    this.picture.classList.remove('run');void this.picture.offsetWidth;this.picture.classList.add('run')
    this.tape.cue('rewind',0,1)
    this.recallGoal=1;this.slow=true
    const walk=this.data.walks[r.n]??[]
    const yaw=this.rig?.group.rotation.y??0,cos=Math.cos(yaw),sin=Math.sin(yaw)
    const points=(walk.length>2?walk:[[0,60],[-3,52],[2,44],[-2,36],[1,28],[0,20],[0,12]] as Step[])
      .map(([x,z])=>new T.Vector3(this.mic.x-(x*cos+(z+8)*sin)*.1,0,this.mic.z-(-x*sin+(z+8)*cos)*.1))
    this.ghost!.lay(this.w,points,.7)
    for(let i=0;i<this.ghost!.count;i++){
      const k=i
      window.setTimeout(()=>{if(this.take===take){this.ghost?.show(k,1);this.tape.cue('step',0,.4,k%2?.4:-.4)}},1500+k*330)
    }
    this.words.say([old.lines[r.line]],'Take '+old.n+'  ·  '+title(old.room)+'  ·  recalled',()=>{
      this.recallGoal=0;this.slow=false
      this.ghost?.clear()
      this.tape.cue('clunk',0,.5)
    },true)
    this.words.say(r.silent&&!this.data.answers[r.n]?r.silent:r.then,this.slateFor(take),end)
  }
  /** Something sounded in the room. */
  heard(kind:string,value:number){
    if(!this.active||this.phase!=='act'||!this.take)return
    if(this.take.act==='pop'&&kind==='bubble')this.resolve(this.take)
    if(this.take.act==='notes'&&kind==='organ'){
      this.heardNotes+=String(Math.round(value)+1)
      if(this.heardNotes.length===3){this.data.notes=this.heardNotes;this.resolve(this.take)}
    }
  }
  /** The action control. True when the story has used it up. */
  press(){
    if(!this.active||!this.w)return false
    const p=this.e.camera.position
    if(this.phase==='ask'&&Math.hypot(p.x-this.mic.x,p.z-this.mic.z)<12&&this.knocks<2){
      this.knocks++;this.lastKnock=this.clock
      this.tape.cue('knock',0,1)
      this.small?.nod(.34)
      // The room may answer the knock as well.
      return false
    }
    if(this.phase==='minute'){this.spoil();return true}
    return false
  }
  crossed(from:string,to:string){
    const door=from+'/'+to
    if(doors.includes(door)&&!this.data.crossed.includes(door)){this.data.crossed.push(door);this.save()}
  }
  private answer(n:number){
    const take=this.take!,d=this.data
    if(!this.again)d.answers[take.n]=n
    const key=take.n+'/'+n
    if(!d.replies.includes(key))d.replies.push(key)
    this.resolve(take,take.ask![n===1?'one':n===2?'two':'none'])
  }
  // Take 60.
  private beginMinute(){
    const d=this.data
    this.phase='slate';this.phaseTime=0
    this.roll(true)
    const go=()=>{
      this.tape.cue('tap',.3,.25);this.tape.cue('tap',.52,.2)
      this.words.say([minute.slate[0],minute.promise[slot(d.answers[56])],minute.slate[1]],'Take 60  ·  Skymall',()=>{
        if(this.phase!=='slate')return
        this.phase='minute';this.secs=0;this.still=0;this.lit=-1
      })
    }
    if(this.ended&&d.takes.length===total&&!d.leader){
      d.leader=true;this.save()
      this.tape.cue('rewind',0,1);this.recallGoal=.8
      this.picture.style.backgroundImage='url('+(this.memories[1]??'/atlas/mall.webp')+')'
      this.words.say(minute.leader,'Leader  ·  before take 1',()=>{this.recallGoal=0;go()},true)
    }else go()
  }
  private spoil(){
    if(this.phase!=='minute')return
    const d=this.data,s=Math.max(1,Math.round(this.secs))
    d.endings|=2;d.last=2;d.spoiledAt=s
    this.save()
    this.endMinute()
    this.tape.cue('step',0,.9);this.tape.cue('step',.5,.8,.2)
    this.words.say([...minute.spoiled.map(l=>l.replace('{s}',String(s))),minute.broken[slot(d.answers[56])]].filter(Boolean),'Take 60  ·  Skymall')
    this.words.after(()=>{this.roll(false);this.phase='ended'})
  }
  private endMinute(){
    this.phase='reading'
    this.recallGoal=0
    this.tape.roll(true)
    for(const a of this.w!.actors)a.userData.witness=undefined
    this.words.pin(null)
    this.words.clear()
  }
  private clean(){
    const d=this.data,w=this.w!
    d.endings|=1;d.last=1
    this.save()
    this.endMinute()
    this.tape.cue('clunk',0,1)
    // She is on the tape at last: bare feet from the desk to the doors.
    const out=this.ground!.path(12.2,-12,0,26)
    if(out){
      this.prints!.tint('#c4dcff')
      this.prints!.lay(w,out,.7,true)
      for(let i=0;i<this.prints!.count;i++){
        const k=i
        window.setTimeout(()=>{if(this.w===w){this.prints?.show(k,1);this.tape.cue('step',0,Math.max(.12,.7-k*.014),T.MathUtils.clamp((this.prints!.spots[k][0]-this.e.camera.position.x)*.15,-1,1))}},4200+k*520)
      }
    }
    this.words.say([...minute.clean.slice(0,2),minute.kept[slot(d.answers[56])],minute.clean[2]].filter(Boolean),'Take 60  ·  Skymall')
    if(this.her)this.her.visible=false
    this.words.after(()=>{this.roll(false);this.phase='ended'})
  }
  private tickMinute(dt:number,speed:number){
    const w=this.w!,p=this.e.camera.position
    this.secs+=dt
    const s=this.secs
    if(s>1.2&&(speed>.3||Math.hypot(p.x-this.spot.x,p.z-this.spot.z)>2.2)){this.spoil();return}
    // The room goes down by stages: the score, then the hiss, then nothing.
    this.tape.roll(true,Math.max(0,.3*(1-s/36)))
    if(s>46)this.tape.whisper(Math.max(0,1-(s-46)/8))
    this.recallGoal=.32*smooth(s,10,22)*(1-smooth(s,52,58))
    const amount=smooth(s,6,18)
    for(const a of w.actors)a.userData.witness={x:p.x,z:p.z,amount}
    // The night passes on the slate, one take at a time.
    const heard=[...this.data.takes].sort((a,b)=>a-b)
    const k=Math.floor((s-10)/(44/Math.max(1,heard.length)))
    if(s>10&&s<54&&k!==this.lit&&heard[k]!==undefined){
      this.lit=k
      const take=byNumber.get(heard[k])!
      this.slateOnly('Take '+take.n+'  ·  '+title(take.room))
    }
    if(s>=54)this.slateOnly(s<59.5?String(Math.ceil(60-s)):'')
    if(s>=60)this.clean()
  }
  private slateOnly(text:string){this.words.pin(text)}
  /** Every frame the walker is on their feet in Story Mode. */
  frame(dt:number,speed:number){
    const w=this.w
    if(!this.active||!w||w!==this.e.world)return
    const e=this.e,p=e.camera.position,d=this.data
    this.clock+=dt;this.phaseTime+=dt
    this.tape.update(dt)
    this.words.update(dt*this.haste)
    this.recall=T.MathUtils.damp(this.recall,this.recallGoal,this.recallGoal>this.recall?2.2:1.4,dt)
    w.recall=this.recall<.004?0:this.recall
    this.still=speed<.3?this.still+dt:0
    // The walker's own footfalls, for the tape to have had already.
    this.stride+=speed*dt
    if(this.stride>.76){
      this.stride=0
      this.steps.push({x:p.x,z:p.z,t:this.clock})
      if(this.steps.length>14)this.steps.shift()
      if(d.last===2&&this.phase==='ended')this.small?.nod(.2)
    }
    const flat=(a:T.Vector3)=>Math.hypot(p.x-a.x,p.z-a.z)
    // Two seconds into a room that will be remembered: keep the view.
    if(!this.remembered&&this.phase==='approach'&&this.take&&sources.includes(this.take.n)&&this.phaseTime>2&&!this.again){
      this.remembered=true
      try{
        this.memories[this.take.n]=this.snap()
        localStorage.setItem(album,JSON.stringify(this.memories))
      }catch{}
    }
    this.picture.style.opacity=String(Math.min(.86,this.recall*.95))
    const level=Math.abs(p.y-1.67-this.spot.y)<1.6
    const heard=Math.max(this.tape.level,this.phase==='minute'?Math.min(1,speed*.6):Math.min(.5,speed*.12))
    this.rig?.run(dt,this.rolling,heard)
    this.desk?.run(dt,this.rolling||Number(d.at>=route.length)*.0,heard)
    switch(this.phase){
      case 'approach':
        if(flat(this.spot)<1.15&&level&&this.still>.55)this.read()
        break
      case 'ask':{
        if(this.knocks&&this.clock-this.lastKnock>1.7)this.answer(this.knocks)
        else if(!this.knocks&&(flat(this.mic)>11||this.phaseTime>75))this.answer(0)
        else if(!this.knocks&&this.phaseTime>14&&!d.known.includes('knock'))
          this.words.hint(this.device()==='touch'?'double-tap':this.device()==='pad'?'X':'E')
        break
      }
      case 'act':{
        const take=this.take!,act=take.act!
        if(w.rides.active)this.rode=true
        const done=act==='rise'?e.flight.active&&w.altitude>1.4:
          act==='slow'?w.timeScale<.6:
          act==='wade'?w.presence.wet&&w.presence.active:
          act==='ride'?this.rode&&!w.rides.active&&w.rides.progress>=1:
          act==='veil'?p.x>3.32&&p.x<5.85&&p.z< -7.76&&p.z> -10.38:
          act==='hold'?this.still>8:false
        if(done){this.resolve(take);break}
        if(this.phaseTime>40&&!d.known.includes(act)&&this.device()!=='touch'){
          const pad=this.device()==='pad'
          this.words.hint(act==='rise'?pad?'bumper':'L':act==='slow'?pad?'A':'T':'')
        }
        break
      }
      case 'desk':
        if(flat(this.spot)<1.2&&p.y<3&&this.still>.9&&!this.words.busy)this.beginMinute()
        break
      case 'ended':
        if(flat(this.spot)>6)this.phase='desk'
        break
      case 'minute':this.tickMinute(dt,speed);break
    }
    this.listening=this.words.busy||this.phase==='minute'||this.phase==='slate'
    this.trail(dt,p)
    // A loose card hisses when the walker is close, and that is all.
    if(this.card){
      const c=this.card,dist=flat(c.at)
      const m=c.mesh.material as T.MeshStandardMaterial
      m.emissiveIntensity=.55+.3*Math.sin(this.clock*2.3)
      if(!this.rolling)this.tape.whisper(1-smooth(dist,1.5,11))
      if(dist<1.25&&Math.abs(p.y-1.67-c.at.y)<1.5&&this.still>.5&&!this.words.busy){
        this.log(c.take.n);this.save()
        this.tape.cue('card',0,1)
        this.tape.cue('tap',.5,.5);this.tape.cue('tap',.72,.4)
        this.words.say(c.take.lines,'Take '+c.take.n+'  ·  loose card')
        c.mesh.visible=false
        this.card=undefined
        this.tape.whisper(0)
      }
    }
    // One of the hooded ones used to listen.
    if(this.one){
      const o=this.one,a=o.actor.position,dist=flat(a)
      if(dist<7&&this.clock>o.tapAt){
        o.tapAt=this.clock+4.5
        const pan=T.MathUtils.clamp((a.x-p.x)*.2,-1,1),g=.5*(1-dist/8)
        this.tape.cue('tap',0,g,pan);this.tape.cue('tap',.22,g*.8,pan)
      }
      o.held=dist<1.9&&speed<.3?o.held+dt:0
      if(o.held>2.4&&!this.words.busy){
        d.quiet.push(w.id);this.save()
        this.words.say([quiet[w.id]],'The quiet ones  ·  '+title(w.id))
        this.one=undefined
      }
    }
  }
  private trail(dt:number,p:T.Vector3){
    const prints=this.prints!
    const guiding=this.phase==='approach'||this.phase==='lead'||this.phase==='desk'&&!this.ended
    if(guiding&&this.pathGoal&&this.clock>this.repathAt){
      // Find where the walker is along the line. Stray, and the line is redrawn from their feet.
      let near=Infinity
      if(this.path)for(const q of this.path)near=Math.min(near,Math.hypot(q.x-p.x,q.z-p.z))
      if(!this.path||near>3.2||this.lit>28){this.repathAt=this.clock+1.2;this.aim()}
    }
    if(guiding&&prints.count){
      let nearest=0,best=Infinity
      for(let i=0;i<prints.count;i++){
        const [x,z]=prints.spots[i],dist=Math.hypot(x-p.x,z-p.z)
        if(dist<best){best=dist;nearest=i}
      }
      this.lit=nearest
      for(let i=0;i<prints.count;i++){
        const [x,z]=prints.spots[i],dist=Math.hypot(x-p.x,z-p.z)
        const amount=i>nearest&&i<=nearest+11?1-smooth(dist,6,10.5):0
        if(amount>.2&&prints.shown(i)<=.2&&this.clock>this.printAt){
          this.printAt=this.clock+.3
          this.w!.play('print',{x,y:p.y-1.5,z},.5)
        }
        prints.show(i,amount)
      }
    }else if(!guiding&&this.phase!=='reading'&&this.phase!=='ended')prints.clear()
    prints.update(dt)
    this.ghost!.update(dt)
  }
}
