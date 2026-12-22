// The car in Silver Pools. node game.mjs <out> [view...]   HOLD through; VIDEO=1 also records with the game's sound.
import {open,go,record,shot} from './lib.mjs'
const views={side:[[2,-7],[4.6,.8,-9.6]],close:[[4.76,-8.2],[4.7,.9,-7.6]],outside:[[3.6,-3.4],[4.6,.9,-7.4]],front:[[4.75,-2.6],[4.62,.9,-7.4]],near:[[5.9,-4.4],[4.7,.85,-7.2]],low:[[3.9,-4.7],[4.6,.7,-7.2]],
  back:[[4.6,-9.75],[4.6,1.52,-6]],mid:[[4.6,-9.2],[4.6,1.45,-6]],left:[[3.95,-9.5],[5.0,1.35,-6.8]],dash:[[4.75,-8.9],[4.3,1.0,-7.6]]}
const [out,...names]=process.argv.slice(2),{browser,page,errors,wait}=await open({width:1600,height:900})
await go(page,'gallery');await wait(1500)
console.log(await page.evaluate(()=>{const o=audit.story.object.group;let t=0,m=0;o.traverse(x=>{if(x.isMesh){m++;t+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3}});return {children:o.children.map(c=>c.type+':'+c.name),t,m,glass:[]}}))
const stand=async([at,to])=>{for(let i=0;i<2;i++){await page.evaluate(([[x,z],[a,b,c]])=>{const e=audit.engine,w=e.world,p=e.camera.position;p.set(x,w.floor(x,z)+1.67,z);e.yaw=Math.atan2(x-a,z-c);e.pitch=Math.atan2(w.floor(x,z)*0+b-p.y,Math.hypot(a-x,c-z))},[at,to]);await wait(350)}}
await page.evaluate(()=>{clearInterval(window.h);window.h=setInterval(()=>{audit.story.strip.hold(1);if(window.alone){const s=audit.story.listeners.small;if(s)s.visible=false}},30);window.alone=true})
await page.addStyleTag({content:process.env.UI?'i{}':'body>*:not(:has(canvas)):not(canvas){visibility:hidden!important}'})
for(const n of names.length?names:Object.keys(views)){await stand(views[n]);await wait(1600);await shot(page,`${out}/${n}.jpg`)}
if(process.env.VIDEO){
  await page.evaluate(()=>{clearInterval(window.h);window.alone=false;audit.story.strip.hold(0)});await wait(2500)
  await stand(views.front);await wait(800);await record(page,`${out}/pulse.mp4`,8000,async()=>{await wait(1000);await page.keyboard.press('KeyE')})
  await stand(views.mid);await wait(500);await record(page,`${out}/back-seat.mp4`,9000,async()=>{})
}
if(errors.length)console.log('ERRORS',[...new Set(errors)].join('\n').slice(0,3000));await browser.close()
