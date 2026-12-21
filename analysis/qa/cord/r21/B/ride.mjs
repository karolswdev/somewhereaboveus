// r21 stream B: a ride, as the cord sees it (synthetic: the ride flag is held and the visitor carried through the air).
// A round trip back to where it was boarded lets the ride's stretch go; a one-way ride to elsewhere on the floor is laid
// along the walkable way.   node analysis/qa/cord/r21/B/ride.mjs   (Vite on 5922)
import {mkdirSync,writeFileSync} from 'node:fs'
import {open} from './lib.mjs'
const dir='analysis/qa/cord/r21/B/ride';mkdirSync(dir,{recursive:true})
const o=await open(),{page,wait,look,back,tele,enter,follow}=o
await enter('mall');await wait(2500);await follow(2);await wait(1500)
const kinds=()=>page.evaluate(()=>{const r=audit.story.thread.walk,k={};for(let i=0;i<r.n;i++)k[r.c[i].kind]=(k[r.c[i].kind]??0)+1;return {n:r.n,kinds:k,fading:r.fading.length,paid:+audit.story.thread.paid.toFixed(2)}})
// Carried round a loop in the air and set down where it began.
const carry=(pts)=>page.evaluate(async pts=>{
  const w=audit.engine.world,p=audit.engine.camera.position,rides=w.rides,adv=rides.advance.bind(rides)
  rides.active=true
  // The engine's own walk is held while the ride is running: the ride moves the visitor.
  let i=0
  rides.advance=()=>true
  await new Promise(done=>{const step=()=>{if(i>=pts.length){done();return}p.set(...pts[i++]);requestAnimationFrame(step)};step()})
  rides.active=false;rides.advance=adv
},pts)
const log=[]
log.push({name:'before',...await kinds()})
const start=await page.evaluate(()=>audit.engine.camera.position.toArray())
const loop=[];for(let i=0;i<=120;i++){const a=i/120*Math.PI*2;loop.push([start[0]+Math.sin(a)*4,start[1]+3*Math.sin(a/2),start[2]-4+Math.cos(a)*4+ (i===120?0:0)])}
loop[loop.length-1]=start
await carry(loop.map((q,i)=>i===0?start:q))
log.push({name:'during-loop-end',...await kinds()})
await wait(200);await page.screenshot({path:`${dir}/a-roundtrip.jpg`,quality:80})
await wait(800)
log.push({name:'after-roundtrip',...await kinds()})
// One way: carried through the air and set down 10 m off on the floor.
const to=[start[0]+0,start[1],start[2]-10]
const one=[];for(let i=0;i<=80;i++){const t=i/80;one.push([start[0]+Math.sin(t*Math.PI)*3,start[1]+2*Math.sin(t*Math.PI),start[2]-10*t])}
await carry(one)
log.push({name:'after-oneway',...await kinds()})
await wait(1000)
await look(await back(),-.35);await wait(300);await page.screenshot({path:`${dir}/b-oneway-back.jpg`,quality:80})
log.push({name:'settled',...await kinds()})
writeFileSync(`${dir}/log.json`,JSON.stringify(log,null,1))
console.log(JSON.stringify(log))
console.log(o.errors.length?'ERRORS '+o.errors.join(' | '):'no errors')
await o.browser.close()
