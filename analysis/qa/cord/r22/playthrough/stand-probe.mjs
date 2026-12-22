// Round 22: a visitor who comes into ROOM and stands still just inside the door, looking along the room's own look.
// Logs every half second whether the small one has a place to speak from (`ahead`), where it is, and what is said.
//   SKY_URL=http://localhost:5950 ROOM=masks AT=29 node analysis/qa/cord/r22/playthrough/stand-probe.mjs
import {open,ticket} from '../../r21/A/lib.mjs'
const room=process.env.ROOM||'masks',at=+(process.env.AT||29)
const {browser,page,errors,wait,shot}=await open('analysis/qa/cord/r22/playthrough/stand-probe/'+room,{width:1280,height:720})
await ticket(page,at,0)
await page.click('#story')
await page.waitForFunction(()=>audit.engine.world?.id&&!audit.target,null,{timeout:60000});await wait(1500)
await page.evaluate(r=>audit.travel(r),room)
await page.waitForFunction(r=>audit.engine.world.id===r&&!audit.target,room,{timeout:60000})
const rows=[]
for(let i=0;i<40;i++){
  const r=await page.evaluate(()=>{const s=audit.story,L=s.listeners,a=L.small,p=s.e.camera.position
    const g=Math.min(...s.e.world.gates.map(g=>Math.hypot(g.x-p.x,g.z-p.z)))
    let ah=null;try{const v=a&&L.ahead(p,a.position,true);ah=v?[+v.x.toFixed(1),+v.y.toFixed(1)]:null}catch(e){ah=String(e)}
    return {t:+s.age.toFixed(1),gate:+g.toFixed(1),d:a?+Math.hypot(a.position.x-p.x,a.position.z-p.z).toFixed(2):null,doing:L.doing,due:L.due,framed:L.framed,
      spot:L.spot===undefined?'undef':L.spot===null?'null':[+L.spot.x.toFixed(1),+L.spot.y.toFixed(1)],ahead:ah,said:(s.slate?.el?.textContent||'').slice(0,0),q:s.scene.q?.kind,a:a&&[+a.position.x.toFixed(2),+a.position.z.toFixed(2)],p:[+p.x.toFixed(2),+p.z.toFixed(2)],un:+L.unseenAt.toFixed(2),sh:L.shunned.length,nr:+(L.nearest).toFixed(2),st:+L.stuck.toFixed(2)}})
  rows.push(r);console.log(JSON.stringify(r))
  if(r.q)break
  await wait(500)
}
await shot('end')
console.log('errors',errors.length)
await browser.close()
