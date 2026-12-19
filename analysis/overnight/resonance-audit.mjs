// Does every realm visibly answer Dream Resonance?
//   node analysis/overnight/resonance-audit.mjs [id ...]      (dev server on 5193)
// Each realm's opening view is drawn three times at the same moments:
// twice untouched (the noise floor: grain, drifting particles) and once
// 1.2 s and 2.8 s after a resonance sent from the arrival point (the
// stronger of the two counts). Reports the mean
// and the share of pixels that changed beyond the floor.
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:640,height:360}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(async id=>{
      const T=await import('/node_modules/.vite/deps/three.js')
      const R=e.renderer,res=256,target=new T.WebGLRenderTarget(res,res)
      const take=send=>{
        shot(id);const w=e.world
        for(let t=6;t<6.5;t+=.05)e.draw(t,.05)
        if(send)w.resonance.send()
        const grab=()=>{const px=new Uint8Array(res*res*4)
          R.setRenderTarget(target);R.clear();R.render(w.scene,e.camera);R.readRenderTargetPixels(target,0,0,res,res,px);R.setRenderTarget(null);return px}
        for(let t=6.5;t<7.7;t+=.05)e.draw(t,.05)
        const early=grab()
        for(let t=7.7;t<9.3;t+=.05)e.draw(t,.05)
        return [early,grab()]
      }
      const a=take(false),b=take(false),c=take(true)
      const stat=(x,y)=>{let sum=0,n=0;for(let i=0;i<res*res;i++){const d=Math.abs(x[i*4]-y[i*4])+Math.abs(x[i*4+1]-y[i*4+1])+Math.abs(x[i*4+2]-y[i*4+2]);sum+=d;if(d>24)n++}return [sum/(res*res*3),100*n/(res*res)]}
      const best=(x,y)=>[0,1].map(k=>stat(x[k],y[k])).reduce((m,v)=>v[0]>m[0]?v:m)
      target.dispose()
      return {floor:best(a,b),answer:best(a,c)}
    },id)
    const f=r.floor,a=r.answer,weak=a[1]-f[1]<.5&&a[0]-f[0]<.3
    console.log(id.padEnd(11),`floor ${f[0].toFixed(2)} / ${f[1].toFixed(1)}%   answer ${a[0].toFixed(2)} / ${a[1].toFixed(1)}%`,weak?'  <- little or nothing':'')
  }
}finally{await browser.close()}
