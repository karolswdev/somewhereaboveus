// Walked straight through along the gold: what is said on the way, from where, and whether it stays in the picture for 2.5 s after.
import {open,enter,walk,rows,save} from './lib.mjs'
const dir='analysis/qa/cord/r25/Q/walks',g=await open(dir,{width:960,height:540}),{page,wait}=g,out=[]
for(const [room,stage,data] of [['citadel',1],['terrace',2],['terrace',3,{answers:{eaten:1}}],['pool',0],['valley',0],['curtain',0]]){
  if(process.env.ROOMS&&!process.env.ROOMS.split(',').includes(room+stage))continue
  await enter(g,room,{stage,...data});await page.evaluate(()=>{if(window.__fine)return;window.__fine=[];const L=audit.story.listeners,u=L.update.bind(L);L.update=(dt,p)=>{u(dt,p);const s=audit.story;window.__fine.push({t:+s.clock.toFixed(2),fr:L.framed,do:L.doing,due:L.due,sp:L.speaking,d3:+L.off.toFixed(2),up:document.querySelector('#cord .line.on,#cord .ask.on')?.textContent??'',v:+L.flight.speed.toFixed(2),p:[+p.x.toFixed(1),+p.y.toFixed(1),+p.z.toFixed(1)]})}});await page.evaluate(()=>{window.__fine.length=0})
  if(room==='citadel')await page.keyboard.press('KeyE')
  let t0=0,shot=false;await walk(g,room,45,async()=>{const k=await page.evaluate(()=>!!document.querySelector('#cord .line.on,#cord .ask.on'));if(k&&!t0)t0=Date.now();if(t0&&!shot&&Date.now()-t0>1500){shot=true;await g.shot(room+stage)}return t0&&Date.now()-t0>4500})
  const f=await page.evaluate(()=>window.__fine),i=f.findIndex(r=>r.up),aft=i<0?[]:f.slice(i).filter(r=>r.t<f[i].t+2.5)
  const row={room,stage,up:f[i]?.up,at:f[i]?.t,d3:f[i]?.d3,framed:aft.filter(r=>r.fr).length+'/'+aft.length,doing:[...new Set(aft.map(r=>r.do))].join()};out.push(row);console.log(JSON.stringify(row));save(dir,room+stage,f)
}
save(dir,'walks',out);console.log('errors',g.errors);await g.browser.close()
