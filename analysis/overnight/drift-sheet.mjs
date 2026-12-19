// What Dream Drift shows: five frames along each realm's drift, at 15, 35,
// 55, 75 and 92% of the way.   node analysis/overnight/drift-sheet.mjs <folder> [id ...]
// → analysis/qa/overnight/<folder>/<id>.jpg (five frames side by side)
import {chromium} from 'playwright'
import fs from 'node:fs'
const [folder,...rest]=process.argv.slice(2)
const ids=rest.length?rest:JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const dir='analysis/qa/overnight/'+folder;fs.mkdirSync(dir,{recursive:true})
const [W,H]=(process.env.VIEW||'640x360').split('x').map(Number)
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:W,height:H}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    await p.evaluate(id=>{shot(id);window.clock=6.5},id)
    const shots=[]
    for(const f of (process.env.FRACS?process.env.FRACS.split(',').map(Number):[.15,.35,.55,.75,.92])){
      await p.evaluate(f=>{
        const len=e.track.getLength()
        // settle the gaze over the two seconds before the sample point
        e.distance=Math.max(0,f*len-2.76)
        for(let i=0;i<120;i++){e.fly(1/60);clock+=1/60;if(i%6===0)e.world.update(clock,.1)}
        e.draw(clock,.016);e.draw(clock,.016)
      },f)
      await p.waitForTimeout(50);shots.push((await p.screenshot({type:'jpeg',quality:86})).toString('base64'))
    }
    const url=await p.evaluate(async ({shots,W,H})=>{const c=document.createElement('canvas');c.width=W*shots.length;c.height=H;const g=c.getContext('2d')
      for(let n=0;n<shots.length;n++){const im=new Image();im.src='data:image/jpeg;base64,'+shots[n];await im.decode();g.drawImage(im,n*W,0)}
      return c.toDataURL('image/jpeg',.85)},{shots,W,H})
    fs.writeFileSync(`${dir}/${id}.jpg`,Buffer.from(url.split(',')[1],'base64'))
  }
}finally{await browser.close()}
