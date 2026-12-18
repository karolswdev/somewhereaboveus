// Holes in the indoor sets: from walkable positions, can the camera see
// straight out of the world?   node analysis/overnight/hole-audit.mjs [id ...]
// The scene is drawn with a pure magenta background from a grid of walkable
// points in six directions; any magenta pixel is a gap in walls, floor or
// ceiling. Reports the worst views per realm (share of the frame).
import {chromium} from 'playwright'
const indoor=['mall','emerge','arcade','lobby','suite','wardrobe','procession','curtain','organ','cathedral','ritual','pool','gallery','masks']
const ids=process.argv.length>2?process.argv.slice(2):indoor
const rises=[0,...(process.env.RISE||'').split(',').filter(Boolean).map(Number)]
const roofs={mall:12.4,ritual:11.4,organ:18.42,cathedral:18,pool:11.93,gallery:5.96,arcade:12.5,lobby:9.5,suite:6.3,wardrobe:4.65,procession:9,curtain:8.5}
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(async({id,rises,roofs})=>{
      const T=await import('/node_modules/.vite/deps/three.js')
      shot(id);const w=e.world,R=e.renderer,[l,r,b,f]=w.bounds
      const res=96,target=new T.WebGLRenderTarget(res,res),px=new Uint8Array(res*res*4)
      const cam=new T.PerspectiveCamera(90,1,.1,2000)
      const bg=w.scene.background,fog=w.scene.fog;w.scene.background=new T.Color(1,0,1);w.scene.fog=null
      const dirs=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,.01],[0,-1,.01]],out=[]
      const step=Math.max(1.5,Math.sqrt((r-l)*(f-b)/90))
      let views=0
      for(let x=l+.6;x<r;x+=step)for(let z=b+.6;z<f;z+=step){
        e.camera.position.set(x,1.67,z)
        const ground=w.floor(x,z)+1.67
        if(w.blocked(x,ground,z))continue
        // RISE=2,4,7 also looks from those heights above the walker's eye,
        // as a levitating visitor would, up to 0.6 m under the roof.
        for(const rise of rises){
        const y=ground+rise
        if(rise&&(y>(w.ceiling?.(x,z)??roofs[id]??0)-.6||w.blocked(x,y,z,true)))continue
        for(const d of dirs){
          cam.position.set(x,y,z);cam.lookAt(x+d[0],y+d[1],z+d[2]);cam.updateMatrixWorld(true)
          R.setRenderTarget(target);R.clear();R.render(w.scene,cam);R.readRenderTargetPixels(target,0,0,res,res,px)
          let n=0;for(let i=0;i<px.length;i+=4)if(px[i]>250&&px[i+1]<5&&px[i+2]>250)n++
          views++
          if(n>4)out.push([n/(res*res),`${(100*n/(res*res)).toFixed(1)}% from (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) looking ${d.map(v=>Math.round(v)).join(',')}`])
        }
        }
      }
      R.setRenderTarget(null);w.scene.background=bg;w.scene.fog=fog;target.dispose()
      out.sort((a,b)=>b[0]-a[0])
      return {views,n:out.length,worst:out.slice(0,4).map(o=>o[1])}
    },{id,rises,roofs})
    console.log(id.padEnd(11),r.views+' views,',r.n?r.n+' see out:\n  '+r.worst.join('\n  '):'sealed')
  }
}finally{await browser.close()}
