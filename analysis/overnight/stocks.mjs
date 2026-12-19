// The opening view of every realm in another Analog Deck stock: without the
// tape wear, seams, banding and hard edges have nowhere to hide.
//   STOCK='Clean Digital' node analysis/overnight/stocks.mjs <folder> [id…]
import {chromium} from 'playwright'
import fs from 'node:fs'
const ids=JSON.parse(fs.readFileSync('specs/world_architecture.json')).zones.map(z=>z.id)
const [folder='stocks',...want]=process.argv.slice(2),dir='analysis/qa/overnight/'+folder,stock=process.env.STOCK||'Clean Digital'
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:960,height:540}})
const errors=[];p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});p.on('pageerror',x=>errors.push(String(x)))
await p.goto('http://localhost:'+(process.env.PORT||5193)+'/analysis/check.html');await p.waitForFunction(()=>window.shot)
await p.evaluate(s=>e.deck.film.preset(s),stock)
for(const id of want.length?want:ids){
  await p.evaluate(id=>{shot(id,6.5);const w=e.world;for(let i=0;i<20;i++)w.update(6.5-(20-i)*.05,.05);e.draw(6.5,.016);e.draw(6.5,.016)},id)
  await p.waitForTimeout(40);await p.evaluate(()=>e.draw(6.5,.016))
  await p.screenshot({path:`${dir}/${id}.png`})
}
if(errors.length)console.log([...new Set(errors)].join('\n'))
await b.close()
