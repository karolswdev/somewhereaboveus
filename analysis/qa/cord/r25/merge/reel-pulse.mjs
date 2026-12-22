// The four pulse sounds, two rooms, the same pulses, the same picture: node reel-pulse.mjs <out>
import {open,go,face,record} from './e-lib.mjs'
const out=process.argv[2]
for(const kind of ['old','backwards','printed','felt']){
  const {browser,page,errors,wait}=await open()
  await page.evaluate(k=>{const b=audit.story.below;if(k!=='old'){window.__turnKind=k;const t=b.turned;b.turned=new t.constructor(t.c,t.out,t.pitch)}else{b.through=(s,n,g,u)=>{b.leak(s,n,g,u)}}},kind)
  for(const id of ['curtain','citadel']){
    await go(page,id);await page.evaluate(()=>{const s=audit.story;s.data.stage=9;clearInterval(window.alone);window.alone=setInterval(()=>{const a=s.listeners.small;if(a)a.visible=false},4)})
    await face(page);await wait(4500)
    await record(page,`${out}/${id}-${kind}.mp4`,7400,async()=>{await wait(700);await page.keyboard.press('KeyE');await wait(2300);await page.keyboard.press('KeyE')})
    console.log(kind,id,await page.evaluate(()=>[audit.story.below.turned?.kind,[...audit.story.below.turned.got.keys()].join()]))
  }
  if(errors.length)console.log('ERRORS',errors.slice(0,4));await browser.close()
}
