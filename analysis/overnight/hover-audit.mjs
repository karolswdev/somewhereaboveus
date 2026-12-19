// Things that hover: every mesh (and every instance of an instanced
// casting) whose underside is a few centimetres to a few decimetres above
// whatever is drawn beneath its centre. Hanging lamps and the like sit far
// higher and are not reported; a prop meant to stand on the floor that
// was placed a little too high is.
//   [LO=0.025] [HI=0.45] node analysis/overnight/hover-audit.mjs [id ...]     (dev server on 5193)
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  let total=0
  for(const id of ids){
    const out=await p.evaluate(async({id,LO,HI})=>{
      const T=await import('/node_modules/.vite/deps/three.js')
      shot(id);const w=e.world;w.scene.updateMatrixWorld(true)
      const solid=[];w.scene.traverse(o=>{if(o.isMesh&&o.visible&&!o.material?.transparent&&o.material?.side!==T.BackSide)solid.push(o)})
      const ray=new T.Raycaster();ray.camera=e.camera
      const box=new T.Box3(),m=new T.Matrix4(),found=[]
      const test=(o,matrix,n)=>{
        if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
        box.copy(o.geometry.boundingBox).applyMatrix4(matrix)
        const sx=box.max.x-box.min.x,sy=box.max.y-box.min.y,sz=box.max.z-box.min.z
        if(sy<.25||sx>3.5||sz>3.5||sx*sz<.01)return
        const cx=(box.min.x+box.max.x)/2,cz=(box.min.z+box.max.z)/2
        // is anything of this object itself lower at its centre line? (hollow shapes)
        ray.set(new T.Vector3(cx,box.min.y+.02,cz),new T.Vector3(0,-1,0));ray.far=HI+.1
        const hits=ray.intersectObjects(solid,false).filter(h=>!(h.object===o&&(n<0||h.instanceId===n)))
        if(!hits.length)return
        const gap=box.min.y-hits[0].point.y
        if(gap>LO&&gap<HI)found.push({name:o.name||o.geometry.type,gap:+gap.toFixed(3),at:[cx,box.min.y,cz].map(v=>+v.toFixed(2)),size:[sx,sy,sz].map(v=>+v.toFixed(2)),on:hits[0].object.name||hits[0].object.geometry.type})
      }
      for(const o of solid){
        let a=o,ok=true;while(a){if(!a.visible)ok=false;a=a.parent}
        if(!ok||w.actors.some(g=>{let q=o;while(q){if(q===g)return true;q=q.parent}return false}))continue
        if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.premultiply(o.matrixWorld);test(o,m,i)}}
        else if((o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)<60000)test(o,o.matrixWorld,-1)
      }
      return found
    },{id,LO:+(process.env.LO||.025),HI:+(process.env.HI||.45)})
    total+=out.length
    const by=new Map();for(const f of out){const k=f.name+' over '+f.on;if(!by.has(k))by.set(k,[]);by.get(k).push(f)}
    console.log(id.padEnd(11),String(out.length).padStart(4),'hovering')
    for(const [k,g] of [...by].sort((a,b)=>b[1].length-a[1].length).slice(0,+(process.env.TOP||8)))
      console.log('    ',String(g.length).padStart(3)+' ×',k.slice(0,52).padEnd(52),'gap',g[0].gap,'at',g[0].at.join(','),'size',g[0].size.join('×'))
  }
  console.log(total,'in all')
}finally{await browser.close()}
