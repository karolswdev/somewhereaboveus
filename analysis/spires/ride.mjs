import {inspect} from './browser.mjs'
await inspect('ride',5582,async({root,page,check,log,base})=>{
 const p=await page(1280,720)
 p.setDefaultTimeout(28000)
 await p.goto(base+'?scene=spires&audit')
 await p.click('#enter')
 const key=k=>p.keyboard.press(k)
 const wait=t=>p.waitForTimeout(t)
 const snap=name=>p.screenshot({path:root+name+'.jpg',quality:98})
 const walk=async test=>{
    await p.keyboard.down('w')
    await p.waitForFunction(test)
    await p.keyboard.up('w')
 }
 await key('m');await key('Escape');await wait(800)
 await walk(()=>audit.engine.camera.position.z<16.96)
 await wait(340)
 check('Crest E hint',await p.locator('#destination').textContent()==='Vertigo Chute · E')
 await snap('hint')
 await key('h')
 await p.evaluate(()=>{
   window.rows=[]
   let c=audit.engine.camera,w=audit.engine.world,r=w.rides
   let prior=c.quaternion.clone(),pos=c.position.clone()
   let previous
   function frame(t){
     if(r.active||rows.length){
       const v=c.position.toArray()
       const rotation=prior.clone().invert().multiply(c.quaternion)
       const dt=18*(r.progress-(rows.at(-1)?.progress??0))
       const speed=c.position.clone().sub(pos).divideScalar(dt)
       const spin=speed.clone().set(rotation.x,rotation.y,rotation.z).multiplyScalar(Math.sign(rotation.w)*360/(Math.PI*dt))
       const scale=previous?2/(dt+previous.dt):0
       const acceleration=previous?speed.distanceTo(previous.speed)*scale:0
       const angularAcceleration=previous?spin.distanceTo(previous.spin)*scale:0
       previous={dt,speed,spin}
       rows.push({t,acceleration,angularAcceleration,x:v[0],y:v[1],z:v[2],blocked:w.blocked(...v),floor:w.floor(v[0],v[2]),
         angle:c.quaternion.angleTo(prior),step:pos.distanceTo(c.position),roll:c.rotation.z,pitch:c.rotation.x,speed:r.chute.speed,
         distance:r.chute.distance,progress:r.progress,active:r.active})
       prior.copy(c.quaternion);pos.copy(c.position)
       if(!r.active)return
     }
     requestAnimationFrame(frame)
   }
   requestAnimationFrame(frame)
 })
 await key('e')
 await p.waitForFunction(()=>audit.engine.world.rides.active)
 log.shots=[]
 for(const t of [.4,1.5,2.4,3.54,4.76,6.1,7.8,9.98,11.42,12.95,14.33,15.46,16.3,17.1,17.99]){
   await p.waitForFunction(t=>audit.engine.world.rides.progress>=t/18,t)
   log.shots.push({t:await p.evaluate(()=>audit.engine.world.rides.progress*18)})
   await snap(String(log.shots.length).padStart(2,'0'))
 }
 await wait(380)
 log.rows=await p.evaluate(()=>rows)
 const r=log.rows
 const peak=f=>Math.max(...r.map(f))
 const last=r.at(-1)
 log.ride={seconds:(last.t-r[0].t)/1000,frames:r.length,peakAcceleration:peak(f=>f.acceleration),peakAngularAcceleration:peak(f=>f.angularAcceleration),blocked:r.filter(f=>f.blocked).length,angle:peak(f=>f.angle),step:peak(f=>f.step),roll:peak(f=>Math.abs(f.roll)),speed:peak(f=>f.speed),length:last.distance,end:last}
 console.log(log.ride)
 check('Full drop and landing',!last.active&&last.y>1.5&&last.y<1.9&&log.ride.seconds>=17.78&&log.ride.seconds<20.1)
 await p.keyboard.down('d');await wait(520);await p.keyboard.up('d')
 log.strafe=await p.evaluate(()=>audit.engine.camera.position.toArray())
 check('Walking control returned at ground level',log.strafe[0]>1&&Math.abs(log.strafe[1]-1.67)<.08)
 await snap('landing')
 await key('e')
 await p.waitForFunction(()=>!audit.target&&audit.engine.camera.position.y>=41)
 check('Lift returned to arrival',await p.evaluate(()=>audit.engine.world.id==='spires'&&!audit.engine.world.rides.active))
 await key('l');await p.keyboard.down('Space')
 await p.waitForFunction(()=>audit.engine.camera.position.y>=54.99)
 await wait(420);await p.keyboard.up('Space')
 await walk(()=>audit.engine.camera.position.z< -7)
 log.flight=await p.evaluate(()=>audit.engine.camera.position.toArray())
 await snap('flight')
 check('55m flight and free movement',Math.abs(log.flight[1]-55)<.12&&log.flight[2]< -7)
 await p.evaluate(()=>audit.load('spires'))
 await wait(600)
 await walk(()=>audit.engine.world.rides.active)
 check('Walk-on launch',await p.evaluate(()=>audit.engine.world.rides.active))
 await p.evaluate(()=>audit.load('spires'))
 check('No contact with structures',log.ride.blocked===0)
 check('Continuous camera',log.ride.angle<.12&&log.ride.step<.45&&log.ride.roll>.22)
 check('No abrupt changes in eye or angular velocity',log.ride.peakAcceleration<20&&log.ride.peakAngularAcceleration<320)
 check('GL clean',await p.evaluate(()=>!audit.engine.renderer.getContext().getError()))
})
