// Walk a few steps through a water and photograph the wake from above.
//   node analysis/overnight/wade.mjs <folder> "id@x,z>tx,tz" …   (walks from x,z toward tx,tz)
import {chromium} from 'playwright'
import fs from 'node:fs'
const [folder,...specs]=process.argv.slice(2),dir='analysis/qa/overnight/'+folder
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:960,height:540}})
const errors=[];p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});p.on('pageerror',x=>errors.push(String(x)))
await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html');await p.waitForFunction(()=>window.shot)
for(const spec of specs){
  const [id,rest]=spec.split('@'),[from,to]=rest.split('>').map(s=>s.split(',').map(Number))
  const r=await p.evaluate(({id,from,to})=>{
    shot(id,6.5);const w=e.world,c=e.camera
    c.position.set(from[0],w.floor(from[0],from[1])+1.67,from[1]);c.lookAt(to[0],c.position.y,to[1])
    let t=6.5,wet=0,n=0
    for(let i=0;i<150;i++){t+=1/60;e.walk(1/60,0,1,false,0);w.update(t,1/60);n++;if(w.presence.wet)wet++}
    const at=c.position.toArray().map(v=>+v.toFixed(2))
    const back=[from[0]-c.position.x,from[1]-c.position.z],l=Math.hypot(...back)||1
    c.lookAt(c.position.x+back[0]/l*2.2,c.position.y-1.9,c.position.z+back[1]/l*2.2)
    e.draw(t,.016);e.draw(t,.016)
    return {at,wet:wet+'/'+n}
  },{id,from,to})
  await p.waitForTimeout(40);await p.screenshot({path:`${dir}/${id}.jpg`,quality:90})
  console.log(id,JSON.stringify(r))
}
if(errors.length)console.log([...new Set(errors)].join('\n'))
await b.close()
