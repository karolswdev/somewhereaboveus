import {inspect} from './browser.mjs'
import fs from 'node:fs'
const ids=process.argv.slice(2)
const poses={
 terrace:[
   ['089',[.28,3.21,-3.07],[-.04,3.32,-22],61,22.72,true],
   ['mantle',[1.77,7.56,25.72],[.89,7.56,23.64],52,1.1,true],
 ],
 disc:[
   ['lookout',null,null,43,1],
   ['surface',[0,2.38,11],[2,2,-5],59,4],
   ['above',[27,15,7],[0,0,0],58,6],
   ['underside',[-14,-8,24],[0,1.3,1],61,12],
   ['guide',[-4,9.12,35.6],[-4.5,8,31],46,2],
   ['119',[-6,14,48],[0,-11,0],75,1,true],
   ['117',[-4,13,51],[0,-13,0],74,3,true],
   ['118',[4,14,49],[0,-13,0],75,2,true],
   ['field',[0,15,46],[0,-4,0],55,2],
 ],
 maze:[
   ['entry',null,null,62,1],
   ['107',[1.9,1.39,17.4],[-1.42,5.15,-7],85,1,true],
   ['110',[0,8,2],[0,29,-.07],108,30,true],
   ['upper',[7,14,0],[-7,1,-7],67,5],
   ['sage',[-1.36,1.67,5.37],[-2.83,1.23,2.96],52,4,true],
   ['dome',[0,4,.02],[0,22,0],105,6]
 ]
}
await inspect('views',5465,async({root,check,log,page,base})=>{
 const p=await page()
 await p.goto(base+'?scene=disc&audit')
 await p.click('#enter');await p.keyboard.press('f')
 await p.waitForTimeout(600)
 for(const id of (ids.length?ids:Object.keys(poses))){
   await p.evaluate(id=>audit.load(id),id)
   for(const [name,position,aim,fov,t,tall] of poses[id]){
     await p.setViewportSize(tall?{width:648,height:1152}:{width:1280,height:720})
     const jpg=await p.evaluate(({position,aim,fov,t})=>{
       const e=audit.engine,w=e.world,c=e.camera
       c.position.set(...(position||w.start));c.lookAt(...(aim||w.look))
       c.fov=fov;e.resize();e.draw(t,.01);e.draw(t,0)
       return e.renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1]
     },{position,aim,fov,t})
     fs.writeFileSync(root+id+'-'+name+'.jpg',Buffer.from(jpg,'base64'))
   }
   log[id]=poses[id]
 }
})
