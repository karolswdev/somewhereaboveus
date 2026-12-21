// What is drawn at a point of a station: node analysis/qa/cord/strip2/pick.mjs room:view x,y [x,y...]   (x,y in 960x540 pixels)
import {chromium} from 'playwright'
const [station,...points]=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:960,height:540}})
page.on('pageerror',err=>console.log('ERR',err.message))
await page.goto((process.env.SKY_URL||'http://localhost:5397')+'/analysis/cord-strip.html')
await page.waitForFunction(()=>window.ready)
const [id,v='0']=station.split(':')
await page.evaluate(([id,v])=>{room(id,v);show(1,13)},[id,+v])
for(const pt of points){
  const [x,y]=pt.split(',').map(Number)
  console.log(pt,JSON.stringify(await page.evaluate(([x,y])=>pick(x,y),[x/960,y/540])))
}
await browser.close()
