// The two lessons: silence, the wrong answer, then their own one pulse and two; filmed with sound.
//  PART=taught | silent | wrong
import {open,enter,walk,until,pulse,words,at,save,rows} from './lib.mjs'
const part=process.env.PART||'taught',dir='analysis/qa/cord/r25/Q/lessons',g=await open(dir),{page,wait}=g
await enter(g,'procession',{stage:0,known:['cord','turn'],leaks:[]})
const stop=process.env.FILM!=='0'?await g.film(part):undefined
await walk(g,'procession',1.0)
await until(page,/still have yours/,25);await wait(4500);await pulse(g);await until(page,/again/,20);await wait(3000);await pulse(g);await wait(2500);await pulse(g)
console.log('gold',await until(page,/see the gold/,40));await wait(1500);await g.shot(part+'-gold');await wait(1200);await g.shot(part+'-nod');await wait(600);await g.shot(part+'-nod2')
if(part==='silent'){await wait(75000)}
if(part==='wrong'){await pulse(g,2);await wait(1500);await g.shot('wrong-turn');await wait(6000)}
await wait(1500);await pulse(g);await wait(500);await g.shot(part+'-yes');const n=(await rows(page)).length
console.log('rain',await until(page,/raining/,40));await wait(2700);await g.shot(part+'-turn');await wait(900);await g.shot(part+'-turn2')
if(part==='wrong'){await pulse(g,1);await wait(2200);await g.shot('wrong-peer');await wait(6500)}
await wait(1500);console.log('before',(await at(page)).known);await pulse(g,2);await wait(400);await g.shot(part+'-no');await wait(4500);console.log('after',(await at(page)).known)
await stop?.()
const w=await words(page);save(dir,part,await rows(page));for(const r of w)console.log(r.t,r.say??r.ask??(r.answer?'SHOWN x'+r.answer:'PULSE '+r.pulse),'|',r.stage,r.d3,r.fr,r.do,r.known,r.open)
console.log('errors',g.errors);await g.browser.close()
