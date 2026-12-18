// Tour all 34 realms three times and compare what the renderer still holds
// each time it is back in the same realm.   (dev server on 5193)
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--js-flags=--expose-gc','--enable-precise-memory-info']})
try{
  const page=await browser.newPage({viewport:{width:640,height:360}})
  await page.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await page.waitForFunction(()=>window.shot!==undefined)
  const laps=[]
  const LAPS=+(process.env.LAPS||3)
  for(let lap=0;lap<LAPS;lap++){
    const row={}
    for(const id of ids)row[id]=await page.evaluate(id=>{
      shot(id);for(let i=0;i<4;i++)e.draw(1+i*.1,.016)
      const {memory,programs}=e.renderer.info
      return [memory.geometries,memory.textures,programs.length,Math.round((performance.memory?.usedJSHeapSize||0)/1e6)]
    },id)
    laps.push(row)
    console.log('lap',lap+1,'heap after gc',await page.evaluate(async()=>{globalThis.gc?.();await new Promise(r=>setTimeout(r,300));globalThis.gc?.();return Math.round(performance.memory.usedJSHeapSize/1e6)}),'MB')
  }
  let worst=0
  for(const id of ids){
    const [a,b,c]=[laps[0],laps[LAPS-2],laps[LAPS-1]].map(l=>l[id])
    const grew=c[0]-b[0]+c[1]-b[1]
    worst=Math.max(worst,Math.abs(grew))
    if(grew||process.argv[2]===id||process.argv[2]==='all')console.log(id.padEnd(11),'geo',a[0],b[0],c[0],' tex',a[1],b[1],c[1],' prog',a[2],b[2],c[2],' heap',a[3],b[3],c[3])
  }
  const last=laps[LAPS-1][ids[ids.length-1]],first=laps[0][ids[ids.length-1]]
  console.log('last two laps: worst growth in geometries+textures:',worst,'| programs',first[2],'→',last[2],'| heap MB',first[3],'→',last[3])
}finally{await browser.close()}
