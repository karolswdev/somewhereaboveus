// The Crown check: one short browser pass over the things the Crown must
// never break. Starts its own Vite on 5678, drives the real app in Chrome
// with a fresh profile and listens to the mix through an AudioWorklet.
//   node analysis/crown-check.mjs            (run `npm run build` first to
//   include the production-bundle load check; it is skipped without dist/)
import {chromium} from 'playwright'
import {createServer,preview} from 'vite'
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const {zones}=JSON.parse(readFileSync('specs/world_architecture.json'))
const server=await createServer({server:{host:'127.0.0.1',port:5678,strictPort:true,hmr:false,watch:null},logLevel:'error'})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']})
const watch=(p,errors)=>{
  p.on('pageerror',e=>errors.push('page: '+e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text().slice(0,300))})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  p.on('requestfailed',r=>errors.push('failed: '+r.url()))
}
const errors=[]
let passed=0
const ok=(value,text)=>{assert(value,text);passed++;console.log('  ok  '+text)}
try{
  const p=await browser.newPage({viewport:{width:960,height:540}})
  watch(p,errors)
  await p.goto(server.resolvedUrls.local[0]+'?audit')
  await p.waitForSelector('#enter:enabled')
  await p.waitForFunction(()=>window.audit)
  console.log('Arrival')
  ok(await p.locator('#preset [aria-pressed=true]').getAttribute('data-stock')==='Worn VHS','Worn VHS is the preset on a fresh load')
  ok(await p.evaluate(()=>!localStorage.getItem('skymall.journey.v1')),'the journey starts empty')
  ok(await p.evaluate(()=>audit.engine.world.lens>6),'Skymall waits behind a wide lens')
  // Nothing but the title card may be written over the world.
  const clutter=await p.evaluate(()=>[...document.querySelectorAll('[class*=counter],[class*=quest],[class*=badge],[class*=checklist],[class*=toast],[class*=popup]')].length)
  ok(clutter===0,'no counters, checklists, quest text, badges or popups in the page')
  await p.click('#enter')
  await p.waitForFunction(()=>audit.audio.ctx?.state==='running')
  // Tap the mix on an unamplified branch and count whole render quanta.
  await p.evaluate(async()=>{
    const {ctx,master}=audit.audio
    const src=`class Meter extends AudioWorkletProcessor{
      process(inputs){
        const a=inputs[0][0]
        if(a){let bad=false,quiet=true,peak=0
          for(let i=0;i<a.length;i++){const v=a[i];if(!Number.isFinite(v))bad=true;if(v!==0)quiet=false;const m=v<0?-v:v;if(m>peak)peak=m}
          this.port.postMessage([bad,quiet,peak])}
        return true
      }
    }registerProcessor("meter",Meter)`
    const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
    await ctx.audioWorklet.addModule(url)
    URL.revokeObjectURL(url)
    const meter=window.meter=new AudioWorkletNode(ctx,'meter')
    window.blocks={count:0,silent:0,invalid:0,peak:0,armed:false}
    meter.port.onmessage=({data:[invalid,silent,peak]})=>{
      // The mix fades up from nothing on Enter: arm on the first sound.
      if(!blocks.armed){if(silent)return;blocks.armed=true}
      blocks.count++;blocks.silent+=+silent;blocks.invalid+=+invalid;blocks.peak=Math.max(blocks.peak,peak)
    }
    master.connect(meter);meter.connect(ctx.destination)
  })
  await p.waitForFunction(()=>audit.engine.world.lens<6.3&&audit.engine.world.lens>2,null,{timeout:4000})
  const wide=await p.evaluate(()=>audit.engine.world.lens)
  await p.keyboard.down('w');await p.waitForTimeout(260);await p.keyboard.up('w')
  const freed=await p.evaluate(()=>audit.engine.world.lens)
  ok(freed<wide*.2,'WASD takes the lens back mid-breath ('+wide.toFixed(1)+'° → '+freed.toFixed(2)+'°)')
  await p.waitForFunction(()=>audit.engine.world.lens<.01)
  // The same breath, interrupted by looking instead.
  await p.waitForTimeout(1200)
  const look=await p.evaluate(()=>{
    const w=audit.engine.world
    w.arrival.hold();w.arrival.begin()
    for(let i=0;i<12;i++)w.update(w.u.tm.value+1/60,1/60)
    const before=w.lens
    w.arrival.release()
    for(let i=0;i<18;i++)w.update(w.u.tm.value+1/60,1/60)
    const after=w.lens
    for(let i=0;i<260;i++)w.update(w.u.tm.value+1/60,1/60)
    return {before,after,end:w.lens}
  })
  ok(look.before>5&&look.after<look.before*.2&&look.end<.01,'a look releases the lens smoothly ('+look.before.toFixed(1)+'° → '+look.after.toFixed(2)+'°)')

  console.log('Skymall')
  const atrium=await p.evaluate(()=>{
    const e=audit.engine,w=e.world,c=e.camera,s=w.scene
    const step=(n,dt=1/30)=>{for(let i=0;i<n;i++)w.update(w.u.tm.value+dt,dt)}
    const out={}
    const riders=[1,2,3].map(i=>s.getObjectByName('Escalator pilgrim '+i))
    const start=riders.map(r=>r.position.clone())
    step(90)
    out.riders=riders.filter((r,i)=>r.position.distanceTo(start[i])>.5).length
    // A vitrine brightens only for a visitor standing at its glass.
    const glassCase=s.getObjectByName('Vitrine 0'),tale=glassCase.userData.tale
    out.farGlow=tale.near.value
    c.position.set(glassCase.position.x-Math.sign(glassCase.position.x)*1.6,1.67,glassCase.position.z)
    step(60)
    out.nearGlow=tale.near.value
    out.vitrines=new Set(s.children.filter(o=>o.name.startsWith('Vitrine ')&&o.userData.tale).map(o=>o.name)).size
    // A disc wakes for whoever lingers on it.
    c.position.set(3.1,1.67,8);step(120)
    out.disc=s.children.filter(o=>o.name==='Disc shimmer'&&o.visible).length
    step(400)
    // Dream Resonance sung between the pair locks both into convergence.
    c.position.set(0,1.67,8);step(5)
    const still=riders.map(r=>r.position.clone())
    w.resonance.send();step(150)
    const a=s.userData.atrium
    out.converge=a.converge.value
    out.floor=!!s.getObjectByName('Convergence floor')?.visible
    out.discs=s.children.filter(o=>o.name==='Disc shimmer'&&o.visible).length
    out.swell=tale.near.value
    out.lenses=[...a.lenses.values()].map(l=>l.awake)
    step(60)
    const flat=riders.filter(r=>!r.userData.glide)
    const mark=flat.map(r=>r.position.clone());step(30)
    out.paused=flat.every((r,i)=>r.position.distanceTo(mark[i])<.05);out.flat=flat.length
    step(600)
    out.released=a.converge.value
    out.stars=!!s.getObjectByName('Constellation stars')&&!!s.getObjectByName('Constellation threads')
    // The moving stairs still carry a visitor to the mezzanine.
    c.position.set(6.37,1.67,-14)
    for(let i=0;i<505;i++)e.walk(1/30,0,0,false)
    out.escalator=c.position.y
    return out
  })
  ok(atrium.riders===3,'three pilgrims ride the escalators')
  ok(atrium.vitrines===8,'eight different vitrines are installed')
  ok(atrium.farGlow<.1&&atrium.nearGlow>.8,'a vitrine brightens at arm’s length ('+atrium.nearGlow.toFixed(2)+')')
  ok(atrium.disc>0,'a harmonic disc wakes under a lingering visitor')
  ok(atrium.converge>.9&&atrium.floor&&atrium.discs>=2,'E between two discs starts the Twin-Disc Convergence')
  ok(atrium.swell>.6&&atrium.lenses.every(v=>v>.9),'every oculus and vitrine joins the convergence')
  ok(atrium.paused&&atrium.flat>0,'pilgrims on the level stand still for it ('+atrium.flat+' checked)')
  ok(atrium.released<.05,'the convergence lets go again')
  ok(atrium.stars,'the Constellation of Memory hangs in the sky-vault')
  ok(atrium.escalator>5,'the escalator lifts the visitor to the mezzanine')

  console.log('Every realm')
  let flumes=0,gates=0
  const order=zones.slice(1).concat(zones[0])
  for(const {id,prev,next} of order){
    const result=await p.evaluate(({id,prev,next})=>{
      audit.load(id)
      const e=audit.engine,w=e.world,r=w.rides,c=e.camera,s=w.scene
      const check=(v,desc)=>{if(!v)throw Error(id+': '+desc)}
      const step=(n,dt=1/30)=>{for(let i=0;i<n;i++)w.update(w.u.tm.value+dt,dt)}
      for(const to of [prev,next])check(w.gates.some(g=>g.target===to),'no way to '+to)
      const motes=s.children.filter(o=>o.name==='Threshold motes')
      check(motes.length===w.gates.length,'a portal lacks its threshold')
      // Stand in a doorway: its motes must gather.
      const g=w.gates[0]
      c.position.set(g.x+Math.sin(g.yaw)*1.2,g.y+1.67,g.z+Math.cos(g.yaw)*1.2);step(40)
      check(motes.some(m=>m.visible),'threshold did not answer')
      c.position.set(...w.start)
      w.resonance.send();step(20)
      check(w.resonance.bloom.value>.2,'E did not swell the room')
      if(id==='ritual')check(!w.blocked(0,1.67,4.6)&&w.blocked(0,1.67,2.2),'basin edge')
      if(w.organ){
        for(const key of [0,2,4,7])w.organ.note(key)
        step(10)
        const f=s.getObjectByName('Starlight filaments')
        check(f&&f.material.uniforms.hits.value[4]>0,'no filaments on the organ note')
      }
      if(id==='arcade'){step(30);check(s.getObjectByName('Choir sweep').visible,'no choir sweep')}
      if(id==='pyramids'){step(120);check(s.getObjectByName('Apex convergence').visible,'no apex beams')}
      if(id==='cloud')check(s.children.filter(o=>o.name==='Cloud ribbon').length===6,'no cloud ribbons')
      // Step the rides directly instead of waiting out each circuit.
      const ride=()=>{
        let frames=0
        do{r.advance(1/30,e.velocity);check(c.position.toArray().every(Number.isFinite),'ride left the world')}
        while(r.active&&++frames<1400)
        check(!r.active&&frames>20,'ride did not finish')
      }
      for(const f of r.flumes){c.position.copy(f.mouth);c.position.y+=1.67;ride()}
      if(id==='park'){c.position.set(-11,3,3);r.toggleCoaster();check(r.active,'coaster would not board');ride()}
      if(id==='spires'){r.chute.start(e.velocity);ride();check(r.chute.padDistance<5,'chute landing')}
      if(id==='mall'){
        check(w.lens===0,'a second Arrival Breath on return')
        const lit=s.getObjectByName('Constellation stars').geometry.attributes.lit.array
        check(lit.some(v=>v>0),'the vault forgot the journey')
      }
      c.position.set(...w.start)
      return {flumes:r.flumes.length,gates:w.gates.length}
    },{id,prev,next})
    flumes+=result.flumes;gates+=result.gates
    // Two real frames per realm, so the renderer and the mix both run it.
    await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
    await p.waitForTimeout(140)
  }
  ok(order.length>=34,order.length+' realms load with their prev and next portals ('+gates+' thresholds)')
  ok(flumes===4,'four water slides ride to their landings; the coaster and the Sky-Chute finish')
  ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('skymall.journey.v1')).length>=34),'the journey remembers every realm')
  ok(await p.evaluate(()=>{
    for(let i=0;i<3;i++){audit.load('mall');if(audit.engine.world.scene.getObjectByName('Balcony witness'))return true}
    return false
  }),'a witness keeps the far balcony for a returning traveller')

  console.log('Controls')
  await p.evaluate(()=>audit.load('mall'))
  await p.keyboard.press('c');await p.waitForTimeout(150)
  const drifting=await p.evaluate(()=>!!audit.drift)
  await p.keyboard.press('c');await p.waitForTimeout(150)
  ok(drifting&&await p.evaluate(()=>!audit.drift),'C starts and ends Drift')
  const natural=await p.evaluate(()=>audit.engine.camera.fov)
  await p.keyboard.down('z');await p.waitForTimeout(700)
  const zoomed=await p.evaluate(()=>audit.engine.camera.fov)
  await p.keyboard.up('z')
  ok(zoomed<natural-4,'Z zooms ('+natural.toFixed(0)+'° → '+zoomed.toFixed(0)+'°)')
  for(const key of ['l','t','t','p','Space','Space','l'])await p.keyboard.press(key).then(()=>p.waitForTimeout(120))
  ok(await p.evaluate(()=>audit.engine.camera.position.toArray().every(Number.isFinite)),'L, double Space, T and P leave the visitor in the world')

  console.log('Frame pacing and sound')
  await p.evaluate(()=>audit.load('mall'))
  const pace=await p.evaluate(()=>new Promise(done=>{
    const times=[];let last=performance.now()
    const tick=now=>{times.push(now-last);last=now;times.length<150?requestAnimationFrame(tick):done(times.slice(20).sort((a,b)=>a-b))}
    requestAnimationFrame(tick)
  }))
  const median=pace[pace.length>>1],slow=pace[Math.floor(pace.length*.95)]
  ok(median<20,'steady frames in Skymall: median '+median.toFixed(1)+' ms, 95th '+slow.toFixed(1)+' ms')
  const blocks=await p.evaluate(()=>window.blocks)
  ok(blocks.count>1500,'the AudioWorklet meter heard '+blocks.count+' render quanta (peak '+blocks.peak.toFixed(3)+')')
  ok(blocks.silent===0,'0 silent quanta')
  ok(blocks.invalid===0,'0 non-finite samples')
  ok(blocks.peak<1,'the mix never reaches full scale')
  await p.close()

  if(existsSync('dist/index.html')){
    console.log('Production bundle')
    const built=await preview({preview:{host:'127.0.0.1',port:5679,strictPort:true},logLevel:'error'})
    const q=await browser.newPage({viewport:{width:960,height:540}})
    watch(q,errors)
    await q.goto(built.resolvedUrls.local[0])
    await q.waitForSelector('#enter:enabled')
    await q.click('#enter')
    await q.waitForTimeout(1500)
    ok(await q.locator('#preset [aria-pressed=true]').getAttribute('data-stock')==='Worn VHS','the built app opens on Worn VHS and enters')
    await q.close()
    await new Promise(done=>built.httpServer.close(done))
  }else console.log('Production bundle: skipped (no dist/)')
  assert.deepEqual(errors,[],'console, page or network errors')
  passed++;console.log('  ok  0 console errors, page errors, failed requests or HTTP ≥ 400')
  console.log('\nCrown check passed: '+passed+' assertions')
}catch(e){
  if(errors.length)console.error(errors.slice(0,8))
  console.error('\nCrown check FAILED: '+e.message)
  process.exitCode=1
}finally{
  await browser.close()
  await server.close()
}
