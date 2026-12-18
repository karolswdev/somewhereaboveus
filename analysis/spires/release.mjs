import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const {zones}=JSON.parse(fs.readFileSync('specs/world_architecture.json'))
const b=await chromium.launch({channel:'chrome'})
const log={issues:[],assets:[],scenes:[]}
const base='http://localhost:5188/'
try{
 const p=await b.newPage({viewport:{width:1366,height:768}})
 p.on('pageerror',err=>log.issues.push(err.message))
 p.on('console',m=>{if(['warning','error'].includes(m.type()))log.issues.push(m.text())})
 const ids=new Set()
 for(const path of [...zones.map(z=>'atlas/'+z.id+'.webp'),'models/spires.glb','models/foliage.glb','models/geology.glb','models/emerge.glb','models/second.glb','models/vestments.glb']){
   const response=await p.request.get(base+path)
   const bytes=await response.body()
   assert(response.ok()&&bytes.equals(fs.readFileSync('public/'+path))&&bytes.equals(fs.readFileSync('dist/'+path)))
   const hash=createHash('sha256').update(bytes).digest('hex')
   ids.add(hash)
   log.assets.push({path,hash})
 }
 assert.equal(ids.size,40)
 await p.goto(base+'?scene=spires')
 await p.click('#enter')
 await p.keyboard.press('f')
 await p.locator('[data-movement="VI"]').click()
 await p.keyboard.press('Escape')
 for(const id of ['spires','masks','apex','disc','mall','cloud']){
   await p.keyboard.press('m')
   await p.click('#visit-'+id)
   await p.waitForFunction(id=>new URL(location.href).searchParams.get('scene')===id,id)
   await p.waitForTimeout(1400)
   const row=await p.evaluate(()=>({title:document.querySelector('#title').innerText,movement:document.querySelector('[data-movement][aria-pressed=true]').dataset.movement,gl:document.querySelector('canvas').getContext('webgl2').getError(),audit:!!window.audit}))
   console.log(id,row)
   assert(row.title===zones.find(z=>z.id===id).title&&row.movement==='VI'&&!row.gl&&!row.audit)
   log.scenes.push(row)
 }
 assert.deepEqual(log.issues,[])
}finally{
 fs.writeFileSync('analysis/spires/release.json',JSON.stringify(log,null,2))
 await b.close()
}
