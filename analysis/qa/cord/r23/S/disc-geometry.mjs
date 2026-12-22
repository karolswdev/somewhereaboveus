// Clearances at the World Disc: seen() strict and with a raised eye, along the gold's last metres.
import {open,ticket} from '../../r21/A/lib.mjs'
const {browser,page,errors,wait}=await open('/private/tmp/claude-501/s/994263197868/scratchpad/dg',{width:1280,height:720})
await ticket(page,32,0);await page.click('#story');await wait(2000)
await page.evaluate(()=>audit.travel('disc'))
await page.waitForFunction(()=>audit.engine.world.id==='disc'&&!audit.target&&audit.story.under&&audit.story.ways,null,{timeout:60000});await wait(1500)
console.log(JSON.stringify(await page.evaluate(async()=>{
  const s=audit.story,u=s.under,w=audit.engine.world,V=audit.engine.camera.position.constructor,c=u.aim.clone(),rim=17.03
  const clear=(x,y,z)=>{const dx=c.x-x,dz=c.z-z,a=dx*dx+dz*dz,b=x*dx+z*dz,i=rim*rim-x*x-z*z;return +(y+(c.y-y)*(-b+Math.sqrt(b*b+a*i))/a).toFixed(3)}
  const L=s.ways.line,end=L.at(-1),rows=[];let back=0
  for(let i=L.length-1;i>0&&back<4;i--){const a=L[i],b=L[i-1],n=Math.hypot(a.x-b.x,a.z-b.z);for(let k=0;k<n;k+=.1){const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n,y=w.floor(x,z)+1.67;rows.push([+(back+k).toFixed(2),+x.toFixed(2),+z.toFixed(2),+y.toFixed(2),clear(x,y,z)])}back+=n}
  return {start:w.start,end:[end.x,end.y,end.z],spots:s.ways.gold.spots.slice(0,s.ways.runs[0][1]).slice(-4),n:L.length,first:L[0],rows}
})),errors);await browser.close()
