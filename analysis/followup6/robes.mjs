import fs from 'node:fs'
import {inspect} from './browser.mjs'
await inspect('robes',5461,async({root,page,check,log,base})=>{
 const p=await page()
 p.setDefaultTimeout(30000)
 await p.goto(base+'analysis/check.html')
 await p.waitForFunction(()=>window.shot!==undefined)
 if(!process.argv.includes('--portraits')){
 log.roster=await p.evaluate(async()=>{
  const {zones}=await import('/src/world.ts')
  const {build}=await import('/src/engine.ts')
  const list=[]
  for(const z of zones){
    const w=build(z.id,e.camera)
    list.push(...w.actors.map(({children:[r],userData},i)=>({
      id:w.id,i,style:r.geometry.name,period:userData.eyes?.period,eyes:!!userData.eyes,walking:userData.walking,tri:r.geometry.index.count/3,
      poses:Object.keys(r.morphTargetDictionary||{})
    })))
    w.dispose()
  }
  return list
 })
 console.log('Population:',log.roster.length)
 log.wake=log.roster.filter(r=>r.eyes)
 log.frequency=log.wake.length/log.roster.length
 check('Approximately five percent bear the light',Math.abs(log.frequency-.05)<.01)
 check('Six to twelve second blinks',log.wake.every(r=>r.period>6&&r.period<12))
 check('Hood budget and six named shape keys',log.roster.every(r=>r.tri>=3500&&r.tri<=5000&&(r.style==='Vigil'||r.poses.join()==='Stride0,Stride1,Stride2,Stride3,Stride4,Stride5')))
 log.views={}
 async function capture(label,params){
   const image=await p.evaluate(({id,i,angle=0,d=.245,t=2,aim=1.625,fov=62,blink,resonance})=>{
      if(e.world?.id!==id)e.load(id)
      const w=e.world,c=e.camera,a=w.actors[i],r=a.children[0]
      if(blink!==undefined)t=a.userData.eyes.period*.5-a.userData.eyes.offset+blink
      for(let j=25;j>=0;j--)w.update(t-j/60,1/60)
      const point=(x,y,z)=>r.localToWorld(new r.position.constructor(x,y,z))
      const A=angle*Math.PI/180
      const origin=point((d+.067)*Math.sin(A),aim,.13+(d+.067)*Math.cos(A))
      const target=point(0,aim,.143)
      c.fov=fov;c.updateProjectionMatrix();c.position.copy(origin);c.lookAt(target)
      if(resonance){w.resonance.send();t+=.8}
      e.draw(t,1/60);e.draw(t,1/60)
      const pos=r.geometry.attributes.position
      let nearestLip=Infinity
      const vertex=origin.clone()
      for(let j=0;j<pos.count;j++){
        if(pos.getZ(j)<.18||pos.getY(j)<1.44||Math.abs(pos.getX(j))>.109)continue
        r.getVertexPosition(j,vertex)
        nearestLip=Math.min(nearestLip,r.localToWorld(vertex).distanceTo(origin))
      }
      return {t,nearestLip,camera:origin.toArray(),target:target.toArray(),morph:r.morphTargetInfluences,iris:a.userData.eyes?.iris.toArray(),png:e.renderer.domElement.toDataURL('image/jpeg',.965)}
   },params)
   const {png,...view}=image
   log.views[label]={...params,...view}
   fs.writeFileSync(root+label+'.jpg',Buffer.from(png.split(',')[1],'base64'))
   console.log(label)
 }
 await capture('standing',{id:'mall',i:2,d:.28,fov:70})
 await capture('standing-grazing',{id:'mall',i:2,d:.235,angle:56,fov:76})
 await capture('stride',{id:'mall',i:1,d:.24,angle:-46,fov:72})
 await capture('stride-grazing',{id:'mall',i:1,d:.265,angle:-62,fov:72})
 await capture('train',{id:'valley',i:2,d:.26,angle:18,fov:71})
 await capture('train-grazing',{id:'valley',i:2,d:.268,angle:58,fov:73})
 check('Close-ups at measured 15–30 cm from lip',Object.values(log.views).every(v=>v.nearestLip>=.15&&v.nearestLip<=.30))
 check('Active stride & train morphs', ['stride','train'].every(k=>log.views[k].morph.some(x=>x>.001)))
 await capture('train-full',{id:'valley',i:2,d:2.1,angle:68,fov:61,aim:.915})
 const hero={id:'procession',i:7}
 await capture('eyes-medium',{...hero,d:1.75,aim:1.21,fov:57})
 await capture('eyes-slip',{...hero,d:.24,angle:37})
 for(const [name,blink] of [['open',-.35],['closing',-.125],['blink',0],['reopen',.32]])await capture('eyes-'+name,{...hero,d:.38,blink})
 await capture('eyes-resonance',{...hero,d:.38,blink:.32,resonance:true})
 await capture('eyes-stride',{id:'mall',i:3,d:.46,t:2.73})
 log.nearby=await p.evaluate(()=>{
   const w=e.world,a=w.actors[3],data=a.userData.eyes
   const prior=data.iris.clone()
   e.camera.position.x+=.28
   w.presence.walk(.016,0,0,false)
   e.draw(2.756,.016)
   return [prior.toArray(),data.iris.toArray()]
 })
 check('Close approach tracks & intensifies',log.nearby[1][3]>log.nearby[0][3]&&Math.abs(log.nearby[1][0])>.0001)
 check('Blink motion and resonance',log.views['eyes-blink'].iris[2]===0&&log.views['eyes-resonance'].iris[3]>log.views['eyes-reopen'].iris[3])
 }
 log.celestial={}
 const portrait=async (name,id,who,t,D,height,fov,resonance=false,turn=0)=>{
   const {png,...view}=await p.evaluate(({id,who,t,D,height,fov,resonance,turn})=>{
      if(e.world?.id!==id)e.load(id)
      const w=e.world,c=e.camera,a=w.scene.getObjectByName(who)
      const sage=who==='Star-Halo Sage'
      w.update(t,1/60)
      const anchor=a.position.clone()
      const origin=anchor.clone()
      origin.x+=D*Math.sin(a.rotation.y+turn)
      origin.z+=D*Math.cos(a.rotation.y+turn)
      origin.y+=height
      anchor.y+=height
      c.fov=fov;c.updateProjectionMatrix();c.position.copy(origin);c.lookAt(anchor)
      if(resonance){
        w.resonance.send();t+=sage?2.12:1.35
        if(!sage){
           w.update(t,1/60)
           const diff=a.position.clone().sub(anchor);diff.y+=height
           c.position.add(diff)
           anchor.add(diff)
        }
      }
      e.draw(t,1/60);e.draw(t,1/60)
      return {id,t,camera:c.position.toArray(),target:anchor.toArray(),fov,song:a.userData.song?.value,position:a.position.toArray(),bow:a.getObjectByName('Crown')?.rotation.x,png:e.renderer.domElement.toDataURL('image/jpeg',.965)}
   },{id,who,t,D,height,fov,resonance,turn})
   log.celestial[name]=view
   fs.writeFileSync(root+name+'.jpg',Buffer.from(png.split(',')[1],'base64'))
   console.log(name)
 }
 const S='Star-Halo Sage',G='Star Mantle'
 await portrait('sage','terrace',S,2,1.42,1.77,51)
 await portrait('sage-face','terrace',S,2,.56,1.64,55)
 await portrait('sage-full','terrace',S,2,2.77,1.18,54,false,-.28)
 await portrait('sage-side','terrace',S,2,1.35,1.79,54,false,.82)
 await portrait('sage-bow','terrace',S,2,1.42,1.77,51,true)
 log.gaze=await p.evaluate(()=>{
   const w=e.world,head=w.scene.getObjectByName('Crown')
   const initial=head.rotation.y
   e.camera.position.x+=1
   w.presence.walk(.016,0,0,false)
   for(let i=0;i<120;i++)w.update(5+i/60,1/60)
   w.presence.active=false
   return [initial,head.rotation.y]
 })
 check('Sage looks toward visitor',Math.abs(log.gaze[1]-log.gaze[0])>.045)
 await portrait('guide-face','terrace',G,1.1,1.5,.025,56)
 await portrait('guide','terrace',G,1.1,3.35,-.52,49)
 await portrait('guide-side','terrace',G,1.1,2.87,-.43,54,false,.72)
 await portrait('guide-rear','terrace',G,26,3.54,-.54,52,false,Math.PI)
 await portrait('guide-arch','terrace',G,31,4.2,-.44,49)
 await portrait('guide-orbit','disc',G,9,3.91,-.44,45)
 await portrait('guide-song','disc',G,9,3.91,-.44,45,true)
 check('Sage bows on resonance',log.celestial['sage-bow'].bow>.3)
 check('Guide traverses arcade and shines on resonance',log.celestial['guide-arch'].position[2]<-11&&log.celestial['guide-song'].song>.86)
})
