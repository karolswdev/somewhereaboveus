// Is the low end in the recordings the game's own? The level of the master in bands, read inside the page, story on and off.
import {open,go} from './lib.mjs'
const {browser,page,wait}=await open()
const read=()=>page.evaluate(async()=>{const a=audit.audio,c=a.ctx,out={}
  for(const [n,node] of [['master',a.master],['bed',a.bed],['recording',a.recording],['music',a.music],['ambience',a.ambience]]){if(!node)continue
    for(const [b,t,f] of [['<90','lowpass',90],['>200','highpass',200]]){const q=[0,1].map(()=>{const x=c.createBiquadFilter();x.type=t;x.frequency.value=f;return x}),z=c.createAnalyser();z.fftSize=32768;node.connect(q[0]).connect(q[1]).connect(z);await new Promise(r=>setTimeout(r,900));const d=new Float32Array(32768);z.getFloatTimeDomainData(d);out[n+b]=+(10*Math.log10(d.reduce((s,v)=>s+v*v,0)/d.length)).toFixed(1);node.disconnect(q[0])}}
  return {...out,weight:audit.story.below.weight,heart:audit.story.below.level}})
await go(page,'citadel');await wait(1500);console.log('citadel, in the story',await read())
await page.evaluate(()=>audit.story.below.heart=()=>{});await page.evaluate(()=>{audit.story.below.weight=-1});await wait(1500);console.log('the heart stopped',await read())
await browser.close()
