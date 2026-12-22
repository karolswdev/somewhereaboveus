// Round 24, stream L: what is measured when the words come up (Slate.voice), not when they are asked for.
import {open as open0,ticket} from '../../r21/A/lib.mjs'
export {ticket}
export const open=(dir,size={width:960,height:540})=>open0(dir,size)
/** What each room has to say, and the stage it is said from: every wait of the night's route. */
export const waits=[['procession',0],['curtain',2],['organ',1],['cathedral',3],['pool',2],['valley',2],['citadel',1],['spores',1],['park',2],['gorge',2],['pyramids',2],['temple',3],['villa',2],['villa',3],['masks',2],['terrace',2],['terrace',3]]
export const enter=async({page,route,wait},room,stage,{answers={},known=['pulse','rise','slow','cord','turn','strip','ride','notes'],recalls}={})=>{
  const i=route.indexOf(room)
  await ticket(page,i-1,4)
  await page.evaluate(([known,answers])=>{Object.assign(audit.story.data,{known,answers});audit.story.save()},[known,answers])
  if(!await page.evaluate(()=>document.body.classList.contains('entered')))await page.click('#story')
  else await page.evaluate(id=>audit.travel(id),route[i-1])
  await wait(400);await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.listeners.present,route[i-1],{timeout:60000});await wait(700)
  await page.evaluate(()=>{const s=audit.story,L=s.listeners;if(window.__P)return
    const f=v=>+(+v).toFixed(2),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));window.__w=[]
    window.__P=()=>{const a=L.small?.position,e=audit.engine,p=e.camera.position;return {t:+(performance.now()/1000).toFixed(2),room:e.world.id,age:f(s.age),...a?{d3:f(Math.hypot(a.x-p.x,a.y-(p.y+e.flight.seat-1.67),a.z-p.z)),lift:f(a.y-e.world.floor(a.x,a.z)),fr:L.framed,br:!!L.breasted,face:f(Math.abs(wrap(Math.atan2(p.x-a.x,p.z-a.z)-L.flight.yaw-L.flight.ahead))),v:f(L.flight.speed),rel:f(Math.hypot(L.pace.x-L.way.x*L.speed,L.pace.y-L.way.y*L.speed)),a:[f(a.x),f(a.y),f(a.z)]}:{},speed:f(L.speed),do:L.doing,due:L.due,sp:L.speaking,spot:L.spot?[f(L.spot.x),f(L.spot.y)]:L.spot===null?'null':'-',bar:L.barred.length,vain:f(L.vain),stk:f(L.stuck),stage:s.data.stage,alt:f(e.world.altitude),p:[f(p.x),f(p.y),f(p.z)],pitch:f(e.pitch)}}
    const w=()=>window.__w
    for(const k of ['say','ask']){const o=s.slate[k].bind(s.slate);s.slate[k]=(t,...r)=>{if(t)w().push({SENT:t,...window.__P()});return o(t,...r)}}
    const v=s.slate.voice;s.slate.voice=(t,n)=>{w().push({UP:t,...window.__P()});return v(t,n)}
    const u=L.update.bind(L);let last=0;L.update=(dt,p)=>{u(dt,p);const n=performance.now();if(n-last>95){last=n;w().push(window.__P())}}})
  await page.evaluate(([room,stage,answers,recalls])=>{const s=audit.story;window.__w=[]
    window.__stage=[room,stage];if(!window.__on){window.__on=1;const l=s.loaded.bind(s);s.loaded=()=>{const r=l();const [id,st]=window.__stage;if(s.w?.id===id){s.data.stage=st;s.scene.enter();window.__set?.()}return r}}
    window.__set=()=>{Object.assign(s.data,{answers,recalls:recalls??[]})}
    audit.travel(room)},[room,stage,answers,recalls])
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.ways,room,{timeout:60000,polling:16})
}
export const rows=page=>page.evaluate(()=>window.__w)
export const upTo=async(page,wait,n,seconds,each)=>{const t=Date.now();while(Date.now()-t<seconds*1000){if(each)await each();await wait(80);if(await page.evaluate(n=>window.__w.filter(r=>r.UP).length>=n,n))return true}return false}
