// The tape-over (engine contract, revision 12): what a pulse does to the picture, frame by frame.
//   SKY_URL=http://localhost:5923 node analysis/cord-strip.mjs [tape|dead|zero] [name...]
// tape: each station through one pulse: the dream, the tear climbing, the hold, the fade. Stills and a sheet a station.
// dead: the A-Frame, where the tear comes and nothing comes through.
// zero: that a Strip standing in a room at level 0, before and after a pulse, draws the frame Free Explore draws.
// Stills go to analysis/qa/cord/tapeover/. The clock only moves when it is stepped, so every run is the same run.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync} from 'node:fs'
const root=process.env.SKY_URL||'http://localhost:5923',out=process.env.OUT||'analysis/qa/cord/tapeover'
const [mode='tape',...only]=process.argv.slice(2)
mkdirSync(out,{recursive:true})
/** Where to stand, what to look at, and how large the thing is stood (from the air it is the size of the room). */
const stations={
  mall:{room:'mall',from:[.6,1.67,16.2],to:[-1.1,.7,13.4]},
  'mall-near':{room:'mall',from:[.1,1.67,15.2],to:[-1.1,.65,13.4]},
  procession:{room:'procession',from:[.2,1.67,13.8],to:[2.4,.5,10.5]},
  'procession-x6':{room:'procession',from:[-1.2,1.67,18.6],to:[2.2,2.7,10.5],fov:60,grow:6},
  'procession-x6-far':{room:'procession',from:[-2.6,4.6,21.5],to:[1.6,2.5,10.5],grow:6},
  valley:{room:'valley',from:[-3.9,1.75,11.3],to:[-1.4,1.4,7.4],fov:52},
  'valley-far':{room:'valley',from:[1.6,2.2,12.6],to:[-1.5,1.5,7.4]},
  masks:{room:'masks',from:[-.6,1.67,60.2],to:[1.9,.45,58.2],fov:42},
  'masks-near':{room:'masks',from:[-.3,1.45,58.9],to:[1.9,.5,58.25],fov:50}
}
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,400))})
// Colleagues are saving files in this worktree: without this, Vite reloads the page in the middle of a room.
await page.addInitScript(()=>{
  const Real=window.WebSocket
  window.WebSocket=function(url,protocols){
    if([protocols].flat().includes('vite-hmr'))return {addEventListener(){},removeEventListener(){},send(){},close(){},readyState:0}
    return new Real(url,protocols)
  }
})
await page.goto(root+'/analysis/cord-strip.html')
await page.waitForFunction(()=>window.ready,null,{timeout:60000})
const shot=name=>page.screenshot({path:`${out}/${name}.jpg`,quality:92})
const step=(dt,n=1)=>page.evaluate(([dt,n])=>step(dt,n),[dt,n])
// A sheet is a page of stills with their names, photographed.
async function sheet(name,cells,columns,width=640){
  const p=await browser.newPage({viewport:{width:columns*width,height:100}})
  await p.setContent(`<style>*{margin:0}body{background:#111;display:grid;grid-template-columns:repeat(${columns},${width}px)}
    figure{position:relative}img{display:block;width:${width}px}figcaption{position:absolute;left:0;top:0;font:11px Menlo,monospace;color:#fff;background:#000a;padding:1px 4px}</style>`+
    cells.map(([file,label])=>`<figure><img src="data:image/jpeg;base64,${readFileSync(`${out}/${file}.jpg`).toString('base64')}"><figcaption>${label}</figcaption></figure>`).join(''))
  await p.waitForFunction(()=>[...document.images].every(i=>i.complete))
  await p.screenshot({path:`${out}/${name}.jpg`,quality:88,fullPage:true})
  await p.close()
}
try{
  if(mode==='tape'){
    for(const [name,s] of Object.entries(stations)){
      if(only.length&&!only.includes(name))continue
      await page.evaluate(s=>{room(s.room);if(s.grow)grow(s.grow);view(s.from,s.to,s.fov);step(1/60,4)},s)
      const cells=[]
      const still=async(tag,label)=>{await shot(`${name}-${tag}`);cells.push([`${name}-${tag}`,`${name} · ${label}`])}
      await still('0-dream','the dream')
      // A pulse as the story gives it: 1.9 s through, after the tear has crossed. Sixty frames a second.
      await page.evaluate(()=>strip.pulse(1.9,1))
      let at=0
      const to=async(t,tag,label)=>{const n=Math.round((t-at)*60);await step(1/60,n);at+=n/60;await still(tag,label+' · '+at.toFixed(2)+' s')}
      await to(.12,'1-tear','the tear')
      await to(.26,'2-tear','the tear')
      await to(.4,'3-tear','the tear')
      await to(1.4,'4-hold','the hold')
      await to(2.75,'5-fade','the fade')
      await to(3.0,'6-fade','the fade')
      await to(3.25,'7-fade','the fade')
      await to(3.8,'8-after','the dream again')
      await sheet(`sheet-${name}`,cells,3)
      console.log(name,await page.evaluate(()=>({level:strip.level,box:box()})))
    }
  }
  if(mode==='dead'){
    await page.evaluate(()=>{room('apex');step(1/60,4)})
    const cells=[]
    await shot('dead-0-dream');cells.push(['dead-0-dream','the dream'])
    await page.evaluate(()=>strip.dead(1.9))
    let at=0
    for(const t of [.15,.3,.45,.8,1.2,1.6,2.2]){
      const n=Math.round((t-at)*60);await step(1/60,n);at+=n/60
      const tag=`dead-${at.toFixed(2)}`
      await shot(tag);cells.push([tag,at.toFixed(2)+' s'])
    }
    await sheet('sheet-dead',cells,4,480)
  }
  if(mode==='zero'){
    // One room, loaded once, and a clock that stands still, so that only the strip can change the frame: the
    // room with no strip in it; with its thing stood and given to the strip at level 0; and after a pulse, a
    // hold and a dead pulse have all been drawn over it and gone. The three frames are to be the same frame.
    const rooms=(await page.evaluate(()=>rooms)).map(r=>r[0]).filter(id=>!only.length||only.includes(id))
    let same=0
    const differ=[]
    for(const id of rooms){
      const r=await page.evaluate(async id=>{
        const still=n=>{for(let i=0;i<n;i++){strip.update(0);e.draw(40,0)}},run=(dt,n)=>{for(let i=0;i<n;i++){strip.update(dt);e.draw(40,0)}}
        // What a strip could leave behind it: the film's uniforms, its own pass, and the renderer as it found it.
        const state=()=>{const u=e.deck.film.u,r=e.renderer,c=new T.Color();r.getClearColor(c)
          return JSON.stringify([u.tear.value,u.torn.value,u.hiss.value,u.through.value,u.taped.value===null,u.gild.value,e.deck.composer.passes.filter(p=>p.enabled).length,
            r.autoClear,r.getClearAlpha(),c.getHex(),r.shadowMap.autoUpdate,r.shadowMap.needsUpdate,r.getRenderTarget()===null,e.world.scene.children.filter(o=>o.visible).length])}
        room(id,true);strip.clear()
        for(let i=0;i<8;i++)e.draw(40,0)
        const bare=await hash(),before=state()
        e.draw(40,0)
        const again=await hash()
        const thing=!!stand(id)
        still(8)
        const stood=await hash()
        strip.keep=0
        strip.pulse(.3,1);run(.05,12)
        const through=await hash()
        run(.05,40)
        strip.hold(1);run(.05,30);strip.hold(0);run(.05,60)
        strip.dead(.2);run(.05,60)
        const level=strip.level
        still(8)
        return {bare,again,stood,through,after:await hash(),level,thing,left:state()===before?'':before+' -> '+state()}
      },id)
      const steady=r.bare===r.again,ok=steady&&r.bare===r.stood&&r.bare===r.after&&!r.level&&!r.left
      if(ok)same++
      else if(steady||r.left||r.level)differ.push({id,...r})
      console.log(id.padEnd(11),r.left||r.level?'LEFT SOMETHING BEHIND':!steady?'moves of itself; nothing left behind':ok?'identical':'CHANGED',r.thing?r.through!==r.bare?'':'(the pulse drew nothing)':'(no thing here)')
    }
    console.log({identical:same,of:rooms.length,wrong:differ})
  }
}finally{
  if(errors.length)console.log('errors',[...new Set(errors)].slice(0,12))
  await browser.close()
}
