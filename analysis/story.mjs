import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const root=process.env.SKY_URL||'http://localhost:5187'
const dir='analysis/qa/story'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
const issues=[]
try{
const p=await browser.newPage({viewport:{width:900,height:630}})
p.on('pageerror',err=>{console.error(err);issues.push(err.message)})
p.on('console',m=>{if(m.type()==='error')issues.push(m.text())})
const ready=()=>p.waitForSelector('#story:enabled')
const shot=async n=>p.screenshot({path:dir+'/'+n+'.jpg',quality:90})
const key=k=>p.keyboard.press(k)
const step=async n=>{await p.waitForFunction(n=>audit.story.data.step===n,n,{timeout:45000});console.log('Reached step',n)}
const arrived=id=>p.waitForFunction(id=>!audit.target&&audit.engine.world.id===id&&!audit.engine.arc.active,id,{timeout:60000})
await p.goto(root+'/?audit&scene=spires')
await ready()
await p.click('#story')
await arrived('mall')
await p.evaluate(()=>{audit.idleMs=25;audit.engine.camera.position.set(3.1,1.67,8)})
await key('e')
await step(1)
await p.waitForTimeout(300)
assert.equal(await p.evaluate(()=>audit.drift),false)
await key('m');await p.click('#switchMode')
await p.evaluate(()=>{audit.idleMs=180000})
await key(']')
await arrived('emerge')
await step(1)
await key('m');await p.click('#switchMode')
await arrived('mall')
await p.evaluate(()=>audit.engine.camera.position.set(0,1.67,-34))
await arrived('emerge');await step(2)
await key('m');await p.click('#visit-disc')
await arrived('disc');await step(2)
await key('m');await p.click('#checkpoint');await arrived('emerge')
await p.evaluate(()=>audit.engine.camera.position.set(0,1.67,0))
await key('e')
await p.waitForFunction(()=>audit.engine.arc.active);await arrived('disc');await step(3)
await key('e')
await arrived('mall');await step(4)
await p.evaluate(()=>audit.engine.pitch=1.2)
await step(5)
await p.evaluate(()=>{audit.engine.pitch=0})
await p.waitForTimeout(500)
await shot('first')
console.log('PASS prologue, free mode isolation, Atlas skip protection, physical threshold')
await p.reload();await ready()
assert.equal(await p.locator('#story span').textContent(),'Continue story')
await p.click('#story')
const station=async j=>p.evaluate(async j=>{
 const {station}=await import('/src/story/field.ts')
 const e=audit.engine
 e.camera.position.copy(station(e,j));e.align()
},j)
const read=async()=>{
 await p.waitForFunction(()=>audit.story.canRead)
 await key('e');await p.waitForSelector('#journal[open]')
}
await station(0);await read();await shot('page')
await p.click('#pages .primary')
await station(1);await read()
await p.click('#pages .primary')
await station(2);await read()
await shot('puzzle')
await p.click('#pages .lampGrid button')
await key('Escape')
await read()
await p.evaluate(async()=>{
 const {lamp,move}=await import('/src/story/lamps.ts')
 const b=lamp(0,2)
 const s=audit.story
 const before=s.data.moves['0/2']?.slice()
 if(!before)throw Error('missing saved moves')
 for(const [j,v] of b.solution.entries()){
   while(before[j]!==v){
     document.querySelectorAll('.lampGrid button')[j].click()
     move(b,before,j)
   }
 }
})
await p.click('#pages .primary');await step(8)
await p.click('#pages .primary');await arrived('emerge')
await key('j')
await shot('journal')
const dl=p.waitForEvent('download')
await p.getByText('Download ticket').click()
const ticket=await dl
assert.match(ticket.suggestedFilename(),/^last-call/)
const choose=p.waitForEvent('filechooser')
await p.getByText('Load ticket',{exact:true}).click()
await (await choose).setFiles(await ticket.path())
await p.getByText('Replace this story save',{exact:false}).click()
await step(8)
console.log('PASS reload, three pages, repair, journal, ticket export and import')
assert.deepEqual(issues,[])
}finally{await browser.close()}
