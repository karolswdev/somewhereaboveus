// Round 25, stream Q: the game in a browser, put in a room of the night, walked with real keys, and recorded as it is seen AND
// heard (the page's own frames, words included; and the game's sound, tapped where it goes to the speakers).
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
export const root=process.env.SKY_URL||'http://localhost:6120'
export async function open(dir,{width=1280,height=720,touch=false}={}){
  mkdirSync(dir,{recursive:true})
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch}),page=await ctx.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text())})
  await page.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(to,...r){
      if(to instanceof AudioDestinationNode&&this.context instanceof AudioContext){
        const c=this.context;window.__tap??=new Map();if(!window.__tap.has(c))window.__tap.set(c,c.createMediaStreamDestination())
        connect.call(this,window.__tap.get(c))
      }
      return connect.call(this,to,...r)
    }
    window.__rec=()=>{const d=[...window.__tap.values()].at(-1),m=new MediaRecorder(d.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000}),bits=[]
      m.ondataavailable=e=>bits.push(e.data);m.onstart=()=>window.__from=Date.now()/1000;m.start(500)
      window.__stop=()=>new Promise(done=>{m.onstop=async()=>{const b=new Uint8Array(await new Blob(bits).arrayBuffer());let s='';for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));done([window.__from,btoa(s)])};m.stop()})}
  })
  await page.goto(root+'/?audit');await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:60000})
  const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
  const wait=ms=>page.waitForTimeout(ms)
  const g={browser,page,errors,route,wait,dir}
  g.shot=name=>page.screenshot({path:`${dir}/${name}.jpg`,quality:80,type:'jpeg'})
  /** Record from here; stop() writes <name>.mp4 with its sound. */
  g.film=async name=>{
    const cdp=await ctx.newCDPSession(page),tmp=`${dir}/.${name}`,frames=[];rmSync(tmp,{recursive:true,force:true});mkdirSync(tmp,{recursive:true})
    cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{const f=`${tmp}/${String(frames.length).padStart(5,'0')}.jpg`;writeFileSync(f,Buffer.from(data,'base64'));frames.push([metadata.timestamp,f]);cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})})
    await page.evaluate(()=>window.__rec());await cdp.send('Page.startScreencast',{format:'jpeg',quality:88,everyNthFrame:2})
    return async()=>{
      const end=Date.now()/1000;await cdp.send('Page.stopScreencast');const [from,b64]=await page.evaluate(()=>window.__stop())
      writeFileSync(`${tmp}/a.webm`,Buffer.from(b64,'base64'))
      const list=frames.map(([t,f],i)=>`file '${f.split('/').at(-1)}'\nduration ${Math.max(.001,(frames[i+1]?.[0]??end)-t).toFixed(4)}`).join('\n');writeFileSync(`${tmp}/list.txt`,list)
      const lead=frames[0][0]-from,out=`${dir}/${name}.mp4`
      execFileSync('ffmpeg',['-y','-v','error','-f','concat','-safe','0','-i',`${tmp}/list.txt`,...(lead>=0?['-ss',lead.toFixed(3)]:['-itsoffset',(-lead).toFixed(3)]),'-i',`${tmp}/a.webm`,'-vf','fps=30,format=yuv420p','-c:v','libx264','-crf','20','-preset','veryfast','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out])
      rmSync(tmp,{recursive:true,force:true});console.log('film',out,frames.length,'frames',(end-frames[0][0]).toFixed(1)+'s');return out
    }
  }
  return g
}
const found=['pulse','rise','slow','cord','turn','strip','ride','notes','met']
/** Into `room`, by its own arch, the ticket as `data` has it (stage counted from the room's start). */
export async function enter({page,route,wait},room,{stage=0,known=[...found,'yes','no'],...data}={}){
  const i=route.indexOf(room)
  await page.waitForFunction(()=>!audit.target,null,{timeout:20000}).catch(()=>{})
  await page.evaluate(([at,known])=>{const s=audit.story;Object.assign(s.data,{at,stage:4,known:[...new Set([...known,'yes','no'])],answers:{},open:{},leaks:[],met:[],recalls:[],word:null,ending:undefined});s.save()},[i-1,known])
  if(!await page.evaluate(()=>document.body.classList.contains('entered')))await page.click('#story');else await page.evaluate(id=>audit.travel(id),route[i-1])
  await wait(300);await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.listeners.present,route[i-1],{timeout:60000});await wait(500)
  await log(page)
  await page.evaluate(([room,stage,known,data])=>{const s=audit.story,l=s.loaded.bind(s);window.__log.length=0
    s.loaded=()=>{s.loaded=l;Object.assign(s.data,{known,...data});if(s.data.at===0)return l();l();s.data.stage=stage;Object.assign(s.data,{known,...data});s.scene.enter()}
    audit.travel(room)},[room,stage,known,data])
  await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.ways,room,{timeout:60000,polling:16})
}
/** Every word, every shown answer, every pulse, and four times a second where everybody is. */
export async function log(page){await page.evaluate(()=>{
  if(window.__log)return
  window.__log=[];const s=audit.story,L=s.listeners,f=v=>+(+v).toFixed(2),t0=performance.now()
  window.__at=()=>{const a=L.small?.position,e=audit.engine,p=e.camera.position,h=s.hold;return {t:f((performance.now()-t0)/1000),room:e.world.id,stage:s.data.stage,left:h.left===Infinity?null:f(h.left),strain:f(h.strain),light:h.light?f(h.light.value/h.lit):null,d3:a?f(L.off):null,fr:a?L.framed:null,do:L.doing,due:L.due,speed:f(L.speed),open:JSON.stringify(s.data.open),known:s.data.known.filter(k=>k==='yes'||k==='no').join(),p:[f(p.x),f(p.y),f(p.z)]}}
  const put=o=>window.__log.push({...o,...window.__at()})
  for(const k of ['say','ask','answer']){const o=s.slate[k].bind(s.slate);s.slate[k]=(...r)=>{if(r[0])put({[k]:k==='answer'?r[2]:r[0]});return o(...r)}}
  const pr=s.press.bind(s);s.press=()=>{const r=pr();put({pulse:s.scene.q?.knocks??-1});return r}
  const u=s.frame.bind(s);let last=0;s.frame=(...r)=>{u(...r);const n=performance.now();if(n-last>250){last=n;put({})}}
})}
export const rows=page=>page.evaluate(()=>window.__log)
export const words=page=>page.evaluate(()=>window.__log.filter(r=>r.say||r.ask||r.answer||r.pulse!==undefined))
export const at=page=>page.evaluate(()=>window.__at())
/** Until the slate says or asks something like `re` (counted from log row `n`). */
export async function until(page,re,seconds=40,n=0){const t=Date.now();while(Date.now()-t<seconds*1000){const r=await page.evaluate(([re,n])=>window.__log.slice(n).findIndex(r=>new RegExp(re).test(r.say??r.ask??'')),[re.source,n]);if(r>=0)return n+r;await page.waitForTimeout(50)}return -1}
/** Look along the gold to the next arch (or at it, near), as somebody walking does: the head comes round, it does not jump. */
export const steer=(page,next)=>page.evaluate(next=>{const {story:s,engine:e}=audit,p=e.camera.position,L=s.ways?.line;if(audit.target||!L)return null
  let n=0,b=1e9;L.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<b){b=d;n=i}})
  const gate=e.world.gates.find(g=>g.target===next),q=n>=L.length-5&&gate?gate:L[Math.min(L.length-1,n+4)],to=Math.atan2(p.x-q.x,p.z-q.z)
  e.yaw+=Math.atan2(Math.sin(to-e.yaw),Math.cos(to-e.yaw))*.16;e.pitch+=(-.1-e.pitch)*.1
  return Math.hypot(p.x-gate.x,p.z-gate.z)},next)
/** W held along the gold, for so many seconds or until `stop` says so. */
export async function walk({page,wait,route},room,seconds,stop,{sprint=false}={}){
  const next=route[route.indexOf(room)+1];await page.keyboard.down('KeyW');if(sprint)await page.keyboard.down('ShiftLeft');const t=Date.now()
  while(Date.now()-t<seconds*1000){const d=await steer(page,next);if(await page.evaluate(r=>audit.engine.world.id!==r,room))break;if(stop&&await stop(d))break;await wait(16)}
  await page.keyboard.up('KeyW');if(sprint)await page.keyboard.up('ShiftLeft')
}
export const pulse=async({page,wait},n=1)=>{for(let i=0;i<n;i++){if(i)await wait(330);await page.keyboard.press('KeyE',{delay:60})}}
export const save=(dir,name,v)=>writeFileSync(`${dir}/${name}.json`,JSON.stringify(v??[],null,0).replace(/\},\{/g,'},\n{'))
