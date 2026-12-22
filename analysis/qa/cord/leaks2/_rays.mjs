// node _rays.mjs room x0 x1 z0 z1 step [from]   the height of the scenery (the leak left out) under each point of a grid
import {chromium} from 'playwright'
const [id,x0,x1,z0,z1,step,from='6']=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await (await browser.newContext({viewport:{width:640,height:360}})).newPage()
page.on('pageerror',e=>console.log('ERR',e.message))
await page.addInitScript(()=>{
  const Real=window.WebSocket
  window.WebSocket=function(url,protocols){
    if([protocols].flat().includes('vite-hmr'))return {addEventListener(){},removeEventListener(){},send(){},close(){},readyState:0}
    return new Real(url,protocols)
  }
})
await page.goto((process.env.SKY_URL||'http://localhost:5613')+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:33,stage:0,known:['cord','pulse','rise','slow','strip','turn']});s.save()})
await page.click('#story');await page.waitForTimeout(1500)
await page.evaluate(id=>audit.travel(id),id);await page.waitForTimeout(300)
await page.waitForFunction(()=>!audit.target,null,{timeout:20000});await page.waitForTimeout(900)
const rows=await page.evaluate(async([x0,x1,z0,z1,step,from])=>{
  const T=await import('/node_modules/.vite/deps/three.js')
  const {story:s,engine:e}=audit,w=e.world,leak=s.object?.group,ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),rows=[]
  const mine=o=>{for(;o;o=o.parent)if(o===leak)return true;return false}
  w.scene.updateMatrixWorld(true)
  const head=['z\\x'];for(let x=x0;x<=x1+1e-6;x+=step)head.push(x.toFixed(1));rows.push(head.join('\t'))
  for(let z=z1;z>=z0-1e-6;z-=step){
    const row=[z.toFixed(1)]
    for(let x=x0;x<=x1+1e-6;x+=step){
      ray.set(new T.Vector3(x,from,z),down)
      const hit=ray.intersectObjects(w.scene.children,true).find(h=>h.object.visible&&!mine(h.object)&&!h.object.isPoints&&!h.object.isSprite&&h.object.material?.blending!==2&&h.object.material?.opacity!==0)
      row.push(hit?hit.point.y.toFixed(2):'-')
    }
    rows.push(row.join('\t'))
  }
  return rows
},[+x0,+x1,+z0,+z1,+step,+from])
console.log(rows.join('\n'))
await browser.close()
