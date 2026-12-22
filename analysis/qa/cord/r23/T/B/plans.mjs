// The plans bench.mjs left, drawn: walked (orange) under the laid cord (white), its crumbs (green: a rounded turn).
//   node analysis/qa/cord/r23/T/B/plans.mjs before after
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
const d='analysis/qa/cord/r23/T/bench/',S=140,W=310,H=370,n=6,b=await chromium.launch({channel:'chrome',headless:true}),p=await b.newPage({viewport:{width:W*n,height:800}})
for(const tag of process.argv.slice(2)){
  const cells=JSON.parse(readFileSync(d+tag+'-plans.json')),h=H*Math.ceil(cells.length/n)
  await p.setContent(`<body style="margin:0"><svg width="${W*n}" height="${h}" style="background:#111;display:block">`+cells.map((c,i)=>{
    const ox=i%n*W+60,oy=Math.floor(i/n)*H+45,top=Math.max(...c.w.map(q=>q[1])),near=q=>top-q[1]<2.2,P=q=>`${(ox+q[0]*S).toFixed(1)},${(oy+(top-q[1])*S).toFixed(1)}`
    return `<polyline points="${c.w.filter(near).map(P).join(' ')}" fill="none" stroke="#a50" stroke-width="5"/><polyline points="${c.p.filter(near).map(P).join(' ')}" fill="none" stroke="#fff" stroke-width="2"/>`+
      c.c.filter(near).map(q=>`<circle cx="${P(q).split(',')[0]}" cy="${P(q).split(',')[1]}" r="2.5" fill="${q[2]?'#4f4':'#8cf'}"/>`).join('')+`<text x="${i%n*W+90}" y="${Math.floor(i/n)*H+16}" fill="#ff8" font-size="14">${c.name}</text>`}).join('')+'</svg>')
  await p.setViewportSize({width:W*n,height:h});await p.screenshot({path:d+tag+'.png'})
}
await b.close()
