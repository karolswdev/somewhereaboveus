// Where the time goes as a question's still is kept: each piece of Album.pack, on a page that has just been opened.
import {open,ticket} from '../../r21/A/lib.mjs'
const room=process.env.ROOM||'valley',settle=+(process.env.SETTLE||0)
for(let k=0;k<+(process.env.N||4);k++){
  const {browser,page,wait}=await open('/tmp/r24h-hitch',{width:1280,height:720})
  await ticket(page,16,4);await page.click('#story');await wait(1500)
  await page.evaluate(()=>{const C=CanvasRenderingContext2D.prototype,B=HTMLCanvasElement.prototype,G=HTMLCanvasElement.prototype;window.__p=[]
    const w=(o,n)=>{const f=o[n];o[n]=function(...a){const t=performance.now(),r=f.apply(this,a);if(window.__in)window.__p.push([n,+(performance.now()-t).toFixed(1)]);return r}}
    w(C,'drawImage');w(C,'fill');w(B,'toBlob');w(G,'getContext')
    const A=audit.story.album,p=A.pack.bind(A);A.pack=(...a)=>{window.__in=true;const t=performance.now();window.__at=t;if(!window.__off)p(...a);window.__in=false;window.__t=+(performance.now()-t).toFixed(1)}
    window.__f=[];let l=performance.now();const f=n=>{window.__f.push([+n.toFixed(0),+(n-l).toFixed(1)]);l=n;requestAnimationFrame(f)};requestAnimationFrame(f)})
  const off=!!process.env.ALT&&k%2===1;await page.evaluate(o=>{window.__off=o},off)
  const at=await page.evaluate(async r=>(await import('/src/cord/script.ts')).route.indexOf(r),room);await ticket(page,at,2)
  await page.evaluate(id=>audit.travel(id),room);await wait(600);await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.ways,room,{timeout:60000})
  await page.evaluate(at=>{Object.assign(audit.story.data,{at,stage:2,answers:{}})},at)
  if(settle)await wait(settle)
  for(let i=0;i<300&&!await page.evaluate(()=>window.__t);i++){await page.evaluate(()=>{const e=audit.engine,a=audit.story.listeners.small?.position,p=e.camera.position;if(a){e.yaw=Math.atan2(p.x-a.x,p.z-a.z)+.12;e.pitch=-.2}});await wait(100)}
  await wait(1500)
  console.log(off?'without':'with   ',JSON.stringify(await page.evaluate(()=>({t:window.__t,slow:window.__p.filter(x=>x[1]>1),frames:window.__f.filter(x=>x[1]>40&&x[0]>window.__at-4000).map(x=>[Math.round(x[0]-window.__at),x[1]]),age:audit.story.age}))))
  await browser.close()
}
