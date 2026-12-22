// The small one taken out of a still on a tall picture: kept by hand (Album.mark), the small one turned to, in one room.
import {open,ticket} from '../../r21/A/lib.mjs'
import {writeFileSync} from 'node:fs'
const {browser,page,wait}=await open('/tmp/r24h-tall',{width:390,height:844}),dir='analysis/qa/cord/r24/H/stills'
await ticket(page,26,2);await page.click('#story');await wait(1500)
await page.evaluate(()=>audit.travel('villa'));await wait(600);await page.waitForFunction(()=>audit.engine.world.id==='villa'&&!audit.target&&audit.story.ways,null,{timeout:60000})
for(let k=0;k<60;k++){await page.evaluate(()=>{const e=audit.engine,a=audit.story.listeners.small?.position,p=e.camera.position;if(a){e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=-.2}});await wait(100)}
const r=await page.evaluate(()=>new Promise(done=>{const s=audit.story,A=s.album,al=A.alone.bind(A),fr=s.scene.frame.bind(s.scene);let raw
  A.alone=c=>{raw=c.toDataURL('image/jpeg',.85);al(c)};let n=0
  s.scene.frame=(...a)=>{const v=fr(...a);if(!n++)A.mark('x',s.e.renderer.domElement);return v}
  setTimeout(()=>done([raw,A.moment('x').toDataURL('image/jpeg',.85)]),500)}))
r.forEach((d,i)=>writeFileSync(`${dir}/tall-${i?'after':'before'}.jpg`,Buffer.from(d.split(',')[1],'base64')));await browser.close()
