import './style.css'
import * as T from 'three'
import {stocks,type Stock} from './postprocessing'
import {Engine} from './engine'
import {zones} from './world'
import {Controller} from './gamepad'
import {Soundtrack,type Movement} from './audio'
import {journey} from './journey'
import {Story} from './story'
import {exchanges} from './story/choices'
import {recording,morning} from './story/book'
import {otherEar,splice} from './story/other-ear'
import {overhears} from './story/overhears'
import {intertitles} from './story/intertitles'
import {journal} from './story/journal'

const $=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
const engine=new Engine()
const {camera,renderer,arc,deck:{film}}=engine
const canvas=renderer.domElement
const audio=new Soundtrack()
const buttons=new Set<string>()
const controller=new Controller()
const story=new Story()
story.tapeLevel=()=>audio.tapeLevel()
const captions=intertitles($('line'),$('objective'),audio,take=>{
  if(take<127||take>133)return
  const bit=1<<(take-127)
  if(story.data.heard&bit)return
  story.data.heard|=bit
  story.save()
})
let lastBeat='',opening=false
story.reelTime=()=>captions.elapsed
let onward='',childSpoke=false,quietUntil=0
let gamepadMode=false
const stick=new T.Vector2(),forward=new T.Vector3()
const query=new URLSearchParams(location.search)
let entered=false,drift=false,muted=false,drag=false
let panel:HTMLDialogElement|undefined
let time=0,previous=performance.now(),sinceLoad=0
let slow=false,scale=1,lastSpace=-Infinity
let target='',transition=0
let idleMs=180_000,lastInput=previous,quietAt=Infinity
function activity(){
  lastInput=performance.now()
  if(drift){
    document.body.classList.remove('drift-quiet')
    quietAt=lastInput+3500
  }
}
for(const name of ['pointermove','pointerdown','keydown','wheel','touchstart'])
  window.addEventListener(name,activity,{capture:true,passive:true})
const pad=(i:number)=>String(i).padStart(2,'0')
const zone=(id:string)=>zones.find(z=>z.id===id)!
let doorMessage='',grounded=''
function load(id:string){
  grounded=''
  onward='';childSpoke=false
  captions.clear()
  lastBeat=''
  story.unloaded()
  engine.load(id)
  engine.world.timeScale=scale
  lastSpace=-Infinity
  sinceLoad=0
  const w=engine.world
  w.play=(kind,pos,value)=>{
    audio.play(kind,pos,value)
    if(!panel&&!drift&&!target)story.listen(w,kind,value)
  }
  // Only a visitor who has stepped inside leaves a trace of the journey.
  if(entered)journey.visit(id)
  if(id==='mall')w.onDiscLit=()=>{
    if(!drift&&!panel&&!target&&story.advance('call'))renderStory()
  }
  if(story.active){
    if(id==='emerge'&&!drift)story.advance('cross')
    renderStory()
  }
  audio.setZone(id,w.emitters,w.gates)
  const url=new URL(location.href)
  if(url.searchParams.get('scene')!==id){
    url.searchParams.set('scene',id)
    history.replaceState(history.state,'',url)
  }
  $('number').textContent=pad(1+zones.indexOf(zone(id)))
  $('title').textContent=zone(id).title
  for(const z of zones)$('visit-'+z.id).setAttribute('aria-current',String(id===z.id))
}
function travel(id:string){
  if(target)return
  captions.clear()
  arc.cancel(engine)
  arc.crossed()
  audio.resume()
  target=id
  transition=0
  buttons.clear()
  $('destination').textContent=''
}
function lock(){
  if(!document.pointerLockElement && canvas.requestPointerLock)
    try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
}
function dismiss(){
  if(panel?.classList.contains('encounter')){story.considering=-1;audio.stopTape()}
  if(panel)panel.close()
  panel=undefined
}
function show(id:string){
  arc.cancel(engine)
  if(drift)setDrift(false)
  const next=$<HTMLDialogElement>(id)
  const open=next.open
  dismiss()
  if(open)return
  buttons.clear()
  document.exitPointerLock?.()
  drag=false
  panel=next
  next.showModal()
  if(story.active){captions.clear();document.body.classList.remove('listening')}
  if(id==='atlas'){
    projectRoom(engine.world.id)
    if(entered)next.scrollTop=0
    else $('visit-'+engine.world.id).scrollIntoView({block:'nearest'})
  }
}
for(const modal of document.querySelectorAll('dialog')){
  modal.querySelector('button.dismiss')!.addEventListener('click',dismiss)
  modal.oncancel=()=>{if(modal.classList.contains('encounter')){story.considering=-1;audio.stopTape()};panel=undefined}
  // A double tap on the room can open a question on pointerup. Its
  // compatibility click belongs to the canvas, even over an answer.
  let pressed=false
  modal.addEventListener('pointerdown',()=>{pressed=true})
  modal.addEventListener('click',event=>{
    if(event.detail&&!pressed)event.stopImmediatePropagation()
    pressed=false
  },true)
  modal.onclick=e=>{
    if(e.target!==modal||!e.detail)return
    const b=modal.getBoundingClientRect()
    if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss()
  }
}
// Thirty seconds after entering, the instruments withdraw. The first time,
// one line says how to call them back, and dissolves fifteen seconds later.
let veilAt=Infinity,hintUntil=Infinity,hinted=false
function unveil(){
  document.body.classList.remove('veiled','hidden','hint','walking')
  quietUntil=0
  hintUntil=Infinity
  veilAt=performance.now()+30_000
}
window.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'&&e.clientY<innerHeight*.14&&document.body.classList.contains('veiled'))unveil()
},{capture:true,passive:true})
// A free cursor carried to the top or bottom edge, where the instruments
// were, finds them again, and they stay while it rests there.
window.addEventListener('pointermove',e=>{
  if(!entered||e.pointerType!=='mouse'||e.buttons||document.pointerLockElement)return
  if(e.clientY>innerHeight*.14&&e.clientY<innerHeight*.86)return
  if(document.body.classList.contains('veiled'))unveil()
  else if(veilAt<Infinity)veilAt=performance.now()+30_000
},{capture:true,passive:true})
const journalUI=journal(story,renderStory,dismiss,goTo,n=>audio.play('organ',camera.position,n),
  (cut,line)=>{dismiss();captions.say(line,false,cut)},(step,reply,voice)=>{
    const j=(step-5)%3
    if(j===2){
      onward=story.destination
      captions.hint(action()+'  ·  '+zone(onward).title)
    }
    if(story.done){
      const answer=story.data.answers[5]
      captions.say(exchanges[5].later[answer],false,108+answer,'',-1,true)
    }else{
      const {take,text}=recording(step,story.data.answers)
      captions.follow(text,false,take,reply,voice,!!reply)
    }
  },step=>{void audio.speak(step)},()=>engine.world.id,(i,k)=>{
    story.considering=k
    if(k>=0)audio.glimpse(i,k)
  },()=>{
    slow=false
    onward=lastBeat=''
    startStory()
  })
