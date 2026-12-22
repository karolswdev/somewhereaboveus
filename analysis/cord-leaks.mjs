// The ordinary objects, reviewed in place: every room whose beat has `leak.object`, seen from the gold
// prints the visitor walks. The picture is never stripped (engine contract, revision 12): the thing is
// simply made to stand in the dream so that its form, size and place can be judged.
// Run against Vite: SKY_URL=http://localhost:5613 node analysis/cord-leaks.mjs [room]...
//   LOOK=solid (default)  the thing as built, matte, in the dream's own light and film
//   LOOK=ghost            every part one flat light added over the picture: silhouette alone
//   LOOK=pulse            whatever Strip does with it when the pulse is held
// Four stills a room go to analysis/qa/cord/leaks2/ (LOOK=ghost adds a -ghost suffix to the kind):
//   <room>-arrive  where the room is entered, untouched
//   <room>-walk    eyes along the prints, some metres short of the thing: is it seen without looking for it
//   <room>-glance  from the nearest print, turned to face it: is it recognisable in one second
//   <room>-close   two steps off: is it built well, and does it stand on the floor
// and then contact sheets of each kind (sheet-arrive, sheet-walk, sheet-glance, sheet-close).
// The ticket is jumped to the last room, so every room is dressed as it is late in the night.
import {chromium} from 'playwright'
import {mkdirSync,readFileSync,readdirSync} from 'node:fs'

