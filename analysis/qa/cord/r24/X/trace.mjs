// Chrome's own account of a first entry: when its display compositor drew, against the page's long task. node trace.mjs room
import {open,travel} from './lib.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
const id=process.argv[2]||'masks',file=process.env.OUT||'/tmp/r24x-trace.json'
const {browser,page}=await open()
await page.evaluate(()=>document.getElementById('enter').click());await page.waitForTimeout(2500)
await browser.startTracing(page,{path:file,categories:['viz','cc','gpu','toplevel','benchmark','gpu.angle','disabled-by-default-gpu.service','disabled-by-default-toplevel.flow']})
await travel(page,id,1500);await browser.stopTracing();await browser.close()
const ev=JSON.parse(readFileSync(file)).traceEvents,names={}
for(const e of ev)if(e.name==='thread_name')names[e.pid+':'+e.tid]=e.args.name
const th=e=>names[e.pid+':'+e.tid]||'?'
const main=ev.filter(e=>e.ph==='X'&&th(e)==='CrRendererMain'&&e.dur>2e5).sort((a,b)=>b.dur-a.dur)[0],t0=main.ts,t1=main.ts+main.dur
console.log(id,'long task',Math.round(main.dur/1000),'ms')
const swaps=ev.filter(e=>/DrawAndSwap/.test(e.name)&&e.ph!=='E'&&e.ts>=t0&&e.ts<=t1).map(e=>e.ts).sort((a,b)=>a-b)
const uniq=swaps.filter((t,i)=>!i||t-swaps[i-1]>2000),gaps=uniq.map((t,i)=>Math.round((t-(i?uniq[i-1]:t0))/1000))
console.log('display draws inside it',uniq.length,'longest gaps',[...gaps].sort((a,b)=>b-a).slice(0,6).join())
const by={};for(const e of ev)if(e.ph==='X'&&e.ts+e.dur>t0&&e.ts<t1&&e.dur>8e4&&e!==main){const k=th(e)+' '+e.name;(by[k]??=[]).push(Math.round((e.ts-t0)/1000)+':'+Math.round(e.dur/1000))}
for(const [k,v] of Object.entries(by))console.log('  ',k,v.slice(0,8).join(' '))
