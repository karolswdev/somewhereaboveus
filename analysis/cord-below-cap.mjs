import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await (await browser.newContext({viewport:{width:800,height:600}})).newPage()
await page.goto('http://localhost:5641/?audit&scene=sanctum');await page.waitForFunction(()=>window.audit&&audit.engine.world.id==='sanctum')
await page.waitForTimeout(1500)
console.log(await page.evaluate(async()=>{
  const T=await import('/node_modules/.vite/deps/three.js'),w=audit.engine.world,rc=new T.Raycaster(),out=[]
  const meshes=[];w.scene.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o)})
  const [cx,cz]=[-6.62,23.77]
  for(const a of [0,1.57,3.14,4.71])for(const r of [0,.5,1,1.5,2,2.5,3,3.5,4,4.5,4.8,5.1]){
    rc.set(new T.Vector3(cx+Math.sin(a)*r,40,cz+Math.cos(a)*r),new T.Vector3(0,-1,0))
    const h=rc.intersectObjects(meshes,false)[0];out.push([a,r,h?+h.point.y.toFixed(2):null,h?.object.name])}
  return JSON.stringify(out)
}))
await browser.close()
