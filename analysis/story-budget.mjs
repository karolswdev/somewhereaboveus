import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
const dir='analysis/qa/story/'+(process.argv[2]||'budget')
mkdirSync(dir,{recursive:true})
try{
  const p=await browser.newPage({viewport:{width:1440,height:900}})
  p.on('pageerror',err=>console.error(err.message))
  await p.goto((process.env.SKY_URL||'http://localhost:5187')+'/?audit')
  await p.waitForSelector('#story:enabled')
  await p.click('#story')
  const wait=ms=>p.waitForTimeout(ms)
  const shot=async n=>p.screenshot({path:dir+'/'+n+'.jpg',quality:90})
  const sample=async name=>{
    console.log(name,await p.evaluate(async()=>{
      const e=audit.engine,r=e.renderer,canvas=r.domElement
      const times=[],calls=[],tris=[]
      const auto=r.info.autoReset
      r.info.autoReset=false
      const start=performance.now()
      let prev=start
      r.info.reset()
      while(performance.now()-start<3500){
        await new Promise(requestAnimationFrame)
        const now=performance.now()
        times.push(now-prev);prev=now
        calls.push(r.info.render.calls);tris.push(r.info.render.triangles)
        r.info.reset()
      }
      r.info.autoReset=auto
      const n=times.length
      const percentile=(a,q=.5)=>a.sort((x,y)=>x-y)[Math.floor(n*q)]
      return {fps:+(n*1000/(prev-start)).toFixed(1),p95:+percentile(times,.95).toFixed(1),calls:Math.round(calls.reduce((a,b)=>a+b)/n),triangles:Math.round(tris.reduce((a,b)=>a+b)/n),width:canvas.width}
    }))
  }
  await wait(2300)
  await shot('opening')
  await sample('arrival')
  await wait(1400)
  await shot('prompt')
  await p.keyboard.press('e')
  await wait(2150)
  await shot('cross')
  for(const [id,index] of [['mall',0],['lobby',4],['pool',12],['cloud',27],['maze',33]]){
    await p.evaluate(async([id,index])=>{
      const {station}=await import('/src/story/field.ts')
      const e=audit.engine
      audit.story.data.step=5+index*3
      audit.load(id)
      const offer=station(e,0)
      const pos=offer.clone().set(...e.world.start).sub(offer).setY(0).normalize()
      e.camera.position.copy(offer).addScaledVector(pos,2.4)
      if(!index){e.camera.position.set(10.24,1.67,-12.35);offer.set(12.9,1.38,-12.75)}
      e.camera.lookAt(offer);e.align()
    },[id,index])
    await wait(1800)
    await shot(id)
    await sample(id)
  }
}finally{await browser.close()}
