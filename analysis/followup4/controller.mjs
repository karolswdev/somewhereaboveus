import {inspect} from './browser.mjs'
await inspect('controller',5409,async({root,check,log,page,base})=>{
 const p=await page(1152,648)
 // A gamepad shim with standard mapping. Leave event handlers and animation loop untouched.
 await p.addInitScript(()=>{
   window.pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}
   Object.defineProperty(navigator,'getGamepads',{value:()=>[null,pad]})
 })
 await p.goto(base+'?audit')
 await p.waitForFunction(()=>window.audit)
 const input=async(axes=[],keys=[],ms=110)=>{
   await p.evaluate(({axes,keys})=>{
     pad.axes=axes
     pad.buttons.forEach((b,i)=>{b.pressed=keys.includes(i);b.value=Number(b.pressed)})
   },{axes,keys})
   await p.waitForTimeout(ms)
 }
 const tap=async i=>{await input([],[i]);await input()}
 await tap(0)
 check('A enters',await p.evaluate(()=>document.body.classList.contains('entered')))
 await p.mouse.click(620,330)
 await p.waitForTimeout(700)
 await tap(9)
 check('Start opens Atlas',await p.evaluate(()=>document.querySelector('#atlas').open))
 await tap(1)
 check('B dismisses',await p.evaluate(()=>!document.querySelector('dialog[open]')))
 await input([.08,.12,.1,-.09])
 check('Radial deadzone',await p.evaluate(()=>audit.engine.velocity.length()===0))
 log.speed=[]
 for(const key of [-2,-1,6,7,10]){
   await input([0,key===-2?-.575:-1],key>=0?[key]:[],430)
   const speed=await p.evaluate(()=>audit.engine.velocity.length())
   log.speed.push({key,speed})
   check('Walk speed '+key,key===-2?Math.abs(speed-1.775)<.1:key===-1?Math.abs(speed-3.55)<.1:speed>6)
   await input([],[],320)
 }
 const look=async x=>{
   const begin=await p.evaluate(()=>[audit.engine.yaw,audit.engine.world.u.tm.value])
   await input([0,0,x,0],[],320)
   const rate=await p.evaluate(([yaw,t])=>(yaw-audit.engine.yaw)/(audit.engine.world.u.tm.value-t),begin)
   await input()
   return rate
 }
 log.look=[await look(.575),await look(1)]
 check('Quadratic look',Math.abs(log.look[0]/log.look[1]-.25)<.08)
 await tap(3)
 check('Y toggles Drift',await p.evaluate(()=>audit.drift))
 await p.waitForSelector('body.drift-quiet')
 await input([],[6])
 check('HUD wake on controller',await p.evaluate(()=>audit.drift&&!document.body.classList.contains('drift-quiet')))
 await input([.6,0])
 check('Stick takeover',await p.evaluate(()=>!audit.drift&&audit.engine.velocity.length()>0))
 await input()
 await p.evaluate(()=>audit.idleMs=260)
 await input([],[10],470)
 check('Held controller input prevents idle',await p.evaluate(()=>!audit.drift))
 await input([],[],375)
 check('Stillness restores auto Drift',await p.evaluate(()=>audit.drift))
 await p.evaluate(()=>audit.idleMs=180000)
 await tap(3)
 await p.evaluate(()=>{
   audit.load('organ')
   const e=audit.engine
   e.camera.position.set(-5.7,1.67,10);e.yaw=0;e.pitch=-.14
   window.notes=[]
   const play=audit.audio.play.bind(audit.audio)
   audit.audio.play=(...args)=>{notes.push(args[0]);play(...args)}
 })
 await input()
 await tap(0)
 check('A plays console',await p.evaluate(()=>notes.includes('organ')))
 await p.evaluate(()=>{
   audit.load('bubbles')
   const e=audit.engine
   e.camera.position.set(.33,1.67,14)
   const orb=e.world.scene.children.find(o=>o.scale.x===.37&&o.geometry?.type==='SphereGeometry')
   e.camera.lookAt(orb.position);e.align()
 })
 await input()
 await tap(0)
 check('A pops bubble',await p.evaluate(()=>notes.includes('bubble')))
 check('GL',await p.evaluate(()=>!audit.engine.renderer.getContext().getError()))
})