const root=process.env.SKY_URL||'http://localhost:5613'
const look=process.env.LOOK||'solid',tag=look==='solid'?'':'-'+look
const folder='analysis/qa/cord/leaks2'
const all=['mall','arcade','suite','wardrobe','procession','pool','gallery','valley','reservoir','bubbles','gorge','pyramids','forest','canal','villa','masks','terrace']
const rooms=process.argv.length>2?process.argv.slice(2).filter(r=>r!=='sheet'):all
const only=process.argv.includes('sheet')&&process.argv.length===3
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
        // Made to stand in the dream: there, whole, and nothing else about the picture changed.
        const parts=[]
        o.traverse(m=>{
          if(!m.material)return
          if(look==='ghost'){
            // A shadow or a pool of light is not part of the thing's outline.
            if(m.material.depthWrite===false&&m.material.vertexColors){m.visible=false;return}
            m.material=new m.material.constructor({vertexColors:m.material.vertexColors,color:m.material.color})
            m.material.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',
              'float l=dot(outgoingLight,vec3(.3,.6,.1));outgoingLight=mix(vec3(l),outgoingLight,.35)*vec3(1.,.86,.6)*.75+vec3(.16,.12,.06);\n#include <opaque_fragment>')}
            Object.assign(m.material,{transparent:true,blending:2,depthWrite:false,fog:false})
          }
          parts.push(m.material)
        })
        window.holding=setInterval(()=>{o.visible=true;if(look==='solid')for(const m of parts)m.opacity=m.userData.whole??m.opacity},30)
      }
      const T=o.constructor,box={min:[1e9,1e9,1e9],max:[-1e9,-1e9,-1e9]}
      o.updateMatrixWorld(true)
      o.traverse(m=>{
        const p=m.geometry?.attributes.position
        if(!p)return
        const v=e.camera.position.clone()
        for(let i=0;i<p.count;i+=1){
          v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
          ;['x','y','z'].forEach((k,j)=>{box.min[j]=Math.min(box.min[j],v[k]);box.max[j]=Math.max(box.max[j],v[k])})
        }
      })
      const c=box.min.map((v,i)=>(v+box.max[i])/2),size=box.max.map((v,i)=>v-box.min[i])
      const line=(s.ways?.line??w.path.map(([x,y,z])=>({x,y,z}))).map(p=>[p.x,p.z])
      // The print nearest the thing; and, of the prints walked before it, the one from which it sits nearest
      // the middle of a picture looking where the prints lead, five to twelve metres off.
      let near=0,best=1e9
      line.forEach(([x,z],i)=>{const d=Math.hypot(x-c[0],z-c[2]);if(d<best){best=d;near=i}})
      const on=i=>{
        let j=i,gone=0
        while(j<line.length-1&&gone<3.5){gone+=Math.hypot(line[j+1][0]-line[j][0],line[j+1][1]-line[j][1]);j++}
        return j
      }
      let back=0,ahead=0,angle=9
      line.forEach(([x,z],i)=>{
        const j=on(i),d=Math.hypot(c[0]-x,c[2]-z)
        if(j===i||i>near||d<Math.max(5,best+1.5)||d>Math.max(12,best+4))return
        const a=Math.abs(Math.atan2(line[j][0]-x,line[j][1]-z)-Math.atan2(c[0]-x,c[2]-z)),turn=Math.min(a,2*Math.PI-a)
        if(turn<angle){angle=turn;back=i;ahead=j}
      })
      if(angle===9){back=Math.max(0,near-8);ahead=on(back)}
      // How near the prints and the arches come to where it stands.
      const out=(x,z)=>Math.hypot(Math.max(box.min[0]-x,0,x-box.max[0]),Math.max(box.min[2]-z,0,z-box.max[2]))
      const clear=Math.min(...line.map(([x,z])=>out(x,z))),arch=Math.min(...w.gates.map(g=>out(g.x,g.z)))
      const folk=Math.min(...w.actors.filter(a=>a.visible).map(a=>out(a.position.x,a.position.z)))
      return {name:o.name,c,size,box,near:line[near],off:best,back:line[back],ahead:line[ahead],floor:w.floor(c[0],c[2]),clear,arch,folk,angle:angle*180/Math.PI,line,tris:(()=>{let n=0;o.traverse(m=>{const g=m.geometry;if(g)n+=(g.index?g.index.count:g.attributes.position.count)/3});return n})()}
    },look)
    if(!found){console.log(id.padEnd(10),'NO OBJECT');continue}
    const {c,size,near,back,ahead}=found
    console.log(id.padEnd(10),found.name.padEnd(18),'size',size.map(v=>v.toFixed(2)).join(' x '),'| foot',found.box.min[1].toFixed(3),'floor',found.floor.toFixed(3),
      '| prints clear by',found.clear.toFixed(2),'arch',found.arch.toFixed(1),'folk',found.folk.toFixed(2),'| seen',found.angle.toFixed(0)+'° off the way | tris',Math.round(found.tris))
    if(process.env.LINE)console.log(found.line.filter((_,i)=>i%4===0).map(p=>p.map(v=>v.toFixed(1)).join(',')).join(' '))
    // Stand somewhere at the height the room walks you at, and look at a point.
    const stand=async([x,z],[tx,ty,tz],name)=>{
      await page.evaluate(([x,z,tx,ty,tz])=>{
        const e=audit.engine,w=e.world,p=e.camera.position
        p.set(x,w.floor(x,z)+1.67,z)
        e.yaw=Math.atan2(x-tx,z-tz)
        e.pitch=ty===null?-.08:Math.atan2(ty-p.y,Math.hypot(tx-x,tz-z))
      },[x,z,tx,ty,tz])
      await wait(700)
      // Whatever the room did with the visitor in the meantime, look again from where they now are.
      await page.evaluate(([tx,ty,tz])=>{
        const e=audit.engine,p=e.camera.position
        e.yaw=Math.atan2(p.x-tx,p.z-tz)
        if(ty!==null)e.pitch=Math.atan2(ty-p.y,Math.hypot(tx-p.x,tz-p.z))
      },[tx,ty,tz])
      await wait(500)
      await shot(`${id}-${name}${tag}`)
    }
    const mid=found.box.min[1]+Math.min(size[1]*.5,.9)
    // Silver Pools is the one room whose thing is not met from the prints: its verb is stepping through the
    // silver curtain, so it is reviewed walking up to the water, and then from behind it.
    const own={gallery:{walk:[[3.6,1.5],[4.8,.9,-7.2]],glance:[[3.2,-3.2],[4.8,.8,-7.3]],close:[[5.05,-9.95],[4.7,1,-7.5]]}}[id]
    if(own){
      await page.evaluate(()=>{const e=audit.engine,w=e.world,[x,y,z]=w.start,[lx,ly,lz]=w.look;e.camera.position.set(x,y,z);e.yaw=Math.atan2(x-lx,z-lz);e.pitch=Math.atan2(ly-y,Math.hypot(lx-x,lz-z))})
      await wait(600);if(!tag)await shot(`${id}-arrive`)
      for(const [name,[at,to]] of Object.entries(own))await stand(at,to,name)
      continue
    }
    // As the room is first seen: nothing is moved or turned.
    await page.evaluate(()=>{const e=audit.engine,w=e.world,[x,y,z]=w.start,[lx,ly,lz]=w.look;e.camera.position.set(x,y,z);e.yaw=Math.atan2(x-lx,z-lz);e.pitch=Math.atan2(ly-y,Math.hypot(lx-x,lz-z))})
    await wait(600);if(!tag)await shot(`${id}-arrive`)
    await stand(back,[ahead[0],null,ahead[1]],'walk')
    // From the prints, but never closer than a glance is given from.
    const gx=near[0]-c[0],gz=near[1]-c[2],gd=Math.hypot(gx,gz)||1,far=Math.max(3.6,Math.hypot(size[0],size[2])*1.1)
    // Of the prints walked before it is passed, the nearest that is far enough.
    const before=found.line.slice(0,found.line.findIndex(p=>p[0]===near[0]&&p[1]===near[1])+1)
    const pick=line=>line.map(p=>[p,Math.hypot(p[0]-c[0],p[1]-c[2])]).filter(([,d])=>d>=far).sort((a,b)=>a[1]-b[1])[0]?.[0]
    const from=gd>=far?near:pick(before)??pick(found.line)??near
    await stand(from,[c[0],mid,c[2]],'glance')
    // Two steps off, from the side the prints are on.
    const reach=Math.max(1.6,Math.hypot(size[0],size[2])*.8+size[1]*.7),dx=near[0]-c[0],dz=near[1]-c[2],d=Math.hypot(dx,dz)||1
    if(d>reach)await stand([c[0]+dx/d*reach,c[2]+dz/d*reach],[c[0],mid,c[2]],'close')
    else await stand(near,[c[0],mid,c[2]],'close')
  }
  await page.evaluate(()=>clearInterval(window.holding))
  if(errors.length)console.log('ERRORS\n'+[...new Set(errors)].join('\n'))
}

// Contact sheets: every room, one kind of still to a sheet.
for(const kind of ['arrive','walk','glance','close'].map(k=>k==='arrive'?k:k+tag)){
  const files=readdirSync(folder).filter(f=>f.endsWith(`-${kind}.jpg`)&&all.includes(f.split('-')[0])).sort((a,b)=>all.indexOf(a.split('-')[0])-all.indexOf(b.split('-')[0]))
  if(!files.length)continue
  await page.setViewportSize({width:1920,height:1080})
  await page.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(4,480px);font:13px monospace;color:#eee;align-content:start">${
    files.map(f=>`<div style="position:relative;height:270px"><img src="data:image/jpeg;base64,${readFileSync(`${folder}/${f}`).toString('base64')}" width=480><span style="position:absolute;left:5px;top:3px;background:#000b;padding:1px 4px">${f.split('-')[0]}</span></div>`).join('')}</body>`)
  await page.screenshot({path:`${folder}/sheet-${kind}.jpg`,quality:88,fullPage:true})
}
await browser.close()
