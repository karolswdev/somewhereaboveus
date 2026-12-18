import {inspect} from './browser.mjs'
import fs from 'node:fs'
await inspect('controls',5436,async({root,check,log,page,base})=>{
 const desk=await page()
 log.layouts=[]
 for(const width of [1280,390]){
   const p=width===1280?desk:await page(390,844,true)
   await p.addInitScript(()=>{
     window.pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
     Object.defineProperty(navigator,'getGamepads',{value:()=>[pad]})
   })
   await p.goto(base+'?scene=valley&audit&keep=1')
   await p.click('#enter')
   await p.waitForTimeout(740)
   if(width===390)await p.tap('#help')
   else await p.keyboard.press('/')
   await p.waitForSelector('#controls[open]')
   await p.waitForTimeout(150)
   await p.screenshot({path:root+'controls-'+width+'.jpg',quality:98})
   const info=await p.evaluate(()=>{
     const el=document.getElementById('controls'),r=el.getBoundingClientRect()
     return {width:innerWidth,height:innerHeight,x:r.x,y:r.y,w:r.width,h:r.height,
       overflow:[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight],
       header:r.top-document.querySelector('#volume').getBoundingClientRect().bottom,
       footer:document.querySelector('#fx').getBoundingClientRect().top-r.bottom}
   })
   log.layouts.push(info)
   console.log(info)
   check(width+' controls fit',info.overflow.every(i=>i<=1)&&info.y>0)
   await p.click('#controls .dismiss')
   if(width===390)await p.close()
 }
 const p=desk
 await p.evaluate(()=>{
   window.trace=[]
   function tick(t){
     const e=audit.engine,w=e.world
     trace.push({t,tm:w.u.tm.value,rate:w.timeScale,fov:e.camera.fov,speed:e.velocity.length(),alt:w.altitude,cross:e.deck.film.u.crossing.value,id:w.id})
     requestAnimationFrame(tick)
   }
   requestAnimationFrame(tick)
 })
 await p.keyboard.press('t')
 await p.waitForTimeout(1280)
 await p.keyboard.down('w')
 await p.waitForTimeout(580)
 await p.keyboard.up('w')
 await p.keyboard.press('t')
 await p.waitForTimeout(1390)
 const rates=await p.evaluate(()=>trace)
 const slow=rates.filter(x=>x.rate===.35)
 log.slow=slow.length?(slow.at(-1).tm-slow[0].tm)*1000/(slow.at(-1).t-slow[0].t):0
 check('Slow motion clock and real-time walk',Math.abs(log.slow-.35)<.03&&slow.some(x=>x.speed>3.4)&&rates.at(-1).rate===1&&rates.some(x=>x.rate>.53&&x.rate<.73))
 await p.evaluate(()=>{
   const c=audit.engine.renderer.domElement,encode=c.toBlob.bind(c)
   c.toBlob=(callback,...args)=>{window.stillRef=c.toDataURL();encode(callback,...args)}
 })
 const fov=()=>p.evaluate(()=>audit.engine.camera.fov)
 const move=()=>p.evaluate(()=>{
   const e=audit.engine,prev=e.yaw,canvas=e.renderer.domElement
   canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:480,clientY:300,pointerId:1}))
   return Math.abs(e.yaw-prev)
 })
 await p.mouse.move(380,300)
 await p.mouse.down()
 const wide=await move()
 await p.mouse.up()
 await p.keyboard.down('z')
 await p.waitForTimeout(1390)
 check('Z holds at 24 degrees',await fov()===24)
 const download=p.waitForEvent('download')
 await p.keyboard.press('p')
 const file=await download
 await file.saveAs(root+'telephoto.png')
 check('Clean telephoto composer PNG',fs.readFileSync(root+'telephoto.png').equals(Buffer.from(await p.evaluate(()=>stillRef.split(',')[1]),'base64'))&&fs.statSync(root+'telephoto.png').size>100000)
 await p.keyboard.up('z')
 await p.waitForTimeout(1460)
 check('Native lens restored',await fov()===51)
 await p.mouse.move(380,300)
 await p.mouse.down({button:'right'})
 await p.waitForTimeout(1420)
 const tight=await move()
 log.look={wide,tight}
 check('Right-click lens, scaled look and menu suppressed',await fov()===24&&tight<wide*.58&&tight>wide*.37&&await p.evaluate(()=>!document.querySelector('canvas').dispatchEvent(new MouseEvent('contextmenu',{cancelable:true}))))
 await p.mouse.up({button:'right'})
 await p.waitForTimeout(1330)
 check('Right-click released',await fov()===51)
 const pad=async (i,ms=120)=>{
   await p.evaluate(i=>window.pad.buttons[i].pressed=true,i)
   await p.waitForTimeout(ms)
   await p.evaluate(i=>window.pad.buttons[i].pressed=false,i)
   await p.waitForTimeout(100)
 }
 await pad(4,1100)
 check('LB toggles and raises',await p.evaluate(()=>audit.engine.flight.active&&audit.engine.world.altitude>1.5))
 await pad(2)
 check('X resonance',await p.evaluate(()=>audit.engine.world.resonance.start>0))
 await pad(5)
 check('RB releases',await p.evaluate(()=>!audit.engine.flight.active))
 await p.keyboard.press('l')
 await p.waitForTimeout(730)
 await p.keyboard.down('Control')
 await p.waitForTimeout(820)
 await p.keyboard.up('Control')
 check('Control lowers the visitor',await p.evaluate(()=>audit.engine.world.altitude<.95))
 await p.keyboard.press('c')
 check('Drift releases levitation',await p.evaluate(()=>audit.drift&&!audit.engine.flight.active))
 await p.keyboard.press('c')
 await p.waitForFunction(()=>!audit.target)
 await p.keyboard.press('l')
 for(const [key,dir] of [[']','next'],['[','prev']]){
   const goal=await p.evaluate(dir=>audit.engine.world[dir],dir)
   await p.keyboard.press(key)
   await p.waitForFunction(goal=>!audit.target&&audit.engine.world.id===goal,goal)
   check(dir+' realm, exit float and URL',!await p.evaluate(()=>audit.engine.flight.active)&&p.url().includes('scene='+goal))
 }
 log.trace=await p.evaluate(()=>trace)
 check('Optical crossings visible',log.trace.filter(t=>t.cross>.85).length>4)
})
