// Stills of one realm's arrival view (or a custom view) at chosen world times.
//   node analysis/overnight/at-time.mjs <folder> <id> "<t,t,…>" ["x,y,z>lx,ly,lz@fov"]
import {chromium} from 'playwright'
import fs from 'node:fs'
const [folder,id,times,view]=process.argv.slice(2),dir='analysis/qa/overnight/'+folder;fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:960,height:540}})
const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>m.type()==='error'&&errors.push(m.text()))
await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html');await p.waitForFunction(()=>window.shot)
for(const t of times.split(',').map(Number)){
  await p.evaluate(({id,t,view})=>{shot(id,t);if(view){const [a,rest]=view.split('>'),[l,f]=rest.split('@'),c=e.camera;c.position.set(...a.split(',').map(Number));c.fov=+f||60;c.updateProjectionMatrix();c.lookAt(...l.split(',').map(Number))}e.draw(t,.016);e.draw(t,.016)},{id,t,view})
  await p.waitForTimeout(40);await p.screenshot({path:`${dir}/${id}-t${t}.jpg`,quality:88})
}
if(errors.length)console.log(errors);await b.close()
