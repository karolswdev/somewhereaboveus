// Is every arch a room is come in by on the room's -z side of the arch (the room on its +z side), as the passage assumes?
import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu']})
const p=await (await b.newContext({viewport:{width:640,height:360}})).newPage()
await p.goto((process.env.SKY_URL||'http://localhost:5921')+'/?audit');await p.waitForFunction(()=>window.audit,null,{timeout:60000})
const route=await p.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
for(let i=7;i<route.length;i++){
  await p.evaluate(id=>audit.load(id),route[i]);await p.waitForTimeout(100)
  const r=await p.evaluate(prev=>{const w=audit.engine.world,[sx,,sz]=w.start
    return w.gates.map(g=>{const into=(sx-g.x)*Math.sin(g.yaw)+(sz-g.z)*Math.cos(g.yaw);return {to:g.target,into:+into.toFixed(1),d:+Math.hypot(sx-g.x,sz-g.z).toFixed(1),dy:+(g.y-w.floor(g.x,g.z)).toFixed(2),back:g.target===prev}})},route[i-1])
  console.log(route[i],JSON.stringify(r))
}
await b.close()
