// Shared by the stream-P checks: Chrome on the game with every GL call that matters counted and timed.
import {chromium} from 'playwright'
export const root='http://localhost:5965'
export async function open({width=1280,height=720,init,args=[]}={}){
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--enable-precise-memory-info',...args]})
  const page=await (await browser.newContext({viewport:{width,height}})).newPage()
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||/THREE|GL/.test(m.text()))errors.push(m.type()+': '+m.text().slice(0,300))})
  await page.addInitScript(()=>{
    const now=performance.now.bind(performance),P=WebGL2RenderingContext.prototype
    const g=window.__gl={on:true,n:{},ms:{},reset(){this.n={};this.ms={}}}
    for(const k of ['compileShader','linkProgram','getProgramParameter','getProgramInfoLog','getShaderInfoLog','getActiveUniform','getUniformLocation','texImage2D','texSubImage2D','texSubImage3D','texImage3D','texStorage2D','texStorage3D','generateMipmap','bufferData','bufferSubData','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','clear','bindFramebuffer','useProgram','deleteProgram','deleteTexture','createTexture','createProgram','getError','readPixels','uniformMatrix4fv','bindTexture','bindVertexArray']){
      const o=P[k]
      P[k]=function(...a){const t=now(),r=o.apply(this,a);g.ms[k]=(g.ms[k]||0)+now()-t;g.n[k]=(g.n[k]||0)+1;return r}
    }
  })
  // COLD=1: every program is new to this machine, as it is to a first-time player (macOS keeps what it has compiled for
  // good, so a second run of anything is flattered). A test that is never true, with a number of this run's own in it.
  if(process.env.COLD)await page.addInitScript(k=>{const P=WebGL2RenderingContext.prototype,o=P.shaderSource
    P.shaderSource=function(s,t){const v=this.getShaderParameter(s,this.SHADER_TYPE)===this.VERTEX_SHADER
      return o.call(this,s,t.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/,m=>m+(v?`if(gl_VertexID<-${k})return;`:`if(gl_FragCoord.x<-${k}.5)discard;`)))}},1000+Math.floor(Math.random()*1e6))
  if(init)await page.addInitScript(init)
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:90000})
  return {browser,page,errors}
}
/** A ticket at room `at` of the route, everything learnt. */
export const ticket=(page,at,stage=0)=>page.evaluate(([at,stage])=>{const s=audit.story;Object.assign(s.data,{at,stage,known:['pulse','rise','slow','cord','turn','strip','ride','notes','met'],answers:{},leaks:[],met:[],recalls:[],ending:undefined});s.save()},[at,stage])
