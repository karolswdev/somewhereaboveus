import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const root=process.env.SKY_URL||'http://localhost:4187'
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage()
  const playback=[]
  const failures=[]
  p.on('request',req=>{if(req.url().includes('/tape/'))playback.push(req.url())})
  p.on('pageerror',err=>failures.push(err.message))
  await p.goto(root)
  await p.click('#enter')
  await p.waitForTimeout(1000)
  assert.deepEqual(playback,[])
  await p.keyboard.press('m')
  await p.click('#switchMode')
  await p.waitForFunction(()=>document.querySelector('#line').textContent.startsWith('I left the tape running'))
  assert(playback[0].endsWith('/tape/000.mp3'))
  const seconds=await p.evaluate(async()=>{
    const ctx=new OfflineAudioContext(1,24000,24000)
    let total=0
    for(let i=0;i<134;i++){
      const path='/tape/'+String(i).padStart(3,'0')+'.mp3'
      const response=await fetch(path)
      if(!response.ok)throw Error(path)
      const buffer=await ctx.decodeAudioData(await response.arrayBuffer())
      const samples=buffer.getChannelData(0)
      if(buffer.duration<1||!samples.some(v=>Math.abs(v)>.04)||!samples.every(Number.isFinite))throw Error('Invalid recording '+i)
      total+=buffer.duration
    }
    return total
  })
  assert.deepEqual(failures,[])
  console.log('PASS Free Explore silent on tape bus, Story Mode fetch, 134 decoded cuts, '+seconds.toFixed(1)+' seconds')
}finally{await browser.close()}
