// The way in and the way out as stills, close to, on a clock that is stepped (every run is the same run).
//   OUT=now FAR=.7 node stills.mjs masks citadel ...      T=0.1,0.25,... to choose the times; HOLD=1 only the settled still
import {open,go,face,here} from './lib.mjs'
import {execFileSync} from 'node:child_process'
import {mkdirSync} from 'node:fs'
const out=`${here}/${process.env.OUT||'now'}/stills`,far=+(process.env.FAR||.75),AT=JSON.parse(process.env.AT||'{}'),{browser,page,errors,wait}=await open()
const glb=process.env.GLB // another model in place of the car: a path
if(glb)await page.route('**/leak-gallery.glb',r=>r.fulfill({path:glb,contentType:'model/gltf-binary'}))
mkdirSync(out,{recursive:true})
for(const id of process.argv.slice(2)){
  await go(page,id);const w=await face(page,{far,...AT[id]});console.log(id,w.name,w.size.map(v=>v.toFixed(2)).join('x'),'from',w.p.map(v=>v.toFixed(1)).join(','))
  await page.evaluate(()=>{clearInterval(window.alone);window.alone=setInterval(()=>{const s=audit.story.listeners.small;if(s)s.visible=false},4);document.body.classList.add('hidden')})
  await wait(1500)
  const shot=async n=>{await page.screenshot({path:`${out}/${id}-${n}.jpg`,quality:93})}
  // The strip's own clock is stepped by hand; the room's goes on.
  await page.evaluate(()=>{const s=audit.story.strip;s.__u??=s.update.bind(s);s.update=()=>s.__u(0)})
  const step=t=>page.evaluate(t=>{const s=audit.story.strip;for(let i=0;i<Math.round(t*60);i++)s.__u(1/60)},t)
  const files=[];let at=0
  const cell=async(t,tag)=>{await step(t-at);at=t;await wait(90);await shot(tag);files.push(`${out}/${id}-${tag}.jpg`)}
  if(process.env.HOLD){await page.evaluate(()=>audit.story.strip.hold(1));await step(1.2);await wait(120);await shot('held');await page.evaluate(()=>audit.story.strip.hold(0));await step(2)}
  else{
    await cell(0,'0');await page.evaluate(()=>audit.story.strip.hold(1))
    for(const t of [.12,.24,.36,.48,.6,.84])await cell(t,'in'+t)
    await page.evaluate(()=>audit.story.strip.hold(0));at=0
    for(const t of [.2,.4,.55,.7,.85,1.02])await cell(t,'out'+t)
    await step(1)
    execFileSync('montage',['-font','/System/Library/Fonts/Supplemental/Arial.ttf','-pointsize','16','-fill','#ccc','-label','%t',...files.slice(1),'-tile','3x','-geometry','853x480+2+2','-background','#111',`${out}/${id}-sheet.jpg`])
  }
  await page.evaluate(()=>{const s=audit.story.strip;s.update=s.__u})
}
if(errors.length)console.log('ERRORS',[...new Set(errors)].join('\n'))
await browser.close()
