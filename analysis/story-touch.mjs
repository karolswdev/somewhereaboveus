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
 await p.screenshot({path:'analysis/qa/story-phone-j.jpg'})
 await p.tap('#journal .dismiss')
 await p.evaluate(async()=>{
  const {choiceStep}=await import('/src/story/save.ts')
  const s=audit.story
  s.data.step=choiceStep('lobby')
  audit.load('lobby')
  const {station}=await import('/src/story/field.ts')
  audit.engine.camera.position.copy(station(audit.engine,0))
 })
 await p.waitForFunction(()=>audit.story.canRead)
 await p.touchscreen.tap(155,266);await p.touchscreen.tap(155,266)
 await p.waitForSelector('.reply');await p.screenshot({path:'analysis/qa/story-phone-choice.jpg'})
 await p.locator('.reply').nth(1).tap()
 assert.deepEqual(await p.evaluate(()=>audit.story.data.answers),[1])
 await p.tap('#pages .primary')
 await p.evaluate(async()=>{
  const {choiceStep}=await import('/src/story/save.ts')
  const {lamp}=await import('/src/story/lamps.ts')
  const s=audit.story
  s.data.step=choiceStep('maze');s.data.stroke=3;s.data.answers=[1,0,1,0,1]
  s.data.moves['33/2']=lamp(33,2).solution
  audit.load('maze')
  const {station}=await import('/src/story/field.ts')
  audit.engine.camera.position.copy(station(audit.engine,2))
 })
 await p.waitForFunction(()=>audit.story.canRead)
 await p.touchscreen.tap(155,266);await p.touchscreen.tap(155,266)
 await p.waitForSelector('.reply')
 await p.locator('.reply').first().tap()
 await p.waitForSelector('#pages .primary')
 await p.screenshot({path:'analysis/qa/story-phone-end.jpg'})
 await p.tap('#pages .primary')
 await p.waitForFunction(()=>!audit.target&&audit.engine.world.id==='mall')
 await p.tap('#journalButton')
 await p.locator('.register').last().tap()
 await p.locator('#pages button').filter({hasText:'Afterimage'}).tap()
 await p.waitForSelector('.lampGrid')
 await p.screenshot({path:'analysis/qa/story-phone-shift.jpg'})
 console.log('journal width',await p.locator('#journal').evaluate(e=>[e.clientWidth,e.scrollWidth]))
 assert.deepEqual(errors,[])
 console.log('PASS touch prologue, choice, ending, postgame, large board')
}finally{await b.close()}
