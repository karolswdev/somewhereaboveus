// Where the time goes when Story Mode dresses a room: a CPU profile of one load and the frames after it,
// summed by function. SKY_URL=http://localhost:5847 node analysis/cord-cost-profile.mjs apex [sanctum ...]
import {chromium} from 'playwright'
const root=process.env.SKY_URL||'http://localhost:5847'
const rooms=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
await page.goto(root+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:7,stage:0,known:['pulse','rise','slow','cord','turn','strip','ride','notes']});s.save()})
await page.click('#story')
await page.waitForTimeout(1500)
const cdp=await page.context().newCDPSession(page)
await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200})
for(const id of rooms){
  await page.evaluate(([id,at])=>{const s=audit.story;Object.assign(s.data,{at,stage:9});s.save();audit.load(id==='mall'?'emerge':'mall')},[id,route.indexOf(id)])
  await page.waitForTimeout(800)
  await cdp.send('Profiler.start')
  await page.evaluate(id=>{window.__only=true;const s=audit.story,l=s.loaded.bind(s);let t0;s.loaded=()=>{t0=performance.now();l();window.__storyLoaded=performance.now()-t0;s.loaded=l};audit.load(id)},id)
  await page.waitForTimeout(700)
  const {profile}=await cdp.send('Profiler.stop')
  const self=new Map(),byId=new Map(profile.nodes.map(n=>[n.id,n])),parent=new Map()
  for(const n of profile.nodes)for(const c of n.children??[])parent.set(c,n.id)
  const dt=profile.timeDeltas,total=new Map()
  profile.samples.forEach((sid,i)=>{
    const n=byId.get(sid),f=n.callFrame,key=`${f.functionName||'(anon)'} ${f.url.split('/').slice(-2).join('/').split('?')[0]}:${f.lineNumber+1}`
    self.set(key,(self.get(key)??0)+dt[i]/1000)
    // Inclusive time for anything in src/cord.
    const seen=new Set()
    for(let m=sid;m;m=parent.get(m)){
      const g=byId.get(m).callFrame
      if(!g.url.includes('/src/cord/'))continue
      const k=`${g.functionName||'(anon)'} ${g.url.split('/').slice(-2).join('/').split('?')[0]}:${g.lineNumber+1}`
      if(seen.has(k))continue
      seen.add(k);total.set(k,(total.get(k)??0)+dt[i]/1000)
    }
  })
  const top=m=>[...m].sort((a,b)=>b[1]-a[1]).slice(0,22).map(([k,v])=>v.toFixed(0).padStart(5)+' ms  '+k).join('\n')
  console.log(`\n== ${id}: Story.loaded ${(await page.evaluate(()=>window.__storyLoaded)).toFixed(0)} ms\n-- inclusive, src/cord\n${top(total)}\n-- self\n${top(self)}`)
}
await browser.close()
