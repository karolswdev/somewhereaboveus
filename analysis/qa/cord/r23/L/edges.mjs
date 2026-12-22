// Round 23, stream L: the places codex's third pass found it could be held for ever, played in the running game.
//   SKY_URL=http://localhost:5962 [PARTS=shrub,again,steps,down,organ,curtain,look] node analysis/qa/cord/r23/L/edges.mjs
import {open,ticket} from '../../r21/A/lib.mjs'
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
const dir='analysis/qa/cord/r23/L/edges',file=dir+'/edges.json',out=existsSync(file)?JSON.parse(readFileSync(file)):{}
for(const part of (process.env.PARTS||'shrub,again,steps,down,organ,curtain,look').split(',')){
  const {browser,page,errors,route,shot,wait}=await open(dir+'/'+part,{width:1280,height:720}),row=out[part]={}
  const room={shrub:'temple',again:'procession',steps:'temple',down:'temple',organ:'organ',curtain:'curtain',look:'valley'}[part]
  await ticket(page,route.indexOf(room),0)
  if(part==='again')await page.evaluate(()=>{const s=audit.story;s.data.known=['pulse','cord','strip','turn'];s.save()})
  await page.click('#story');await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.listeners.present,room,{timeout:60000})
  await page.evaluate(()=>{const s=audit.story,L=s.listeners,f=v=>+v.toFixed(2),say=window.__said=[],P=()=>{const a=L.small.position,p=audit.engine.camera.position;return {age:f(s.age),d3:f(Math.hypot(a.x-p.x,a.y-p.y+1.67,a.z-p.z)),dy:f(a.y-p.y+1.67),framed:L.framed,breast:!!L.breasted,v:f(L.flight.speed),doing:L.doing,a:[f(a.x),f(a.y),f(a.z)],p:[f(p.x),f(p.y),f(p.z)]}}
    window.__P=P;for(const k of ['say','ask']){const o=s.slate[k].bind(s.slate);s.slate[k]=(t,...r)=>{if(t)say.push({text:t,...P()});return o(t,...r)}}})
  const put=(x,z,yaw,pitch)=>page.evaluate(([x,z,yaw,pitch])=>{const e=audit.engine,p=e.camera.position;if(x!=null){p.x=x;p.z=z;p.y=e.world.floor(x,z)+1.67}if(yaw!=null)e.yaw=yaw;e.pitch=pitch},[x,z,yaw,pitch])
  const said=()=>page.evaluate(()=>window.__said),until=async s=>{for(let i=0;i<s*5;i++){if((await said()).length>(row.before??0))return;await wait(200)}}
  if(part==='shrub'){await put(3.02,11.98,-1,-.2);await wait(300);await page.keyboard.press('KeyL');await page.keyboard.down('Space');await wait(1800);await page.keyboard.up('Space');await page.keyboard.press('KeyL');await until(25)}
  if(part==='again'){for(let i=0;i<100&&!(await said()).length;i++)await wait(100);await page.keyboard.press('KeyE');row.before=1;await wait(300);await put(null,null,await page.evaluate(()=>audit.engine.yaw+Math.PI),-.1);await until(25)}
  if(part==='steps'){await put(null,null,null,.25);await page.keyboard.down('KeyW');await wait(4500);await page.keyboard.up('KeyW');await until(30)}
  if(part==='down'){await put(null,null,null,-1.1);await page.keyboard.press('KeyL');await page.keyboard.down('Space');await wait(3000);await page.keyboard.up('Space');await until(20)}
  if(part==='organ'){await put(-5.7,9.85,0,-.15);await wait(700);for(const k of ['Digit1','Digit3','Digit5']){await page.keyboard.press(k);await wait(400)}await until(15)}
  if(part==='curtain'){await put(null,null,null,-.2);await page.keyboard.down('KeyW');await wait(4200);await page.keyboard.up('KeyW');row.track=[];for(let i=0;i<40;i++){await wait(150);row.track.push(await page.evaluate(()=>({...window.__P(),said:window.__said.length})))}}
  if(part==='look'){
    // Up at the Valley's high place and away again: it comes down to somewhere it can stand, and follows.
    await page.keyboard.press('KeyL');await put(null,null,null,0)
    await page.evaluate(()=>{audit.engine.yaw=Math.atan2(0-5,14+1.6)*1});await page.keyboard.down('Space');await wait(4500);await page.keyboard.up('Space')
    await page.evaluate(()=>{const p=audit.engine.camera.position;p.set(5,15.4,-1.6)});await wait(5000);row.up=await page.evaluate(()=>({...window.__P(),perched:audit.story.listeners.perched}))
    await page.keyboard.press('KeyL');await page.evaluate(()=>{const p=audit.engine.camera.position,w=audit.engine.world;p.set(...w.start)});await wait(9000)
    row.back=await page.evaluate(()=>({...window.__P(),fits:audit.story.listeners.ground.fits(audit.story.listeners.small.position.x,audit.story.listeners.small.position.z,audit.engine.world.floor(audit.story.listeners.small.position.x,audit.story.listeners.small.position.z))}))
  }
  await wait(700);row.said=await said();row.end=await page.evaluate(()=>window.__P());await shot('end');row.errors=errors.length
  await browser.close();writeFileSync(file,JSON.stringify(out,null,1));const {track,...r}=row;console.log(part,JSON.stringify(r));if(track){const k=track.findIndex(t=>t.said);console.log('  after asking: farthest',Math.max(...track.slice(k<0?0:k,(k<0?0:k)+13).map(t=>t.d3)),'framed',track.slice(k,k+13).filter(t=>t.framed).length+'/13')}
}
