// r23 stream T: which way the held loop is drawn in, when the cord is taken up while the visitor looks away from whoever
// holds it (codex): the small one's place, the grip and the other hand, in metres to the side of its middle.
//   SKY_URL=http://localhost:5963 node analysis/qa/cord/r23/T/B/hold-away.mjs
import {open} from './lib.mjs'
const o=await open(),{page,wait,look,enter,back}=o
for(const away of [false,true]){
  await enter('maze');await wait(2500)
  await look(await page.evaluate(()=>audit.engine.yaw),-.1);await page.keyboard.down('KeyW');await wait(1600);await page.keyboard.up('KeyW');await wait(600)
  const b=await back();await look(away?b+Math.PI*.8:b,-.12)
  await page.evaluate(()=>{const s=audit.story,t=s.thread,e=audit.engine,V=e.camera.position.constructor,q=t.along(3,new V()),p=e.camera.position,a=s.listeners.small,l=Math.hypot(p.x-q.x,p.z-q.z),f=[(p.x-q.x)/l,(p.z-q.z)/l]
    a.visible=true;const put=()=>a.position.set(q.x,q.y,q.z);s.listeners.update=()=>put();put()
    t.part(true);t.grip(new V(q.x+f[0]*.22+f[1]*.42,q.y+.9,q.z+f[1]*.22-f[0]*.42));t.hold(true)
    window.__f=[f,q.x,q.z]})
  await wait(1500);await look(b,-.12);await wait(700)
  console.log(away?'looking away':'looking at it',JSON.stringify(await page.evaluate(()=>{const t=audit.story.thread,[f,x,z]=window.__f,r=t.tether.rest,n=i=>[(r[i*3]-x)*f[1]-(r[i*3+2]-z)*f[0],r[i*3+1]].map(v=>+v.toFixed(2));return {grip:n(0),middle:n(5),otherHand:n(10),after:n(14),floor:n(26),side:t.loopSide}})))
  await page.reload();await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:90000})
}
console.log('errors',o.errors.length);await o.browser.close()
