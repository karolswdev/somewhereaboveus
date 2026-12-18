import {inspect} from './browser.mjs'
await inspect('ascent',5491,async({root,page,check,log,base})=>{
 const p=await page()
 p.setDefaultTimeout(15500)
 const key=k=>p.keyboard.press(k)
 const snap=name=>p.screenshot({path:root+name+'.jpg',quality:97})
 const until=t=>p.waitForFunction(t=>audit.engine.arc.elapsed>=t,t)
 await p.goto(base+'?scene=emerge&audit')
 await p.waitForFunction(()=>window.audit)
 await key('h')
 check('Opening intertitle can be suppressed',await p.evaluate(()=>getComputedStyle(document.querySelector('.eyebrow em')).display==='none'))
 await key('h')
 await p.click('#enter')
 await key('m');await key('Escape')
 await key('h')
 await p.waitForTimeout(720)
 await p.evaluate(()=>{
   const e=audit.engine
   window.framesLog=[]
   window.sample=()=>{
     const w=e.world,a=e.arc,u=e.deck.film.u
     return {id:w.id,clock:performance.now(),active:a.active,t:a.elapsed,weight:w.ascendancy,speed:w.timeScale,
       dissolve:u.dissolve.value,h:w.attunement,echo:u.echo.value,xyz:e.camera.position.toArray(),
       q:e.camera.quaternion.toArray(),fly:e.flight.active,words:a.whisper}
   }
   function tick(){framesLog.push(sample());requestAnimationFrame(tick)}
   tick()
 })
 const state=()=>p.evaluate(()=>sample())
 const walk=async()=>{
   await p.keyboard.down('w')
   await p.waitForFunction(()=>audit.engine.camera.position.z<.46)
   await p.keyboard.up('w')
 }
 await snap('entry')
 await walk()
 await p.waitForTimeout(430)
 log.stand=await state()
 console.log(log.stand)
 check('Walked into ceremonial current',Math.hypot(log.stand.xyz[0],log.stand.xyz[2])<1&&log.stand.xyz[1]>1.69)
 await snap('00')
 await key('e')
 log.stills=[]
 for(const t of [1.32,2.4,3.35,4.36,5.15,5.76,6.48,7.23,8,8.85,9.58]){
    await until(t)
    log.stills.push(await state())
    await snap(String(log.stills.length).padStart(2,'0'))
 }
 await p.waitForTimeout(460)
 log.end=await state()
 const frames=await p.evaluate(()=>framesLog.filter(s=>s.active))
 log.telemetry=frames
 const dt=log.end.clock-frames[0].clock
 check('Rise and dilation',frames.some(s=>s.xyz[1]>17&&s.id==='emerge'&&s.speed<=.402)&&frames[0].speed===1)
 check('Sustained optical overlap',frames.filter(s=>s.dissolve>.02&&s.dissolve<.98).length>70)
 check('Arrived hovering in normal time',dt>=9500&&dt<11300&&log.end.id==='disc'&&log.end.fly&&!log.end.active&&log.end.speed>.99&&log.end.dissolve===0)
 await p.keyboard.down('d');await p.waitForTimeout(560);await p.keyboard.up('d')
 log.strafe=await state()
 check('Movement restored',log.strafe.xyz[0]-log.end.xyz[0]>1)
 await snap('12')
 await key('e')
 await until(.48)
 check('High Disc E', (await state()).active)
 await key('w')
 await p.waitForTimeout(710)
 check('Walking cancels',!(await state()).active)
 await p.evaluate(()=>audit.load('ritual'))
 await p.waitForTimeout(400)
 await key('l');await p.keyboard.down('Space');await p.waitForTimeout(1540);await p.keyboard.up('Space')
 await walk()
 await until(1.46)
 log.anoint=await state()
 check('Anointing auto lift',log.anoint.active&&log.anoint.id==='ritual')
 await snap('anoint')
 await key('Escape')
 await p.waitForTimeout(960)
 log.out=await state()
 check('Escape holds in torrent',!log.out.active&&log.out.fly&&log.out.weight===0)
 await p.evaluate(()=>audit.load('emerge'))
 await p.waitForTimeout(500)
 log.reception=await p.evaluate(()=>{
    const e=audit.engine,w=e.world,a=e.arc,v=w.presence
    const pilgrim=w.actors.find(p=>p.children[0]?.userData.motion&&!p.userData.walking)
    const m=pilgrim.children[0].userData.motion
    const visit=(t)=>{
      v.active=true;v.speed=0
      v.position.copy(pilgrim.position);v.position.y+=1.55;v.position.x+=.7
      for(let j=1;j<=240;j++)w.gaits.forEach(g=>g(t+j/60))
      return {attunement:w.attunement,bow:m.x,turn:m.y,echo:a.echo}
    }
    const before=visit(20)
    let peak=0
    for(let i=0;i<165*60;i++){
      a.listen(w,1/60,false,false,false)
      peak=Math.max(peak,a.echo)
    }
    return {before,after:visit(24),peak}
 })
 console.log(log.reception)
 check('Stillness deepens bow and awakens echoes',log.reception.after.bow-log.reception.before.bow>.045&&log.reception.peak>.65)
 await p.waitForFunction(()=>sample().echo>.53)
 await snap('echo')
 await walk()
 await key('h')
 await key('l')
 await until(2.22)
 log.levitate=await state()
 check('L and once-only intertitle',log.levitate.active&&log.levitate.words>.95)
 await snap('whisper')
 await key('h')
 check('Instant H suppression',await p.evaluate(()=>getComputedStyle(document.querySelector('#whisper')).display==='none'))
 await until(6.11)
 await key('Escape')
 await p.waitForTimeout(960)
 log.interrupted=await state()
 check('Escape releases the exposure after the peak',!log.interrupted.active&&log.interrupted.dissolve===0&&log.interrupted.fly)
 await key('e');await until(2.21)
 check('Whisper did not recur',(await state()).words===0)
 await key('Escape')
 check('GL clean',await p.evaluate(()=>!audit.engine.renderer.getContext().getError()))
})
