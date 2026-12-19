// Do the pilgrims stand on the ground? For every actor, over two simulated
// minutes, the height of its feet above (or below) the walking floor at
// that spot. Reports those more than TOL metres off at any moment.
// (An actor on a plinth, a boat or a balcony the walker cannot reach will
// be reported too: look before fixing.)
// SEEN=1 measures against the surface drawn under each actor instead.
//   [TOL=0.06] [SEEN=1] node analysis/overnight/feet-audit.mjs [id ...]     (dev server on 5193)
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  let total=0
  for(const id of ids){
    const r=await p.evaluate(async({id,tol,seen})=>{
      shot(id);const w=e.world,worst=w.actors.map(()=>({gap:0,at:null}))
      if(seen){
        // SEEN=1: measure against the surface actually drawn under each actor at rest
        const T=await import('/node_modules/.vite/deps/three.js')
        w.scene.updateMatrixWorld(true)
        const mine=new Set();w.actors.forEach(a=>a.traverse(o=>mine.add(o)))
        const ground=[];w.scene.traverse(o=>{if(o.isMesh&&o.visible&&!mine.has(o)&&!o.material?.transparent&&o.material?.side!==T.BackSide)ground.push(o)})
        const ray=new T.Raycaster();ray.camera=e.camera
        const off=[]
        w.actors.forEach(a=>{const q=a.position;ray.set(new T.Vector3(q.x,q.y+1.2,q.z),new T.Vector3(0,-1,0));ray.far=4
          const h=ray.intersectObjects(ground,false)[0];if(!h){off.push({gap:NaN,at:[q.x,q.y,q.z].map(v=>+v.toFixed(2))});return}
          const g=q.y-h.point.y;if(Math.abs(g)>tol)off.push({gap:g,at:[q.x,q.y,q.z].map(v=>+v.toFixed(2)),walking:!!a.userData.walking})})
        return {n:w.actors.length,off}
      }
      let t=8
      for(let i=0;i<120*30;i++){t+=1/30;w.update(t,1/30)
        if(i%10)continue
        w.actors.forEach((a,n)=>{const q=a.position,g=q.y-w.floor(q.x,q.z)
          if(Math.abs(g)>Math.abs(worst[n].gap))worst[n]={gap:g,at:[q.x,q.y,q.z].map(v=>+v.toFixed(2)),walking:!!a.userData.walking}})}
      return {n:w.actors.length,off:worst.filter(x=>Math.abs(x.gap)>tol).sort((a,b)=>Math.abs(b.gap)-Math.abs(a.gap))}
    },{id,tol:+(process.env.TOL||.06),seen:!!process.env.SEEN})
    total+=r.off.length
    console.log(id.padEnd(11),String(r.n).padStart(3),'actors',String(r.off.length).padStart(3),'off the floor',r.off.slice(0,8).map(o=>`${o.gap>0?'+':''}${o.gap.toFixed(2)} m at ${o.at.join(',')}${o.walking?' (walking)':''}`).join(' | '))
  }
  console.log(total,'in all')
}finally{await browser.close()}
