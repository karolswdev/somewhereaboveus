// Film a realm's answer to Dream Resonance from its arrival view.
//   node analysis/overnight/resonance-film.mjs <out.jpg> <id> [ages...]   default ages 0 1.2 2.4 3.6
import {chromium} from 'playwright'
import fs from 'node:fs'
const [out,id,...rest]=process.argv.slice(2),ages=rest.length?rest.map(Number):[0,1.2,2.4,3.6]
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:960,height:540}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  await p.evaluate(id=>{shot(id);for(let t=6;t<6.5;t+=.05)e.draw(t,.05);window.clock=6.5},id)
  const shots=[]
  for(const age of ages){
    await p.evaluate(age=>{if(age>0&&e.world.resonance.start<0)e.world.resonance.send();for(;window.clock<6.5+age;window.clock+=.05)e.draw(window.clock,.05)},age)
    await p.waitForTimeout(60);shots.push((await p.screenshot({type:'jpeg',quality:88})).toString('base64'))
  }
  const url=await p.evaluate(async shots=>{const c=document.createElement('canvas');c.width=960*shots.length;c.height=540;const g=c.getContext('2d')
    for(let n=0;n<shots.length;n++){const im=new Image();im.src='data:image/jpeg;base64,'+shots[n];await im.decode();g.drawImage(im,n*960,0)}
    return c.toDataURL('image/jpeg',.86)},shots)
  fs.writeFileSync(out,Buffer.from(url.split(',')[1],'base64'))
}finally{await browser.close()}
