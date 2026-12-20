// Short real-time excerpts. Join the screen capture to the game's own
// Web Audio master. No microphone or system output is recorded.
import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const browser=await chromium.launch({channel:'chrome'})
const dir='analysis/qa/story/film'
mkdirSync(dir,{recursive:true})
const duration=path=>Number(execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',path]))
const size={width:1152,height:696}
async function capture(name,step){
  const p=await browser.newPage({viewport:size,recordVideo:{dir,size}})
  const wait=ms=>p.waitForTimeout(ms)
  await p.goto('http://localhost:5187/?audit')
  await p.waitForSelector('#story:enabled')
  await p.evaluate(n=>{audit.story.data.step=n},step)
  await wait(1150)
  await p.click('#story')
  await p.evaluate(async step=>{
    const a=audit.audio
    const dest=a.ctx.createMediaStreamDestination()
    a.master.connect(dest)
    const rec=new MediaRecorder(dest.stream,{mimeType:'audio/webm;codecs=opus'})
    const chunks=[]
    rec.ondataavailable=e=>chunks.push(e.data)
    window.done=()=>new Promise(resolve=>{
      rec.onstop=async()=>{
        const bytes=await new Blob(chunks).arrayBuffer()
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result.split(',')[1])
        reader.readAsDataURL(new Blob([bytes]))
      }
      rec.stop()
    })
    rec.start()
    const e=audit.engine
    if(step===17){
      const {station}=await import('/src/story/field.ts')
      const offer=station(e,0),offset=offer.clone().set(...e.world.start).sub(offer)
      offset.y=0
      e.camera.position.copy(offer).addScaledVector(offset.normalize(),2.49)
      e.camera.lookAt(offer);e.align()
    }
    if(step===5){
      e.camera.position.set(7.5,1.67,-12.1)
      e.camera.lookAt(12.21,.68,-13.1)
      e.align()
    }
  },step)
  if(!step){
    await p.waitForFunction(()=>audit.audio.take===0&&!!audit.audio.speech)
    await wait(8000)
  }else if(step===17){
    await wait(1700)
    await p.keyboard.press('e')
    await p.waitForSelector('.reply')
    await wait(3600)
    await p.locator('.reply').first().hover()
    await wait(1750)
    await p.locator('.reply').last().hover()
    await wait(2100)
    await p.locator('.reply').last().click()
    await p.waitForFunction(()=>audit.audio.take===17&&!!audit.audio.speech)
    await wait(4590)
  }else{
    await wait(1940)
    await p.keyboard.down('w')
    await p.waitForFunction(()=>audit.story.canRead)
    await p.keyboard.up('w')
    await wait(4160)
    await p.keyboard.press('e')
    await p.waitForFunction(()=>audit.audio.take===5&&!!audit.audio.speech)
    await wait(6450)
  }
  const audio=dir+'/'+name+'-sound.webm'
  writeFileSync(audio,Buffer.from(await p.evaluate(()=>window.done()),'base64'))
  const video=p.video()
  await p.close()
  const file=await video.path()
  const delta=duration(file)-duration(audio)
  const start=Math.max(0,delta-(step?.03:1.55))
  console.log(name,duration(file),duration(audio),start)
  execFileSync('ffmpeg',['-v','error','-y','-ss',String(start),'-i',file,'-itsoffset',String(delta-start),'-i',audio,'-map','0:v','-map','1:a','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart',dir+'/'+name+'.mp4'])
}
try{
  const clips={question:17,arrival:0,counter:5}
  for(const name of (process.argv.length>2?process.argv.slice(2):Object.keys(clips)))await capture(name,clips[name])
}finally{await browser.close()}
