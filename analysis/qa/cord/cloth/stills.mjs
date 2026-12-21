// Stills of the small one's lace for judging its fineness: near (1 m), mid (3 m), far (8 m), at pixel ratio 1 and 2,
// through the tape deck (VHS=0 for the plain scene). Writes analysis/qa/cord/cloth/fine/<TAG>-<pr>x-<d>m.png.
//   npx vite --port 5961 --strictPort --force &  TAG=before node analysis/qa/cord/cloth/stills.mjs
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const here=dirname(fileURLToPath(import.meta.url)),url=process.env.URL||'http://localhost:5961',tag=process.env.TAG||'take',vhs=process.env.VHS!=='0'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await (await browser.newContext({viewport:{width:960,height:540}})).newPage()
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
  await page.goto(url+'/analysis/qa/cord/cloth/stage.html')
  await page.waitForFunction(()=>window.stage,null,{timeout:60000});await page.evaluate(()=>window.stage.ready)
  const dir=join(here,'fine');mkdirSync(dir,{recursive:true})
  for(const pr of [1,2]){
    const shots=await page.evaluate(([pr,v])=>window.stage.stills(pr,v),[pr,vhs])
    shots.forEach((u,i)=>writeFileSync(join(dir,`${tag}-${pr}x-${[1,3,8][i]}m.png`),Buffer.from(u.split(',')[1],'base64')))
  }
  console.log(errors.filter(e=>!e.includes('404')).join('\n')||'no errors')
}finally{await browser.close()}
