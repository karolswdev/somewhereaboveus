import {open,go} from './lib.mjs'
const {browser,page}=await open()
for(const id of process.argv.slice(2)){await go(page,id);console.log(id,JSON.stringify(await page.evaluate(()=>{const o=audit.story.object,w=audit.engine.world,g=o.group,b=o.span,f=[];g.updateMatrixWorld(true);const V=g.position.constructor;for(let z=-1.5;z<=1.51;z+=.5){const r=[];for(let x=-2.5;x<=2.51;x+=.5){const p=new V(x,0,z).applyMatrix4(g.matrixWorld);r.push(+(w.floor(p.x,p.z)-g.position.y).toFixed(3))}f.push(r)}
return {pos:g.position.toArray(),yaw:g.rotation.y,q:g.quaternion.toArray(),span:[b.min.toArray(),b.max.toArray()],line:(audit.story.ways?.line??[]).filter((_,i)=>i%3==0).map(q=>[+q.x.toFixed(1),+q.z.toFixed(1)]).slice(0,40),f}})))}
await browser.close()
