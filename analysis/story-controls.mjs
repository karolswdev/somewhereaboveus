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
assert.match(await p.evaluate(()=>document.activeElement.textContent),/Travel to/)
await press(1)
await press(9)
await p.waitForSelector('#atlas[open]')
await press(2)
assert.equal(await p.locator('body.story').count(),0)
await p.reload()
await p.waitForSelector('#story:enabled')
assert.equal(await p.locator('#story span').textContent(),'Continue story')
await press(0)
assert.equal(await p.locator('body.story').count(),0)
assert.deepEqual(issues,[])
console.log('PASS simulated controller X starts story and activates disc, Y journal, D-pad focus, B exit, Atlas switch, reload, A Free Explore')
}finally{await browser.close()}
