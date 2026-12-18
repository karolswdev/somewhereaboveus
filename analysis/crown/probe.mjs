// Run a snippet in the capture page and save a still: a debugging aid.
//   node analysis/crown/probe.mjs "<js returning a value>" [out.jpg]
import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:{width:1280,height:720}})
page.on('console',m=>{if(m.type()!=='debug'&&!m.text().includes('[vite]'))console.log('console',m.text().slice(0,400))})
page.on('pageerror',e=>console.log('ERR',String(e)))
await page.goto('http://localhost:'+(process.env.PORT||5191)+'/analysis/check.html')
await page.waitForFunction(()=>window.shot!==undefined)
console.log(JSON.stringify(await page.evaluate(new Function(process.argv[2])),null,1))
if(process.argv[3])await page.screenshot({path:process.argv[3],quality:90})
await browser.close()
