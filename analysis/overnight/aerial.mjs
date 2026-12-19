// Open-air realms from the top of levitation: four views outward and down
// from over the start and the far end of the path.
//   node analysis/overnight/aerial.mjs <folder> [id ...]  → <folder>/<id>.jpg (2×2)
import {chromium} from 'playwright'
import fs from 'node:fs'
const [folder,...rest]=process.argv.slice(2)
const ids=rest.length?rest:['sanctum','valley','reservoir','citadel','bubbles','spores','desert','park','gorge','pyramids','forest','temple','canal','villa','cloud','terrace']
const dir='analysis/qa/overnight/'+folder;fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
  const p=await browser.newPage({viewport:{width:960,height:540}})
  await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot)
  for(const id of ids){
    const views=await p.evaluate(id=>{shot(id);const w=e.world,path=w.path||[w.start],a=path[0],b=path[path.length-1]
      const dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d,h=+(new URLSearchParams(location.search).get('h')||22)
      const up=q=>[q[0],w.floor(q[0],q[2])+h,q[2]]
      const A=up(a),B=up(b)
      return [{pos:A,look:[A[0]-ux*30,A[1]-22,A[2]-uz*30]},{pos:A,look:[A[0]-uz*30,A[1]-22,A[2]+ux*30]},{pos:B,look:[B[0]+ux*30,B[1]-22,B[2]+uz*30]},{pos:B,look:[B[0]+uz*30,B[1]-22,B[2]-ux*30]}]},id)
    const shots=[]
    for(const v of views){
      await p.evaluate(v=>{const c=e.camera;c.position.set(...v.pos);c.fov=75;c.updateProjectionMatrix();c.lookAt(...v.look);e.draw(6.5,.016);e.draw(6.6,.016)},v)
      await p.waitForTimeout(60);shots.push((await p.screenshot({type:'jpeg',quality:86})).toString('base64'))
    }
    const url=await p.evaluate(async shots=>{const c=document.createElement('canvas');c.width=1920;c.height=1080;const g=c.getContext('2d')
      for(let n=0;n<shots.length;n++){const im=new Image();im.src='data:image/jpeg;base64,'+shots[n];await im.decode();g.drawImage(im,n%2*960,(n>>1)*540)}
      return c.toDataURL('image/jpeg',.85)},shots)
    fs.writeFileSync(`${dir}/${id}.jpg`,Buffer.from(url.split(',')[1],'base64'))
  }
}finally{await browser.close()}
