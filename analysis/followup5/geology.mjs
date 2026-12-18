// Reproduce with node analysis/followup5/geology.mjs [zone ...] from project root.
// "before" is the unmodified follow-up 4 Chrome shot. 1s, start pose and
// 960x540 match analysis/shots.mjs. Detail cameras are staged at 1280x720.
import fs from 'node:fs'
import {inspect} from './browser.mjs'

const views={
  desert:{
    ridge:[[.48,7.37,-4],[.65,11.28,-35],32],
    cleft:[[-2.2,6.45,-11.22],[5.3,11.45,-34],33],
    thumb:[[4.3,2.4,.4],[19.1,10.48,-12],51],
    sage:[[.42,1.1,11.1],[2.5,.57,9.1],43],
    dune:[[-1.53,1.56,6.1],[.51,.74,2.11],48],
    overlook:[[3.48,17.4,11.73],[-3,5.1,-19],59]
  },
  gorge:{
    robes:[[-.74,1.59,12.42],[-2.94,1.29,10.87],47],
    bank:[[.57,1.65,8.15],[-2.576,.45,5.91],52],
    canyon:[[-1.44,6.51,7.8],[5.44,9.51,-3.3],64],
    falls:[[-2,1.65,-1.95],[3.93,2.14,-4.02],48],
    overlook:[[.45,14.31,13.4],[-1.23,1.83,-5.27],61]
  },
  citadel:{
    basin:[[.57,3.54,16.88],[-1.9,-.05,11.73],57],
    bank:[[2.14,1.5,6.71],[-.17,.23,4.85],55],
    spires:[[2.31,3.71,7.68],[-2,10,-16],52],
    crags:[[.58,4.7,3.58],[11.5,7.41,-5.91],62],
    overlook:[[1.18,13.6,15.92],[-1.6,1.56,-.39],60]
  },
  cloud:{
    rotunda:[[.28,1.71,-5.21],[0,5.36,-22.3],48],
    shrubs:[[1.86,1.57,15.41],[4.92,.71,12.23],47],
    arcade:[[1.22,2.36,20.72],[4.46,1.12,-4.6],45],
    overlook:[[.17,12.64,6.31],[.63,3.2,-14.5],58]
  }
}

await inspect('geology',5431,async({root,page,check,log,base})=>{
  const p=await page(960,540)
  await p.goto(base+'analysis/check.html')
  await p.waitForFunction(()=>window.shot!==undefined)
  const args=process.argv.slice(2)
  log.scenes={}
  for(const [id,poses] of Object.entries(views)){
    if(args.length&&!args.includes(id))continue
    await p.setViewportSize({width:960,height:540})
    fs.copyFileSync('analysis/qa/fourth/'+id+'.jpg',root+id+'-before.jpg')
    const details=log.scenes[id]=await p.evaluate(id=>{
      e.resize()
      shot(id,1)
      const models={}
      for(const actor of e.world.scene.children.filter(c=>c.isInstancedMesh&&c.name)){
        models[actor.name]={triangles:(actor.geometry.index?.count??actor.geometry.attributes.position.count)/3,
          bakedColors:!!actor.geometry.attributes.color,count:actor.count}
      }
      return {models,pilgrims:e.world.actors.length,frames:{}}
    },id)
    const expected={
      desert:['Caprock','Cleft','Thumb','Scree','Sagebrush','Shingle'],
      gorge:['Escarpment','Basalt','Shingle'],citadel:['Escarpment','Basalt','Shingle'],cloud:['Parterre']
    }[id]
    check(id+' instanced GLB models, vertex AO and triangle budgets',expected.every(name=>{
      const m=details.models[name]
      return m&&m.count>0&&m.bakedColors&&m.triangles>=400&&m.triangles<=1200
    }))
    if(id==='gorge')check('Seven robed pilgrims',details.pilgrims===7)
    const [portal,rear]=await p.evaluate(()=>e.world.gates.slice(0,2).map(g=>{
      const s=Math.sin(g.yaw),c=Math.cos(g.yaw)
      return [[g.x+s*1.2,g.y+1.67,g.z+c*1.2],[g.x,g.y+1.98,g.z],55]
    }))
    for(const [label,pose] of Object.entries({after:null,...poses,portal,rear})){
      if(pose)await p.setViewportSize({width:1280,height:720})
      const f=await p.evaluate(pose=>{
        const c=e.camera,w=e.world
        if(pose){
          e.resize()
          c.position.set(...pose[0]);c.lookAt(...pose[1]);c.fov=pose[2];c.updateProjectionMatrix()
        }
        e.draw(1,.016);e.draw(1,.016)
        return {eye:c.position.toArray(),quaternion:c.quaternion.toArray(),fov:c.fov,
          inWalkBounds:!w.blocked(...c.position.toArray()),height:c.position.y-w.floor(c.position.x,c.position.z)}
      },pose)
      const file=id+'-'+label
      details.frames[file]=f
      await p.screenshot({path:root+file+'.jpg',quality:96})
    }
  }
})
