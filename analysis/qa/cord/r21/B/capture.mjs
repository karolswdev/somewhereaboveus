// r21 stream B: the r20 cord capture re-run on the new cord (a record of the walk), in real Story Mode.
//   node analysis/qa/cord/r21/B/capture.mjs [room ...]     (Vite on 5922: analysis/qa/cord/r21/B/serve.mjs)
// Frames go to analysis/qa/cord/r21/B/<room>/<seq>-NN.jpg, telemetry to <room>/log.json.
import {mkdirSync,writeFileSync} from 'node:fs'
import {open,drift} from './lib.mjs'

const base='analysis/qa/cord/r21/B'
const rooms=process.argv.length>2?process.argv.slice(2):['mall','lobby','cathedral','valley','canal']
const o=await open(),{page,wait,look,back,tele,enter,follow,far}=o
// Per-frame cost of the cord while the visitor moves, and the drift of a few ribbon points (the shader's own sums).
await page.evaluate(()=>{
  const t=audit.story.thread,f=t.update.bind(t)
  window.costs=[]
  t.update=(dt,w)=>{const p=audit.engine.camera.position,x=p.x,z=p.z,t0=performance.now();f(dt,w);const ms=performance.now()-t0;if(t.moved)window.costs.push(ms)}
})
const breath=()=>page.evaluate(()=>{
  const t=audit.story.thread,S=t.drape.strand,{line,mark,info}=S,tm=S.u.tm.value,n=S.cord.geometry.drawRange.count/6+1,out=[]
  for(let i=0;i<n;i+=Math.max(1,Math.floor(n/12))){
    const o=i*6,d=mark[o+1],hang=mark[o+2],key=info[o],pin=info[o+2]
    const env=Math.min(1,Math.max(0,(d-.12)/.48))*pin,lat=.6*Math.sin(key*1.26-tm*.9)+.4*Math.sin(key*1.9+tm*.7+1.7)
    const amp=(.003+(.008+.01*(.5+.5*Math.sin(key*.37+tm*.31))-.003)*hang)
    out.push({d:+d.toFixed(2),hang:+hang.toFixed(2),lateralMm:+(lat*amp*env*1000).toFixed(2),verticalMm:+(7*hang*env*Math.sin(key*.95-tm*1.1+.4)).toFixed(2)})
  }
  return {tm:+tm.toFixed(2),points:out}
})
for(const id of rooms){
  const dir=`${base}/${id}`;mkdirSync(dir,{recursive:true})
  const log=[]
  const shot=async name=>{await page.screenshot({path:`${dir}/${name}.jpg`,quality:80});log.push({name,...await tele()})}
  const seq=async(name,n,ms,step)=>{for(let i=0;i<n;i++){if(step)await step(i);await wait(ms);await shot(`${name}-${String(i).padStart(2,'0')}`)}}
  try{
    await enter(id);await wait(2500)
    await page.evaluate(()=>{window.costs=[]})
    log.push({name:'enter',...await tele()})
    await shot('00-arrive-forward')
    await follow(4)
    await shot('01-walked-forward')
    const fwd=await page.evaluate(()=>audit.engine.yaw)
    await look(fwd+1.25,-.25);await wait(200);await shot('02-edge-right')
    await look(fwd-1.25,-.25);await wait(200);await shot('03-edge-left')
    const before=await far()
    await seq('04-turn',12,120,async i=>look(fwd+Math.PI*i/11,-.1-.25*i/11))
    log.push({name:'F2-turn',...drift(before,await far())})
    const b=await back()
    await look(b+.15,-.3)
    const b0=await breath()
    await seq('05-still',8,500)
    log.push({name:'F3-breath',a:b0,b:await breath()})
    await look(b-.1,-1.1);await wait(300);await shot('06-at-feet')
    await look(b+.9,-.75);await wait(300);await shot('07-hip-side')
    await look(b+.15,-.3)
    const s0=await far(4.5)
    await page.keyboard.down('KeyA');await seq('08-strafe-a',8,110);await page.keyboard.up('KeyA')
    await page.keyboard.down('KeyD');await seq('09-strafe-d',8,110);await page.keyboard.up('KeyD')
    log.push({name:'F2-strafe',...drift(s0,await far(4.5))})
    await look(await back(),-.25)
    await page.keyboard.down('KeyS');await seq('10-backpedal',12,150);await page.keyboard.up('KeyS')
    await page.keyboard.down('KeyW')
    await seq('11-backtrack',14,160,async()=>{const y=await back();await look(y,-.2)})
    await page.keyboard.up('KeyW')
    await follow(3)
    const f2=await page.evaluate(()=>audit.engine.yaw)
    await page.keyboard.down('KeyW')
    await seq('12-walk-looking-back',10,150,async()=>look(f2+Math.PI,-.3))
    await page.keyboard.up('KeyW')
    await look(await back(),-.05);await wait(300);await shot('13-far-along')
    await page.keyboard.down('Space');await wait(1500);await page.keyboard.up('Space')
    await look(await back(),-.6);await wait(400);await shot('14-from-above')
    await wait(2500);await shot('15-after-fall')
    const costs=await page.evaluate(()=>window.costs)
    costs.sort((a,b)=>a-b)
    log.push({name:'cpu',movingFrames:costs.length,meanMs:+(costs.reduce((a,b)=>a+b,0)/Math.max(1,costs.length)).toFixed(3),p50:+(costs[costs.length>>1]??0).toFixed(3),p95:+(costs[Math.floor(costs.length*.95)]??0).toFixed(3),max:+(costs[costs.length-1]??0).toFixed(3)})
  }catch(err){o.errors.push(id+': '+err.message)}
  writeFileSync(`${dir}/log.json`,JSON.stringify(log,null,1))
  console.log(id,'frames',log.length,JSON.stringify(log.filter(l=>l.name?.startsWith('F2')||l.name==='cpu')))
}
console.log(o.errors.length?'ERRORS '+o.errors.join(' | '):'no errors')
await o.browser.close()
