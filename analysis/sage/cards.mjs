import {inspect} from '../followup6/browser.mjs'
await inspect('sage-cards',5485,async({page,base})=>{
 const p=await page(1152,648)
 await p.goto(base+'?scene=terrace&audit')
 await p.click('#enter')
 await p.keyboard.press('h')
 for(const id of ['terrace','maze']){
   await p.evaluate(id=>audit.load(id),id)
   await p.waitForTimeout(930)
   await p.screenshot({path:'analysis/qa/sixth/'+id+'.jpg',quality:96})
 }
})
