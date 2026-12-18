import {inspect} from './browser.mjs'
await inspect('response',5438,async({root,page,check,base,log})=>{
 const p=await page()
 await p.goto(base+'?scene=valley&audit')
 await p.click('#enter')
 await p.keyboard.press('h')
 await p.waitForTimeout(730)
 await p.evaluate(()=>{
   window.calls=[]
   const a=audit.audio,original=a.play.bind(a)
   a.play=(kind,pt,value)=>{calls.push({kind,pt:[pt.x,pt.y,pt.z],value,t:a.ctx.currentTime});original(kind,pt,value)}
 })
 const place=async(id,x,z,yaw=0,pitch=0)=>{
   await p.evaluate(({id,x,z,yaw,pitch})=>{
     audit.load(id)
     const e=audit.engine
     e.camera.position.set(x,e.world.floor(x,z)+1.67,z)
     e.yaw=yaw;e.pitch=pitch;calls.length=0
   },{id,x,z,yaw,pitch})
   await p.waitForTimeout(420)
 }
 const snap=async name=>p.screenshot({path:root+name+'.jpg',quality:98})
 const wait=ms=>p.waitForTimeout(ms)
 await place('valley',-4.81,8.35,.97,-.11)
 const bow=()=>p.evaluate(()=>audit.engine.world.actors.filter(a=>!a.userData.walking).map(a=>a.children[0].userData.motion.x*180/Math.PI))
 log.bow=[await bow()]
 await snap('hood-0')
 await p.keyboard.press('e')
 await wait(240)
 await p.keyboard.press('e')
 log.bow.push(await bow())
 await snap('hood-1')
 await wait(360)
 log.bow.push(await bow())
 await snap('hood-2')
 await wait(920)
 log.bow.push(await bow())
 await snap('hood-3')
 console.log(log.bow)
 check('Hood nod, recovery and cooldown',Math.max(...log.bow[2])>10&&Math.max(...log.bow[2])<15&&Math.max(...log.bow[3])<.2&&await p.evaluate(()=>calls.filter(c=>c.kind==='resonance').length===1))
 log.spires=[]
 for(const [id,x,z,pitch] of [['ritual',0,7.8,.12],['organ',0,11,.51],['pyramids',1,-5,.37],['temple',0,6,.37]]){
   await place(id,x,z,0,pitch)
   await snap(id+'-still')
   await p.keyboard.press('e')
   await wait(180)
   const early=await p.evaluate(()=>audit.engine.world.scene.children.filter(c=>c.material?.uniforms?.swelling&&c.visible).length)
   await wait(740)
   const result=await p.evaluate(()=>({calls,lit:audit.engine.world.scene.children.filter(c=>c.material?.uniforms?.swelling&&c.visible).map(c=>c.material.uniforms.swelling.value)}))
   log.spires.push({id,early,...result})
   check(id+' delayed rims and answering tones',!early&&result.lit.some(u=>u>.48)&&result.calls.some(c=>c.kind==='monolith'))
   await snap(id+'-answer')
 }
 await place('wardrobe',.26,9,-.85,-.37)
 await snap('wardrobe-0')
 await p.keyboard.press('e')
 await wait(770)
 await snap('wardrobe-1')
 log.cloth=await p.evaluate(()=>Math.max(...audit.engine.world.scene.children.map(n=>n.userData.motion?.length()||0)))
 check('Still visitor stirs vestments',log.cloth>.026)
 await place('pool',.46,6.8,0,-.55)
 await snap('wave-0')
 await p.keyboard.press('e')
 for(let i=1;i<=3;i++){
   await wait(i===1?410:480)
   await snap('wave-'+i)
 }
 log.wave=await p.evaluate(()=>audit.engine.world.wakes.uniforms.song.value.toArray())
 check('Water song origin',log.wave[0]===.46&&log.wave[1]===6.8&&log.wave[3])
 await place('bubbles',.08,11,Math.PI,-.48)
 await snap('buds-0')
 await p.keyboard.down('s')
 await wait(950)
 await p.keyboard.up('s')
 log.buds=[]
 for(let i=1;i<=3;i++){
   await wait(i===1?70:540)
   await snap('buds-'+i)
   log.buds.push(await p.evaluate(()=>audit.engine.world.scene.children.filter(o=>o.name==='Wake bubble'&&o.visible).map(n=>n.position.toArray())))
 }
 check('New bubbles rise from the wake',log.buds[0].length>=4&&log.buds[2][0][1]>log.buds[0][0][1]+.3)
 log.steps=[]
 for(const [id,x,z] of [['mall',.3,17],['cathedral',.6,15],['lobby',-2,10.7],['procession',.31,16],['curtain',.07,8]]){
   await place(id,x,z,Math.PI,-.64)
   await p.keyboard.down('s')
   await wait(1150)
   await p.keyboard.up('s')
   await wait(140)
   await snap(id+'-trail')
   const count=await p.evaluate(()=>{const u=audit.engine.world.u;return u.traces.value.filter(t=>u.tm.value-t.z<3.2).length})
   log.steps.push({id,count})
   check(id+' floor traces',count>=3)
 }
 await wait(3160)
 await snap('curtain-faded')
 check('Afterglow expires',await p.evaluate(()=>{const u=audit.engine.world.u;return u.tm.value-u.lastPrint.value>3.2}))
})
