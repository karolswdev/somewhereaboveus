// Where can a walker stand on or in water, and does the realm know it?
// For every unblocked spot on a 0.5 m grid a ray goes straight down from
// above the floor; if it meets a water sheet at or above the floor, the spot
// is "on water". Compared with Presence.submerged(), which
// decides wakes and the wading sound.   node analysis/overnight/water-audit.mjs [id…]
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones.map(z=>z.id)
const want=process.argv.slice(2)
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:640,height:360}})
await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html');await p.waitForFunction(()=>window.shot)
for(const id of want.length?want:ids){
  const r=await p.evaluate(async id=>{
    shot(id,6.5);const w=e.world,T=await import('/node_modules/.vite/deps/three.js')
    const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),[x0,x1,z0,z1]=w.bounds
    const isWater=o=>{const u=o.material?.uniforms;return !!u&&'footsteps' in u&&'lastStep' in u}
    w.scene.updateMatrixWorld(true)
    const sheets=[],lids=[];w.scene.traverse(o=>{if(!o.isMesh||!o.visible)return;if(isWater(o))sheets.push(o);else if(!o.material?.transparent&&o.material?.depthWrite!==false)lids.push(o)})
    let on=0,known=0,missed=0,phantom=0,deepest=0;const miss=[],ph=[]
    for(let x=x0+.25;x<x1;x+=.5)for(let z=z0+.25;z<z1;z+=.5){
      const f=w.floor(x,z);if(w.blocked(x,f+1.67,z))continue
      ray.set(new T.Vector3(x,f+2.4,z),down);ray.far=3.2
      // A sheet at or above the floor: the walker is on it or in it.
      const sheet=ray.intersectObjects(sheets,false).find(h=>h.point.y>f-.02)
      // Ground that covers the sheet (a bank, a deck, a stepping stone) keeps the walker dry.
      const wet=!!sheet&&!ray.intersectObjects(lids,false).some(h=>h.point.y>sheet.point.y+.015)
      const sub=w.presence.submerged(x,z)
      if(wet){on++;deepest=Math.max(deepest,sheet.point.y-f)}
      if(wet&&sub)known++
      if(wet&&!sub){missed++;miss.push([x,z,+f.toFixed(2),+sheet.point.y.toFixed(2)])}
      if(!wet&&sub){phantom++;ph.push([x,z,+f.toFixed(2)])}
    }
    const box=a=>a.length?`x ${Math.min(...a.map(q=>q[0]))}..${Math.max(...a.map(q=>q[0]))} z ${Math.min(...a.map(q=>q[1]))}..${Math.max(...a.map(q=>q[1]))}`:''
    return {on,known,missed,phantom,deepest,miss:box(miss),ph:box(ph),cells:miss,dry:ph}
  },id)
  if(process.env.DRY&&r.dry.length)console.log(r.dry.map(c=>c.join(',')).join('  '))
  if(process.env.CELLS&&r.cells.length)console.log(r.cells.map(c=>c.join(',')).join('  '))
  if(r.on||r.phantom)console.log(id.padEnd(11),`on water ${String(r.on).padStart(4)}  deepest ${r.deepest.toFixed(2)} m  wakes ${String(r.known).padStart(4)}  silent ${String(r.missed).padStart(4)} ${r.miss?'('+r.miss+')':''}  wakes on dry ${r.phantom} ${r.ph?'('+r.ph+')':''}`)
}

await b.close()
