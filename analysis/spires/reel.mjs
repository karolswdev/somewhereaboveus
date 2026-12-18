import {inspect} from './browser.mjs'
import {execFileSync} from 'node:child_process'
import {unlinkSync} from 'node:fs'
await inspect('reel',5593,async({root,page,check,base,log})=>{
 const p=await page(1280,720)
 p.setDefaultTimeout(22000)
 await p.goto(base+'?scene=spires&audit')
 await p.click('#enter')
 await p.keyboard.press('f')
 await p.locator('[data-movement="VI"]').click()
 await p.keyboard.press('Escape')
 await p.keyboard.press('h')
 await p.waitForTimeout(1000)
 await p.evaluate(()=>{
   const {audio:a,engine:e}=audit
   const dest=a.ctx.createMediaStreamDestination()
   a.master.connect(dest)
   const stream=e.renderer.domElement.captureStream(60)
   stream.addTrack(dest.stream.getAudioTracks()[0])
   window.chunks=[]
   window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:16000000,audioBitsPerSecond:192000})
   rec.ondataavailable=event=>chunks.push(event.data)
   rec.onstop=()=>{
     const link=document.createElement('a')
     link.href=URL.createObjectURL(new Blob(chunks,{type:'video/webm'}));link.download='reel.webm';link.click()
   }
   window.zero=a.ctx.currentTime
   window.events=[]
   const play=a.play.bind(a)
   a.play=(kind,pos,v)=>{events.push([a.ctx.currentTime-zero,kind]);play(kind,pos,v)}
   const draw=e.draw.bind(e)
   const walk=e.walk,zoom=e.zoom,original=e.draw
   window.live=()=>{
      e.walk=walk;e.zoom=zoom;e.draw=original;take=null
      e.align()
    }
   const hold=()=>{e.walk=()=>0;e.zoom=()=>{}}
   let take
   const stage=(t,dt)=>{
     if(!take)return draw(t,dt)
     const {start,seconds,time,pos,end,aim,to,wide}=take
     const elapsed=a.ctx.currentTime-start
     const f=.5-.5*Math.cos(Math.PI*Math.min(1,elapsed/seconds))
     const blend=(v,q)=>v.map((x,i)=>x+(q[i]-x)*f)
     const c=e.camera
     c.position.set(...blend(pos,end))
     c.lookAt(...blend(aim,to))
     c.fov=wide;c.updateProjectionMatrix()
     draw(time+elapsed,dt)
   }
   window.pose=(id,seconds,time,pos,end,aim,to,wide=53)=>{
     hold();e.draw=stage
     if(e.world.id!==id)audit.load(id)
     take={start:a.ctx.currentTime,seconds,time,pos,end,aim,to,wide}
     e.draw(0,0)
     return a.ctx.currentTime-zero
   }
 })
 const wait=ms=>p.waitForTimeout(ms)
 log.shots=[]
 const shot=async(...args)=>{
   const at=await p.evaluate(args=>{
     const at=pose(...args)
     if(rec.state==='inactive')rec.start(500)
     return at
   },args)
   console.log(at.toFixed(2),args[0])
   log.shots.push({at,args})
   if(args[8]){
     await wait(args[8]);await p.keyboard.press('e')
   }
   await wait(args[1]*1000-(args[8]||0))
 }
 await p.evaluate(()=>{
   rec.start(500)
   window.dropFrames=[]
   const {world,camera}=audit.engine
   function measure(t){
     if(world.rides.active)dropFrames.push({t,z:camera.position.z})
     else if(dropFrames.length)return
     requestAnimationFrame(measure)
   }
   requestAnimationFrame(measure)
 })
 await wait(850)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>audit.engine.world.rides.active)
 await p.keyboard.up('w')
 await p.waitForFunction(()=>!audit.engine.world.rides.active)
 log.ride=await p.evaluate(()=>{
   const frames=dropFrames
   return {frames:frames.length,wallSeconds:(frames.at(-1).t-frames[0].t)/1000,
     entry:frames.slice(0,100),maxInterval:Math.max(...frames.slice(1).map((f,i)=>f.t-frames[i].t))}
 })
 check('Forward motion through the crest',log.ride.entry.slice(1).every((f,i)=>f.z<log.ride.entry[i].z))
 check('Live chute landing',await p.evaluate(()=>audit.engine.camera.position.y<1.78))
 await wait(575)
 await shot('spires',3.65,20,[-1.42,14.4,-9.6],[-.5,17,-8.1],[0,30,-25],[0,42,-25],78)
 await shot('spires',3.32,3.54,[-4,39.13,-1.7],[-2,39.52,-2],[0,39.4,-14],[.5,39.55,-14],40)
 await shot('spires',3.23,7,[-12.48,2.41,11.02],[-12.27,2.47,8.2],[-12.25,4.52,0],[-12.75,4.14,0],56)
 await shot('masks',3.62,5,[0,1.67,62],[0,1.67,49],[0,2.45,22],[0,3.3,17],64)
 await shot('masks',4.53,7,[-1.63,1.64,8.3],[-.45,1.72,7.56],[.39,3.24,-.65],[0,3.46,-.65],60,870)
 await shot('masks',2.92,12,[3.11,2.12,-17.01],[3.29,2.17,-17.36],[3.71,2.65,-20.74],[3.71,2.55,-20.74],52,650)
 await shot('masks',3.12,.61,[-5.37,.731,-9.41],[-4.7,1.15,-9.82],[2.28,3.37,-11.06],[2.58,2.96,-11.06],61)
 await shot('apex',3.64,1,[13.14,9.37,4.27],[11.74,8.56,6.31],[0,4.39,3],[0,4.58,3],53)
 await shot('apex',3.76,6,[6.47,1.42,3.56],[7.06,1.25,3.96],[10.5,1.86,4],[10.5,2.03,4],55,540)
 await shot('apex',3.8,10,[0,1.67,-9.72],[0,1.67,-17.8],[0,5.75,-29.5],[0,4.07,-29.5],56)
 await p.evaluate(()=>live())
 await p.keyboard.down('w')
 await p.waitForFunction(()=>audit.engine.camera.position.z< -28.49)
 await p.keyboard.up('w')
 await wait(410)
 await p.keyboard.press('e')
 await p.waitForFunction(()=>audit.engine.arc.active)
 await p.waitForFunction(()=>audit.engine.world.id==='disc'&&!audit.engine.arc.active)
 await wait(1960)
 check('Live landing',await p.evaluate(()=>audit.engine.flight.active))
 const file=p.waitForEvent('download')
 log.events=await p.evaluate(()=>{rec.stop();return events})
 await (await file).saveAs(root+'raw.webm')
 check('Live resonance', ['resonance'].every(k=>log.events.some(x=>x[1]===k)))
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',root+'raw.webm','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r','60','-c:a','aac','-b:a','192k','-movflags','+faststart',root+'spires.mp4'])
 unlinkSync(root+'raw.webm')
})