$('restart').onclick=()=>{
  show('journal')
  journalUI.restart(dismiss)
}
function openJournal(read=false){
  if(!story.active||target||arc.active||engine.world.rides.active)return
  if(panel?.id==='journal'){dismiss();return}
  if(read&&!journalUI.needsPanel()){journalUI.read();return}
  show('journal')
  if(read)journalUI.read()
  else journalUI.home()
}
$('journalButton').onclick=$('atlasJournal').onclick=()=>openJournal()
const action=()=>gamepadMode?'X':touch?'double-tap':'E'
function renderStory(){
  const {active,scene}=story
  const here=engine.world.id===scene.room
  if(!entered&&!active){
    $('story').querySelector('span')!.textContent=story.label
    $('restart').hidden=!story.started
    $('storyHint').textContent=story.started?'Last Call · '+story.percent+'% complete':'Last Call · A found recording'
  }
  $('modeName').textContent=active?'Last Call · '+story.percent+'%':'Free Explore'
  $('switchMode').textContent=active?'Free Explore':story.label
  $('checkpoint').hidden=!active
  $('checkpoint').textContent='Go to '+zone(story.destination).title
  $('chapter').hidden=!active||drift
  if(onward&&onward!==story.destination)onward=''
  $('journalButton').hidden=$('atlasJournal').hidden=!active
  $('drift').hidden=active
  $('playNotes').hidden=$('tool').hidden=true
  document.body.classList.toggle('story',active)
  const sky=engine.world.scene.getObjectByName('Closing light')
  if(sky)sky.visible=active&&story.done
  if(!active){document.body.classList.remove('listening','walking');return}
  const act=touch&&!gamepadMode?'double-tap':'press '+action()
  const beat=engine.world.id+'/'+story.data.step
  if(lastBeat!==beat){
    lastBeat=beat
    if(here&&story.chapter&&scene.line)captions.follow(scene.line,opening,story.data.step)
    else if(here&&story.done&&story.percent===100)captions.say(morning,opening,107)
    else if(!here||story.chapter)captions.clear()
    opening=false
  }
  let hint=here||story.done&&story.data.relay===-1
    ?scene.hint.replace('{act}',story.chapter?act:action()).replace('{Act}',act[0].toUpperCase()+act.slice(1))
    :'Open the Atlas to continue in '+zone(story.destination).title+'.'
  if(story.data.job>=0||story.data.relay>=0)onward=''
  if(here&&story.chapter==='call'){
    const walk=gamepadMode?'Left stick':touch?'Left pad':'WASD'
    hint=walk+'   ·   Stand still on an orange floor disc.'
  }
  captions.hint(onward?action()+'  ·  '+zone(onward).title:hint)
  if(story.done&&engine.world.id==='mall'){
    let light=sky as T.HemisphereLight|undefined
    if(!light){
      light=new T.HemisphereLight('#fff5cf','#74526a',0)
      light.name='Closing light'
      engine.world.scene.add(light)
    }
    const dawn=story.percent===100
    light.color.set(dawn?'#fff5cf':story.data.answers[5]?'#9189f5':'#ffd489')
    light.intensity=dawn?1.6:.62
  }
}
function startStory(){
  opening=!entered
  story.start()
  if(!entered){
    if(engine.world.id!==story.scene.room)load(story.scene.room)
    enter()
  }else{
    // Begin at the chapter entrance, even when resuming from the same world.
    goTo(story.scene.room)
  }
  renderStory()
  unveil()
}
function freeExplore(){
  captions.clear();lastBeat=onward=''
  story.leave()
  doorMessage=''
  dismiss()
  renderStory()
  unveil()
}
$('switchMode').onclick=()=>story.active?freeExplore():startStory()
$('checkpoint').onclick=()=>goTo(story.destination)
let selectedNote=0
for(let n=0;n<8;n++){
  const key=document.createElement('button')
  key.textContent=String(n+1)
  key.onclick=()=>{
    if(engine.world.organ?.near())engine.world.organ.note(n)
  }
  $('playNotes').append(key)
}
function selectNote(step:number){
  selectedNote=(selectedNote+step+8)%8
  Array.from($('playNotes').children).forEach((b,j)=>b.classList.toggle('selected',j===selectedNote))
}
$('tool').onclick=()=>{
  if(story.tool==='Levitate')levitate()
  else if(story.tool==='Dream Time')slow=!slow
}
$('story').onclick=startStory
function enter(){
  if(entered)return
  activity()
  veilAt=performance.now()+30_000
  entered=true
  journey.visit(engine.world.id)
  const w=engine.world
  void audio.start().then(()=>{
    if(w===engine.world&&w.arrival)audio.play('arrival',{x:0,y:6,z:-6},1)
  }).catch(()=>{$('volume').title='Click to retry audio'})
  w.arrival?.begin()
  document.body.classList.add('entered','arriving')
  // Shader compilation can stall the first frame. Start the recording
  // only once the cover has really cleared, even on a cold renderer.
  const cover=$('cover')
  const settled=()=>{
    if(Number(getComputedStyle(cover).opacity)>.001)requestAnimationFrame(settled)
    else document.body.classList.remove('arriving')
  }
  requestAnimationFrame(settled)
  if(matchMedia('(pointer:fine)').matches) lock()
}
$('enter').onclick=enter
function silence(){
  muted=!muted
  $('volume').innerHTML='<svg><use href="#'+(muted?'silent':'sound')+'"/></svg><span>Sound '+(muted?'off':'on')+'</span>'
  $('volume').setAttribute('aria-label',muted?'Unmute':'Mute')

  audio.setLevels({muted})
  if(entered&&!muted)audio.resume(true)
}
$('volume').onclick=silence
$('atlasButton').onclick=()=>show('atlas')
$('fx').onclick=()=>show('deck')
$('help').onclick=()=>show('controls')
$('full').onclick=()=>document.fullscreenElement?void document.exitFullscreen():void document.documentElement.requestFullscreen?.()
$('drift').onclick=()=>setDrift(!drift)
if(!document.fullscreenEnabled)$('full').style.display='none'
function setDrift(on:boolean){
  if(on&&story.active)return
  if(on)arc.cancel(engine)
  if(drift===on||(on&&engine.world.rides.active))return
  lastInput=performance.now()
  quietAt=on?lastInput+2750:Infinity
  document.body.classList.remove('drift-quiet')
  drift=on
  $('destination').textContent=''
  document.body.classList.toggle('drifting',on)
  $('drift').setAttribute('aria-pressed',String(on))
  engine.align()
  if(on){
    engine.flight.reset(engine.world)
    buttons.clear()
    drag=false
    document.exitPointerLock?.()
    if(!target&&!engine.joinDrift())travel(engine.world.id)
  }else if(engine.world.blocked(camera.position.x,camera.position.y,camera.position.z)){
    travel(engine.world.id)
  }
}
function goTo(id:string){
  audio.resume(true)
  dismiss()
  if(!entered)enter()
  if(!target)travel(id)
  else if(transition<.4)target=id
  else{target='';film.u.crossing.value=film.u.dissolve.value=0;travel(id)}
}
for(const label of document.querySelectorAll('[data-count]'))label.textContent=String(zones.length)
const projection=$('atlas').querySelector<HTMLElement>('.projection')!
let projected=''
function projectRoom(id:string){
  if(projected===id)return
  projected=id
  projection.style.backgroundImage='url(/atlas/'+id+'.webp)'
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    projection.animate([{opacity:0},{opacity:.36}],{duration:940,easing:'ease-out'})
}
for(const [i,z] of zones.entries()){
  const b=document.createElement('button')
  b.innerHTML='<img loading="lazy" src="/atlas/'+z.id+'.webp" alt=""/><span><small>'+pad(i+1)+'</small>'+z.title+'</span>'
  b.id='visit-'+z.id
  b.onfocus=b.onpointerenter=()=>projectRoom(z.id)
  b.onclick=()=>goTo(z.id)
  $('grid').appendChild(b)
}
const preset=$('preset')
const settingsKey='skymall.deck.v1'
let currentStock:Stock='Worn VHS',movement:Movement='Auto'
const ranges=new Map<string,HTMLInputElement>()
function save(){
  const levels=Object.fromEntries(Array.from(ranges,([k,v])=>[k,v.valueAsNumber]))
  try{localStorage.setItem(settingsKey,JSON.stringify({stock:currentStock,movement,levels}))}catch{}
}
function choose(mode:Movement){
  movement=mode
  for(const button of $('movement').querySelectorAll('button'))
    button.setAttribute('aria-pressed',String(button.dataset.movement===mode))
  audio.setMovement(mode)
}
const modes={Auto:'All movements',I:'Mallets',II:'Fanfare',III:'Rhodes',IV:'Celesta',V:'Emerge',VI:'Spires'}
for(const m of Object.keys(modes) as Movement[]){
  const button=document.createElement('button')
  button.textContent=m
  button.dataset.movement=m
  button.title=modes[m]
  button.setAttribute('aria-label',m+' · '+modes[m])
  button.onclick=()=>{audio.resume(true);choose(m);save()}
  $('movement').append(button)
}
const resetAudio:(()=>void)[]=[]
function stock(name:Stock){
  currentStock=name
  film.preset(name)
  for(const button of preset.querySelectorAll('button'))
    button.setAttribute('aria-pressed',String(button.dataset.stock===name))
  for(const key of ['grain','bloom','halation','chroma','lines'] as const){
    const input=$<HTMLInputElement>(key)
    input.disabled=name==='Clean Digital'&&key!=='bloom'
    input.value=String(film.u[key].value)
    input.dispatchEvent(new Event('input'))
  }
}
for(const name of Object.keys(stocks) as Stock[]){
  const button=document.createElement('button')
  button.dataset.stock=name
  button.textContent=name==='Clean Digital'?'Clean':name
  button.onclick=()=>{audio.resume(true);stock(name);save()}
  preset.append(button)
}

