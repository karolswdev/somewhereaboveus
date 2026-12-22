// Stills of each behaviour. SKY_URL=http://127.0.0.1:<port> node analysis/qa/cord/listeners/shots.mjs [name...]
import {open} from './harness.mjs'
const {b,p,errors,shot}=await open()
const only=process.argv.slice(2)
const want=name=>!only.length||only.includes(name)
const ev=(fn,arg)=>p.evaluate(fn,arg)

if(want('dip')){
  // Act I: the Hall of Emergence. Every hood dips to a pulse and comes back.
  await ev(()=>{go('emerge',{});stand(0,8,0,-6);seconds(1)})
  await shot('dip-0-rest')
  const r=await ev(()=>{
    const got=L.pulse(e.camera.position),series=[]
    for(let i=0;i<16;i++){seconds(.125);series.push(hoods().map(h=>h.bow))}
    return {got:!!got,near:series.map(s=>+Math.max(...s).toFixed(3))}
  })
  console.log('dip',JSON.stringify(r))
  await ev(()=>{L.pulse(e.camera.position);seconds(.75)})
  await shot('dip-1-down')
  await ev(()=>seconds(2))
  await shot('dip-2-back')
}
if(want('turn')){
  const tag='turn'+(process.env.ROOM?'-'+process.env.ROOM:'')
  // Act II: the Processional Way. One hood turns and holds; the rest dip.
  await ev(room=>{go(room,{turns:true})},process.env.ROOM||'procession')
  const one=await ev(()=>({p:L.one.position.toArray(),yaw:L.one.rotation.y,start:e.world.start,n:hoods().length}))
  console.log('turn: the one',JSON.stringify(one))
  const [x,,z]=one.p
  // Stand four metres off, a little to one side of where it faces.
  console.log('vantage',await ev(()=>{const ok=face(L.one,4,1.1);seconds(1);return ok}))
  await shot(tag+'-0-before')
  const got=await ev(()=>{const g=L.pulse(e.camera.position);seconds(2.2);return {same:g===L.one,turn:g.children[0].userData.motion.y,bow:g.children[0].userData.motion.x}})
  console.log('turn',JSON.stringify(got))
  await shot(tag+'-1-turned')
  await ev(()=>{L.lower(L.one,1);seconds(2.5)})
  await shot(tag+'-2-lowered')
  await ev(([x,z,a])=>{const v=vantage(x,z,2.6,a+1.57);view(v[0],1.5,v[1],x,1.25,z,40)},[x,z,one.yaw])
  await shot(tag+'-3-lowered-side')
}
if(want('small')){
  // The small one, from the Processional Way on: beside the door, a few steps behind, still when the visitor is still.
  await ev(()=>{go('procession',{turns:true,small:true});seconds(.5)})
  await shot('small-0-arrival')
  console.log('small spawn',JSON.stringify(await ev(()=>({at:L.small.position.toArray(),start:e.world.start,scale:L.small.scale.x,home:!!L.small.userData.home}))))
  await ev(()=>{const a=L.small.position,c=e.camera;c.lookAt(a.x,a.y+.8,a.z);e.align();seconds(1.5)})
  await shot('small-1-beside')
  const walk=await ev(()=>{const v=vantage(L.one.position.x,L.one.position.z,3,L.one.rotation.y+1);return walkTo(v[0],v[1])})
  console.log('small walk',JSON.stringify(walk))
  // The visitor stops. How long does it go on walking, and does it turn to face them?
  const stop=await ev(()=>{
    const a=L.small.position,c=e.camera,before=a.clone(),trace=[]
    for(let i=0;i<8;i++){const q=a.clone();seconds(.125);trace.push(+(q.distanceTo(a)/.125).toFixed(2))}
    seconds(1.5)
    const facing=Math.atan2(c.position.x-a.x,c.position.z-a.z)-L.small.rotation.y
    c.lookAt(a.x,a.y+.8,a.z);e.align();seconds(.2)
    return {speeds:trace,crept:+before.distanceTo(a).toFixed(2),gap:+Math.hypot(a.x-c.position.x,a.z-c.position.z).toFixed(2),facing:+Math.atan2(Math.sin(facing),Math.cos(facing)).toFixed(2),bow:hoods().find(h=>h.name==='The small one').bow}
  })
  console.log('small stop',JSON.stringify(stop))
  await shot('small-2-stopped')
  await ev(()=>{const a=L.small.position;view(a.x+1.6,a.y+1,a.z+1.2,a.x,a.y+.75,a.z,40)})
  await shot('small-3-close')
  // Sprint to the next arch: it must never stand in the doorway, and never be left for good.
  const exit=await ev(()=>{const g=e.world.gates.find(g=>g.target==='curtain');const r=walkTo(g.x+Math.sin(g.yaw)*1.2,g.z+Math.cos(g.yaw)*1.2,6.3);seconds(2);const a=L.small.position,c=e.camera;r.after=+Math.hypot(a.x-c.position.x,a.z-c.position.z).toFixed(2);c.lookAt(a.x,a.y+.8,a.z);e.align();seconds(.1);return r})
  console.log('small sprint to the arch',JSON.stringify(exit))
  await shot('small-4-at-the-arch')
  // Walk straight back at it: it gives way.
  const back=await ev(()=>{const a=L.small.position.clone();const r=walkTo(a.x,a.z,2);return {least:r&&+r.least.toFixed(2),moved:+a.distanceTo(L.small.position).toFixed(2)}})
  console.log('small walked into',JSON.stringify(back))
  for(const id of ['curtain','valley','gallery','pool','disc','terrace']){
    const r=await ev(id=>{go(id,{small:true});const w=e.world,t=e.track.getPointAt(.6);const g=ground.settle(t.x,t.z);const r=walkTo(g.x,g.z);seconds(1);return {id,at:L.small.position.toArray().map(v=>+v.toFixed(1)),...r}},id)
    console.log('small in',JSON.stringify(r))
  }
}
if(want('tall')){
  for(const id of ['forest','valley','apex','suite']){
    const r=await ev(id=>{
      go(id,{tall:true})
      const t=L.tall,a=t.position,w=e.world
      const g=w.gates.find(g=>Math.hypot(g.x-a.x,g.z-a.z)<2.5)
      const n=[Math.sin(g.yaw),Math.cos(g.yaw)]
      const v=vantage(a.x,a.z,11,Math.atan2(n[0],n[1]))||vantage(a.x,a.z,8,Math.atan2(n[0],n[1]))
      if(v)stand(v[0],v[1],a.x,a.z)
      seconds(1)
      return {id,to:g.target,at:a.toArray().map(v=>+v.toFixed(2)),floor:w.floor(a.x,a.z),gate:[g.x,g.y,g.z,g.yaw],v,dist:v&&Math.hypot(v[0]-a.x,v[1]-a.z),bow:hoods().find(h=>h.name==='The tall one').bow,contact:t.children[1].visible}
    },id)
    console.log('tall',JSON.stringify(r))
    await shot('tall-'+id+'-0-waiting')
    if(id==='forest'){
      await ev(()=>{L.pulse(e.camera.position);seconds(.7)})
      console.log('tall after a pulse',JSON.stringify(await ev(()=>hoods().find(h=>h.name==='The tall one'))))
    }
    const left=await ev(()=>{
      const a=L.tall.position,c=e.camera,from=a.clone()
      // Walk up to it.
      for(let i=0;i<600&&Math.hypot(c.position.x-a.x,c.position.z-a.z)>6.8;i++){const dx=a.x-c.position.x,dz=a.z-c.position.z,d=Math.hypot(dx,dz);c.position.x+=dx/d*3.55/60;c.position.z+=dz/d*3.55/60;frames(1)}
      e.align();seconds(1.1)
      return +from.distanceTo(a).toFixed(2)
    })
    await shot('tall-'+id+'-1-leaving')
    await ev(()=>seconds(1))
    await shot('tall-'+id+'-2-in-the-arch')
    const gone=await ev(()=>{seconds(1.6);return {visible:L.tall.visible,opacity:L.tall.children[0].material.opacity}})
    console.log('tall left after',left,'m in 1.1 s; then',JSON.stringify(gone))
    await shot('tall-'+id+'-3-gone')
  }
}
if(want('gather')){
  await ev(()=>{go('disc',{turns:true,small:true});seconds(.5)})
  const cast=await ev(()=>hoods())
  console.log('disc cast',JSON.stringify(cast))
  await ev(()=>view(0,26,30,0,0,0,50))
  await shot('gather-0-before-above')
  // The visitor at the rim, looking over; the room below is out past the edge.
  const rim=await ev(()=>{
    const w=e.world
    const a=-2.2
    let r=0;while(!w.blocked(Math.sin(a)*(r+.25),w.floor(Math.sin(a)*(r+.25),Math.cos(a)*(r+.25))+1.67,Math.cos(a)*(r+.25))&&r<60)r+=.25
    const x=Math.sin(a)*(r-.6),z=Math.cos(a)*(r-.6)
    stand(x,z,Math.sin(a)*(r+6),Math.cos(a)*(r+6));e.camera.rotation.x=-.5;e.align()
    window.point=e.camera.position.clone().set(Math.sin(a)*(r+7),-9,Math.cos(a)*(r+7))
    seconds(.5)
    L.gather(window.point)
    return {r,x,z}
  })
  console.log('rim',JSON.stringify(rim))
  for(const [i,s] of [0,2,3,3,4].entries()){
    await ev(s=>{seconds(s);view(0,26,30,0,0,0,50)},s)
    await shot('gather-'+(i+1)+'-above')
  }
  console.log('gathered',JSON.stringify(await ev(()=>hoods().map(h=>({n:h.name,p:h.p,bow:h.bow,home:h.home,r:+Math.hypot(h.p[0],h.p[2]).toFixed(1),toPoint:+Math.hypot(h.p[0]-point.x,h.p[2]-point.z).toFixed(1),toVisitor:+Math.hypot(h.p[0]-e.camera.position.x,h.p[2]-e.camera.position.z).toFixed(1)})))))
  // The visitor turns round.
  await ev(()=>{const c=e.camera;c.rotation.set(-.08,c.rotation.y+2.2,0);e.align();seconds(.1)})
  await shot('gather-6-turn-left')
  await ev(()=>{const c=e.camera;c.rotation.set(-.08,c.rotation.y+1.9,0);e.align();seconds(.1)})
  await shot('gather-7-turn-right')
  await ev(()=>{const c=e.camera.position;view(c.x*.55,c.y+2.5,c.z*.55,point.x,-2,point.z,55)})
  await shot('gather-8-from-behind')
}
if(want('rooms')){
  // Every room where a hood turns: who stands there, who was brought, and the one, seen from where a visitor would stand.
  const {route,beatOf}=await ev(async()=>{const s=await import('/src/cord/script.ts');return {route:[...s.route],beatOf:s.beatOf}})
  const rows=[]
  for(const id of route.filter(id=>beatOf[id].turns)){
    const r=await ev(id=>{
      const t0=performance.now()
      go(id,{turns:true})
      const ms=performance.now()-t0,w=e.world,o=L.one
      const all=hoods(),ours=all.filter(h=>h.name==='Resident')
      const bad=ours.filter(h=>w.blocked(h.p[0],h.p[1]+1.67,h.p[2],true)&&false)
      let seen=false
      if(o){seen=face(o,5,.5)||face(o,3.5,.5)||face(o,7,.5);seconds(.3)}
      return {id,ms:Math.round(ms),natives:all.length-ours.length,brought:ours.map(h=>h.p.map(v=>+v.toFixed(1)).join(',')),one:o&&{p:o.position.toArray().map(v=>+v.toFixed(1)),name:o.name,
        fromDoor:+Math.hypot(o.position.x-w.start[0],o.position.z-w.start[2]).toFixed(1),walk:+ground.path(w.start[0],w.start[2],o.position.x,o.position.z)?.length},seen}
    },id)
    rows.push(r)
    console.log(JSON.stringify(r))
    await shot('room-'+id)
    if(r.brought.length){
      // And from above, to see where they were stood.
      await ev(()=>{const w=e.world,[l,r,b,f]=w.bounds,o=L.one.position,h=Math.min(60,Math.max(14,(r-l+f-b)*.3));view(o.x+h*.25,o.y+h,o.z+h*.5,o.x,o.y,o.z,60)})
      await shot('room-'+id+'-above')
    }
  }
  const again=await ev(async ids=>{const out={};for(const id of ids){go(id,{turns:true});out[id]=L.one?.position.toArray().map(v=>+v.toFixed(1)).join(',')}return out},rows.map(r=>r.id))
  const moved=rows.filter(r=>r.one&&again[r.id]!==r.one.p.join(','))
  console.log('the one is the same on a second visit in',rows.length-moved.length,'of',rows.length,'rooms',moved.map(r=>r.id).join(' '))
  console.log('rooms with nobody to turn:',rows.filter(r=>!r.one).map(r=>r.id).join(' ')||'none')
}
if(want('walkers')){
  // Those who walk a round of their own keep their heads down too, and their stride.
  for(const [id,x,z,tx,tz] of [['sanctum',3,24,0,0],['mall',0,10,6,-4],['spires',0,10,0,-10]]){
    await ev(([id,x,z,tx,tz])=>{
      go(id,{});seconds(2)
      const w=e.world,walker=w.actors.filter(a=>a.userData.walking&&a.visible).sort((a,b)=>a.position.distanceTo(e.camera.position)-b.position.distanceTo(e.camera.position))[0]
      const a=walker.position,yaw=walker.rotation.y+2.2
      view(a.x+Math.sin(yaw)*3.2,a.y+1.5,a.z+Math.cos(yaw)*3.2,a.x,a.y+1.2,a.z,45)
    },[id,x,z,tx,tz])
    await shot('walkers-'+id)
  }
}
if(want('fade')){
  // After staying, on the last day: nobody answers anything.
  const r=await ev(()=>{
    go('procession',{turns:true,small:true,tall:true,fade:1})
    const before=JSON.stringify(hoods()),c=e.camera
    const got=L.pulse(c.position)
    L.gather(c.position.clone().setY(0))
    const t=L.tall.position
    // Walk right up to the tall one.
    stand(t.x,t.z+4,t.x,t.z);seconds(3)
    const r=walkTo(L.one.position.x+2,L.one.position.z)
    L.lower(L.one,1);seconds(2)
    const after=hoods(),was=JSON.parse(before)
    return {pulse:got===undefined,tallStays:L.tall.visible&&Math.hypot(t.x-was.find(h=>h.name==='The tall one').p[0],t.z-was.find(h=>h.name==='The tall one').p[2])<.2,
      smallStays:Math.hypot(...['0','2'].map(i=>after.find(h=>h.name==='The small one').p[i]-was.find(h=>h.name==='The small one').p[i]))<.01,
      headsMoved:after.filter((h,i)=>h.name!=='The tall one'&&Math.abs(h.bow-was[i].bow)>.03||Math.abs(h.turn)>.01).length,
      bodiesMoved:after.filter((h,i)=>!h.name&&was[i].home&&Math.hypot(h.p[0]-was[i].p[0],h.p[2]-was[i].p[2])>.01).length}
  })
  console.log('fade 1',JSON.stringify(r))
  // Half way there: a pulse does half as much.
  const half=await ev(()=>{
    go('emerge',{fade:.5});stand(0,8,0,-6);seconds(1)
    const rest=Math.max(...hoods().map(h=>h.bow));L.pulse(e.camera.position);seconds(.75)
    return +(Math.max(...hoods().map(h=>h.bow))-rest).toFixed(3)
  })
  console.log('fade .5 dip',half)
}
if(want('detach')){
  // Leaving the story: the room is exactly as it was built.
  for(const id of ['procession','disc','pool','mall']){
    const r=await ev(id=>{
      e.load(id)
      const w=e.world,c=e.camera
      let t=0
      const tick=n=>{for(let i=0;i<n;i++)e.draw(t+=1/60,1/60)}
      tick(30)
      const snap=()=>({gaits:w.gaits.length,actors:w.actors.length,scene:w.scene.children.length,ticks:w.ticks.length,walls:w.walls.length,
        who:w.actors.map(a=>[a.position.x.toFixed(3),a.position.y.toFixed(3),a.position.z.toFixed(3),a.rotation.y.toFixed(3),!!a.userData.home,a.children[0].userData.motion.y.toFixed(2)].join()).join('|'),
        programs:e.renderer.info.programs.length,geometries:e.renderer.info.memory.geometries})
      // Free Explore stills the head of whoever is not being looked at; let everything settle first.
      w.presence.active=false;tick(120)
      const before=snap()
      L.attach(w,{turns:true,small:true,tall:true,fade:0})
      for(let i=0;i<90;i++){L.update(1/60,c.position);e.draw(t+=1/60,1/60)}
      L.pulse(c.position);L.gather(c.position.clone().setY(0))
      for(let i=0;i<240;i++){L.update(1/60,c.position);e.draw(t+=1/60,1/60)}
      const during=snap()
      L.detach()
      const gone=[L.one,L.small,L.tall].every(x=>x===undefined)
      // The scene-moved figures keep moving, so compare only who stands.
      tick(240)
      const after=snap()
      const same=k=>before[k]===after[k]
      const stood=s=>s.who.split('|').filter(x=>x.split(',')[4]==='true').join('|')
      return {id,gone,added:{gaits:during.gaits-before.gaits,actors:during.actors-before.actors,scene:during.scene-before.scene},
        restored:['gaits','actors','scene','ticks','walls','geometries'].filter(k=>!same(k)).join(' ')||'all counts',standingSame:stood(before)===stood(after),movedDuring:stood(before)!==stood(during),
        geometries:[before.geometries,during.geometries,after.geometries]}
    },id)
    console.log('detach',JSON.stringify(r))
  }
}
await b.close()
if(errors.length){console.log(errors.length+' errors');process.exit(1)}
