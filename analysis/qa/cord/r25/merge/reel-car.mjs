// The car, with sound. In Silver Pools as the game has it: from before the water, then walked through it into the back seat.
// And stood in the Skymall for this film only (it is not there in the game). node reel-car.mjs <out>
import {open,go,record} from './e-lib.mjs'
const out=process.argv[2],{browser,page,errors,wait}=await open()
const stand=([x,z],[a,b,c])=>page.evaluate(([x,z,a,b,c])=>{const e=audit.engine,w=e.world,p=e.camera.position;p.set(x,w.floor(x,z)+1.67,z);e.velocity.setScalar(0);e.yaw=Math.atan2(x-a,z-c);e.pitch=Math.atan2(b-p.y,Math.hypot(a-x,c-z))},[x,z,a,b,c])
const alone=on=>page.evaluate(on=>{clearInterval(window.alone);if(on)window.alone=setInterval(()=>{const a=audit.story.listeners.small;if(a)a.visible=false},4)},on)
await go(page,'gallery');await page.evaluate(()=>{audit.story.data.stage=9});await alone(true);await wait(1500)
await stand([5.7,-3.4],[4.6,.85,-7.3]);await wait(1500)
await record(page,`${out}/pools.mp4`,6400,async()=>{await wait(900);await page.keyboard.press('KeyE')})
await wait(1500);await stand([3.6,-9.0],[4.6,1.45,-6]);await wait(200)
await stand([4.6,-9.45],[4.6,1.45,-6]);await wait(2500)
await record(page,`${out}/inside.mp4`,7000,async()=>{})
await page.route('**/leak-mall.glb',r=>r.fulfill({path:'public/models/cord/leak-gallery.glb',contentType:'model/gltf-binary'}))
await page.evaluate(async()=>{const {beatOf}=await import('/src/cord/script.ts');beatOf.mall.leak={...beatOf.mall.leak,sound:beatOf.gallery.leak.sound}})
await go(page,'mall');await page.evaluate(()=>{audit.story.data.stage=9});await alone(true)
const o=await page.evaluate(()=>audit.story.object.group.position.toArray())
await stand([o[0]+4.6,o[2]+3.6],[o[0],.75,o[2]-.6]);await wait(3500)
await record(page,`${out}/mall.mp4`,6400,async()=>{await wait(900);await page.keyboard.press('KeyE')})
console.log('ERRORS',errors.slice(0,5));await browser.close()
