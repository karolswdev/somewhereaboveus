import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const root=process.env.SKY_URL||'http://localhost:5187'
const issues=[]
try{
const p=await browser.newPage({viewport:{width:1200,height:690}})
p.on('pageerror',err=>issues.push(err.message))
p.on('console',m=>{if(m.type()==='error')issues.push(m.text())})
await p.addInitScript(()=>{
  window.pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
})
const press=i=>p.evaluate(async i=>{
  const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
  pad.buttons[i].pressed=true
  await frame();await frame()
  pad.buttons[i].pressed=false
  await frame();await frame()
},i)
await p.goto(root)
await p.waitForSelector('#story:enabled')
await press(2)
await p.waitForSelector('body.story.entered')
await press(2)
await p.waitForFunction(()=>JSON.parse(localStorage.getItem('skymall.lastCall.v1')).step===1)
await press(3)
await p.waitForSelector('#journal[open]')
await press(13)
assert.match(await p.evaluate(()=>document.activeElement.textContent),/Replay/)
await press(13)
assert.match(await p.evaluate(()=>document.activeElement.textContent),/Travel to/)
await press(1)
await press(9)
await p.waitForSelector('#atlas[open]')
await press(2)
assert.equal(await p.locator('body.story').count(),0)
await p.reload()
await p.waitForSelector('#story:enabled')
assert.equal(await p.locator('#story span').textContent(),'Continue story')
await press(3)
await p.waitForSelector('#journal[open]')
assert.equal(await p.textContent('#journalTitle'),'Start over?')
await press(1)
assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('skymall.lastCall.v1')).step),1)
await press(0)
assert.equal(await p.locator('body.story').count(),0)
// The fifth room has no prior answer requirements. Resume with a valid
// checkpoint, approach the offer, decline once, then choose the second line.
await p.evaluate(()=>{
  const key='skymall.lastCall.v1',ticket=JSON.parse(localStorage.getItem(key))
  ticket.step=17
  localStorage.setItem(key,JSON.stringify(ticket))
})
await p.goto(root+'/?audit')
await p.waitForSelector('#story:enabled')
await press(2)
if(await p.evaluate(()=>!!window.audit)){
  await p.evaluate(async()=>{
    const {station}=await import('/src/story/field.ts')
    const e=audit.engine
    e.camera.position.copy(station(e,0))
  })
  await p.waitForFunction(()=>audit.story.canRead)
  await press(2)
  await p.waitForSelector('#journal.encounter[open]')
  await press(1)
  await p.waitForFunction(()=>!document.querySelector('#journal').open)
  assert.deepEqual(await p.evaluate(()=>audit.story.data.answers),[])
  await press(2)
  await p.waitForSelector('#journal.encounter[open]')
  await press(13);await press(13)
  assert.match(await p.evaluate(()=>document.activeElement.textContent),/Leave a light/)
  await press(0)
  assert.deepEqual(await p.evaluate(()=>audit.story.data.answers),[1])
  console.log('PASS controller dismiss, reopen and choose with D-pad and A')
}
assert.deepEqual(issues,[])
console.log('PASS simulated controller X starts story and activates disc, Y journal, D-pad focus, B exit, Atlas switch, reload, A Free Explore')
}finally{await browser.close()}
