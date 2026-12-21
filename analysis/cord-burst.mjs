/** Run with node analysis/cord-burst.mjs from the project root, with Chrome installed.
 * How many audio nodes a leak held for 45 s wires on its first frame, and the most it ever has wired at once,
 * with every event made up front (as it was: `ahead` set past the end) and a few seconds at a time (as it is).
 * Writes analysis/qa/cord/framing/audio-burst.json and prints the table. */
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {mkdir,readFile,writeFile} from 'node:fs/promises'

const script=await readFile('src/cord/script.ts','utf8')
const ids=[...script.match(/export type Sound=([^]*?)\n\/\*\*/)[1].matchAll(/'(\w+)'/g)].map(m=>m[1])
const bundle=async upfront=>(await build({entryPoints:['src/cord/below.ts'],bundle:true,write:false,format:'iife',globalName:'cord',logLevel:'error',
  plugins:upfront?[{name:'upfront',setup(b){b.onLoad({filter:/below\/sounds\.ts$/},async a=>({loader:'ts',contents:(await readFile(a.path,'utf8')).replace('const ahead=3','const ahead=1e9')}))}}]:[]})).outputFiles[0].text
const browser=await chromium.launch({channel:'chrome'}).catch(()=>chromium.launch())
const out={}
try{
  for(const mode of ['upfront','windowed']){
    const page=await browser.newPage()
    await page.addScriptTag({content:await bundle(mode==='upfront')})
    out[mode]=await page.evaluate(async ids=>{
      const sr=24000,hold=45,tick=.05,live=new Set(),connect=AudioNode.prototype.connect,disconnect=AudioNode.prototype.disconnect
      let made=0
      AudioNode.prototype.connect=function(...a){if(!live.has(this)){live.add(this);made++}return connect.apply(this,a)}
      AudioNode.prototype.disconnect=function(...a){if(!a.length)live.delete(this);return disconnect.apply(this,a)}
      const rows={}
      for(const id of ids){
        live.clear();made=0
        const c=new OfflineAudioContext(1,sr*(hold+1),sr),noise=c.createBuffer(1,sr*4,sr),white=noise.getChannelData(0)
        for(let i=0;i<white.length;i++)white[i]=2*Math.random()-1
        const o=c.createGain()
        connect.call(o,c.destination)
        const below=new cord.Below({tape:()=>({c,out:o,noise,duck(){}})})
        const t0=performance.now()
        below.leak(id,hold);below.update(0)
        const ms=performance.now()-t0,first=made
        let most=live.size,frame=0,slow=0
        for(let i=1;i<(hold+1)/tick-1;i++)c.suspend(i*tick).then(()=>{
          const before=made,t=performance.now()
          below.update(tick)
          slow=Math.max(slow,performance.now()-t);frame=Math.max(frame,made-before);most=Math.max(most,live.size)
          c.resume()
        })
        await c.startRendering()
        await new Promise(r=>setTimeout(r,30))
        rows[id]={first,ms:+ms.toFixed(1),most,frame,slow:+slow.toFixed(1),total:made,left:live.size}
      }
      return rows
    },ids)
    await page.close()
  }
}finally{await browser.close()}
await mkdir('analysis/qa/cord/framing',{recursive:true})
await writeFile('analysis/qa/cord/framing/audio-burst.json',JSON.stringify(out,null,1))
const pad=(v,n)=>String(v).padStart(n)
console.log('45 s held leak            up front: first frame          a few seconds at a time: first frame, later frames')
console.log('sound        nodes     ms   most wired |  nodes     ms  most/frame after  ms/frame  most wired  left')
for(const id of ids){
  const a=out.upfront[id],b=out.windowed[id]
  console.log(id.padEnd(11)+pad(a.first,7)+pad(a.ms,7)+pad(a.most,13)+' |'+pad(b.first,7)+pad(b.ms,7)+pad(b.frame,12)+pad(b.slow,16)+pad(b.most,12)+pad(b.left,6))
}
