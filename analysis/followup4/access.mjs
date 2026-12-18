import {inspect} from './browser.mjs'
await inspect('access',5413,async({log,page,check,base})=>{
 const p=await page(800,450)
 await p.goto(base+'analysis/check.html')
 await p.waitForFunction(()=>window.shot)
 for(const id of ['pool','gallery','mall','organ','wardrobe','bubbles']){
  const result=log[id]=await p.evaluate(id=>{
    e.load(id)
    const w=e.world,c=e.camera
    const queue=[[...w.start]],seen=new Set(),step=.18
    const targets={pool:[[5.64,-14.72]],gallery:[[.72,-16.93],[-10.9,-21.04],[10.9,-21.04]],mall:[[6.37,-14],[-6.37,-27]],organ:[[-5.7,10.48]],wardrobe:[[2.05,9.3]],bubbles:[[0,14.2]]}[id]
    const positions=targets.map(()=>null)
    const launches=w.rides.flumes.map(()=>null)
    for(let i=0;i<queue.length;i++){
      const [x,y,z]=queue[i]
      const key=[Math.round(x/step),Math.round(z/step),Math.round(y)].join('/')
      if(seen.has(key))continue
      seen.add(key)
      c.position.set(x,y,z)
      if(e.nearby(.59))continue
      const f=w.rides.flumes.findIndex(({mouth:m})=>Math.abs(m.x-x)<.61&&Math.abs(m.z-z)<.43&&Math.abs(m.y+1.67-y)<.8)
      if(f>=0){launches[f]=[x,y,z];continue}
      targets.forEach(([a,b],j)=>{
        if(!positions[j]&&Math.hypot(a-x,b-z)<.21&&(id!=='mall'||j!==1||y>6.2))positions[j]=[x,y,z]
      })
      for(const [a,b] of [[step,0],[0,step],[-step,0],[0,-step]]){
        const h=w.floor(x+a,z+b)+1.67
        if(Math.abs(y-h)<.47&&!w.blocked(x+a,y,z+b))queue.push([x+a,h,z+b])
      }
    }
    return {checked:seen.size,positions,launches}
  },id)
  console.log(id,JSON.stringify(result))
 }
 check('Approaches and slide mouths reachable from spawn',Object.values(log).every(r=>!r.positions||[...r.positions,...r.launches].every(Boolean)))
})
