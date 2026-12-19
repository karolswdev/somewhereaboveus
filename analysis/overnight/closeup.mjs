// What things look like at arm's length: from points along each realm's
// path, find the nearest surfaces at eye height and stand 0.9 m from four
// different ones, looking straight at them with the walking lens.
//   [WANDER=seed] node analysis/overnight/closeup.mjs <folder> [id ...]   → analysis/qa/overnight/<folder>/<id>.jpg (2×2)
import {chromium} from 'playwright'
import fs from 'node:fs'
const [folder,...rest]=process.argv.slice(2)
const ids=rest.length?rest:JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const dir='analysis/qa/overnight/'+folder;fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:960,height:540}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const views=await p.evaluate(async({id,wander})=>{
      const T=await import('/node_modules/.vite/deps/three.js')
      shot(id);const w=e.world;w.scene.updateMatrixWorld(true)
      // WANDER=1: start from reachable spots off the path instead of along it
      const path=w.path?.length?w.path:[w.start],pts=[]
      if(wander){
        const g=.5,key=(i,j,y)=>i+','+j+','+Math.round(y/2)
        const first=[Math.round(w.start[0]/g),Math.round(w.start[2]/g),w.floor(w.start[0],w.start[2])+1.67]
        const seen=new Map([[key(...first),first]]),queue=[first]
        while(queue.length){const [i,j,y]=queue.pop()
          for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){e.camera.position.set(i*g,y,j*g)
            const nx=(i+di)*g,nz=(j+dj)*g,ny=w.floor(nx,nz)+1.67
            if(Math.abs(ny-y)>.9||w.blocked(nx,ny,nz))continue
            const k=key(i+di,j+dj,ny);if(seen.has(k))continue
            const c=[i+di,j+dj,ny];seen.set(k,c);queue.push(c)}}
        const cells=[...seen.values()];let sd=wander*7919
        const rnd=()=>((sd=Math.imul(sd,1664525)+1013904223>>>0)/4294967296)
        for(let n=0;n<60&&cells.length;n++){const c=cells[Math.floor(rnd()*cells.length)];pts.push([c[0]*g,c[1]*g])}
      }else
      for(let i=0;i<path.length;i++){const a=path[i],b=path[Math.min(i+1,path.length-1)]
        for(const f of [0,.5])pts.push([a[0]+(b[0]-a[0])*f,a[2]+(b[2]-a[2])*f])}
      const solid=[];w.scene.traverse(o=>{if(o.isMesh&&o.visible&&!o.material?.transparent&&o.material?.depthWrite!==false&&!/Mirage/.test(o.name))solid.push(o)})
      const nearGate=q=>w.gates.some(gt=>Math.hypot(gt.x-q.x,gt.z-q.z)<2.6)
      const ray=new T.Raycaster();ray.camera=e.camera;const hits=[]
      for(const [x,z] of pts){const y=w.floor(x,z)+1.67
        for(let k=0;k<16;k++){const a=k/16*6.2831853+.2,dir=new T.Vector3(Math.sin(a),-.08,Math.cos(a)).normalize()
          ray.set(new T.Vector3(x,y,z),dir);ray.near=1.2;ray.far=5
          const h=ray.intersectObjects(solid,false)[0];if(!h)continue
          const eye=h.point.clone().addScaledVector(dir,-.9)
          if(w.blocked(eye.x,eye.y,eye.z)||nearGate(h.point))continue
          hits.push({d:h.distance,who:h.object.uuid+(h.instanceId??''),name:h.object.name||h.object.geometry.type,pos:eye.toArray(),look:h.point.toArray()})}}
      // one view per object, nearest first, then spread across the realm
      const by=new Map();for(const h of hits.sort((a,b)=>a.d-b.d))if(!by.has(h.who))by.set(h.who,h)
      const cand=[...by.values()],picks=[]
      while(picks.length<4&&cand.length){let bi=0,bd=-1
        cand.forEach((c,i)=>{const d=picks.length?Math.min(...picks.map(q=>Math.hypot(q.pos[0]-c.pos[0],q.pos[2]-c.pos[2]))):1;if(d>bd){bd=d;bi=i}})
        picks.push(cand.splice(bi,1)[0])}
      return picks
    },{id,wander:+(process.env.WANDER||0)})
    const shots=[]
    for(const v of views){
      await p.evaluate(v=>{const c=e.camera;c.position.set(...v.pos);c.lookAt(...v.look);e.draw(6.5,.016);e.draw(6.6,.016)},v)
      await p.waitForTimeout(60);shots.push((await p.screenshot({type:'jpeg',quality:86})).toString('base64'))
    }
    const url=await p.evaluate(async shots=>{const c=document.createElement('canvas');c.width=1920;c.height=1080;const g=c.getContext('2d')
      for(let n=0;n<shots.length;n++){const im=new Image();im.src='data:image/jpeg;base64,'+shots[n];await im.decode();g.drawImage(im,n%2*960,(n>>1)*540)}
      return c.toDataURL('image/jpeg',.85)},shots)
    fs.writeFileSync(`${dir}/${id}.jpg`,Buffer.from(url.split(',')[1],'base64'))
    console.log(id.padEnd(11),views.map(v=>v.name+'@'+v.pos.map(n=>n.toFixed(process.env.LOOK?2:1)).join(',')+(process.env.LOOK?'>'+v.look.map(n=>n.toFixed(2)).join(','):'')).join('  '))
  }
}finally{await browser.close()}
