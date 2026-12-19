// How long the title card waits: time from navigation until Enter is
// enabled, on the production build over a throttled link, with the
// moment each model starts and ends downloading.
//   npm run build && npx vite preview --port 5194 &
//   [MBIT=20] [LATENCY=60] [PORT=5194] node analysis/overnight/first-load.mjs
import {chromium} from 'playwright'
const mbit=+(process.env.MBIT||20),latency=+(process.env.LATENCY||60)
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency,downloadThroughput:mbit*125000,uploadThroughput:mbit*125000})
  const errors=[];page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text())})
  const t0=Date.now(),req=new Map()
  page.on('request',r=>req.set(r.url(),{start:Date.now()-t0}))
  page.on('requestfinished',r=>{const q=req.get(r.url());if(q)q.end=Date.now()-t0})
  await page.goto('http://localhost:'+(process.env.PORT||5194)+'/',{waitUntil:'commit'})
  await page.waitForFunction(()=>{const b=document.querySelector('#enter');return b&&!b.disabled},null,{timeout:180000})
  const ready=Date.now()-t0
  const rows=[...req].filter(([u])=>/\.glb|\.js$/.test(u)).map(([u,q])=>[u.split('/').pop().replace(/-[\w-]{8}\.js$/,'.js'),q.start,q.end])
  for(const [n,s,e] of rows.sort((a,b)=>a[1]-b[1]))console.log(n.padEnd(24),String(s).padStart(6),'→',String(e??'?').padStart(6),'ms')
  console.log(`Enter ready after ${(ready/1000).toFixed(2)} s at ${mbit} Mbit/s, ${latency} ms latency; ${req.size} requests`)
  if(errors.length)console.log('console:',errors.join(' | '))
}finally{await browser.close()}
