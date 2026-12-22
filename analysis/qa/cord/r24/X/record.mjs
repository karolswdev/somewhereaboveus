// A recording of first entries exactly as Chrome composited them (their own times kept). node record.mjs NAME room ... ; stills beside it.
import {open,cast,ticket} from './lib.mjs'
import {writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const [name,...rooms]=process.argv.slice(2),dir=new URL('.',import.meta.url).pathname,tmp='/tmp/r24x-'+name
const [width,height]=(process.env.SIZE||'1280x720').split('x').map(Number),context=process.env.TOUCH?{hasTouch:true,isMobile:true}:{}
if(process.env.CALM)context.reducedMotion='reduce'
rmSync(tmp,{recursive:true,force:true});mkdirSync(tmp,{recursive:true})
const {browser,page,errors}=await open({width,height,context})
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
const story=rooms[0].endsWith('+')
if(story)await ticket(page,Math.max(7,route.indexOf(rooms[0].slice(0,-1))-1))
await page.evaluate(s=>document.getElementById(s?'story':'enter').click(),story);await page.waitForTimeout(story?7000:2500)
let n=0;const all=[]
for(const r of rooms){
  const id=r.replace('+','')
  if(story)await ticket(page,Math.max(7,route.indexOf(id)))
  const c=await cast(page,{quality:88,width,height})
  // The story's crossing carries the small one and the cord through; a free one is only sent.
  await page.evaluate(id=>audit.travel(id),id)
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id,{timeout:60000});await page.waitForTimeout(1600);await c.stop()
  const t0=c.frames[0].t
  c.frames.forEach((f,i)=>{const file=`${tmp}/${String(n++).padStart(5,'0')}.jpg`;writeFileSync(file,Buffer.from(f.data,'base64'));all.push([file,((c.frames[i+1]?.t??f.t+33)-f.t)/1000,r,f.t-t0])})
}
writeFileSync(tmp+'/list.txt',all.map(([f,d])=>`file '${f}'\nduration ${Math.max(.001,d).toFixed(4)}`).join('\n')+`\nfile '${all.at(-1)[0]}'\n`)
execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',tmp+'/list.txt','-vf','fps=60,format=yuv420p','-c:v','libx264','-crf','26',dir+name+'.mp4'])
writeFileSync(tmp+'/frames.json',JSON.stringify(all.map(([f,d,r,t])=>[f,Math.round(d*1000),r,Math.round(t)])))
console.log(name,n,'frames',[...new Set(errors)].slice(0,4));await browser.close()
