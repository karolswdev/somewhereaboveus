// ASCII plan of one patch of a realm: '#' blocked, 'X' walkable but with
// something solid between knee and eye (slice-lib.js), '.' clear.
//   node analysis/overnight/slice.mjs <id> <x0> <x1> <z0> <z1> [step]
import {chromium} from 'playwright'
const [id,x0,x1,z0,z1,step=.5]=process.argv.slice(2).map((v,i)=>i?+v:v)
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage()
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  console.log(await p.evaluate(async({id,x0,x1,z0,z1,step})=>{
    const {slicer}=await import('/analysis/overnight/slice-lib.js')
    shot(id);const w=e.world,slice=slicer(e),levels=new Map()
    let out=''
    for(let z=z1;z>=z0-1e-6;z-=step){
      for(let x=x0;x<=x1+1e-6;x+=step){
        e.camera.position.set(x,1.67,z)
        const y=w.floor(x,z)
        if(w.blocked(x,y+1.67,z)){out+='#';continue}
        const k=Math.round(y/.2)
        if(!levels.has(k))levels.set(k,slice.level(k*.2))
        out+=levels.get(k)(x,z)?'X':'.'
      }
      out+=' '+z.toFixed(1)+'\n'
    }
    slice.done()
    return out
  },{id,x0,x1,z0,z1,step}))
}finally{await browser.close()}
