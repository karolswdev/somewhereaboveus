import {inspect} from './browser.mjs'
import fs from 'node:fs'
await inspect('bathers',5464,async({root,page,check,log,base})=>{
 const p=await page()
 await p.goto(base+'?scene=pool&audit')
 await p.click('#enter')
 await p.keyboard.press('h')
 await p.waitForTimeout(760)
 await p.evaluate(()=>{
   const {engine:e,audio:a}=audit,w=e.world
   window.events=[]
   const play=a.play.bind(a)
   a.play=(kind,p,v)=>{if(kind==='lap')events.push({t:w.u.tm.value,p:{...p},v});play(kind,p,v)}
   window.rows=[]
   function tick(){
     const u=w.wakes.immersion
     rows.push({t:w.u.tm.value,points:w.actors.filter(o=>o.name.startsWith('Bather')).map(o=>o.position.toArray()),
       collars:u.bodies.value.map(v=>v.toArray()),beads:w.scene.children.filter(c=>c.name==='Water beads').map(o=>o.material.uniforms.level.value)})
     requestAnimationFrame(tick)
   }
   tick()
 })
 const photo=async(name,point,look)=>{
   const jpg=await p.evaluate(({point,look})=>{
     const {engine:e}=audit,c=e.camera
     if(point){c.position.set(...point);c.lookAt(...look);e.align()}
     e.draw(e.world.u.tm.value,0)
     return e.renderer.domElement.toDataURL('image/jpeg',.98).split(',')[1]
   },{point,look})
   fs.writeFileSync(root+name+'.jpg',Buffer.from(jpg,'base64'))
 }
 await photo('start')
 await photo('above',[.2,6.1,7.9],[-1.4,-.14,3.8])
 for(const t of [3.7,5.3,6.65,7,7.8,8.35,8.85,9.12,9.45,9.8,10.15,10.55,11.3,12]){
   await p.waitForFunction(t=>audit.engine.world.u.tm.value>=t,t)
   await photo('dip-'+t,[-1.64,.72,8.76],[-3.42,.16,7.04])
 }
 await photo('above-late',[.2,6.1,7.9],[-1.4,-.14,3.8])
 const data=await p.evaluate(()=>({events,rows:rows.filter((_,i)=>i%3===0),rings:audit.engine.world.wakes.immersion.rings.value.map(v=>v.toArray()),state:audit.audio.ctx.state}))
 Object.assign(log,data)
 check('Four live surface contacts',data.rows.every(r=>r.points.length===4&&r.points.every(([x,y,z],i)=>r.collars[i][0]===x&&r.collars[i][1]===z)))
 for(let i=0;i<4;i++){
   const pos=data.rows.map(r=>r.points[i])
   const y=pos.map(v=>v[1])
   const dist=pos[0].map((x,j)=>Math.max(...pos.map(v=>v[j]))-Math.min(...pos.map(v=>v[j])))
   const fastest=Math.max(...y.slice(1).map((v,j)=>Math.abs(v-y[j])/(data.rows[j+1].t-data.rows[j].t)))
   console.log(i,dist,fastest)
   check('Measured glide '+i,dist[0]>.25&&dist[2]>.25&&dist[1]>.145&&fastest<.85)
   check('Buffered wave '+i,data.rings.slice(i*4,i*4+4).some(v=>v[3]>.2))
   check('Spatial lapping '+i,data.state==='running'&&data.events.some(e=>pos.some(pt=>Math.hypot(pt[0]-e.p.x,pt[2]-e.p.z)<.1&&e.p.y===-.147)))
 }
 check('Foam fades under water then droplets rise',data.rows.some(r=>r.collars[0][3]===0)&&data.rows.some(r=>r.t>8&&r.beads[0]>.8))
})
