// node _map.mjs room [step] [x0 x1 z0 z1]   what blocks a walker (#), the gold (o), who stands (A), the thing (X), arches (G); north (-z) at the top
import {chromium} from 'playwright'
const [id,step='0.5',...win]=process.argv.slice(2)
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
await page.goto((process.env.SKY_URL||'http://localhost:5937')+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:33,stage:0,known:['cord','pulse','rise','slow','strip','turn']});s.save()})
await page.click('#story');await page.waitForTimeout(1500)
await page.evaluate(id=>audit.travel(id),id);await page.waitForTimeout(300)
await page.waitForFunction(()=>!audit.target,null,{timeout:20000});await page.waitForTimeout(900)
console.log(await page.evaluate(([step,win])=>{
  const {story:s,engine:e}=audit,w=e.world,[l,r,b,f]=win.length===4?[win[0],win[1],win[2],win[3]]:w.bounds,rows=[]
  const key=(x,z)=>Math.round((x-l)/step)+','+Math.round((z-b)/step),mark=new Map()
  for(const p of s.ways?.line??[])mark.set(key(p.x,p.z),'o')
  for(const g of w.gates)mark.set(key(g.x,g.z),'G')
  for(const a of w.actors)if(a.visible)mark.set(key(a.position.x,a.position.z),a.scale.y<.7?'s':'A')
  const o=s.object?.group
  if(o){
    o.updateMatrixWorld(true)
    o.traverse(m=>{const p=m.geometry?.attributes.position;if(!p)return;const v=e.camera.position.clone();for(let i=0;i<p.count;i+=3){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);mark.set(key(v.x,v.z),'X')}})
  }
  let head='       ';for(let x=l;x<=r+1e-6;x+=step)head+=Math.abs(x-Math.round(x))<1e-6?String(Math.abs(Math.round(x))%10):' ';rows.push(head)
  for(let z=b;z<=f+1e-6;z+=step){
    let row=z.toFixed(1).padStart(6)+' '
    for(let x=l;x<=r+1e-6;x+=step){
      const y=w.floor(x,z),m=mark.get(key(x,z))
      row+=m??(w.blocked(x,y+1.67,z)?'#':Math.abs(y)>.05?(y>0?'+':'-'):'.')
    }
    rows.push(row)
  }
  return rows.join('\n')
},[+step,win.map(Number)]))
await browser.close()
