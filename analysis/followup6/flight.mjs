import {inspect} from './browser.mjs'
await inspect('flight',5473,async({log,check,page,base,root})=>{
 const p=await page(1440,900)
 await p.goto(base+'?scene=disc&audit')
 await p.click('#enter')
 await p.keyboard.press('h')
 await p.waitForTimeout(1400)
 await p.keyboard.press('l')
 await p.keyboard.down('d')
 await p.keyboard.down('w')
 await p.keyboard.down('q')
 log.run=await p.evaluate(async()=>{
    const e=audit.engine,p=e.camera.position
    const frames=[],route=[]
    const next=()=>new Promise(requestAnimationFrame)
    const start=await next()
    let last=start
    while(last-start<7200){
      const now=await next()
      frames.push(now-last)
      if(frames.length%60===0)route.push(p.toArray())
      last=now
    }
    frames.sort((a,b)=>a-b)
    return {fps:1000*frames.length/(last-start),p95:frames[Math.ceil(frames.length*.95)-1],frames:frames.length,route,width:e.renderer.domElement.width,gl:e.renderer.getContext().getError(),audio:audit.audio.ctx.state}
 })
 console.log(log.run)
 await p.keyboard.up('q')
 await p.keyboard.up('w')
 await p.keyboard.up('d')
 await p.screenshot({path:root+'at-rim.jpg'})
 check('Full resolution in free flight',log.run.width===1440&&log.run.p95<=17.01&&log.run.fps>58&&!log.run.gl&&log.run.audio==='running')
})
