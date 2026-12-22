// Item 9: the small one knows the coil. Ticket in the Grove (route index 23); the visitor walks the gold to the boards
// beside the cord somebody let go (as cord-night does: to (0.3, 9.4), facing it) and stands for 8 s. Logged every
// ~0.1 s: what it is doing, its distance to the coil's centre, its bow, its distance to the visitor. Frames after the
// title screen only.
//   SKY_URL=http://localhost:5942 node analysis/qa/cord/r22/L/coil.mjs
import {open,ticket,save,logger} from '../../r21/A/lib.mjs'
import {writeFileSync} from 'node:fs'
const dir='analysis/qa/cord/r22/L/coil',{browser,page,errors,shot,wait}=await open(dir)
await ticket(page,23,4)
await page.click('#story')
await page.waitForFunction(()=>audit.engine.world.id==='forest'&&!audit.target&&audit.story.listeners.present,null,{timeout:60000})
await logger(page,{c1:false})
await wait(2500)
const rows=[],set=[]
const look=()=>page.evaluate(()=>{const L=audit.story.listeners,a=L.small.position,p=audit.engine.camera.position,c=L.coil
  return {t:+performance.now().toFixed(0),doing:L.doing,mourn:L.mourn,coil:c?+Math.hypot(a.x-c.x,a.z-c.z).toFixed(2):null,gap:+Math.hypot(a.x-p.x,a.z-p.z).toFixed(2),toCoil:c?+Math.hypot(p.x-c.x,p.z-c.z).toFixed(2):null,a:[a.x,a.z].map(v=>+v.toFixed(2)),p:[p.x,p.z].map(v=>+v.toFixed(2))}})
// To the boards by the coil, at a walk.
await page.keyboard.down('KeyW')
for(let k=0;k<300;k++){
  const d=await page.evaluate(()=>{const e=audit.engine,p=e.camera.position,g=audit.story.ways.ground,way=g.path(p.x,p.z,.3,9.4),q=way?.[Math.min(way.length-1,3)]??{x:.3,z:9.4}
    const far=Math.hypot(p.x-.3,p.z-9.4),t=far<1.6?{x:.3,z:9.4}:q;e.yaw=Math.atan2(p.x-t.x,p.z-t.z);e.pitch=-.1;return far})
  rows.push(await look())
  if(d<.5)break
  await wait(90)
}
await page.keyboard.up('KeyW')
await page.evaluate(()=>{const e=audit.engine,p=e.camera.position,c=audit.story.listeners.coil??{x:1.25,z:7};e.yaw=Math.atan2(p.x-c.x,p.z-c.z);e.pitch=-.5})
for(let k=0;k<90;k++){rows.push(await look());if(k%8===0)set.push(await shot('by-the-coil'));await wait(90)}
const {log}=await save(page,dir,errors,{set})
await browser.close()
const t0=rows[0].t;for(const r of rows)r.t=+((r.t-t0)/1000).toFixed(2)
const spans=[];for(const r of rows){const l=spans.at(-1);if(!l||l.mourn!==r.mourn)spans.push({mourn:r.mourn,doing:r.doing,from:r.t,to:r.t,coil:r.coil,gap:r.gap,toCoil:r.toCoil});else{l.to=r.t;l.coil=r.coil;l.gap=r.gap}}
writeFileSync(dir+'/coil.json',JSON.stringify({spans,rows},null,1))
console.log(JSON.stringify(spans))
