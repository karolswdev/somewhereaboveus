// Films the small one's cloth on stage.html (headless Chrome via Playwright): each clip as JPEG frames, an mp4 per
// clip and one of them all, and a contact sheet each. VHS=1 films through the game's tape deck (src/postprocessing).
// Needs a Vite server on this worktree (restart it after editing stage.ts: Vite does not watch analysis/qa):
//   npx vite --port 5961 --strictPort --force &  URL=http://localhost:5961 [VHS=1] node analysis/qa/cord/cloth/shoot.mjs
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const here=dirname(fileURLToPath(import.meta.url)),url=process.env.URL||'http://localhost:5961',tag=process.env.TAG||(process.env.VHS?'film-vhs':'film')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
try{
  const page=await (await browser.newContext({viewport:{width:640,height:640}})).newPage()
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text().slice(0,400))})
  await page.goto(url+'/analysis/qa/cord/cloth/stage.html')
  await page.waitForFunction(()=>window.stage,null,{timeout:60000})
  await page.evaluate(()=>window.stage.ready)
  const clips=(process.env.CLIPS?.split(','))??await page.evaluate(()=>window.stage.clips)
  const dir=join(here,tag);rmSync(dir,{recursive:true,force:true});mkdirSync(dir,{recursive:true})
  for(const c of clips){
    const frames=await page.evaluate(([c,v])=>window.stage.shoot(c,2,v),[c,!!process.env.VHS])
    const fd=join(dir,'frames',c);mkdirSync(fd,{recursive:true})
    frames.forEach((f,i)=>writeFileSync(join(fd,String(i).padStart(4,'0')+'.jpg'),Buffer.from(f.split(',')[1],'base64')))
    execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','30','-i',join(fd,'%04d.jpg'),'-c:v','libx264','-pix_fmt','yuv420p','-crf','20',join(dir,c+'.mp4')])
    // Contact sheet: 4 x 4 frames across the clip.
    const n=frames.length,pick=Array.from({length:16},(_,i)=>Math.round(i*(n-1)/15))
    execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','30','-i',join(fd,'%04d.jpg'),'-vf',`select='${pick.map(i=>`eq(n\\,${i})`).join('+')}',scale=320:320,tile=4x4`,'-frames:v','1','-vsync','vfr',join(dir,c+'-sheet.jpg')])
    console.log(c,n,'frames')
  }
  writeFileSync(join(dir,'list.txt'),clips.map(c=>`file '${c}.mp4'`).join('\n'))
  execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',join(dir,'list.txt'),'-c','copy',join(dir,'all.mp4')])
  rmSync(join(dir,'list.txt'));rmSync(join(dir,'frames'),{recursive:true,force:true})
  console.log(errors.length?'ERRORS:\n'+errors.join('\n'):'no errors')
}finally{await browser.close()}
