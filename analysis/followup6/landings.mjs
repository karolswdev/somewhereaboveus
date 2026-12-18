import {inspect} from './browser.mjs'
await inspect('landings',5472,async({log,check,page,base})=>{
 const p=await page()
 await p.goto(base+'analysis/check.html')
 await p.waitForFunction(()=>window.shot!==undefined)
 log.flights=await p.evaluate(()=>{
   e.load('disc')
   const w=e.world,p=e.camera.position,rows=[]
   for(const time of [0,70,200]){
     w.update(time,0)
     for(const [r,y] of [[5,-12],[14,-9],[19,-5],[36,2],[28,24],[26,-20]]){
       for(let i=0;i<16;i++){
         const a=(i+.33)*Math.PI/8,x=r*Math.sin(a),z=r*Math.cos(a)
         p.set(x,y,z)
         if(!w.voidAt(x,z)&&y>w.underpass||w.orbits.some(o=>o.position.distanceTo(p)<o.scale.x+.55))continue
         e.flight.reset(w)
         p.set(...w.start)
         e.flight.toggle(w)
         p.set(x,y,z)
         w.altitude=5
         e.flight.toggle(w)
         let n=0,clearance=1e3
         for(;n<1800&&w.altitude>0;n++){
           e.flight.update(w,1/60,0,0,0,0)
           for(const o of w.orbits)clearance=Math.min(clearance,o.position.distanceTo(p)-o.scale.x)
         }
         rows.push({time,start:[x,y,z],end:p.toArray(),n,clearance,ok:n<1800&&clearance>.52&&!w.blocked(p.x,p.y,p.z)})
       }
     }
   }
   return rows
 })
 const failed=log.flights.filter(row=>!row.ok)
 console.log(log.flights.length,failed.length,failed.slice(0,4))
 check('Grounded with clearance within 30 simulated seconds',!failed.length)
})