function knob(section:'optics'|'audio',name:string,id:string,value:number,change:(v:number)=>void,max=1){
  const label=document.createElement('label')
  const output=document.createElement('output'),input=document.createElement('input')
  label.htmlFor=id
  label.textContent=name
  output.htmlFor.add(id)
  output.setAttribute('aria-hidden','true')
  input.type='range';input.id=id
  input.min='0';input.max=String(max);input.step='.01'
  label.append(output,input)
  const update=()=>{
    const v=input.valueAsNumber
    output.textContent=Math.round(v*100)+'%'
    input.setAttribute('aria-valuetext',output.textContent)
    input.style.setProperty('--pct',(v/max*100)+'%')
    change(v)
  }
  const init=()=>{input.value=String(value);update()}
  ranges.set(id,input)
  input.oninput=update
  if(section==='audio')resetAudio.push(init)
  init()
  $(section).append(label)
}
for(const [id,name] of [['grain','Film grain'],['bloom','Bloom'],['halation','Halation'],['chroma','Chroma bleed'],['lines','Scanlines']] as const)
  knob('optics',name,id,film.u[id].value,v=>film.u[id].value=v,id==='chroma'?2:1)
knob('audio','Master volume','master',.75,v=>audio.setLevels({master:v}))
knob('audio','Soundtrack','music',1,v=>audio.setLevels({music:v}))
knob('audio','Environment','ambience',.75,v=>audio.setLevels({ambience:v}))
knob('audio','Tape voice','voice',1,v=>audio.setLevels({voice:v}))
function restore(){
  stock('Worn VHS')
  choose('Auto')
  try{
    const saved=JSON.parse(localStorage.getItem(settingsKey)??'null')
    if(!saved)return
    if(Object.hasOwn(stocks,saved.stock))stock(saved.stock)
    if(Object.hasOwn(modes,saved.movement))choose(saved.movement)
    for(const [id,input] of ranges){
      const value=saved.levels?.[id]
      if(Number.isFinite(value)&&!input.disabled){
        input.valueAsNumber=value
        input.dispatchEvent(new Event('input'))
      }
    }
  }catch{}
}
restore()
$('deck').addEventListener('input',save)
$('reset').onclick=()=>{
  resetAudio.forEach(fn=>fn())
  stock('Worn VHS');choose('Auto')
  try{localStorage.removeItem(settingsKey)}catch{}
}

