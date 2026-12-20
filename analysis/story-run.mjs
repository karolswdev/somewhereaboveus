// One ticket from take 1 to take 60, both endings, on the dev server.
// Walking between rooms is not simulated here (analysis/story-routes.mjs
// proves each drawn route). Stillness, knocks, levitation, Dream Time, the
// organ, wading and the waterfall use the real controls or real positions.
// The two rides and the bubble are completed through the story's own hook.
// analysis/story-rides.mjs checks those actions in real time.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('analysis/qa/story',{recursive:true})
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:1152,height:720}})
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
await p.goto('http://localhost:5187/?audit')
await p.waitForFunction(()=>!document.querySelector('#story').disabled)
await p.click('#story');await p.waitForTimeout(1200)
await p.evaluate(()=>{audit.story.haste=14})
const st=()=>p.evaluate(()=>({room:audit.engine.world.id,phase:audit.story.phase,at:audit.story.data.at,stage:audit.story.data.stage}))
const until=(fn,arg,ms=30000)=>p.waitForFunction(fn,arg,{timeout:ms})
const stand=()=>p.evaluate(()=>{const s=audit.story,c=audit.engine.camera;c.position.set(s.spot.x,audit.engine.world.floor(s.spot.x,s.spot.z)+1.67,s.spot.z);audit.engine.velocity.set(0,0,0)})
const rooms=await p.evaluate(()=>audit.zones.map(z=>z.id))
const answers=[1,2,0,1,2,1];let q=0
for(const [i,id] of rooms.entries()){
  if((await st()).room!==id){await p.evaluate(id=>audit.load(id),id);await p.evaluate(()=>{audit.story.haste=14})}
  let s=await st();assert.equal(s.at,i,id+' begins');assert.equal(s.phase,'approach')
  await stand()
  await until(()=>['act','ask','lead'].includes(audit.story.phase))
  s=await st()
  const act=await p.evaluate(()=>audit.story.take.act)
  if(s.phase==='ask'){
    const n=answers[q++]
    for(let k=0;k<n;k++){await p.keyboard.press('e');await p.waitForTimeout(350)}
    if(!n)await p.evaluate(()=>{audit.engine.camera.position.x+=13})
  }else if(s.phase==='act'){
    if(act==='rise'){await p.keyboard.press('l');await p.keyboard.down('Space');await p.waitForTimeout(1800);await p.keyboard.up('Space')}
    else if(act==='slow'){await p.keyboard.press('t');await p.waitForTimeout(900);await p.keyboard.press('t')}
    else if(act==='notes'){
      await p.evaluate(()=>{const o=audit.engine.world.organ;for(const n of [2,4,7])o.note(n)})
    }else if(act==='hold')await p.waitForTimeout(8600)
    else if(act==='veil')await p.evaluate(()=>audit.engine.camera.position.set(4.5,1.67,-9))
    else if(act==='wade'){
      const found=await p.evaluate(()=>{const w=audit.engine.world,g=audit.story.ground,[l,r,bk,f]=w.bounds
        for(let x=l;x<=r;x+=.5)for(let z=bk;z<=f;z+=.5)if(w.presence.submerged(x,z)&&g.reachable(x,z)&&g.reachable(x,z-.6)){audit.engine.camera.position.set(x,w.floor(x,z)+1.67,z);audit.engine.yaw=0;return true}
        return false})
      assert(found,id+' has water that can be reached')
      await p.keyboard.down('w');await p.waitForTimeout(700);await p.keyboard.up('w')
    }else await p.evaluate(()=>audit.story.resolve(audit.story.take))
  }
  await until(i=>audit.story.data.at===i+1&&audit.story.phase==='lead',i,40000).catch(async()=>{throw Error(id+' did not finish: '+JSON.stringify(await st())+' act '+act)})
  if(await p.evaluate(()=>audit.engine.flight.active))await p.keyboard.press('l')
  await p.waitForTimeout(300)
  console.log('ok',String(i+1).padStart(2),id,act??(s.phase==='ask'?'ask':'listen'))
}
const d1=await p.evaluate(()=>audit.story.data)
assert.equal(d1.takes.length,33);assert.equal(d1.replies.length,6);assert.match(d1.notes,/^358$/)
// Take 60, spoiled by a step.
await p.evaluate(()=>audit.load('mall'));await p.evaluate(()=>{audit.story.haste=14})
assert.equal((await st()).phase,'desk')
await stand();await until(()=>audit.story.phase==='minute')
await p.waitForTimeout(2500)
await p.keyboard.down('w');await p.waitForTimeout(500);await p.keyboard.up('w')
await until(()=>audit.story.phase==='ended')
let d=await p.evaluate(()=>audit.story.data);assert.equal(d.endings,2);assert(d.spoiledAt>=2)
// Again, clean: sixty real seconds without moving.
await p.evaluate(()=>{audit.engine.camera.position.z+=8});await until(()=>audit.story.phase==='desk')
await stand();await until(()=>audit.story.phase==='minute')
await p.evaluate(()=>{audit.story.haste=1})
await p.waitForTimeout(30000);await p.screenshot({path:'analysis/qa/story/minute.jpg',quality:80})
await until(()=>audit.story.data.endings===3,null,40000)
await p.waitForTimeout(9000);await p.screenshot({path:'analysis/qa/story/clean.jpg',quality:80})
d=await p.evaluate(()=>audit.story.data);assert.equal(d.last,1)
assert(await p.evaluate(()=>audit.story.silent))
// The ticket survives a reload and reads back identically.
await p.reload();await p.waitForFunction(()=>!document.querySelector('#story').disabled)
assert.deepEqual(await p.evaluate(()=>audit.story.data),d)
assert.equal(await p.evaluate(()=>document.querySelector('#story span').textContent),'Continue story')
console.log('ticket',JSON.stringify({takes:d.takes.length,replies:d.replies,endings:d.endings,percent:await p.evaluate(()=>audit.story.percent)}))
assert.deepEqual(errors,[])
console.log('run complete')
await b.close()
