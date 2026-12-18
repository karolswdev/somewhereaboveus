import {inspect} from '../followup6/browser.mjs'
await inspect('sage-live',5484,async({log,check,page,base})=>{
 const p=await page(1440,900)
 await p.goto(base+'?scene=terrace&audit')
 await p.click('#enter')
 await p.keyboard.press('h')
 for(const id of ['terrace','maze']){
   await p.evaluate(id=>{
     audit.load(id)
     const e=audit.engine,a=e.world.scene.getObjectByName('Star-Halo Sage')
     const k=a.rotation.y+.37
     e.camera.position.copy(a.position)
     e.camera.position.y+=1.67
     e.camera.position.x+=1.17*Math.sin(k)
     e.camera.position.z+=1.17*Math.cos(k)
     const target=a.position.clone()
     target.y+=1.7
     if(e.world.blocked(...e.camera.position.toArray()))throw Error('Approach obstructed')
     e.camera.lookAt(target)
     e.align()
   },id)
   await p.waitForTimeout(1300)
   await p.screenshot({path:'analysis/sage/'+id+'.jpg',quality:97})
   await p.keyboard.press('e')
   const result=log[id]=await p.evaluate(async()=>{
      const e=audit.engine,head=e.world.scene.getObjectByName('Crown')
      const next=()=>new Promise(requestAnimationFrame)
      const t=await next(),frames=[]
      let last=t,peakBow=0,peakBlink=0,gaze=0,offset=0
      while(last-t<4300){
        const now=await next()
        const aim=head.parent.position.clone();aim.y+=1.67
        const point=aim.project(e.camera)
        offset=Math.max(offset,Math.abs(point.x),Math.abs(point.y))
        peakBow=Math.max(peakBow,head.rotation.x)
        peakBlink=Math.max(peakBlink,head.userData.expression.eyes.z)
        gaze=Math.max(gaze,Math.abs(head.userData.expression.eyes.x))
        frames.push(now-last);last=now
      }
      frames.sort((a,b)=>a-b)
      return {id:e.world.id,offset,peakBow,peakBlink,end:head.rotation.x,gaze,gl:e.renderer.getContext().getError(),audio:audit.audio.ctx.state,width:e.renderer.domElement.width,frames:frames.length,fps:frames.length*1000/(last-t),p95:frames[Math.floor(.95*frames.length)]}
   })
   console.log(result)
   check(id+' gaze, bow, closed lids and release',result.id===id&&result.offset<.15&&result.gaze>.0003&&result.peakBow>.3&&result.peakBlink>.999&&result.end<.03)
   check(id+' full resolution, 60Hz, GL, audio',result.width===1440&&result.fps>58&&result.p95<17.01&&!result.gl&&result.audio==='running')
 }
})
