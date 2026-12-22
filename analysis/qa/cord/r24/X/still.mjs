// r23/P/still.mjs against this stream's servers. The wait is left out (it takes frames of the clock, and the runs would part).
// The same frames of the game, drawn on a clock of our own (every frame a sixtieth, no chance, no sound), as PNGs straight
// off the canvas: node still.mjs TAG OUTDIR case ...   A case is room or room+ (the story's). compare.mjs sets two runs side by side.
import {open,ticket} from './lib.mjs'
import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync} from 'node:fs'
const [tag,dir,...cases]=process.argv.slice(2);mkdirSync(`${dir}/${tag}`,{recursive:true})
const init=()=>{
  let now=1000,frame=0;const q=[];window.__frame=()=>frame
  performance.now=()=>now
  const D=Date,base=new D(2026,11,21,22,14,7).getTime()
  window.Date=class extends D{constructor(...a){if(a.length)super(...a);else super(base+now)}static now(){return base+now}}
  window.__cordHour=22.2
  // Chance: the same numbers in the same frame, whatever else was made in it (a material's own id is drawn from chance too).
  let s=1,ids=1;const roll=x=>{x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return ((x^x>>>14)>>>0)/4294967296}
  Math.random=()=>/generateUUID/.test(new Error().stack)?roll(ids+=0x6D2B79F5):roll(s+=0x6D2B79F5)
  window.requestAnimationFrame=f=>q.push(f)
  window.__step=n=>{for(let i=0;i<n;i++){now+=1000/60;frame++;s=frame*7919;const l=q.splice(0);for(const f of l)f(now)}}
  window.__snap=()=>{window.__step(1);return document.querySelector('canvas').toDataURL('image/png')}
}
const {browser,page,errors}=await open({init,width:+(process.env.W||1280),height:+(process.env.H||720)})
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
await page.evaluate(()=>{audit.audio.start=async()=>{};if(audit.met)audit.met.waits=()=>false})
const settle=ms=>page.waitForTimeout(ms),step=async n=>{for(let i=0;i<n;i+=6){await page.evaluate(k=>__step(k),Math.min(6,n-i));await settle(2)}}
const out={}
let mode=''
const save=async(name)=>{const b=Buffer.from((await page.evaluate(()=>__snap())).split(',')[1],'base64');out[name]=createHash('sha1').update(b).digest('hex');writeFileSync(`${dir}/${tag}/${name}.png`,b)}
for(const c of cases){
  const id=c.replace('+',''),story=c.endsWith('+'),n=c.replace('+','-story')
  await ticket(page,Math.max(7,route.indexOf(id)))
  if(!mode&&!story)await page.evaluate(()=>document.getElementById('enter').click())
  if(story&&mode!=='story')await page.evaluate(()=>document.getElementById('story').click())
  if(!mode||story&&mode!=='story'){await step(90);await settle(2500);await step(30)}
  mode=story?'story':'free'
  await page.evaluate(id=>audit.travel(id),id)
  await step(26);await settle(1800);await step(40);await settle(500)
  await save(n+'-1-in')
  const key=(t,k)=>page.evaluate(([t,k])=>window.dispatchEvent(new KeyboardEvent(t,{code:k})),[t,k])
  await key('keydown','KeyW');await step(100);await save(n+'-2-walk');await key('keyup','KeyW')
  await page.evaluate(()=>{audit.engine.yaw+=1.9;audit.engine.pitch=.25});await step(20);await save(n+'-3-turned')
  if(story){
    // Face the small one, wherever it stands by now.
    await step(200)
    const seen=await page.evaluate(()=>{const e=audit.engine,a=audit.story.listeners.small,p=e.camera.position;if(!a?.visible)return
      e.yaw=Math.atan2(p.x-a.position.x,p.z-a.position.z);e.pitch=Math.atan2(a.position.y+.75-p.y,Math.hypot(a.position.x-p.x,a.position.z-p.z));return Math.hypot(a.position.x-p.x,a.position.z-p.z)})
    await step(8);await save(n+'-4-small'+(seen?'':'-absent'))
    await page.evaluate(()=>audit.story.press());await step(45);await save(n+'-5-pulse')
  }else{await step(520);await page.evaluate(()=>audit.engine.world.resonance.send());await step(60);await save(n+'-4-note')}
}
writeFileSync(`${dir}/${tag}.json`,JSON.stringify({out,errors},null,1))
console.log(tag,Object.keys(out).length,'errors',[...new Set(errors)].slice(0,5));await browser.close()
