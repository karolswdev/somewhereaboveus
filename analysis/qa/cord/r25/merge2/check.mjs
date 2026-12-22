// Every new thing, on the merge: does it load, is any stand-in left, what does the pulse cost. node check.mjs <out dir> [room...]   FREE=1: no frame limit (what a frame costs)
import {open,go,face,shot} from './lib.mjs'
import {writeFileSync,mkdirSync} from 'node:fs'
const all='mall emerge sanctum arcade lobby suite wardrobe procession curtain organ cathedral pool gallery valley citadel gorge pyramids forest temple canal villa cloud spires masks terrace'.split(' ')
const [out,...some]=process.argv.slice(2),rooms=some.length?some:all,rows=[];mkdirSync(out,{recursive:true})
const {browser,page,errors,wait}=await open({free:!!process.env.FREE})
page.on('requestfailed',r=>errors.push('failed '+r.url()));page.on('response',r=>r.status()>399&&errors.push(r.status()+' '+r.url()))
for(const id of rooms){
  const n=errors.length
  await go(page,id);await page.evaluate(()=>{audit.story.data.stage=9;clearInterval(window.alone);window.alone=setInterval(()=>{const a=audit.story.listeners.small;if(a)a.visible=false},4)});await wait(3500)
  const at=await face(page,{});await wait(1500)
  const row=await page.evaluate(()=>{const g=audit.story.object.group;let tris=0,meshes=0;g.traverse(o=>{if(o.isMesh){meshes++;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});g.updateMatrixWorld(true)
    const frames=ms=>new Promise(ok=>{const f=[];let last=performance.now(),from=last;const t=()=>{const n=performance.now();f.push(n-last);last=n;n-from<ms?requestAnimationFrame(t):ok(f)};requestAnimationFrame(t)})
    window.frames=frames;return {tris:Math.round(tris),meshes,model:g.children.some(c=>c.type==='Group'),standins:g.children.filter(c=>c.isMesh).length}})
  const cost=await page.evaluate(async()=>{const mid=f=>[...f].sort((a,b)=>a-b)[f.length>>1],r=x=>+x.toFixed(1),before=await window.frames(1500);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE',key:'e',bubbles:true}));dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE',key:'e',bubbles:true}))
    const during=await window.frames(2300),level=audit.story.strip.level;return {level,plain:r(mid(before)),plainMax:r(Math.max(...before)),pulse:r(mid(during)),pulseMax:r(Math.max(...during)),over25:during.filter(x=>x>25).length}})
  const local=await page.evaluate(p=>audit.story.object.group.worldToLocal(audit.engine.camera.position.clone().set(...p)).toArray().map(v=>+v.toFixed(2)),at.p)
  await page.evaluate(()=>audit.story.strip.hold(1));await wait(1300);await shot(page,`${out}/${id}.jpg`);await page.evaluate(()=>audit.story.strip.hold(0))
  Object.assign(row,cost,{id,local,mid:at.mid.map(v=>+v.toFixed(1)),size:at.size.map(v=>+v.toFixed(1)),errors:[...new Set(errors.slice(n))].slice(0,3)});rows.push(row);console.log(JSON.stringify(row))
}
writeFileSync(`${out}/check.json`,JSON.stringify(rows,null,1));await browser.close()
