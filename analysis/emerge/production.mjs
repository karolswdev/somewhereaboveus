import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
const log={issues:[]},root='analysis/emerge/production/'
try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',err=>log.issues.push(err.message))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))log.issues.push(m.text())})
 await p.goto('http://localhost:5188/?scene=emerge')
 await p.click('#enter')
 assert(await p.evaluate(()=>!window.audit&&!localStorage.length&&document.querySelector('[data-stock][aria-pressed=true]').dataset.stock==='Worn VHS'))
 await p.waitForTimeout(1000)
 await p.keyboard.down('w')
 await p.waitForTimeout(2880)
 await p.keyboard.up('w')
 await p.waitForTimeout(560)
 await p.keyboard.press('e')
 await p.waitForSelector('body.ascending',{timeout:1500})
 const time=Date.now()
 await p.waitForURL(/scene=disc/,{timeout:8500})
 log.crossingMs=Date.now()-time
 await p.waitForSelector('body.ascending',{state:'detached',timeout:6500})
 log.releaseMs=Date.now()-time
 await p.waitForTimeout(900)
 await p.screenshot({path:root+'landing.jpg',quality:95})
 log.gl=await p.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getError())
 console.log(log)
 assert(log.releaseMs>9100&&log.releaseMs<11000&&!log.issues.length&&!log.gl)
}finally{
 fs.writeFileSync(root+'landing.json',JSON.stringify(log,null,2))
 await b.close()
}
