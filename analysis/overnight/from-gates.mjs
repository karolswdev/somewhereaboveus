// Stand in front of every gate with your back to it and look into the realm:
// the view a walker has on turning away from a threshold.
//   node analysis/overnight/from-gates.mjs <folder> [id…]   -> <id>-gN.jpg + mosaics mN.jpg (via python)
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones.map(z=>z.id)
const [folder='gates',...want]=process.argv.slice(2),dir='analysis/qa/overnight/'+folder
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:960,height:540}})
await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html');await p.waitForFunction(()=>window.shot)
const list=[]
for(const id of want.length?want:ids){
  const n=await p.evaluate(id=>{shot(id,6.5);return e.world.gates.length},id)
  for(let g=0;g<n;g++){
    const ok=await p.evaluate(g=>{
      const w=e.world,c=e.camera,gt=w.gates[g],t=6.5
      // step out of the arch along its facing, whichever side is walkable
      let pos=null
      for(const d of [2.2,-2.2,3.2,-3.2]){const x=gt.x+Math.sin(gt.yaw)*d,z=gt.z+Math.cos(gt.yaw)*d;if(!w.blocked(x,w.floor(x,z)+1.67,z)){pos=[x,w.floor(x,z)+1.67,z,d];break}}
      if(!pos)return false
      const dx=pos[0]-gt.x,dz=pos[2]-gt.z,m=Math.hypot(dx,dz)
      c.position.set(pos[0],pos[1],pos[2])
      for(let i=0;i<20;i++)w.update(t-(20-i)*.05,.05)
      c.position.set(pos[0],pos[1],pos[2]);c.lookAt(pos[0]+dx/m*10,pos[1]+.4,pos[2]+dz/m*10);c.fov=w.fov;c.updateProjectionMatrix()
      e.renderer.shadowMap.needsUpdate=true;e.draw(t,.016);e.draw(t,.016);return true
    },g)
    if(!ok){console.log(id,'gate',g,'no standing room');continue}
    await p.waitForTimeout(40);await p.evaluate(()=>e.draw(6.5,.016))
    await p.screenshot({path:`${dir}/${id}-g${g}.jpg`,quality:82});list.push(`${id}-g${g}`)
  }
}
fs.writeFileSync(dir+'/list.json',JSON.stringify(list));await b.close()
