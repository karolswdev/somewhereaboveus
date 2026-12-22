// Every line the small one can say has a take, and every take is there.
// node --experimental-strip-types tools/voice/check.mjs     (renders nothing, plays nothing)
import {readFileSync,existsSync,statSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,join} from 'node:path'

const root=join(dirname(fileURLToPath(import.meta.url)),'../..')
const dir=join(root,'public/voice/small')
const {beats,asks,word,passage}=await import(join(root,'src/cord/script.ts'))
const book=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8')).lines

// The time away, as passage.ts words it: lifted out of the file so that what is checked is what ships.
const src=readFileSync(join(root,'src/cord/passage.ts'),'utf8')
const words=src.slice(src.indexOf('const ones='),src.indexOf('\n}',src.indexOf('export function span'))+2)
  .replace('export function span(ms:number)','function span(ms)')
const span=new Function(words+';return span')()

const lines=new Map()
const add=(where,text)=>{if(text)lines.set(text,[...lines.get(text)??[],where])}
for(const b of beats){
  for(const k of ['line','after','teach','teachNo','tall'])add(b.room+'.'+k,b[k])
  add(b.room+'.recall',b.recall?.then);add(b.room+'.pull',b.pull?.line);add(b.room+'.overlook',b.overlook?.line)
}
for(const a of asks){
  for(const k of ['q','yes','no','none'])add('ask.'+a.id+'.'+k,a[k])
  a.held.forEach((t,i)=>add('ask.'+a.id+'.held'+(i+1),t))
}
for(const [k,t] of Object.entries(word))add('word.'+k,t)
for(const [k,t] of Object.entries(passage))if(k!=='gone')add('passage.'+k,t)
const gone=new Set()
for(let m=1;m<=60*14;m++)gone.add(passage.gone.replace('{span}',span(m*6e4)))
for(const t of gone)add('passage.gone',t)

let bad=0,count=0
for(const [text,where] of lines){
  count++
  const file=book[text]
  if(!file){bad++;console.log('NO TAKE   ',JSON.stringify(text),'('+where.join(', ')+')');continue}
  const at=join(dir,file)
  if(!existsSync(at)||statSync(at).size<1000){bad++;console.log('NO FILE   ',file,JSON.stringify(text));continue}
}
const spoken=new Set(lines.keys())
for(const text of Object.keys(book))if(!spoken.has(text))console.log('UNUSED    ',JSON.stringify(text),'->',book[text])
console.log([1,2,21,59,60,74,75,104,105,149,150,389,390,419,420,599,600].map(m=>m+' min: '+span(m*6e4)).join('\n'))
console.log(`${count} lines (${gone.size} time-away phrases), ${bad} missing`)
process.exit(bad?1:0)
