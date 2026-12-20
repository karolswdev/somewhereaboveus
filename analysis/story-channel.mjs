import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const b=await chromium.launch({channel:'chrome'})
const dir='analysis/qa/story/left'
mkdirSync(dir,{recursive:true})
const p=await b.newPage({viewport:{width:1080,height:690}})
const errors=[]
p.on('pageerror',err=>errors.push(err.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
const shot=name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:92})
try{
  await p.goto('http://localhost:5187/?audit')
  await p.waitForSelector('#story:enabled')
  await p.evaluate(()=>{
    const d=audit.story.data
    d.step=107;d.answers=[1,0,0,1,1,0]
    d.prints=[[0,190,0],[12,190,80],[24,190,42],[30,177,142],[30,161,39],[16,158,40],[1,147,41],[1,131,64]]
  })
  await p.click('#story')
  const rooms=await p.evaluate(async()=>(await import('/src/story/other-ear.ts')).listeners)
  for(const [i,id] of rooms.entries()){
    if(i)await p.evaluate(id=>audit.load(id),id)
    await p.waitForFunction(()=>audit.story.speaker)
    await p.evaluate(()=>{
      const e=audit.engine,p=audit.story.speaker
      const d=p.clone().set(...e.world.start).sub(p).setY(0).normalize()
      e.camera.position.copy(p).addScaledVector(d,2.4)
      e.camera.position.y+=1.67
      e.camera.lookAt(p.x,p.y+(e.world.id==='apex'?1.68:1.18),p.z)
      e.align()
    })
    await p.waitForFunction(i=>audit.audio.take===127+i&&audit.audio.speech,i,{timeout:7000})
    await p.waitForTimeout(770)
    await shot(id)
    if(i===0){
      await p.keyboard.press('j')
      await p.waitForSelector('#journal[open]')
      assert.equal(await p.evaluate(()=>audit.story.data.heard),0)
      await p.keyboard.press('Escape')
      await p.waitForFunction(()=>audit.audio.take===127&&audit.audio.speech)
      await p.waitForFunction(()=>audit.story.data.heard===1)
      console.log('PASS interrupted headphones, retune in place and full playback')
    }
    assert.equal(await p.evaluate(()=>audit.story.data.reverse),(2<<i)-1)
    console.log('PASS left channel',id)
  }
  await p.waitForFunction(()=>audit.audio.take===133&&audit.audio.speech)
  await p.keyboard.press('j')
  await p.waitForSelector('#journal[open]')
  assert.equal(await p.evaluate(()=>audit.story.data.heard&64),0)
  await p.keyboard.press('Escape')
  await p.waitForFunction(()=>audit.audio.take===133&&audit.audio.speech)
  await p.waitForFunction(()=>audit.story.data.heard&64)
  await p.keyboard.press('j')
  await p.getByText('The other ear',{exact:false}).first().click()
  await p.waitForTimeout(380)
  assert(await p.evaluate(()=>{
    const insert=document.querySelector('#pages .leader').getBoundingClientRect()
    return insert.top>document.querySelector('#journalTitle').getBoundingClientRect().bottom&&insert.height>20
  }))
  await shot('journal')
  await p.getByText('The missing frames',{exact:true}).click()
  await p.waitForFunction(()=>audit.audio.take===133&&audit.audio.speech)
  await p.reload()
  await p.waitForFunction(()=>window.audit)
  assert.equal(await p.evaluate(()=>audit.story.data.reverse),63)
  const outcomes=await p.evaluate(async()=>{
    const {recording}=await import('/src/story/book.ts')
    const {parse}=await import('/src/story/save.ts')
    const {editList,assemble}=await import('/src/story/minute.ts')
    const d=parse(JSON.stringify(audit.story.data))
    const reel=editList(d.answers,false)
    const a=await assemble(reel,false,d.prints),b=await assemble(reel,false,[])
    const one=a.getChannelData(0),two=b.getChannelData(0)
    if(!one.slice(18*24000,24*24000).some((v,i)=>Math.abs(v-two[i+18*24000])>.05))throw Error('Missing footsteps')
    return [[0,0,0,0,0],d.answers,[1,1,1,1,1]].map(row=>recording(103,row).take)
  })
  assert.deepEqual(outcomes,[125,103,126])
  assert.deepEqual(errors,[])
  console.log('PASS splice, journal replay, save reload, three Disc revelations and personal mix')
}finally{await b.close()}
