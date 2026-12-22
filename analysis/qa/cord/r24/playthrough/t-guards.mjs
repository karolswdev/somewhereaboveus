// r24 stream T, item 5 (its half): the bead owed for a first pulse nobody saw is still owed after the bead home; and at Vesper
// Falls, pulses whose bell cannot be heard do not push the line back.
//   SKY_URL=http://localhost:6021 node analysis/qa/cord/r24/playthrough/B/guards.mjs
import {writeFileSync} from 'node:fs'
import {open} from './t-lib.mjs'
const o=await open(),{page,wait,look,back,enter}=o,out={}
const beads=()=>page.evaluate(()=>{const t=audit.story.thread;if(!window.__b){window.__b=[];const f=t.bead.bind(t);t.bead=()=>{__b.push(+performance.now().toFixed(0));f()}}const b=__b.slice();__b.length=0;return b})
const state=()=>page.evaluate(()=>({...audit.story.thread.state,shown:+audit.story.thread.shown.toFixed(2),kicked:audit.story.thread.kicked}))
for(const [name,after] of [['missed whole, then the bead home',2800],['still running unseen, then the bead home',900]]){
  await enter('curtain',['cord']);await wait(1500);await o.follow(1.6);const b=await back();await look(b+Math.PI,-.05);await wait(300);await beads()
  await page.evaluate(()=>audit.story.thread.kick());await wait(after);const s0=await state()
  const t0=await page.evaluate(()=>{const n=performance.now();audit.story.thread.beckon();return n}),s1=await state()
  await look(b,-.35);await wait(1500);const s2=await state();await wait(3800);const s3=await state(),q=await beads()
  out[name]={before:s0,atBeckon:s1,midway:s2,after:s3,beadsMsAfterBeckon:q.map(v=>Math.round(v-t0))};console.log(name,JSON.stringify(out[name]))
}
// The bell: asked for, waited for its 0.75 s, and never decoded.
for(const [name,mode] of [['never heard','none'],['waited for and never heard','late'],['heard on the third pulse','third']]){
  await enter('citadel',['cord','pulse','turn','strip','rise','slow']);await wait(7500)
  const r=await page.evaluate(mode=>new Promise(done=>{
    const s=audit.story,B=s.below,ring=B.ring,said=[],leaked=[];let n=0,due
    B.ring=(a,b,c,d,rung)=>{n++
      if(mode==='third'&&n===3){rung(true);return}
      if(mode==='none'||mode==='third'){rung(false);return}
      due??={by:performance.now()+750};const mine=due;clearTimeout(mine.t);mine.rung=rung;mine.t=setTimeout(()=>{if(due===mine){due=undefined;mine.rung(false)}},Math.max(0,mine.by-performance.now()))}
    const seen=s.scene.seen;s.scene.seen=()=>true;s.data.stage=1;s.scene.mark=s.clock
    const say=s.slate.say.bind(s.slate);s.slate.say=(t,...r)=>{said.push([t,+(s.clock-t0).toFixed(2)]);return say(t,...r)}
    const t0=s.clock,press=()=>s.press();press();const h=setInterval(press,1000),l=setInterval(()=>{const v=s.leaked<0?null:+(s.leaked-t0).toFixed(2);if(leaked.at(-1)!==v)leaked.push(v)},16)
    setTimeout(()=>{clearInterval(h);clearInterval(l);delete B.ring;delete s.scene.seen;delete s.slate.say;done({pulses:n,line:said[0]??'NOT SAID',countedFrom:leaked,rang:s.rang})},9000)}),mode)
  out['falls, '+name]=r;console.log('falls,',name,JSON.stringify(r))
}
out.errors=o.errors;writeFileSync(`analysis/qa/cord/r24/playthrough/guards-${process.argv[2]||'after'}.json`,JSON.stringify(out,null,1));console.log(o.errors.length?'ERRORS '+o.errors.join('|'):'no errors');await o.browser.close()
