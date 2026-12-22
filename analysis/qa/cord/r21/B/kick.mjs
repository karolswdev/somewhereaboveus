// r21 stream B, B5: the first pulse of the night sends one bright bead down the cord to the arch, over about 2 s.
// Fired through the real path: a first night in the Skymall (the pulse not yet known), one press of E.
//   node analysis/qa/cord/r21/B/kick.mjs   (Vite on 5922)
import {mkdirSync,writeFileSync} from 'node:fs'
import {open} from './lib.mjs'
const dir='analysis/qa/cord/r21/B/kick';mkdirSync(dir,{recursive:true})
const o=await open(),{page,wait,look,back,tele,enter,follow}=o
await enter('mall',['cord']);await wait(2500)
await follow(3);await wait(1200)
await look(await back(),-.22);await wait(500)
const before=await page.evaluate(()=>audit.story.thread.drape.strand.u.kick.value.toArray())
await page.keyboard.press('KeyE')
const t0=Date.now(),frames=[]
for(let i=0;i<10;i++){await page.screenshot({path:`${dir}/bead-${String(i).padStart(2,'0')}.jpg`,quality:85});frames.push(Date.now()-t0);await wait(170)}
const layers=await page.evaluate(()=>{const t=audit.story.thread,w=audit.engine.world;return {cord:t.mesh.layers.mask,eye:audit.engine.camera.layers.mask,mirror:w.mirror?w.mirror.camera.layers.mask:null,
  mirrorSeesCord:w.mirror?t.mesh.layers.test(w.mirror.camera.layers):null,eyeSeesCord:t.mesh.layers.test(audit.engine.camera.layers)}})
const after=await page.evaluate(()=>({kick:audit.story.thread.drape.strand.u.kick.value.toArray(),tm:audit.story.thread.drape.strand.u.tm.value,known:audit.story.data.known}))
writeFileSync(`${dir}/log.json`,JSON.stringify({before,after,frames,F6layers:layers},null,1))
console.log(JSON.stringify({before,after,layers}))
console.log(o.errors.length?'ERRORS '+o.errors.join(' | '):'no errors')
await o.browser.close()
