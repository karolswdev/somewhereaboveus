// Views from the highest places a walker can reach in each realm (galleries,
// stairheads, landings, hilltops), looking back across the realm.
//   [MIN=2.2 TOP=3] node analysis/overnight/high-ground.mjs <folder> [id…]
import {chromium} from 'playwright'
import fs from 'node:fs'
const [folder='high',...rest]=process.argv.slice(2)
const ids=rest.length?rest:JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const dir='analysis/qa/overnight/'+folder;fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:960,height:540}})
await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html');await p.waitForFunction(()=>window.shot)
const list=[]
for(const id of ids){
  const views=await p.evaluate(({id,min,top})=>{
    shot(id);const w=e.world,c=e.camera
    const g=.5,key=(i,j,y)=>i+','+j+','+Math.round(y/2)
    const first=[Math.round(w.start[0]/g),Math.round(w.start[2]/g),w.floor(w.start[0],w.start[2])+1.67]
    const seen=new Map([[key(...first),first]]),queue=[first]
    while(queue.length){const [i,j,y]=queue.pop()
      for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){c.position.set(i*g,y,j*g)
        const nx=(i+di)*g,nz=(j+dj)*g,ny=w.floor(nx,nz)+1.67
        if(Math.abs(ny-y)>.9||w.blocked(nx,ny,nz))continue
        const k=key(i+di,j+dj,ny);if(seen.has(k))continue
        const n=[i+di,j+dj,ny];seen.set(k,n);queue.push(n)}}
    const cells=[...seen.values()],ys=cells.map(q=>q[2]),lo=Math.min(...ys),hi=Math.max(...ys)
    // centre of everything reachable, to look back at
    const cx=cells.reduce((a,q)=>a+q[0]*g,0)/cells.length,cz=cells.reduce((a,q)=>a+q[1]*g,0)/cells.length
    const high=cells.filter(q=>q[2]-lo>=min&&q[2]>=hi-1.2),picks=[]
    while(picks.length<top&&high.length){let bi=0,bd=-1
      high.forEach((q,i)=>{const d=picks.length?Math.min(...picks.map(r=>Math.hypot(r[0]-q[0],r[1]-q[1]))):Math.hypot(q[0]*g-cx,q[1]*g-cz);if(d>bd){bd=d;bi=i}})
      if(picks.length&&bd*g<6)break
      picks.push(high.splice(bi,1)[0])}
    return {span:+(hi-lo).toFixed(1),views:picks.map(q=>({pos:[q[0]*g,q[2],q[1]*g],look:[cx,lo-.6,cz]}))}
  },{id,min:+(process.env.MIN||2.2),top:+(process.env.TOP||3)})
  console.log(id.padEnd(11),'reachable height span',views.span,'m;',views.views.length,'views')
  let k=0
  for(const v of views.views){
    await p.evaluate(v=>{const c=e.camera,w=e.world;c.position.set(...v.pos);for(let i=0;i<20;i++)w.update(6.5-(20-i)*.05,.05);c.position.set(...v.pos);c.lookAt(...v.look);c.fov=w.fov;c.updateProjectionMatrix();e.renderer.shadowMap.needsUpdate=true;e.draw(6.5,.016);e.draw(6.5,.016)},v)
    await p.waitForTimeout(50);await p.evaluate(()=>e.draw(6.5,.016));await p.screenshot({path:`${dir}/${id}-${k}.jpg`,quality:84});list.push(`${id}-${k++}`)
  }
}
fs.writeFileSync(dir+'/list.json',JSON.stringify(list));await b.close()
