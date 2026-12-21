// Stills of the cord (src/cord/thread.ts) in every state, on foot and from the air.
// Run against Vite: SKY_URL=http://localhost:5623 node analysis/cord-thread2.mjs [room ...]
// Rooms: mall lobby pool valley maze. Stills go to analysis/qa/cord/thread2/.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'

const root=process.env.SKY_URL||'http://localhost:5623'
const folder=process.env.OUT||'analysis/qa/cord/thread2'
mkdirSync(folder,{recursive:true})
const rooms=process.argv.length>2?process.argv.slice(2):['mall','lobby','pool','valley','maze']
// How far along the room's own path the visitor walks before turning round.
const far={mall:4,lobby:6,pool:4,valley:3,maze:5}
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
    window.weight=.2
    window.enter=id=>{
      e.load(id)
      const w=e.world,[x,,z]=w.start
      const g=w.gates.find(g=>g.target===w.prev&&Math.hypot(g.x-x,g.z-z)<12)??w.gates.reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<Math.hypot(b.x-x,b.z-z)?a:b)
      thread.taut=0;thread.drag=0;thread.visible=true
      thread.attach(w,{x:g.x,y:g.y,z:g.z})
      e.align()
      window.gate=g
    }
    window.go=(seconds,side=0,forward=0,rise=0)=>{
      const dt=1/60
      let speed=0
      for(let i=0;i<Math.round(seconds*60);i++){
        speed=e.walk(dt,side,forward,false,rise)
        thread.update(dt,weight)
        burden(e,e.world,weight)
        t+=dt
      }
      e.draw(t,dt);e.draw(t,dt)
      return speed
    }
    window.look=(yaw,pitch)=>{e.yaw=yaw;e.pitch=pitch;return go(.05)}
    /** Walk to a point on the floor, facing it. */
    window.walkTo=(x,z,limit=14)=>{
      const p=e.camera.position
      for(let i=0;i<limit*20&&Math.hypot(p.x-x,p.z-z)>.4;i++){e.yaw=Math.atan2(p.x-x,p.z-z);e.pitch=-.08;go(.05,0,1)}
      return Math.hypot(p.x-x,p.z-z)
    }
    window.along=n=>{for(const [x,,z] of e.world.path.slice(1,n+1))walkTo(x,z)}
    // The way the cord leaves the visitor.
    window.back=()=>{const k=thread.knots[thread.knots.length-1],p=e.camera.position;return Math.atan2(p.x-k.x,p.z-k.z)}
    window.state=()=>({p:e.camera.position.toArray().map(v=>+v.toFixed(2)),alt:+e.world.altitude.toFixed(2),flying:e.flight.active,
      knots:thread.knots.map(k=>[+k.x.toFixed(2),+k.z.toFixed(2)]),paid:+thread.paid.toFixed(1),visible:thread.mesh.visible})
  })
  const shot=async name=>{await page.screenshot({path:folder+'/'+name+'.jpg',quality:93})}
  const run=(fn,arg)=>page.evaluate(fn,arg)
  for(const id of rooms){
    await run(id=>enter(id),id)
    // A few steps in, turned round: the cord leaves through the arch and goes on into its dark.
    await run(()=>{go(1,0,1);go(1);look(back()+.2,-.22)});await shot(id+'-00a-arch-near')
    await run(()=>{thread.taut=1;go(2.2)});await shot(id+'-00b-arch-near-taut')
    await run(()=>{thread.taut=0;go(1.2,0,1);go(1.5);look(back()+.25,-.3)});await shot(id+'-00-arch')
    await run(n=>{along(n);go(1.2)},far[id]??3)
    console.log(id,JSON.stringify(await run(()=>state())))
    // Slack.
    await run(()=>{look(back(),-.28)});await shot(id+'-01-slack-along')
    await run(()=>{go(2.5)});await shot(id+'-02-slack-along-later')
    await run(()=>{look(back()+.55,-.42)});await shot(id+'-03-slack-aside')
    await run(()=>{look(back()-.2,-1.05)});await shot(id+'-04-slack-at-the-feet')
    // Taut.
    await run(()=>{thread.taut=.5;look(back(),-.28);go(2)});await shot(id+'-05-half-taut')
    await run(()=>{thread.taut=1;go(2.2)});await shot(id+'-06-taut-along')
    await run(()=>{look(back()+.6,-.4)});await shot(id+'-07-taut-aside')
    await run(()=>{look(back()-.15,-.95)});await shot(id+'-08-taut-at-the-feet')
    // Heavy.
    await run(()=>{window.weight=1;thread.taut=.2;look(back()+.3,-.36);go(2.2)});await shot(id+'-09-heavy-slack')
    await run(()=>{thread.taut=1;go(2.2)});await shot(id+'-10-heavy-taut')
    // From the air.
    await run(()=>{window.weight=.2;thread.taut=0;go(.5);if(!e.flight.active)e.flight.toggle(e.world);const y=e.yaw;e.pitch=-.1;go(3.2,0,.25,1);look(back(),-.75)});await shot(id+'-11-air-slack')
    await run(()=>{look(back()+.5,-.55)});await shot(id+'-12-air-slack-aside')
    await run(()=>{thread.taut=1;go(2.2)});await shot(id+'-13-air-taut-aside')
    await run(()=>{look(back(),-.75)});await shot(id+'-14-air-taut-along')
    console.log(id,'air',JSON.stringify(await run(()=>state())))
    await run(()=>{thread.taut=0;if(e.flight.active)e.flight.toggle(e.world);go(7)})
    // The Bathers: standing in the water, and from the far side of it.
    if(id==='pool'){
      await run(()=>{enter('pool');walkTo(-1.3,7.6);walkTo(.5,1);go(1.2);look(back()+.35,-.3)});await shot(id+'-20-in-the-water')
      await run(()=>{look(back()-.5,-.55)});await shot(id+'-21-in-the-water-near')
      await run(()=>{thread.taut=1;go(2.2);look(back()+.4,-.3)});await shot(id+'-22-in-the-water-taut')
      await run(()=>{thread.taut=0;walkTo(1,-5);walkTo(1.5,-9.6);go(1.5);look(back()+.2,-.2)});await shot(id+'-23-over-the-water')
      await run(()=>{thread.taut=1;go(2.2)});await shot(id+'-24-over-the-water-taut')
      await run(()=>{thread.taut=0;go(2)})
    }
    // The Rotunda: half way up the stair, looking down it and up it.
    if(id==='lobby'){
      await run(()=>{enter('lobby');along(4);go(1.2);look(back()+.3,-.45)});await shot(id+'-20-on-the-stair')
      await run(()=>{look(back()-.5,-.8)});await shot(id+'-21-on-the-stair-near')
      await run(()=>{thread.taut=1;go(2.2);look(back()+.3,-.45)});await shot(id+'-22-on-the-stair-taut')
      await run(()=>{thread.taut=0;along(7);go(1.5);look(back()+.2,-.5)});await shot(id+'-23-from-the-landing')
      await run(()=>{thread.taut=1;go(2.2)});await shot(id+'-24-from-the-landing-taut')
      await run(()=>{thread.taut=0;go(2)})
    }
    // Let go.
    await run(()=>{look(back()+.3,-.5);go(1.5)});await shot(id+'-15-before-parting')
    await run(()=>{thread.part();go(.35)});await shot(id+'-16-parting-0.35')
    await run(()=>{go(.45)});await shot(id+'-17-parting-0.8')
    await run(()=>{go(.5)});await shot(id+'-18-parting-1.3')
    await run(()=>{go(.45)});await shot(id+'-19-parting-1.75')
    await run(()=>{go(.4)})
    console.log(id,'parted',JSON.stringify(await run(()=>state().visible)))
  }
  if(errors.length)console.log('errors',errors)
}finally{await browser.close()}
