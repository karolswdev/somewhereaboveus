// Stills and measurements for the cord (src/cord/thread.ts) and the weight on flight.
// Run against Vite: SKY_URL=http://localhost:5391 node analysis/cord-thread.mjs [room ...]
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const root=process.env.SKY_URL||'http://localhost:5187'
const folder='analysis/qa/cord/thread'
mkdirSync(folder,{recursive:true})
// Each walk: [seconds, side, forward, turn in radians before setting off].
const walks={
  mall:[[5,0,1,0],[2.2,0,1,-1.2],[3,0,1,1.2],[1.6,0,1,1.1]],
  procession:[[4,0,1,0],[1.2,0,1,1.1],[3.5,0,1,-1.1],[1.4,0,1,-1.2],[2,0,1,1.2]],
  pool:[[2.5,0,1,0],[2,0,1,.9],[2.5,0,1,-.9]],
  valley:[[2.5,0,1,0],[2.5,0,1,.8],[2,0,1,-.5]],
  sanctum:[[3,0,1,0],[3,0,1,1],[3,0,1,-2]],
  apex:[[3,0,1,0],[3,0,1,1],[3,0,1,-2]],
  terrace:[[3,0,1,0],[3,0,1,1],[3,0,1,-2]],
  wardrobe:[[5,0,1,0]]
}
const all=['mall','emerge','sanctum','arcade','lobby','suite','wardrobe','procession','curtain','organ','cathedral','ritual','pool','gallery','valley','reservoir',
  'citadel','bubbles','spores','desert','park','gorge','pyramids','forest','temple','canal','villa','cloud','masks','apex','terrace','disc','maze']
