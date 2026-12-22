import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
export const root=process.env.SKY_URL||'http://localhost:6210',here='analysis/qa/cord/r25/E'
/** Story Mode on a ticket jumped to the maze, every room dressed. */
export async function open({width=1280,height=720,phone=false,free=false}={}){
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required',...free?['--disable-gpu-vsync','--disable-frame-rate-limit']:[]]})
  const page=await (await browser.newContext({viewport:{width,height},...phone?{hasTouch:true,isMobile:true}:{}})).newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text().slice(0,900))})
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:90000})
  await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:33,stage:0,known:['cord','pulse','rise','slow','strip','turn','ride','notes','met'],answers:{eaten:1},recalls:['procession','mall','ritual','wardrobe'],leaks:[],met:[]});s.save()})
  await page.click('#story');await page.waitForTimeout(1500)
  return {browser,page,errors,wait:ms=>page.waitForTimeout(ms)}
}
export async function go(page,id){
  // The night as far on as it is in this room, or its heart is as loud as in the last one.
  await page.evaluate(async id=>{const {route}=await import('/src/cord/script.ts');if(route.indexOf(id)>6)audit.story.data.at=route.indexOf(id)+1;audit.travel(id)},id)
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id,{timeout:60000})
  await page.waitForFunction(()=>!audit.story.object||audit.story.object.group.children.some(c=>c.type==='Group')||audit.story.age>6,null,{timeout:20000})
  await page.waitForTimeout(1200)
}
/** Stand at `far` times a good distance on the gold's side of the thing and look at it; or at [x,z] looking at it. */
export const face=(page,{at,far=1,up=0,look}={})=>page.evaluate(({at,far,up,look})=>{
  const {story:s,engine:e}=audit,w=e.world,p=e.camera.position,o=s.object,b=o.span,size=b.max.clone().sub(b.min),mid=b.min.clone().add(b.max).multiplyScalar(.5)
  let x,z
  if(at)[x,z]=at
  else{
    const line=(s.ways?.line??[]).map(q=>[q.x,q.z]),want=far*Math.max(2.4,1.25*Math.hypot(size.x,size.z)+.7*size.y+.8)
    let best=1e9
    for(const [a,c] of line){const d=Math.abs(Math.hypot(a-mid.x,c-mid.z)-want);if(d<best&&!w.blocked(a,w.floor(a,c)+1.67,c)){best=d;x=a;z=c}}
    if(x===undefined){x=mid.x;z=mid.z+want}
  }
  p.set(x,w.floor(x,z)+1.67,z)
  const t=look??[mid.x,b.min.y+Math.min(size.y*.5,1)+up,mid.z]
  e.yaw=Math.atan2(p.x-t[0],p.z-t[2]);e.pitch=Math.atan2(t[1]-p.y,Math.hypot(t[0]-p.x,t[2]-p.z))
  return {p:[x,p.y,z],size:size.toArray(),mid:mid.toArray(),name:o.group.name}
},{at,far,up,look})
export async function shot(page,file,quality=92){mkdirSync(file.replace(/\/[^/]*$/,''),{recursive:true});await page.screenshot({path:file,quality})}
/** Record the canvas with the game's own master sound, for `ms`; `during` runs once it is rolling. Saved as an mp4 (H.264, AAC). */
export async function record(page,file,ms,during){
  await page.evaluate(()=>{
    const a=audit.audio,c=a.ctx,to=c.createMediaStreamDestination();a.master.connect(to)
    const v=document.querySelector('canvas').captureStream(60),mix=new MediaStream([...v.getVideoTracks(),...to.stream.getAudioTracks()])
    const type=['video/mp4;codecs=avc1.640033,opus','video/webm;codecs=h264,opus','video/webm;codecs=vp9,opus'].find(t=>MediaRecorder.isTypeSupported(t))
    const r=new MediaRecorder(mix,{mimeType:type,videoBitsPerSecond:28e6,audioBitsPerSecond:256e3}),parts=[]
    r.ondataavailable=e=>e.data.size&&parts.push(e.data)
    window.__rec={type,stop:()=>new Promise(ok=>{r.onstop=async()=>{a.master.disconnect(to);const b=new Uint8Array(await new Blob(parts).arrayBuffer());let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));ok(btoa(s))};r.stop()})}
    r.start(500)
  })
  const t=Date.now();await during?.()
  await page.waitForTimeout(Math.max(0,ms-(Date.now()-t)))
  const raw=file.replace(/\.mp4$/,'.raw');mkdirSync(file.replace(/\/[^/]*$/,''),{recursive:true})
  writeFileSync(raw,Buffer.from(await page.evaluate(()=>window.__rec.stop()),'base64'))
  execFileSync('ffmpeg',['-y','-loglevel','error','-i',raw,'-r','60','-c:v','libx264','-crf',process.env.CRF||'16','-preset','slow','-pix_fmt','yuv420p','-c:a','aac','-b:a','224k','-movflags','+faststart',file])
  execFileSync('rm',[raw])
}
