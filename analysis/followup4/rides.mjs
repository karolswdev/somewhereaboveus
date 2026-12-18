// From repository root: node analysis/followup4/rides.mjs [mall pool gallery organ]
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='analysis/followup4/rides'
mkdirSync(dir,{recursive:true})
const ids=process.argv.slice(2)
if(!ids.length)ids.push('mall','pool','gallery','organ')
const server=await createServer({cacheDir:'/tmp/rides-vite',server:{host:'127.0.0.1',port:5403,strictPort:true,hmr:false,watch:null}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({channel:'chrome'})
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const issues=[],log={issues,paths:{},rides:{},organ:{}}
  p.on('console',m=>{if(['warning','error'].includes(m.type())){issues.push(m.text());console.warn(m.text())}})
  p.on('pageerror',err=>{issues.push(err.message);console.error(err)})
  await p.goto('http://127.0.0.1:5403/?audit&scene=mall')
  await p.waitForFunction(()=>window.audit!==undefined)
  await p.locator('#enter').click()
  await p.evaluate(()=>{
    const {engine:e,audio}=audit
    window.events=[]
    const orig=audio.play.bind(audio)
    audio.play=(kind,pos,value)=>{
      if(['splash','organ'].includes(kind))events.push({kind,pos:{...pos},value})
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
  if(ids.includes('mall')){
    await load('mall')
    for(const s of [1,-1]){
      const name=s>0?'up':'down'
      const result=await p.evaluate(s=>{
        const {engine:e}=audit,c=e.camera,w=e.world
        pose([6.37*s,s>0?1.67:6.87,s>0?-14:-27],[6.37*s,s>0?4.8:.3,s>0?-24:-17])
        const positions=[],photos=[]
        const start=w.u.tm.value
        for(let i=0;i<1110;i++){
          e.walk(1/60,0,0,false)
          if(i%60===0)positions.push(c.position.toArray())
          if([2,280,828,1109].includes(i)){
            e.draw(start+i/60,1/60)
            photos.push(capture())
          }
        }
        const end=c.position.toArray()
        for(let i=0;i<80;i++)e.walk(1/60,0,-1,false)
        return {positions,end,backedUp:c.position.toArray(),photos}
      },s)
      const {photos,...status}=result
      photos.forEach((v,i)=>save('mall-'+name+'-'+i,v))
      log.rides[name]=status
      console.log(name,status.end,status.backedUp)
      assert(Math.abs(status.end[1]-(s>0?6.87:1.67))<.04)
      assert((status.backedUp[2]-status.end[2])*s>2)
    }
  }
  async function ride(id,entry,facing,turn){
    const first=await p.evaluate(([entry,facing])=>{
      const e=audit.engine,w=e.world
      pose(entry,facing)
      return {open:!w.blocked(...entry),frame:capture()}
    },[entry,facing])
    save(id+'-stair',first.frame)
    assert(first.open)
    // Walk into each mouth with the game's actual keyboard handler. Leave
    // motion entirely to Engine.walk and the live requestAnimationFrame loop.
    await p.keyboard.down('w')
    if(turn){
      await p.waitForFunction(()=>audit.engine.camera.position.x< -2.29,null,{timeout:4200})
      await p.evaluate(()=>{
        const e=audit.engine
        pose(e.camera.position.toArray(),[-2.61,6,-11.8])
      })
    }
    await p.waitForFunction(()=>audit.engine.world.rides.active,null,{timeout:4500})
    await p.keyboard.up('w')
    const result=await p.evaluate(async()=>{
      const e=audit.engine,w=e.world,r=w.rides
      const trace=[],photos=[]
      const stops=[.047,.203,.423,.614,.774,.91,.995]
      let prev=e.camera.position.clone(),rot=e.camera.quaternion.clone(),maxStep=0,maxTurn=0
      const before=events.length
      await new Promise(resolve=>{
        function next(){
          const p=e.camera.position,q=e.camera.quaternion
          maxStep=Math.max(maxStep,p.distanceTo(prev))
          maxTurn=Math.max(maxTurn,q.angleTo(rot))
          prev.copy(p);rot.copy(q)
          if(r.progress>=stops[photos.length]){
            trace.push([r.progress,...p.toArray(),e.camera.rotation.z])
            photos.push(capture())
          }
          if(!r.active)return resolve()
          requestAnimationFrame(next)
        }
        next()
      })
      return {trace,photos,maxStep,maxTurn,events:events.slice(before),end:e.camera.position.toArray(),blocked:w.blocked(...e.camera.position.toArray()),gl:e.renderer.getContext().getError()}
    })
    const {photos,...status}=result
    photos.forEach((v,i)=>save(id+'-ride-'+i,v))
    log.rides[id]=status
    console.log(id,status)
    assert(!status.blocked&&status.events.some(v=>v.kind==='splash')&&status.gl===0)
    await p.keyboard.down('w')
    await p.waitForTimeout(330)
    await p.keyboard.up('w')
    status.free=await p.evaluate(pos=>audit.engine.camera.position.distanceTo({x:pos[0],y:pos[1],z:pos[2]}),status.end)
    assert(status.free>.32)
  }
  if(ids.includes('pool')){
    await load('pool');await snap('pool')
    await ride('pool',[5.64,1.67,-14.72],[-2.61,6.12,-14.72],true)
  }
  if(ids.includes('gallery')){
    await load('gallery');await snap('gallery')
    await ride('gallery',[.72,1.67,-16.93],[.72,4.14,-10])
    for(const s of [1,-1])await ride(s>0?'mint':'rose',[10.9*s,2.77,-21.04],[10.9*s,4.66,-13])
  }
  if(ids.includes('organ')){
    await load('organ')
    const face=()=>p.evaluate(()=>pose([-5.7,1.67,10.48],[-5.7,1.51,8]))
    const tower=()=>p.evaluate(()=>pose([0,1.67,11.7],[0,7.77,0]))
    await tower();await snap('tower-before')
    await face()
    await p.waitForFunction(()=>document.getElementById('destination').textContent.includes('Organ'))
    await p.screenshot({path:dir+'/organ-hint.jpg',quality:96})
    await snap('organ-before')
    await p.keyboard.press('5')
    await snap('organ-chord')
    await p.mouse.click(640,360)
    await p.keyboard.press('2')
    await tower()
    for(let i=0;i<4;i++){await p.waitForTimeout(286);await snap('tower-'+i)}
    log.organ=await p.evaluate(()=>({events,gl:audit.engine.renderer.getContext().getError()}))
    console.log(log.organ)
    assert.deepEqual(log.organ.events.map(ev=>ev.value),[4,3,1])
  }
  writeFileSync(dir+'/audit.json',JSON.stringify(log,null,2)+'\n')
  assert.deepEqual(issues,[])
  for(const path of Object.values(log.paths))assert.equal(path.blocked,0)
}finally{
  await browser?.close()
  await server.close()
}
