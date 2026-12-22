// node analysis/qa/cord/strip2/zerodiff.mjs <room> : where a strip left at 0 changes the frame, if it does.
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const id=process.argv[2]||'mall',skip=process.argv[3]||''
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:960,height:540}})
page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,300))})
await page.goto((process.env.SKY_URL||'http://localhost:5397')+'/analysis/cord-strip.html')
await page.waitForFunction(()=>window.ready)
const r=await page.evaluate(async([id,skip])=>{
  const grab=()=>{const gl=e.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);return {px,w,h}}
  const seed=()=>{let s=20261220;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};performance.now=()=>5000;Date.now=()=>1797768000000}
  seed();e.load(id);for(let i=0;i<4;i++)e.draw(40+i*.033,.033)
  const a=grab()
  seed();e.load(id);strip.clear()
  if(skip){const P=strip.paint.bind(strip),L=strip.lamp.bind(strip);if(skip.includes('paint'))strip.paint=()=>{};if(skip.includes('lamp'))strip.lamp=()=>{}
    if(skip.includes('add'))strip.paint=m=>{if(m.blending!==2)P(m)};if(skip.includes('glass'))strip.paint=m=>{if(m.blending===2||m.emissive)P(m)}}
  if(!skip.includes('attach'))strip.attach(e.world)
  for(let i=0;i<4;i++){if(!skip.includes('update'))strip.update(.033);e.draw(40+i*.033,.033)}
  const b=grab()
  let n=0,max=0,x0=1e9,x1=-1,y0=1e9,y1=-1
  const c=document.createElement('canvas');c.width=a.w;c.height=a.h;const g=c.getContext('2d'),im=g.createImageData(a.w,a.h)
  for(let i=0;i<a.px.length;i+=4){
    const d=Math.max(Math.abs(a.px[i]-b.px[i]),Math.abs(a.px[i+1]-b.px[i+1]),Math.abs(a.px[i+2]-b.px[i+2]))
    const p=i/4,x=p%a.w,y=a.h-1-(p/a.w|0),o=(y*a.w+x)*4
    im.data[o]=im.data[o+1]=im.data[o+2]=d?Math.min(255,60+d*40):0;im.data[o+3]=255
    if(d){n++;max=Math.max(max,d);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  }
  g.putImageData(im,0,0)
  return {n,max,box:[x0,y0,x1,y1],size:[a.w,a.h],png:c.toDataURL('image/png')}
},[id,skip])
writeFileSync(`analysis/qa/cord/strip2/zerodiff-${id}.png`,Buffer.from(r.png.split(',')[1],'base64'))
delete r.png;console.log(id,skip,JSON.stringify(r))
await browser.close()
