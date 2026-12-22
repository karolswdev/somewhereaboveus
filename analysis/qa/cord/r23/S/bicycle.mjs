// Vesper Falls opened cold, the first pulse at once: when the bell is heard, when the tear is open, where the bicycle is.
import {open} from '../../r21/A/lib.mjs'
const dir='analysis/qa/cord/r23/S/checks/bicycle',{browser,page:P,errors,shot,wait}=await open(dir,{width:1280,height:720})
await P.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:16,stage:1,known:['pulse','rise','slow','cord'],answers:{},leaks:[],met:[],recalls:[],ending:undefined});s.save()})
await P.reload();await P.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
await P.click('#story');await P.waitForFunction(()=>audit.story.w?.id==='citadel'&&!audit.target&&audit.story.clock>+0.05,null,{polling:16})
const look=()=>P.evaluate(()=>{const s=audit.story,e=audit.engine,o=s.object?.pivot,p=e.camera.position;if(o){e.yaw=Math.atan2(p.x-o.x,p.z-o.z);e.pitch=-.1}return {clock:+s.clock.toFixed(2),leaked:+s.leaked.toFixed(2),level:+s.strip.level.toFixed(2),object:!!o,visible:s.object?.group.visible,away:o&&+Math.hypot(p.x-o.x,p.z-o.z).toFixed(1)}})
await look();await P.keyboard.press('KeyE')
for(let i=0;i<14;i++){console.log(JSON.stringify(await look()));if(i%3===1)await shot('t'+i);await wait(150)}
console.log(errors);await browser.close()
