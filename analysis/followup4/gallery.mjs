import {inspect} from './browser.mjs'
import fs from 'node:fs'
await inspect('gallery',5408,async({root,page,check,log,base})=>{
 const desk=await page()
 log.layouts=[]
 for(const width of [1280,390]){
   const p=width===1280?desk:await page(390,844,true)
   await p.goto(base+'?scene=valley&audit&keep=1')
   await p.waitForFunction(()=>window.audit)
   await p.click('#enter')
   await p.waitForTimeout(800)
   for(const [id,button] of [['deck','fx'],['controls','help']]){
     if(width===390)await p.tap('#'+button)
     else await p.keyboard.press(id==='deck'?'f':'/')
     await p.waitForSelector('#'+id+'[open]')
     await p.waitForTimeout(240)
     await p.screenshot({path:root+id+'-'+width+'.jpg',quality:98})
     const info=await p.evaluate(id=>{
       const el=document.getElementById(id),r=el.getBoundingClientRect()
       const buttons=[...document.querySelectorAll('footer button')].map(e=>e.getBoundingClientRect())
       return {id,width:innerWidth,height:innerHeight,x:r.x,y:r.y,w:r.width,h:r.height,
         overflow:[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight],
         header:r.top-document.querySelector('#volume').getBoundingClientRect().bottom,
         footer:document.querySelector('#fx').getBoundingClientRect().top-r.bottom,
         footerFit:buttons.every(x=>x.x>=0&&x.right<=innerWidth),
         pressed:el.querySelector('[data-movement][aria-pressed=true]')?.textContent}
     },id)
     log.layouts.push(info)
     if(id==='deck')check('Default movement on '+width,info.pressed==='Auto')
     await p.click('#'+id+' .dismiss')
   }
   if(width===390)await p.close()
 }
 const p=desk
 check('All dialogs fit',log.layouts.every(x=>x.overflow.every(i=>i<=1)&&x.header>0&&x.footer>0&&x.footerFit))
 const deck=()=>p.keyboard.press('f')
 await deck()
 await p.click('[data-stock="Worn VHS"]')
 await p.click('[data-movement="II"]')
 for(const [id,value] of [['grain',.41],['chroma',1.64],['master',.62],['music',.77],['ambience',.56]]){
   await p.locator('#'+id).fill(String(value))
 }
 await p.waitForTimeout(300)
 await p.screenshot({path:root+'selected.jpg',quality:97})
 await p.keyboard.press('Escape')
 await p.keyboard.press('m')
 await p.click('#visit-gallery')
 await p.waitForFunction(()=>!audit.target&&audit.engine.world.id==='gallery')
 check('replaceState preserves query',new URL(p.url()).searchParams.get('keep')==='1'&&p.url().includes('scene=gallery')&&p.url().includes('audit'))
 await p.reload()
 await p.waitForFunction(()=>window.audit)
 await p.click('#enter')
 await p.waitForTimeout(820)
 const read=()=>p.evaluate(()=>({zone:audit.engine.world.id,mode:audit.audio.movement,
   stock:document.querySelector('[data-stock][aria-pressed=true]').dataset.stock,grain:audit.engine.deck.film.u.grain.value,
   chroma:audit.engine.deck.film.u.chroma.value,...audit.audio.levels}))
 const restored=log.restored=await read()
 check('Settings restored on scene reload',restored.zone==='gallery'&&restored.mode==='II'&&restored.grain===.41&&restored.chroma===1.64&&restored.stock==='Worn VHS'&&restored.master===.62&&restored.music===.77&&restored.ambience===.56)
 await deck()
 await p.click('#reset')
 const reset=log.reset=await read()
 check('Reset clears saved values',reset.mode==='Auto'&&reset.stock==='1970s Print'&&reset.master===.75&&reset.music===1&&await p.evaluate(()=>!localStorage.getItem('skymall.deck.v1')))
 await p.keyboard.press('Escape')
 // Snapshot the composited WebGL buffer at the precise time toBlob is called.
 await p.evaluate(()=>{
   const c=audit.engine.renderer.domElement,encode=c.toBlob.bind(c)
   c.toBlob=(callback,...args)=>{
     window.stillRef=c.toDataURL()
     encode(callback,...args)
   }
 })
 log.stills=[]
 for(const [i,name] of ['1970s Print','Worn VHS','Clean Digital'].entries()){
   await deck();await p.click('[data-stock="'+name+'"]');await p.keyboard.press('Escape')
   await p.waitForTimeout(420)
   const capture=p.waitForEvent('download')
   if(i===1)await p.click('#still')
   else await p.keyboard.press('p')
   const download=await capture
   const file=root+'still-'+i+'.png'
   await download.saveAs(file)
   const ref=Buffer.from(await p.evaluate(()=>stillRef.split(',')[1]),'base64')
   const png=fs.readFileSync(file)
   const result=await p.evaluate(async url=>{
     const image=new Image();image.src=url;await image.decode()
     const c=document.createElement('canvas');c.width=image.width;c.height=image.height
     const ctx=c.getContext('2d');ctx.drawImage(image,0,0)
     const px=ctx.getImageData(0,0,c.width,c.height).data
     let m=0,q=0
     for(let i=0;i<px.length;i+=4){m+=px[i];q+=px[i]**2}
     const n=px.length/4
     return {w:c.width,h:c.height,contrast:Math.sqrt(q/n-(m/n)**2),hud:getComputedStyle(document.querySelector('main')).opacity,gl:audit.engine.renderer.getContext().getError()}
   },'data:image/png;base64,'+png.toString('base64'))
   log.stills.push({name,download:download.suggestedFilename(),...result,match:ref.equals(png)})
   check('Canvas-only still '+name,/^skymall-gallery-\d{8}-\d{6}\.png$/.test(download.suggestedFilename())&&result.w===1280&&result.h===720&&result.contrast>8&&ref.equals(png)&&!result.gl&&result.hud==='1')
 }
 await p.close()
 const locked=await page(960,600)
 await locked.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Denied','SecurityError')}}))
 await locked.goto(base+'?audit')
 await locked.click('#enter');await locked.keyboard.press('f');await locked.click('[data-movement="III"]');await locked.click('#reset')
 check('Storage disabled',await locked.evaluate(()=>audit.audio.movement==='Auto'))
})
