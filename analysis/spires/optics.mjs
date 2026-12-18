import {inspect} from './browser.mjs'
import fs from 'node:fs'
await inspect('optics',5583,async({root,check,log,page,base})=>{
 const p=await page()
 await p.goto(base+'?scene=mall&audit')
 await p.waitForFunction(()=>window.audit)
 await p.waitForTimeout(2130)
 await p.screenshot({path:root+'title.jpg',quality:98})
 const selected=async q=>q.evaluate(()=>document.querySelector('[data-stock][aria-pressed=true]').dataset.stock)
 check('Fresh storage and VHS on opening',await p.evaluate(()=>!localStorage.length&&audit.engine.deck.film.u.worn.value===1)&&await selected(p)==='Worn VHS')
 await p.click('#enter')
 await p.keyboard.press('h')
 await p.waitForTimeout(500)
 log.idle=await p.evaluate(async()=>{
    const e=audit.engine,c=e.camera,u=e.deck.film.u,frames=[]
    const next=()=>new Promise(requestAnimationFrame)
    const p=c.position.clone(),q=c.quaternion.clone()
    const start=await next()
    let last=start
    while(last-start<3600){
      last=await next()
      frames.push({at:u.time.value,position:p.distanceTo(c.position),angle:q.angleTo(c.quaternion)})
    }
    return {frames:frames.length,maxPosition:Math.max(...frames.map(x=>x.position)),maxAngle:Math.max(...frames.map(x=>x.angle))}
 })
 check('Still camera locked',log.idle.frames>100&&log.idle.maxPosition<1e-6&&log.idle.maxAngle<1e-6)
 await p.screenshot({path:root+'idle.jpg',quality:98})
 await p.keyboard.press('h')
 await p.keyboard.press('f')
 await p.waitForTimeout(450)
 const panel=async(q,id)=>{
   const ui=await q.evaluate(id=>{
     const d=document.getElementById(id)
     const names=[...d.querySelectorAll('#movement button')].map(b=>b.textContent)
     return {id,names,scrollH:d.scrollHeight-d.clientHeight,scrollW:d.scrollWidth-d.clientWidth,
       clipped:[...d.querySelectorAll('button')].filter(o=>o.scrollWidth>o.clientWidth+1).map(o=>o.textContent),
       width:innerWidth,height:innerHeight}
   },id)
   console.log(ui)
   await q.screenshot({path:root+id+'-'+ui.width+'.jpg',quality:96})
   check(id+' fits '+ui.width,ui.scrollW<=1&&ui.scrollH<=1&&!ui.clipped.length&&(id!=='deck'||ui.names.join()==='Auto,I,II,III,IV,V,VI'))
 }
 await panel(p,'deck')
 for(const [name,id] of [['Worn VHS','vhs'],['1970s Print','print'],['Clean Digital','clean']]){
   await p.click('[data-stock="'+name+'"]')
   const data=await p.evaluate(()=>{
     const e=audit.engine
     e.draw(4.3,0)
     return e.renderer.domElement.toDataURL('image/jpeg',.99).split(',')[1]
   })
   fs.writeFileSync(root+id+'.jpg',Buffer.from(data,'base64'))
 }
 await p.reload();await p.waitForFunction(()=>window.audit)
 check('Explicit Clean override survived reload',await selected(p)==='Clean Digital')
 await p.click('#enter');await p.keyboard.press('f')
 await p.click('#reset')
 check('Reset restores VHS and Auto',await selected(p)==='Worn VHS'&&await p.evaluate(()=>!localStorage.length&&document.querySelector('#movement [aria-pressed=true]').textContent==='Auto'))
 await p.keyboard.press('Escape');await p.keyboard.press('?')
 await p.waitForTimeout(330);await panel(p,'controls')
 const q=await page(390,844,true)
 await q.goto(base+'?scene=mall&audit')
 await q.click('#enter');await q.keyboard.press('f')
 await q.waitForTimeout(500);await panel(q,'deck')
 await q.keyboard.press('Escape');await q.keyboard.press('?')
 await q.waitForTimeout(400);await panel(q,'controls')
 await q.close()
 // Instrument the actual transfer shader right after registration. Encode
 // subpixel displacement as a 16-bit pixel pair across all active scanlines.
 log.weave=await p.evaluate(()=>{
   const e=audit.engine,r=e.renderer,film=e.deck.film,u=film.u,pass=film.plate
   const m=pass.material,original=m.fragmentShader
   const h=r.domElement.height,gl=r.getContext(),pixels=new Uint8Array(4*h)
   m.fragmentShader=original.replace('vec3 c=texture2D(source,uv).rgb;',`
     float val=(uv.x-v.x)/px.x+.5;
     gl_FragColor=vec4(floor(val*255.)/255.,fract(val*255.),0.,1.);
     return;
     vec3 c=texture2D(source,uv).rgb;`)
   m.needsUpdate=true
   let max=0,delta=0
   const prev=new Float32Array(h)
   r.setRenderTarget(null);r.setScissorTest(true);r.setScissor(1,0,1,h)
   for(let j=0;j<=96;j++){
     u.time.value=Math.floor(j/3)*1.13+(j%3)/60
     pass.render(r)
     gl.readPixels(1,0,1,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
     for(let i=0;i<h;i++){
       const shift=(pixels[i*4]+pixels[i*4+1]/255)/255-.5
       max=Math.max(max,Math.abs(shift))
       if(j%3!==0)delta=Math.max(delta,Math.abs(shift-prev[i]))
       prev[i]=shift
     }
   }
   r.setScissorTest(false)
   m.fragmentShader=original;m.needsUpdate=true
   return {max,delta,rows:h,samples:97*h,gl:gl.getError()}
 })
 console.log(log.weave)
 check('GPU weave including bottom row below 0.45 physical pixels',log.weave.max>.29&&log.weave.max<=.45&&log.weave.delta<.012&&!log.weave.gl)
})
