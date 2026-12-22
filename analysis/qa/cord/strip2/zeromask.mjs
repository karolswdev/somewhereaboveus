// node analysis/qa/cord/strip2/zeromask.mjs <room...> : for rooms that are not the same frame twice of themselves.
// Four builds without a strip give the pixels that move by themselves (grown by 6 px); a build with a strip left
// at 0 is then compared with the first, and whatever differs outside that is the strip's doing.
import {chromium} from 'playwright'
const ids=process.argv.slice(2)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const page=await browser.newPage({viewport:{width:960,height:540}})
page.on('console',m=>{if(['warning','error'].includes(m.type()))console.log(m.text().slice(0,300))})
await page.goto((process.env.SKY_URL||'http://localhost:5397')+'/analysis/cord-strip.html')
await page.waitForFunction(()=>window.ready)
for(const id of ids){
  const r=await page.evaluate(async id=>{
    const seed=()=>{let s=20261220;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
    const grab=()=>{const gl=e.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,px=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);return {px,w,h}}
    const build=strip_=>{
      seed();e.load(id);strip.clear()
      if(strip_)strip.attach(e.world)
      for(let i=0;i<4;i++){if(strip_)strip.update(.033);e.draw(40+i*.033,.033)}
      return grab()
    }
    const differs=(a,b,i)=>a.px[i]!==b.px[i]||a.px[i+1]!==b.px[i+1]||a.px[i+2]!==b.px[i+2]
    const a=build(false),{w,h}=a,moving=new Uint8Array(w*h)
    let self=0
    for(let n=0;n<4;n++){
      const b=build(false)
      for(let p=0;p<w*h;p++)if(differs(a,b,p*4)&&!moving[p]){moving[p]=1;self++}
    }
    const grown=new Uint8Array(w*h),R=6
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(moving[y*w+x])for(let j=Math.max(0,y-R);j<=Math.min(h-1,y+R);j++)for(let i=Math.max(0,x-R);i<=Math.min(w-1,x+R);i++)grown[j*w+i]=1
    const c=build(true)
    let inside=0,outside=0,max=0,masked=0
    for(let p=0;p<w*h;p++){
      masked+=grown[p]
      if(!differs(a,c,p*4))continue
      if(grown[p])inside++;else{outside++;for(let k=0;k<3;k++)max=Math.max(max,Math.abs(a.px[p*4+k]-c.px[p*4+k]))}
    }
    return {self,masked:+(masked/(w*h)*100).toFixed(1)+'% of frame',inside,outside,max}
  },id)
  console.log(id.padEnd(11),JSON.stringify(r))
}
await browser.close()
