// Built game, no audit interface. Resume just after the handoff and
// approach the listener via player controls in an isolated browser.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const root=process.env.SKY_URL||'http://localhost:4187'
const dir='analysis/qa/story'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:1152,height:720}})
const issues=[]
p.on('pageerror',e=>issues.push(e.message))
const wait=ms=>p.waitForTimeout(ms)
try{
  await p.goto(root)
  await p.click('#story')
  await p.evaluate(()=>{
    const key='skymall.lastCall.v1',ticket=JSON.parse(localStorage.getItem(key))
    ticket.step=6
    localStorage.setItem(key,JSON.stringify(ticket))
  })
  await p.reload()
  await p.click('#story')
  await p.waitForSelector('body.entered:not(.arriving)')
  const turn=(x,y)=>p.evaluate(([movementX,movementY])=>{
    document.dispatchEvent(new MouseEvent('mousemove',{movementX,movementY}))
  },[x,y])
  assert(await p.evaluate(()=>!!document.pointerLockElement))
  await turn(135,85)
  await p.keyboard.down('Shift')
  await p.keyboard.down('w')
  await wait(5060)
  await p.keyboard.up('w')
  await p.keyboard.up('Shift')
  await turn(52,40)
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('skymall.lastCall.v1')).reverse===1,null,{timeout:6500})
  await p.waitForFunction(()=>document.querySelector('#line').textContent.includes('Ada Vale'))
  await wait(450)
  assert.deepEqual(issues,[])
  console.log('PASS production controls, proximity, listener recording, persistent discovery')
}finally{
  await p.screenshot({path:dir+'/listener.jpg',quality:94})
  await b.close()
}
