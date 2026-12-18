import {chromium} from 'playwright'
import {createServer} from 'vite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
export async function inspect(name,port,run){
 const root='analysis/spires/'+name+'/'
 fs.mkdirSync(root,{recursive:true})
 const server=await createServer({cacheDir:'/tmp/skymall-spires-'+name,server:{host:'127.0.0.1',port,hmr:false,watch:null,strictPort:true},logLevel:'error'})
 await server.listen()
 const b=await chromium.launch({channel:'chrome'})
 const log={issues:[],checks:[]}
 const check=(name,value)=>{console.log(name,!!value);assert(value,name);log.checks.push(name)}
 const page=async(width=1280,height=720,touch=false)=>{
   const p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,acceptDownloads:true})
   await p.route('**/@vite/client',r=>r.fulfill({contentType:'text/javascript',body:'export function createHotContext(){return {accept(){},dispose(){},prune(){}}} export function updateStyle(i,s){const e=document.createElement("style"); e.textContent=s; document.head.append(e)} export function removeStyle(){}'}))
   p.on('pageerror',err=>{log.issues.push(err.message);console.error(err.message.slice(0,600))})
   p.on('console',m=>{if(['warning','error'].includes(m.type())){log.issues.push(m.text());console.warn(m.text().slice(0,600))}})
   p.setDefaultTimeout(9000)
   return p
 }
 try{
   await run({root,page,check,log,base:server.resolvedUrls.local[0]})
   check('No Chrome or WebGL errors',!log.issues.length)
 }finally{
   fs.writeFileSync(root+'audit.json',JSON.stringify(log,null,2))
   await b.close();await server.close()
 }
}
