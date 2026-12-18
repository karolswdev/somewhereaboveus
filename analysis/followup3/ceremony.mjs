// From repository root: node analysis/followup3/ceremony.mjs [ritual bubbles lobby canal spores]
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const dir='analysis/followup3/ceremony'
mkdirSync(dir,{recursive:true})
const ids=process.argv.slice(2)
if(!ids.length)ids.push('ritual','bubbles','lobby','canal','spores')
const server=await createServer({cacheDir:'/tmp/anoint-vite',optimizeDeps:{include:['three/addons/loaders/GLTFLoader.js']},server:{host:'127.0.0.1',port:5303,strictPort:true,hmr:false,watch:null}})
let browser
try{
  await server.listen()
  browser=await chromium.launch({channel:'chrome'})
  const page=await browser.newPage({viewport:{width:1440,height:810}})
  const issues=[],audit={issues,frames:{},paths:{}}
  page.on('console',m=>{if(['warning','error'].includes(m.type())){issues.push(m.text());console.warn(m.text())}})
  page.on('pageerror',err=>{issues.push(err.message);console.error(err)})
  await page.goto('http://127.0.0.1:5303/analysis/check.html')
  await page.waitForFunction(()=>window.shot!==undefined)
  async function frame(name,t=1,camera,target,fov){
    const info=await page.evaluate(({t,camera,target,fov})=>{
      const c=e.camera,w=e.world
      if(camera){
        c.position.set(...camera)
        c.lookAt(...target)
        c.fov=fov
        c.updateProjectionMatrix()
      }
      e.draw(t,.016);e.draw(t,.016)
      const gl=e.renderer.getContext()
      const out={t,camera:c.position.toArray(),gl:gl.getError()}
      if(w.id==='ritual'){
        const lights=w.scene.children.filter(n=>n.isPointLight&&Math.abs(n.position.x)<1)
        out.lights=lights.map(n=>n.intensity)
        out.sparks=w.scene.children.filter(n=>n.geometry?.isInstancedBufferGeometry).map(n=>n.geometry.instanceCount)
        const composer=e.deck.composer,rt=w.banks.density?composer.readBuffer:composer.writeBuffer
        // Sample only the center strip containing the column above the impact.
        const data=new Uint16Array(32*rt.height*4)
        e.renderer.readRenderTargetPixels(rt,rt.width/2-16,0,32,rt.height,data)
        let peak=0,n=0
        for(let i=0;i<data.length;i+=4){
          const sample=Math.min(data[i],data[i+1],data[i+2])
          if(sample>=0x7c00)continue
          if(sample>0x4200)n++
          peak=Math.max(peak,sample)
        }
        out.minRGBPeak=2**((peak>>10)-15)*(1+(peak&1023)/1024)
        out.whitePixelsOverThree=n
      }
      return out
    },{t,camera,target,fov})
    audit.frames[name]=info
    await page.screenshot({path:dir+'/'+name+'.jpg',quality:97})
    console.log(name,info)
  }
  for(const id of ids){
    audit.paths[id]=await page.evaluate(id=>{
      shot(id)
      const p=e.track.getPoints(500)
      return {blocked:p.filter(v=>e.world.blocked(v.x,v.y,v.z)).length,samples:p.length}
    },id)
    await frame(id)
    if(id==='ritual'){
      for(const [index,t] of [1.01,1.34,2.1].entries()){
        await frame('ritual-wide-'+index,t,[.92,7.88,8.35],[0,1.74,0],50)
        await frame('ritual-close-'+index,t,[1.52,3.54,3.39],[0,.66,0],41)
        await frame('ritual-crown-'+index,t,[.33,1.28,2.38],[0,.71,0],48)
      }
      await frame('ritual-aisle',3.1,[-4.5,2.6,-.6],[0,1.7,-.8],59)
    }
    if(id==='bubbles')await frame('bubbles-close',3.2,[.13,1.27,5],[0,.81,-1],63)
    if(id==='lobby')await frame('lobby-close',1,[4.34,2.1,3.31],[11,2.52,0],62)
    if(id==='canal')await frame('canal-close',1,[1.85,1.81,10.21],[5.3,2.37,8.85],65)
    if(id==='spores')await frame('spores-close',2.2,[-.5,2.83,6],[0,4.1,-3],69)
  }
  writeFileSync(dir+'/audit.json',JSON.stringify(audit,null,2)+'\n')
  assert.deepEqual(issues,[])
  for(const path of Object.values(audit.paths))assert.equal(path.blocked,0)
  for(const [name,info] of Object.entries(audit.frames)){
    assert.equal(info.gl,0)
    if(name.startsWith('ritual-')&&name!=='ritual-aisle'){
      assert(info.minRGBPeak>3)
      assert(info.sparks.includes(428)&&info.sparks.includes(292))
    }
  }
}finally{
  await browser?.close()
  await server.close()
}
