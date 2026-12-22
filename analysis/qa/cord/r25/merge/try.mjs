// The car stood, for a test only, in another room: how it sits there. node try.mjs <out> room [dx dz turn px pz]
import {open,go} from './e-lib.mjs'
const [out,room]=process.argv.slice(2),{browser,page,errors,wait}=await open()
await page.route(`**/leak-${room}.glb`,r=>r.fulfill({path:'public/models/cord/leak-gallery.glb',contentType:'model/gltf-binary'}))
await go(page,room)
console.log(await page.evaluate(()=>{const o=audit.story.object,g=o.group,w=audit.engine.world;return {p:g.position.toArray(),r:g.rotation.y,b:w.bounds,start:w.start,span:[o.span.min.toArray(),o.span.max.toArray()],line:(audit.story.ways?.line??[]).map(q=>[+q.x.toFixed(1),+q.z.toFixed(1)]).slice(0,40)}}))
await page.evaluate(()=>{window.h=setInterval(()=>{audit.story.strip.hold(1);const s=audit.story.listeners.small;if(s)s.visible=false},30)})
const o=await page.evaluate(()=>{const g=audit.story.object.group;return g.position.toArray()})
let i=0;for(const a of [0,1.57,3.14,4.7]){await page.evaluate(([o,a])=>{const e=audit.engine,w=e.world,p=e.camera.position,x=o[0]+6*Math.sin(a),z=o[2]+6*Math.cos(a);p.set(x,w.floor(x,z)+1.67,z);e.yaw=Math.atan2(x-o[0],z-o[2]);e.pitch=-.15},[o,a]);await wait(1500);await page.screenshot({path:`${out}/${room}-${i++}.jpg`,quality:80})}
console.log(errors.slice(0,5));await browser.close()