const rooms=process.argv.length>2?process.argv.slice(2):['mall','procession','pool','valley','sanctum','apex']
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(-400))})
  await page.goto(root+'/analysis/check.html')
  await page.waitForFunction(()=>window.e)
  await page.evaluate(async()=>{
    const {Thread,burden}=await import('/src/cord/thread.ts')
    const thread=window.thread=new Thread(e)
    let t=10
    window.weight=.3
    window.enter=id=>{
      e.load(id)
      const w=e.world,[x,,z]=w.start
      const g=w.gates.find(g=>g.target===w.prev)??w.gates.reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<Math.hypot(b.x-x,b.z-z)?a:b)
      thread.taut=0;thread.drag=0;thread.visible=true
      thread.attach(w,{x:g.x,y:g.y,z:g.z})
      e.align()
    }
    window.go=(seconds,side=0,forward=0,rise=0)=>{
      const dt=1/60
      let speed=0
      for(let i=0;i<Math.round(seconds*60);i++){
        speed=e.walk(dt,side,forward,false,rise)
        thread.update(dt,weight)
        t+=dt
      }
      e.draw(t,dt);e.draw(t,dt)
      return speed
    }
    window.look=(yaw,pitch)=>{e.yaw=yaw;e.pitch=pitch;return go(.05)}
    // The way the cord leaves the visitor.
    window.back=()=>{const k=thread.knots[thread.knots.length-1],p=e.camera.position;return Math.atan2(p.x-k.x,p.z-k.z)}
    window.state=()=>({p:e.camera.position.toArray().map(v=>+v.toFixed(2)),alt:+e.world.altitude.toFixed(2),flying:e.flight.active,
      knots:thread.knots.map(k=>[+k.x.toFixed(2),+k.z.toFixed(2)]),pull:e.pull?[e.pull.x,e.pull.z].map(v=>+v.toFixed(2)):null,
      drawn:thread.mesh.geometry.drawRange.count/6,visible:thread.mesh.visible})
    window.weigh=v=>burden(e,e.world,window.weight=v)
  })
  const shot=async name=>{await page.screenshot({path:folder+'/'+name+'.jpg',quality:93})}
  for(const id of rooms){
    await page.evaluate(id=>enter(id),id)
    const yaw0=await page.evaluate(()=>e.yaw)
    let yaw=yaw0
    for(const [seconds,side,forward,turn] of walks[id]??walks.wardrobe){
      yaw+=turn
      await page.evaluate(([y,s,a,b])=>{e.yaw=y;e.pitch=-.08;go(s,a,b)},[yaw,seconds,side,forward])
    }
    await page.evaluate(()=>go(1.5))
    // Just inside the arch, looking back at it: the cord leaves through it.
    if(id===rooms[0]){
      await page.evaluate(()=>{const keep=[e.camera.position.clone(),e.yaw];enter(e.world.id);go(1.7,0,1);look(back(),-.3);window.keep=keep})
      await shot(id+'-0-arch')
      await page.evaluate(id=>enter(id),id)
      yaw=yaw0
      for(const [seconds,side,forward,turn] of walks[id]??walks.wardrobe){
        yaw+=turn
        await page.evaluate(([y,s,a,b])=>{e.yaw=y;e.pitch=-.08;go(s,a,b)},[yaw,seconds,side,forward])
      }
      await page.evaluate(()=>go(1.5))
    }
    console.log(id,'walked',JSON.stringify(await page.evaluate(()=>state())))
    await shot(id+'-1-forward')
    await page.evaluate(()=>look(back(),-.32));await shot(id+'-2-turned')
    // A second and a half later: whatever comes up the cord has moved on.
    await page.evaluate(()=>go(1.5));await shot(id+'-2b-turned-later')
    await page.evaluate(()=>look(back(),-.95));await shot(id+'-3-down-behind')
    await page.evaluate(y=>look(y,-1.5),yaw);await shot(id+'-4-straight-down')
    await page.evaluate(()=>look(back()+.6,-.5));await shot(id+'-5-over-shoulder')
    await page.evaluate(()=>{look(back(),-.32);thread.taut=.5;go(1.6)});await shot(id+'-6-half-taut')
    await page.evaluate(()=>{thread.taut=1;go(1.8)});await shot(id+'-7-taut')
    // Reeled in: no push, and the cord draws the visitor back along itself.
    const before=await page.evaluate(()=>state())
    await page.evaluate(()=>{thread.drag=2.5;go(2.5)})
    const after=await page.evaluate(()=>state())
    console.log(id,'drawn back',JSON.stringify(before.p),'→',JSON.stringify(after.p),'knots',before.knots.length,'→',after.knots.length,'pull',after.pull)
    await shot(id+'-8-drawn-back')
    await page.evaluate(()=>{thread.drag=0;thread.taut=0;go(1.5);look(back(),-.75);thread.part();go(.3)});await shot(id+'-9-parting')
    await page.evaluate(()=>go(.6));await shot(id+'-10-parted')
    await page.evaluate(()=>go(1.3))
    const gone=await page.evaluate(()=>state())
    assert.equal(gone.visible,false,'the cord should be gone two seconds after it is let go')
    assert.equal(gone.pull,null)
  }
  // Reeled all the way in along a bent cord, in every room.
  const late=[]
  for(const id of all){
    const r=await page.evaluate(id=>{
      enter(id);e.pitch=-.1
      for(const turn of [0,1,-2]){e.yaw+=turn;go(3,0,1)}
      const k=thread.knots[0],p=e.camera.position,far=Math.hypot(p.x-k.x,p.z-k.z),knots=thread.knots.length
      thread.drag=5;thread.taut=1
      let seconds=0
      while(seconds<60&&Math.hypot(p.x-k.x,p.z-k.z)>.6){go(.5);seconds+=.5}
      return {id,knots,far:+far.toFixed(1),seconds,left:+Math.hypot(p.x-k.x,p.z-k.z).toFixed(2)}
    },id)
    if(r.left>.6||r.seconds>r.far/5*1.6+2)late.push(r)
  }
  console.log('reeled home in',all.length-late.length,'of',all.length,'rooms',JSON.stringify(late))
  assert.equal(late.length,0)
  // Weight on flight: toggle, then hold rise, at several weights.
  await page.evaluate(()=>enter('valley'))
  for(const v of [0,.1,.33,.55,.75,1]){
    const row=await page.evaluate(v=>{
      enter('valley');weigh(v);go(.5)
      e.flight.toggle(e.world)
      let hop=0,air=0
      for(let i=0;i<600&&(e.flight.active||e.world.altitude>0);i++){go(1/60);hop=Math.max(hop,e.world.altitude);air+=1/60}
      if(!e.flight.active)e.flight.toggle(e.world)
      go(8,0,0,1)
      const held=e.world.altitude
      go(4)
      const hover=e.world.altitude
      if(e.flight.active)e.flight.toggle(e.world)
      go(6)
      return {weight:v,sink:+e.flight.sink.toFixed(2),low:+e.flight.low.toFixed(2),hop:+hop.toFixed(2),airborne:+air.toFixed(1),held:+held.toFixed(2),afterFour:+hover.toFixed(2),landed:e.world.altitude===0}
    },v)
    console.log(JSON.stringify(row))
  }
  // Story Mode off: nothing of it is left on the engine.
  const off=await page.evaluate(()=>{thread.drag=3;go(.2);const pulled=!!e.pull;weigh(0);thread.detach();return [pulled,e.pull,e.flight.sink,e.flight.low,thread.mesh.parent]})
  assert.deepEqual(off,[true,undefined,0,0,null])
  if(errors.length)console.log('errors',errors)
}finally{await browser.close()}
