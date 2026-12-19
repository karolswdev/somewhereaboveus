// Z-fighting: surfaces that share a plane and flicker as the camera moves.
//   node analysis/overnight/zfight-audit.mjs [id ...]     (dev server on 5193)
// From reachable points, each view is drawn twice from the same place with
// the near plane 1.3 mm apart. That changes nothing but depth rounding, so
// only surfaces fighting for the same depth swap. A pixel counts when it
// and its four neighbours all change colour strongly.
// A report is not proof: a surface cut by the near plane (the camera
// standing a few centimetres from a robe or a waterfall sheet) changes its
// outline too. Look at each with zfight-view.mjs before believing it.
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=process.argv.length>2?process.argv.slice(2):JSON.parse(fs.readFileSync('specs/world_architecture.json','utf8')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const r=await p.evaluate(async id=>{
      const T=await import('/node_modules/.vite/deps/three.js')
      shot(id);const w=e.world,R=e.renderer,[l,r,b,f]=w.bounds
      const res=192,target=new T.WebGLRenderTarget(res,res),A=new Uint8Array(res*res*4),B=new Uint8Array(res*res*4)
      const cam=new T.PerspectiveCamera(80,1,.1,2000)
      const g=.4,key=(i,j,y)=>i+','+j+','+Math.round(y/2)
      e.camera.position.set(...w.start)
      const first=[Math.round(w.start[0]/g),Math.round(w.start[2]/g),w.floor(w.start[0],w.start[2])+1.67]
      const seen=new Map([[key(...first),first]]),queue=[first]
      while(queue.length){
        const [i,j,y]=queue.pop()
        for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){
          e.camera.position.set(i*g,y,j*g)
          const nx=(i+di)*g,nz=(j+dj)*g,ny=w.floor(nx,nz)+1.67
          if(Math.abs(ny-y)>.9||w.blocked(nx,ny,nz))continue
          const k=key(i+di,j+dj,ny);if(seen.has(k))continue
          const cell=[i+di,j+dj,ny];seen.set(k,cell);queue.push(cell)
        }
      }
      const step=Math.max(2,Math.sqrt((r-l)*(f-b)/70)),every=Math.max(1,Math.round(step/g)),out=[]
      const dirs=[[1,.1,0],[-1,.1,0],[0,.1,1],[0,.1,-1],[.7,-.5,.7],[-.7,-.5,-.7]]
      let views=0
      for(const [i,j,y] of seen.values()){
        if(i%every||j%every)continue
        const x=i*g,z=j*g
        e.camera.position.set(x,y,z)
        for(const d of dirs){
          const draw=(o,buffer)=>{cam.near=.1+o;cam.updateProjectionMatrix();cam.position.set(x,y,z);cam.lookAt(x+d[0],y+d[1],z+d[2]);cam.updateMatrixWorld(true)
            R.setRenderTarget(target);R.clear();R.render(w.scene,cam);R.readRenderTargetPixels(target,0,0,res,res,buffer)}
          draw(0,A);draw(.0013,B)
          const diff=new Uint8Array(res*res)
          for(let k=0;k<res*res;k++)diff[k]=Math.abs(A[k*4]-B[k*4])+Math.abs(A[k*4+1]-B[k*4+1])+Math.abs(A[k*4+2]-B[k*4+2])>70?1:0
          let n=0
          for(let v=1;v<res-1;v++)for(let u=1;u<res-1;u++){const k=v*res+u;if(diff[k]&&diff[k-1]&&diff[k+1]&&diff[k-res]&&diff[k+res])n++}
          views++
          if(n>6)out.push([n,`${n} px from (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) looking ${d.join(',')}`])
        }
      }
      R.setRenderTarget(null);target.dispose()
      out.sort((a,b)=>b[0]-a[0])
      return {views,n:out.length,worst:out.slice(0,4).map(o=>o[1])}
    },id)
    console.log(id.padEnd(11),r.views+' views,',r.n?r.n+' flicker:\n  '+r.worst.join('\n  '):'steady')
  }
}finally{await browser.close()}
