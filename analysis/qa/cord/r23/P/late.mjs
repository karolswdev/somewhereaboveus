// Which programs are made, or first used, after a room is up, by what: node late.mjs room room+ ...
import {open,ticket} from './lib.mjs'
const {browser,page,errors}=await open();process.on("exit",()=>console.log(errors.slice(0,4)))
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
await page.evaluate(()=>{
  window.__t0=0;const P=WebGL2RenderingContext.prototype,r=audit.engine.renderer,l=window.__late=[];let cur='',cam=''
  const rb=r.renderBufferDirect;r.renderBufferDirect=function(c,s,g,m,o,...a){cur=[o.name||o.type,o.parent?.name||o.parent?.type,m.type,m.side,o.isInstancedMesh?'inst':'',s?'':'shadow'].join('/');const v=rb.call(this,c,s,g,m,o,...a);cur='';return v}
  for(const k of ['linkProgram','getProgramInfoLog','texSubImage2D','texStorage2D']){const o=P[k];P[k]=function(...a){const t=performance.now(),v=o.apply(this,a),ms=performance.now()-t
    if(k==='linkProgram'||ms>4)l.push([+((t-__t0)/1000).toFixed(2),k,+ms.toFixed(0),cur,k==='linkProgram'||k.startsWith('tex')?new Error().stack.split('\n').slice(2).map(x=>(x.trim().split(" ")[1]||"")+':'+(x.match(/src\/[^?:]*[^)]*/)||[''])[0]).filter(x=>x.includes('src/')).slice(0,4).join(' < '):'']);return v}}
})
await page.evaluate(()=>{window.__t0=0})
let mode=''
for(const s of process.argv.slice(2)){
  const id=s.replace('+',''),story=s.endsWith('+')
  await ticket(page,Math.max(7,route.indexOf(id)))
  if(!mode&&!story)await page.evaluate(()=>document.getElementById('enter').click())
  if(story&&mode!=='story'){await page.evaluate(()=>document.getElementById('story').click());mode='story'}
  mode||='free'
  await page.waitForTimeout(1500);await page.waitForFunction(()=>!audit.target);await page.waitForTimeout(5000)
  await page.evaluate(id=>{__late.length=0;__t0=performance.now();audit.travel(id)},id)
  await page.waitForTimeout(8000)
  console.log(s);const all=await page.evaluate(()=>__late),f=all[0]?.[0]??0;for(const x of all)if(x[0]>f+.12)console.log('  ',JSON.stringify(x))
}
await browser.close()
