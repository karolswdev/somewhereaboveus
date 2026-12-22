// The turn's edges, on the game's own Below: counted sources, levels of the story's channel, and what `ring` reports.
import {open,ticket,go} from './lib.mjs'
const {browser,page,errors}=await open();if(process.env.KIND)await page.evaluate(k=>{window.__turnKind=k},process.env.KIND)
await ticket(page,18);await page.evaluate(()=>document.getElementById('story').click());await page.waitForTimeout(5000);await go(page,'citadel');await page.waitForTimeout(4000)
const r=await page.evaluate(async()=>{
  const b=audit.story.below,a=audit.audio,c=a.ctx,w=ms=>new Promise(r=>setTimeout(r,ms)),t=b.turned,out={}
  let n=0;const cs=c.createBufferSource.bind(c),files=new Map([...t.got].map(([k,v])=>[v,k]));const log=[];c.createBufferSource=()=>{const s=cs(),st=s.start.bind(s);s.start=(...x)=>{log.push(files.get(s.buffer)||(s.loop?'object':'other'));st(...x)};return s}
  const an=c.createAnalyser();an.fftSize=2048;t.out.connect(an);const buf=new Float32Array(2048),peak=()=>{an.getFloatTimeDomainData(buf);return Math.max(...buf.map(Math.abs))}
  const only=()=>log.splice(0).filter(x=>x!=='other')
  // (a) the bell twice, 310 ms apart: one object, never louder than one alone
  b.heart(-1);await w(600)
  const run=async f=>{let m=0;const e=performance.now()+3500;await f();while(performance.now()<e){m=Math.max(m,t.through?.gain.gain.value??0);await w(8)}return +m.toFixed(3)}
  t.kind;const lvl=async f=>{const p=await run(f);await w(1500);return p}
  out.once=await lvl(async()=>{b.through('bell',2.6)});out.onceSources=only()
  out.twice=await lvl(async()=>{b.through('bell',2.6);await w(310);b.through('bell',2.6)});out.twiceSources=only()
  // (b) not decoded for 300 ms: one turn, then the bell; reported when it is heard
  const S=await import('/src/cord/below/samples.ts'),bell=S.sample(c,'bell');const maps=[];{const g=Map.prototype.get;let m;Map.prototype.get=function(k){if(k==='bell'&&g.call(this,'bell')===bell)m=this;return g.call(this,k)};S.sample(c,'bell');Map.prototype.get=g;m.delete('bell');setTimeout(()=>m.set('bell',bell),300)}
  let at=performance.now();out.late=await new Promise(r=>b.ring('bell',2.6,1,.32,h=>r([h,Math.round(performance.now()-at)])));out.lateSources=only();await w(4500)
  // (c) let go 50 ms in: never heard, and says so
  out.cut=await new Promise(r=>{b.ring('bell',2.6,1,.32,h=>r(h));setTimeout(()=>b.hush(),50)});await w(600);out.cutGone=!t.through&&![...t.live].some(x=>x.src.loop);only();await w(3500)
  // (d) a blank tape held 45 s and let go after 1: the room comes back
  b.through('static',45);await w(1000);const down=a.bed.gain.value;b.hush();await w(2500);out.held=[+down.toFixed(2),+a.bed.gain.value.toFixed(2)]
  // (e) an object held 45 s and let go: nothing left
  b.through('steps',45);await w(1500);b.hush();await w(3000);out.left=[t.live.size,!!t.through,+a.bed.gain.value.toFixed(2)]
  return out})
console.log(JSON.stringify(r,null,1),errors);await browser.close()
