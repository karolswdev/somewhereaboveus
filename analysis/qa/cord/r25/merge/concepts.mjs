// codex's concepts for what is next, on one sheet: node concepts.mjs <out.jpg>
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
const at='analysis/qa/cord/r25/O/concepts',rows=[['The bicycle · Vesper Falls','bicycle',['hero','side','threequarter-back','details']],['The table laid for two · Ovoid Terrace','terrace',['hero','front','top','details']],['The room below · World Disc','room',['hero','front','desk','details']]]
const img=(d,n)=>`<img src="data:image/png;base64,${readFileSync(`${at}/${d}/${n}.png`).toString('base64')}">`
const b=await chromium.launch({channel:'chrome',headless:true}),p=await b.newPage({viewport:{width:2560,height:900}})
await p.setContent(`<style>body{margin:0;background:#15121e;color:#fff8e9;font:500 30px Helvetica,Arial;padding:28px}h2{font:inherit;margin:18px 0 12px}div{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}img{width:100%;height:420px;object-fit:contain;background:#0c0a12}</style>`+rows.map(([t,d,n])=>`<h2>${t}</h2><div>${n.map(x=>img(d,x)).join('')}</div>`).join(''))
await p.waitForTimeout(800);await p.screenshot({path:process.argv[2],fullPage:true,type:'jpeg',quality:88});await b.close()
