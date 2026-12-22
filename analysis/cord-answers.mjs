// Round four: answering, the clean-up and the middle of the night. A short look, not a sweep.
//   SKY_URL=http://localhost:5733 node analysis/cord-answers.mjs [title] [teach] [answers] [falls] [wonder] [desert] [park] [reservoir]
// Stills go to analysis/qa/cord/r4-answers/.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
const root=process.env.SKY_URL||'http://localhost:5733'
const dir='analysis/qa/cord/r4-answers'
mkdirSync(dir,{recursive:true})
const parts=process.argv.length>2?process.argv.slice(2):['title','teach','answers','falls','wonder','desert','park','reservoir']
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const page=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage()
const errors=[],log={}
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
const wait=ms=>page.waitForTimeout(ms)
const shot=name=>page.screenshot({path:`${dir}/${name}.jpg`,quality:82})
const said=()=>page.evaluate(()=>[...document.querySelectorAll('#cord .line.on,#cord .ask.on,#cord .hint.on')].map(n=>n.className.replace(/ ?on/,'')+': '+n.textContent))
const until=async(test,seconds)=>{for(let i=0;i<seconds*5;i++){const w=await said();if(w.some(test))return w;await wait(200)}return null}
const state=()=>page.evaluate(()=>{
  const {story:s,engine:e}=audit,L=s.listeners,c=L.small
  return {room:e.world.id,stage:s.data.stage,answers:{...s.data.answers},pulses:s.pulses,level:+s.strip.level.toFixed(2),gild:+e.deck.film.u.gild.value.toFixed(2),
    object:!!s.object,turned:s.turned,small:c&&{bow:+L.child.bow.toFixed(2),yaw:+L.child.yaw.toFixed(2)},
    dest:document.getElementById('destination').textContent,checkpoint:document.getElementById('checkpoint').hidden,
    counter:document.querySelector('#cord .counter')?.textContent}
})
const pulse=()=>page.keyboard.press('KeyE')
const settle=async()=>{await page.waitForFunction(()=>!audit.target,null,{timeout:30000});await wait(600)}
const known=['pulse','rise','slow','cord','turn','strip','notes','ride']
async function jump(at,id,k=known,answers={}){
  const entered=await page.evaluate(()=>document.body.classList.contains('entered'))
  await page.evaluate(([at,id,entered,k,answers])=>{
    const s=audit.story
    Object.assign(s.data,{at,stage:0,answers,known:k})
    s.save()
    if(entered)audit.travel(id)
  },[at,id,entered,k,answers])
  if(!entered)await page.click('#story')
  await wait(600);await settle()
  if(await page.evaluate(()=>audit.engine.world.id)!==id){await page.evaluate(id=>audit.travel(id),id);await settle()}
}
// Turn to the small one, so that what it does with its head is in the picture.
const faceSmall=()=>page.evaluate(()=>{
  const e=audit.engine,p=e.camera.position,a=audit.story.listeners.small?.position
  if(!a)return
  e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=Math.atan2(a.y+.6-p.y,Math.hypot(a.x-p.x,a.z-p.z))
})

