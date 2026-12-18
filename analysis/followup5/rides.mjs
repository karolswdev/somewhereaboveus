// From repository root: node analysis/followup5/rides.mjs [park mall gallery pool]
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='analysis/followup5/rides'
mkdirSync(dir,{recursive:true})
const ids=process.argv.slice(2)
if(!ids.length)ids.push('park','mall','gallery','pool')
const server=await createServer({cacheDir:'/tmp/rides5-vite',server:{host:'127.0.0.1',port:5432,strictPort:true,hmr:false,watch:null}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({channel:'chrome'})
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const issues=[],log={issues,paths:{}}
  p.on('console',m=>{if(['warning','error'].includes(m.type())){issues.push(m.text());console.warn(m.text())}})
  p.on('pageerror',err=>{issues.push(err.message);console.error(err)})
  await p.goto('http://127.0.0.1:5432/?audit&scene=mall')
  await p.waitForFunction(()=>window.audit!==undefined)
  await p.locator('#enter').click()
  await p.evaluate(()=>{
    const {engine:e,audio}=audit
    window.events=[]
    const orig=audio.play.bind(audio)
    audio.play=(kind,pos,value)=>{
      if(['splash','wade'].includes(kind))events.push({kind,pos:{...pos},value})
      return orig(kind,pos,value)
    }
    window.pose=(a,b)=>{
      e.camera.position.set(...a);e.camera.lookAt(...b)
      e.align()
    }
    window.capture=()=>{
      e.draw(e.world.u.tm.value,0)
      return e.renderer.domElement.toDataURL('image/jpeg',.965).split(',')[1]
    }
    window.sample=()=>{
      const w=e.world,{wind,progress,cocoon,choir,moisture}=w.rides
      return {t:w.u.tm.value,pos:e.camera.position.toArray(),wind,progress,cocoon,choir,moisture,gl:e.renderer.getContext().getError()}
    }
  })
  const save=(name,data)=>writeFileSync(dir+'/'+name+'.jpg',Buffer.from(data,'base64'))
  const snap=async name=>save(name,await p.evaluate(()=>capture()))
  const load=async id=>{
    log.paths[id]=await p.evaluate(id=>{
      audit.load(id)
      const e=audit.engine,w=e.world
      events.length=0
      return {blocked:e.track.getPoints(500).filter(p=>w.blocked(p.x,p.y,p.z)).length,gl:e.renderer.getContext().getError()}
    },id)
    console.log(id,log.paths[id])
  }
  const moveUntil=async (key,condition,timeout=5000)=>{
    await p.keyboard.down(key)
    await p.waitForFunction(condition,null,{timeout})
    await p.keyboard.up(key)
  }
  if(ids.includes('park')){
    await load('park')
    await p.evaluate(()=>pose([-.44,1.67,3.45],[-11.8,3.2,3.45]))
    await snap('park-station')
    await moveUntil('w',()=>audit.engine.camera.position.x< -11.04)
    await p.waitForFunction(()=>document.getElementById('destination').textContent.includes('Coaster'))
    await p.waitForTimeout(500)
    await p.screenshot({path:dir+'/park-hint.jpg',quality:96})
    const before=await p.evaluate(()=>sample())
    await p.keyboard.press('e')
    await p.waitForFunction(()=>audit.engine.world.rides.onCoaster)
    const result=await p.evaluate(async()=>{
      const e=audit.engine,w=e.world,r=w.rides
      const trace=[],photos=[]
      const stops=[.018,.04,.074,.114,.154,.204,.259,.323,.39,.45,.501,.57,.64,.695,.744,.80,.85,.882,.92,.951,.977,.992]
      let prev=e.camera.position.clone(),rot=e.camera.quaternion.clone(),maxStep=0,maxAngle=0,peakWind=0,maxHeight=0,prior=0
      const start=w.u.tm.value
      await new Promise(resolve=>{
        function next(){
          const p=e.camera.position,q=e.camera.quaternion
          if(r.progress>.01&&r.progress<.997&&w.u.tm.value>prior){
            const dt=w.u.tm.value-prior
            maxStep=Math.max(maxStep,p.distanceTo(prev)/dt)
            maxAngle=Math.max(maxAngle,q.angleTo(rot)/dt)
            maxHeight=Math.max(maxHeight,p.y)
          }
          prior=w.u.tm.value;prev.copy(p);rot.copy(q)
          peakWind=Math.max(peakWind,r.wind)
          if(r.progress>=stops[photos.length]){
            trace.push(sample())
            photos.push(capture())
          }
          if(!r.active)return resolve()
          requestAnimationFrame(next)
        }
        next()
      })
      return {trace,photos,maxStep,maxAngle,maxHeight,peakWind,duration:w.u.tm.value-start,end:sample(),blocked:w.blocked(...e.camera.position.toArray())}
    })
    const {photos,...status}=result
    photos.forEach((v,i)=>save('park-ride-'+String(i).padStart(2,'0'),v))
    log.park={before,...status}
    console.log('park',status.duration,status.maxStep,status.maxAngle,status.maxHeight,status.end)
    assert(!status.blocked&&status.duration>=30&&status.duration<32&&status.peakWind>.6&&status.maxHeight>15)
    for(const key of ['Escape','e']){
      await p.keyboard.press('e')
      await p.waitForFunction(()=>audit.engine.world.rides.progress>.04)
      await p.keyboard.press(key)
      await p.waitForFunction(()=>!audit.engine.world.rides.active,null,{timeout:2400})
      const done=await p.evaluate(()=>sample())
      assert(Math.abs(done.pos[0]-before.pos[0])<.1)
      log.park[key]=done
    }
    await snap('park-return')
    await moveUntil('s',()=>audit.engine.camera.position.x> -2.57)
  }
  if(ids.includes('mall')){
    await load('mall')
    log.mall=[]
    for(const z of [8,20])for(const s of [-1,1]){
      const x=3.1*s
      await p.evaluate(([x,z])=>pose([x,1.67,z+3.41],[x,.03,z+.8]),[x,z])
      await p.waitForTimeout(500)
      const before=await p.evaluate(()=>sample())
      await snap('mall-'+x+'-'+z+'-before')
      await moveUntil('w',()=>audit.engine.world.rides.choir>.56)
      await p.waitForTimeout(740)
      const on=await p.evaluate(()=>sample())
      await snap('mall-'+x+'-'+z+'-on')
      await moveUntil('s',()=>audit.engine.world.rides.choir<.62)
      await p.waitForTimeout(800)
      const after=await p.evaluate(()=>sample())
      log.mall.push({before,on,after})
      console.log('choir',before.choir,on.choir,after.choir)
      assert(before.choir<.15&&on.choir>.86&&after.choir<.2)
    }
  }
  async function slide(id,entry,facing,turn){
    await p.evaluate(([entry,facing])=>pose(entry,facing),[entry,facing])
    await p.keyboard.down('w')
    if(turn){
      await p.waitForFunction(()=>audit.engine.camera.position.x< -2.29,null,{timeout:4900})
      await p.evaluate(()=>pose(audit.engine.camera.position.toArray(),[-2.61,6,-11.8]))
    }
    await p.waitForFunction(()=>audit.engine.world.rides.active,null,{timeout:5300})
    await p.keyboard.up('w')
    const result=await p.evaluate(async()=>{
      const e=audit.engine,w=e.world,r=w.rides
      const trace=[],photos=[]
      const stops=[.047,.614,.774,.845,.877,.918,.963,.995]
      let peak=0
      const before=events.length
      await new Promise(resolve=>{
        function next(){
          peak=Math.max(peak,r.moisture)
          if(r.progress>=stops[photos.length]){
            trace.push(sample())
            photos.push(capture())
          }
          if(!r.active)return resolve()
          requestAnimationFrame(next)
        }
        next()
      })
      return {trace,photos,peak,events:events.slice(before),end:e.camera.position.toArray(),blocked:w.blocked(...e.camera.position.toArray()),gl:e.renderer.getContext().getError()}
    })
    const {photos,...status}=result
    photos.forEach((v,i)=>save(id+'-splash-'+i,v))
    await p.waitForTimeout(510)
    status.after=await p.evaluate(()=>sample())
    log[id]=status
    console.log(id,status.peak,status.after.moisture,status.events)
    assert(!status.blocked&&status.events.some(v=>v.kind==='splash')&&status.gl===0)
    assert(status.peak>.94&&status.after.moisture<.01)
  }
  if(ids.includes('gallery')){
    await load('gallery')
    await p.evaluate(()=>pose([4.41,1.67,-4.24],[4.41,1.86,-9.6]))
    await snap('gallery-approach')
    await p.keyboard.down('w')
    const result=await p.evaluate(async()=>{
      const trace=[],photos=[]
      const stops=[-6.57,-7.42,-7.74,-7.91,-8.25,-8.77,-9.25]
      let peak=0
      await new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(new Error('Curtain walk blocked')),4200)
        function next(){
          const m=sample()
          peak=Math.max(peak,m.moisture)
          if(m.pos[2]<=stops[photos.length]){
            trace.push(m);photos.push(capture())
          }
          if(photos.length===stops.length){clearTimeout(timeout);return resolve()}
          requestAnimationFrame(next)
        }
        next()
      })
      return {trace,photos,peak}
    })
    await p.keyboard.up('w')
    const {photos,...status}=result
    photos.forEach((v,i)=>save('gallery-veil-'+i,v))
    await p.waitForTimeout(850)
    status.behind=await p.evaluate(()=>{
      const pos=audit.engine.camera.position.toArray()
      pose(pos,[4.31,1.83,-5])
      return {sample:sample(),hz:audit.audio.veil?.frequency.value,events}
    })
    await snap('gallery-behind')
    await moveUntil('w',()=>audit.engine.camera.position.z> -6.17)
    await p.waitForTimeout(780)
    status.after=await p.evaluate(()=>({sample:sample(),hz:audit.audio.veil?.frequency.value}))
    log.curtain=status
    console.log('veil',status.peak,status.behind.hz,status.after.hz,status.behind.events.length)
    assert(status.peak>.68&&status.behind.sample.cocoon>.9&&status.after.sample.cocoon<.1)
    assert(status.behind.hz<1000&&status.after.hz>4000)
    await slide('gallery',[.72,1.67,-16.93],[.72,4.14,-10])
  }
  if(ids.includes('pool')){
    await load('pool')
    await slide('pool',[5.64,1.67,-14.72],[-2.61,6.12,-14.72],true)
  }

  writeFileSync(dir+'/audit.json',JSON.stringify(log,null,2)+'\n')
  assert.deepEqual(issues,[])
  for(const path of Object.values(log.paths))assert.equal(path.blocked,0)
}finally{
  await browser?.close()
  await server.close()
}
