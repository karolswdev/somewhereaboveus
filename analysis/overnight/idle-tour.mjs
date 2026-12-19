// Leave the visitor alone and watch the idle tour: after the quiet period
// Dream Drift should start by itself, fly each realm's path and pass on to
// the next, through all 34 and back to where it began. Real time, about 25 min.
//   node analysis/overnight/idle-tour.mjs      (dev server on 5193; IDLE=ms to shorten the wait, default 4000)
import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']})
const p=await b.newPage({viewport:{width:960,height:540}})
const errors=[];p.on('pageerror',e=>errors.push('page: '+e.message.slice(0,200)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
let loads=0;p.on('load',()=>loads++)
await p.goto('http://localhost:'+(process.env.PORT||5193)+'/?audit');await p.waitForSelector('#enter:enabled');await p.waitForFunction(()=>window.audit)
await p.click('#enter');await p.waitForTimeout(2000)
await p.evaluate(ms=>{audit.idleMs=ms},+(process.env.IDLE||4000))
const t0=Date.now(),seen=[];let last='',since=t0,started=null
const limit=+(process.env.LIMIT||40)*60e3
while(Date.now()-t0<limit){
  await p.waitForTimeout(500)
  if(loads>1){console.log('PAGE RELOADED: run spoiled');break}
  const s=await p.evaluate(()=>({id:audit.engine.world.id,drift:!!audit.drift}))
  if(started===null&&s.drift){started=Date.now()-t0;console.log('drift began by itself after',(started/1000).toFixed(1),'s')}
  if(s.id!==last){
    if(last)console.log(String(seen.length).padStart(2),last.padEnd(11),((Date.now()-since)/1000).toFixed(0).padStart(4)+' s')
    if(seen.includes(s.id)){console.log('back at',s.id,'after',seen.length,'realms,',((Date.now()-t0)/60e3).toFixed(1),'min');break}
    seen.push(s.id);last=s.id;since=Date.now()
  }
  if(started!==null&&!s.drift){console.log('DRIFT STOPPED in',s.id);break}
  if(Date.now()-since>240e3){console.log('STUCK in',s.id,'for 4 min');break}
}
console.log('realms visited:',seen.length,'| errors:',errors.length?[...new Set(errors)].join(' ; '):'none')
await b.close()
