// The three clips for the owner, with the game's own sound: PART=lessons | again | arch | dark
import {open,enter,walk,until,pulse,words,at,rows,save} from './q-lib.mjs'
const dir='analysis/qa/cord/r25/merge/film'
for(const part of (process.env.PARTS||'lessons,again,arch,dark').split(',')){
  const g=await open(dir,{width:1280,height:720}),{page,wait}=g;let stop
  if(part==='lessons'){
    await enter(g,'procession',{stage:1,known:['cord','turn','met'],leaks:[]});await walk(g,'procession',1.6);await wait(2200);stop=await g.film(part)
    await wait(600);await pulse(g);await until(page,/again/,20);await wait(3200);await pulse(g);await until(page,/see the gold/,40);await wait(5600);await pulse(g);await until(page,/raining/,40);await wait(6200);await pulse(g,2);await wait(5500)
  }
  if(part==='again'){
    await enter(g,'pyramids',{stage:2});await walk(g,'pyramids',2.2);stop=await g.film(part);await until(page,/next room/,30);await until(page,/listen/,40);const n=(await rows(page)).length
    await until(page,/next room/,60,n);await wait(10500);await pulse(g);await wait(7000)
  }
  if(part==='arch'||part==='dark'){
    const room=part==='arch'?'curtain':'terrace';await enter(g,room,{stage:part==='arch'?2:0});if(part==='dark')await walk(g,room,16.5);else await wait(300);stop=await g.film(part)
    let since=0;await walk(g,room,40,async()=>{const a=await at(page);if(a.left!==null&&a.left<.3)since||=Date.now();return since&&Date.now()-since>(part==='arch'?4500:5500)})
    await wait(part==='arch'?6500:7500);await pulse(g,part==='arch'?1:2);await wait(4200);await walk(g,room,6);await wait(1800)
  }
  await stop();save(dir,part,await rows(page));console.log(part,JSON.stringify((await words(page)).map(r=>[r.t,r.say??r.ask??(r.answer?'keys '+r.answer:'pulse '+r.pulse)])),g.errors);await g.browser.close()
}
