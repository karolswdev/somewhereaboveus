// At a pose, why no place will do: every candidate of `ahead`, and what refuses it. ROOM= STAGE= P=x,z YAW= PITCH=
import {open,enter} from './lib.mjs'
const g=await open('analysis/qa/cord/r24/L/why'),{page,wait}=g,E=process.env
await enter(g,E.ROOM,+(E.STAGE||0));await wait(1200)
await page.evaluate(([x,z,yaw,q])=>{const e=audit.engine,p=e.camera.position;p.set(x,e.world.floor(x,z)+1.67,z);e.velocity.setScalar(0);if(!isNaN(yaw))e.yaw=yaw;e.pitch=q},[...E.P.split(',').map(Number),E.YAW?+E.YAW:NaN,+(E.PITCH||-.1)]);await wait(600)
console.log(JSON.stringify(await page.evaluate(()=>{const L=audit.story.listeners,e=audit.engine,p=e.camera.position,w=e.world,g=L.ground,f=e.camera.getWorldDirection(p.clone()),n=Math.hypot(f.x,f.z),fx=f.x/n,fz=f.z/n,why={},eg={}
  L.hemLow=-.97
  for(const d of [4.14,3.7,3.2,2.6,1.8,1.35])for(const l of [0,.18,-.18,.36,-.36]){const far=d/Math.hypot(1,l),o=far*l,x=p.x+fx*far-fz*o,z=p.z+fz*far+fx*o,fl=w.floor(x,z),y=w.floor(p.x,p.z),lift=L.tiptoe(p,f,x,z,fl,.83,0)
    const k=L.apart(p,x,fl+lift,z)>4.3?'apart':Math.abs(fl-y)>2.5?'2.5':!g.fits(x,z,fl)?'fits':g.reach(x,z)===Infinity?'reach':!L.outside(x,z)?'outside':L.fills(p,f,x,fl+lift,z)<=0?'fills':![.3,.55,.8].every(u=>{const qx=p.x+(x-p.x)*u,qz=p.z+(z-p.z)*u;return g.fits(qx,qz,w.floor(qx,qz))})?'between':L.hoods.some(h=>h!==L.child&&h.actor.visible&&L.hides(p,x,z,h.actor,true))?'hood':'ok'
    why[k]=(why[k]??0)+1;(eg[k]??=[]).push([d,l,+(fl-y).toFixed(2),+lift.toFixed(2),+L.top.y.toFixed(2),+L.hem.y.toFixed(2)])}
  return {p:[p.x,p.y,p.z],why,eg}}),null,0));await wait(6000);await page.screenshot({path:'analysis/qa/cord/r24/L/why/last.jpg',type:'jpeg'});console.log(JSON.stringify(await page.evaluate(()=>window.__w.filter(r=>r.UP))));await g.browser.close()
