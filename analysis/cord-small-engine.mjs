// The small one as the engine draws it, in the first room of the story, with that room's lights: one still from the
// concept's three-quarter angle (front left, a little above), framed on it. Drawn straight from the scene (no VHS
// pass), so the cloth's own look can be set beside the Blender render.
//   SKY_URL=http://localhost:5871 OUT=analysis/qa/cord/r18-small/engine.png node analysis/cord-small-engine.mjs
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'

const root=process.env.SKY_URL||'http://localhost:5871',out=process.env.OUT||'analysis/qa/cord/engine.png'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await (await browser.newContext({viewport:{width:1000,height:1000}})).newPage()
const errors=[];page.on('pageerror',e=>errors.push(e.message))
await page.goto(root+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:60000})
// The ticket is put at the story's ROOM-th room (default its first) and the room is walked into, as from the title.
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
const id=route[+(process.env.ROOM||0)]
await page.evaluate(at=>{const s=audit.story;Object.assign(s.data,{at,stage:0,known:['pulse','rise','slow','cord','turn','strip','ride','notes'],answers:{},leaks:[],met:[],recalls:[],ending:undefined});s.save()},route.indexOf(id))
await page.click('#story')
await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id,{timeout:60000}).catch(async()=>{await page.evaluate(id=>audit.travel(id),id)})
for(let i=0;i<30;i++){
  const st=await page.evaluate(()=>{const L=audit.story?.listeners,b=L?.being;return {room:audit.engine.world.id,small:!!L?.small,vis:L?.small?.visible,child:!!L?.child,being:!!b,dressed:b?.dressed,kids:L?.small?.children?.length}})
  if(process.env.TRACE)console.log(JSON.stringify(st))
  if(st.small&&st.dressed)break
  await page.waitForTimeout(1000)
}
// Seen, whether or not it has come out yet.
await page.evaluate(()=>{audit.story.listeners.small.visible=true})
await page.waitForTimeout(2500)
const png=await page.evaluate(post=>{
  const e=audit.engine,a=audit.story.listeners.small,r=e.renderer,c0=e.camera
  const V=c0.position.constructor,cam=c0.clone()
  // The box its cloth fills, in the room.
  a.updateMatrixWorld(true)
  let y0=1e9,y1=-1e9
  // Its robe (the first child) from the foot to the throat, and the hood above it: crown is its height at rest.
  const robe=a.children[0];robe.geometry.computeBoundingBox()
  const b=robe.geometry.boundingBox.clone().applyMatrix4(robe.matrixWorld);y0=b.min.y;y1=y0+(b.max.y-b.min.y)*1.36
  const h=y1-y0,at=new V(a.position.x,y0+h*.52,a.position.z)
  // Front is its +z; the concept looks from its front left and a little above.
  const head=robe.children.find(c=>c.type==='Group')??robe,fw=new V(0,0,1).transformDirection(head.matrixWorld),yaw=Math.atan2(fw.x,fw.z),d=new V(-2,1-.74,1.65).normalize(),dw=new V(d.x*Math.cos(yaw)+d.z*Math.sin(yaw),d.y,-d.x*Math.sin(yaw)+d.z*Math.cos(yaw))
  cam.fov=30;cam.aspect=1;cam.near=.05;cam.far=200
  const dist=h*.62/Math.tan(cam.fov*Math.PI/360)
  cam.position.copy(at).addScaledVector(dw,dist);cam.lookAt(at);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  // Whatever of the room stands between it and the camera is set aside for the still (a curtain, a pillar).
  const mine=new Set();a.traverse(o=>mine.add(o))
  const hidden=[],B=b.constructor,pt=new V()
  e.world.scene.traverse(o=>{
    if(!o.isMesh||mine.has(o)||!o.visible||!o.geometry?.attributes?.position)return
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    const ob=new B().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
    for(let k=1;k<24;k++){pt.lerpVectors(cam.position,at,k/24);if(ob.containsPoint(pt)){hidden.push(o);o.visible=false;break}}
  })
  const w=r.domElement.width,ht=r.domElement.height
  let url
  if(post){
    // Through the game's own film (its bloom and halation): its camera is put where ours is for one frame.
    const keep={p:c0.position.clone(),q:c0.quaternion.clone(),fov:c0.fov,aspect:c0.aspect}
    c0.position.copy(cam.position);c0.quaternion.copy(cam.quaternion);c0.fov=cam.fov;c0.aspect=r.domElement.width/r.domElement.height;c0.updateProjectionMatrix();c0.updateMatrixWorld()
    e.deck.composer.render(1/60)
    url=r.domElement.toDataURL('image/png')
    c0.position.copy(keep.p);c0.quaternion.copy(keep.q);c0.fov=keep.fov;c0.aspect=keep.aspect;c0.updateProjectionMatrix()
  }else{
    r.setSize(1000,1000,false);r.render(e.world.scene,cam)
    url=r.domElement.toDataURL('image/png')
    r.setSize(w,ht,false)
  }
  for(const o of hidden)o.visible=true
  return url
},!!process.env.POST)
writeFileSync(out,Buffer.from(png.split(',')[1],'base64'))
console.log('engine still',out,errors.length?'ERRORS '+errors.join(' | '):'')
await browser.close()
