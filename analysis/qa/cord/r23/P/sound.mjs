// Sources sounding and nodes still wired as rooms go by: node sound.mjs [story]
import {open,ticket} from './lib.mjs'
const story=process.argv[2]==='story'
const {browser,page,errors}=await open({init:()=>{
  const a=window.__a={live:new Set(),made:0,ended:0,wired:new Map()},S=AudioScheduledSourceNode.prototype
  for(const P of [OscillatorNode.prototype,AudioBufferSourceNode.prototype]){const o=P.start;P.start=function(...x){a.made++;a.live.add(this);this.addEventListener('ended',()=>{a.ended++;a.live.delete(this)});return o.apply(this,x)}}
  const c=AudioNode.prototype.connect,d=AudioNode.prototype.disconnect
  // (Weakly: what the page has let go of is not counted.)
  window.__n={made:0,refs:[]};for(const k of ['createGain','createBiquadFilter','createPanner','createStereoPanner','createOscillator','createBufferSource'])for(const P of [BaseAudioContext.prototype]){const o=P[k];P[k]=function(...x){const n=o.apply(this,x);__n.made++;__n.refs.push(new WeakRef(n));return n}}
}})
const cdp=await page.context().newCDPSession(page);await cdp.send('HeapProfiler.enable')
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
if(story){await ticket(page,7);await page.evaluate(()=>document.getElementById('story').click())}else await page.evaluate(()=>document.getElementById('enter').click())
await page.waitForTimeout(3000)
const look=async tag=>{await cdp.send('HeapProfiler.collectGarbage');await page.waitForTimeout(400);await cdp.send('HeapProfiler.collectGarbage');await page.waitForTimeout(200)
  console.log(tag,JSON.stringify(await page.evaluate(()=>{const loop=[...__a.live].filter(s=>s.loop||s instanceof OscillatorNode);return {sources:__a.live.size,looping:[...__a.live].filter(s=>s.loop).length,nodesAlive:__n.refs.filter(r=>r.deref()).length,made:__n.made}})))}
await look('start '+await page.evaluate(()=>audit.engine.world.id))
for(let n=0;n<2;n++)for(const id of ['procession','masks','pool','spires','mall']){
  if(story)await ticket(page,Math.max(7,route.indexOf(id)))
  await page.evaluate(id=>audit.travel(id),id);await page.waitForTimeout(6500)
  await look(id)
}
console.log(errors.slice(0,3));await browser.close()
