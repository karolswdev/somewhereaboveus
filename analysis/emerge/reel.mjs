import {inspect} from './browser.mjs'
import {execFileSync} from 'node:child_process'
import {unlinkSync} from 'node:fs'
await inspect('reel',5495,async({root,page,check,base,log})=>{
 const p=await page(1280,720)
 p.setDefaultTimeout(22000)
 await p.goto(base+'?scene=sanctum&audit')
 await p.click('#enter')
 await p.keyboard.press('f')
 await p.locator('[data-movement="V"]').click()
 await p.keyboard.press('Escape')
 await p.keyboard.press('h')
 await p.waitForTimeout(1000)
 await p.evaluate(()=>{
   const {audio:a,engine:e}=audit
   const dest=a.ctx.createMediaStreamDestination()
   a.master.connect(dest)
   const stream=e.renderer.domElement.captureStream(30)
   stream.addTrack(dest.stream.getAudioTracks()[0])
   window.chunks=[]
   window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:9000000,audioBitsPerSecond:192000})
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
   window.live=()=>{e.walk=walk;e.zoom=zoom;e.draw=original;audit.load('emerge')}
   e.walk=()=>0
   e.zoom=()=>{}
   let take
   e.draw=(t,dt)=>{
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
 await shot('sanctum',3.65,4.7,[6.1,1.44,38.44],[4.3,1.73,36.73],[-3.51,5.14,19],[-4.3,5,19],38)
 await shot('sanctum',3.5,.4,[1.17,2.88,32.61],[1.68,3.01,30.94],[1.27,3.17,19.46],[1.31,3.2,19.46],36)
 await shot('sanctum',3.6,.4,[-1.44,1.31,-14.52],[-1.17,1.46,-13.6],[.712,1.72,-7.41],[.7,1.72,-7.41],49)
 await shot('sanctum',3.15,3,[2.62,1.78,-11.1],[2.65,2.27,-12.1],[5.81,10.01,-25],[5.81,14.4,-25],54)
 await shot('sanctum',3.6,4,[11.77,5.77,-24.94],[9.85,4.45,-26.48],[0,1.54,-23.83],[0,1.5,-23.83],49)
 await shot('emerge',3.35,1,[.65,9.51,9.61],[.4,8.48,9.21],[0,1.61,-.18],[0,1.61,-.18],47)
 await shot('emerge',3.35,4,[.22,4.93,-4.07],[.1,5.48,-5.47],[0,7.89,-10.52],[0,7.89,-10.52],36)
 log.live=await p.evaluate(()=>{live();return audit.audio.ctx.currentTime-zero})
 await wait(920)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>audit.engine.camera.position.z<.64)
 await p.keyboard.up('w')
 await wait(450)
 await p.keyboard.press('e')
 await p.waitForFunction(()=>audit.engine.arc.active)
 await p.waitForFunction(()=>audit.engine.world.id==='disc'&&!audit.engine.arc.active)
 await wait(360)
 await p.keyboard.down('d')
 await wait(1700)
 await p.keyboard.up('d')
 await wait(990)
 check('Live landing',await p.evaluate(()=>audit.engine.flight.active&&audit.engine.camera.position.x>-4))
 const file=p.waitForEvent('download')
 log.events=await p.evaluate(()=>{rec.stop();return events})
 await (await file).saveAs(root+'raw.webm')
 check('Live resonance', ['resonance'].every(k=>log.events.some(x=>x[1]===k)))
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',root+'raw.webm','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','192k','-movflags','+faststart',root+'emerge.mp4'])
 unlinkSync(root+'raw.webm')
})
