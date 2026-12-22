// The owner's gallery: one clip with the game's own sound for every thing. A pulse, it develops in, a slow look, it goes.
// node objects.mjs <out dir> [room|shoes|apex|disc ...]      places: views.json (W the room's metres, L the thing's own)
// The pulse is given with E; the thing is only kept 8 s instead of the game's 2, so that there is time to walk up to it.
import {open,go,record} from './lib.mjs'
import {readFileSync} from 'node:fs'
const views=JSON.parse(readFileSync(new URL('./views.json',import.meta.url))),[out,...some]=process.argv.slice(2)
const names=some.length?some:[...Object.keys(views),'shoes','apex','disc']
let b
for(const id of names){
  // A browser of its own now and then: the sound of a long session stays clean.
  b??=await open();const {page,errors,wait}=b,n=errors.length
  await page.evaluate(()=>{clearInterval(window.h);window.h=setInterval(()=>{const s=audit.story.listeners.small;if(s)s.visible=false},4)
    const s=audit.story;if(!s.__leak){s.__leak=s.leak.bind(s);s.leak=(t,d,h)=>s.__leak(t===1.9?8:t,d,h)}
    // From one place to the other, eased, the eye always the same height over the floor.
    window.walk=(frame,a,b,from,to)=>{cancelAnimationFrame(window.w);const e=audit.engine,p=e.camera.position,V=p.constructor,g=audit.story.object?.group,t0=performance.now()
      const at=v=>{const x=new V(v[0],0,v[1]),t=new V(v[2],v[3],v[4]);if(frame==='L'){g.updateMatrixWorld(true);g.localToWorld(x);g.localToWorld(t)}x.y=e.world.floor(x.x,x.z)+(v[5]??1.67);return [x,t]},[A,Ta]=at(a),[B,Tb]=at(b)
      const step=()=>{const s=Math.min(1,Math.max(0,((performance.now()-t0)/1000-from)/(to-from))),k=s*s*s*(s*(6*s-15)+10),x=A.clone().lerp(B,k),t=Ta.clone().lerp(Tb,k)
        p.copy(x);e.velocity.setScalar(0);e.yaw=Math.atan2(x.x-t.x,x.z-t.z);e.pitch=Math.atan2(t.y-x.y,Math.hypot(t.x-x.x,t.z-x.z));window.w=requestAnimationFrame(step)};step()}})
  const E=()=>page.keyboard.press('KeyE'),room=id==='shoes'?'wardrobe':id
  if(id==='disc'){
    await page.evaluate(()=>{Object.assign(audit.story.data,{at:32,answers:{...audit.story.data.answers,next:1,cold:2}});window.__cordHour=21.5;audit.travel('disc')})
    await page.waitForFunction(()=>audit.engine.world.id==='disc'&&!audit.target&&audit.story.under,null,{timeout:60000});await wait(1500)
    await page.evaluate(async()=>{const {vantage:v}=await import('/src/cord/disc.ts'),k=1.08;cancelAnimationFrame(window.w)
      window.d=setInterval(()=>{const e=audit.engine,p=e.camera.position,a=audit.story.under.aim;p.set(v[0]*k,e.world.floor(v[0]*k,v[2]*k)+1.67,v[2]*k);e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=Math.atan2(a.y-p.y,Math.hypot(a.x-p.x,a.z-p.z))+(window.up??0);e.velocity.setScalar(0);const s=audit.story.listeners;for(const o of [s.small,s.tall])if(o)o.scale.setScalar(.001)},4)})
    await wait(12000)
    await record(page,`${out}/${id}.mp4`,12500,async()=>{await wait(900);await E();await page.evaluate(()=>{const c=audit.engine.camera,t=performance.now();c.__u??=c.updateProjectionMatrix.bind(c)
      c.updateProjectionMatrix=()=>{const s=Math.min(1,Math.max(0,((performance.now()-t)/1000-2)/6));window.up=.095*s*s*(3-2*s);c.zoom=1+1.5*s*s*(3-2*s);c.__u()};window.z=setInterval(()=>c.updateProjectionMatrix(),4)})})
  }else if(id==='apex'){
    await go(page,'apex');await wait(2000)
    const v=await page.evaluate(()=>{const s=audit.story,t=s.elder.group.position,a=s.listeners.tall.position,at=(k,q)=>[t.x+(t.x-a.x)*k+q,t.z+(t.z-a.z)*k+1.6*k,t.x,t.y+.35,t.z];return [at(1.42,.4),[...at(.7,.2),1.35]]})
    await page.evaluate(v=>walk('W',v[0],v[1],99,100),v);await wait(2500)
    await record(page,`${out}/${id}.mp4`,12800,async()=>{await page.evaluate(v=>walk('W',v[0],v[1],3,8.5),v);await wait(900);await E()})
  }else{
    await go(page,room);await page.evaluate(()=>{audit.story.data.stage=9})
    let v=views[id]
    if(id==='shoes')v=await page.evaluate(()=>{let q;audit.engine.world.scene.traverse(o=>{if(!q&&o.isMesh&&/shoe/i.test(o.name+o.parent?.name+o.material?.name)&&o.material.map&&!o.userData.plain){let p=o,own=false;for(;p;p=p.parent)if(p===audit.story.object?.group)own=true;if(!own){o.geometry.computeBoundingBox();q=o.geometry.boundingBox.getCenter(o.position.clone()).applyMatrix4(o.matrixWorld)}}});return ['W',[q.x-1.7,q.z+1.3,q.x,q.y,q.z],[q.x-.5,q.z+.32,q.x,q.y,q.z,.85]]})
    await page.evaluate(v=>walk(v[0],v[1],v[2],99,100),v);await wait(3500)
    await record(page,`${out}/${id}.mp4`,id==='shoes'?9000:12600,async()=>{await page.evaluate(v=>walk(v[0],v[1],v[2],...(v[3]??[2.8,8.2])),id==='shoes'?[...v,[1.2,6.5]]:v);await wait(900);if(id!=='shoes')await E()})
  }
  console.log(id,[...new Set(errors.slice(n))].slice(0,2).join(' | ')||'ok')
  if(names.indexOf(id)%6===5||id==='disc'){await b.browser.close();b=undefined}
}
await b?.browser.close()
