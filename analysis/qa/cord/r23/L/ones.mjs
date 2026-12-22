// Item 10: for every room where somebody turns, who that is, how far they are on foot from the gold, whether they can be
// walked up to (Ground.path from the nearest of the gold ends within 2.4 m), and whether they are seen from there.
//   ROOMS=gallery SKY_URL=http://localhost:5962 node analysis/qa/cord/r23/L/ones.mjs
import {open,ticket} from '../../r21/A/lib.mjs'
import {writeFileSync} from 'node:fs'
const dir=process.env.OUT||'analysis/qa/cord/r23/L/ones'
const {browser,page,errors,route,shot,wait}=await open(dir,{width:1280,height:720})
const rooms=(process.env.ROOMS||route.slice(7,33).join(',')).split(',')
const out={}
await ticket(page,Math.max(7,route.indexOf(rooms[0])),4);await page.click('#story');await wait(1500)
for(const id of rooms){
  await page.evaluate(([id,i])=>{const s=audit.story;s.data.at=i;s.data.stage=4;audit.travel(id)},[id,route.indexOf(id)])
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.listeners.present&&audit.story.ways,id,{timeout:60000});await wait(700)
  out[id]=await page.evaluate(()=>{const s=audit.story,L=s.listeners,w=audit.engine.world,g=s.ways.ground,line=s.ways.line,f=v=>+v.toFixed(1)
    const wall=(x,y,z)=>w.walls.some(([a,b,ww,d,lo,hi,round])=>y>=lo&&y<=hi&&(round?Math.hypot(x-a,z-b)<ww:Math.abs(x-a)<ww&&Math.abs(z-b)<d))
    const say=(a)=>{let best=1e9,q;for(const p of line){const d=Math.hypot(p.x-a.x,p.z-a.z);if(d<best){best=d;q=p}}
      const way=g.path(q.x,q.z,a.x,a.z),end=way?.at(-1);let walk=0;for(let i=1;i<(way?.length??0);i++)walk+=Math.hypot(way[i].x-way[i-1].x,way[i].z-way[i-1].z)
      let seen=false;for(const p of line){if(Math.hypot(p.x-a.x,p.z-a.z)>12)continue;let ok=true;for(let i=1;i<30&&ok;i++){const t=i/30;if(wall(p.x+(a.x-p.x)*t,p.y+1.67+(a.y+1.4-p.y-1.67)*t,p.z+(a.z-p.z)*t))ok=false}if(ok){seen=true;break}}
      return {at:[f(a.x),f(a.y),f(a.z)],off:f(best),walk:f(walk),short:end?f(Math.hypot(end.x-a.x,end.z-a.z)):null,dy:end?f(end.y-a.y):null,seen}}
    const one=L.one
    return {one:one?say(one.position):null,name:one?.name,span:L.span&&[L.span.min,L.span.max].map(v=>[f(v.x),f(v.y),f(v.z)]),by:L.by&&[f(L.by.x),f(L.by.y),f(L.by.z)],start:w.start.map(f),
      others:L.hoods.filter(h=>h.hears&&h.actor.visible&&h.actor!==one&&h.actor!==L.small).slice(0,14).map(h=>({...say(h.actor.position),home:!!h.actor.userData.home}))}})
  const o=out[id].one;console.log(id,JSON.stringify(o),out[id].name)
  if(process.env.FULL)console.log(JSON.stringify(out[id],null,0))
}
writeFileSync(dir+'/ones'+(process.env.TAG||'')+'.json',JSON.stringify(out,null,1));console.log('errors',errors.length,errors.slice(0,3))
await browser.close()
