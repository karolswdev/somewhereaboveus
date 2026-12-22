// node shoot.mjs <out dir> <query> name:ex,ey,ez:tx,ty,tz:fov[:ortho] ...   (nose to +z, car's left +x, metres)
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
const [out,query,...views]=process.argv.slice(2);mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const [w,h]=(process.env.SIZE||'1600x1000').split('x').map(Number)
const p=await(await b.newContext({viewport:{width:w,height:h}})).newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text())})
await p.goto('http://localhost:6201/analysis/qa/cord/r25/MA/forge/view.html?sky=/@fs'+process.env.WORK+'/sky.hdr&f=/@fs'+process.env.WORK+'/'+query);await p.waitForFunction(()=>window.ready,null,{timeout:60000})
for(const v of views){const [n,e,t,f,o]=v.split(':');await p.evaluate(([e,t,f,o])=>shot(e,t,f,o),[e.split(',').map(Number),t.split(',').map(Number),+f,+(o||0)]);await p.evaluate(()=>shot&&0);await p.screenshot({path:`${out}/${n}.png`})}
await b.close()
