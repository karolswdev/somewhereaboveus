// The highest view levitation allows over the main path: at 20, 50 and 80%
// of each realm's path, risen as far as the game permits (capped at 26 m
// above the floor), looking toward the far end and slightly down.
//   node analysis/overnight/top-sheet.mjs <folder> [id ...]  → <folder>/<id>.jpg (3 across)
import {chromium} from 'playwright'
import fs from 'node:fs'
const [folder,...rest]=process.argv.slice(2)
const ids=rest.length?rest:JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const dir='analysis/qa/overnight/'+folder;fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:640,height:360}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const views=await p.evaluate(id=>{shot(id);const w=e.world,len=e.track.getLength(),end=e.track.getPointAt(1),start=e.track.getPointAt(0)
      e.flight.active=true
      const out=[.2,.5,.8].map(f=>{const q=e.track.getPointAt(f),x=q.x,z=q.z,y0=w.floor(x,z)+1.67;let y=Math.max(y0,q.y)
        while(y<y0+24.3&&!w.blocked(x,y+.25,z,true)&&e.flight.canGlide(w,x,y+.25+.9,z))y+=.25
        const t=f<.6?end:start;return {pos:[x,y,z],look:[t.x,Math.max(y0,y-.45*Math.hypot(t.x-x,t.z-z)),t.z],h:+(y-y0).toFixed(1)}})
      e.flight.reset(w);return out},id)
    const shots=[]
    for(const v of views){
      await p.evaluate(v=>{const c=e.camera;c.position.set(...v.pos);c.fov=70;c.updateProjectionMatrix();c.lookAt(...v.look);e.draw(6.5,.016);e.draw(6.6,.016)},v)
      await p.waitForTimeout(50);shots.push((await p.screenshot({type:'jpeg',quality:86})).toString('base64'))
    }
    const url=await p.evaluate(async shots=>{const c=document.createElement('canvas');c.width=1920;c.height=360;const g=c.getContext('2d')
      for(let n=0;n<shots.length;n++){const im=new Image();im.src='data:image/jpeg;base64,'+shots[n];await im.decode();g.drawImage(im,n*640,0)}
      return c.toDataURL('image/jpeg',.85)},shots)
    fs.writeFileSync(`${dir}/${id}.jpg`,Buffer.from(url.split(',')[1],'base64'))
    console.log(id,views.map(v=>'+'+v.h).join(' '))
  }
}finally{await browser.close()}
