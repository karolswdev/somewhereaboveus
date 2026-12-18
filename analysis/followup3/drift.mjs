import {chromium} from 'playwright'
import {createServer} from 'vite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const dir='analysis/followup3/drift/'
fs.mkdirSync(dir,{recursive:true})
const server=await createServer({server:{host:'127.0.0.1',port:5307,hmr:false},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome'})
const log={issues:[],checks:[],frames:[]}
try{
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',err=>log.issues.push(err.message))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))log.issues.push(m.text())})
 const check=(name,ok)=>{console.log(name,ok);assert.ok(ok,name);log.checks.push(name)}
 const snap=async(name)=>{
   const state=await p.evaluate(()=>{
     const style=getComputedStyle(document.querySelector('main'))
     const e=audit.engine
     return {drift:audit.drift,quiet:document.body.classList.contains('drift-quiet'),opacity:+style.opacity,duration:style.transitionDuration,
      interactive:getComputedStyle(document.querySelector('#drift')).pointerEvents,position:e.camera.position.toArray(),distance:e.distance,
      ms:performance.now()-window.start}
   })
   log.frames.push({name,...state})
   await p.screenshot({path:dir+name+'.jpg',quality:96})
   return state
 }
 await p.goto(server.resolvedUrls.local[0]+'?audit')
 await p.waitForFunction(()=>window.audit)
 check('Default three minutes',await p.evaluate(()=>audit.idleMs===180000))
 await p.evaluate(()=>audit.idleMs=430)
 await p.waitForTimeout(565)
 check('Cover prevents idle',await p.evaluate(()=>!audit.drift))
 await p.click('#enter')
 await p.keyboard.press('f')
 await p.waitForTimeout(625)
 check('Deck prevents idle',await p.evaluate(()=>!audit.drift))
 await p.keyboard.press('Escape')
 await p.keyboard.press('m')
 await p.waitForTimeout(540)
 check('Atlas prevents idle',await p.evaluate(()=>!audit.drift))
 await p.keyboard.press('Escape')
 await p.evaluate(()=>{
   const e=audit.engine
   e.camera.position.set(-1.45,1.67,7.2)
   e.yaw=.59;e.pitch=.07
   window.room=e.world
   window.start=performance.now()
   window.trace=[]
   let q=e.camera.quaternion.clone(),pos=e.camera.position.clone()
   function track(){
     const c=e.camera
     trace.push({t:performance.now()-start,active:audit.drift,dist:e.distance,step:c.position.distanceTo(pos),
       arc:c.quaternion.angleTo(q),flash:e.deck.film.u.crossing.value,load:audit.target||room!==e.world})
     pos.copy(c.position);q.copy(c.quaternion)
     if(!audit.drift||e.join)requestAnimationFrame(track)
   }
   requestAnimationFrame(track)
 })
 await p.waitForTimeout(130)
 await snap('mid-room')
 await p.mouse.wheel(0,40)
 await p.evaluate(()=>{window.start=performance.now();trace.length=0})
 await p.waitForFunction(()=>audit.drift)
 await p.evaluate(()=>audit.idleMs=180000)
 await p.waitForTimeout(480)
 await snap('joining')
 await p.waitForFunction(()=>!audit.engine.join)
 log.trace=await p.evaluate(()=>trace)
 const active=log.trace.filter(t=>t.active)
 check('Idle threshold after wheel',active[0].t>380&&active[0].t<620)
 check('Nearest route and continuous pose',active[0].dist>9&&active.every(r=>!r.load&&!r.flash&&r.step<.39&&r.arc<.16))
 check('1.2 second join',active.at(-1).t-active[0].t>1100&&active.at(-1).t-active[0].t<1650)
 const on=await snap('joined')
 check('Grace beat',on.drift&&on.opacity===1)
 await p.waitForSelector('body.drift-quiet')
 await p.waitForTimeout(560)
 const mid=await snap('fading')
 check('Slow transition',mid.duration==='1.8s'&&mid.opacity>0&&mid.opacity<1)
 await p.waitForFunction(()=>getComputedStyle(document.querySelector('main')).opacity==='0')
 const hide=await snap('cinema')
 check('HUD hidden and inert',hide.quiet&&hide.interactive==='none')
 await p.mouse.move(438,335)
 await p.waitForTimeout(430)
 const shown=await snap('revealed')
 check('Mouse restores HUD and retains Drift',shown.drift&&shown.opacity===1&&shown.duration==='0.35s'&&shown.interactive==='auto')
 await p.waitForSelector('body.drift-quiet')
 const again=await snap('fading-again')
 check('Three and a half seconds after passive input',again.ms-shown.ms>2750&&again.ms-shown.ms<3500)
 await p.waitForFunction(()=>getComputedStyle(document.querySelector('main')).opacity==='0')
 await p.keyboard.press('k')
 await p.waitForTimeout(460)
 const key=await snap('key')
 check('Passive key restores HUD',key.drift&&key.opacity===1&&!key.quiet)
 for(const action of ['w','ArrowLeft','c','click','m','f']){
   if(!await p.evaluate(()=>audit.drift))await p.keyboard.press('c')
   check('Manual Drift before '+action,await p.evaluate(()=>audit.drift))
   if(action==='click')await p.mouse.click(648,369)
   else await p.keyboard.press(action)
   check('Takeover '+action,await p.evaluate(()=>!audit.drift&&!audit.target&&getComputedStyle(document.querySelector('main')).opacity==='1'))
   if(['m','f'].includes(action))await p.keyboard.press('Escape')
 }
 await p.keyboard.press('c')
 const since=await p.evaluate(()=>performance.now())
 await p.waitForSelector('body.drift-quiet')
 const grace=await p.evaluate(s=>performance.now()-s,since)
 check('Manual grace '+grace,grace>=2620&&grace<3150)
 await p.waitForTimeout(1900)
 await p.mouse.click(642,322)
 await p.waitForTimeout(475)
 const exit=await snap('takeover')
 check('Canvas click from quiet',exit.opacity===1&&!exit.drift)
 check('No errors',!log.issues.length&&await p.evaluate(()=>audit.engine.renderer.getContext().getError()===0))
}finally{
 fs.writeFileSync(dir+'audit.json',JSON.stringify(log,null,2))
 await browser.close();await server.close()
}
