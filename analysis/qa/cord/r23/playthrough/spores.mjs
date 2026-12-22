// Spores: risen 2.8 s, landed, and stood looking PITCH down: when the line comes, and why not. PITCH=-.62,-.3,-.1
import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
for(const pitch of (process.env.PITCH||'-.62,-.3,-.1').split(',').map(Number)){
  const c=await b.newContext({viewport:{width:1280,height:720}}),page=await c.newPage(),wait=ms=>page.waitForTimeout(ms)
  await page.goto('http://localhost:5980/?audit');await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:18,stage:0,answers:{},known:['cord','pulse','rise','slow','turn','strip','met','notes']});s.save()})
  await page.click('#story');await wait(1500);await page.waitForFunction(()=>!audit.target&&audit.engine.world.id==='spores',null,{timeout:30000})
  await wait(5000)
  if(process.env.YAW)await page.evaluate(y=>{audit.engine.yaw+=y},+process.env.YAW)
  await page.keyboard.press('KeyL');await page.keyboard.down('Space');await wait(2800);await page.keyboard.up('Space')
  await page.evaluate(p=>{audit.engine.pitch=p},pitch);await wait(1300);await page.keyboard.press('KeyL')
  const t0=Date.now();let last=''
  while(Date.now()-t0<24000){
    const q=await page.evaluate(()=>{const s=audit.story,L=s.listeners,a=L.small.position,p=s.e.camera.position;return {line:document.querySelector('#cord .line.on')?.textContent??'',alt:+s.e.world.altitude.toFixed(1),fly:s.e.flight.active,due:L.due,doing:L.doing,framed:L.framed,shut:L.shut,ahead:(()=>{const v=L.ahead(p,a,true);return v?[+v.x.toFixed(1),+v.y.toFixed(1)]:null})(),d:+Math.hypot(a.x-p.x,a.z-p.z).toFixed(1),dy:+(a.y-p.y+1.67).toFixed(1),p:[+p.x.toFixed(1),+p.z.toFixed(1)]}})
    const k=JSON.stringify([q.line,q.fly,q.due,q.doing,q.framed,!!q.ahead]);if(k!==last){last=k;console.log(pitch,((Date.now()-t0)/1000).toFixed(1),JSON.stringify(q))}
    if(q.line)break;await wait(200)
  }
  await page.screenshot({path:`analysis/qa/cord/r23/playthrough/spores${pitch}.jpg`,quality:80});await c.close()
}
await b.close()
