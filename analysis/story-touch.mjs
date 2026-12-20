import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:375,height:720},hasTouch:true,isMobile:true})
const errors=[]
p.on('pageerror',err=>errors.push(err.message))
try{
 await p.goto('http://localhost:5187/?audit')
 await p.tap('#story')
 console.log('touch',await p.locator('#objective').textContent())
 await p.touchscreen.tap(155,266);await p.touchscreen.tap(155,266)
 await p.waitForFunction(()=>audit.story.data.step===1)
 await p.tap('#journalButton')
 await p.waitForTimeout(800)
 await p.screenshot({path:'analysis/qa/story-phone-j.jpg'})
 await p.tap('#journal .dismiss')
 await p.evaluate(async()=>{
  const {choiceStep}=await import('/src/story/save.ts')
  const s=audit.story
  s.data.step=choiceStep('lobby')
  audit.load('lobby')
  const {station}=await import('/src/story/field.ts')
  const e=audit.engine,p=station(e,0)
  const offset=p.clone().set(...e.world.start).sub(p);offset.y=0
  e.camera.position.copy(p).addScaledVector(offset.normalize(),2.45)
  e.camera.lookAt(p);e.align()
 })
 await p.waitForFunction(()=>audit.story.canRead)
 await p.touchscreen.tap(155,266);await p.touchscreen.tap(155,266)
 await p.waitForSelector('.reply');await p.waitForTimeout(1600);await p.screenshot({path:'analysis/qa/story-phone-choice.jpg'})
 const session=await p.context().newCDPSession(p)
 const point=async n=>{
   const b=await p.locator('.reply').nth(n).boundingBox()
   return {x:b.x+b.width/2,y:b.y+b.height/2}
 }
 const finger=(type,point)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]})
 await finger('touchStart',await point(0))
 await finger('touchMove',await point(1))
 await p.waitForFunction(()=>audit.story.considering===1)
 assert.deepEqual(await p.evaluate(()=>audit.story.data.answers),[])
 await p.waitForTimeout(730)
 await p.screenshot({path:'analysis/qa/story-phone-preview.jpg'})
 await finger('touchEnd')
 await p.waitForTimeout(370)
 assert.equal(await p.locator('#journal[open] .heard').count(),1)
 await p.screenshot({path:'analysis/qa/story-phone-selected.jpg'})
 assert.deepEqual(await p.evaluate(()=>audit.story.data.answers),[1])
 await p.waitForSelector('#journal',{state:'hidden'})
 await p.evaluate(async()=>{
  const {choiceStep}=await import('/src/story/save.ts')
  const {lamp}=await import('/src/story/lamps.ts')
  const s=audit.story
  s.data.step=choiceStep('maze');s.data.stroke=3;s.data.answers=[1,0,1,0,1]
  s.data.moves['33/2']=lamp(33,2).solution
  audit.load('maze')
  const {station}=await import('/src/story/field.ts')
  const e=audit.engine,desk=station(e,2)
  const offset=station(e,1).sub(desk);offset.y=0
  e.camera.position.copy(desk).addScaledVector(offset.normalize(),2.35)
  e.camera.lookAt(desk);e.align()
 })
 await p.waitForFunction(()=>audit.story.canRead)
 await p.touchscreen.tap(155,266);await p.touchscreen.tap(155,266)
 await p.waitForSelector('.reply')
 await p.waitForFunction(()=>audit.audio.take===106&&!!audit.audio.speech)
 await p.waitForTimeout(1700)
 await p.screenshot({path:'analysis/qa/story-phone-last.jpg'})
 await p.locator('.reply').first().tap()
 await p.waitForFunction(()=>audit.story.done&&audit.audio.take===108&&!!audit.audio.speech)
 await p.waitForTimeout(1700)
 await p.screenshot({path:'analysis/qa/story-phone-end.jpg'})
 await p.touchscreen.tap(155,266);await p.touchscreen.tap(155,266)
 await p.waitForFunction(()=>!audit.target&&audit.engine.world.id==='mall')
 await p.tap('#journalButton')
 await p.locator('.register').last().tap()
 await p.locator('#pages button').filter({hasText:'Afterimage'}).tap()
 await p.waitForSelector('.lampGrid')
 await p.waitForTimeout(420)
 await p.screenshot({path:'analysis/qa/story-phone-shift.jpg'})
 console.log('journal width',await p.locator('#journal').evaluate(e=>[e.clientWidth,e.scrollWidth]))
 assert.deepEqual(errors,[])
 console.log('PASS touch prologue, choice, ending, postgame, large board')
}finally{await b.close()}
