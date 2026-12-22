// node capture.mjs TAG OUT room...   MODE=full|noring|nostory  VIDEO=1  AT=1,6,6.4,...  END=20  KIND=n (candidate)
import {open,ticket,tap,stems,go,cast} from './lib.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const [tag,out,...rooms]=process.argv.slice(2),mode=process.env.MODE||'full',at=(process.env.AT||'1,6.5,6.9,12,13.9,15.8').split(',').map(Number),end=Number(process.env.END||21)
mkdirSync(out,{recursive:true})
const {browser,page,errors}=await open()
if(process.env.KIND)await page.evaluate(k=>{window.__turnKind=k},process.env.KIND)
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
await ticket(page,Math.max(7,route.indexOf(rooms[0])))
await page.evaluate(()=>document.getElementById('story').click());await page.waitForTimeout(6000);await tap(page)
for(const id of rooms){
  await ticket(page,Math.max(7,route.indexOf(id)),process.env.FIRST?['pulse','turn','met','yes','no']:undefined);await go(page,id);await page.waitForTimeout(6000)
  await page.evaluate(mode=>{const s=audit.story,a=audit.audio;s.data.stage=9
    if(mode==='nostory'){for(const n of ['leak','ring','quiet'])s.below[n]=()=>{}}
    if(mode==='noring'&&!a.__p){a.__p=a.play;a.play=function(k,...r){if(k!=='resonance'&&k!=='monolith')this.__p(k,...r)}}},mode)
  const c=process.env.VIDEO?await cast(page):null
  const log=await page.evaluate(async([at,end])=>{const c=audit.audio.ctx;__rec=true;const p0=performance.now();window.__c0=c.currentTime;window.__t0=performance.timeOrigin+p0;const log=[]
    await Promise.all([...at.map(t=>new Promise(r=>setTimeout(()=>{log.push([+(c.currentTime-__c0).toFixed(3)]);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}));dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE'}));r()},t*1000))),new Promise(r=>setTimeout(r,end*1000))]);return log},[at,end])
  if(c)await c.stop()
  const meta=await stems(page,out,`${tag}-${id}`);meta.presses=log.flat();meta.strip=await page.evaluate(()=>audit.story.data.leaks)
  if(c){mkdirSync(`${out}/${tag}-${id}`,{recursive:true});meta.frames=c.frames.map((f,i)=>{writeFileSync(`${out}/${tag}-${id}/${String(i).padStart(4,'0')}.jpg`,Buffer.from(f.data,'base64'));return f.t-meta.t0})}
  writeFileSync(`${out}/${tag}-${id}.json`,JSON.stringify(meta));console.log(id,mode,'presses',meta.presses.join(' '),'frames',c?.frames.length??0,meta.strip)
}
console.log('errors',[...new Set(errors)].slice(0,5));await browser.close()
