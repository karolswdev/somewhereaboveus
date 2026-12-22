// The turntable:  node turn.mjs <thing> <out.mp4> <x,y,z it turns about> <radius> <height> [fov]
import {chromium} from 'playwright'
import {mkdirSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const [id,out,at,r,h,fov]=process.argv.slice(2),W=process.env.WORK,tmp=`${W}/turn-${id}`,[x,y,z]=at.split(',').map(Number);mkdirSync(tmp,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}),p=await(await b.newContext({viewport:{width:1280,height:720}})).newPage()
await p.goto(`http://localhost:6201/analysis/qa/cord/r25/MA/forge/view.html?sky=/@fs${W}/sky.hdr&f=/@fs${W}/${id}.glb&exp=.95&floor=%237c7c7a`);await p.waitForFunction(()=>window.ready)
const n=192
for(let i=0;i<n;i++){const a=.5+i/n*2*Math.PI;await p.evaluate(([e,t,f])=>shot(e,t,f),[[x+r*Math.sin(a),+h+.18*r*Math.sin(i/n*2*Math.PI),z+r*Math.cos(a)],[x,y,z],+(fov||34)]);await p.screenshot({path:`${tmp}/${String(i).padStart(3,'0')}.jpg`,quality:94})}
await b.close();execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','24','-i',`${tmp}/%03d.jpg`,'-c:v','libx264','-crf','19','-pix_fmt','yuv420p','-movflags','+faststart',out]);rmSync(tmp,{recursive:true})
