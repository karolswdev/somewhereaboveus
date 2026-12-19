// From how many reachable spots does pressing C fail to find a clear way
// onto the drift path (the realm then dissolves and restarts)?
//   node analysis/overnight/join-audit.mjs [id ...]      (dev server on 5193)
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
let all=0,bad=0
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(id=>{
      shot(id);const w=e.world,g=.4,key=(i,j,y)=>i+','+j+','+Math.round(y/2)
      e.camera.position.set(...w.start)
      const first=[Math.round(w.start[0]/g),Math.round(w.start[2]/g),w.floor(w.start[0],w.start[2])+1.67]
      const seen=new Map([[key(...first),first]]),queue=[first]
      while(queue.length){const [i,j,y]=queue.pop()
        for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){e.camera.position.set(i*g,y,j*g)
          const nx=(i+di)*g,nz=(j+dj)*g,ny=w.floor(nx,nz)+1.67
          if(Math.abs(ny-y)>.9||w.blocked(nx,ny,nz))continue
          const k=key(i+di,j+dj,ny);if(seen.has(k))continue
          const c=[i+di,j+dj,ny];seen.set(k,c);queue.push(c)}}
      let n=0;const fails=[]
      for(const [i,j,y] of seen.values()){
        if(i%5||j%5)continue
        e.camera.position.set(i*g,y,j*g);n++
        if(!e.joinDrift())fails.push((i*g).toFixed(1)+','+(j*g).toFixed(1))
      }
      return {n,fails}
    },id)
    all+=r.n;bad+=r.fails.length
    if(r.fails.length)console.log(id.padEnd(11),r.fails.length+' of '+r.n+' spots:',r.fails.slice(0,8).join('  '))
  }
  console.log(bad,'of',all,'spots cannot join the drift')
}finally{await browser.close()}
