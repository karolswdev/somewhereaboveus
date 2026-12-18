import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
const issues=[]
try{
 const p=await b.newPage({viewport:{width:1152,height:648}})
 p.on('pageerror',err=>issues.push(err.message))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))issues.push(m.text())})
 await p.goto('http://localhost:5187/analysis/check.html')
 await p.waitForFunction(()=>window.shot)
 for(const [id,offset,t] of [['valley',2.75,6],['park',14,27],['pool',0,5]]){
   await p.evaluate(id=>shot(id,0),id)
   for(let i=0;i<3;i++){
     await p.evaluate(([i,t,offset])=>{
       const end=Math.round((t-1+i)*60)
       for(let j=i?end-59:1;j<=end;j++){
         e.fly(1/60)
         e.world.update(offset+j/60,1/60)
       }
       e.draw(offset+end/60,1/60)
       if(e.renderer.getContext().getError())throw Error('GL error')
     },[i,t,offset])
     await p.screenshot({path:'analysis/followup3/drift/'+id+i+'.jpg',quality:94})
   }
 }
 assert(!issues.length,JSON.stringify(issues))
}finally{await b.close()}
