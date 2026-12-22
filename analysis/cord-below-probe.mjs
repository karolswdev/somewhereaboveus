// Probe of the rooms that get an overlook, a dead cord or the lamp (round 4): floor heights, the gold, a still from above.
// SKY_URL=http://localhost:5641 node analysis/cord-below-probe.mjs sanctum valley ...
import {chromium} from 'playwright'
const root=process.env.SKY_URL||'http://localhost:5641',folder='analysis/qa/cord/r4-below'
const rooms=process.argv.slice(2)
const order=['mall','emerge','sanctum','arcade','lobby','suite','wardrobe','procession','curtain','organ','cathedral','ritual','pool','gallery','valley','reservoir','citadel','bubbles','spores','desert','park','gorge','pyramids','forest','temple','canal','villa','cloud','spires','masks','apex','terrace','disc','maze']
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
for(const id of rooms){
  const page=await (await browser.newContext({viewport:{width:1200,height:800}})).newPage()
  page.on('pageerror',e=>console.log('ERR',e.message))
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await page.evaluate(at=>{const s=audit.story;Object.assign(s.data,{at,stage:0,known:['cord','pulse','rise','slow','strip','turn']});s.save()},order.indexOf(id))
  await page.click('#story')
  await page.waitForFunction(id=>!audit.target&&audit.engine.world.id===id,id,{timeout:30000})
  await page.waitForTimeout(2500)
  const info=await page.evaluate(()=>{
    const w=audit.engine.world,s=audit.story,[l,r,b,f]=w.bounds,cells=[]
    for(let x=l;x<=r;x+=2)for(let z=b;z<=f;z+=2){const y=w.floor(x,z);if(y>1.2)cells.push([x,z,+y.toFixed(1)])}
    return {bounds:w.bounds,start:w.start,gates:w.gates.map(g=>[g.target,+g.x.toFixed(1),+g.y.toFixed(1),+g.z.toFixed(1)]),
      line:s.ways?.line?.filter((_,i)=>i%4===0).map(q=>[+q.x.toFixed(1),+q.z.toFixed(1)]),
      high:cells.sort((a,b)=>b[2]-a[2]).slice(0,40),
      actors:w.actors.map(a=>[a.name,+a.position.x.toFixed(1),+a.position.y.toFixed(1),+a.position.z.toFixed(1)])}
  })
  console.log(id,JSON.stringify(info))
  await page.evaluate(()=>{const e=audit.engine,[l,r,b,f]=e.world.bounds;e.camera.position.set((l+r)/2,40,(b+f)/2+.01);e.pitch=-1.55;e.yaw=0})
  await page.waitForTimeout(800)
  await page.screenshot({path:`${folder}/probe-${id}-top.jpg`,quality:80})
  await page.evaluate(()=>{const e=audit.engine,[sx,sy,sz]=e.world.start;e.camera.position.set(sx,sy,sz);const [lx,ly,lz]=e.world.look;e.yaw=Math.atan2(sx-lx,sz-lz);e.pitch=0})
  await page.waitForTimeout(800)
  await page.screenshot({path:`${folder}/probe-${id}-door.jpg`,quality:80})
  await page.context().close()
}
await browser.close()
