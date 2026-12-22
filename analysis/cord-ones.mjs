// The one who turns, room by room: where they stand and how plainly they are seen.
//
//   SKY_URL=http://localhost:5946 node analysis/cord-ones.mjs [room ...] [sheet]
//
// Stills go to analysis/qa/cord/ones/:
//   <room>-door   from the door, turned to them
//   <room>-way    from the gold print nearest them, turned to them
//   <room>-walk   from a print some eight metres short of that one, eyes along the gold: are they seen without looking
// and one line a room: how far they stand from the gold, from the door and from the room's thing, and how
// bright their robe is against what is behind it (mean luma of the figure's middle, and of a ring round it).
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,readdirSync} from 'node:fs'

const root=process.env.SKY_URL||'http://localhost:5946'
const folder='analysis/qa/cord/ones'
const all=['procession','curtain','organ','cathedral','pool','gallery','valley','reservoir','citadel','bubbles','spores','park','gorge','pyramids','forest','temple','canal','villa',
  'cloud','spires','masks','terrace','disc']
const args=process.argv.slice(2).filter(r=>r!=='sheet')
const rooms=args.length?args:all,only=process.argv.includes('sheet')&&!args.length
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const page=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage()
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
const wait=ms=>page.waitForTimeout(ms)
// Colleagues are saving files in this worktree: without this, Vite reloads the page in the middle of a room.
await page.addInitScript(()=>{
  const Real=window.WebSocket
  window.WebSocket=function(url,protocols){
    if([protocols].flat().includes('vite-hmr'))return {addEventListener(){},removeEventListener(){},send(){},close(){},readyState:0}
    return new Real(url,protocols)
  }
})
if(!only){
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await page.evaluate(()=>{const s=audit.story;Object.assign(s.data,{at:33,stage:0,known:['cord','pulse','rise','slow','strip','turn']});s.save()})
  await page.click('#story')
  await wait(1500)
  // The stills are of the room, not of the page's furniture.
  await page.addStyleTag({content:'body>*:not(canvas){visibility:hidden!important}'})
  for(const id of rooms){
    await page.evaluate(id=>audit.travel(id),id)
    await wait(300)
    await page.waitForFunction(()=>!audit.target,null,{timeout:20000})
    await wait(1200)
    const found=await page.evaluate(()=>{
      const {story:s,engine:e}=audit,w=e.world,one=s.listeners.one
      if(!one)return null
      const a=one.position,line=(s.ways?.line??[]).map(p=>[p.x,p.z])
      let near=0,best=1e9
      line.forEach(([x,z],i)=>{const d=Math.hypot(x-a.x,z-a.z);if(d<best){best=d;near=i}})
      // Not from on top of them: the nearest print that is three metres off.
      let way=near
      for(let i=near;i>=0;i--)if(Math.hypot(line[i][0]-a.x,line[i][1]-a.z)>=3){way=i;break}
      let j=way,gone=0
      while(j>0&&gone<8){gone+=Math.hypot(line[j][0]-line[j-1][0],line[j][1]-line[j-1][1]);j--}
      const o=s.object?.pivot
      return {at:[a.x,a.y,a.z],tall:1.75*one.scale.y,gold:line.length?best:null,door:Math.hypot(a.x-w.start[0],a.z-w.start[2]),thing:o?Math.hypot(a.x-o.x,a.z-o.z):null,
        way:line[way]??null,back:line[j]??null,ahead:line[Math.min(line.length-1,j+4)]??null,start:[w.start[0],w.start[2]],name:one.name||'theirs'}
    })
    if(!found){console.log(id.padEnd(10),'no one');continue}
    const [ax,ay,az]=found.at
    let last=''
    const stand=async([x,z],[tx,ty,tz],name,eye)=>{
      for(const ms of [700,500]){
        await page.evaluate(([x,z,tx,ty,tz,eye])=>{
          const e=audit.engine,w=e.world,p=e.camera.position
          if(eye!==undefined)p.set(x,eye,z);else p.set(x,w.floor(x,z)+1.67,z)
          e.yaw=Math.atan2(p.x-tx,p.z-tz)
          e.pitch=ty===null?-.08:Math.atan2(ty-p.y,Math.hypot(tx-p.x,tz-p.z))
        },[x,z,tx,ty,tz,eye])
        await wait(ms)
      }
      last=(await page.screenshot({path:`${folder}/${id}-${name}.jpg`,quality:90})).toString('base64')
    }
    // How the figure stands out: the middle of it against a ring of whatever is round it, as the lens has it.
    const contrast=async()=>page.evaluate(async([ax,ay,az,tall,shot])=>{
      const e=audit.engine,c=e.camera,V=c.position.constructor
      const at=h=>{const v=new V(ax,ay+h,az).project(c);return [(v.x+1)*640,(1-v.y)*360,v.z]}
      const [hx,hy,hz]=at(tall*.92),[fx,fy]=at(.1),[mx,my]=at(tall*.5)
      if(hz>1||mx<0||mx>1280||my<0||my>720)return null
      const url='data:image/jpeg;base64,'+shot,img=new Image()
      await new Promise(r=>{img.onload=r;img.src=url})
      const cv=document.createElement('canvas');cv.width=1280;cv.height=720
      const g=cv.getContext('2d');g.drawImage(img,0,0,1280,720)
      const high=Math.abs(fy-hy),half=high*.13
      const luma=(x0,y0,x1,y1)=>{
        x0=Math.max(0,Math.round(x0));y0=Math.max(0,Math.round(y0));x1=Math.min(1280,Math.round(x1));y1=Math.min(720,Math.round(y1))
        if(x1<=x0||y1<=y0)return null
        const d=g.getImageData(x0,y0,x1-x0,y1-y0).data
        let sum=0
        for(let i=0;i<d.length;i+=4)sum+=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]
        return sum/(d.length/4)/255
      }
      const body=luma(mx-half,hy+high*.3,mx+half,hy+high*.8)
      const sides=[luma(mx-half*5,hy+high*.2,mx-half*2.6,hy+high*.8),luma(mx+half*2.6,hy+high*.2,mx+half*5,hy+high*.8)].filter(v=>v!==null)
      return {body,round:sides.reduce((a,b)=>a+b,0)/Math.max(1,sides.length),high}
    },[ax,ay,az,found.tall,last])
    await stand(found.start,[ax,ay+1.1,az],'door',await page.evaluate(()=>audit.engine.world.start[1]))
    const fromDoor=await contrast()
    let fromWay=null
    if(found.way){
      await stand(found.way,[ax,ay+1.1,az],'way')
      fromWay=await contrast()
      await stand(found.back,[found.ahead[0],null,found.ahead[1]],'walk')
    }
    const say=c=>c?`robe ${c.body.toFixed(2)} round ${c.round.toFixed(2)} (${Math.round(c.high)} px tall)`:'out of frame'
    console.log(id.padEnd(10),found.name.padEnd(9),'gold',found.gold?.toFixed(1)??'-','door',found.door.toFixed(1),'thing',found.thing?.toFixed(1)??'-','| from the door:',say(fromDoor),'| from the gold:',say(fromWay))
  }
  if(errors.length)console.log('ERRORS\n'+[...new Set(errors)].join('\n'))
}
for(const kind of ['door','way','walk']){
  const files=readdirSync(folder).filter(f=>f.endsWith(`-${kind}.jpg`)&&all.includes(f.split('-')[0])).sort((a,b)=>all.indexOf(a.split('-')[0])-all.indexOf(b.split('-')[0]))
  if(!files.length)continue
  await page.setViewportSize({width:1920,height:1080})
  await page.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(4,480px);font:13px monospace;color:#eee;align-content:start">${
    files.map(f=>`<div style="position:relative;height:270px"><img src="data:image/jpeg;base64,${readFileSync(`${folder}/${f}`).toString('base64')}" width=480><span style="position:absolute;left:5px;top:3px;background:#000b;padding:1px 4px">${f.split('-')[0]}</span></div>`).join('')}</body>`)
  await page.screenshot({path:`${folder}/sheet-${kind}.jpg`,quality:88,fullPage:true})
}
await browser.close()
