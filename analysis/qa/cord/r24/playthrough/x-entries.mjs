// Each room entered, new to this machine or not: what stopped, what the display did, what reached the glass.
// node entries.mjs TAG room room+ ... ('+': dressed for the story). WARM=1: programs this machine has met.
import {open,cast,travel,ticket} from './x-lib.mjs'
import {writeFileSync} from 'node:fs'
const [tag,...rooms]=process.argv.slice(2),out=[]
const {browser,page,errors}=await open()
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
await page.evaluate(()=>{const el=document.getElementById('loading');window.__o=[];if(!el)return
  const a=el.animate.bind(el);el.animate=(k,o)=>{__o.push([k[1].opacity?'up':'go',performance.timeOrigin+performance.now(),o.delay||0,k[0].opacity]);return a(k,o)}
  new MutationObserver(()=>__o.push([el.hidden?'off':'on',performance.timeOrigin+performance.now()])).observe(el,{attributes:true,attributeFilter:['hidden']})})
let mode=''
for(const r of rooms){
  const id=r.replace('+',''),story=r.endsWith('+')
  if(story){await ticket(page,Math.max(7,route.indexOf(id)));if(mode!=='s'){await page.evaluate(()=>document.getElementById('story').click());mode='s';await page.waitForTimeout(5000)}}
  else if(!mode){await page.evaluate(()=>document.getElementById('enter').click());mode='f';await page.waitForTimeout(1500)}
  const c=process.env.NOCAST?{frames:[],stop(){}}:await cast(page);await page.evaluate(()=>{__o.length=0;__loads.length=0;__links.length=0;__shown=0})
  await travel(page,id,2500);await c.stop()
  const o=await page.evaluate(()=>{const t0=__loads[0][1];return {build:Math.round(__loads[0][2]),shown:Math.round(__shown-t0),
    long:__f.filter(x=>x[1]>50).map(x=>[Math.round(x[0]-t0),Math.round(x[1])]),links:Object.entries(__links.reduce((a,t)=>{const i=__f.findIndex(f=>t>=f[0]&&t<=f[0]+f[1]);const k=i<0?'?':Math.round(__f[i][0]-t0);a[k]=(a[k]||0)+1;return a},{})),display:__o.map(x=>[x[0],Math.round(x[1]-t0),...x.slice(2)]),t0,armed:__o.length>0}})
  const ts=c.frames.map(x=>x.t-o.t0).filter(t=>t>-300&&t<4000),gaps=ts.slice(1).map((t,i)=>[Math.round(ts[i]),Math.round(t-ts[i])]).filter(x=>x[1]>90)
  const row={room:r,...o,gaps};delete row.t0;out.push(row)
  console.log(r.padEnd(12),'build',o.build,'shown',o.shown,'| long',o.long.map(x=>x.join(':')).join(' '),'| links',o.links.map(x=>x.join(':')).join(' '),'| display',o.display.map(x=>x.join(':')).join(' ')||'none','| glass still',gaps.map(x=>x.join(':')).join(' '))
}
writeFileSync(new URL('entries-'+tag+'.json',import.meta.url),JSON.stringify({out,errors:[...new Set(errors)]},null,1))
console.log('errors',[...new Set(errors)].slice(0,6));await browser.close()
