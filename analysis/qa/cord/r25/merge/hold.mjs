// The arch, held: into each room that asks, straight along the gold and at the arch without a word, pushed at for PUSH seconds,
// then answered (ANSWER=1|2) and walked through. SPRINT=1. FILM=1. SIZE=390x844. ROOMS=.
import {open,enter,walk,pulse,rows,save,at} from './q-lib.mjs'
const [w,h]=(process.env.SIZE||'1280x720').split('x').map(Number),tag=process.env.TAG||'',dir='analysis/qa/cord/r25/merge/hold'+(tag&&'-'+tag),g=await open(dir,{width:w,height:h}),{page,wait,route}=g,out=[]
const push=+(process.env.PUSH||7),n=+(process.env.ANSWER||2),sprint=!!process.env.SPRINT
for(const room of (process.env.ROOMS||'curtain,pool,valley,park,gorge,pyramids,villa,masks,terrace').split(',')){
  await enter(g,room,{stage:0});const stop=process.env.FILM?await g.film(room):undefined
  let since=0,shots=0
  await walk(g,room,90,async()=>{const a=await at(page);if(a.left!==null&&a.left<.5){since||=Date.now();const s=(Date.now()-since)/1000;if(s>.8+shots*2.4&&shots<3){shots++;await g.shot(`${room}-${shots}`)}return s>push}return false},{sprint})
  const r=await rows(page),held=r.find(x=>x.left!==null&&x.left<.5),ask=r.filter(x=>x.ask),stuck=await at(page),still=await page.evaluate(()=>audit.engine.world.id)===room&&!!held
  await wait(300);const q0=await at(page);await pulse(g,n);const t=Date.now();let light=0
  await page.waitForFunction(()=>!audit.story.scene.holds,null,{timeout:6000}).catch(()=>{});const freed=(Date.now()-t)/1000
  await wait(350);await g.shot(`${room}-free`)
  await walk(g,room,8);await page.waitForFunction(r=>audit.engine.world.id===r&&!audit.target,route[route.indexOf(room)+1],{timeout:9000}).catch(()=>{})
  await stop?.()
  const all=await rows(page),into=await page.evaluate(()=>[audit.engine.world.id,audit.story.data.at,JSON.stringify(audit.story.data.answers)])
  const row={room,heldAt:held?.t,asked:ask.map(a=>[a.t,a.d3,a.fr,a.left]),least:Math.min(...r.map(x=>x.left??99)),still,light:Math.min(...r.map(x=>x.light??1)),freed:+freed.toFixed(2),shown:r.filter(x=>x.answer).map(x=>[x.t,x.answer]),into,framedHeld:(()=>{const k=r.filter(x=>held&&x.t>held.t+2);return k.filter(x=>x.fr).length+'/'+k.length})()}
  out.push(row);console.log(JSON.stringify(row));save(dir,room,all)
}
save(dir,'hold'+(sprint?'-sprint':''),out);console.log('errors',g.errors);await g.browser.close()
