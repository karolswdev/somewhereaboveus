// The four later days after staying, each with a pulse in the Processional Way: how many browser warnings?
import {open} from './lib.mjs'
const {browser,page,errors}=await open()
await page.evaluate(()=>{const s=audit.story,d=new Date(),t=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');Object.assign(s.data,{at:33,stage:9,known:['pulse','rise','slow','cord','turn','strip','met','yes','no'],ending:'stayed',endedOn:t,visits:[t],leaks:[],answers:{window:1}});s.save()})
await page.evaluate(()=>document.getElementById('story').click());await page.waitForTimeout(6000)
for(let day=0;day<=3;day++){
  if(day)await page.evaluate(day=>{const d=new Date();d.setDate(d.getDate()+day);globalThis.__cordToday=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');audit.story.open()},day)
  const was=errors.length;await page.evaluate(()=>audit.travel('procession'));await page.waitForTimeout(500);await page.waitForFunction(()=>!audit.target,null,{timeout:60000});await page.waitForTimeout(1500)
  await page.keyboard.press('KeyE');await page.waitForTimeout(3500);console.log('day',day,'room',await page.evaluate(()=>audit.engine.world.id+' fade '+audit.story.fade),'warnings',errors.length-was)
}
console.log('total',errors.length,[...new Set(errors)].slice(0,4));await browser.close()
