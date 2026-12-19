// Where does a walker face a big blank surface? From reachable spots, look in
// eight directions; keep the views whose middle is one flat tone on something
// 2.5–9 m away, and photograph the flattest few per realm.
//   [TOP=2 SEED=1 UP=1] node analysis/overnight/blank-audit.mjs <folder> [id…]   (UP=1: look steeply up instead)
import {chromium} from 'playwright'
import fs from 'node:fs'
const [folder='blank',...rest]=process.argv.slice(2)
const ids=rest.length?rest:JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const dir='analysis/qa/overnight/'+folder;fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:960,height:540}})
await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html');await p.waitForFunction(()=>window.shot)
const list=[]
for(const id of ids){
  const views=await p.evaluate(async({id,top,seed,up})=>{
    const T=await import('/node_modules/.vite/deps/three.js')
    e.deck.film.preset('Clean Digital')
    shot(id);const w=e.world,c=e.camera;w.scene.updateMatrixWorld(true)
    const g=.5,key=(i,j,y)=>i+','+j+','+Math.round(y/2)
    const first=[Math.round(w.start[0]/g),Math.round(w.start[2]/g),w.floor(w.start[0],w.start[2])+1.67]
    const seen=new Map([[key(...first),first]]),queue=[first]
    while(queue.length){const [i,j,y]=queue.pop()
      for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){c.position.set(i*g,y,j*g)
        const nx=(i+di)*g,nz=(j+dj)*g,ny=w.floor(nx,nz)+1.67
        if(Math.abs(ny-y)>.9||w.blocked(nx,ny,nz))continue
        const k=key(i+di,j+dj,ny);if(seen.has(k))continue
        const n=[i+di,j+dj,ny];seen.set(k,n);queue.push(n)}}
    const cells=[...seen.values()];let sd=seed*7919
    const rnd=()=>((sd=Math.imul(sd,1664525)+1013904223>>>0)/4294967296)
    const solid=[];w.scene.traverse(o=>{if(o.isMesh&&o.visible&&!o.material?.transparent&&o.material?.depthWrite!==false)solid.push(o)})
    const ray=new T.Raycaster();ray.camera=c
    const gl=e.renderer.getContext(),W=gl.drawingBufferWidth,H=gl.drawingBufferHeight
    const bw=Math.floor(W*.5),bh=Math.floor(H*.6),buf=new Uint8Array(bw*bh*4),found=[]
    c.fov=w.fov;c.updateProjectionMatrix()
    for(let n=0;n<40&&cells.length;n++){const cell=cells[Math.floor(rnd()*cells.length)],x=cell[0]*g,z=cell[1]*g,y=cell[2]
      for(let k=0;k<8;k++){const a=k/8*6.2831853+.3,dir=new T.Vector3(Math.sin(a),up?2.4:0,Math.cos(a)).normalize()
        ray.set(new T.Vector3(x,y,z),dir);ray.near=0;ray.far=up?14:9
        const h=ray.intersectObjects(solid,false)[0];if(!h||h.distance<2.5)continue
        c.position.set(x,y,z);c.lookAt(x+dir.x,y+dir.y,z+dir.z);e.draw(6.5,.016)
        gl.readPixels(Math.floor(W*.25),Math.floor(H*.2),bw,bh,gl.RGBA,gl.UNSIGNED_BYTE,buf)
        let s=0,q=0,m=0;for(let i=0;i<buf.length;i+=16){const l=.3*buf[i]+.59*buf[i+1]+.11*buf[i+2];s+=l;q+=l*l;m++}
        const mean=s/m,std=Math.sqrt(Math.max(0,q/m-mean*mean))
        if(std<4)found.push({std,mean,d:h.distance,who:(h.object.name||h.object.geometry.type)+'#'+Math.round(h.point.x/3)+','+Math.round(h.point.z/3),pos:[x,y,z],look:[x+dir.x,y+dir.y,z+dir.z]})}}
    e.deck.film.preset('Worn VHS')
    const by=new Map();for(const f of found.sort((a,b)=>a.std-b.std))if(!by.has(f.who))by.set(f.who,f)
    return {n:found.length,cells:cells.length,picks:[...by.values()].slice(0,top)}
  },{id,top:+(process.env.TOP||2),seed:+(process.env.SEED||1),up:!!process.env.UP})
  console.log(id.padEnd(11),String(views.n).padStart(4),'flat views of 320;',views.picks.map(v=>v.who+' '+v.d.toFixed(1)+'m mean '+v.mean.toFixed(0)).join(' | '))
  let k=0
  for(const v of views.picks){
    await p.evaluate(v=>{const c=e.camera;c.position.set(...v.pos);c.lookAt(...v.look);e.draw(6.5,.016);e.draw(6.6,.016)},v)
    await p.waitForTimeout(50);await p.screenshot({path:`${dir}/${id}-${k}.jpg`,quality:84});list.push({n:`${id}-${k++}`,pos:v.pos,look:v.look})
  }
}
fs.writeFileSync(dir+'/list.json',JSON.stringify(list));await b.close()
