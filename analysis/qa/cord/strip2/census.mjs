import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:960,height:540}})
page.on('pageerror',err=>console.log('ERR',err.message))
await page.goto('http://localhost:5397/analysis/cord-strip.html')
await page.waitForFunction(()=>window.ready)
const all=await page.evaluate(()=>rooms)
for(const [id,group] of all){
  const r=await page.evaluate(id=>{
    room(id,0)
    const w=e.world,s=w.scene,out={open:strip["open"],bg:s.background?.getHexString?.(),fog:s.fog?[s.fog.color.getHexString(),s.fog.near,s.fog.far]:null,lights:[],shaders:{},dark:[],far:0,banks:w.banks.peak}
    const box=new T.Box3()
    s.traverse(o=>{
      if(o.isLight)out.lights.push(o.type.replace('Light','')+':'+o.color.getHexString()+':'+o.intensity.toFixed(2)+(o.castShadow?'S':''))
      for(const m of [o.material??[]].flat()){
        if(m.isShaderMaterial){
          const k=Object.keys(m.uniforms).filter(k=>!['tm','pigment'].includes(k)).slice(0,7).join(',')+(m.blending===2?' +ADD':'')+(m.transparent?' T':'')
          out.shaders[k]=(out.shaders[k]||0)+1
        }else if(m.color&&o.geometry){
          o.geometry.computeBoundingSphere()
          const r=o.geometry.boundingSphere.radius*Math.max(o.scale.x,o.scale.y,o.scale.z)
          const lum=m.color.r*.2+m.color.g*.7+m.color.b*.1+(m.emissive?(m.emissive.r*.2+m.emissive.g*.7+m.emissive.b*.1)*m.emissiveIntensity:0)
          if(lum<.012&&r>6)out.dark.push(m.type.replace('Mesh','').replace('Material','')+':'+m.color.getHexString()+':r'+r.toFixed(0)+(m.fog===false?':nofog':''))
        }
      }
    })
    out.lights=out.lights.slice(0,2).concat(out.lights.length>2?['+'+(out.lights.length-2)+' more']:[])
    return out
  },id).catch(e=>({err:e.message}))
  console.log(id,group,JSON.stringify(r))
}
await browser.close()
