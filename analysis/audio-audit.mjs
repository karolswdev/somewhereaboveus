/** Run with node analysis/audio-audit.mjs from project root, with Chrome installed.
 * No recording permissions needed. Exercises a live click, then prints offline PCM stats.
 */
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const output = process.env.AUDIO_AUDIT_DIR ?? 'analysis'
await mkdir(output, {recursive:true})
const server = await createServer({ server: { host: '127.0.0.1', port: 5291, hmr:false }, appType:'custom', logLevel:'error',
  plugins:[{name:'Audio test',configureServer(server){
    server.middlewares.use('/audio-test',(_,res)=>{res.setHeader('content-type','text/html');res.end('<button>Start</button>')})
  }}] })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => {console.error(e);errors.push(e.message)})
  page.on('console', m => { if (m.type()==='warning') console.log(m.text()) })
  await page.goto(server.resolvedUrls.local[0]+'audio-test')
  await page.evaluate(async () => {
    const { Soundtrack } = await import('/src/audio/index.ts')
    const audio = new Soundtrack()
    const pos = {x:0,y:1.6,z:0}, dir={x:0,y:0,z:-1}
    window.result = new Promise((resolve) => {
      document.querySelector('button').onclick = async () => {
        await audio.start()
        const c = audio.ctx
        const meter = c.createAnalyser()
        audio.master.connect(meter)
        const levels=[]
        const wait = ms => new Promise(resolve=>setTimeout(resolve,ms))
        const sample = async (ms) => {
          await wait(ms)
          const channel = new Float32Array(meter.fftSize)
          meter.getFloatTimeDomainData(channel)
          levels.push(Math.max(...channel.map(Math.abs)))
        }
        await sample(1000)
        for(const [id,kind] of [['mall','hum'],['forest','wind'],['valley','falls'],['pool','pool']]){
          audio.setZone(id,[{...pos,kind,gain:1,x:1}])
          audio.setLevels({music:0,ambience:1,master:1})
          for(let i=0;i<12;i++){
            audio.update(.05,{...pos,z:i*.1},dir,3.8)
            await wait(50)
          }
          await sample(50)
        }
        audio.setLevels({muted:true})
        await sample(440)
        audio.setLevels({muted:false,music:1})
        await sample(440)
        resolve({state:c.state, levels})
        audio.dispose()
      }
    })
  })
  await page.getByRole('button').click()
  const live = await page.evaluate(()=>window.result)
  console.log('Live test',live)
  assert.equal(live.state, 'running')
  assert(live.levels.every((v,i)=>Number.isFinite(v) && v < 1 && (i===5 ? v<.00001 : v>.001)))
  const offline = await page.evaluate(async()=>{
    const {Soundtrack}=await import('/src/audio/index.ts')
    const seconds=270, sr=24000
    const c=new OfflineAudioContext(2,seconds*sr,sr)
    window.AudioContext = function(){return c}
    const resume = c.resume.bind(c)
    c.resume=async()=>{}
    const a=new Soundtrack()
    a.setLevels({master:1, music:1, ambience:0})
    await a.start()
    clearInterval(a.timer)
    // Fill a few seconds ahead per block, just as the real-time scheduler does.
    a.score.schedule(6)
    for (let i = 5; i < seconds; i += 5) {
      c.suspend(i).then(() => {
        a.score.schedule(i + 6)
        return resume()
      })
    }
    const buffer=await c.startRendering()
    const L=buffer.getChannelData(0), R=buffer.getChannelData(1)
    window.pcm=[L,R]
    const results=[]
    for (const [from,to] of [[0,15],[16,60],[63,67],[67,87],[87,107],[108,128],[129,171],[172,193],[194,235],[237,256],[259,269],[0,270]]) {
      let peak=0,x=0,y=0,xy=0
      for(let i=from*sr;i<to*sr;i++){
        peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]))
        x+=L[i]**2;y+=R[i]**2;xy+=L[i]*R[i]
      }
      results.push({from,to,peak,rmsDb:10*Math.log10((x+y)/(2*(to-from)*sr)),stereoCorrelation:xy/Math.sqrt(x*y)})
    }
    return results
  })
  console.table(offline)
  assert(offline.every(({peak,rmsDb,stereoCorrelation})=>Number.isFinite(peak+rmsDb+stereoCorrelation) && peak<1 && rmsDb > -80))
  assert.deepEqual(errors,[])
  await writeFile(output+'/audio-results.json',JSON.stringify({live,offline,errors},null,2))
  if(process.argv.includes('--export')){
    const parts=[]
    for (let from=0;from<270;from+=10) {
      const bytes=await page.evaluate(from=>{
        const out=new Int16Array(240000 * 2)
        for(let i=0;i<240000;i++)for(let ch=0;ch<2;ch++)out[i*2+ch]=Math.round(32767*window.pcm[ch][from*24000+i])
        const u=new Uint8Array(out.buffer)
        let binary=''
        for(let i=0;i<u.length;i+=32000) binary+=String.fromCharCode(...u.slice(i,i+32000))
        return btoa(binary)
      },from)
      parts.push(Buffer.from(bytes,'base64'))
    }
    await writeFile(output+'/audio-synth.pcm',Buffer.concat(parts))
  }
} finally {
  await browser.close()
  await server.close()
}
