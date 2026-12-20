import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:950,height:590}})
const issues=[]
p.on('pageerror',err=>issues.push(err.message))
p.on('console',m=>{if(['warning','error'].includes(m.type()))issues.push(m.text())})
try{
  await p.goto('http://localhost:5187/?audit')
  await p.waitForSelector('#story:enabled')
  const rows=await p.evaluate(async()=>{
    const {assemble,editList}=await import('/src/story/minute.ts')
    const rows=[]
    for(const choice of [0,1]){
      const cuts=editList(Array(6).fill(choice),!!choice)
      const buffer=await assemble(cuts,!!choice)
      const a=buffer.getChannelData(0),b=buffer.getChannelData(1)
      if(buffer.duration!==60||!a.every(x=>Number.isFinite(x)&&Math.abs(x)<1)||
          !b.every(x=>Number.isFinite(x)&&Math.abs(x)<1)||!a.some((x,i)=>Math.abs(x-b[i])>.02))throw Error('Mix')
      rows.push(cuts.map(c=>c.file).filter(Boolean))
    }
    const s=audit.story
    s.data.step=107;s.data.answers=[1,0,1,0,0,0]
    return rows
  })
  assert.deepEqual(rows,[['111','114','117','120','123','000'],['112','115','118','121','124','train']])
  console.log('PASS both 60-second masters, day insert, chosen answers, stereo and peak levels')
  await p.click('#story')
  await p.evaluate(()=>{
    const e=audit.engine
    e.camera.position.set(9.71,1.67,-12.1)
    e.camera.lookAt(12.45,1.05,-12.92);e.align()
  })
  await p.waitForFunction(()=>audit.story.atDesk)
  await p.keyboard.press('e')
  await p.waitForFunction(()=>audit.audio.speech?.source.buffer.duration===60)
  await p.waitForFunction(()=>document.querySelector('#line').textContent.includes('Two knocks'))
  await p.waitForTimeout(600)
  await p.screenshot({path:'analysis/qa/story/minute.jpg'})
  await p.waitForFunction(()=>document.querySelector('#line').textContent.includes('on the step'))
  if(process.argv.includes('--through')){
    await p.waitForFunction(()=>document.querySelector('#line').textContent.includes('I left the tape'),null,{timeout:65000})
    await p.waitForFunction(()=>audit.story.reelTime()===-1)
    console.log('PASS real-time return of the opening on the final reel')
    await p.keyboard.press('e')
    await p.waitForFunction(()=>audit.audio.speech?.source.buffer.duration===60)
  }
  await p.keyboard.press('e')
  await p.waitForFunction(()=>!audit.audio.speech&&audit.story.reelTime()===-1)
  await p.keyboard.press('e')
  await p.keyboard.press('m')
  await p.waitForTimeout(1000)
  assert(await p.evaluate(()=>!audit.audio.speech&&audit.story.data.step===107&&audit.story.reelTime()===-1))
  assert.deepEqual(issues,[])
  console.log('PASS physical playback, matching reply, stop, cancel during decode, ticket unchanged')
}finally{await b.close()}
