// Stream V, round 23: the five new takes in the running game, through the story's own Speech: found in the manifest by
// the exact text, fetched, decoded, and played (the take's own level measured while each is said, before the Tape fader).
// SKY_URL=http://localhost:5964 node analysis/qa/cord/r23/V/takes.mjs
import {open,ticket} from '../../r21/A/lib.mjs'
import {writeFileSync} from 'node:fs'
const dir='analysis/qa/cord/r23/V/game'
const {browser,page,errors,wait}=await open(dir,{width:960,height:540})
await page.click('#story');await wait(1500)
await ticket(page,7,2);await wait(3000)
const texts=['you don’t weigh anything here.','it can stay this hour.','i used to wait for the phone.','i can’t remember mine.','i came up here to put something off.','you still have yours.']
const out=await page.evaluate(async texts=>{
  const sp=audit.story.speech,rows=[],sleep=ms=>new Promise(r=>setTimeout(r,ms))
  for(const text of texts){
    const b=await sp.take(text).buffer
    const row={text,decoded:!!b,seconds:b&&+b.duration.toFixed(2),rate:b?.sampleRate}
    sp.say(text);await sleep(450)
    const v=sp.now;row.playing=!!v
    if(v){const an=v.src.context.createAnalyser();an.fftSize=2048;v.gain.connect(an);const d=new Float32Array(2048);let top=0,sum=0,n=0
      for(let i=0;i<20;i++){an.getFloatTimeDomainData(d);for(const x of d){top=Math.max(top,Math.abs(x));sum+=x*x;n++}await sleep(60)}
      row.peak=+top.toFixed(3);row.rms=+Math.sqrt(sum/n).toFixed(4)}
    await sleep(1800);row.ended=!sp.now;rows.push(row)
  }
  return rows
},texts)
writeFileSync(dir+'/takes.json',JSON.stringify({out,errors},null,1));console.log(JSON.stringify(out,null,0).replaceAll('},','},\n'),'errors',errors.length)
await browser.close()
