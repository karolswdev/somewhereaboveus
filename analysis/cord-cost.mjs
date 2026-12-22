// What Story Mode costs when a room is entered: the milliseconds its own code takes in the frame a room is built
// (Story.loaded) and in each of the frames after it (Story.frame), and the longest gap between two frames with the
// story on and off. A ticket is jumped to each room; the room is loaded three times and the middle run is kept.
//   SKY_URL=http://localhost:5847 node analysis/cord-cost.mjs [name] [room ...]
// Writes analysis/qa/cord/framing/cost-<name>.json. With no rooms it measures all 34 and names the five largest.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'

const root=process.env.SKY_URL||'http://localhost:5847',dir='analysis/qa/cord/framing'
const [name='run',...only]=process.argv.slice(2)
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
let route=[]
// A colleague's edit reloads the page under us: everything is set up again from here whenever that happens.
async function prime(){
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
  // Every control is known and every question answered, so nothing waits on the visitor.
  await page.evaluate(()=>{
    const s=audit.story
    Object.assign(s.data,{at:7,stage:0,known:['pulse','rise','slow','cord','turn','strip','ride','notes']})
    s.save()
    // The story's own share of a frame (always + frame, and whatever it stands people with during the draw), and the gaps between frames.
    const log=window.cost={loaded:0,frames:[],parts:{},gaps:[],on:false,now:0}
    const wrap=(o,name,as=name)=>{
      const f=o[name]
      if(typeof f!=='function')return
      o[name]=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{const ms=performance.now()-t;if(log.on){log.parts[as]=Math.max(log.parts[as]??0,ms);log.now+=as==='always'||as==='frame'||as==='stand'?ms:0}}}
    }
    const loaded=s.loaded.bind(s)
    s.loaded=()=>{const t=performance.now();loaded();log.loaded=performance.now()-t;log.frames=[];log.gaps=[];log.parts={};log.now=0;log.on=true;log.last=performance.now()}
    wrap(s,'always');wrap(s,'frame');wrap(s,'people','gold');wrap(s,'lead','trail');wrap(s.listeners,'people','stand')
    const tick=()=>{const t=performance.now();if(log.on&&log.last){log.gaps.push(t-log.last);log.frames.push(log.now);log.now=0}log.last=t;requestAnimationFrame(tick)}
    requestAnimationFrame(tick)
  })
  await page.click('#story')
  await page.waitForTimeout(1500)
}
await prime()
const rooms=only.length?only:route
const rows=[]
for(const id of rooms){
  const runs=[]
  for(let k=0;k<3;k++){
    try{
      if(!await page.evaluate(()=>!!window.cost))await prime()
      await page.evaluate(([id,at])=>{
        const s=audit.story
        Object.assign(s.data,{at,stage:9});s.save()
        // Another room first, so this one is built afresh.
        audit.load(id==='mall'?'emerge':'mall');audit.load(id)
      },[id,route.indexOf(id)])
      await page.waitForTimeout(1600)
      runs.push(await page.evaluate(()=>{
        const {loaded,frames,gaps,parts}=cost,w=audit.engine.world,[l,r,b,f]=w.bounds,cell=Math.max(.5,Math.max(r-l,f-b)/150),r1=v=>+v.toFixed(1)
        const worst=Math.max(0,...frames.slice(0,45)),which=frames.indexOf(worst)+1
        // How many frames passed before everybody was standing and the gold was down.
        return {cells:(Math.ceil((r-l)/cell)+1)*(Math.ceil((f-b)/cell)+1),span:Math.round(Math.max(r-l,f-b)),loaded:r1(loaded),worst:r1(worst),which,
          stand:r1(parts.stand??0),gold:r1(parts.gold??0),trail:r1(parts.trail??0),gap:r1(Math.max(0,...gaps.slice(1,45))),
          dressed:frames.findIndex((_,i)=>frames.slice(i+1,i+8).every(v=>v<3))+1,n:frames.length}
      }))
    }catch(err){k--;await page.waitForTimeout(800);await prime().catch(()=>{})}
  }
  // The middle of three, by the worst frame.
  runs.sort((a,b)=>a.loaded+a.worst-b.loaded-b.worst)
  rows.push({id,...runs[1]})
  console.log(id.padEnd(11),JSON.stringify(runs[1]))
}
const big=[...rows].sort((a,b)=>b.loaded+b.worst-a.loaded-a.worst).slice(0,5).map(r=>r.id)
console.log('heaviest five:',big.join(', '))
if(errors.length)console.log('errors:',[...new Set(errors)].slice(0,8))
writeFileSync(`${dir}/cost-${name}.json`,JSON.stringify({rows,big,errors:[...new Set(errors)]},null,1))
await browser.close()
