// The local production build (vite preview, 6020), a fresh browser profile: three rooms new to it by the ] key, the same three after
// the page is loaded again, and Story Mode begun on it. What the display did is read every 30 ms; the glass is kept by screencast.
import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
const dir='analysis/qa/cord/r24/playthrough/built';mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']}),p=await b.newPage({viewport:{width:1280,height:720}}),err=[],out={}
p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(m.type()==='error')err.push('console: '+m.text())})
const cdp=await p.context().newCDPSession(p);let frames=[];cdp.on('Page.screencastFrame',f=>{frames.push([f.metadata.timestamp*1000,f.data]);cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})})
for(const turn of ['new','again']){
  await p.goto('http://localhost:6020/?scene='+(process.env.FROM||'masks'));await p.waitForFunction(()=>!document.getElementById('enter').disabled,null,{timeout:90000});await p.click('#enter');await p.waitForTimeout(2500)
  await p.evaluate(()=>{window.__m=[];const e=document.getElementById('loading');setInterval(()=>__m.push([Date.now(),e.hidden?0:+(+getComputedStyle(e).opacity).toFixed(2)]),30)})
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:75,maxWidth:1280,maxHeight:720,everyNthFrame:1})
  for(let i=0;i<3;i++){frames=[];await p.evaluate(()=>{__m.length=0});await p.keyboard.press('BracketRight');await p.waitForTimeout(5500)
    const m=await p.evaluate(()=>__m),up=m.filter(x=>x[1]>.05),room=new URL(p.url()).searchParams.get('scene'),got=frames.slice(),mid=up.length?(up[0][0]+up.at(-1)[0])/2:0
    if(up.length)[.25,.6].forEach((k,j)=>{const t=up[0][0]+(up.at(-1)[0]-up[0][0])*k,f=got.reduce((a,x)=>Math.abs(x[0]-t)<Math.abs(a[0]-t)?x:a);writeFileSync(`${dir}/${room}-${turn}-${j}.jpg`,Buffer.from(f[1],'base64'))})
    if(got.length)writeFileSync(`${dir}/${room}-${turn}-after.jpg`,Buffer.from(got.at(-1)[1],'base64'))
    const within=up.length?got.filter(x=>x[0]>=up[0][0]&&x[0]<=up.at(-1)[0]).map(x=>x[0]):[]
    ;(out[room]??={})[turn]={most:Math.max(...m.map(x=>x[1])),shownMs:up.length?up.at(-1)[0]-up[0][0]:0,glassFrames:within.length,longestStillMs:Math.round(Math.max(0,...within.slice(1).map((t,i)=>t-within[i])))};console.log(room,turn,JSON.stringify(out[room][turn]))}
  await cdp.send('Page.stopScreencast')
}
await p.goto('http://localhost:6020/');await p.waitForFunction(()=>!document.getElementById('story').disabled,null,{timeout:90000});await p.click('#story');await p.waitForTimeout(12000);await p.keyboard.press('KeyE');await p.waitForTimeout(600);await p.screenshot({path:dir+'/story.jpg',quality:80})
out.story=await p.evaluate(()=>({entered:document.body.classList.contains('entered'),loading:!document.getElementById('loading').hidden}));out.errors=err;console.log(JSON.stringify(out.story),'errors',err.length,err.slice(0,4))
writeFileSync(dir+'/built.json',JSON.stringify(out,null,1));await b.close()
