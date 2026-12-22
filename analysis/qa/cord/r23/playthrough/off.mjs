// The Violet Rift: asked, walked off from, and (a) answered with one or two pulses 3 m on, the reply must still come;
// (b) strolled off at 1 m/s (held there, as a stick would); (c) stopped 5 m on, the question must stay and be answerable.
import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
for(const how of (process.env.HOW||'pulse,no,stroll,stop,sprint').split(',')){
  const c=await b.newContext({viewport:{width:1280,height:720}}),page=await c.newPage(),wait=ms=>page.waitForTimeout(ms),errors=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto('http://localhost:5980/?audit');await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:21,stage:0,answers:{},known:['cord','pulse','rise','slow','turn','strip','met','notes','ride']});s.save()
    window.__s=[];for(const n of ['say','ask']){const f=s.slate[n].bind(s.slate);s.slate[n]=(t,...r)=>{if(t){const L=s.listeners,a=L.small?.position,p=s.e.camera.position;__s.push([n,t,+s.age.toFixed(1),'framed',L.framed,a&&+Math.hypot(a.x-p.x,a.z-p.z).toFixed(2),L.doing])}return f(t,...r)}}})
  await page.click('#story');await wait(1500);await page.waitForFunction(()=>window.__s.some(x=>x[0]==='ask'),null,{timeout:60000});await wait(1500)
  await page.evaluate(()=>{const p=audit.engine.camera.position;window.__q=[p.x,p.z]})
  const steer=()=>page.evaluate(()=>{const {story:s,engine:e}=audit,p=e.camera.position,L=s.ways?.line;if(!L||e.world.id!=='gorge')return -1;let n=0,b=1e9;L.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<b){b=d;n=i}});const q=L[Math.min(L.length-1,n+3)];e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.05;return Math.hypot(p.x-__q[0],p.z-__q[1])})
  if(how==='stroll')await page.evaluate(()=>{const e=audit.engine,f=()=>{const v=e.velocity,n=Math.hypot(v.x,v.z);if(n>1)v.multiplyScalar(1/n);requestAnimationFrame(f)};f()})
  if(how==='sprint')await page.keyboard.down('ShiftLeft')
  await page.keyboard.down('KeyW');let did=false;const t=Date.now()
  while(Date.now()-t<25000){const d=await steer();if(d<0||d>13)break
    if(!did&&d>3&&['pulse','no'].includes(how)){did=true;await page.keyboard.press('KeyE');if(how==='no'){await wait(300);await page.keyboard.press('KeyE')}}
    if(how==='stop'&&d>5)break
    if(await page.evaluate(()=>__s.length>1))break;await wait(50)}
  await page.keyboard.up('KeyW');await page.keyboard.up('ShiftLeft');await wait(how==='stop'?5000:300)
  if(how==='stop'){console.log('   stopped 5 m on:',await page.evaluate(()=>JSON.stringify({asking:audit.story.scene.asking,framed:audit.story.listeners.framed,doing:audit.story.listeners.doing})));await page.keyboard.press('KeyE');await wait(6000)}else for(let i=0;i<60;i++){await wait(250);if(await page.evaluate(()=>__s.length>1))break}
  console.log(how,'walked',(await steer()).toFixed(1),JSON.stringify(await page.evaluate(()=>({s:__s,a:audit.story.data.answers,lets:audit.story.listeners.lets,room:audit.engine.world.id}))),'errors',errors.length)
  await c.close()
}
await b.close()