function photograph(){
  if(!entered||panel)return
  const d=new Date()
  const name='skymall-'+engine.world.id+'-'+d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'-'+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds())+'.png'
  // Read the finished film pass before the compositor clears the backbuffer.
  engine.draw(time,0)
  canvas.toBlob(blob=>{
    if(!blob)return
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob);a.download=name
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  },'image/png')
  audio.play('shutter',camera.position,1)
  $('exposure').animate([{opacity:1},{opacity:0}],{duration:280,easing:'ease-out'})
}
$('still').onclick=photograph

const ray=new T.Raycaster(),aim=new T.Vector2()
// What the prompts call the E key on a screen without one.
const touch=matchMedia('(pointer:coarse)').matches,useKey=touch?'double-tap':'E'
function interact(event?:PointerEvent){
  const w=engine.world
  if(!entered||panel||target||w.rides.active||drift)return false
  if(event&&!document.pointerLockElement)aim.set(event.clientX/innerWidth*2-1,1-event.clientY/innerHeight*2)
  else aim.set(0,0)
  camera.updateMatrixWorld()
  ray.setFromCamera(aim,camera)
  if(w.organ?.near()){
    const key=w.organ.pick(ray)
    if(key>=0||!event){w.organ.note(key>=0?key:0);return true}
  }
  return w.popBubble?.(ray)??false
}

