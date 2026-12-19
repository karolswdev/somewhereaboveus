import {Progress,prologue,route} from './story/save'
import {book} from './story/book'
import {direction,instrument,makeLamp,station,tasks} from './story/field'
import type {Engine} from './engine'
import {zones,type World} from './world'

const chapters={
  call:{
    room:'mall',
    line:'A child whispers over the speakers. “If you can hear me, turn on the lights.”',
    hint:'Stand still on an orange floor disc until it glows.'
  },
  cross:{
    room:'mall',
    line:'“I’m where we used to wait for Mum.” You know that voice.',
    hint:'Walk between the escalators to the lower arch into the Hall of Emergence.'
  },
  rise:{
    room:'emerge',
    line:'The robes part just enough for you. “You promised you’d come back.”',
    hint:'Walk straight to the split disc. Stop in the centre and {act} to ascend.'
  },
  reply:{
    room:'disc',
    line:'It’s your voice, aged eight. “Can we go home now?”',
    hint:'{Act} to answer and return to Skymall.'
  },
  home:{
    room:'mall',
    line:'A small hand finds yours. “Show me our stars again.”',
    hint:'Look up at the ceiling and hold your gaze.'
  },
}
export class Story extends Progress {
  active=false
  private held=0
  private notes=''
  private marker?:ReturnType<typeof makeLamp>
  private atWorld?:World
  private close=false
  private bearing=''
  private ready=false
  private lampStep=-1
  get chapter():typeof prologue[number]|undefined{return prologue[this.data.step]}
  get scene(){
    if(this.chapter)return chapters[this.chapter]
    const {relay,legs}=this.data
    const room=this.nextRoom
    if(relay>=0)return {room,line:'Night relay · '+(legs[relay]+1)+' of 5',hint:'Walk through the arch to '+zones.find(z=>z.id===route(relay)[legs[relay]+1])!.title}
    if(this.done)return {room,line:this.percent===100?'Morning shift':'Last Call · The end',hint:'Open the journal to read your ending and trace the night shifts.'}
    const line=(this.index+1)+' · '+book[this.index].title
    const hint=this.data.step===prologue.length?'Follow the brass lamp. The journal keeps your claim ticket.'
      :this.page===1?tasks[room]:this.page===0?'Find the brass lamp.':'Mend the last lamp.'
    return {room,line,hint}
  }
  get label(){return this.started?'Continue story':'Story Mode'}
  get destination(){return this.chapter==='cross'?'emerge':this.scene.room}
  get reading(){return this.active&&!this.chapter&&!this.done&&this.data.relay===-1}
  get tool(){
    return this.reading&&this.page===1&&!this.ready&&this.close?instrument(this.nextRoom):undefined
  }
  get canRead(){return this.reading&&this.ready}
  start(){this.active=true;this.save()}
  leave(){this.active=false;this.resetField()}
  resetField(){
    this.lampStep=-1;this.held=0;this.notes='';this.bearing='';this.ready=this.close=false
    if(this.marker)this.marker.visible=false
  }
  unloaded(){
    this.resetField()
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
    if(this.page===2)delete this.data.moves[this.index+'/2']
    this.data.step++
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
    marker.visible=!task||!['spires','bubbles'].includes(id)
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
      if(id==='wardrobe'&&this.close||id==='gallery'&&Math.hypot(p.x-5.49,p.z+7.91)<2||
        id==='mall'&&p.y>6.36&&p.z< -26||
        (id==='park'||id==='spires')&&!w.rides.active&&w.rides.progress>=1)this.data.ready=true
      if(id==='organ'&&this.notes)hint+=' · '+this.notes
    }
    const ready=task?this.data.ready:this.close
    if(ready&&!this.ready&&task){
      this.save()
      w.play('shimmer',p,1)
    }
    this.ready=ready
    if(ready)hint=(act==='double-tap'?'Double-tap':'Press '+act)+' to '+(this.page===2?'mend the lamp.':'read.')
    else if(!this.close&&marker.visible)hint+=' '+direction(e,a)
    if(hint!==this.bearing){update(hint);this.bearing=hint}
    return false
  }
}
