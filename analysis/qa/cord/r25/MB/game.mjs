// An object in the running game with its own effect held through. node game.mjs <room> <out dir> name:x,z:tx,ty,tz[:eye] ...  VIDEO=1:x,z:tx,ty,tz records a pulse.
// Places are in the thing's own frame (metres about its foot, y over it) unless WORLD=1. GLB=<file> stands in for the room's.
import {open,go,record,shot} from '../E/lib.mjs'
import {readFileSync} from 'node:fs'
const [room,out,...views]=process.argv.slice(2),{browser,page,errors,wait}=await open({width:1600,height:900})
if(process.env.GLB)await page.route('**/models/cord/'+(process.env.AS||`leak-${room}.glb`),r=>r.fulfill({body:readFileSync(process.env.GLB),contentType:'model/gltf-binary'}))
await go(page,room);await wait(1500)
console.log(await page.evaluate(()=>{const o=audit.story.object?.group;if(!o)return 'no object';let t=0,m=0;o.traverse(x=>{if(x.isMesh){m++;t+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3}});return {at:o.position.toArray(),children:o.children.map(c=>c.type),t,m}}))
if(room==='wardrobe')console.log('shoes',await page.evaluate(()=>{const o=[];audit.engine.world.scene.traverse(x=>{if(x.isMesh&&/^shoes/.test(x.name)){x.updateWorldMatrix(true,false);o.push(x.matrixWorld.elements.slice(12,15).map(v=>+v.toFixed(3)))}});return o}))
const stand=async(at,to,eye=1.67)=>{for(let i=0;i<2;i++){await page.evaluate(([at,to,eye,world])=>{const e=audit.engine,w=e.world,p=e.camera.position,g=audit.story.object?.group,V=p.constructor,a=new V(at[0],0,at[1]),b=new V(...to);if(!world){g.updateMatrixWorld(true);g.localToWorld(a);g.localToWorld(b)}
  const f=w.floor(a.x,a.z);p.set(a.x,f+eye,a.z);e.flight.seat=1.67-eye;e.yaw=Math.atan2(a.x-b.x,a.z-b.z);e.pitch=Math.atan2(b.y-f-eye,Math.hypot(b.x-a.x,b.z-a.z))},[at,to,eye,!!process.env.WORLD]);await wait(350)}}
const n=s=>s.split(',').map(Number)
await page.addStyleTag({content:'body>*:not(:has(canvas)):not(canvas){visibility:hidden!important}'})
await page.evaluate(()=>{window.alone=true;window.h=setInterval(()=>{audit.story.strip.hold(1);const s=audit.story.listeners.small;if(s&&window.alone)s.visible=false},30)})
for(const v of views){const [k,a,b,eye]=v.split(':');await stand(n(a),n(b),eye?+eye:undefined);await wait(1500);await shot(page,`${out}/${k}.jpg`)}
if(process.env.VIDEO){const [,a,b]=process.env.VIDEO.split(':');await page.evaluate(()=>{clearInterval(window.h);audit.story.strip.hold(0)});await stand(n(a),n(b));await wait(2500);await record(page,`${out}/pulse.mp4`,8000,async()=>{await wait(1000);await page.keyboard.press('KeyE')})}
if(errors.length)console.log('ERRORS',[...new Set(errors)].join('\n').slice(0,1500));await browser.close()