function look(dx:number,dy:number){
  if(dx||dy)engine.world.arrival?.release()
  if(arc.active)return
  const sensitivity=.0023*Math.tan(camera.fov*Math.PI/360)/Math.tan(engine.world.fov*Math.PI/360)
  engine.yaw-=dx*sensitivity
  engine.pitch=T.MathUtils.clamp(engine.pitch-dy*sensitivity,-1.55,1.55)
}
let pressedX=0,pressedY=0,moved=0
let lastTap=0,tapX=0,tapY=0
canvas.onpointerdown=e=>{
  if(!entered||panel)return
  if(drift)setDrift(false)
  if(e.button===2)buttons.add('RightClick')
  drag=true
  pressedX=e.clientX;pressedY=e.clientY;moved=0
  if(!document.pointerLockElement)canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  if(!drag||document.pointerLockElement||panel)return
  const dx=e.clientX-pressedX,dy=e.clientY-pressedY
  look(dx*1.52,dy*1.52);moved+=Math.abs(dx)+Math.abs(dy)
  pressedX=e.clientX;pressedY=e.clientY
}
document.addEventListener('mousemove',e=>{
  if(document.pointerLockElement===canvas&&!panel&&!drift)look(e.movementX,e.movementY)
})
canvas.oncontextmenu=e=>e.preventDefault()
window.addEventListener('mouseup',e=>{if(e.button===2)buttons.delete('RightClick')})
canvas.onpointerup=e=>{
  if(e.button===2)buttons.delete('RightClick')
  if(drag&&moved<4&&e.button===0&&!panel){
    const used=interact(e)
    if(!used&&e.pointerType==='mouse')lock()
    // A finger has no E key: a double tap on the scene resonates, boards
    // and ascends in its place.
    if(e.pointerType!=='mouse'){
      const now=performance.now()
      if(!used&&now-lastTap<340&&Math.hypot(e.clientX-tapX,e.clientY-tapY)<44){lastTap=0;resonate()}
      else{lastTap=used?0:now;tapX=e.clientX;tapY=e.clientY}
    }
  }
  drag=false
}
canvas.onpointercancel=()=>{drag=false;buttons.delete('RightClick')}
const thumb=$('stick')
function joystick(e:PointerEvent){
  const r=thumb.getBoundingClientRect()
  stick.set((e.clientX-r.left-50)/40,(e.clientY-r.top-50)/40).clampLength(0,1)
  thumb.firstElementChild!.setAttribute('style','transform:translate('+stick.x*32+'px,'+stick.y*32+'px)')
}
thumb.onpointerdown=e=>{setDrift(false);thumb.classList.add('held');thumb.setPointerCapture(e.pointerId);joystick(e)}
thumb.onpointermove=e=>{if(thumb.hasPointerCapture(e.pointerId))joystick(e)}
thumb.onlostpointercapture=()=>{stick.set(0,0);thumb.classList.remove('held');thumb.firstElementChild!.removeAttribute('style')}
const moves=['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowUp','ArrowDown','ArrowRight','ShiftLeft','ShiftRight']
function levitate(){
  if(!entered||target||panel||engine.world.rides.active)return
  if(drift)setDrift(false)
  if(arc.active){arc.cancel(engine);return}
  if(!target){
    engine.flight.toggle(engine.world)
    if(engine.flight.active)arc.invite(engine,'levitate')
    if(arc.active)buttons.clear()
  }
}
function resonate(){
  if(!entered||target||panel||drift||arc.active)return
  const w=engine.world
  if(onward&&story.active&&!w.rides.active){
    const next=onward;onward=''
    travel(next)
    return
  }
  if(story.active&&story.done&&story.atDesk&&w.id==='mall'&&!story.onDuty&&story.data.relay===-1){
    if(captions.elapsed>=0)captions.clear()
    else void captions.minute(story.data.answers,story.percent===100,story.data.prints)
    return
  }
  if(story.onDuty&&!w.rides.active){
    const reply=story.work()
    if(reply){
      renderStory()
      captions.say(reply)
      return
    }
  }
  if(story.active&&!w.rides.active&&story.use())return
  if(story.canRead&&!w.rides.active){openJournal(true);return}
  const arch=engine.nearby(3.2)
  if(arch&&story.active&&!story.chapter&&!w.rides.active&&grounded!==arch.target){
    grounded=arch.target
    story.data.load=Math.max(0,story.data.load-1)
    story.save()
    w.play('filament',camera.position,1)
    captions.say((6-story.data.load)+' of 6 windows lit.')
    return
  }
  const chute=w.rides.chute
  if(chute&&!w.rides.active&&chute.crest){
    engine.flight.reset(w)
    chute.start(engine.velocity)
    engine.align()
  }else if(chute&&!w.rides.active&&chute.padDistance<4.8){
    travel(w.id)
  }else if(w.rides.onCoaster||w.rides.canBoard()){
    engine.flight.reset(w)
    w.rides.toggleCoaster()
    engine.align()
  }else if(!w.rides.active){
    w.resonance.send()
    if(w.id==='disc'&&story.advance('reply')){
      travel('mall')
      return
    }
    arc.invite(engine,'resonate')
    if(arc.active)buttons.clear()
  }
}
document.addEventListener('pointerlockchange',()=>{
  if(!document.pointerLockElement&&arc.active)arc.cancel(engine)
  if(!document.pointerLockElement&&entered)unveil()
  if(!document.pointerLockElement&&engine.world?.rides.onCoaster&&!panel&&!target)resonate()
})
window.onkeydown=e=>{
  if((e.ctrlKey&&!e.code.startsWith('Control')&&!engine.flight.active)||e.metaKey||e.altKey)return
  if(entered&&!panel&&e.code==='Space')e.preventDefault()
  if(e.repeat)return
  const key=e.code
  if(arc.active&&(key==='Escape'||moves.slice(0,8).includes(key)))arc.cancel(engine)
  if(key==='KeyM'||(key==='Tab'&&entered&&!panel)){
    e.preventDefault();show('atlas');return
  }
  if(key==='KeyV'){silence();return}
  if(!entered){
    if(key==='KeyH'&&!panel)document.body.classList.toggle('hidden')
    if(key==='Enter'&&!panel&&document.activeElement===document.body)enter()
    return
  }
  if(panel?.classList.contains('encounter')){
    if(moves.slice(0,4).includes(key))dismiss()
    else if(key.startsWith('Arrow')||key==='KeyE'){
      e.preventDefault()
      const choices=panel.querySelectorAll<HTMLButtonElement>('.reply')
      if(key==='KeyE'){
        if(document.activeElement?.classList.contains('reply'))(document.activeElement as HTMLElement).click()
      }else choices[+(key==='ArrowRight'||key==='ArrowDown')].focus()
      return
    }
  }
  if(story.active&&key==='KeyJ'){openJournal();return}
  if(key==='KeyF')show('deck')
  else if(key==='Slash')show('controls')
  else if(!panel){
    if(key==='KeyP')photograph()
    if(key==='KeyL')levitate()
    if(key==='KeyT')slow=!slow
    if(key==='KeyE'||(key==='Escape'&&engine.world.rides.onCoaster))resonate()
    if(key==='BracketLeft'||key==='BracketRight'){
      e.preventDefault()
      travel(key==='BracketLeft'?engine.world.prev:engine.world.next)
    }
    if(!target&&key==='Space'){
      const now=performance.now()
      if(now-lastSpace<340){levitate();lastSpace=-Infinity}
      else lastSpace=now
    }
    if(!target&&['Space','ControlLeft','ControlRight','KeyQ','KeyZ'].includes(key))buttons.add(key)
    const organ=engine.world.organ
    if(!target&&!drift&&/^Digit[1-8]$/.test(key)&&organ?.near())organ.note(Number(key.slice(-1))-1)
    if(key==='KeyC')setDrift(!drift)
    if(key==='KeyH'){
      if(document.body.matches('.veiled,.hidden'))unveil()
      else document.body.classList.add('hidden')
    }
    if(moves.includes(key)){
      e.preventDefault()
      if(drift)setDrift(false)
      buttons.add(key)
    }
  }
}
window.onkeyup=e=>buttons.delete(e.code)
window.onblur=()=>{buttons.clear();drag=false}
const held=(a:string,b:string)=>Number(buttons.has(a)||buttons.has(b))
function padPress(i:number){
  if(!gamepadMode){
    gamepadMode=true
    selectNote(0)
    if(story.active)renderStory()
  }
  if(panel?.id==='journal'&&i!==1){
    const controls=Array.from(panel.querySelectorAll<HTMLElement>('button,summary')).filter(b=>b.getClientRects().length)
    const at=controls.indexOf(document.activeElement as HTMLButtonElement)
    if(panel.classList.contains('encounter')){
      const replies=panel.querySelectorAll<HTMLButtonElement>('.reply')
      if(i>=12&&i<=15){
        const back=i===12||i===14
        replies[at<=0?+back:at===1?1:0].focus()
      }
      if(i===0||i===2){
        if(at<=0)replies[0].focus()
        else controls[at].click()
      }
      return
    }
    if(i===0)controls[Math.max(0,at)]?.click()
    if(i>=12&&i<=15){
      const cells=controls[at]?.closest<HTMLElement>('.lampGrid')
      const stride=cells&&i<=13?Number(cells.style.getPropertyValue('--size')):1
      controls[(Math.max(0,at)+controls.length+((i===12||i===14)?-stride:stride))%controls.length]?.focus()
    }
    return
  }
  if(i===3&&!entered&&!panel&&story.started)$('restart').click()
  else if(i===3&&story.active)openJournal()
  else if(i===9)show('atlas')
  else if(i===2&&panel?.id==='atlas'&&entered)$('switchMode').click()
  else if(i===0&&panel?.id==='atlas'&&story.active&&!$('checkpoint').hidden)$('checkpoint').click()
  else if(i===1&&panel)dismiss()
  else if(i===1&&arc.active)arc.cancel(engine)
  else if(!panel){
    if(i===0){
      if(!entered)enter()
      else if(!$('playNotes').hidden)engine.world.organ?.note(selectedNote)
      else if(story.tool==='Dream Time')slow=!slow
      else interact()
    }
    if((i===14||i===15)&&!$('playNotes').hidden)selectNote(i===14?-1:1)
    if(i===2)entered?resonate():startStory()
    if(i===4||i===5)levitate()
    if(i===3&&entered)setDrift(!drift)
  }
}
let resolution=1,interval=0,count=0
window.onresize=()=>engine.resize(resolution)
function animate(now:number){
  const elapsed=(now-previous)/1000,dt=T.MathUtils.clamp(elapsed,.0001,.06)
  previous=now;sinceLoad+=dt
  const rate=arc.active?T.MathUtils.lerp(slow?.35:1,.4,arc.weight):slow?.35:1
  scale=T.MathUtils.damp(scale,rate,5.6,dt)
  if(Math.abs(scale-rate)<.001)scale=rate
  time+=dt*scale
  let speed=0
  const steering=stick.lengthSq()>.005||controller.move.lengthSq()>.005||moves.slice(0,8).some(k=>buttons.has(k))
  if(steering&&arc.active)arc.cancel(engine)
  if(steering&&entered)engine.world.arrival?.release()
  arc.update(engine,dt,id=>{
    // A direct Atlas visit to the Disc is not the ascent from the Hall.
    if(engine.world.id==='emerge'&&id==='disc')story.advance('rise')
    load(id)
  })
  const w=engine.world
  if(entered&&!panel&&!target&&!arc.active)arc.listen(w,dt,drift,engine.flight.active,steering)
  $('whisper').style.opacity=String(arc.whisper)
  if(now>=veilAt&&!panel){
    veilAt=Infinity
    document.body.classList.add('veiled')
    if(!hinted){hinted=true;hintUntil=now+15_000;document.body.classList.add('hint')}
  }
  if(now>=hintUntil){hintUntil=Infinity;document.body.classList.remove('hint')}
  w.timeScale=scale
  const padActive=controller.poll(padPress)
  engine.zoom(dt,!arc.active&&!target&&!panel&&!!held('KeyZ','RightClick'))
  const {move,look:turn}=controller
  if(padActive){
    activity()
    if(entered&&!panel&&!target&&(move.lengthSq()||turn.lengthSq())){
      if(drift)setDrift(false)
      look(turn.x*dt*1050,turn.y*dt*815)
    }
  }
  if(entered&&!panel&&!arc.active&&!w.rides.active){
    if(drift&&now>=quietAt){
      document.body.classList.add('drift-quiet')
      quietAt=Infinity
    }else if(!story.active&&!drift&&!target&&!drag&&!buttons.size&&!stick.lengthSq()&&now-lastInput>=idleMs){
      setDrift(true)
    }
  }
  if(!entered||drift||panel||target||arc.active||w.rides.active){
    w.presence.active=false
    w.presence.velocity.multiplyScalar(Math.exp(-dt*12))
  }
  if(!entered){
    camera.position.set(...w.start).add(new T.Vector3(Math.sin(time*.17)*.21,Math.sin(time*.23)*.06,Math.cos(time*.12)*.6-.6))
    camera.lookAt(...w.look)
    engine.align()
  }else if(!panel&&!target&&!arc.active){
    if(drift){
      if(engine.fly(dt))travel(w.next)
    }else{
      speed=engine.walk(dt,held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stick.x+move.x,
        held('KeyW','ArrowUp')-held('KeyS','ArrowDown')-stick.y-move.y,controller.sprint||!!held('ShiftLeft','ShiftRight'),
        Number(buttons.has('Space')||controller.rise)-Number(!!held('ControlLeft','ControlRight')||buttons.has('KeyQ')))
      if(!steering&&w.id==='ritual'&&engine.flight.active&&Math.hypot(camera.position.x,camera.position.z)<1.52&&camera.position.y>=3.48)
        arc.invite(engine,'torrent')
      story.pace(dt,speed,engine)
      const gate=engine.nearby(3.2),chute=w.rides.chute
      $('destination').textContent=w.rides.active||story.active&&(captions.playing||!!story.chapter)?'':chute?.crest?'Vertigo Chute · '+useKey:chute&&chute.padDistance<4.8?'Sky lift · '+useKey:gate?'↗  '+zone(gate.target).title:w.rides.canBoard()?'Coaster · '+useKey:w.organ?.near()?'Prism Organ · '+(touch?'tap a key':'1–8'):''
      if(story.active&&!captions.playing&&!onward&&!story.chapter&&gate&&!w.rides.active&&!story.canRead){
        $('destination').textContent+=' · '+(grounded===gate.target?'Grounded':action()+' to return current')
      }
      if(story.active&&story.field(engine,dt,action(),captions.hint)){
        renderStory()
        unveil()
      }
      const threshold=!w.rides.active&&sinceLoad>.85&&engine.nearby(.59)
      if(threshold){
        if(story.active){
          const relay=story.data.relay
          story.crossing(w.id,threshold.target,grounded===threshold.target)
          const finished=relay!==-1&&story.data.relay===-1
          doorMessage=finished?'Relay complete · '+zones[relay].title:overhears[w.id+'/'+threshold.target]??''
          if(finished)w.play('convergence',camera.position,1)
        }
        travel(threshold.target)
      }
      else if(chute&&!w.rides.active&&chute.padDistance<1.17)travel(w.id)
    }
  }
  if(story.active&&!panel&&!target&&!arc.active){
    $('playNotes').hidden=!(story.reading&&story.page===1&&w.organ?.near()&&!story.canRead)
    if(story.reading&&story.page===1&&story.data.ready&&['suite','reservoir','villa'].includes(w.id))slow=false
    const tool=story.tool
    $('tool').hidden=!touch||!tool
    if(tool&&$('tool').textContent!==tool)$('tool').textContent=tool
    if(!childSpoke&&story.reading&&story.index===0&&story.page===0&&w.id==='mall'&&story.speaker){
      const actor=story.speaker
      const child=forward.copy(actor).setY(actor.y+1.19).project(camera)
      if(Math.hypot(camera.position.x-actor.x,camera.position.z-actor.z)<3.8&&camera.position.y<3&&
        child.z<1&&Math.abs(child.x)<1.02&&Math.abs(child.y)<1){
        childSpoke=true
        captions.follow('“How did you get out of the picture?”')
      }
    }
    const channel=story.tune(dt,!captions.playing&&!w.rides.active&&!doorMessage)
    if(channel>=0){
      if(channel===6)captions.say(splice,false,133)
      else{
        captions.say(otherEar[channel],false,127+channel)
        if(story.data.reverse===63&&!(story.data.heard&64))captions.follow(splice,false,133,'',-1,true)
      }
    }
    if(story.canRead&&(story.page===1||story.passing)&&!journalUI.needsPanel()&&!captions.playing&&!w.rides.active)journalUI.read()
    if(doorMessage){
      if(!story.chapter)captions.say(doorMessage)
      doorMessage=''
    }
    if(!document.body.classList.contains('arriving'))captions.update()
    if(steering||captions.playing)quietUntil=now+3000
    document.body.classList.toggle('walking',now<quietUntil)
    document.body.classList.toggle('listening',captions.playing)
  }
  if(target){
    const pre=transition
    transition+=dt/.99
    if(transition>=.4&&pre<.4){
      load(target)
      film.u.dissolve.value=1
    }
    if(transition>=.4)film.u.dissolve.value=1-T.MathUtils.smoothstep(transition,.4,.96)
    else film.freeze=true
    film.u.crossing.value=Math.sin(Math.PI*Math.min(transition,1))**3
    if(transition>=1){target='';film.u.crossing.value=0}
  }
  if(entered){
    audio.current(story.active?story.data.load:0)
    const {rides,presence}=engine.world
    audio.update(dt,camera.position,camera.getWorldDirection(forward),speed,presence.active&&presence.wet,
      rides.active&&!rides.onCoaster&&!panel&&!target ? .1+.9*rides.progress:0,engine.world)
  }
  engine.draw(time,dt*scale,story.active&&!steering&&!target&&!arc.active&&!w.rides.active)
  if(!target&&sinceLoad>1.3&&elapsed<.16){
    interval+=elapsed;count++
    if(interval>2){
      const fps=count/interval
      const next=fps<49?Math.max(.58,resolution-.1):fps>58?Math.min(1,resolution+.05):resolution
      if(next!==resolution){resolution=next;engine.resize(resolution)}
      interval=0;count=0
    }
  }
  requestAnimationFrame(animate)
}
load(zones.some(z=>z.id===query.get('scene'))?query.get('scene')!:'mall')
// The first room waits, dim, until the visitor chooses to enter.
engine.world.arrival?.hold()
engine.draw(0,.01)
renderStory()
$<HTMLButtonElement>('enter').disabled=false
$<HTMLButtonElement>('story').disabled=false
if(import.meta.env.DEV&&query.has('audit'))Object.assign(window,{audit:{
  engine,audio,load,travel,story,
  get target(){return target},get drift(){return drift},
  get idleMs(){return idleMs},
  set idleMs(ms:number){if(Number.isFinite(ms)&&ms>=0)idleMs=ms}
}})
requestAnimationFrame(animate)
