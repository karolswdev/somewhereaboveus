// Is anything standing in a doorway's approach?
//   node analysis/overnight/doorway-audit.mjs [id ...]      (dev server on 5193)
// For every gate, the slab of air from 0.35 m to 1.6 m in front of it (on
// the side a walker comes from), as wide as 70% of the opening and from
// 0.3 m above its sill to 80% of its height, is drawn alone against
// magenta with pilgrims, glows and other see-through things hidden. Any
// other pixel is scenery in the way: a frond, a bough, a prop, a rise in
// the ground. Reports the share of the slab covered, upper part and
// bottom fifth separately (ground rising toward a door shows only below).
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
let gates=0,flagged=0
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(async id=>{
      const T=await import('/node_modules/.vite/deps/three.js')
      shot(id);const w=e.world,R=e.renderer,res=128
      e.draw(6.5,.016)
      const target=new T.WebGLRenderTarget(res,res),px=new Uint8Array(res*res*4)
      const actors=new Set();for(const a of w.actors)a.traverse(o=>actors.add(o))
      w.scene.traverse(o=>{
        if(!(o.isMesh||o.isPoints||o.isSprite||o.isLine))return
        const m=o.material
        if(actors.has(o)||!o.isMesh||(m&&(m.transparent||m.opacity<1||m.depthWrite===false||m.blending!==T.NormalBlending)))o.visible=false
      })
      w.scene.background=new T.Color(1,0,1);w.scene.fog=null
      const out=[]
      for(const g of w.gates){
        const ax=Math.sin(g.yaw),az=Math.cos(g.yaw)
        // the walker's side: the one whose air 1.5 m out is not blocked
        e.camera.position.set(g.x,g.y+1.67,g.z)
        const free=s=>!w.blocked(g.x+ax*1.5*s,g.y+1.67,g.z+az*1.5*s)
        const side=free(1)?1:free(-1)?-1:0
        if(!side){out.push({to:g.target,note:'no free side'});continue}
        const half=g.width*.35,lo=g.y+.3,hi=g.y+Math.min(g.height,4.4)*.8
        const cam=new T.OrthographicCamera(-half,half,(hi-lo)/2,-(hi-lo)/2,0,1.25)
        cam.position.set(g.x+ax*1.6*side,(lo+hi)/2,g.z+az*1.6*side)
        cam.lookAt(g.x,(lo+hi)/2,g.z);cam.updateMatrixWorld(true)
        R.setRenderTarget(target);R.clear();R.render(w.scene,cam);R.readRenderTargetPixels(target,0,0,res,res,px)
        let up=0,low=0
        for(let v=0;v<res;v++)for(let u=0;u<res;u++){const k=(v*res+u)*4;if(px[k]>245&&px[k+1]<12&&px[k+2]>245)continue;if(v<res*.2)low++;else up++}
        out.push({to:g.target,x:+g.x.toFixed(1),z:+g.z.toFixed(1),up:100*up/(res*res*.8),low:100*low/(res*res*.2)})
      }
      R.setRenderTarget(null);target.dispose()
      return out
    },id)
    for(const g of r){gates++
      if(g.note){console.log(id.padEnd(11),'→',g.to,g.note);flagged++;continue}
      if(g.up>.3||g.low>25){flagged++;console.log(id.padEnd(11),'→',String(g.to).padEnd(11),`at (${g.x}, ${g.z})  upper ${g.up.toFixed(1)}%  bottom fifth ${g.low.toFixed(0)}%`)}
    }
  }
  console.log(gates,'gates,',flagged,'with something in the approach')
}finally{await browser.close()}
