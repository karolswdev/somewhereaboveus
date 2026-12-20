import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='analysis/qa/stage'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const issues=[]
try{
const p=await b.newPage({viewport:{width:760,height:480}})
p.on('pageerror',err=>issues.push(err.message))
p.on('console',m=>{if(m.type()==='error')issues.push(m.text())})
await p.goto('http://localhost:5187/analysis/check.html')
await p.waitForFunction(()=>window.shot!==undefined)
const ids=await p.evaluate(async()=>{
  const {book}=await import('/src/story/book.ts')
  localStorage.clear()
  return book.map(b=>b.room)
})
for(const id of (process.argv.length>2?process.argv.slice(2):ids)){
 const report=await p.evaluate(async id=>{
  const T=await import('/node_modules/three/build/three.module.js')
  const {Story}=await import('/src/story.ts')
  const {book}=await import('/src/story/book.ts')
  const {cast}=await import('/src/story/cast.ts')
  const s=new Story()
  e.load(id)
  s.active=true
  s.data.step=5+3*book.findIndex(b=>b.room===id)
  s.data.answers=[1,0,1,1,0,1]
  s.field(e,.01,'E',()=>{})
  const {root,offer,performance}=s.production
  const object=root.getObjectByName('Lost property · '+cast[id].item)
  const size=new T.Box3().setFromObject(object).getSize(new T.Vector3())
  const dim=Math.max(...size.toArray())
  if(!(dim>.3&&dim<.6))throw Error(id+' size '+dim)
  const c=e.camera,w=e.world
  window.end=async outcome=>{
    const {doors}=await import('/src/story/save.ts')
    s.data.step=107;s.data.answers[5]=Number(outcome===1)
    if(outcome===2){
      s.data.nights.fill(63);s.data.legs.fill(5);s.data.crossed=[...doors]
    }
    const desk=root.children[0]
    c.position.copy(offer).add(new T.Vector3(0,.15,2.77).applyQuaternion(desk.quaternion))
    c.position.z=-12
    c.lookAt(13,1.55,-12);e.align()
    for(let i=0;i<100;i++)w.update(1+i*.05,.05)
    e.draw(6,.016)
    const byName=n=>root.getObjectByName(n)?.visible
    if(byName('Last train')!==(outcome===1)||byName('Late shift')!==(outcome===0)||byName('Day off')!==(outcome===2))throw Error('Desk state '+outcome)
  }
  const direction=offer.clone().set(...w.start).sub(offer)
  direction.y=0
  c.position.copy(offer).addScaledVector(direction.normalize(),3)
  c.position.y=offer.y+.12
  const frame=offer.clone().lerp(root.getObjectByName(cast[id].name).position,.36)
  frame.y=offer.y-.42
  if(id==='mall'){c.position.set(7.5,1.67,-12);frame.set(13,1.78,-12)}
  c.lookAt(frame)
  e.align()
  e.draw(1,.02);e.draw(2,.02)
  window.act=()=>{
    if(!performance)return false
    const piece=root.getObjectByName('Night theatre · '+id)
    const v=performance.target.clone()
    c.position.copy(v).add(v.clone().set(0,.1,3.8).applyQuaternion(piece.quaternion))
    c.lookAt(v);e.align()
    s.data.step++;s.data.ready=true
    for(let i=0;i<100;i++)w.update(2+i*.05,.05)
    s.field(e,.05,'E',()=>{})
    if(!s.canRead)throw Error('Performance failed '+id)
    e.draw(7,.02)
    return true
  }
  window.finish=()=>{
    const {finish,action}=s.production
    const v=finish.clone().sub(action)
    v.y=0
    c.position.copy(finish).addScaledVector(v.normalize(),-3.6)
    c.position.y+=.19
    c.lookAt(finish)
    e.align()
    s.data.step=7+3*book.findIndex(b=>b.room===id)
    s.data.ready=false
    s.field(e,.016,'E',()=>{})
    for(let i=0;i<85;i++)w.update(8+i*.05,.05)
    e.draw(12.3,.02)
  }
  return {id,dim:dim.toFixed(2)}
 },id)
 const shot=async n=>p.screenshot({path:dir+'/'+n+'.jpg',quality:92})
 await shot('role-'+id)
 if(await p.evaluate(()=>act()))await shot('set-'+id)
 await p.evaluate(()=>finish());await shot('return-'+id)
 if(id==='mall'){
   for(let j=0;j<3;j++){
     await p.evaluate(i=>window.end(i),j)
     await shot('desk-'+j)
   }
 }
 console.log(report)
}
assert.deepEqual(issues,[])
}finally{await b.close()}
