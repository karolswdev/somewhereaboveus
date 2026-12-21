// Scratch: the tape-over in the real story, driven through /?audit. Stills game-<room>-<moment>.jpg beside this file.
import {chromium} from 'playwright'
const root=process.env.SKY_URL||'http://localhost:5923',out='analysis/qa/cord/tapeover'
const rooms=process.argv.slice(2).length?process.argv.slice(2):['mall','masks','apex','park']
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const page=await browser.newPage({viewport:{width:1280,height:720}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,300))})
await page.addInitScript(()=>{
  const Real=window.WebSocket
  window.WebSocket=function(url,protocols){
    if([protocols].flat().includes('vite-hmr'))return {addEventListener(){},removeEventListener(){},send(){},close(){},readyState:0}
    return new Real(url,protocols)
  }
})
try{
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:60000})
  await page.evaluate(()=>{
    const s=audit.story
    Object.assign(s.data,{at:33,stage:0,known:['cord','pulse','rise','slow','strip','turn']})
    s.save()
  })
  await page.click('#story')
  await wait(1500)
  const state=()=>page.evaluate(()=>{
    const {story:s,engine:e}=audit,u=e.deck.film.u,g=e.deck.composer.passes[1]
    return {room:e.world.id,level:+s.strip.level.toFixed(3),tear:+u.tear.value.toFixed(2),torn:u.torn.value,hiss:+u.hiss.value.toFixed(2),through:u.through.value,
      ghosts:g.constructor.name+':'+g.enabled,thing:s.object?.group.name,shown:s.object?.group.visible,scale:s.object?.group.scale.x}
  })
  for(const id of rooms){
    await page.evaluate(id=>audit.travel(id),id)
    await wait(300)
    await page.waitForFunction(()=>!audit.target,null,{timeout:20000})
    await wait(1200)
    // Stand where the thing can be seen, as a player who had walked up to it.
    await page.evaluate(()=>{
      const {story:s,engine:e}=audit,o=s.object?.group
      if(!o)return
      const b=new (e.camera.position.constructor)(),c=o.getWorldPosition(b),p=e.camera.position
      const dx=p.x-c.x,dz=p.z-c.z,d=Math.hypot(dx,dz)||1,r=3.2
      p.set(c.x+dx/d*r,p.y,c.z+dz/d*r);e.yaw=Math.atan2(p.x-c.x,p.z-c.z);e.pitch=-.28
    })
    await wait(400)
    console.log(id,'before',JSON.stringify(await state()))
    const answered=await page.evaluate(()=>audit.story.leak(1.9))
    await wait(250);await page.screenshot({path:`${out}/game-${id}-1-tear.jpg`,quality:90})
    await wait(900);await page.screenshot({path:`${out}/game-${id}-2-hold.jpg`,quality:90})
    console.log(id,'answered',answered,JSON.stringify(await state()))
    await wait(1900);await page.screenshot({path:`${out}/game-${id}-3-fade.jpg`,quality:90})
    await wait(1800)
    console.log(id,'after',JSON.stringify(await state()))
  }
}finally{
  console.log('errors',[...new Set(errors)].slice(0,12))
  await browser.close()
}
