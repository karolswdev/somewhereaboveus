// node _pulse.mjs room...   a real pulse (the E key) in the story, as a visitor would give it:
//   <room>-door-1-tear / -2-through   standing where the room is entered, eyes along the gold
//   <room>-way-through                some strides along the gold, eyes still along it
//   <room>-beside-through             from the print nearest the thing, turned no more than `TURN` (default 35) degrees off the way
// The ticket is jumped to the last room, so the first pulse lets the older recording through. Stills to leaks3/.
import {chromium} from 'playwright'
const rooms=process.argv.slice(2),turn=+(process.env.TURN||35),folder='analysis/qa/cord/leaks3'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const page=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage()
page.on('pageerror',e=>console.log('ERR',e.message))
page.on('console',m=>{if(m.type()==='error')console.log('console:',m.text().slice(0,200))})
await page.addInitScript(()=>{
  const Real=window.WebSocket
  window.WebSocket=function(url,protocols){
    if([protocols].flat().includes('vite-hmr'))return {addEventListener(){},removeEventListener(){},send(){},close(){},readyState:0}
    return new Real(url,protocols)
  }
})
const wait=ms=>page.waitForTimeout(ms)
await page.goto((process.env.SKY_URL||'http://localhost:5937')+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:33,stage:0,known:['cord','pulse','rise','slow','strip','turn','ride','notes']});s.save()})
await page.click('#story');await wait(1500)
const shot=name=>page.screenshot({path:`${folder}/${name}.jpg`,quality:90})
// Stand on the gold `along` metres from its start and look along it, turned toward the thing by at most `off` degrees.
const place=(along,off)=>page.evaluate(([along,off])=>{
  const {story:s,engine:e}=audit,w=e.world,line=s.ways.line,o=s.object,p=e.camera.position
  let i=0,gone=0
  if(along<0){let best=1e9;line.forEach((q,j)=>{const d=Math.hypot(q.x-o.pivot.x,q.z-o.pivot.z);if(d<best){best=d;i=j}});i=Math.max(0,i-4)}
  else while(i<line.length-1&&gone<along){gone+=Math.hypot(line[i+1].x-line[i].x,line[i+1].z-line[i].z);i++}
  const a=line[i],b=line[Math.min(line.length-1,i+6)]
  p.set(a.x,w.floor(a.x,a.z)+1.67,a.z)
  const way=Math.atan2(a.x-b.x,a.z-b.z),to=Math.atan2(a.x-o.pivot.x,a.z-o.pivot.z)
  let d=to-way;d=Math.atan2(Math.sin(d),Math.cos(d))
  const lim=off*Math.PI/180
  e.yaw=way+Math.max(-lim,Math.min(lim,d));e.pitch=-.1
  return {at:[+a.x.toFixed(1),+a.z.toFixed(1)],dist:+Math.hypot(a.x-o.pivot.x,a.z-o.pivot.z).toFixed(1),offWay:+(d*180/Math.PI).toFixed(0)}
},[along,off])
const through=async name=>{
  await wait(500)
  await page.keyboard.press('KeyE')
  await wait(260);if(name.includes('door'))await shot(name+'-1-tear')
  await wait(900);await shot(name+(name.includes('door')?'-2-through':'-through'))
  const level=await page.evaluate(()=>+audit.story.strip.level.toFixed(2))
  await wait(3200)
  return level
}
for(const id of rooms){
  await page.evaluate(id=>audit.travel(id),id);await wait(300)
  await page.waitForFunction(()=>!audit.target,null,{timeout:20000});await wait(1200)
  const info=await page.evaluate(()=>{const s=audit.story,o=s.object,one=s.listeners.one;return {object:o?.group.name,pivot:o&&[+o.pivot.x.toFixed(1),+o.pivot.z.toFixed(1)],
    one:one&&[+one.position.x.toFixed(1),+one.position.z.toFixed(1)],byOne:one&&o&&+Math.hypot(one.position.x-o.pivot.x,one.position.z-o.pivot.z).toFixed(1)}})
  if(!info.object){console.log(id,'NO OBJECT');continue}
  const a=await place(0,0),la=await through(`${id}-door`)
  const b=await place(3.5,0),lb=await through(`${id}-way`)
  const c=await place(-1,turn),lc=await through(`${id}-beside`)
  console.log(id,JSON.stringify(info),'| door',JSON.stringify(a),'level',la,'| way',JSON.stringify(b),'level',lb,'| beside',JSON.stringify(c),'level',lc)
}
await browser.close()
