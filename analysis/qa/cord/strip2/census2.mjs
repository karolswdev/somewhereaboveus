import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:960,height:540}})
page.on('pageerror',err=>console.log('ERR',err.message))
await page.goto('http://localhost:5397/analysis/cord-strip.html')
await page.waitForFunction(()=>window.ready)
const all=await page.evaluate(()=>rooms)
for(const [id] of all){
  const r=await page.evaluate(id=>{
    room(id,0)
    const out={}
    e.world.scene.traverse(o=>{
      for(const m of [o.material??[]].flat()){
        if(m.blending===2)continue
        let k
        if(m.isShaderMaterial)k=(o.isPoints?'POINTS ':'')+(o.name||o.parent?.name||'?')+' {'+Object.keys(m.uniforms).filter(k=>!['tm','pigment'].includes(k)&&!k.startsWith('plain')).slice(0,5).join(',')+'}'+(m.transparent?' T':'')+(m.userData.plainSky?' SKY':'')
        else if(o.isPoints||o.isLine||o.isSprite)k=o.type+' '+m.type+' '+(o.name||'')+(m.transparent?' T':'')
        else if(m.isMeshBasicMaterial)k='BASIC '+(o.name||'')+' '+m.color.getHexString()+(m.transparent?' T':'')+(m.map?' map':'')
        if(k)out[k]=(out[k]||0)+1
      }
    })
    return out
  },id)
  console.log('\n'+id,Object.entries(r).map(([k,n])=>k+(n>1?'×'+n:'')).join(' | '))
}
await browser.close()
