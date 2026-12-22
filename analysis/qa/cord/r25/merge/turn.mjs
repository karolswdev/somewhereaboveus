// The turntable: node turn.mjs <out.mp4>   (model.glb in view.html; wet, neutral overcast)
import {chromium} from 'playwright'
import {mkdirSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const out=process.argv[2],tmp=process.argv[3];mkdirSync(tmp,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}),p=await(await b.newContext({viewport:{width:1280,height:720}})).newPage()
await p.goto('http://localhost:6120/analysis/qa/cord/r25/O/view.html?f=/models/cord/leak-gallery.glb&exp=.85&wipe=0');await p.waitForFunction(()=>window.ready)
const n=240
for(let i=0;i<n;i++){const a=.75+i/n*2*Math.PI,r=5.4,h=1.45+.5*Math.sin(i/n*2*Math.PI);await p.evaluate(([e])=>shot(e,[0,.6,-1.21],33),[[r*Math.sin(a),h,-1.21+r*Math.cos(a)]]);await p.screenshot({path:`${tmp}/${String(i).padStart(3,'0')}.jpg`,quality:95})}
await b.close();execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','24','-i',`${tmp}/%03d.jpg`,'-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out]);execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','1','-i',`${tmp}/%03d.jpg`,'-vf',"select='not(mod(n,20))',scale=640:-1,tile=4x3",'-frames:v','1','-update','1',out.replace('.mp4','.jpg')])
