// node _look.mjs room name x z tx ty tz [room name x z tx ty tz]...   (y optional via x,y form "x:y")
import {chromium} from 'playwright'
const a=process.argv.slice(2),views=[]
for(let i=0;i<a.length;i+=7)views.push(a.slice(i,i+7))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage()
page.on('pageerror',e=>console.log('ERR',e.message))
// Colleagues are saving files in this worktree: without this, Vite reloads the page in the middle of a room.
await page.addInitScript(()=>{
  const Real=window.WebSocket
  window.WebSocket=function(url,protocols){
    if([protocols].flat().includes('vite-hmr'))return {addEventListener(){},removeEventListener(){},send(){},close(){},readyState:0}
    return new Real(url,protocols)
  }
})
page.on('console',m=>{if(['error'].includes(m.type()))console.log(m.text().slice(0,300))})
await page.goto((process.env.SKY_URL||'http://localhost:5937')+'/?audit')
await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:33,stage:0,known:['cord','pulse','rise','slow','strip','turn']});s.save()})
await page.click('#story');await page.waitForTimeout(1500)
await page.addStyleTag({content:'#hud,.hud,header,footer,#cord{opacity:0!important}'})
let here=''
for(const [id,name,x,z,tx,ty,tz] of views){
  if(id!==here){
    await page.evaluate(id=>audit.travel(id),id);await page.waitForTimeout(300)
    await page.waitForFunction(()=>!audit.target,null,{timeout:20000});await page.waitForTimeout(900)
    await page.evaluate(look=>{
      const s=audit.story,o=s.object?.group,parts=[]
      if(!o)return
      clearInterval(window.holding)
      if(look==='pulse'){window.holding=setInterval(()=>s.strip.hold(1),50);return}
      o.traverse(m=>{
        if(!m.material)return
        if(look==='ghost'){
          if(m.material.depthWrite===false&&m.material.vertexColors){m.visible=false;return}
          m.material=new m.material.constructor({vertexColors:m.material.vertexColors,color:m.material.color})
          m.material.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',
            'float l=dot(outgoingLight,vec3(.3,.6,.1));outgoingLight=mix(vec3(l),outgoingLight,.35)*vec3(1.,.86,.6)*.75+vec3(.16,.12,.06);\n#include <opaque_fragment>')}
          Object.assign(m.material,{transparent:true,blending:2,depthWrite:false,fog:false})
        }
        parts.push(m.material)
      })
      window.holding=setInterval(()=>{o.visible=true;if(look==='solid')for(const m of parts)m.opacity=m.userData.whole??m.opacity},30)
    },process.env.LOOK||'solid')
    here=id
  }
  const [px,py]=x.split(':').map(Number)
  for(let k=0;k<2;k++){
    await page.evaluate(([x,y,z,tx,ty,tz,k])=>{
      const e=audit.engine,w=e.world,p=e.camera.position
      if(!k)p.set(x,y??w.floor(x,z)+1.67,z)
      e.yaw=Math.atan2(p.x-tx,p.z-tz);e.pitch=Math.atan2(ty-p.y,Math.hypot(tx-p.x,tz-p.z))
    },[px,py??null,+z,+tx,+ty,+tz,k])
    await page.waitForTimeout(k?400:600)
  }
  await page.screenshot({path:`analysis/qa/cord/leaks3/_${id}-${name}${process.env.LOOK&&process.env.LOOK!=='solid'?'-'+process.env.LOOK:''}.jpg`,quality:90})
}
await browser.close()
