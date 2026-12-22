// What a file's arrival costs: every frame from the crossing on, and when the model came. Each room new to a fresh browser. node arrive.mjs [room...]   OLD=<folder of leak-*.glb>: with those instead
import {open} from './lib.mjs'
for(const id of process.argv.slice(2)){
  const {browser,page,errors}=await open()
  if(process.env.OLD)await page.route('**/leak-*.glb',r=>r.fulfill({path:process.env.OLD+'/'+r.request().url().split('/').pop().split('?')[0],contentType:'model/gltf-binary'}))
  const r=await page.evaluate(async id=>{const {route}=await import('/src/cord/script.ts');if(route.indexOf(id)>6)audit.story.data.at=route.indexOf(id)+1
    const f=[],from=performance.now();let last=from,up=0,came=0;audit.travel(id)
    return await new Promise(ok=>{const t=()=>{const n=performance.now();f.push([Math.round(n-from),+(n-last).toFixed(0)]);last=n
      if(!up&&audit.engine.world.id===id&&!audit.target)up=Math.round(n-from)
      if(!came&&audit.engine.world.id===id&&audit.story.object?.group.children.some(c=>c.type==='Group'))came=Math.round(n-from)
      n-from<9000?requestAnimationFrame(t):ok({up,came,long:f.filter(x=>x[1]>40),afterUp:Math.max(...f.filter(x=>up&&x[0]>up+50).map(x=>x[1]))})};requestAnimationFrame(t)})},id)
  console.log(id,JSON.stringify(r),errors.length?errors.slice(0,2):'');await browser.close()
}
