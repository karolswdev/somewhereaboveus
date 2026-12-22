// node shoot.mjs <out dir> <query> name:ex,ey,ez:tx,ty,tz:fov[:ortho] ...   (the game's axes, metres). TURN=<out.mp4>[:ty,r,h] turns it round.
import {chromium} from 'playwright'
import {mkdirSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const [out,query,...views]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const [w,h]=(process.env.SIZE||'1500x1000').split('x').map(Number)
const p=await(await b.newContext({viewport:{width:w,height:h}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.goto('http://localhost:6202/analysis/qa/cord/r25/MB/view.html?'+query);await p.waitForFunction(()=>window.ready,null,{timeout:60000})
for(const v of views){const [n,e,t,f,o]=v.split(':');await p.evaluate(([e,t,f,o])=>shot(e,t,f,o),[e.split(',').map(Number),t.split(',').map(Number),+f,+(o||0)]);await p.screenshot({path:`${out}/${n}.jpg`,quality:93})}
if(process.env.TURN){
  const [file,arg]=process.env.TURN.split(':'),[ty,r,up,fov=30]=arg.split(',').map(Number),tmp=out+'/turn',n=192;mkdirSync(tmp,{recursive:true})
  for(let i=0;i<n;i++){const a=i/n*2*Math.PI;await p.evaluate(([e,t,f])=>shot(e,t,f),[[r*Math.sin(a),up+.3*Math.sin(a),r*Math.cos(a)],[0,ty,0],fov]);await p.screenshot({path:`${tmp}/${String(i).padStart(3,'0')}.jpg`,quality:95})}
  execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','24','-i',`${tmp}/%03d.jpg`,'-vf','scale=1280:-2','-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',file]);rmSync(tmp,{recursive:true})
}
await b.close()
