import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
const p=await browser.newPage({viewport:{width:1440,height:900}})
await p.goto('http://localhost:5187/?audit')
await p.waitForFunction(()=>window.audit)
const perf=await p.evaluate(async()=>{
 const r=audit.engine.renderer, gl=r.getContext()
 const ext=gl.getExtension('WEBGL_debug_renderer_info')
 const backend=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable'
 const scenes=[]
 for(const k of ['mall','pool','valley','forest','canal']){
   audit.load(k)
   await new Promise(resolve=>setTimeout(resolve,1300))
   const t=performance.now()
   let frames=0
   while(performance.now()-t<2200){
    await new Promise(requestAnimationFrame)
    frames++
   }
   scenes.push([k,frames*1000/(performance.now()-t),r.domElement.width,r.domElement.height])
 }
 return {backend,scenes}
})
console.log(JSON.stringify(perf,null,2))
}finally{await browser.close()}
