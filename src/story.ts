import {Progress,prologue,route} from './story/save'
import {makeRound,roundsName} from './story/rounds'
import {business} from './story/business'
import {stage} from './story/stage'
import {cast} from './story/cast'
import {book,leader} from './story/book'
import {direction,instrument,makeLamp,station,tasks} from './story/field'
import type {Engine} from './engine'
import {zones,type World} from './world'

const chapters={
  call:{
    room:'mall',
    line:leader[0],
    hint:'Stand still on an orange floor disc until it glows.'
  },
  cross:{
    room:'mall',
    line:leader[1],
    hint:'Through the lower arch between the escalators.'
  },
  rise:{
    room:'emerge',
    line:leader[2],
    hint:'At the split disc, stand still and {act}.'
  },
  reply:{
    room:'disc',
    line:leader[3],
    hint:'{Act} to return to the mall.'
  },
  home:{
    room:'mall',
    line:leader[4],
    hint:'Look up at the ceiling.'
  },
}
export class Story extends Progress {
  active=false
  considering=-1
  tapeLevel=()=>0
  reelTime=()=>-1
  private held=0
  private stagedStep=-1
  private saveOnce(){if(this.stagedStep!==this.data.step){this.stagedStep=this.data.step;this.save()}}
  private notes=''
  private marker?:ReturnType<typeof makeLamp>
  private atWorld?:World
  private path?:ReturnType<typeof business>
  use(){return this.path?.use()}
  private production?:ReturnType<typeof stage>
  get speaker(){return this.production?.worker.position}
  private round?:ReturnType<typeof makeRound>
  get onDuty(){return this.active&&this.data.job>=0}
  work(){return this.onDuty?this.round?.interact():''}
  atDesk=false
  private close=false
  private bearing=''
  private ready=false
  private lampStep=-1
  get chapter():typeof prologue[number]|undefined{return prologue[this.data.step]}
  get scene(){
    if(this.chapter)return chapters[this.chapter]
    const {relay,legs}=this.data
    const room=this.nextRoom
    if(this.data.job>=0)return {room,line:roundsName(this.data.job),hint:'The journal has the address.'}
    if(relay>=0)return {room,line:'Night relay · '+(legs[relay]+1)+' of 5',hint:'Walk through the arch to '+zones.find(z=>z.id===route(relay)[legs[relay]+1])!.title}
    if(this.done)return {room,line:this.percent===100?'Morning shift':'Last Call · The end',hint:this.percent===100?'Lost & Found · A last recording':'Return to the lost property desk in Skymall or open the journal for night shifts.'}
    const line=(this.index+1)+' · '+book[this.index].title
    const person=cast[room]
    const hint=this.page===1?tasks[room]:this.page===0?room==='mall'?'Lost & Found · By the right escalator':person.name+' · '+person.item
      :person.finish[0].toUpperCase()+person.finish.slice(1)
    return {room,line,hint}
  }
  get label(){return this.started?'Continue story':'Story Mode'}
  get destination(){return this.chapter==='cross'?'emerge':this.scene.room}
  get reading(){return this.active&&!this.chapter&&!this.done&&this.data.relay===-1&&!this.onDuty}
  get tool(){
    return this.reading&&this.page===1&&!this.ready&&this.close?instrument(this.nextRoom):undefined
  }
  get canRead(){return this.reading&&this.ready}
  start(){this.active=true;this.save()}
  leave(){this.active=false;this.resetField()}
  resetField(){
    this.atDesk=false
    this.considering=-1
    this.stagedStep=-1;this.lampStep=-1;this.held=0;this.notes='';this.bearing='';this.ready=this.close=false
    if(this.marker)this.marker.visible=false
  }
  unloaded(){
    this.resetField()
    this.round=undefined
    this.path=undefined
    this.production=undefined
    this.marker=undefined
    this.atWorld=undefined
  }
  advance(from:typeof prologue[number]){
    if(!this.active||this.chapter!==from)return false
    this.data.step++
    this.save()
    return true
  }
  completePage(){
    if(this.page===2){
      delete this.data.moves[this.index+'/2']
      this.data.load=Math.max(0,this.data.load-1)
      if(this.index===book.length-1)this.data.load=0
    }
    this.data.step++
    this.data.stroke=0
    this.data.ready=false
    this.resetField()
    this.save()
  }
  listen(w:World,kind:string,value:number){
    if(!this.reading||this.page!==1||this.nextRoom!==w.id)return
    if(kind==='organ'&&w.id==='organ'){
      this.notes=(this.notes+String(value+1)).slice(-4)
      if(this.notes==='1358')this.data.ready=true
    }
    if(kind==='bubble'&&w.id==='bubbles')this.data.ready=true
    if(kind==='resonance'&&this.close&&['arcade','cathedral','pyramids','forest','cloud','masks','disc'].includes(w.id)){
      this.data.ready=true
      if(w.id==='masks'){
        const melody=this.data.answers[1]?[0,2,4,7]:[6,1]
        melody.forEach((v,i)=>setTimeout(()=>{if(this.active&&this.atWorld===w)w.play('organ',w.camera.position,v)},250*(i+1)))
      }
    }
  }
  // Returns an updated instruction only when it has changed.
  field(e:Engine,dt:number,act:string,update:(s:string)=>void){
    const w=e.world,p=e.camera.position
    if(this.onDuty){
      if(this.round?.id!==this.data.job)this.round=makeRound(e,this)
      const hint=this.round.instruction(act)
      if(hint!==this.bearing){update(hint);this.bearing=hint}
      return
    }
    if(!this.production&&(w.id==='mall'||this.index>=book.findIndex(b=>b.room===w.id)))this.production=stage(e,this)
    if(this.done&&w.id==='mall'&&this.data.relay===-1){
      const atDesk=Math.hypot(p.x-12.7,p.z+12)<3.6&&p.y<3.6
      const hint=atDesk?act+'  ·  Listen to take 115':this.scene.hint
      if(hint!==this.bearing){update(hint);this.bearing=hint}
      this.atDesk=atDesk
      return
    }
    if(this.chapter==='home'&&w.id==='mall'){
      this.held=e.pitch>.85?this.held+dt:0
      const hint=this.held?'Hold your gaze · '+Math.max(1,Math.ceil(1.5-this.held))+' s':chapters.home.hint
      if(hint!==this.bearing){update(hint);this.bearing=hint}
      if(this.held>=1.5&&this.advance('home')){
        this.held=0
        w.lightDiscs?.()
        return true
      }
    }
    if(!this.reading||this.nextRoom!==w.id)return
    if(this.atWorld!==w){
      this.path=business(e,this)
      this.marker=makeLamp(w,this.data.answers)
      this.atWorld=w
      this.lampStep=-1
      if(w.id==='pool'){
        const count=this.data.answers[0]?3:2
        for(let i=0;i<count;i++){
          const orb=this.marker.children[0].clone()
          orb.scale.setScalar(.52)
          this.marker.add(orb)
          w.tick(t=>orb.position.set(Math.sin(t+i*2.4)*.83,.24*Math.sin(t*1.6+i),Math.cos(t+i*2.4)*.83))
        }
      }
    }
    const marker=this.marker!
    if(this.lampStep!==this.data.step){
      this.lampStep=this.data.step
      marker.position.copy(station(e,this.page))
    }
    const a=marker.position,id=w.id
    this.close=Math.hypot(p.x-a.x,p.z-a.z)<2.65&&Math.abs(p.y-a.y)<3.2
    const task=this.page===1
    marker.visible=task&&!['spires','bubbles'].includes(id)
    if(this.path?.active()){
      const hint=this.path.instruction(act)
      if(hint){
        marker.visible=false
        this.ready=this.close=false
        if(hint!==this.bearing){update(hint);this.bearing=hint}
        return
      }
    }
    marker.scale.setScalar(.66)
    let hint=this.scene.hint.replace('{act}',act)
    if(task&&!this.data.ready){
      const lookUp=['emerge','curtain','citadel','apex','maze'].includes(id)
      const lookDown=['lobby','pool','desert','canal','terrace'].includes(id)
      const still=['procession','pyramids'].includes(id)
      const stay=id==='pyramids'?8:still?5:3
      const holding=this.close&&(lookUp?e.pitch>.62:lookDown?e.pitch<-.55:still&&e.velocity.length()<.22)
      this.held=holding?this.held+dt:0
      if(this.held)hint+=' · '+Math.max(0,Math.ceil(stay-this.held))+' s'
      if(this.held>=stay)this.data.ready=true
      if(this.tool){
        const flight=this.tool==='Levitate'
        if(flight?e.flight.active:w.timeScale<.6)this.data.ready=true
        else if(act!=='double-tap')hint+=' · '+(act==='X'?flight?'Bumper':'A':flight?'L':'T')
      }
      if(this.close&&['valley','gorge'].includes(id)){
        const [x,,z]=w.start
        if(Math.cos(Math.atan2(x-p.x,p.z-z)+e.yaw)>.86)this.data.ready=true
      }
      if(id==='gallery'&&p.x>3.32&&p.x<5.85&&p.z< -7.76&&p.z> -10.38||
        id==='mall'&&p.y>6.36&&p.z< -26||
        (id==='park'||id==='spires')&&!w.rides.active&&w.rides.progress>=1)this.data.ready=true
      if(id==='organ'&&this.notes)hint+=' · '+this.notes
    }
    const scene=task?this.production?.performance:undefined
    const ready=task?this.data.ready&&!scene?.remaining:this.close
    if(task&&this.data.ready&&scene){
      marker.visible=false
      if(scene.remaining){
        this.saveOnce()
        const cue:Record<string,string>={lobby:'the little staircase',curtain:'the paper moons',valley:'the miniature street',forest:'the blue door',villa:'the tape machine',apex:'the glass'}
        hint=scene.watching()?'Keep watching · '+scene.remaining+' s':'Turn to face '+cue[id]+'. '+direction(e,scene.target)
        if(scene.target.distanceTo(p)<1.1&&!scene.watching())hint='Step back to see '+cue[id]+'.'
      }
    }
    if(id==='gallery'&&this.page===2)hint='Step inside the waterfall chamber to thread the projector.'
    if(id==='spires'&&this.page===2&&p.y<30)hint='Ride the glowing sky lift back to the top.'

    if(ready&&!this.ready&&task){
      this.save()
      w.play('shimmer',p,1)
    }
    this.ready=ready
    const person=cast[id]
    if(ready){
      const what=this.page===2?person.finish:task?'listen':id==='mall'?'hold out your hand':'take the '+person.item
      hint=(act==='double-tap'?'Double-tap':act)+'  ·  '+what
    }
    else if(!this.close&&(!task||marker.visible)&&!(id==='spires'&&p.y<30))hint+='   ·   '+direction(e,a).split(' · ')[0]
    if(id==='mall'&&this.page===0&&!ready){
      const distance=p.distanceTo(a)
      // Let the glowing sign do the last few metres of wayfinding.
      hint=distance<6?'':distance<13?'Lost & Found':'By the right escalator, under the gallery.'
    }
    if(hint!==this.bearing){update(hint);this.bearing=hint}
    return false
  }
}
