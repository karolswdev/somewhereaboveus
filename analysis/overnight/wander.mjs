// Stills from where a visitor might actually stray: four reachable points
// per realm, far from the drift path, each looking back across the realm.
//   [TILT=up|down] [RISE=metres] node analysis/overnight/wander.mjs <folder> [id ...]   → analysis/qa/overnight/<folder>/<id>.jpg (2×2)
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
    const views=await p.evaluate(({id,tilt,lift})=>{
      shot(id);const w=e.world,g=.4,key=(i,j,y)=>i+','+j+','+Math.round(y/2)
      e.camera.position.set(...w.start)
      const first=[Math.round(w.start[0]/g),Math.round(w.start[2]/g),w.floor(w.start[0],w.start[2])+1.67]
      const seen=new Map([[key(...first),first]]),queue=[first]
      while(queue.length){const [i,j,y]=queue.pop()
        for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){e.camera.position.set(i*g,y,j*g)
          const nx=(i+di)*g,nz=(j+dj)*g,ny=w.floor(nx,nz)+1.67
          if(Math.abs(ny-y)>.9||w.blocked(nx,ny,nz))continue
          const k=key(i+di,j+dj,ny);if(seen.has(k))continue
          const c=[i+di,j+dj,ny];seen.set(k,c);queue.push(c)}}
      const cells=[...seen.values()].map(([i,j,y])=>[i*g,y,j*g])
      const path=w.path||[w.start],far=c=>Math.min(...path.map(q=>Math.hypot(q[0]-c[0],q[2]-c[2])))
      // farthest-point sampling, seeded by the cell farthest from the path
      const picks=[cells.reduce((a,b)=>far(b)>far(a)?b:a)]
      while(picks.length<4){let best=null,bd=-1;for(const c of cells){const d=Math.min(...picks.map(q=>Math.hypot(q[0]-c[0],q[2]-c[2])))+.5*Math.min(6,far(c));if(d>bd){bd=d;best=c}}picks.push(best)}
      // look back into the realm: at the far end of the path from here
      return picks.map(c=>{const t=path.reduce((a,b)=>Math.hypot(b[0]-c[0],b[2]-c[2])>Math.hypot(a[0]-c[0],a[2]-c[2])?b:a)
        const d=Math.hypot(t[0]-c[0],t[2]-c[2])||1,rise=tilt==='up'?d*1.4:tilt==='down'?-d*.7:1.2
        // RISE: levitate straight up from the spot, as far as the realm allows
        let y=c[1];if(lift){e.flight.active=true;for(let k=0;k<lift*4;k++){if(w.blocked(c[0],y+.25,c[2],true)||!e.flight.canGlide(w,c[0],y+.25+.9,c[2]))break;y+=.25}e.flight.reset(w)}
        return {pos:[c[0],y,c[2]],look:[t[0],c[1]+rise,t[2]]}})
    },{id,tilt:process.env.TILT||'',lift:+(process.env.RISE||0)})
    const shots=[]
    for(const v of views){
      await p.evaluate(v=>{const c=e.camera;c.position.set(...v.pos);c.fov=70;c.updateProjectionMatrix();c.lookAt(...v.look);e.draw(6.5,.016);e.draw(6.6,.016)},v)
      await p.waitForTimeout(60);shots.push((await p.screenshot({type:'jpeg',quality:86})).toString('base64'))
    }
    const url=await p.evaluate(async shots=>{const c=document.createElement('canvas');c.width=1920;c.height=1080;const g=c.getContext('2d')
      for(let n=0;n<shots.length;n++){const im=new Image();im.src='data:image/jpeg;base64,'+shots[n];await im.decode();g.drawImage(im,n%2*960,(n>>1)*540)}
      return c.toDataURL('image/jpeg',.85)},shots)
    fs.writeFileSync(`${dir}/${id}.jpg`,Buffer.from(url.split(',')[1],'base64'))
    console.log(id,views.map(v=>v.pos.map(n=>n.toFixed(1)).join(',')).join('  '))
  }
}finally{await browser.close()}
