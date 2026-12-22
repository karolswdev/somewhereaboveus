// Stream A verify, room by room: come in through the arch behind you (from the room before, walked through), then
// walk the gold at a walk. With C1 simulated, every line and question should find the small one come round in front.
//   ROOMS=valley,terrace,park,apex SKY_URL=http://localhost:5921 node analysis/qa/cord/r21/A/rooms.mjs
import {open,ticket,logger,save,walkGold,through,sheet} from './lib.mjs'
const rooms=(process.env.ROOMS||'valley,terrace,park,apex').split(',')
const stages={valley:2,terrace:2,park:2,masks:2,apex:0}
for(const room of rooms){
  const dir='analysis/qa/cord/r21/A/rooms/'+room
  const {browser,page,errors,route,shot,wait}=await open(dir)
  const i=route.indexOf(room),prev=route[i-1],next=route[i+1]
  await ticket(page,i,stages[room]??0)
  await page.click('#story')
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,room,{timeout:60000})
  await page.evaluate(prev=>audit.travel(prev),prev)
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.listeners.present,prev,{timeout:60000})
  await logger(page)
  // From near its far side: put a dozen metres short of the arch on, on the gold.
  await page.evaluate(room=>{const e=audit.engine,s=audit.story,line=s.ways?.line,g=e.world.gates.find(g=>g.target===room),p=e.camera.position
    if(!line||!g)return
    let best=0,far=1e9;line.forEach((q,i)=>{const d=Math.hypot(q.x-g.x,q.z-g.z);if(Math.abs(d-12)<far){far=Math.abs(d-12);best=i}})
    const q=line[best];p.set(q.x,e.world.floor(q.x,q.z)+1.67,q.z);e.yaw=Math.atan2(q.x-g.x,q.z-g.z)},room)
  await wait(3000)
  // Along the gold of the room before, at a walk, and through.
  const got=await walkGold(page,room,{seconds:90,short:0})
  if(got!=='there'&&got!=='crossing'){console.log(room,'did not get through from',prev,got);await through(page,room)}
  await page.waitForFunction(id=>audit.engine.world.id===id,room,{timeout:30000})
  const set=[]
  // The first seconds, standing as one does on coming in; then a look back at the arch.
  for(let k=0;k<6;k++){set.push(await shot(room+'-in'));await wait(120)}
  await page.evaluate(()=>{audit.engine.yaw+=Math.PI;audit.engine.pitch=-.12});await wait(250)
  set.push(await shot(room+'-lookback'));await wait(600);set.push(await shot(room+'-lookback'))
  await page.evaluate(()=>{audit.engine.yaw+=Math.PI;audit.engine.pitch=-.08})
  // And forward again, taking the room in for a couple of seconds, as anyone does.
  for(let j=0;j<5;j++){set.push(await shot(room+'-looking'));await wait(400)}
  let k=0
  await walkGold(page,next,{seconds:room==='apex'?12:70,short:5,each:async()=>{if(k++%5===0)set.push(await shot(room+'-walk'))}})
  // Stood, a few seconds: whatever is still due, it comes round for.
  for(let j=0;j<16;j++){set.push(await shot(room+"-stood"));await wait(400)}
  const {said}=await save(page,dir,errors,{set})
  await sheet(set,dir+'/sheet.jpg',room)
  console.log(room,'said',JSON.stringify(said.map(s=>[s.kind,s.text,s.framed,s.fore,s.gap])),'errors',errors.length)
  await browser.close()
}
