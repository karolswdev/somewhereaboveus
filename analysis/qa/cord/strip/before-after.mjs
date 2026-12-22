// Is the film pass with strip, tear and gild at zero the film pass it was?
// Two servers on copies of the tree that differ only in src/postprocessing/index.ts:
//   node analysis/qa/cord/strip/before-after.mjs 5438 5439
// Every room is built twice on each, so a room with noise of its own shows as such.
import {chromium} from 'playwright'
import fs from 'node:fs'
const out=new URL('.',import.meta.url).pathname
const rooms=JSON.parse(fs.readFileSync(out+'../../../../specs/world_architecture.json')).zones.map(z=>z.id)
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
  const pages=[]
  for(const port of process.argv.slice(2,4)){
    const page=await browser.newPage({viewport:{width:960,height:540}})
    page.on('pageerror',err=>console.error(err))
    await page.goto(`http://localhost:${port}/analysis/check.html`)
    await page.waitForFunction(()=>window.shot!==undefined)
    pages.push(page)
  }
  const frame=(page,id,stock)=>page.evaluate(async([id,stock])=>{
    e.deck.film.preset(stock)
    shot(id)
    const gl=e.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,px=new Uint8Array(w*h*4)
    e.draw(1,.01);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px)
    const digest=await crypto.subtle.digest('SHA-256',px)
    return [...new Uint8Array(digest)].slice(0,6).map(b=>b.toString(16).padStart(2,'0')).join('')
  },[id,stock])
  let same=0,noisy=0,changed=0
  for(const stock of ['Worn VHS','1970s Print','Clean Digital'])for(const id of stock==='Worn VHS'?rooms:['mall','sanctum','disc','maze']){
    const a=[await frame(pages[0],id,stock),await frame(pages[0],id,stock)],b=[await frame(pages[1],id,stock),await frame(pages[1],id,stock)]
    const verdict=a[0]!==a[1]||b[0]!==b[1]?(noisy++,'noisy of itself'):a[0]===b[0]?(same++,'identical'):(changed++,'CHANGED')
    console.log(stock.padEnd(14),id.padEnd(11),verdict,a[0],b[0])
  }
  console.log({same,noisy,changed})
} finally {await browser.close()}
