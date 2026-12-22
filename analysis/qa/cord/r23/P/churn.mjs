// Whose program three looks up again every frame, and why: node churn.mjs room room+ ...
import {open,ticket} from './lib.mjs'
const {browser,page,errors}=await open()
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
let mode=''
for(const s of process.argv.slice(2)){
  const id=s.replace('+',''),story=s.endsWith('+');await ticket(page,Math.max(7,route.indexOf(id)))
  if(!mode&&!story)await page.evaluate(()=>document.getElementById('enter').click())
  if(story&&mode!=='story')await page.evaluate(()=>document.getElementById('story').click())
  await page.waitForTimeout(2000);mode=story?'story':'free'
  await page.evaluate(id=>audit.travel(id),id);await page.waitForTimeout(+(process.env.MS||7000))
  const r=await page.evaluate(()=>new Promise(done=>{
    const r=audit.engine.renderer,rb=r.renderBufferDirect,seen=new Map(),state=new Map();let frames=0,draws=0
    r.renderBufferDirect=function(c,s,g,m,o,...a){
      draws++
      const now=[m.version,!!o.isInstancedMesh,!!o.instanceColor,!!g.morphAttributes.position,!!g.attributes.color,!!g.attributes.uv1,!!g.attributes.tangent].join(),was=state.get(m)
      if(was!==undefined&&was!==now){const k=[o.name||o.type,o.parent?.name||o.parent?.type,m.type,was.split(',')[0]!==now.split(',')[0]?'version':'kind '+was+' > '+now].join('/').replace(/version.*/,'version');seen.set(k,(seen.get(k)||0)+1)}
      state.set(m,now);return rb.call(this,c,s,g,m,o,...a)}
    const d=audit.engine.draw;audit.engine.draw=function(...a){d.apply(this,a);if(++frames===60){r.renderBufferDirect=rb;audit.engine.draw=d;done({draws:draws/60,by:[...seen].map(([k,v])=>[+(v/60).toFixed(1),k]).sort((a,b)=>b[0]-a[0]).slice(0,12)})}}
  }))
  console.log(s,r.draws.toFixed(0));for(const x of r.by)console.log('  ',x.join(' '))
}
console.log(errors.slice(0,3));await browser.close()
