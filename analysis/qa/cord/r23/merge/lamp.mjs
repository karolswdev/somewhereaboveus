// The tall one's lamp, pulsed for and then looked away from: nothing is said once it has gone; a second pulse brings it back.
import {open,ticket} from '../../r21/A/lib.mjs'
const {browser,page,errors,shot,wait}=await open('analysis/qa/cord/r23/merge/lamp',{width:1280,height:720})
await ticket(page,29,4);await page.click('#story');await wait(3000)
await ticket(page,30,0);await page.evaluate(()=>audit.travel('apex'));await page.waitForFunction(()=>audit.engine.world.id==='apex'&&!audit.target&&audit.story.listeners.tall);await wait(3500)
await page.evaluate(()=>{const s=audit.story;window.__s=[];const o=s.slate.say.bind(s.slate);s.slate.say=(t,...r)=>{__s.push([+s.elder.t.toFixed(1),t,s.listeners.framed,+s.strip.level.toFixed(2)]);return o(t,...r)}
  const t=s.listeners.tall.position,p=audit.engine.camera.position,d=Math.hypot(p.x-t.x,p.z-t.z);p.x=t.x+(p.x-t.x)/d*3.2;p.z=t.z+(p.z-t.z)/d*3.2})
const see=()=>page.evaluate(()=>({t:audit.story.elder.t,said:__s,known:audit.story.data.known.includes('lamp')}))
const look=up=>page.evaluate(up=>{const e=audit.engine,s=audit.story,a=s.listeners.small.position,p=e.camera.position;if(up)e.pitch=1.2;else{e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=-.2}},up)
await page.keyboard.press('KeyE');for(let i=0;i<150;i++){await look(true);await wait(100)}
for(let i=0;i<15;i++){await look(false);await wait(100)}
console.log('looked up for 15 s, then at it',JSON.stringify(await see()))
await page.keyboard.press('KeyE');for(let i=0;i<110;i++){await look(false);await wait(100);if((await see()).said.length)break}
await wait(1200);await shot('said');console.log('pulsed again',JSON.stringify(await see()),'errors',errors.length,errors.slice(0,3));await browser.close()
