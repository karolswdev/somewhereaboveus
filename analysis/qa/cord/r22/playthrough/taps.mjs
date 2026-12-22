// Item 1: two pulses N ms apart while "is there a window near you." stands. Real E keys. Expect no (2) for every gap
// inside the 1.2 s window and yes (1) at 1300 ms. Run: SKY_URL=http://localhost:5950 node analysis/qa/cord/r22/S/taps.mjs
import {open,ticket} from '../../r21/A/lib.mjs'
import {writeFileSync} from 'node:fs'
const dir='analysis/qa/cord/r22/playthrough/taps'
const {browser,page,errors,shot,wait}=await open(dir,{width:1280,height:720})
const results=[]
await page.click('#story');await wait(1500)
for(const gap of [100,200,300,650,1100,1300]){
  await ticket(page,8,2)
  await page.evaluate(()=>{const s=audit.story;delete s.data.answers.window;s.save();audit.travel('curtain')})
  await wait(1500)
  // Face the small one until the question stands.
  let asked=false
  for(let i=0;i<150&&!asked;i++){
    asked=await page.evaluate(()=>{const s=audit.story,e=audit.engine,a=s.listeners.small?.position,p=e.camera.position
      if(a){e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=-.18}
      return s.scene.q?.kind==='ask'})
    await wait(200)
  }
  if(!asked){results.push({gap,asked:false});continue}
  await wait(400)
  const t0=Date.now()
  await page.keyboard.press('KeyE');await wait(gap-(Date.now()-t0)-4);await page.keyboard.press('KeyE')
  const real=Date.now()-t0
  await wait(1900)
  const r=await page.evaluate(()=>({answer:audit.story.data.answers.window,pulses:audit.story.pulses}))
  if(gap===200)await shot('reply-after-200ms-pair')
  results.push({gap,real,...r,verdict:r.answer===(gap<=1100?2:1)?'PASS':'FAIL'})
  console.log(JSON.stringify(results.at(-1)))
  await wait(2500)
}
writeFileSync(dir+'/taps.json',JSON.stringify({results,errors},null,1))
console.log('errors',errors.length)
await browser.close()
