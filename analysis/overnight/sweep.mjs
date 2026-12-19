// Off-angle sweep: for every realm, stills a walking visitor would see but a
// landing shot never shows — look back, look up, sideways from mid-path, and
// a levitated look down.   node analysis/overnight/sweep.mjs <folder> [id ...]
// Needs `npm run dev -- --port 5193 --strictPort` (or PORT=...).
// Extra views: id@x,y,z>x,y,z[@fov]  e.g.  pool@0,1.6,4>3,0,-2@60
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones.map(z=>z.id)
const folder='analysis/qa/overnight/'+(process.argv[2]||'sweep')
const args=process.argv.slice(3)
fs.mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const problems=[]
try{
  const page=await browser.newPage({viewport:{width:960,height:540}})
  page.on('pageerror',err=>problems.push(String(err)))
  page.on('console',m=>{if(['warning','error'].includes(m.type()))problems.push(m.text().slice(-600))})
  await page.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await page.waitForFunction(()=>window.shot!==undefined)
  const still=async(id,name,view)=>{
    const info=await page.evaluate(({id,view})=>{
      const t=view.t??6.5
      if(e.world?.id!==id)shot(id,t)
      const {world:w,camera:c}=e
      const s=w.start,l=w.look,path=w.path
      const d=[l[0]-s[0],0,l[2]-s[2]],n=Math.hypot(d[0],d[2])||1;d[0]/=n;d[2]/=n
      let pos=s,look=l
      if(view.kind==='back')look=[s[0]-d[0]*10,s[1]+.6,s[2]-d[2]*10]
      if(view.kind==='up')look=[s[0]+d[0]*4,s[1]+7,s[2]+d[2]*4]
      if(view.kind==='down')look=[s[0]+d[0]*3,s[1]-3.2,s[2]+d[2]*3]
      if(view.kind==='mid'||view.kind==='mid2'){
        const a=path[Math.floor(path.length*(view.kind==='mid'?.4:.75))]||s,b=path[Math.min(path.length-1,Math.floor(path.length*(view.kind==='mid'?.4:.75))+1)]||l
        const f=[b[0]-a[0],b[2]-a[2]],m=Math.hypot(...f)||1,side=view.kind==='mid'?1:-1
        pos=[a[0],w.floor(a[0],a[2])+1.67,a[2]];look=[a[0]-f[1]/m*8*side,pos[1]+.8,a[2]+f[0]/m*8*side]
      }
      if(view.kind==='end'){const a=path[path.length-1]||s,b=path[Math.max(0,path.length-3)]||l;pos=[a[0]*.9+b[0]*.1,a[1],a[2]*.9+b[2]*.1];look=[s[0],s[1]+1.2,s[2]]}
      if(view.kind==='side'){const a=path[Math.floor(path.length*.6)]||s;pos=[a[0],w.floor(a[0],a[2])+1.67,a[2]];look=[a[0]+d[2]*8,pos[1]+2.5,a[2]-d[0]*8]}
      if(view.kind==='top'||view.kind==='topback'){
        // As high as Lucid Levitation climbs from the middle of the path.
        const a=path[Math.floor(path.length*.45)]||s
        c.position.set(a[0],w.floor(a[0],a[2])+1.67,a[2]);e.flight.reset(w);e.flight.toggle(w)
        for(let i=0;i<1500;i++)e.walk(1/60,0,0,false,1)
        const f=view.kind==='top'?1:-1
        pos=[c.position.x,c.position.y,c.position.z];look=[pos[0]+f*d[0]*10,pos[1]-6,pos[2]+f*d[2]*10]
        e.flight.reset(w)
      }
      if(view.kind==='exit'){
        // Three metres short of the last gate on the path, looking into it.
        const z=path[path.length-1]||s;let a=z
        for(let i=path.length-1;i>=0;i--){a=path[i];if(Math.hypot(a[0]-z[0],a[2]-z[2])>3)break}
        const n=Math.hypot(a[0]-z[0],a[2]-z[2])||1,k=3/n
        pos=[z[0]+(a[0]-z[0])*k,w.floor(z[0],z[2])+1.67+(a[1]-z[1])*k,z[2]+(a[2]-z[2])*k];look=[z[0],z[1]+.9,z[2]]
      }
      if(view.kind==='midup'||view.kind==='endup'){
        // Straight overhead, a little forward: what is above you along the way.
        const i=Math.floor((path.length-1)*(view.kind==='midup'?.5:.92)),a=path[i]||s,b=path[Math.max(0,i-1)]||s
        const f=[a[0]-b[0],a[2]-b[2]],m=Math.hypot(...f)||1
        pos=[a[0],w.floor(a[0],a[2])+1.67,a[2]];look=[a[0]+f[0]/m*2.2,pos[1]+6,a[2]+f[1]/m*2.2]
      }
      if(view.kind==='high'){pos=[s[0],s[1]+(view.rise||7),s[2]];look=[s[0]+d[0]*12,s[1]-1,s[2]+d[2]*12]}
      if(view.pos){pos=view.pos;look=view.look}
      c.position.set(...pos)
      for(let i=0;i<30;i++)w.update(t-(30-i)*.05,.05)
      c.position.set(...pos);c.lookAt(...look);c.fov=view.fov||w.fov;c.updateProjectionMatrix()
      e.renderer.shadowMap.needsUpdate=true
      e.draw(t,.016);e.draw(t,.016)
      const r=e.renderer.info
      return {pos:pos.map(v=>+v.toFixed(1)),calls:r.render.calls,tris:r.render.triangles}
    },{id,view})
    await page.waitForTimeout(50)
    await page.evaluate(t=>e.draw(t,.016),view.t??6.5)
    await page.screenshot({path:`${folder}/${id}-${name}.jpg`,quality:82})
    console.log((id+':'+name).padEnd(20),JSON.stringify(info))
  }
  const custom=args.filter(a=>a.includes('@'))
  const wanted=args.filter(a=>!a.includes('@'))
  if(!custom.length||wanted.length)for(const id of wanted.length?wanted:ids)
    for(const kind of (process.env.KINDS||'back,up,mid,mid2,high,down').split(','))await still(id,kind,{kind})
  let k=0
  for(const c of custom){
    const [id,cam,fov]=c.split('@'),[pos,look]=cam.split('>').map(v=>v.split(',').map(Number))
    await still(id,'c'+(k++),{pos,look,fov:+fov||undefined})
  }
}finally{await browser.close()}
if(problems.length){console.log('PROBLEMS');for(const p of new Set(problems))console.log(' ',p)}
