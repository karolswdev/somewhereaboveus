import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const root='analysis/followup3/drift/'
const browser=await chromium.launch({channel:'chrome'})
const log={issues:[]}
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 p.on('pageerror',err=>log.issues.push(err.message))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))log.issues.push(m.text())})
 await p.goto('http://localhost:5187/?scene=valley&audit')
 await p.tap('#enter')
 await p.waitForTimeout(760)
 await p.tap('#drift')
 const take=async(name)=>{
  log[name]=await p.evaluate(()=>{
   const style=getComputedStyle(document.querySelector('#stick'))
   return {active:audit.drift,opacity:+getComputedStyle(document.querySelector('main')).opacity,display:style.display,events:style.pointerEvents}
  })
  await p.screenshot({path:root+'touch-'+name+'.jpg',quality:94})
  return log[name]
 }
 const on=await take('on')
 assert(on.active&&on.display==='grid'&&on.events==='auto')
 await p.waitForFunction(()=>getComputedStyle(document.querySelector('main')).opacity==='0')
 const quiet=await take('quiet')
 assert(quiet.active&&quiet.events==='none')
 await p.touchscreen.tap(200,475)
 await p.waitForTimeout(425)
 const manual=await take('manual')
 assert(!manual.active&&manual.opacity===1&&manual.events==='auto')
 assert(!log.issues.length)
}finally{
 fs.writeFileSync(root+'touch.json',JSON.stringify(log,null,2))
 await browser.close()
}
