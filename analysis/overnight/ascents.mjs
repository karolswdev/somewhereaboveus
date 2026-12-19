// The four ascents (Hall of Emergence, the Anointing's pillar, the Apex
// pendant, the Disc's heavens), filmed in the real app: one row of stills each.
//   node analysis/overnight/ascents.mjs <folder>
import {chromium} from 'playwright'
import fs from 'node:fs'
const [folder='ascents']=process.argv.slice(2),dir='analysis/qa/overnight/'+folder;fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']})
const cases=[
  ['emerge',[0.6,null,0.8],false],
  ['ritual',[0.3,5,0.4],true],
  ['apex',[0.5,null,-28],false],
  ['disc',[0,16,6],true]]
for(const [id,pos,fly] of cases){
  const p=await b.newPage({viewport:{width:960,height:540}})
  const errors=[];p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});p.on('pageerror',x=>errors.push(String(x).slice(0,160)))
  await p.goto(`http://localhost:${process.env.PORT||5193}/?audit&scene=${id}`);await p.waitForFunction(()=>!document.querySelector('#enter').disabled)
  await p.click('#enter');await p.waitForTimeout(2500)
  if(fly){await p.keyboard.press('l');await p.waitForTimeout(400)}
  const at=await p.evaluate(([x,y,z])=>{const e=audit.engine,w=e.world,c=e.camera;c.position.set(x,y??w.floor(x,z)+1.67,z);return [c.position.toArray().map(v=>+v.toFixed(1)),e.flight.active]},pos)
  await p.waitForTimeout(300)
  await p.keyboard.press('e')
  const row=[]
  for(const t of [600,2200,3800,5000,5900,7400,9900]){
    await p.waitForTimeout(t-(row.length?[600,2200,3800,5000,5900,7400,9900][row.length-1]:0))
    const st=await p.evaluate(()=>({id:audit.engine.world.id,active:audit.engine.arc.active,y:+audit.engine.camera.position.y.toFixed(1)}))
    await p.screenshot({path:`${dir}/${id}-${row.length}.jpg`,quality:84});row.push(st.id+(st.active?'*':'')+'@'+st.y)
  }
  console.log(id.padEnd(8),'from',JSON.stringify(at),'→',row.join('  '),errors.length?'| '+[...new Set(errors)].join(' ; '):'')
  await p.close()
}
await b.close()
