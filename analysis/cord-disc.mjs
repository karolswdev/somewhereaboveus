// Stills and checks for the edge of the World Disc: the room below (src/cord/disc.ts), who comes to look at it
// (Listeners.gather) and how the director stages it. The game is played, not posed: the ticket is jumped to the
// disc, the gold is walked to its end, and the visitor looks down.
// Run against Vite: SKY_URL=http://localhost:5833 [HOURS=night,day] node analysis/cord-disc.mjs [look|hours|play|phone|free]...
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const root=process.env.SKY_URL||'http://localhost:5833'
const folder='analysis/qa/cord/disc2'
const parts=process.argv.length>2?process.argv.slice(2):['look','hours','play','phone','free']
mkdirSync(folder,{recursive:true})
// The four hours the window is lit for.
const hours={night:2,dawn:6.6,day:13,evening:18.9}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const errors=[]

/** A page with the night already at the World Disc. */
async function open(width,height,hour,touch=false){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?2:1})
  const page=await context.newPage()
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,300))})
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await page.evaluate(hour=>{
    globalThis.__cordHour=hour
    const s=audit.story
    Object.assign(s.data,{at:32,stage:0,answers:{window:2,cold:1,sky:1},known:['cord','pulse','rise','slow','strip','turn']})
    s.save()
  },hour)
  await page.click('#story')
  await page.waitForTimeout(700)
  await page.waitForFunction(()=>!audit.target&&audit.engine.world.id==='disc',null,{timeout:20000})
  await page.waitForTimeout(1500)
  const wait=ms=>page.waitForTimeout(ms)
  const shot=name=>page.screenshot({path:`${folder}/${name}.jpg`,quality:92})
  const state=()=>page.evaluate(()=>{
    const {story:s,engine:e}=audit,p=e.camera.position,l=s.listeners
    return {down:+s.down.toFixed(1),shown:+s.under.shown.toFixed(2),stage:s.data.stage,word:s.data.word,settled:l.settled,fov:+e.camera.fov.toFixed(1),
      pos:[p.x,p.y,p.z].map(v=>+v.toFixed(2)),r:+Math.hypot(p.x,p.z).toFixed(2),seen:s.under.seen(p),
      words:[...document.querySelectorAll('#cord .line.on,#cord .ask.on')].map(n=>n.textContent)}
  })
  /** Stand at the end of the gold without walking there. The small one, who would have followed, is put a few steps behind, on open ground. */
  const stand=(back=0)=>page.evaluate(async back=>{
    const {vantage}=await import('/src/cord/disc.ts'),e=audit.engine,r=Math.hypot(vantage[0],vantage[2]),k=(r+back)/r
    e.camera.position.set(vantage[0]*k,e.world.floor(vantage[0]*k,vantage[2]*k)+1.67,vantage[2]*k)
    const small=audit.story.listeners.child?.actor.position,w=e.world
    for(const [behind,side] of [[2.4,0],[2.4,.7],[2.4,-.7],[3,0],[1.9,0]]){
      const j=(r+back-behind)/r,x=vantage[0]*j+vantage[2]/r*side,z=vantage[2]*j-vantage[0]/r*side
      if(w.blocked(x,w.floor(x,z)+1.67,z))continue
      small?.set(x,w.floor(x,z),z)
      break
    }
  },back)
  /** Look at the room below, or `turn` radians to one side of it and `tilt` above it. */
  const look=(turn=0,tilt=0)=>page.evaluate(([turn,tilt])=>{
    // Remembered, so the same way can be looked once the story has gone and taken the room with it.
    const c=globalThis.__aim=audit.story.under?.aim??globalThis.__aim,e=audit.engine,p=e.camera.position
    e.yaw=Math.atan2(p.x-c.x,p.z-c.z)+turn
    e.pitch=Math.atan2(c.y-p.y,Math.hypot(c.x-p.x,c.z-p.z))+tilt
  },[turn,tilt])
  // Hold W and keep turning toward the gold a few steps ahead, until it runs out.
  const follow=async seconds=>{
    await page.keyboard.down('KeyW')
    const from=Date.now()
    while(Date.now()-from<seconds*1000){
      const left=await page.evaluate(()=>{
        const {story:s,engine:e}=audit,p=e.camera.position,line=s.ways?.line
        if(!line)return 9
        let near=0,best=Infinity
        line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}})
        const q=line[Math.min(line.length-1,near+2)],end=line[line.length-1]
        e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.06
        return Math.hypot(end.x-p.x,end.z-p.z)
      })
      if(left<.45)break
      await wait(90)
    }
    await page.keyboard.up('KeyW')
  }
  return {page,context,wait,shot,state,stand,look,follow}
}

