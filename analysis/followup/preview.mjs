import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
const issues=[]
const dir=(process.env.QA_DIR||'analysis/followup2/')+'production/'
fs.mkdirSync(dir,{recursive:true})
try {
 const p=await browser.newPage({viewport:{width:960,height:600},deviceScaleFactor:2})
 p.on('pageerror',err=>issues.push(err.message))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))issues.push(m.text())})
 await p.goto('http://localhost:5188/?audit')
 await p.click('#enter')
 assert(await p.evaluate(()=>!window.audit))
 await p.keyboard.press('h')
 for(const name of ['1970s Print','Worn VHS','Clean Digital']){
   await p.keyboard.press('f')
   await p.click('[data-stock="'+name+'"]')
   await p.keyboard.press('Escape')
   await p.waitForTimeout(720)
   await p.screenshot({path:dir+name.split(' ')[0]+'.jpg',quality:98})
 }
 await p.keyboard.press('h')
 await p.keyboard.press('m')
 await p.click('#visit-valley')
 await p.waitForFunction(()=>document.querySelector('#title').textContent==='Valley of Spires')
 await p.waitForTimeout(940)
 await p.keyboard.press('c')
 assert(await p.evaluate(()=>document.body.classList.contains('drifting')))
 await p.keyboard.press('w')
 assert(await p.evaluate(()=>!document.body.classList.contains('drifting')))
 await p.keyboard.press('f')
 await p.click('#reset')
 for(const [width,height] of [[1280,720],[390,844]]){
   await p.setViewportSize({width,height})
   await p.waitForTimeout(480)
   assert(await p.evaluate(()=>{const d=document.querySelector('#deck');return d.scrollHeight<=d.clientHeight+1&&d.scrollWidth<=d.clientWidth+1}))
   await p.screenshot({path:dir+'deck-'+width+'.jpg',quality:94})
 }
 console.log('Production presets, Atlas, Drift, movement, reset and layout passed',issues)
 assert(!issues.length)
}finally{await browser.close()}
