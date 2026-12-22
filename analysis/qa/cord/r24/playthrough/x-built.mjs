// The production build (vite preview): a cold crossing by the ] key, then the same one known.
import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1280,height:720}}),err=[]
p.on('pageerror',e=>err.push(e.message))
for(const turn of ['first','loaded again']){
  await p.goto('http://localhost:6020/?scene=masks');await p.waitForFunction(()=>!document.getElementById('enter').disabled,null,{timeout:90000});await p.click('#enter');await p.waitForTimeout(2500)
  const o=[];for(let i=0;i<3;i++){await p.keyboard.press('BracketRight');let most=0;const t=Date.now();while(Date.now()-t<5000){most=Math.max(most,await p.evaluate(()=>{const e=document.getElementById('loading');return e.hidden?0:+getComputedStyle(e).opacity}));await p.waitForTimeout(30)}o.push(new URL(p.url()).searchParams.get('scene')+' '+most.toFixed(2))}
  console.log(turn,o.join(' | '))}
console.log('page errors',err);await b.close()
