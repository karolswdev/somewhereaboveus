// GPU time by pass (timer queries, one kind a frame in turn), draw calls by pass, and which materials make three look
// their program up again every frame. node passes.mjs TAG room room+ ...
import {open,ticket} from './lib.mjs'
import {writeFileSync} from 'node:fs'
const [tag,...rooms]=process.argv.slice(2),out=[]
const {browser,page,errors}=await open({width:+(process.env.W||1600),height:+(process.env.H||900)})
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
await page.evaluate(()=>{
  const e=audit.engine,r=e.renderer,gl=r.getContext(),x=gl.getExtension('EXT_disjoint_timer_query_webgl2'),film=e.deck.film
  const T=window.__t={turn:0,ns:{},cpu:{},draws:{},q:[]},kinds=['all','mirror','shadow','room','fog','film']
  let busy=false
  const wrap=(o,k,kind)=>{const f=o[k];o[k]=function(...a){
    const mine=kinds[T.turn%kinds.length]===kind&&!busy,d0=r.info.render.calls,t=performance.now();let q
    if(mine){busy=true;q=gl.createQuery();gl.beginQuery(x.TIME_ELAPSED_EXT,q)}
    const v=f.apply(this,a)
    if(mine){gl.endQuery(x.TIME_ELAPSED_EXT);T.q.push([kind,q]);busy=false}
    ;(T.cpu[kind]??=[]).push(performance.now()-t);(T.draws[kind]??=[]).push(r.info.render.calls-d0)
    return v}}
  r.info.autoReset=false
  wrap(e.deck.base,'render','room');wrap(film.atmosphere,'render','fog');wrap(r.shadowMap,'render','shadow')
  const fr=film.render;film.render=function(...a){return fr.apply(this,a)};wrap(film,'render','film')
  const load=e.load.bind(e);e.load=id=>{load(id);wrap(e.world,'render','mirror')};wrap(e.world,'render','mirror')
  wrap(e,'draw','all')
  const d=e.draw;e.draw=(...a)=>{r.info.reset();d.apply(e,a);T.turn++
    while(T.q.length&&gl.getQueryParameter(T.q[0][1],gl.QUERY_RESULT_AVAILABLE)){const [k,q]=T.q.shift();(T.ns[k]??=[]).push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q)}}
})
let mode=''
for(const s of rooms){
  const id=s.replace('+',''),story=s.endsWith('+')
  await ticket(page,Math.max(7,route.indexOf(id)))
  if(!mode&&!story)await page.evaluate(()=>document.getElementById('enter').click())
  if(story&&mode!=='story'){await page.evaluate(()=>document.getElementById('story').click());mode='story'}
  mode||='free'
  await page.waitForTimeout(1500);await page.waitForFunction(()=>!audit.target)
  if(await page.evaluate(()=>audit.engine.world.id)!==id){await page.evaluate(id=>audit.travel(id),id);await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id,{timeout:60000})}
  await page.waitForTimeout(3000)
  await page.evaluate(()=>{__t.ns={};__t.cpu={};__t.draws={}})
  await page.waitForTimeout(4000)
  const row=await page.evaluate(()=>{
    const m=a=>+([...(a||[0])].sort((x,y)=>x-y)[(a||[0]).length>>1]).toFixed(2),o=f=>Object.fromEntries(Object.entries(f).map(([k,v])=>[k,m(v)]))
    // Who is looked up again: transparent two-sided, drawn as two passes; or one material on instanced and plain meshes.
    const two=[],mix=new Map();audit.engine.world.scene.traverse(o=>{const a=o.material;if(!a||a.length||!o.isMesh)return
      if(a.transparent&&a.side===2&&!a.forceSinglePass)two.push([a.type,o.visible])
      const k=mix.get(a.uuid)||{t:a.type,s:new Set()};k.s.add([!!o.isInstancedMesh,!!o.instanceColor,!!o.geometry.attributes.color].join());mix.set(a.uuid,k)})
    const c=audit.engine.renderer.domElement
    return {gpu:o(__t.ns),cpu:o(__t.cpu),draws:o(__t.draws),size:[c.width,c.height],twoPass:two.length,twoPassVisible:two.filter(x=>x[1]).length,mixed:[...mix.values()].filter(k=>k.s.size>1).length,mirror:!!audit.engine.world.mirror,fog:!!audit.engine.world.banks.density}
  })
  out.push({room:s,...row});console.log(s,JSON.stringify(row))
}
writeFileSync(`analysis/qa/cord/r23/P/passes-${tag}.json`,JSON.stringify({out,errors},null,1))
console.log('errors',[...new Set(errors)].slice(0,8));await browser.close()
