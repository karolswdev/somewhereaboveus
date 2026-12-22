// Shared by the round-21 stream B cord checks: a headless Story Mode page on port 5963 and helpers.
import {chromium} from 'playwright'
export const root=process.env.SKY_URL||'http://localhost:5963'
export async function open(){
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
  const page=await (await browser.newContext({viewport:{width:960,height:540}})).newPage()
  const errors=[];page.on('pageerror',e=>errors.push('pageerror '+e.message));page.on('console',m=>{if(m.type()==='error')errors.push('console '+m.text())})
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled,null,{timeout:90000})
  const route=await page.evaluate(async()=>[...(await import('/src/cord/script.ts')).route])
  const wait=ms=>page.waitForTimeout(ms)
  const look=(yaw,pitch)=>page.evaluate(([y,p])=>{const e=audit.engine;if(y!==null)e.yaw=y;if(p!==null)e.pitch=p},[yaw,pitch])
  // The way back along the cord from where the visitor stands, as a yaw to look along it.
  const back=()=>page.evaluate(()=>{const t=audit.story.thread,v=t.home(new (audit.engine.camera.position.constructor)());return Math.atan2(-v.x,-v.z)})
  const tele=()=>page.evaluate(()=>{
    const {story:s,engine:e}=audit,t=s.thread,p=e.camera.position,r=t.walk
    return {room:e.world.id,t:+performance.now().toFixed(0),p:[p.x,p.y,p.z].map(v=>+v.toFixed(2)),yaw:+e.yaw.toFixed(2),body:+t.body.toFixed(2),
      crumbs:r.n,paid:+t.paid.toFixed(2),tension:+t.tension.toFixed(3),act:t.act,vis:t.mesh.visible,cost:+t.cost.toFixed(3),
      hip:[t.end.x,t.end.y,t.end.z].map(v=>+v.toFixed(2)),drawn:t.mesh.geometry.drawRange.count/6+1}
  })
  async function enter(id,known=['pulse','rise','slow','cord','turn','strip','ride','notes']){
    await page.evaluate(([at,known])=>{const s=audit.story;Object.assign(s.data,{at,stage:0,known,answers:{},leaks:[],met:[],recalls:[],ending:undefined});s.save()},[route.indexOf(id),known])
    if(await page.evaluate(()=>!audit.story.w))await page.click('#story')
    else await page.evaluate(id=>audit.travel(id),id)
    await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.thread.w===audit.engine.world,id,{timeout:60000})
  }
  // Walk along the gold for `seconds`.
  async function follow(seconds,sprint=false){
    await page.keyboard.down('KeyW');if(sprint)await page.keyboard.down('ShiftLeft')
    const from=Date.now()
    while(Date.now()-from<seconds*1000){
      await page.evaluate(()=>{
        const {story:s,engine:e}=audit,p=e.camera.position,line=s.ways?.line
        if(!line||audit.target)return
        let near=0,best=Infinity
        line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}})
        const q=line[Math.min(line.length-1,near+2)]
        e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.08
      })
      await wait(90)
    }
    await page.keyboard.up('KeyW');if(sprint)await page.keyboard.up('ShiftLeft')
  }
  // The locked crumbs more than `beyond` metres back: the far cord, which must never move.
  const far=(beyond=3)=>page.evaluate(b=>{
    const t=audit.story.thread,r=t.walk,c=r.c,out=[]
    let run=0
    for(let i=r.n-1;i>=0;i--){
      if(i<r.n-1)run+=Math.hypot(c[i+1].x-c[i].x,c[i+1].z-c[i].z)
      if(run>b&&c[i].locked)out.push([+c[i].s.toFixed(4),c[i].x,c[i].y,c[i].z])
    }
    return out
  },beyond)
  return {browser,page,errors,route,wait,look,back,tele,enter,follow,far}
}
/** How far apart two snapshots of the far cord are, matched by their stable key. */
export function drift(a,b){
  const m=new Map(b.map(k=>[k[0],k]))
  let worst=0,matched=0
  for(const k of a){const o=m.get(k[0]);if(!o)continue;matched++;worst=Math.max(worst,Math.hypot(o[1]-k[1],o[2]-k[2],o[3]-k[3]))}
  return {matched,of:a.length,worst:+worst.toFixed(5)}
}
