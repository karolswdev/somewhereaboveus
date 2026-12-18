import {inspect} from './browser.mjs'
import {execFileSync} from 'node:child_process'
import {unlinkSync} from 'node:fs'
await inspect('reel',5440,async({root,page,check,base,log})=>{
 const p=await page(1152,648)
 p.setDefaultTimeout(22000)
 await p.goto(base+'?scene=valley&audit')
 await p.click('#enter')
 await p.keyboard.press('m')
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
   window.pose=(id,position,target)=>{
     if(id&&e.world.id!==id)audit.load(id)
     if(position){
       e.camera.position.set(...position)
       e.camera.lookAt(...target)
       e.align()
     }
     return a.ctx.currentTime-zero
   }
   rec.start(500)
 })
 const wait=ms=>p.waitForTimeout(ms)
 const shot=async(...args)=>{
   const at=await p.evaluate(args=>{return pose(...args)},args)
   console.log(at.toFixed(2),args[0])
   log.shots.push({at,args})
 }
 const walk=async(key,ms)=>{await p.keyboard.down(key);await wait(ms);await p.keyboard.up(key)}
 log.shots=[]
 await shot('valley',[-4.81,1.67,8.35],[-6.27,1.46,7.36])
 await wait(600);await p.keyboard.press('e');await wait(2330)
 await shot('valley',[3.18,1.77,8.44],[5.8,1.88,3.15])
 await p.keyboard.down('w')
 await p.waitForFunction(()=>audit.engine.camera.position.z<4.64)
 await p.keyboard.up('w')
 await wait(1650)
 await p.keyboard.down('w');await p.waitForFunction(()=>!!audit.target)
 await p.keyboard.up('w');await p.waitForFunction(()=>!audit.target)
 check('Walk through the pink arch',await p.evaluate(()=>audit.engine.world.id==='mall'))
 await wait(410)
 await p.keyboard.press('l')
 await p.keyboard.down('Space')
 await p.keyboard.down('w')
 await wait(3420)
 await p.keyboard.up('w')
 await p.keyboard.up('Space')
 await wait(680)
 await shot('curtain',[.17,1.67,8],[.17,0,10.1])
 await walk('s',1410);await wait(1050)
 await shot('desert')
 await p.keyboard.down('z');await wait(1830);await p.keyboard.up('z');await wait(1030)
 await shot('citadel')
 await p.keyboard.press('t')
 await walk('w',1750);await wait(1400)
 await p.keyboard.press('t')
 await shot('gallery',[4.41,1.67,-4.24],[4.41,1.86,-9.6])
 await walk('w',1370)
 await wait(250)
 await shot('',[4.41,1.67,-9.46],[4.41,1.1,-3])
 await wait(1670)
 await shot('gallery',[.72,1.67,-16.93],[.72,4.14,-10])
 await p.keyboard.down('w')
 await p.waitForFunction(()=>audit.engine.world.rides.active)
 await p.keyboard.up('w')
 await p.waitForFunction(()=>!audit.engine.world.rides.active)
 await wait(830)
 await shot('bubbles',[.08,1.67,11],[.08,.12,14.2])
 await walk('s',1350);await wait(1650)
 await shot('park',[-9.65,3.49,3.45],[-14.8,4.28,3.45])
 await wait(590);await p.keyboard.press('e')
 await p.waitForFunction(()=>audit.engine.world.rides.progress>.31)
 await p.keyboard.press('e')
 await p.waitForFunction(()=>!audit.engine.world.rides.active)
 await wait(350)
 await shot('gorge')
 await walk('w',1640)
 await shot('cloud')
 await walk('w',2020)
 await shot('ritual',[0,1.67,10.25],[0,.8,0])
 await p.keyboard.press('e')
 await wait(935)
 await p.keyboard.press('l')
 await p.keyboard.down('Space')
 await p.keyboard.down('w')
 await p.evaluate(()=>{
   const e=audit.engine
   function tilt(){
     const p=e.camera.position
     e.pitch=-Math.atan2(p.y-.8,Math.max(.18,p.z))
     if(p.z>.22)requestAnimationFrame(tilt)
   }
   tilt()
 })
 await p.waitForFunction(()=>audit.engine.camera.position.z<.82)
 await p.keyboard.up('w')
 await p.keyboard.up('Space')
 await wait(1670)
 await shot('pyramids',[0,1.67,7],[0,-9,-20])
 await p.keyboard.press('l')
 await walk('Space',4780)
 await wait(480)
 await p.keyboard.press('e')
 await wait(2310)
 const file=p.waitForEvent('download')
 log.events=await p.evaluate(()=>{rec.stop();return events})
 await (await file).saveAs(root+'raw.webm')
 check('Ride, resonance, answer and wade sounds',['splash','wade','resonance','monolith'].every(k=>log.events.some(x=>x[1]===k)))
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',root+'raw.webm','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','192k','-movflags','+faststart',root+'tour.mp4'])
 unlinkSync(root+'raw.webm')
})
