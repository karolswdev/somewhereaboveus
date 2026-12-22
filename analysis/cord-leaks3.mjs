// The ordinary objects, judged as a visitor meets them: every room whose beat has `leak.object`.
// Run against Vite: SKY_URL=http://localhost:5946 node analysis/cord-leaks3.mjs [room]... [sheet]
//   LOOK=pulse (default)  what Strip shows while the older recording is held through: the ghost itself
//   LOOK=solid            the thing made to stand in the dream, matte: is it built well, does it stand on the floor
// Stills go to analysis/qa/cord/leaks3/ (LOOK=solid adds -solid):
//   <room>-door    from where the room is entered, turned to the thing: what a pulse given on arrival can show
//   <room>-six     from the gold print about six metres short of it, turned to it: is it readable from there
//   <room>-walk    from that print, eyes along the gold: is it seen without looking for it
//   <room>-near    from the nearest print (not closer than a glance is given from)
// plus whatever a room asks for by name (the alcove of Silver Pools, the driver's seat in Neon Spires),
// and a contact sheet of each kind.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,readdirSync} from 'node:fs'

const root=process.env.SKY_URL||'http://localhost:5946'
const look=process.env.LOOK||'pulse',tag=look==='pulse'?'':'-'+look
const folder='analysis/qa/cord/leaks3'
const all=['mall','emerge','sanctum','arcade','lobby','suite','wardrobe','procession','curtain','organ','cathedral','pool','gallery','valley','reservoir','citadel','bubbles','spores',
  'gorge','pyramids','forest','temple','canal','villa','cloud','spires','masks','terrace']
const args=process.argv.slice(2).filter(r=>r!=='sheet')
const rooms=args.length?args:all,only=process.argv.includes('sheet')&&!args.length
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']})
const page=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage()
const errors=[]
page.on('pageerror',err=>errors.push(err.message))
page.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,300))})
const wait=ms=>page.waitForTimeout(ms)
// Colleagues are saving files in this worktree: without this, Vite reloads the page in the middle of a room.
await page.addInitScript(()=>{
  const Real=window.WebSocket
  window.WebSocket=function(url,protocols){
    if([protocols].flat().includes('vite-hmr'))return {addEventListener(){},removeEventListener(){},send(){},close(){},readyState:0}
    return new Real(url,protocols)
  }
})
const shot=name=>page.screenshot({path:`${folder}/${name}.jpg`,quality:90})
// Rooms whose thing is met somewhere particular: [name, where to stand (x,z), what to look at (x,y,z; y above the floor stood on, null for level)].
const own={
  gallery:[['outside',[3.6,-3.4],[4.6,.9,-7.4]],['inside-back',[4.6,-9.9],[4.6,1.67,-4]],['inside-mid',[4.6,-9.2],[4.6,1.67,-4]],['inside-left',[3.9,-9.6],[5,1.5,-6.5]],['inside-in',[4.6,-8.6],[4.6,1.2,-10.3]]],
  spires:[['seat',[0,18.35],[0,1.67,0]],['seat-down',[0,18.35],[0,.9,15.5]],['seat-right',[0,18.35],[6,1.6,14]],['side',[3.6,19.4],[.4,1.2,17.6]],['front',[.5,14.6],[.4,1.3,18]]]
}

