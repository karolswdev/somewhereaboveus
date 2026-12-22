// What stops the picture a second time in a new story room, after its first draw: which GL calls, in which frame, and who made them.
import {open,travel,ticket} from './lib.mjs'
const {browser,page,errors}=await open({init:()=>{const P=WebGL2RenderingContext.prototype,now=performance.now.bind(performance);window.__c=[]
  for(const k of ['getProgramInfoLog','getProgramParameter','texImage2D','texSubImage2D','bufferData','drawElements','drawArrays','drawElementsInstanced','readPixels','clientWaitSync','compileShader','linkProgram','getActiveUniform','generateMipmap','texStorage2D']){const o=P[k];P[k]=function(...a){const t=now(),r=o.apply(this,a),d=now()-t;if(d>12||k==='linkProgram')__c.push([k,performance.timeOrigin+t,d,d>60?new Error().stack.split('\n').slice(2).map(l=>(l.match(/at (\S+)/)||[])[1]).filter(n=>n&&!/^WebGL|^Object|^http|^renderObject/.test(n)).slice(0,14).join('<'):'']);return r}}}})
const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
await ticket(page,1);await page.evaluate(()=>document.getElementById('story').click());await page.waitForTimeout(6000)
for(const id of process.argv.slice(2)){
  await ticket(page,route.indexOf(id));await page.evaluate(()=>{__c.length=0;__loads.length=0;__shown=0});await travel(page,id,3000)
  const r=await page.evaluate(()=>{const t0=__loads[0][1];return {shown:Math.round(__shown-t0),f:__f.filter(x=>x[1]>50&&x[0]>__shown-5).map(x=>{const c=__c.filter(c=>c[1]>=x[0]&&c[1]<=x[0]+x[1]),by={};for(const k of c){by[k[0]]??=[0,0];by[k[0]][0]++;by[k[0]][1]+=Math.round(k[2])}
    return [Math.round(x[0]-t0),Math.round(x[1]),JSON.stringify(by),[...new Set(c.map(k=>k[3]).filter(Boolean))].slice(0,2)]})}})
  console.log(id,'first drawn',r.shown);for(const f of r.f)console.log('   ',f[0]+':'+f[1],f[2],'\n        ',f[3].join('\n         '))
}
await browser.close()
