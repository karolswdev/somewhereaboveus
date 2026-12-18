import {inspect} from './browser.mjs'
import {execFileSync} from 'node:child_process'
import {unlinkSync} from 'node:fs'
await inspect('reel',5412,async({root,page,check,base,log})=>{
 const p=await page(1152,648)
 await p.goto(base+'?scene=mall&audit')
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
   window.pose=(id,position,target,fov,clock)=>{
     if(id&&e.world.id!==id)audit.load(id)
     if(position){
       e.camera.position.set(...position);e.camera.lookAt(...target)
       e.align()
     }
     if(fov){e.camera.fov=fov;e.camera.updateProjectionMatrix()}
     if(clock!==undefined){
       // Staged views of the distant coaster, orchard and night sky.
       const old=e.draw.bind(e),start=performance.now()
       e.walk=()=>0
       e.draw=(t,dt)=>old(clock+(performance.now()-start)/1000,dt)
       window.resetShot=()=>{e.draw=old;delete e.walk;window.resetShot=null}
     }
     return a.ctx.currentTime-zero
   }
   rec.start(500)
 })
 const wait=ms=>p.waitForTimeout(ms)
 const shot=async(...args)=>{
   const at=await p.evaluate(args=>{window.resetShot?.();return pose(...args)},args)
   console.log(at.toFixed(2),args[0])
   log.shots.push({at,args})
 }
 const walk=async(key,ms)=>{await p.keyboard.down(key);await wait(ms);await p.keyboard.up(key)}
 log.shots=[]
 await shot('mall',[4.41,1.67,-4.28],[7.78,1.39,-6],53)
 await wait(2350)
 await shot('mall',[6.37,2.1,-15],[6.37,4.8,-23],60)
 await wait(4200)
 await shot('wardrobe',[2.01,1.67,11.8],[3.32,1.38,8.5],64)
 await wait(380)
 await p.keyboard.down('w')
 await wait(2080)
 await p.keyboard.up('w')
 await wait(760)
 await shot('valley',[-4.82,1.39,8.38],[-6.27,1.22,7.36],44)
 await wait(2750)
 await shot('pool',[5.64,1.67,-14.72],[-2.61,6.12,-14.72],62)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>audit.engine.camera.position.x< -2.29)
 await p.evaluate(()=>{const e=audit.engine;pose('',e.camera.position.toArray(),[-2.61,6,-11.8])})
 await p.waitForFunction(()=>audit.engine.world.rides.active)
 await p.keyboard.up('w')
 await p.waitForFunction(()=>!audit.engine.world.rides.active)
 await wait(550)
 await shot('gallery',[-.88,1.14,6.88],[-.88,-1,9.24],62)
 await walk('s',1270);await wait(1050)
 await shot('gallery',[.72,1.67,-16.93],[.72,4.14,-10],59)
 await p.keyboard.down('w')
 await p.waitForFunction(()=>audit.engine.world.rides.active)
 await p.keyboard.up('w')
 await p.waitForFunction(()=>!audit.engine.world.rides.active)
 await wait(650)
 await shot('bubbles',[.12,1.67,15.3],[.08,1.57,9],54)
 await wait(1350)
 const pt=await p.evaluate(()=>{
   const e=audit.engine,o=e.world.scene.children.find(n=>n.geometry?.type==='SphereGeometry'&&n.scale.x===.37)
   const v=o.position.clone().project(e.camera)
   return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2]
 })
 await p.mouse.click(...pt)
 await wait(720)
 await walk('w',2020)
 await shot('organ',[-5.7,1.67,10.48],[-5.7,1.51,8],60)
 for(const k of ['1','3','5','8']){await wait(475);await p.keyboard.press(k)}
 await shot('organ',[0,1.67,11.7],[0,7.77,0],63)
 await wait(2260)
 await shot('park',[2.14,1.71,2.33],[-14.8,5.84,1.03],55,.35)
 await wait(3950)
 await shot('forest',[.38,3.54,16],[-6.3,6.7,4.15],58,1)
 await wait(2220)
 await shot('pyramids',[0,2.85,22],[.06,5.75,16],42,10.95)
 await wait(3010)
 const file=p.waitForEvent('download')
 log.events=await p.evaluate(()=>{rec.stop();return events})
 await (await file).saveAs(root+'raw.webm')
 check('Both rides, organ, cloth and bubble sound',log.events.filter(x=>x[1]==='splash').length===2&&['organ','wade','bubble','brush'].every(k=>log.events.some(x=>x[1]===k)))
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',root+'raw.webm','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','192k','-movflags','+faststart',root+'tour.mp4'])
 unlinkSync(root+'raw.webm')
})
