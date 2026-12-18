import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1440,height:900}})
p.on('pageerror',console.error)
p.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(-2000))})
await p.goto('http://localhost:5187/?audit')
await p.waitForFunction(()=>window.audit)
const shot=async n=>{await p.waitForTimeout(380);await p.screenshot({path:'analysis/qa/'+n+'.jpg',quality:94})}
await shot('start')
await p.setViewportSize({width:390,height:844});await shot('mobile')
await p.setViewportSize({width:1280,height:720})
await p.click('#enter')
await p.waitForTimeout(800)
await shot('walk')
console.log(await p.evaluate(()=>[document.pointerLockElement?.nodeName,window.audit.audio.ctx?.state]))
await p.keyboard.press('m');await shot('atlas')
await p.click('#visit-valley')
await p.waitForFunction(()=>!window.audit.target)
await shot('entered')
await p.keyboard.press('f');await shot('deck')
}finally{await browser.close()}
