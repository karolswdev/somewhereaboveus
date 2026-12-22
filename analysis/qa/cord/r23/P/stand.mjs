// Standing and walking in a room for a few seconds: where the main thread's time goes (CPU profile), what is allocated
// (sampling heap profile), garbage collections and GPU time (a short Chrome trace, timer queries).
// node stand.mjs TAG room room+ ...
import {open,ticket} from './lib.mjs'
import {writeFileSync} from 'node:fs'
const [tag,...rooms]=process.argv.slice(2),out=[],walk=!process.env.STILL
const {browser,page,errors}=await open()
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
await page.evaluate(()=>{
  const f=window.__f=[],raf=window.requestAnimationFrame.bind(window),e=audit.engine,gl=e.renderer.getContext(),x=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  window.requestAnimationFrame=cb=>raf(t=>{const a=performance.now();cb(t);f.push(performance.now()-a)})
  const q=window.__q=[],ns=window.__ns=[],d=e.draw.bind(e)
  if(x)e.draw=(...a)=>{const k=gl.createQuery();gl.beginQuery(x.TIME_ELAPSED_EXT,k);d(...a);gl.endQuery(x.TIME_ELAPSED_EXT);q.push(k)
    while(q.length&&gl.getQueryParameter(q[0],gl.QUERY_RESULT_AVAILABLE)){const k=q.shift();ns.push(gl.getQueryParameter(k,gl.QUERY_RESULT)/1e6);gl.deleteQuery(k)}}
  window.__timer=!!x
})
const cdp=await page.context().newCDPSession(page)
await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('HeapProfiler.enable')
let mode=''
const name=f=>`${f.functionName||'(anon)'} ${f.url.split('?')[0].split('/').slice(-2).join('/')}:${f.lineNumber+1}`
for(const r of rooms){
  const id=r.replace('+',''),story=r.endsWith('+')
  await ticket(page,Math.max(7,route.indexOf(id)))
  if(!mode&&!story)await page.evaluate(()=>document.getElementById('enter').click())
  if(story&&mode!=='story'){await page.evaluate(()=>document.getElementById('story').click());mode='story'}
  mode||='free'
  await page.waitForTimeout(1500);await page.waitForFunction(()=>!audit.target)
  if(await page.evaluate(()=>audit.engine.world.id)!==id){await page.evaluate(id=>audit.travel(id),id);await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id,{timeout:60000})}
  await page.waitForTimeout(3500)
  if(walk)await page.keyboard.down('KeyW')
  await page.evaluate(()=>{__f.length=__ns.length=0;__gl.reset()})
  await cdp.send('HeapProfiler.startSampling',{samplingInterval:4096,includeObjectsCollectedByMajorGC:true,includeObjectsCollectedByMinorGC:true})
  await page.waitForTimeout(3000)
  const {profile:heap}=await cdp.send('HeapProfiler.stopSampling')
  const n1=await page.evaluate(()=>{const n=__f.length;__f.length=0;return n})
  await cdp.send('Profiler.start');await page.waitForTimeout(3000)
  const {profile}=await cdp.send('Profiler.stop')
  if(walk)await page.keyboard.up('KeyW')
  const s=await page.evaluate(()=>{const g=a=>{a=[...a].sort((x,y)=>x-y);return {med:+(a[a.length>>1]||0).toFixed(2),p95:+(a[Math.floor(a.length*.95)]||0).toFixed(2)}};return {frames:__f.length,main:g(__f),gpu:g(__ns),timer:__timer,small:!!audit.story.listeners.small?.visible,res:audit.engine.renderer.domElement.width}})
  const self=new Map(),by=new Map(profile.nodes.map(n=>[n.id,n]))
  profile.samples.forEach((k,i)=>{const n=name(by.get(k).callFrame);self.set(n,(self.get(n)||0)+profile.timeDeltas[i]/1000/s.frames)})
  const al=new Map();let total=0
  ;(function go(n){const b=n.selfSize/n1;total+=b;const k=name(n.callFrame);al.set(k,(al.get(k)||0)+b);n.children.forEach(go)})(heap.head)
  const top=(m,k,d)=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,k).map(([k,v])=>v.toFixed(d).padStart(7)+' '+k)
  const row={room:r,...s,allocKBperFrame:+(total/1024).toFixed(1),cpu:top(self,26,3),alloc:top(al,26,0)};out.push(row)
  console.log(`\n== ${r} frames ${s.frames} main ${JSON.stringify(s.main)} gpu ${JSON.stringify(s.gpu)} w ${s.res} small ${s.small} alloc ${row.allocKBperFrame} KB/frame\n-- ms/frame, self\n${row.cpu.join('\n')}\n-- bytes/frame\n${row.alloc.join('\n')}`)
}
writeFileSync(`analysis/qa/cord/r23/P/stand-${tag}.json`,JSON.stringify({out,errors},null,1))
console.log('errors',[...new Set(errors)].slice(0,8));await browser.close()
