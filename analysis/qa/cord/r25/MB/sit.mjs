import {open,go,shot} from '../E/lib.mjs'
const {browser,page,errors,wait}=await open({width:1280,height:720});await go(page,'terrace');await wait(1500)
await page.evaluate(()=>{const s=audit.story,g=s.object.group,e=audit.engine,w=e.world,p=e.camera.position,V=p.constructor;g.updateMatrixWorld(true);const a=g.localToWorld(new V(.56,0,0)),b=g.localToWorld(new V(-.4,.74,0));p.set(a.x,w.floor(a.x,a.z)+1.67,a.z);e.yaw=Math.atan2(a.x-b.x,a.z-b.z);e.pitch=-.75})
for(let i=0;i<9;i++){await wait(1000);console.log(i,await page.evaluate(()=>({seat:+(audit.engine.flight.seat??0).toFixed(2),pitch:+audit.engine.pitch.toFixed(2)})))}
await shot(page,process.argv[2]);console.log([...new Set(errors)].slice(0,3));await browser.close()
