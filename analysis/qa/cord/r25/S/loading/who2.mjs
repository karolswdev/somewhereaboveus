// Which programs were asked about and then thrown away before the driver had answered?
import {open} from './lib.mjs'
const init=()=>{const L=WebGL2RenderingContext.prototype.linkProgram,lt=new WeakMap();window.__q=[];WebGL2RenderingContext.prototype.linkProgram=function(p){lt.set(p,performance.now());return L.call(this,p)};window.__lt=lt;const P=WebGL2RenderingContext.prototype,g=P.getProgramParameter,d=P.deleteProgram,m=new WeakMap();window.__w={asked:0,late:[],del:0}
  P.getProgramParameter=function(p,k){const r=g.call(this,p,k);if(k===0x91B1){__w.asked++;m.set(p,{r,at:performance.now(),by:new Error().stack.split('\n').slice(2,5).map(x=>x.trim().slice(0,90)).join(' < ')})}return r}
  P.deleteProgram=function(p){__w.del++;{const e=new Error().stack.split('\n').slice(2,12).map(x=>x.trim().split(' ')[1]).join('<');__q.push([Math.round(performance.now()-__lt.get(p)),Math.round(performance.now()),e])};const q=m.get(p);if(q&&!q.r)__w.late.push([Math.round(performance.now()-q.at),q.by]);else if(!q)__w.never=(__w.never||0)+1;return d.call(this,p)}}
for(let i=0;i<Number(process.argv[2]||4);i++){
  const {browser,page,errors}=await open({init})
  await page.evaluate(()=>{const s=audit.story,d=new Date(),t=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');Object.assign(s.data,{at:33,stage:9,known:['pulse','rise','slow','cord','turn','strip','met','yes','no'],ending:'stayed',endedOn:t,visits:[t],leaks:[],answers:{window:1}});s.save()})
  await page.evaluate(()=>document.getElementById('story').click());await page.waitForTimeout(6000)
  await page.evaluate(()=>audit.travel('procession'));await page.waitForTimeout(3500)
  const w=await page.evaluate(()=>__w);const by={};for(const [ms,b] of w.late)by[b]=(by[b]||0)+1
  const q=await page.evaluate(()=>__q),g={};for(const [a,t,e] of q){const k=t+' '+e;(g[k]=g[k]||[]).push(a)};for(const k in g)console.log('  ',g[k].length,'ages',Math.min(...g[k]),Math.max(...g[k]),k.slice(0,220));console.log('warnings',errors.length,'asked',w.asked,'deleted',w.del,'never asked',w.never,'deleted unanswered',w.late.length,JSON.stringify(by),w.late.slice(0,3).map(x=>x[0]));await browser.close()
}
