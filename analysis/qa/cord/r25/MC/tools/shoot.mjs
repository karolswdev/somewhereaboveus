// node shoot.mjs <out dir> <query> name:ex,ey,ez:tx,ty,tz:fov[:ortho] ...   (game frame, metres)   SHEET=<file.jpg> COLS=2 lays them out;  TURN=<out.mp4>,r,h,ty,fov makes the turntable
import {chromium} from 'playwright'
import {mkdirSync,rmSync} from 'node:fs'
import {execFileSync as run} from 'node:child_process'
const [out,query,...views]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const [w,h]=(process.env.SIZE||'1200x900').split('x').map(Number)
const p=await(await b.newContext({viewport:{width:w,height:h}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.goto('http://localhost:6203/analysis/qa/cord/r25/MC/tools/view.html?'+query);await p.waitForFunction(()=>window.ready,null,{timeout:60000})
const files=[]
for(const v of views){const [n,e,t,f,o]=v.split(':');await p.evaluate(([e,t,f,o])=>shot(e,t,f,o),[e.split(',').map(Number),t.split(',').map(Number),+f,+(o||0)]);await p.screenshot({path:`${out}/${n}.png`});files.push(`${out}/${n}.png`)}
if(process.env.SHEET)run('montage',['-font','/System/Library/Fonts/Supplemental/Arial.ttf',...files,'-tile',(process.env.COLS||2)+'x','-geometry','900x+3+3','-background','#222','-quality','90',process.env.SHEET])
if(process.env.TURN){
  const [f,r,h,ty,fov,cx=0,cz=0]=process.env.TURN.split(',').map((x,i)=>i?+x:x),tmp=out+'/turn';rmSync(tmp,{recursive:true,force:true});mkdirSync(tmp,{recursive:true})
  await p.setViewportSize({width:1280,height:720});await p.evaluate(()=>{const c=document.querySelector('canvas');window.dispatchEvent(new Event('resize'))})
  for(let i=0;i<192;i++){const a=.6+i/192*2*Math.PI;await p.evaluate(([e,t,f])=>shot(e,t,f),[[cx+r*Math.sin(a),h+.25*r*Math.sin(i/192*2*Math.PI)*.5,cz+r*Math.cos(a)],[cx,ty,cz],fov]);await p.screenshot({path:`${tmp}/${String(i).padStart(3,'0')}.jpg`,quality:93})}
  run('ffmpeg',['-y','-loglevel','error','-framerate','24','-i',`${tmp}/%03d.jpg`,'-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',f]);rmSync(tmp,{recursive:true})
}
await b.close()
