// Scratch probe for the cord: run a snippet in the page after walking a room.
import {chromium} from 'playwright'
const root=process.env.SKY_URL||'http://localhost:5623'
const [room,n,code]=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',err=>console.log('pageerror',err.message))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(-300))})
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
      thread.attach(w,{x:g.x,y:g.y,z:g.z});e.align();window.gate=g
    }
    window.go=(seconds,side=0,forward=0,rise=0)=>{
      const dt=1/60
      for(let i=0;i<Math.round(seconds*60);i++){e.walk(dt,side,forward,false,rise);thread.update(dt,weight);t+=dt}
      e.draw(t,dt);e.draw(t,dt)
    }
    window.look=(yaw,pitch)=>{e.yaw=yaw;e.pitch=pitch;return go(.05)}
    window.walkTo=(x,z,limit=14)=>{
      const p=e.camera.position
      for(let i=0;i<limit*20&&Math.hypot(p.x-x,p.z-z)>.4;i++){e.yaw=Math.atan2(p.x-x,p.z-z);e.pitch=-.08;go(.05,0,1)}
    }
    window.along=n=>{for(const [x,,z] of e.world.path.slice(1,n+1))walkTo(x,z)}
    window.back=()=>{const k=thread.knots[thread.knots.length-1],p=e.camera.position;return Math.atan2(p.x-k.x,p.z-k.z)}
  })
  await page.evaluate(([room,n])=>{enter(room);go(2.2,0,1);along(+n);go(1.2)},[room,n])
  const out=await page.evaluate(code)
  console.log(typeof out==='string'?out:JSON.stringify(out))
  if(process.env.SHOT)await page.screenshot({path:process.env.SHOT,quality:93})
}finally{await browser.close()}
