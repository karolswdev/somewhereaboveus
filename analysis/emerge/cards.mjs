import {inspect} from './browser.mjs'
await inspect('cards',5498,async({page,base})=>{
 const p=await page(1152,648)
 await p.goto(base+'?scene=forest&audit')
 await p.click('#enter')
 await p.keyboard.press('h')
 for(const id of ['forest']){
   await p.evaluate(id=>audit.load(id),id)
   await p.waitForTimeout(930)
   await p.screenshot({path:'analysis/qa/emerge/'+id+'.jpg',quality:96})
 }
})
