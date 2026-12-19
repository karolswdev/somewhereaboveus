// Show one view from zfight-audit: frame A, frame B (near plane 1.3 mm on) and
// their difference.  node analysis/overnight/zfight-view.mjs <out.png> <id> <x,y,z> <dx,dy,dz>
import {chromium} from 'playwright'
import fs from 'node:fs'
const [out,id,pos,dir]=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:320,height:180}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  const url=await p.evaluate(async({id,pos,dir})=>{
    const T=await import('/node_modules/.vite/deps/three.js')
    shot(id);const w=e.world,R=e.renderer,res=400
    const target=new T.WebGLRenderTarget(res,res),A=new Uint8Array(res*res*4),B=new Uint8Array(res*res*4)
    const cam=new T.PerspectiveCamera(80,1,.1,2000),[x,y,z]=pos,d=dir
    const draw=(o,buffer)=>{cam.near=.1+o;cam.updateProjectionMatrix();cam.position.set(x,y,z);cam.lookAt(x+d[0],y+d[1],z+d[2]);cam.updateMatrixWorld(true)
      R.setRenderTarget(target);R.clear();R.render(w.scene,cam);R.readRenderTargetPixels(target,0,0,res,res,buffer)}
    draw(0,A);draw(.0013,B);R.setRenderTarget(null)
    const c=document.createElement('canvas');c.width=res*3;c.height=res
    const g=c.getContext('2d'),im=g.createImageData(res*3,res)
    for(let v=0;v<res;v++)for(let u=0;u<res;u++){
      const s=((res-1-v)*res+u)*4,t=(v*res*3+u)*4
      // linear target -> rough display gamma
      for(let k=0;k<3;k++){
        im.data[t+k]=255*Math.pow(A[s+k]/255,1/2.2);im.data[t+res*4+k]=255*Math.pow(B[s+k]/255,1/2.2)
        im.data[t+res*8+k]=Math.min(255,4*Math.abs(A[s+k]-B[s+k]))
      }
      im.data[t+3]=im.data[t+res*4+3]=im.data[t+res*8+3]=255
    }
    g.putImageData(im,0,0)
    return c.toDataURL('image/png')
  },{id,pos:pos.split(',').map(Number),dir:dir.split(',').map(Number)})
  fs.writeFileSync(out,Buffer.from(url.split(',')[1],'base64'))
}finally{await browser.close()}
