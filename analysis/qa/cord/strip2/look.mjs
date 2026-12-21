// A few named stations, stripped, for close looks: node analysis/qa/cord/strip2/look.mjs <hour> room:view ...
import {chromium} from 'playwright'
const [hour,...list]=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:960,height:540}})
page.on('pageerror',err=>console.log('ERR',err.message))
page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,400))})
await page.goto((process.env.SKY_URL||'http://localhost:5397')+'/analysis/cord-strip.html')
await page.waitForFunction(()=>window.ready)
for(const item of list){
  const [id,v='0',cover]=item.split(':')
  await page.evaluate(([id,v,h,cover])=>{room(id,v);show(1,h);if(cover){strip.sky.uniforms.plainCover.value=+cover;show(1,h)}},[id,+v,+hour,cover])
  await page.screenshot({path:`analysis/qa/cord/strip2/look-${id}-${v}-${hour}${cover?'-c'+cover:''}.jpg`,quality:90})
}
await browser.close()
