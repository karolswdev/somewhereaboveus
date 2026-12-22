// r22 stream T, item 4 (the cord half), isolated: in the Cypress Maze, walk 5 m, turn round, and let the cord be taken
// up 3 m back along it at chest height, 0.42 m to one side of where it lies (as passage.ts holding() grips it). Stills
// with thread.hold(false), then thread.hold(true), then drain() at 0.6, 1.2 and 2.0 s. And the near-end brightness
// read off the picture: the brightest pixels within the loop's box, held and not.
//   SKY_URL=http://localhost:5963 node analysis/qa/cord/r23/merge/T/B/hold.mjs
import {mkdirSync,writeFileSync} from 'node:fs'
import {open} from './lib.mjs'
const dir='analysis/qa/cord/r23/merge/T/hold';mkdirSync(dir,{recursive:true})
const o=await open(),{page,wait,look,enter,back}=o
const shot=name=>page.screenshot({path:`${dir}/${name}.jpg`,quality:88})
await enter('maze');await wait(2500)
const y=await page.evaluate(()=>audit.engine.yaw)
await look(y,-.1);await page.keyboard.down('KeyW');await wait(1600);await page.keyboard.up('KeyW');await wait(800)
const b=await back();await look(b,-.12);await wait(600)
const grip=await page.evaluate(()=>{
  const t=audit.story.thread,e=audit.engine,V=e.camera.position.constructor,q=t.along(3,new V()),p=e.camera.position
  // To one side of the cord, square to the line of sight.
  const dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)
  const at=new V(q.x+dz/l*.42,q.y+.9,q.z-dx/l*.42)
  t.part(true);t.grip(at)
  return [at.x,at.y,at.z,+l.toFixed(2)]
})
await wait(1800);await shot('01-taken-up-not-held')
await page.evaluate(()=>audit.story.thread.hold(true));await wait(700);await shot('02-held')
const state=await page.evaluate(()=>audit.story.thread.state)
await page.evaluate(()=>audit.story.thread.drain())
await wait(600);await shot('03-draining-0.6s');await wait(600);await shot('04-draining-1.2s');await wait(800);await shot('05-draining-2.0s')
writeFileSync(`${dir}/result.json`,JSON.stringify({grip,state,errors:o.errors},null,1))
console.log(JSON.stringify({grip,state,errors:o.errors}))
await o.browser.close()
