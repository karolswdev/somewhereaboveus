// A thing in its own room, as the game shows it, held through.  node game.mjs <room> <out dir> [name:x,z:tx,ty,tz ...]
//   GLB=<path> stands in for the shipped file. VIDEO=1 records one pulse with the game's sound. EYE=<height> for a close look from a crouch.
import {open,go,face,record,shot} from './lib.mjs'
const [id,out,...views]=process.argv.slice(2),{browser,page,errors,wait}=await open({width:1600,height:900})
if(process.env.GLB)await page.route(`**/leak-${id}.glb`,r=>r.fulfill({path:process.env.GLB,contentType:'model/gltf-binary'}))
await go(page,id);await wait(1500)
console.log(id,await page.evaluate(()=>{const o=audit.story.object.group;let t=0,m=0;o.traverse(x=>{if(x.isMesh){m++;t+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3}});return {scene:o.children.some(c=>c.type==='Group'),tris:t,meshes:m,at:o.position.toArray().map(v=>+v.toFixed(2)).join()}}))
await page.addStyleTag({content:'body>*:not(:has(canvas)):not(canvas){visibility:hidden!important}'})
await page.evaluate(()=>{window.h=setInterval(()=>{audit.story.strip.hold(1);const s=audit.story.listeners.small;if(s)s.visible=false},30)})
const stand=async(at,to,up)=>{for(let i=0;i<2;i++){await page.evaluate(([[x,z],[a,b,c],up])=>{const e=audit.engine,w=e.world,p=e.camera.position;p.set(x,w.floor(x,z)+up,z);e.yaw=Math.atan2(x-a,z-c);e.pitch=Math.atan2(b-p.y,Math.hypot(a-x,c-z))},[at,to,up]);await wait(350)}}
if(!views.length){for(const [n,far] of [['play',1],['near',.6]]){console.log(n,JSON.stringify(await face(page,{far})));await wait(1500);await shot(page,`${out}/${n}.jpg`)}}
for(const v of views){const [n,a,t,h]=v.split(':');await stand(a.split(',').map(Number),t.split(',').map(Number),+(h||1.67));await wait(1500);
  if(h){await page.evaluate(([y])=>{clearInterval(window.k);const e=audit.engine;window.k=setInterval(()=>{},1e3)},[+h])}
  await shot(page,`${out}/${n}.jpg`)}
if(process.env.VIDEO){await page.evaluate(()=>{clearInterval(window.h);audit.story.strip.hold(0)});await wait(2600);const [,a,t]=(process.env.VIDEO).split(':');await stand(a.split(',').map(Number),t.split(',').map(Number),1.67);await wait(900);await record(page,`${out}/pulse.mp4`,7500,async()=>{await wait(1000);await page.keyboard.press('KeyE')})}
if(errors.length)console.log('ERRORS',[...new Set(errors)].join('\n').slice(0,2500));await browser.close()
