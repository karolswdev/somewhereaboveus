// The Chromatic Spires' recall for somebody who walks to the foot of the steps looking up them, stops there and goes on looking up.
import {open,enter,rows,upTo} from './lib.mjs'
import {writeFileSync} from 'node:fs'
const g=await open('analysis/qa/cord/r24/playthrough/steps'),{page,wait,shot}=g,out=[]
for(const [walk,pitch] of [[4500,.25],[3800,.25],[4500,.15],[5200,.25],[4500,0]]){
  await enter(g,'temple',3);await page.evaluate(q=>{audit.story.scene.rose=true;audit.engine.pitch=q},pitch)
  await page.keyboard.down('KeyW');await wait(walk);await page.keyboard.up('KeyW');const t=Date.now()
  const had=await page.evaluate(()=>window.__w.filter(r=>r.UP).length),ok=had>0||await upTo(page,wait,1,20),s=+((Date.now()-t)/1000).toFixed(1);await wait(700);await shot('steps-'+walk+'-'+pitch)
  const r=await rows(page),up=r.find(x=>x.UP);out.push({walk,pitch,ok,onTheWay:had>0,s,...up});console.log(JSON.stringify(out.at(-1)));writeFileSync(`analysis/qa/cord/r24/playthrough/steps/${walk}-${pitch}.json`,JSON.stringify(r))
}
writeFileSync('analysis/qa/cord/r24/playthrough/steps/steps.json',JSON.stringify(out,null,1));await g.browser.close()
