// node _plan.mjs room x0 x1 z0 z1 [step] : floor heights (dm, relative to base) and '#' where a walker is blocked
import {chromium} from 'playwright'
const [id,x0,x1,z0,z1,step='0.5',expr]=process.argv.slice(2)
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
await page.goto((process.env.SKY_URL||'http://localhost:5946')+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:33,stage:0,known:['cord','pulse','rise','slow','strip','turn']});s.save()})
await page.click('#story');await page.waitForTimeout(1500)
await page.evaluate(id=>audit.travel(id),id);await page.waitForTimeout(300)
await page.waitForFunction(()=>!audit.target,null,{timeout:20000});await page.waitForTimeout(900)
const out=await page.evaluate(([x0,x1,z0,z1,step,expr])=>{
  const w=audit.engine.world,s=audit.story,e=audit.engine,rows=[],base=w.floor(w.start[0],w.start[2])
  if(expr)return JSON.stringify(eval(expr))
  let head='      '
  for(let x=x0;x<=x1+1e-6;x+=step)head+=(Math.abs(x%1)<1e-6?String(Math.round(x)).padStart(3):'   ')
  rows.push(head)
  for(let z=z1;z>=z0-1e-6;z-=step){
    let r=z.toFixed(1).padStart(6)
    for(let x=x0;x<=x1+1e-6;x+=step){
      const y=w.floor(x,z),b=w.blocked(x,y+1.67,z),d=Math.round((y-base)*10)
      const gold=(s.ways?.line??[]).some(p=>Math.hypot(p.x-x,p.z-z)<step*.6),who=w.actors.some(a=>a.visible&&Math.hypot(a.position.x-x,a.position.z-z)<step*.6)
      r+=b?' ##':who?' @@':gold?' **':String(d).padStart(3)
    }
    rows.push(r)
  }
  return rows.join('\n')
},[+x0,+x1,+z0,+z1,+step,expr])
console.log(out)
await browser.close()
