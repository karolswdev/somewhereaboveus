// r22 stream T, item 9: the dead coil in the Luminous Grove, from the gold line, at 4 m and 2 m, looking at it.
// Also: the coil's own extent (its radius on the boards) and whether every point of it lies on the walk's boards.
//   SKY_URL=http://localhost:5943 node analysis/qa/cord/r22/T/B/coil.mjs
import {mkdirSync,writeFileSync} from 'node:fs'
import {open} from './lib.mjs'
const dir='analysis/qa/cord/r22/T/coil';mkdirSync(dir,{recursive:true})
const o=await open(),{page,wait,enter}=o
await enter('forest');await wait(3000)
const info=await page.evaluate(()=>{
  const w=audit.engine.world,m=w.scene.getObjectByName('A cord that was let go')
  if(!m)return null
  const p=m.geometry.attributes.position,xs=[],zs=[],ys=[]
  for(let i=0;i<p.count;i+=2){xs.push(p.getX(i));zs.push(p.getZ(i));ys.push(p.getY(i))}
  const coil=xs.slice(0,201)
  let off=0
  for(let i=0;i<xs.length;i++){const f=w.floor(xs[i],zs[i]);off=Math.max(off,Math.abs(ys[i]-f))}
  return {xRange:[Math.min(...coil),Math.max(...coil)].map(v=>+v.toFixed(2)),zRange:[Math.min(...zs.slice(0,201)),Math.max(...zs.slice(0,201))].map(v=>+v.toFixed(2)),maxOffFloorM:+off.toFixed(3)}
})
const at=async(d,name)=>{
  await page.evaluate(d=>{const e=audit.engine,p=e.camera.position;p.x=-.2;p.z=7+d;p.y=audit.engine.world.floor(-.2,7+d)+1.67;e.yaw=Math.atan2(p.x-1.25,p.z-7);e.pitch=-Math.atan2(1.67,Math.hypot(p.x-1.25,p.z-7))},d)
  await wait(900);await page.screenshot({path:`${dir}/${name}.jpg`,quality:85})
}
await at(4,'01-from-the-gold-4m');await at(2.2,'02-from-the-gold-2m')
writeFileSync(`${dir}/result.json`,JSON.stringify({info,errors:o.errors},null,1))
console.log(JSON.stringify({info,errors:o.errors}))
await o.browser.close()
