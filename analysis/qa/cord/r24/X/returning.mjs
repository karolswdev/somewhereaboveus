// Every room three times in one browser: new to it, again in the same sitting, and after the page is loaded anew (a returning
// player). STORY=1: the night's rooms, dressed. The display must come up for the first only.
import {open,travel,ticket} from './lib.mjs'
import {writeFileSync} from 'node:fs'
const story=!!process.env.STORY,{browser,page,errors}=await open({headless:true}),out={}
const watch=()=>page.evaluate(()=>{const el=document.getElementById('loading'),a=el.animate.bind(el);window.__o=[]
  // How much of it was ever to be seen: read each frame, so a blocked one is judged by the animation's own clock.
  el.animate=(k,o)=>{const m=a(k,o);if(k[1].opacity===1)__o.push({at:performance.now(),delay:o.delay||0});else __o.push({gone:performance.now(),from:+k[0].opacity});return m}})
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
const all=await page.evaluate(()=>audit.zones.map(z=>z.id)),rooms=(process.argv[2]?.split(',')??(story?route:all)).filter(r=>r!=='mall')
const begin=async()=>{await watch();if(story)await ticket(page,1);await page.evaluate(s=>document.getElementById(s?'story':'enter').click(),story);await page.waitForTimeout(story?6000:2000)}
const round=async name=>{for(const id of rooms){
  if(story)await ticket(page,route.indexOf(id))
  await page.evaluate(()=>{__o.length=0;__loads.length=0;__shown=0});await travel(page,id,900)
  const r=await page.evaluate(()=>({shown:Math.round(__shown-__loads[0][1]),long:__f.filter(x=>x[1]>150).map(x=>[Math.round(x[0]-__loads[0][1]),Math.round(x[1])]),o:__o,unmet:audit.met.unmet}))
  const g=r.o.find(x=>x.gone);(out[id]??={})[name]={wait:r.shown,unmet:r.unmet,long:r.long,seen:g?g.from:0,up:r.o.length>0}
}}
await begin();await round('new');await round('again')
await page.reload();await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:90000})
await page.evaluate(()=>{audit.audio.setLevels({master:0});const e=audit.engine,load=e.load.bind(e);window.__loads=[]
  e.load=id=>{const t=performance.now();load(id);__loads.push([id,performance.timeOrigin+t])};const draw=e.draw.bind(e);window.__shown=0;e.draw=(...a)=>{draw(...a);if(__loads.length&&!__shown)__shown=performance.timeOrigin+performance.now()}})
await begin();await round('later')
for(const [id,r] of Object.entries(out))console.log(id.padEnd(12),Object.entries(r).map(([k,v])=>`${k} ${v.wait}ms n${v.unmet} ${v.up?'shown '+v.seen.toFixed(2):'-'} [${v.long.map(x=>x.join(':')).join(' ')}]`).join('  |  '))
const n=k=>Object.values(out).filter(r=>r[k].seen>0).length
console.log('shown: new',n('new'),'again',n('again'),'later',n('later'),'of',rooms.length,'store',await page.evaluate(()=>localStorage.getItem('skymall.met.v1').length),'bytes; errors',[...new Set(errors)].slice(0,5))
writeFileSync(new URL('returning-'+(story?'story':'free')+'.json',import.meta.url),JSON.stringify(out,null,1));await browser.close()
