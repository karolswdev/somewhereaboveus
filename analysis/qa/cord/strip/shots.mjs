// Stills and checks for src/cord/strip.ts. Vite must be serving this worktree:
//   npx vite --port 5437 --strictPort
//   node analysis/qa/cord/strip/shots.mjs            mall, valley, pool: levels 0, .5, 1, gilded, the tear
//   ROOMS=all node analysis/qa/cord/strip/shots.mjs  every room at level 1 (then sheet.mjs)
// For each room it also reads the drawn frame back and counts the bytes that
// differ between the untouched picture and (a) the same room built again,
// which is the room's own noise, (b) the room with a Strip attached at level
// 0, and (c) the room after the picture was stripped, gilded and given back.
// Rooms with noise of their own cannot be judged by (b) and (c), so every
// value the Strip owns is also compared before and after.
import {chromium} from 'playwright'
import fs from 'node:fs'
const port=process.env.PORT||5437
const out=new URL('.',import.meta.url).pathname
const every=process.env.ROOMS==='all'
const rooms=every?JSON.parse(fs.readFileSync(out+'../../../../specs/world_architecture.json')).zones.map(z=>z.id):(process.env.ROOMS||'mall,valley,pool').split(',')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  page.on('pageerror',err=>console.error(err))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(-2000))})
  await page.goto(`http://localhost:${port}/analysis/check.html`)
  await page.waitForFunction(()=>window.shot!==undefined)
  await page.evaluate(async()=>{
    const {Strip}=await import('/src/cord/strip.ts')
    window.strip=new Strip(e)
    // The same three.js the engine was served, not a second copy.
    const served=await (await fetch('/src/cord/strip.ts')).text()
    const T=await import(served.match(/from\s+"([^"]*three[^"]*)"/)[1])
    // What a leak object is asked to be: matte, unlit by the dream.
    window.prop=()=>{
      const g=new T.Group(),m=c=>new T.MeshLambertMaterial({color:c})
      const bucket=new T.Mesh(new T.CylinderGeometry(.17,.13,.3,20),m('#c9c333'));bucket.position.y=.15
      const pole=new T.Mesh(new T.CylinderGeometry(.014,.014,1.35,8),m('#8e8f8b'));pole.position.set(.07,.7,0);pole.rotation.z=-.16
      const sign=new T.Mesh(new T.BoxGeometry(.3,.62,.02),m('#d9c21f'));sign.position.set(.75,.31,.1);sign.rotation.x=-.2
      g.add(bucket,pole,sign)
      g.traverse(o=>o.castShadow=true)
      const f=new T.Vector3();e.camera.getWorldDirection(f);f.y=0;f.normalize()
      g.position.copy(e.camera.position).addScaledVector(f,3.4);g.position.x+=.9
      g.position.y=e.world.floor(g.position.x,g.position.z)
      e.world.scene.add(g)
      return g
    }
    window.grab=()=>{
      const gl=e.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,px=new Uint8Array(w*h*4)
      e.draw(1,.01);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px)
      return px
    }
    window.differ=(a,b)=>{
      let n=0,max=0
      for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);if(d){n++;if(d>max)max=d}}
      return n?`${n} bytes by up to ${max}`:'identical'
    }
    window.settle=(level,gild,frames=240)=>{strip.hold(level);strip.gild(gild);for(let i=0;i<frames;i++)strip.update(.016);e.draw(1,.01)}
    // Everything the Strip may write, as the room has it now.
    window.state=()=>[...strip.dials.map(d=>d.get()),...strip.tints.flatMap(t=>[t.c.r,t.c.g,t.c.b]),strip.glow.value,
      ...strip.shown.flatMap(s=>[s.group.visible,...s.parts.map(m=>m.opacity)]),...['strip','gild','tear'].map(k=>e.deck.film.u[k].value)]
  })
  const still=async name=>{
    await page.waitForTimeout(100)
    await page.evaluate(()=>e.draw(1,.01))
    await page.screenshot({path:out+name+'.jpg',quality:92})
  }
  for(const id of rooms){
    // Two untouched builds, each drawn as often as the stripped one will be.
    const noise=await page.evaluate(id=>{
      // The shadow map is redrawn when a leak comes or goes; ask the same of the control.
      const run=()=>{shot(id);const a=grab();for(let i=0;i<3;i++)e.draw(1,.01);e.renderer.shadowMap.needsUpdate=true;return [a,grab()]}
      window.plain=run()
      const again=run()
      return [differ(plain[0],again[0]),differ(plain[1],again[1])]
    },id)
    const first=await page.evaluate(id=>{
      shot(id);strip.attach(e.world);strip.reveal(prop());strip.update(.016)
      return differ(plain[0],grab())
    },id)
    if(every){
      await page.evaluate(()=>settle(1,0))
      await still('all-'+id)
    }else{
      for(const [name,level,gild] of [['0',0,0],['05',.5,0],['1',1,0],['gild',0,1]]){
        await page.evaluate(([level,gild])=>settle(level,gild),[level,gild])
        await still(id+'-'+name)
      }
      // The frame in which a pulse begins, with its tear.
      await page.evaluate(()=>{settle(0,0,400);strip.pulse(1);strip.update(.016);e.draw(1,.01)})
      await page.screenshot({path:out+id+'-tear.jpg',quality:92})
    }
    const back=await page.evaluate(id=>{
      strip.clear()
      shot(id);strip.attach(e.world);strip.reveal(prop());strip.update(.016)
      e.draw(1,.01)
      const before=state()
      settle(1,0)
      const stripped=state()
      settle(.5,1);strip.pulse(.2,.7);settle(0,0,400)
      const after=state()
      e.renderer.shadowMap.needsUpdate=true
      return {pixels:differ(plain[1],grab()),moved:stripped.filter((v,i)=>v!==before[i]).length,lost:after.filter((v,i)=>v!==before[i]).length,
        owned:before.length,level:strip.level}
    },id)
    console.log(`${id.padEnd(10)} rebuilt untouched: ${noise.join(' / ')} | attached, level 0: ${first} | given back: ${back.pixels}; `+
      `${back.owned} values owned, ${back.moved} moved at level 1, ${back.lost} not handed back, level ${back.level}`)
  }
} finally {await browser.close()}
