import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
const root=process.env.SKY_URL||'http://localhost:5623'
const folder=process.env.OUT
mkdirSync(folder,{recursive:true})
const all=['mall','emerge','sanctum','arcade','lobby','suite','wardrobe','procession','curtain','organ','cathedral','ritual','pool','gallery','valley','reservoir',
  'citadel','bubbles','spores','desert','park','gorge','pyramids','forest','temple','canal','villa','cloud','spires','masks','apex','terrace','disc','maze']
const rooms=process.argv.length>2?process.argv.slice(2):all
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.on('pageerror',err=>console.log('pageerror',err.message))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(-300))})
  await page.goto(root+'/analysis/check.html')
  await page.waitForFunction(()=>window.e)
  await page.evaluate(async()=>{
    const {Thread}=await import('/src/cord/thread.ts')
    const thread=window.thread=new Thread(e)
    let t=10
    window.enter=id=>{
      e.load(id)
      const w=e.world,[x,,z]=w.start
      const g=w.gates.find(g=>g.target===w.prev&&Math.hypot(g.x-x,g.z-z)<12)??w.gates.reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<Math.hypot(b.x-x,b.z-z)?a:b)
      thread.taut=0;thread.drag=0;thread.visible=true
      thread.attach(w,{x:g.x,y:g.y,z:g.z});e.align()
    }
    window.go=(seconds,side=0,forward=0,rise=0)=>{
      const dt=1/60
      for(let i=0;i<Math.round(seconds*60);i++){e.walk(dt,side,forward,false,rise);thread.update(dt,.3);t+=dt}
      e.draw(t,dt);e.draw(t,dt)
    }
    window.look=(yaw,pitch)=>{e.yaw=yaw;e.pitch=pitch;return go(.05)}
    window.walkTo=(x,z,limit=10)=>{
      const p=e.camera.position
      for(let i=0;i<limit*20&&Math.hypot(p.x-x,p.z-z)>.5;i++){e.yaw=Math.atan2(p.x-x,p.z-z);e.pitch=-.08;go(.05,0,1)}
    }
    window.back=()=>{const k=thread.knots[thread.knots.length-1],p=e.camera.position;return Math.atan2(p.x-k.x,p.z-k.z)}
    window.stats=()=>{
      const S=thread.drape.strand,n=S.cord.geometry.drawRange.count/6+1,w=e.world,span=S.u.span.value
      let nan=0,high=0,where=null,lifted=0
      for(let i=0;i<n;i++){
        const o=6+i*6,x=S.line[o],y=S.line[o+1],z=S.line[o+2],back=S.mark[i*6+1]
        if(!(x===x&&y===y&&z===z))nan++
        if(span-back<4||back<3.2)continue
        const up=y-w.floor(x,z)
        if(up>.09)lifted++
        if(up>high){high=up;where=[+x.toFixed(1),+z.toFixed(1)]}
      }
      return {room:w.id,points:n,nan,paid:+thread.paid.toFixed(1),knots:thread.knots.length,lifted,high:+high.toFixed(2),where,storeyed:thread.drape.relief.storeyed}
    }
  })
  for(const id of rooms){
    const r=await page.evaluate(id=>{
      enter(id);go(.5,0,1)
      const path=e.world.path,n=Math.min(path.length-1,5)
      for(const [x,,z] of path.slice(1,n+1))walkTo(x,z)
      go(1);look(back()+.3,-.34)
      return stats()
    },id)
    console.log(JSON.stringify(r))
    await page.screenshot({path:folder+'/'+id+'-slack.jpg',quality:88})
    await page.evaluate(()=>{thread.taut=1;go(2.2)})
    await page.screenshot({path:folder+'/'+id+'-taut.jpg',quality:88})
  }
}finally{await browser.close()}
