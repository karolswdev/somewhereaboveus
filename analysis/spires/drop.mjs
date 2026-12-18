import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='analysis/spires/drop/'
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'})
const log={issues:[],times:[]}
try{
 const p=await b.newPage({viewport:{width:720,height:1280}})
 p.on('pageerror',err=>log.issues.push(err.message))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))log.issues.push(m.text())})
 await p.goto('http://localhost:5188/?scene=spires')
 await p.click('#enter')
 await p.waitForTimeout(1000)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>document.querySelector('#destination').textContent.includes('Vertigo'))
 await p.waitForTimeout(280)
 await p.keyboard.up('w')
 await p.waitForTimeout(500)
 assert(await p.evaluate(()=>!window.audit&&!localStorage.length&&document.querySelector('#destination').textContent==='Vertigo Chute · E'))
 await p.keyboard.press('h')
 await p.keyboard.press('e')
 const start=Date.now()
 for(const t of [1.32,2.4,3.54,4.35,5.3,6.2,7.53,9.7,12.41,14.4,16.3,18.3]){
   await p.waitForTimeout(Math.max(0,t*1000-(Date.now()-start)))
   log.times.push((Date.now()-start)/1000)
   await p.screenshot({path:dir+String(log.times.length).padStart(2,'0')+'.jpg',quality:98})
 }
 await p.waitForFunction(()=>document.querySelector('#destination').textContent.includes('Sky lift'),null,{timeout:3500})
 log.landed=true
 await p.keyboard.press('h')
 await p.keyboard.down('w')
 await p.waitForFunction(()=>!document.querySelector('#destination').textContent.includes('Sky lift'),null,{timeout:4500})
 await p.keyboard.up('w')
 await p.waitForTimeout(1450)
 await p.screenshot({path:dir+'return.jpg',quality:98})
 await p.keyboard.down('w')
 await p.waitForFunction(()=>document.querySelector('#destination').textContent.includes('Vertigo'),null,{timeout:4500})
 await p.keyboard.up('w')
 log.walkedOntoLiftAndReachedCrest=true
 log.gl=await p.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getError())
 console.log(log)
 assert(!log.gl&&!log.issues.length)
}finally{
 fs.writeFileSync(dir+'audit.json',JSON.stringify(log,null,2))
 await b.close()
}