if(!only){
  await page.goto(root+'/?audit')
  await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  await page.evaluate(()=>{
    const s=audit.story
    Object.assign(s.data,{at:33,stage:0,known:['cord','pulse','rise','slow','strip','turn']})
    s.save()
  })
  await page.click('#story')
  await wait(1500)
  for(const id of rooms){
    await page.evaluate(id=>audit.travel(id),id)
    await wait(300)
    await page.waitForFunction(()=>!audit.target,null,{timeout:20000})
    await wait(900)
    const found=await page.evaluate(look=>{
      const {story:s,engine:e}=audit,w=e.world,o=s.object?.group
      if(!o)return null
      clearInterval(window.holding)
      if(look==='pulse')window.holding=setInterval(()=>s.strip.hold(1),50)
      else{
        const parts=[]
        o.traverse(m=>{if(m.material)parts.push(m.material)})
        window.holding=setInterval(()=>{o.visible=true;for(const m of parts)m.opacity=m.userData.whole??m.opacity},30)
      }
      const box={min:[1e9,1e9,1e9],max:[-1e9,-1e9,-1e9]}
      o.updateMatrixWorld(true)
      o.traverse(m=>{
        const p=m.geometry?.attributes.position
        if(!p)return
        const v=e.camera.position.clone()
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
          ;['x','y','z'].forEach((k,j)=>{box.min[j]=Math.min(box.min[j],v[k]);box.max[j]=Math.max(box.max[j],v[k])})
        }
      })
      const c=box.min.map((v,i)=>(v+box.max[i])/2),size=box.max.map((v,i)=>v-box.min[i])
      const line=(s.ways?.line??w.path.map(([x,y,z])=>({x,y,z}))).map(p=>[p.x,p.z])
      let near=0,best=1e9
      line.forEach(([x,z],i)=>{const d=Math.hypot(x-c[0],z-c[2]);if(d<best){best=d;near=i}})
      // Of the prints walked before it is reached, the one nearest six metres off; and the nearest that is not on top of it.
      const far=Math.max(2.6,Math.hypot(size[0],size[2])*.9)
      let six=near,glance=near
      for(let i=near;i>=0;i--){const d=Math.hypot(line[i][0]-c[0],line[i][1]-c[2]);if(d<=6.2)six=i;if(d<far)glance=Math.max(0,i-1)}
      if(Math.hypot(line[glance][0]-c[0],line[glance][1]-c[2])<far){for(let i=near;i<line.length;i++)if(Math.hypot(line[i][0]-c[0],line[i][1]-c[2])>=far){glance=i;break}}
      let j=six,gone=0
      while(j<line.length-1&&gone<3.5){gone+=Math.hypot(line[j+1][0]-line[j][0],line[j+1][1]-line[j][1]);j++}
      const out=(x,z)=>Math.hypot(Math.max(box.min[0]-x,0,x-box.max[0]),Math.max(box.min[2]-z,0,z-box.max[2]))
      const small=s.listeners.small?.position,one=s.listeners.one?.position
      return {name:o.name,c,size,box,off:best,six:line[six],sixOff:Math.hypot(line[six][0]-c[0],line[six][1]-c[2]),ahead:line[j],glance:line[glance],floor:w.floor(c[0],c[2]),
        clear:Math.min(...line.map(([x,z])=>out(x,z))),door:Math.hypot(w.start[0]-c[0],w.start[2]-c[2]),
        small:small?out(small.x,small.z):null,one:one?[Math.hypot(one.x-c[0],one.z-c[2]),Math.hypot(one.x-w.start[0],one.z-w.start[2])]:null,
        folk:Math.min(...w.actors.filter(a=>a.visible&&a.userData.home).map(a=>out(a.position.x,a.position.z)))}
    },look)
    if(!found){console.log(id.padEnd(10),'NO OBJECT');continue}
    const {c,size}=found
    console.log(id.padEnd(10),found.name.padEnd(18),'size',size.map(v=>v.toFixed(2)).join(' x '),'| foot',found.box.min[1].toFixed(2),'floor',found.floor.toFixed(2),
      '| door',found.door.toFixed(1),'gold',found.clear.toFixed(2),'| small one',found.small?.toFixed(2)??'-','folk',found.folk.toFixed(2),'| the one: from it',found.one?.[0].toFixed(1)??'-','from door',found.one?.[1].toFixed(1)??'-')
    const stand=async([x,z],[tx,ty,tz],name,rel=false)=>{
      await page.evaluate(([x,z,tx,ty,tz,rel])=>{
        const e=audit.engine,w=e.world,p=e.camera.position
        p.set(x,w.floor(x,z)+1.67,z)
        e.yaw=Math.atan2(x-tx,z-tz)
        e.pitch=ty===null?-.08:Math.atan2((rel?w.floor(x,z)+ty:ty)-p.y,Math.hypot(tx-x,tz-z))
      },[x,z,tx,ty,tz,rel])
      await wait(700)
      await page.evaluate(([tx,ty,tz,rel])=>{
        const e=audit.engine,w=e.world,p=e.camera.position
        e.yaw=Math.atan2(p.x-tx,p.z-tz)
        if(ty!==null)e.pitch=Math.atan2((rel?p.y-1.67+ty:ty)-p.y,Math.hypot(tx-p.x,tz-p.z))
      },[tx,ty,tz,rel])
      await wait(600)
      await shot(`${id}-${name}${tag}`)
    }
    const mid=found.box.min[1]+Math.min(size[1]*.5,1)
    // As the room is first seen, nothing moved or turned; then turned to the thing.
    await page.evaluate(()=>{const e=audit.engine,w=e.world,[x,y,z]=w.start,[lx,ly,lz]=w.look;e.camera.position.set(x,y,z);e.yaw=Math.atan2(x-lx,z-lz);e.pitch=Math.atan2(ly-y,Math.hypot(lx-x,lz-z))})
    await wait(900);await shot(`${id}-arrive${tag}`)
    const start=await page.evaluate(()=>[audit.engine.world.start[0],audit.engine.world.start[2]])
    await stand(start,[c[0],mid,c[2]],'door')
    await stand(found.six,[c[0],mid,c[2]],'six')
    await stand(found.six,[found.ahead[0],null,found.ahead[1]],'walk')
    await stand(found.glance,[c[0],mid,c[2]],'near')
    for(const [name,at,to] of own[id]??[])await stand(at,to,name,true)
  }
  await page.evaluate(()=>clearInterval(window.holding))
  if(errors.length)console.log('ERRORS\n'+[...new Set(errors)].join('\n'))
}

// Contact sheets: every room, one kind of still to a sheet.
for(const kind of ['arrive','door','six','walk','near'].map(k=>k+tag)){
  const files=readdirSync(folder).filter(f=>f.endsWith(`-${kind}.jpg`)&&all.includes(f.split('-')[0])).sort((a,b)=>all.indexOf(a.split('-')[0])-all.indexOf(b.split('-')[0]))
  if(!files.length)continue
  await page.setViewportSize({width:1920,height:1080})
  await page.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(4,480px);font:13px monospace;color:#eee;align-content:start">${
    files.map(f=>`<div style="position:relative;height:270px"><img src="data:image/jpeg;base64,${readFileSync(`${folder}/${f}`).toString('base64')}" width=480><span style="position:absolute;left:5px;top:3px;background:#000b;padding:1px 4px">${f.split('-')[0]}</span></div>`).join('')}</body>`)
  await page.screenshot({path:`${folder}/sheet-${kind}.jpg`,quality:88,fullPage:true})
}
await browser.close()
