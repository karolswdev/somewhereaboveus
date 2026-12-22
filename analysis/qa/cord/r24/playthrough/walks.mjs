// Every room that has something to say, walked straight through along the gold at a walk, never stopping and never looking for the
// small one: what is said or asked on the way, how far off it is, whether it faces the visitor, how fast it draws away, and
// whether it stays in the picture for the 1.8 s after.
//   SKY_URL=http://localhost:6012 [ROOMS=…] [TAG=] node analysis/qa/cord/r24/playthrough/walks.mjs
import {open,enter,waits,rows} from './lib.mjs'
import {writeFileSync} from 'node:fs'
const only=process.env.ROOMS?.split(','),dir='analysis/qa/cord/r24/playthrough/walks'+(process.env.TAG?'-'+process.env.TAG:''),out=[],g=await open(dir),{page,errors,shot,wait,route}=g
const keep={villa3:{answers:{hear:1}},terrace3:{answers:{eaten:1}}}
for(const [room,stage] of waits)if((!only||only.includes(room))&&!['organ','spores','temple','procession'].includes(room)){
  await enter(g,room,stage,keep[room+stage]??{})
  const next=route[route.indexOf(room)+1]
  await page.keyboard.down('KeyW');const t=Date.now();let shots=0,done=false
  if(room==='citadel')await page.keyboard.press('KeyE')
  while(Date.now()-t<40000&&!done){
    const q=await page.evaluate(next=>{const {story:s,engine:e}=audit,p=e.camera.position;if(audit.target||e.world.id!==window.__stage[0])return {gone:true}
      const L=s.ways?.line;if(!L)return {};let n=0,b=1e9;L.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<b){b=d;n=i}})
      const gate=e.world.gates.find(g=>g.target===next),q=n>=L.length-3&&gate?gate:L[Math.min(L.length-1,n+2)];e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.1
      return {up:window.__w.filter(r=>r.UP).length,since:window.__w.find(r=>r.UP)&&performance.now()/1000-window.__w.find(r=>r.UP).t}},next)
    done=q.gone||q.since>3;if(q.since>.7*(shots+1)&&shots<3){shots++;await shot(`${room}-${stage}-${shots}`)}
    await wait(40)
  }
  await page.keyboard.up('KeyW')
  const r=(await rows(page)).filter(x=>x.room===room),up=r.find(x=>x.UP),aft=up?r.filter(x=>x.t>up.t&&x.t<up.t+1.8):[]
  const row={room,stage,up:up?.UP??null,age:up?.age,d3:up?.d3,fr:up?.fr,face:up?.face,rel:up?.rel,speed:up?.speed,framed:aft.length?`${aft.filter(x=>x.fr).length}/${aft.length}`:'',far:aft.length?Math.max(...aft.map(x=>x.d3)):undefined,faceMost:aft.length?Math.max(...aft.map(x=>x.face)):undefined}
  out.push(row);console.log(JSON.stringify(row));writeFileSync(`${dir}/${room}-${stage}.json`,JSON.stringify(r));writeFileSync(dir+'/walks.json',JSON.stringify(out,null,1))
  await page.waitForFunction(()=>!audit.target,null,{timeout:30000}).catch(()=>{})
}
console.log('errors',errors.length,errors.slice(0,3));await g.browser.close()