await page.goto(root+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
const title=()=>page.evaluate(()=>[document.querySelector('#story span').textContent,document.getElementById('storyHint').textContent,document.querySelector('.eyebrow em').textContent])
try{
  if(parts.includes('title')){
    log.title={fresh:await title()}
    await shot('title-fresh')
    for(const ending of ['returned','stayed']){
      await page.evaluate(ending=>{const s=audit.story;s.data.ending=ending;s.data.at=33;s.save()},ending)
      await page.reload();await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
      log.title[ending]=await title();await shot('title-'+ending)
      await page.evaluate(()=>{audit.story.erase()})
    }
    await page.reload();await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
    console.log('title',JSON.stringify(log.title))
  }
  if(parts.includes('teach')){
    await jump(7,'procession',['pulse','rise','slow','cord'])
    log.teach={}
    log.teach.line=await until(x=>x.includes('you still have yours'),25)
    await wait(2500);await pulse()
    log.teach.again=await until(x=>x.includes('again.'),12)
    await wait(2600);await pulse();await wait(900);await shot('procession-1-second-pulse-ghost')
    log.teach.ask=await until(x=>x.includes('can you see the gold'),25)
    await faceSmall();await wait(500);await shot('procession-2-can-you-see-the-gold')
    await pulse();await wait(350);await pulse();await wait(700);await faceSmall();await wait(200)
    log.teach.afterNo=await state();await shot('procession-3-no-turns-its-face-away')
    log.teach.askedAgain=await until(x=>x.includes('can you see the gold'),8)
    await faceSmall();await pulse();await wait(1050)
    log.teach.beforeYes=await state()
    await wait(500);log.teach.yes=await state();await shot('procession-4-yes-dips-its-head')
    await wait(2000);log.teach.end=await state();log.teach.words=await said()
    console.log('teach',JSON.stringify(log.teach))
  }
  if(parts.includes('answers')){
    log.answers={}
    // Yes, at the Star Drapes: nothing is heard until the window has passed; it dips; then its line.
    await jump(8,'curtain')
    log.answers.ask=await until(x=>x.startsWith('ask'),30)
    await faceSmall();await pulse();await wait(700)
    log.answers.inWindow=await state();log.answers.inWindowWords=await said()
    await wait(900);log.answers.dip=await state();await shot('curtain-1-yes-dips-before-replying')
    log.answers.reply=await until(x=>x.startsWith('line'),6);await shot('curtain-2-yes-reply')
    // No, in the Valley of Spires: it turns its face away, then its line.
    await jump(14,'valley',known,{window:1,cold:1})
    log.answers.poolAsk=await until(x=>x.startsWith('ask'),40)
    await faceSmall();await pulse();await wait(300);await pulse();await wait(800)
    log.answers.away=await state();await shot('valley-1-no-face-turned-away')
    log.answers.poolReply=await until(x=>x.startsWith('line'),6);await shot('valley-2-no-reply')
    console.log('answers',JSON.stringify(log.answers))
  }
  if(parts.includes('falls')){
    await jump(16,'citadel')
    await wait(9000);log.falls={before:await page.evaluate(()=>audit.story.stops.stopped)}
    await shot('citadel-1-running-after-9s')
    await pulse();await wait(5000)
    log.falls.after=await page.evaluate(()=>audit.story.stops.stopped);await shot('citadel-2-after-first-pulse')
    log.falls.line=await until(x=>x.includes('it used to run'),20)
    console.log('falls',JSON.stringify(log.falls))
  }
  if(parts.includes('wonder'))for(const [at,id] of [[17,'bubbles'],[18,'spores']]){
    await jump(at,id)
    await wait(2500);await shot(id+'-1-before')
    await pulse();await wait(1100)
    const s=await state();await shot(id+'-2-bloom')
    await wait(4500);const after=await state();await shot(id+'-3-after')
    log[id]={bloom:s,after,turnedHoods:await page.evaluate(()=>!!audit.story.listeners.one)}
    console.log(id,JSON.stringify(log[id]))
  }
  if(parts.includes('desert')){
    await jump(19,'desert')
    await wait(1500);await pulse();await wait(2500)
    log.desert={state:await state(),prints:await page.evaluate(()=>audit.story.ways?.gold?.count??0)};await shot('desert-1-after-pulse')
    console.log('desert',JSON.stringify(log.desert))
  }
  if(parts.includes('park')){
    await jump(20,'park',known,{window:1,cold:2,sky:2})
    // The stir, seen from beside a hood: still, then stirring.
    const near=()=>page.evaluate(()=>{const s=audit.story,e=audit.engine,a=s.listeners.one??e.world.actors.find(a=>a.visible&&a.userData.home);if(!a)return
      const p=e.camera.position;p.set(a.position.x+2.2,a.position.y+1.5,a.position.z+1.4);e.yaw=Math.atan2(p.x-a.position.x,p.z-a.position.z);e.pitch=-.2})
    await wait(1500);await near();await wait(300);await shot('park-0-robes-still')
    await page.evaluate(()=>audit.story.listeners.stir(3));await near();await wait(700);await shot('park-0-robes-stir')
    // Walk onto the coaster's platform and board.
    await page.evaluate(()=>{const e=audit.engine;e.camera.position.set(-11.2,e.world.floor(-11.2,3.4)+1.67,3.4);e.align?.()})
    await wait(800)
    const can=await page.evaluate(()=>audit.engine.world.rides.canBoard())
    if(can)await pulse()
    let stirred=false,lifted=false
    for(let i=0;i<120;i++){
      const r=await page.evaluate(()=>{const L=audit.story.listeners;return {f:L.flutter,heed:L.heeding>L.clock,active:audit.engine.world.rides.active}})
      if(r.f>.3&&!stirred){stirred=true;await shot('park-1-riding-the-drop')}
      if(r.heed)lifted=true
      if(!r.active&&i>10)break
      await wait(250)
    }
    log.park={can,stirred,lifted,dest:(await state()).dest}
    console.log('park',JSON.stringify(log.park))
  }
  if(parts.includes('reservoir')){
    await jump(15,'reservoir')
    await wait(2000);await pulse();await wait(600);await pulse();await wait(900)
    log.reservoir=await state();await shot('reservoir-1-sound-only')
    console.log('reservoir',JSON.stringify(log.reservoir))
  }
}finally{
  log.errors=errors
  writeFileSync(dir+'/log.json',JSON.stringify(log,null,1))
  console.log('errors',errors.length,errors.slice(0,5))
  await browser.close()
}
