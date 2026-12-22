// Shared by the stream-X checks. COLD (default) makes every program new to this machine, as r23/P/lib.mjs does; WARM=1 does not.
import {chromium} from 'playwright'
export const root=process.env.SKY_URL||'http://localhost:6014'
export const cold=!process.env.WARM
export async function open({width=1280,height=720,query='?audit',init,headless=!process.env.HEADED,context={},coldly=cold}={}){
  const browser=await chromium.launch({channel:'chrome',headless,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
  const page=await (await browser.newContext({viewport:{width,height},...context})).newPage()
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||/THREE|GL/.test(m.text()))errors.push(m.type()+': '+m.text().slice(0,300))})
  // (The kind of each shader is noted as it is made: to ask the driver for it, as r23's harness does, is a wait of its own.)
  if(coldly)await page.addInitScript(k=>{const P=WebGL2RenderingContext.prototype,o=P.shaderSource,c=P.createShader,kinds=new WeakMap()
    P.createShader=function(t){const s=c.call(this,t);kinds.set(s,t);return s}
    P.shaderSource=function(s,t){const v=kinds.get(s)===this.VERTEX_SHADER
      return o.call(this,s,t.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/,m=>m+(v?`if(gl_VertexID<-${k})return;`:`if(gl_FragCoord.x<-${k}.5)discard;`)))}},1000+Math.floor(Math.random()*1e6))
  // Which programs are begun when.
  await page.addInitScript(()=>{const P=WebGL2RenderingContext.prototype,l=P.linkProgram;window.__links=[];P.linkProgram=function(p){__links.push(performance.timeOrigin+performance.now());return l.call(this,p)}})
  // Every frame callback's own length, and when it began (epoch ms), with a mark for each room built.
  await page.addInitScript(()=>{const f=window.__f=[],raf=window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame=cb=>raf(t=>{const a=performance.now();cb(t);f.push([performance.timeOrigin+a,performance.now()-a])})})
  if(init)await page.addInitScript(init)
  await page.goto(root+'/'+query)
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:90000})
  await page.evaluate(()=>{audit.audio.setLevels({master:0})
    const e=audit.engine,load=e.load.bind(e);window.__loads=[]
    e.load=id=>{const t=performance.now();load(id);__loads.push([id,performance.timeOrigin+t,performance.now()-t])}
    // When the picture of a new room was first drawn (the end of that draw).
    const draw=e.draw.bind(e);window.__shown=0;e.draw=(...a)=>{draw(...a);if(__loads.length&&!__shown)__shown=performance.timeOrigin+performance.now()}})
  return {browser,page,errors}
}
/** What Chrome really put up: every composited frame, with its own time (epoch s). */
export async function cast(page,{quality=70,width=640,height=360}={}){
  const cdp=await page.context().newCDPSession(page),frames=[]
  cdp.on('Page.screencastFrame',f=>{frames.push({t:f.metadata.timestamp*1000,data:f.data});cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})})
  await cdp.send('Page.startScreencast',{format:'jpeg',quality,maxWidth:width,maxHeight:height,everyNthFrame:1})
  return {frames,stop:async()=>{await cdp.send('Page.stopScreencast');await cdp.detach()}}
}
export const travel=async(page,id,after=1500)=>{
  await page.evaluate(id=>{__f.length=0;audit.travel(id)},id)
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target,id,{timeout:60000}).catch(e=>{console.log('stuck in',id);throw e})
  await page.waitForTimeout(after)
}
export const ticket=(page,at,stage=0)=>page.evaluate(([at,stage])=>{const s=audit.story;Object.assign(s.data,{at,stage,known:['pulse','rise','slow','cord','turn','strip','ride','notes','met'],answers:{},leaks:[],met:[],recalls:[],ending:undefined});s.save()},[at,stage])