try{
  if(parts.includes('look')){
    // The room itself, through a long lens, at each hour: is it exact?
    const g=await open(1440,900,2)
    await g.stand();await g.look();await g.wait(3500)
    for(const [name,hour] of Object.entries(hours)){
      await g.page.evaluate(h=>{globalThis.__cordHour=h},hour)
      await g.page.keyboard.down('KeyZ');await g.wait(1500)
      await g.shot(`room-${name}-long`)
      await g.page.keyboard.up('KeyZ');await g.wait(900)
      await g.shot(`room-${name}`)
    }
    console.log('look',JSON.stringify(await g.state()))
    await g.context.close()
  }
  if(parts.includes('hours'))for(const [name,hour] of Object.entries(hours).filter(([name])=>!process.env.HOURS||process.env.HOURS.split(',').includes(name))){
    // The whole of it at 1440 by 900: the star, the dark, who comes, the question, a glance to each side, the very edge.
    const g=await open(1440,900,hour)
    await g.stand();await g.look(.5,.12);await g.wait(900)
    await g.shot(`${name}-1-the-one-light-below`)
    await g.look();await g.wait(1100);await g.shot(`${name}-2-it-comes-up`)
    await g.wait(2600);await g.shot(`${name}-3-the-room-below`)
    await g.wait(4200);await g.shot(`${name}-4-they-come`)
    for(let i=0;i<40&&!(await g.state()).settled;i++)await g.wait(400)
    await g.wait(1200);await g.shot(`${name}-5-at-the-edge`)
    console.log(name,'gathered',JSON.stringify(await g.state()))
    for(let i=0;i<60&&!(await g.state()).words.length;i++)await g.wait(400)
    await g.wait(1600);await g.shot(`${name}-6-who-is-down-there`)
    console.log(name,'asked',JSON.stringify(await g.state()))
    await g.look(.8,.02);await g.wait(700);await g.shot(`${name}-7-glance-left`)
    await g.look(-.8,.02);await g.wait(700);await g.shot(`${name}-8-glance-right`)
    await g.look();await g.wait(500)
    await g.page.keyboard.type('Anna',{delay:140});await g.wait(500);await g.page.keyboard.press('Enter')
    await g.wait(4200);await g.shot(`${name}-9-keep-it`)
    const kept=await g.state()
    console.log(name,'word',JSON.stringify(kept))
    assert.equal(kept.word,'anna');assert.equal(kept.stage,4)
    await g.context.close()
  }
  if(parts.includes('play')){
    // Walked, not placed: down the stair, along the gold to where it ends, and a look over the edge.
    const g=await open(1440,900,hours.night)
    await g.follow(60)
    await g.wait(500);await g.shot('play-1-where-the-gold-ends')
    console.log('play: gold ends',JSON.stringify(await g.state()))
    await g.look();await g.wait(6000)
    for(let i=0;i<60&&!(await g.state()).words.length;i++)await g.wait(400)
    await g.wait(1000);await g.shot('play-2-looked-down')
    const there=await g.state()
    console.log('play: looked down',JSON.stringify(there))
    assert(there.down>0&&there.shown===1&&there.settled,'the room comes up when it is looked at, and they come')
    // The word is given; after it the visitor's hands are their own again.
    await g.page.keyboard.type('Anna',{delay:140});await g.wait(500);await g.page.keyboard.press('Enter');await g.wait(4200)
    const kept=await g.state()
    assert.equal(kept.word,'anna');assert.equal(kept.stage,4)
    // On to the very edge, between them.
    await g.page.keyboard.down('KeyW');await g.wait(1500);await g.page.keyboard.up('KeyW')
    await g.look();await g.wait(600);await g.shot('play-3-the-very-edge')
    await g.look(1.1,.1);await g.wait(700);await g.shot('play-4-edge-glance-left')
    await g.look(-1.1,.1);await g.wait(700);await g.shot('play-5-edge-glance-right')
    console.log('play: at the edge',JSON.stringify(await g.state()))
    // Turned round at the edge, it stays: they are still there.
    await g.look(Math.PI,.5);await g.wait(2600);await g.shot('play-6-turned-round')
    assert((await g.state()).shown===1,'it does not sink while they stand at the edge')
    // Walked away, it sinks into the dark again, and they stay where they are.
    await g.page.keyboard.down('KeyW');await g.wait(5200);await g.page.keyboard.up('KeyW')
    await g.wait(5500)
    const gone=await g.state()
    console.log('play: walked away',JSON.stringify(gone))
    assert(gone.down<0&&gone.shown<.2,'it sinks when the edge is left')
    await g.look(Math.PI,.5);await g.wait(900);await g.shot('play-7-walked-away')
    await g.context.close()
  }
  if(parts.includes('phone'))for(const name of ['night','day']){
    const g=await open(390,844,hours[name],true)
    await g.stand();await g.look(.3,.5);await g.wait(900);await g.shot(`phone-${name}-1-the-one-light-below`)
    await g.look();await g.wait(3800);await g.shot(`phone-${name}-3-the-room-below`)
    for(let i=0;i<50&&!(await g.state()).settled;i++)await g.wait(400)
    await g.wait(1200);await g.shot(`phone-${name}-5-at-the-edge`)
    for(let i=0;i<60&&!(await g.state()).words.length;i++)await g.wait(400)
    await g.wait(1600);await g.shot(`phone-${name}-6-who-is-down-there`)
    console.log('phone',name,JSON.stringify(await g.state()))
    await g.look(.6,.2);await g.wait(700);await g.shot(`phone-${name}-7-glance-left`)
    await g.look(-.6,.2);await g.wait(700);await g.shot(`phone-${name}-8-glance-right`)
    await g.context.close()
  }
  if(parts.includes('free')){
    // Story Mode left at the edge: the disc is handed back as it was built.
    const g=await open(1440,900,hours.night)
    await g.stand();await g.look();await g.wait(4000)
    const before=await g.page.evaluate(()=>audit.engine.world.scene.children.length)
    // A disc nobody has told a story in, to count against.
    const fresh=await g.context.newPage()
    await fresh.goto(root+'/?audit&scene=disc')
    await fresh.waitForFunction(()=>window.audit&&audit.engine.world?.id==='disc'&&!document.getElementById('enter').disabled)
    const built=await fresh.evaluate(()=>audit.engine.world.scene.children.length)
    await fresh.close()
    await g.page.evaluate(()=>document.getElementById('atlasButton').click());await g.wait(400)
    await g.page.evaluate(()=>document.getElementById('switchMode').click());await g.wait(300)
    await g.page.keyboard.press('Escape');await g.wait(1500)
    const after=await g.page.evaluate(()=>{
      const {engine:e,story:s}=audit,w=e.world
      return {active:s.active,children:w.scene.children.length,sink:e.flight.sink,
        left:w.scene.children.filter(o=>o.name==='Room below'||o.userData.plain).length}
    })
    await g.look(0,.5);await g.wait(600);await g.shot('free-explore-after')
    console.log('free',before,built,JSON.stringify(after))
    assert(!after.active&&!after.left&&!after.sink&&after.children===built,'nothing of the edge is left in Free Explore')
    await g.context.close()
  }
  console.log('ERRORS',errors.length,[...new Set(errors)].slice(0,12))
}finally{await browser.close()}
