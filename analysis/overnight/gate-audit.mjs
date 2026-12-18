// Look into every gate from 4 m in front and report scenery that pokes
// into its opening or passage.   node analysis/overnight/gate-audit.mjs [id ...]
// (dev server on 5193). The portal's own recess, mist and frame are shader
// meshes; any other opaque thing a ray meets first, inside the inner 70 % of
// the opening, is listed with its hit count (of 400 rays).
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
let flagged=0
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(async id=>{
      const T=await import('/node_modules/.vite/deps/three.js')
      shot(id);const w=e.world,out=[]
      w.scene.updateMatrixWorld(true)
      for(const g of w.gates){
        const c=Math.cos(g.yaw),s=Math.sin(g.yaw),lat=[c,-s],dep=[s,c]
        const f=Math.sign((w.start[0]-g.x)*dep[0]+(w.start[2]-g.z)*dep[1])||1
        const eye=new T.Vector3(g.x+f*dep[0]*4,g.y+1.67,g.z+f*dep[1]*4),found=new Map()
        for(let i=0;i<20;i++)for(let j=0;j<20;j++){
          const u=(i/19-.5)*.7*g.width,v=.25+(j/19)*(.6*g.height-.25)
          const target=new T.Vector3(g.x+lat[0]*u,g.y+v,g.z+lat[1]*u)
          const rc=new T.Raycaster(eye,target.clone().sub(eye).normalize(),0,6.6);rc.camera=w.camera
          for(const h of rc.intersectObjects(w.scene.children,true)){
            const o=h.object,m=o.material
            if(!o.visible||!m||o.isPoints||o.isLine||o.isSprite)continue
            // The portal's own face or recess: nothing beyond it is seen.
            if(m.isShaderMaterial&&/Shape|Extrude/.test(o.geometry.type))break
            if(m.isShaderMaterial||m.transparent)continue
            const depth=-f*((h.point.x-g.x)*dep[0]+(h.point.z-g.z)*dep[1])
            if(depth<-.9)continue  // in front of the frame: a visitor, a lamp, a rail
            const k=o.geometry.type+(h.instanceId!==undefined?'#'+h.instanceId:'')+' '+(m.color?'#'+m.color.getHexString():'')+' n='+o.geometry.attributes.position.count
            found.set(k,(found.get(k)||0)+1);break
          }
        }
        const list=[...found].filter(([,n])=>n>=4)
        if(list.length)out.push(`${id}@${eye.x.toFixed(1)},${eye.y.toFixed(2)},${eye.z.toFixed(1)}>${g.x.toFixed(1)},${(g.y+1.9).toFixed(1)},${g.z.toFixed(1)}@60  `+list.map(([k,n])=>k+' ×'+n).join('; '))
      }
      return out
    },id)
    flagged+=r.length
    if(r.length)console.log(id+'\n  '+r.join('\n  '))
  }
}finally{await browser.close()}
console.log(flagged+' gate(s) flagged')
