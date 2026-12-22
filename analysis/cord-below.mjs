// Round 4, the room below: the three overlooks (sanctum, valley, spires), the dead cord in the grove, the small one's stub
// and the tall one's lamp in the observatory. Posed where it has to be, then played for the seconds it takes.
// SKY_URL=http://localhost:5641 node analysis/cord-below.mjs [over|grove|lamp|disc]...
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
const root=process.env.SKY_URL||'http://localhost:5641',folder='analysis/qa/cord/r4-below'
mkdirSync(folder,{recursive:true})
const parts=process.argv.length>2?process.argv.slice(2):['over','grove','lamp','disc']
const order=['mall','emerge','sanctum','arcade','lobby','suite','wardrobe','procession','curtain','organ','cathedral','ritual','pool','gallery','valley','reservoir','citadel','bubbles','spores','desert','park','gorge','pyramids','forest','temple','canal','villa','cloud','spires','masks','apex','terrace','disc','maze']
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const errors=[]
async function open(id,answers={},hour=1.5,extra={}){
  const page=await (await browser.newContext({viewport:{width:1280,height:800}})).newPage()
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
  await page.goto(root+'/?audit');await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await page.evaluate(([at,answers,hour,extra])=>{globalThis.__cordHour=hour;const s=audit.story;Object.assign(s.data,{at,stage:5,answers,known:['cord','pulse','rise','slow','strip','turn','ride'],...extra});s.save()},[order.indexOf(id),answers,hour,extra])
  await page.click('#story');await page.waitForFunction(id=>!audit.target&&audit.engine.world.id===id,id,{timeout:30000});await page.waitForTimeout(2500)
  const wait=ms=>page.waitForTimeout(ms),shot=name=>page.screenshot({path:`${folder}/${name}.jpg`,quality:88})
  const pose=(p,yaw,pitch,fly=false)=>page.evaluate(([p,yaw,pitch,fly])=>{const e=audit.engine,w=e.world;e.camera.position.set(...p);e.yaw=yaw;e.pitch=pitch;if(fly&&!e.flight.active)e.flight.toggle(w)},[p,yaw,pitch,fly])
  return {page,wait,shot,pose}
}
try{
  if(parts.includes('over'))for(const [id,eye,from,answers,fly] of [
    ['sanctum',[-9.6,9.26,23.9],[-0.9,1.67,31],{},false],
    ['valley',[5,15.4,-1.6],[0.5,1.67,13],{window:2,cold:1},true],
    ['spires',[-5.5,42.2,10.4],[-1,41.67,19],{window:1,cold:2,next:1},true]].filter(([id])=>!process.env.ROOMS||process.env.ROOMS.split(',').includes(id))){
    const g=await open(id,answers)
    // From the gold: the stray print, and the place.
    await g.pose(from,Math.atan2(from[0]-eye[0],from[2]-eye[2]),Math.atan2(eye[1]-from[1]-1.5,Math.hypot(eye[0]-from[0],eye[2]-from[2])))
    await g.wait(1200);await g.shot(`${id}-1-from-the-gold`)
    await g.pose(from,Math.atan2(from[0]-eye[0],from[2]-eye[2]),-.55);await g.wait(700);await g.shot(`${id}-2-the-print`)
    await g.pose(eye,0,-.2,fly);await g.wait(900);await g.shot(`${id}-3-up-there`)
    await g.pose(eye,0,-1.55,fly);await g.wait(1500);await g.shot(`${id}-4-looking-down`)
    await g.wait(2600);await g.shot(`${id}-5-it-thins`)
    await g.wait(5000);await g.shot(`${id}-6-the-room-below`)
    console.log(id,JSON.stringify(await g.page.evaluate(()=>{const s=audit.story,o=s.over;return {open:o?.open,near:o?.near,words:[...document.querySelectorAll('#cord .line.on')].map(n=>n.textContent),y:audit.engine.camera.position.y,known:s.data.known}})))
    await g.pose(eye,0,-.3,fly);await g.wait(1200);await g.shot(`${id}-7-looked-away`)
    await g.page.context().close()
  }
  if(parts.includes('grove')){
    const g=await open('forest',{})
    await g.pose([3.1,1.67,12.2],Math.atan2(3.1-5.7,12.2-9.2),-.45);await g.wait(1500);await g.shot('grove-1-the-shed-cord')
    await g.pose([4.6,1.0,10.6],Math.atan2(4.6-5.7,10.6-9.2),-.75);await g.wait(900);await g.shot('grove-2-close')
    // The small one's stub, from behind it.
    const at=await g.page.evaluate(()=>{const a=audit.story.listeners.small.position,r=audit.story.listeners.small.rotation.y;return [a.x,a.y,a.z,r]})
    // From its side and a little behind, where the stub runs out from under the hem.
    const [x,y,z,r]=at,bx=x+Math.cos(r)*1.7-Math.sin(r)*.9,bz=z-Math.sin(r)*1.7-Math.cos(r)*.9
    await g.pose([x+.3,y+2.6,z+.3],Math.atan2(.3,.3),-1.35);await g.wait(800);await g.shot('grove-3-the-small-ones-stub')
    await g.page.context().close()
  }
  if(parts.includes('lamp')){
    const g=await open('apex',{})
    const tall=await g.page.evaluate(()=>{const a=audit.story.listeners.tall.position;return [a.x,a.y,a.z]})
    const [tx,,tz]=tall,px=tx+1.6,pz=tz+6.2
    await g.pose([px,1.67,pz],Math.atan2(px-tx,pz-tz),-.02);await g.wait(1500);await g.shot('apex-1-beside-it')
    await g.pose([tx+.8,1.67,tz+3.4],Math.atan2(.8,3.4),-.1);await g.wait(300);await g.page.keyboard.press('KeyE');await g.wait(300);await g.pose([px,1.67,pz],Math.atan2(px-tx,pz-tz),-.02);await g.wait(1100);await g.shot('apex-2-the-lamp')
    console.log(await g.page.evaluate(()=>({level:audit.story.strip.level,lamp:audit.engine.world.scene.getObjectByName('The lamp left on')?.position})))
    await g.wait(2000);await g.shot('apex-3-it-lifts-its-head')
    await g.wait(2400);await g.shot('apex-4-and-lowers-it')
    await g.wait(3500);await g.shot('apex-5-the-line')
    console.log('apex',JSON.stringify(await g.page.evaluate(()=>({words:[...document.querySelectorAll('#cord .line.on')].map(n=>n.textContent),known:audit.story.data.known}))))
    await g.wait(6000);await g.page.keyboard.press('KeyE');await g.wait(500);await g.shot('apex-6-only-the-tear')
    await g.page.context().close()
  }
  if(parts.includes('disc')){
    const g=await open('disc',{window:2,cold:2,next:1},22,{stage:0})
    const {vantage}=await g.page.evaluate(async()=>({vantage:(await import('/src/cord/disc.ts')).vantage}))
    await g.page.evaluate(v=>{const e=audit.engine;e.camera.position.set(v[0],e.world.floor(v[0],v[2])+1.67,v[2])},vantage)
    await g.page.evaluate(()=>{const s=audit.story,c=s.under.aim,e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-c.x,p.z-c.z);e.pitch=Math.atan2(c.y-p.y,Math.hypot(c.x-p.x,c.z-p.z))})
    await g.wait(8000)
    await g.page.keyboard.down('KeyZ');await g.wait(1500);await g.shot('disc-answers-long');await g.page.keyboard.up('KeyZ')
    await g.page.context().close()
  }
}finally{
  console.log('errors',JSON.stringify(errors.slice(0,8)))
  await browser.close()
}
