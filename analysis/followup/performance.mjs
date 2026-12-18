import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
const issues=[]
try{
  const p=await browser.newPage({viewport:{width:1440,height:900}})
  p.on('pageerror',err=>issues.push(err.message))
  p.on('console',m=>{if(['warning','error'].includes(m.type()))issues.push(m.text())})
  await p.goto('http://localhost:5187/?audit')
  await p.waitForFunction(()=>window.audit)
  await p.click('#enter')
  await p.keyboard.press('c')
  const result=await p.evaluate(async ids=>{
    const r=audit.engine.renderer,gl=r.getContext()
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const backend=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable'
    const scenes=[]
    for(const id of ids){
      audit.load(id)
      await new Promise(resolve=>setTimeout(resolve,950))
      const raf=()=>new Promise(requestAnimationFrame)
      const t=await raf()
      let prev=t,ms=[]
      while(prev-t<1650){
        const now=await raf()
        ms.push(now-prev)
        prev=now
      }
      ms.sort((a,b)=>a-b)
      scenes.push({id,fps:ms.length*1000/(prev-t),p95:ms[Math.floor(.95*ms.length)],width:r.domElement.width,height:r.domElement.height,
        travelled:audit.engine.distance,gl:gl.getError()})
    }
    return {backend,scenes,mean:scenes.reduce((n,x)=>n+x.fps,0)/scenes.length}
  },ids)
  console.log(result.mean,issues)
  fs.writeFileSync((process.env.QA_DIR||'analysis/followup2/')+'performance.json',JSON.stringify({...result,issues},null,2))
}finally{await browser.close()}
