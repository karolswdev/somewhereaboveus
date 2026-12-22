// Item 5 (the listeners' half): the Processional Way's teaching, played as the round-21 night plays it (r21/playthrough
// cord-night.mjs `procession`: line, a pulse, "again.", the leak, the yes asked and one pulse, the no asked and one
// pulse, then its two turns away), from a visitor who stands where they came in. Every frame from the yes being asked
// to the end of the second turn: how far the small one is, whether it moved, and the nearest resident (from its middle)
// to the line from the visitor to it. Reuses r21/A/lib.mjs.
//   SKY_URL=http://localhost:5942 node analysis/qa/cord/r22/L/teach.mjs
import {open,ticket,logger,save} from '../../r21/A/lib.mjs'
import {writeFileSync} from 'node:fs'
const dir=process.env.OUT||'analysis/qa/cord/r22/L/teach'
const {browser,page,errors,shot,wait}=await open(dir,{width:1280,height:720})
await ticket(page,7,0)
await page.evaluate(()=>{const s=audit.story;s.data.known=['pulse','cord','strip'];s.save()})
await page.click('#story')
await page.waitForFunction(()=>audit.engine.world.id==='procession'&&!audit.target&&audit.story.listeners.present,null,{timeout:60000})
await logger(page,{c1:false})
await page.evaluate(()=>{
  const s=audit.story,L=s.listeners,rows=window.__teach=[]
  const tick=()=>{requestAnimationFrame(tick)
    const a=L.small?.position,p=audit.engine.camera.position;if(!a)return
    const words=[...document.querySelectorAll('#cord .ask.on,#cord .line.on')].map(n=>n.textContent).join('|')
    const lx=a.x-p.x,lz=a.z-p.z,l2=lx*lx+lz*lz
    let near=99,who=null
    for(const h of L.hoods){const b=h.actor;if(b===L.small||!b.visible)continue
      const u=((b.position.x-p.x)*lx+(b.position.z-p.z)*lz)/l2;if(u<.08||u>1.3)continue
      const d=Math.hypot(p.x+lx*Math.min(u,1)-b.position.x,p.z+lz*Math.min(u,1)-b.position.z);if(d<near){near=d;who=b.name||'resident'}}
    rows.push({t:+s.clock.toFixed(2),age:+s.age.toFixed(2),stage:s.data.stage,asking:s.scene.asking,words,gap:+Math.hypot(lx,lz).toFixed(2),pos:[+a.x.toFixed(2),+a.z.toFixed(2)],near:+near.toFixed(2),who,framed:L.framed,doing:L.doing,yaw:+L.child.yaw.toFixed(2)})
  };tick()
})
const said=()=>page.evaluate(()=>[...document.querySelectorAll('#cord .line.on,#cord .ask.on')].map(n=>n.textContent).join('|'))
const until=async(re,s=40)=>{for(let i=0;i<s*5;i++){const w=await said();if(re.test(w))return w;await wait(200)}return ''}
const pulse=()=>page.keyboard.press('KeyE')
await until(/still have yours/)
await wait(2500);await pulse()
await until(/again/);await wait(3000);await pulse()
await until(/see the gold/);await wait(1400);await shot('yes-asked');await pulse();await wait(2200);await shot('yes-its-head-dips')
await until(/raining/);await wait(1300);await shot('no-asked');await pulse()
for(let k=0;k<26;k++){await wait(200);if(k===10)await shot('no-turned-away-once');if(k===21)await shot('no-turned-away-again')}
const rows=await page.evaluate(()=>window.__teach)
await save(page,dir,errors)
// From the yes being asked to the end of the second turn away.
const from=rows.findIndex(r=>/see the gold/.test(r.words)),beat=rows.slice(from)
const moved=beat.reduce((m,r)=>Math.max(m,Math.hypot(r.pos[0]-beat[0].pos[0],r.pos[1]-beat[0].pos[1])),0)
const noFrom=rows.findIndex(r=>/raining/.test(r.words)),no=rows.slice(noFrom)
const noMoved=no.reduce((m,r)=>Math.max(m,Math.hypot(r.pos[0]-no[0].pos[0],r.pos[1]-no[0].pos[1])),0)
const sum={frames:beat.length,yesAskedAge:rows[from]?.age,noAskedAge:rows[noFrom]?.age,
  gapRange:[Math.min(...beat.map(r=>r.gap)),Math.max(...beat.map(r=>r.gap))],noGapRange:[Math.min(...no.map(r=>r.gap)),Math.max(...no.map(r=>r.gap))],
  nearestResidentToSightline:Math.min(...beat.map(r=>r.near)),noNearest:Math.min(...no.map(r=>r.near)),framedShare:+(beat.filter(r=>r.framed).length/beat.length).toFixed(3),
  movedDuringTeaching:+moved.toFixed(2),movedDuringNo:+noMoved.toFixed(2),errors:errors.length}
writeFileSync(dir+'/teach.json',JSON.stringify({sum,rows},null,0))
console.log(JSON.stringify(sum))
await browser.close()
