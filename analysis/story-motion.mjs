// Sample the actual room update at fixed intervals around a handoff.
// The camera walks in before the ticket leaves the counter.
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const dir='analysis/qa/story/'+(process.argv[2]||'motion')
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:720,height:540}})
try{
await p.goto('http://localhost:5187/analysis/check.html')
await p.waitForFunction(()=>window.shot!==undefined)
const mount=()=>p.evaluate(async()=>{
  const {Story}=await import('/src/story.ts')
  const s=new Story()
  e.load('mall')
  s.active=true
  s.data.step=5
  s.field(e,.01,'E',()=>{})
  const {worker,root}=s.production
  const mesh=worker.children[0]
  const ticket=root.getObjectByName('Lost property · claim ticket')
  const deck=root.getObjectByName('Recorder')
  const reels=deck.children.filter(o=>o.isGroup)
  const needles=deck.children.filter(o=>o.name==='Needle')
  s.tapeLevel=()=>s.page===0?0:.8
  let frame=0
  window.motion=(stop,pickup=181)=>{
    const c=e.camera,step=1/60
    while(frame<stop){
      frame++
      const x=7.6+Math.min(1,frame/104)*2.12
      c.position.set(x,1.67,-12.1)
      c.lookAt(12.45,1.05,-12.92);e.align()
      if(frame===pickup)s.data.step++
      if(frame===stop)e.draw(frame*step,step)
      else e.world.update(frame*step,step)
    }
    return {frame,pos:ticket.position.toArray(),rot:ticket.quaternion.toArray(),scale:ticket.scale.x,
      weights:mesh.skeleton.bones.flatMap(b=>b.quaternion.toArray()),socket:worker.wrist.getWorldPosition(c.position.clone()).toArray(),reels:reels.map(o=>o.rotation.z),
      needles:needles.map(o=>o.rotation.z)}
  }
})
await mount()
const frames=[1,40,64,80,98,118,147,180,181,194,207,225,244,275,300,355]
const samples=[]
for(const frame of frames){
  samples.push(await p.evaluate(n=>motion(n),frame))
  await p.screenshot({path:dir+'/'+String(samples.length).padStart(2,'0')+'.jpg',quality:94})
}
execFileSync('ffmpeg',['-v','error','-y','-start_number','1','-i',dir+'/%02d.jpg','-vf','scale=440:-1,tile=4x4','-frames:v','1','-q:v','2',dir+'/sheet.jpg'])
const a=samples[7]
function continuous(before,after){
  assert.deepEqual(before.pos,after.pos)
  assert.deepEqual(before.rot,after.rot)
  assert.equal(before.scale,after.scale)
}
continuous(a,samples[8])
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
assert(distance(a.pos,a.socket)<.185,'Ticket has not reached sleeve')
assert(distance(samples[0].socket,a.socket)>.33,'Sleeve has not moved')
assert(samples[0].weights.length>=40,'Missing skin or cloth bones')
console.log('Wrist position at offer',a.socket,'and prop offset',distance(a.pos,a.socket))
assert(a.reels[1]<a.reels[0]&&a.reels[0]<0)
assert(a.needles.every(v=>v>.4)&&samples.at(-1).needles.every(v=>v<0))
assert(samples.every(v=>v.weights.every(Number.isFinite)))
await mount()
const early=await p.evaluate(()=>[motion(82,83),motion(83,83)])
continuous(...early)
assert(distance(early[0].socket,early[1].socket)<.06,'Wrist snapped')
console.log('PASS early and held transfer, skinned gestures, moving reels and meters')
}finally{await b.close()}
