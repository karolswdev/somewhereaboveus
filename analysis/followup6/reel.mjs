import {inspect} from './browser.mjs'
import {execFileSync} from 'node:child_process'
import {unlinkSync} from 'node:fs'
await inspect('reel',5471,async({root,page,check,base,log})=>{
 const p=await page(1152,648)
 p.setDefaultTimeout(22000)
 await p.goto(base+'?scene=terrace&audit')
 await p.click('#enter')
 await p.keyboard.press('f')
 await p.locator('[data-movement="IV"]').click()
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
 await shot('terrace',5,0,[-1.3,7.8,36.1],[.6,6.65,29],[0,5.25,4],[0,4.7,7],47)
 await shot('terrace',4.1,1,[2.23,5.91,34.32],[3.09,5.88,33.69],[3.38,5.94,32.97],[3.38,5.82,32.97],47,410)
 await shot('terrace',5,22.9,[0,3.28,-2.36],[.12,3.18,-11],[0,3.29,-22],[0,3.08,-23],60)
 await shot('terrace',3.3,29,[-.3,3.28,-14.5],[-.35,3.48,-20.4],[0,3.27,-18.48],[.08,3.5,-23.85],48,420)
 await shot('procession',3.5,.04,[-2.63,1.66,1.74],[-1.96,1.625,2.77],[-1.95,1.55,3.17],[-1.95,1.62,3.17],57)
 await shot('pool',3.2,1.08,[0,5.23,9.52],[.45,3.6,8.96],[-1.4,-.14,3.8],[-1.4,-.14,4.63],61)
 await shot('pool',8.5,4.29,[-1.64,.81,8.76],[-1.95,.58,8.7],[-3.42,.16,7.04],[-3.65,.18,7.04],53)
 await shot('maze',4.35,0,[.1,1.67,16.3],[-.57,2.85,7],[0,6,-9],[0,8,-9],64)
 await shot('maze',4.35,25,[0,6.5,4],[0,16,.21],[0,29,-1.34],[0,30,0],83)
 await shot('disc',4.8,0,[0,14.87,45],[0,11.31,37.31],[0,0,0],[0,.3,0],45)
 await shot('disc',4.3,4,[0,2.56,13.43],[0,3,6.17],[1,1.55,-4],[2,2,-7],64)
 await shot('disc',4.55,8,[25,-8.5,19],[15,1.8,26],[0,-3.2,0],[0,-1.7,0],64)
 await shot('disc',5.1,14,[14,9,38],[10,15,47],[0,.62,0],[0,-1.38,0],54)
 const file=p.waitForEvent('download')
 log.events=await p.evaluate(()=>{rec.stop();return events})
 await (await file).saveAs(root+'raw.webm')
 check('Immersion and resonance', ['lap','resonance'].every(k=>log.events.some(x=>x[1]===k)))
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',root+'raw.webm','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','192k','-movflags','+faststart',root+'tour.mp4'])
 unlinkSync(root+'raw.webm')
})
