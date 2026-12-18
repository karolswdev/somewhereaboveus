import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:960,height:540}})
page.on('pageerror',err=>console.error(err))
page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(-2000))})
await page.goto('http://localhost:5187/analysis/check.html')
await page.waitForFunction(()=>window.shot!==undefined)
const folder='analysis/qa/'+(process.argv[2]||'one')
fs.mkdirSync(folder,{recursive:true})
for(const id of process.argv.length>3?process.argv.slice(3):ids){
 const result=await page.evaluate(id=>shot(id),id)
 console.log(id,JSON.stringify(result[1]),result[3])
 await page.waitForTimeout(100)
 await page.evaluate(()=>e.draw(1,.01))
 await page.screenshot({path:folder+'/'+id+'.jpg',quality:94})
}
} finally {await browser.close()}
