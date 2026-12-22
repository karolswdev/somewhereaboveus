import './style.css'
import * as T from 'three'
import {stocks,type Stock} from './postprocessing'
import {Engine} from './engine'
import {zones} from './world'
import {Controller} from './gamepad'
import {Soundtrack,type Movement} from './audio'
import {journey} from './journey'
import {Story} from './cord/director'
import {ticket} from './cord/ticket'
import {Met} from './met'
import {Loading,patience} from './loading'
import {priming} from './prime'

const $=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
const engine=new Engine()
const {camera,renderer,arc,deck:{film}}=engine
const canvas=renderer.domElement
const met=new Met(renderer),loading=new Loading()
/** A room and how it is dressed: the story's lamps make other programs of the same walls. */
const dressed=(id:string)=>story.active?id+'+':id
const audio=new Soundtrack()
const buttons=new Set<string>()
const controller=new Controller()
const story=new Story(engine,audio,$('cord'),()=>gamepadMode?'pad':touch?'touch':'keys',$('recall'),()=>{
  // A small still of the finished frame, for a later recall.
  engine.draw(time,0)
  const still=document.createElement('canvas')
  still.width=512;still.height=Math.round(512*canvas.height/canvas.width)
  still.getContext('2d')!.drawImage(canvas,0,0,still.width,still.height)
  return still.toDataURL('image/jpeg',.62)
},id=>travel(id))
// One more day on which the place was opened. After staying, that is what wears it away.
story.open()
// The way up closed behind the visitor. It is open again once the night is over.
const ascends=()=>!story.active||story.ended
let quietUntil=0
let gamepadMode=false
const stick=new T.Vector2(),forward=new T.Vector3()
const query=new URLSearchParams(location.search)
let entered=false,drift=false,muted=false,drag=false
let panel:HTMLDialogElement|undefined
let time=0,previous=performance.now(),sinceLoad=0
let slow=false,scale=1,lastSpace=-Infinity
let target='',transition=0
// Frames in a row that came in time since the display was put up, and when the new room was first drawn under it.
let steady=0,opened=Infinity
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
function load(id:string){
  if(engine.world)met.learn()
  story.unloaded()
  engine.load(id)
  engine.world.timeScale=scale
  lastSpace=-Infinity
  sinceLoad=0
  const w=engine.world
  w.play=(kind,pos,value)=>{
    audio.play(kind,pos,value)
    if(!panel&&!drift&&!target)story.heard(kind,value)
  }
  // Only a visitor who has stepped inside leaves a trace of the journey.
  if(entered)journey.visit(id)
  story.loaded()
  renderStory()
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
  if(id==='atlas'){
    projectRoom(engine.world.id)
    if(entered)next.scrollTop=0
    else $('visit-'+engine.world.id).scrollIntoView({block:'nearest'})
  }
}
for(const modal of document.querySelectorAll('dialog')){
  modal.querySelector('button.dismiss')!.addEventListener('click',dismiss)
  modal.oncancel=()=>{panel=undefined}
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
const ticketUI=ticket(story,$('pages'),()=>{
  // A ticket was replaced or erased: dress the world again.
  if(!entered||story.active)startStory()
  else renderStory()
},dismiss)
function openTicket(){
  if(target||arc.active||engine.world.rides.active)return
  if(panel?.id==='ticket'){dismiss();return}
  ticketUI.render()
  show('ticket')
}
$('ticketButton').onclick=$('atlasTicket').onclick=openTicket
const eyebrowLine=$('welcome').querySelector('.eyebrow em')!.textContent
function renderStory(){
  const {active}=story
  if(!entered&&!active){
    $('story').querySelector('span')!.textContent=story.label
    $('storyHint').textContent=story.summary
    // The title's own line is Free Explore's. Only a night that has ended puts its own there, and staying puts none.
    const eyebrow=$('welcome').querySelector('.eyebrow em')!
    eyebrow.textContent=story.ended&&story.line||eyebrowLine
  }
  $('modeName').textContent=active?story.summary:'Free Explore'
  $('switchMode').textContent=active?'Free Explore':story.label
  // A night is never sent on by a button: the way on is walked.
  $('checkpoint').hidden=true
  $('chapter').hidden=!active||drift
  $('cord').hidden=!active
  $('drift').hidden=active
  $('playNotes').hidden=$('tool').hidden=true
  document.body.classList.toggle('story',active)
  if(!active)document.body.classList.remove('listening','walking')
}
// Changing mode always rebuilds the room, so nothing the story stood in it
// (a stand, a collider, a figure) can outlive the story.
function startStory(){
  story.begin()
  if(!entered){
    if(engine.world.id!==story.destination)load(story.destination)
    else story.loaded()
    enter()
  }else goTo(story.destination)
  renderStory()
  unveil()
}
function freeExplore(){
  story.leave()
  dismiss()
  // Caught in the second half of a crossing, the room that has just been built was dressed for the story too.
  if(entered&&target&&transition>=.4){target='';film.u.crossing.value=film.u.dissolve.value=0}
  if(entered&&!target)travel(engine.world.id)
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
  // Sent, not walked: no crossing is carried into the room.
  story.forget()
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
knob('audio','Tape','voice',1,v=>audio.setLevels({voice:v}))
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
  if(!entered||panel||waiting)return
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
    if(engine.flight.active&&ascends())arc.invite(engine,'levitate')
    if(arc.active)buttons.clear()
  }
}
function resonate(){
  if(!entered||target||panel||drift||arc.active)return
  const w=engine.world
  if(!w.rides.active&&story.press())return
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
    if(ascends())arc.invite(engine,'resonate')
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
  if(key==='KeyF')show('deck')
  else if(key==='Slash')show('controls')
  else if(!panel){
    if(key==='KeyP')photograph()
    if(key==='KeyL')levitate()
    if(key==='KeyT')slow=!slow
    if(key==='KeyE'||(key==='Escape'&&engine.world.rides.onCoaster))resonate()
    if(key==='BracketLeft'||key==='BracketRight'){
      e.preventDefault()
      // (Not past a question of the night's: it is answered first.)
      if(key==='BracketRight'&&story.refuses(engine.world.next))return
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
  if(panel?.id==='ticket'&&i!==1){
    const controls=Array.from(panel.querySelectorAll<HTMLElement>('button,summary')).filter(b=>b.getClientRects().length)
    const at=controls.indexOf(document.activeElement as HTMLButtonElement)
    if(i===0)controls[Math.max(0,at)]?.click()
    if(i>=12&&i<=15){
      controls[(Math.max(0,at)+controls.length+((i===12||i===14)?-1:1))%controls.length]?.focus()
    }
    return
  }
  if(i===3&&!entered&&!panel)openTicket()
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
// A new room's programs are being made, and the last frame of the old one is what there is to see.
let waiting=false,resized=false
/** Milliseconds. No driver is waited for longer than this before it is simply asked to draw. */
const longest=9000
// (Resized, the canvas is cleared: not while nothing can be drawn on it.)
window.onresize=()=>{if(waiting)resized=true;else engine.resize(resolution)}
function animate(now:number){
  const elapsed=(now-previous)/1000,dt=T.MathUtils.clamp(elapsed,.0001,.06)
  previous=now;sinceLoad+=dt
  if(story.active)story.always(dt,elapsed*1000)
  const dreaming=slow||story.slow
  const rate=arc.active?T.MathUtils.lerp(dreaming?.35:1,.4,arc.weight):dreaming?.35:1
  scale=T.MathUtils.damp(scale,rate,5.6,dt)
  if(Math.abs(scale-rate)<.001)scale=rate
  time+=dt*scale
  let speed=0
  const steering=stick.lengthSq()>.005||controller.move.lengthSq()>.005||moves.slice(0,8).some(k=>buttons.has(k))
  if(steering&&arc.active)arc.cancel(engine)
  if(steering&&entered)engine.world.arrival?.release()
  arc.update(engine,dt,id=>{
    load(id)
  })
  const w=engine.world
  if(entered&&!panel&&!target&&!arc.active&&ascends())arc.listen(w,dt,drift,engine.flight.active,steering)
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
    }else if(!story.carried){
      speed=engine.walk(dt,held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stick.x+move.x,
        held('KeyW','ArrowUp')-held('KeyS','ArrowDown')-stick.y-move.y,controller.sprint||!!held('ShiftLeft','ShiftRight'),
        Number(buttons.has('Space')||controller.rise)-Number(!!held('ControlLeft','ControlRight')||buttons.has('KeyQ')))
      if(ascends()&&!steering&&w.id==='ritual'&&engine.flight.active&&Math.hypot(camera.position.x,camera.position.z)<1.52&&camera.position.y>=3.48)
        arc.invite(engine,'torrent')
      // A night in progress names nothing: no arch, no ride, no instrument.
      const gate=engine.nearby(3.2),chute=w.rides.chute,named=ascends(),ride=named||story.offers('ride')
      $('destination').textContent=w.rides.active||story.active?'':chute?.crest&&ride?'Vertigo Chute · '+useKey:chute&&chute.padDistance<4.8&&ride?'Sky lift · '+useKey:gate&&named?'↗  '+zone(gate.target).title:w.rides.canBoard()&&ride?'Coaster · '+useKey:w.organ?.near()&&(named||story.offers('notes'))?'Prism Organ · '+(touch?'tap a key':'1–8'):''
      const threshold=!w.rides.active&&sinceLoad>.85&&engine.nearby(.59)
      if(threshold&&!story.refuses(threshold.target)){
        if(story.active)story.crossed(w.id,threshold.target,threshold)
        travel(threshold.target)
      }
      else if(chute&&!w.rides.active&&chute.padDistance<1.17)travel(w.id)
    }
  }
  if(story.active&&entered&&!panel&&!target){
    story.frame(dt,drift||arc.active?0:speed)
    // The organ's keys are drawn only for hands that have no number row.
    $('playNotes').hidden=!(story.wantsNotes&&(touch||gamepadMode)&&w.organ?.near())
    const tool=story.tool
    $('tool').hidden=!touch||!tool
    if(tool&&$('tool').textContent!==tool)$('tool').textContent=tool
    if(steering||story.listening)quietUntil=now+3000
    document.body.classList.toggle('walking',now<quietUntil)
    document.body.classList.toggle('listening',story.listening)
  }
  if(target){
    const pre=transition
    transition+=dt/.99
    // Asked for before the room is built, and unseen until the wait has been a long one.
    if(transition>=.3&&transition<.4&&!met.room(dressed(target))){loading.up(patience);opened=Infinity}
    if(transition>=.4&&pre<.4){
      load(target)
      film.u.dissolve.value=1
    }
    if(transition>=.4){
      film.u.dissolve.value=1-T.MathUtils.smoothstep(transition,.4,.96)
      // The new room is up: the cord and the small one are already coming through it.
      if(story.active)story.between(dt)
    }else film.freeze=true
    film.u.crossing.value=Math.sin(Math.PI*Math.min(transition,1))**3
    if(transition>=1){target='';film.u.crossing.value=0}
  }else film.u.crossing.value=engine.world.recall*.14
  if(entered){
    const {rides,presence}=engine.world
    audio.update(dt,camera.position,camera.getWorldDirection(forward),story.silent?0:speed,presence.active&&presence.wet,
      rides.active&&!rides.onCoaster&&!panel&&!target ? .1+.9*rides.progress:0,engine.world)
  }
  // The tape has caught once the picture runs again: what comes up late in a new room (the small one, a room far
  // below) can stop it a second time while it is still dissolving in.
  if(loading.on&&!engine.cold){
    steady=elapsed<.06?steady+1:0
    // (Where no frame ever comes in time, it goes all the same.)
    if(steady>2&&(!target||transition>.5&&!priming())||now-opened>2500)loading.settle()
  }
  const resting=story.active&&!steering&&!target&&!arc.active&&!w.rides.active
  const finish=(opening='')=>{
    engine.draw(time,dt*scale,resting)
    if(opening){
      opened=performance.now()
      loading.ready()
      // Not if the mode was changed while it waited: that was the room half undressed.
      if(opening===dressed(engine.world.id))met.drawn(opening)
    }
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
  if(!engine.cold){finish();return}
  const room=dressed(engine.world.id)
  engine.stage(time,dt*scale,loading.on)
  steady=0;opened=Infinity
  if(!met.waits()){loading.drop();finish(room);return}
  // Not foreseen, it goes up now; and from here nobody stands still. The old picture stays while the driver works.
  // (Continued from the title, the title is given the time to go.)
  // (The wait began with the frame: the room was built in it.)
  loading.up(document.body.classList.contains('arriving')?620:Math.max(0,patience-(performance.now()-now)))
  waiting=true
  let begun=0
  const wait=()=>{
    // The last third is finished while the draw is busy with the others: to wait for all would be to wait twice.
    const left=engine.unmade()
    begun||=left
    if(left>begun*.34&&performance.now()-now<longest){requestAnimationFrame(wait);return}
    waiting=false
    if(resized){resized=false;engine.resize(resolution)}
    finish(room)
  }
  requestAnimationFrame(wait)
}
load(zones.some(z=>z.id===query.get('scene'))?query.get('scene')!:'mall')
// The first room waits, dim, until the visitor chooses to enter.
engine.world.arrival?.hold()
engine.stage(0,.01)
met.waits()
engine.draw(0,.01)
met.drawn(dressed(engine.world.id))
renderStory()
$<HTMLButtonElement>('enter').disabled=false
$<HTMLButtonElement>('story').disabled=false
if(import.meta.env.DEV&&query.has('audit'))Object.assign(window,{audit:{
  engine,audio,load,travel,story,zones,met,loading,
  get target(){return target},get drift(){return drift},
  get idleMs(){return idleMs},
  set idleMs(ms:number){if(Number.isFinite(ms)&&ms>=0)idleMs=ms}
}})
requestAnimationFrame(animate)
