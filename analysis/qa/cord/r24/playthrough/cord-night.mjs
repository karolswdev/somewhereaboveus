// One continuous night of Silver Cord, played the way a person would: from an empty ticket through all 34 rooms in
// order, walking the gold with a real W key at walking pace, pulsing, answering, rising, slowing the hour, wading,
// riding, then the World Disc, the walk back along the cord and the black. Then a second ticket that stays, the
// three later days, and a new night begun after somebody stayed. A part of analysis/cord-run.mjs:
//   SKY_URL=http://localhost:5741 node analysis/cord-run.mjs night after
//   ROOMS=park,gorge   only those rooms (the ticket is jumped to each, the room is played, its stills are replaced)
//   FROM=valley        the continuous night from that room on (STOP=gorge ends it after that room)
//   node analysis/cord-run.mjs after      only the second ticket, the later days and the new night
//   node analysis/cord-run.mjs nopulse    a visitor who never finds the pulse
// Stills and night.json (what was measured at each beat) go to analysis/qa/cord/night/. A whole night empties that
// folder first. The stills are numbered in the order they were lived: room, then beat. One still to a pulse, taken
// when the ghost is fully through, and one of the one who turns, taken standing with it.
// Looking is steered from here (a headless page has no pointer lock); every step and every key is a real one.
import {mkdirSync,writeFileSync,existsSync,readFileSync,readdirSync,rmSync} from 'node:fs'

// OUT=name writes to analysis/qa/cord/<name>/ instead, so a look at a few rooms does not write over a whole night.
const dir='analysis/qa/cord/'+(process.env.OUT||'night')
/** How each question is answered tonight: one pulse, two, walked away from, or waited out. */
// (The Valley is too small to walk away in: its arch is seven metres from where the question is asked.)
const reply={window:1,cold:2,sky:2,laugh:1,off:'walk',next:'wait',hear:1,face:2,eaten:1}
// REPLY=off:2,hear:2 answers those otherwise (a number is that many pulses).
for(const kv of (process.env.REPLY||'').split(',').filter(Boolean)){const [k,v]=kv.split(':');reply[k]=isNaN(+v)?v:+v}
/** The one word given at the World Disc tonight. */
const name='anna'

export async function night({page,root,note,errors,parts}){
  mkdirSync(dir,{recursive:true})
  const only=process.env.ROOMS?.split(',').filter(Boolean),from=process.env.FROM
  // A whole night starts from an empty folder: nothing of an earlier one is left among its stills.
  if(parts.includes('night')&&!only&&!from)for(const f of readdirSync(dir))if(/\.(jpg|json)$/.test(f))rmSync(dir+'/'+f)
  const wait=ms=>page.waitForTimeout(ms)
  const ready=()=>page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled)
  const script=()=>page.evaluate(async()=>{const m=await import('/src/cord/script.ts');return {route:[...m.route],beats:m.beats}})
  const {route,beats}=await script()
  const beatOf=Object.fromEntries(beats.map(b=>[b.room,b]))
  const log=existsSync(dir+'/night.json')?JSON.parse(readFileSync(dir+'/night.json','utf8')):{}
  const write=()=>writeFileSync(dir+'/night.json',JSON.stringify(log,null,1))
  // What was put up since the last time, with where the small one was (cord-run.mjs logs it in the page).
  const flush=async()=>{try{const n=await page.evaluate(()=>window.__said?.splice(0)??[]);(log.said??=[]).push(...n)}catch{}
    try{const n=await page.evaluate(()=>window.__up?.splice(0)??[]);(log.up??=[]).push(...n)}catch{}
    try{const m=await page.evaluate(()=>{const m=window.__mon;if(!m)return null;const o={jumps:m.jumps.splice(0),pops:m.pops.splice(0),voice:m.voice.splice(0)};return o});if(m){for(const k of ['jumps','pops','voice'])(log[k]??=[]).push(...m[k])}}catch{}}
  const keep=async()=>{await flush();write()}
  let room='open',idx=0,n=0,row={}
  // A part of the night begins: whatever an earlier look at it left is taken away first.
  const start=(label,i)=>{
    room=label;idx=i;n=0
    const pre=`${String(i).padStart(2,'0')}-${label}-`
    for(const f of readdirSync(dir))if(f.startsWith(pre))rmSync(dir+'/'+f)
  }
  // Lean by default: only the stills marked as the room's own moment are written (FULL=1 writes every one).
  const shot=async(label,key=false)=>{
    if(!key&&!process.env.FULL)return null
    const file=`${String(idx).padStart(2,'0')}-${room}-${String(++n).padStart(2,'0')}-${label}.jpg`
    await page.screenshot({path:`${dir}/${file}`,quality:80})
    return file
  }
  const burst=async label=>{
    mkdirSync(dir+'/seq',{recursive:true})
    const file=`seq/${String(idx).padStart(2,'0')}-${room}-${label}.jpg`
    await page.screenshot({path:`${dir}/${file}`,quality:72});return file
  }
  // Everything that can be measured about the frame the visitor is looking at.
  const sense=()=>page.evaluate(()=>{
    const {story:s,engine:e}=audit,w=e.world,c=e.camera,p=c.position,V=p.constructor,L=s.listeners
    c.updateMatrixWorld();c.matrixWorldInverse.copy(c.matrixWorld).invert()
    const r1=v=>+v.toFixed(1),r2=v=>+v.toFixed(2)
    const frame=(a,h=0)=>{const q=new V(a.x,a.y+h,a.z),d=q.distanceTo(p);q.project(c);return {d:r1(d),sx:r2(q.x),sy:r2(q.y),inFrame:q.z<1&&Math.abs(q.x)<.96&&Math.abs(q.y)<.96}}
    const wall=(x,y,z)=>w.walls.some(([a,b,ww,d,lo,hi,round])=>y>=lo&&y<=hi&&(round?Math.hypot(x-a,z-b)<ww:Math.abs(x-a)<ww&&Math.abs(z-b)<d))
    const sight=(a,h)=>{for(let i=2;i<38;i++){const t=i/40;if(wall(p.x+(a.x-p.x)*t,p.y+(a.y+h-p.y)*t,p.z+(a.z-p.z)*t))return false}return true}
    const who=(a,h)=>a&&{...frame(a.position,h),pos:[r1(a.position.x),r1(a.position.y),r1(a.position.z)],sight:sight(a.position,h),inWall:wall(a.position.x,a.position.y+.5,a.position.z),
      lift:r2(a.position.y-w.floor(a.position.x,a.position.z)),gate:r1(Math.min(...w.gates.map(g=>Math.hypot(g.x-a.position.x,g.z-a.position.z)))),visible:a.visible}
    const vis=n=>{let o=1;for(let m=n;m&&m!==document.documentElement;m=m.parentElement){const cs=getComputedStyle(m);if(cs.display==='none'||cs.visibility==='hidden')return 0;o*=+cs.opacity}return o}
    const rect=n=>{const r=n.getBoundingClientRect();return [Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]}
    const words=[...document.querySelectorAll('#cord .line.on,#cord .ask.on,#cord .hint.on,#cord .counter.on,#cord .word.on')].map(n=>({k:n.className.replace(/ ?on/,''),t:n.textContent,r:rect(n),o:r2(vis(n))})).filter(x=>x.o>.05)
    const hud=[...document.querySelectorAll('header button,footer button,#destination,#tool,#playNotes,#stick,#whisper,.place,#reticle')]
      .filter(n=>vis(n)>.08&&n.getBoundingClientRect().width>0&&(n.id!=='destination'||n.textContent)).map(n=>({k:n.id||n.className||n.tagName,t:(n.textContent||'').trim().slice(0,40),r:rect(n),o:r2(vis(n))}))
    const over=[]
    for(const a of words)for(const b of hud){if(a.r[0]<b.r[2]&&b.r[0]<a.r[2]&&a.r[1]<b.r[3]&&b.r[1]<a.r[3])over.push(a.k+' × '+b.k)}
    const o=s.object,one=L.one,hood=L.chosen
    // Gold that could not be walked: a print whose place is inside something.
    const prints=s.ways?.gold,bad=prints?prints.spots.slice(0,prints.count).filter(([x,z])=>w.blocked(x,s.ways.ground.floor(x,z)+1.67,z)).length:0
    const clock=document.querySelector('#cord .counter.on time')
    return {room:w.id,at:s.data.at,stage:s.data.stage,age:r1(s.age),known:[...s.data.known],answers:{...s.data.answers},leaks:s.data.leaks.length,met:s.data.met.length,recalls:[...s.data.recalls],
      pos:[r1(p.x),r1(p.y),r1(p.z)],alt:r1(w.altitude),level:r2(s.strip.level),ghost:s.strip.ghosts.enabled,tear:r2(e.deck.film.u.torn.value),hiss:r2(e.deck.film.u.hiss.value),
      holding:s.holding,lasting:s.lasting,veiled:s.veiled,down:r1(s.down),phase:s.passage.phase,pulses:s.pulses,turned:s.turned,slow:r2(w.timeScale),
      rewind:r2(e.deck.film.u.rewind.value),expose:r2(e.deck.film.u.expose.value),gild:r2(e.deck.film.u.gild.value),
      small:who(L.small,.55),one:one&&{...who(one,1.4),yaw:r2(hood?.yaw??0),bow:r2(hood?.bow??0),since:r1(L.turned)},tall:who(L.tall,1.6),tallGone:r2(L.gone),
      object:o&&{...frame(o.pivot,.6),grown:o.grown,sight:sight(o.pivot,.6)},
      prints:prints?.count??0,badPrints:bad,line:s.ways?.line?.length??0,
      words:words.map(x=>x.k+': '+x.t+' @'+x.r.join(',')),hud:hud.map(x=>x.k+(x.t?' "'+x.t+'"':'')+' '+x.o),over,
      hour:clock?getComputedStyle(clock).visibility!=='hidden'&&!!clock.textContent:null,
      body:document.body.className,dest:document.getElementById('destination').textContent,heart:r2(s.heft),taut:r2(s.thread.taut),fade:r2(s.fade),ending:s.data.ending,word:s.data.word}
  })
  const said=()=>page.evaluate(()=>[...document.querySelectorAll('#cord .line.on,#cord .ask.on,#cord .hint.on')].map(n=>n.className.replace(/ ?on/,'')+': '+n.textContent))
  const face=(x,y,z)=>page.evaluate(([x,y,z])=>{
    const e=audit.engine,p=e.camera.position
    e.yaw=Math.atan2(p.x-x,p.z-z)
    if(y!==null)e.pitch=Math.max(-1.5,Math.min(1.5,Math.atan2(y-p.y,Math.hypot(x-p.x,z-p.z))))
  },[x,y,z])
  const where=who=>page.evaluate(who=>{
    const s=audit.story,a=who==='object'?s.object?.pivot:s.listeners[who]?.position
    return a?[a.x,a.y,a.z]:null
  },who)
  const faceWho=async(who,h=1)=>{const a=await where(who);if(a)await face(a[0],a[1]+h,a[2]);return !!a}
  // Along the gold, the way someone walking it looks.
  const ahead=(pitch=-.1)=>page.evaluate(pitch=>{
    const {story:s,engine:e}=audit,p=e.camera.position,line=s.ways?.line
    if(!line)return false
    let near=0,best=1e9
    line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}})
    const q=line[Math.min(line.length-1,near+6)]
    e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=pitch
    return true
  },pitch)
  const settle=async()=>{await page.waitForFunction(()=>!audit.target,null,{timeout:30000});await wait(500)}
  // Hold W and keep turning toward the gold a few steps ahead, at a walk, until the room changes.
  async function follow(until,seconds,every,crossing){
    await page.keyboard.down('KeyW')
    const from=Date.now()
    let done=false,last=null,stuck=0,told=false,crossed=false,backs=0,round=0
    while(!done&&Date.now()-from<seconds*1000){
      const r=await page.evaluate(([until,round])=>{
        const {story:s,engine:e}=audit,p=e.camera.position,line=s.ways?.line
        if(audit.target)return {moving:true}
        if(e.world.id===until)return {done:true}
        if(!line)return {none:true,pos:[p.x,p.z]}
        let near=0,best=Infinity
        line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}})
        const gate=e.world.gates.find(g=>g.target===until&&Math.abs(g.y-p.y+1.67)<3)??e.world.gates.find(g=>g.target===until),last=near>=line.length-3
        let q=last&&gate?gate:line[Math.min(line.length-1,near+2)]
        // Off the gold (having gone to stand with somebody): back to it by a way the floor allows.
        if(best>1.3||round){const way=s.ways.ground.path(p.x,p.z,q.x,q.z);if(way&&way.length>3)q=way[3]}
        e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.1
        return {pos:[p.x,p.z],left:line.length-near}
      },[until,Date.now()<round])
      done=!!r.done
      // In the arch itself, between two rooms.
      if(r.moving&&crossing&&!crossed){crossed=true;await crossing()}
      if(r.pos){
        if(last&&Math.hypot(r.pos[0]-last[0],r.pos[1]-last[1])<.03)stuck++
        else stuck=0
        last=r.pos
        // Round 24: walked into a post beside the gold, as anybody can be: a step back, and round it by a way the floor allows.
        if(stuck>9&&backs<6){
          backs++;stuck=0;note('  stepped back in',room,'at',r.pos.map(v=>v.toFixed(2)).join(','),'left',r.left);(log.backs??=[]).push({room,at:r.pos})
          await page.keyboard.up('KeyW');await page.keyboard.down('KeyS');await wait(450+150*backs);await page.keyboard.up('KeyS');await page.keyboard.down('KeyW');round=Date.now()+3500
        }
        if(stuck>45&&!told){told=true;note('  STUCK walking the gold in',room,'at',r.pos.map(v=>v.toFixed(1)).join(','),'left',r.left);note('   why',JSON.stringify(await page.evaluate(()=>{const {story:s,engine:e}=audit,p=e.camera.position,w=e.world,v=e.velocity;return {p:[p.x,p.y,p.z],v:[v.x,v.z],yaw:e.yaw,floor:w.floor(p.x,p.z),alt:w.altitude,fly:e.flight.active,ts:w.timeScale,drag:s.thread.drag,taut:s.thread.taut,paid:s.thread.paid,holding:s.holding,ahead:[.2,.5,.8].map(d=>{const x=p.x-Math.sin(e.yaw)*d,z=p.z-Math.cos(e.yaw)*d;return [w.blocked(x,p.y,z),w.floor(x,z)]}),dialog:!!document.querySelector('dialog[open]'),focus:document.activeElement?.id}})))}
        if(stuck>70)break
      }
      if(every&&!r.moving&&!done)await every((Date.now()-from)/1000)
      await wait(90)
    }
    await page.keyboard.up('KeyW')
    return done
  }
  // Walk up to a place along a line the floor allows.
  async function approach([x,,z],within=2.2,seconds=40){
    await page.keyboard.down('KeyW')
    const from=Date.now()
    let d=Infinity
    while(Date.now()-from<seconds*1000){
      d=await page.evaluate(([x,z])=>{
        const {story:s,engine:e}=audit,p=e.camera.position,way=s.ways?.ground.path(p.x,p.z,x,z),q=way?.[Math.min(way.length-1,3)]??{x,z}
        const far=Math.hypot(p.x-x,p.z-z),t=far<1.6||!way?{x,z}:q
        e.yaw=Math.atan2(p.x-t.x,p.z-t.z);e.pitch=-.12
        return far
      },[x,z])
      if(d<within)break
      await wait(90)
    }
    await page.keyboard.up('KeyW')
    return d
  }
  // Back onto the gold, at a point of it at least `dist` from a place.
  async function toGold(from,dist=0){
    const q=await page.evaluate(([from,dist])=>{
      const {story:s,engine:e}=audit,p=e.camera.position,line=s.ways?.line
      if(!line)return null
      let best=null,far=1e9
      for(const q of line){
        if(from&&Math.hypot(q.x-from[0],q.z-from[2])<dist)continue
        const d=Math.hypot(q.x-p.x,q.z-p.z)
        if(d<far){far=d;best=[q.x,q.y,q.z]}
      }
      return best
    },[from,dist])
    if(q)await approach(q,.8,30)
    return q
  }
  // The place on the gold the thing is best seen from: five to eight metres off, with no wall and nobody standing
  // between. Walked to along the gold, and never off it: nobody is sent anywhere to find a ghost.
  async function viewpoint(){
    const spot=await page.evaluate(()=>{
      const {story:s,engine:e}=audit,w=e.world,p=e.camera.position,line=s.ways?.line,o=s.object?.pivot
      if(!line||!o)return null
      const wall=(x,y,z)=>w.walls.some(([a,b,ww,d,lo,hi,round])=>y>=lo&&y<=hi&&(round?Math.hypot(x-a,z-b)<ww:Math.abs(x-a)<ww&&Math.abs(z-b)<d))
      const others=w.actors.filter(a=>a.visible&&a!==s.listeners.small).map(a=>a.position)
      let best=null,low=1e9
      line.slice(1,-5).forEach(q=>{
        const ey=s.ways.ground.floor(q.x,q.z)+1.67,d=Math.hypot(q.x-o.x,q.z-o.z)
        if(Math.abs(ey-p.y)>2.5)return
        let clear=true
        for(let i=2;i<38&&clear;i++){const t=i/40;if(wall(q.x+(o.x-q.x)*t,ey+(o.y+.6-ey)*t,q.z+(o.z-q.z)*t))clear=false}
        const bx=o.x-q.x,bz=o.z-q.z
        const between=others.filter(a=>{const ax=a.x-q.x,az=a.z-q.z,t=(ax*bx+az*bz)/(bx*bx+bz*bz);return t>.06&&t<.92&&Math.hypot(ax-bx*t,az-bz*t)<.8}).length
        const cost=(clear?0:100)+between*20+(d<5?(5-d)*8:d>8?(d-8)*3:0)+Math.hypot(q.x-p.x,q.z-p.z)*.12
        if(cost<low){low=cost;best={at:[q.x,q.y,q.z],d:+d.toFixed(1),clear,between,walk:+Math.hypot(q.x-p.x,q.z-p.z).toFixed(1)}}
      })
      return best
    })
    if(!spot)return null
    if(spot.walk>1)await approach(spot.at,.7,40)
    row.viewpoint=spot
    note('  seen from the gold',spot.d,'m off',spot.clear?'':'| A WALL IS BETWEEN',spot.between?`| ${spot.between} standing between`:'',`| walked ${spot.walk} m along it`)
    return spot
  }
  const pulse=()=>page.keyboard.press('KeyE')
  const untilWords=async(seconds,kind='')=>{
    for(let i=0;i<seconds*4;i++){
      const w=await said()
      if(w.some(x=>!kind||x.startsWith(kind)))return w
      await wait(250)
    }
    return []
  }
  // The small one is looked for, as anyone would who has been spoken to by it: turned to, and walked up to when it is
  // more than a few steps off. Until words of `kind` are up (or `done` holds), or `seconds` pass.
  const lookFor=async(seconds,kind='',near=4.2,done)=>{
    const from=Date.now()
    // Round 21 merged: first nothing is done to find it, for up to 10 s: the small one comes round by itself.
    while(Date.now()-from<Math.min(10,seconds*.5)*1000){
      const w=await said()
      if(done?await done():w.some(x=>!kind||x.startsWith(kind))){(log.unaided??=[]).push({room,kind,s:+((Date.now()-from)/1000).toFixed(1),helped:false});return w.length?w:['(done)']}
      await wait(250)
    }
    // Round 22: why it did not come, at the moment it is given up on.
    const why=await page.evaluate(()=>{const s=audit.story,L=s.listeners,a=L.small,p=s.e.camera.position,f=s.e.camera.getWorldDirection(new p.constructor())
      return a?{d:+Math.hypot(a.position.x-p.x,a.position.z-p.z).toFixed(2),dy:+(a.position.y-p.y).toFixed(2),framed:L.framed,shown:L.shown,faced:L.faced,doing:L.doing,due:L.due,
        spot:L.spot===undefined?'undef':L.spot===null?'null':[+L.spot.x.toFixed(1),+L.spot.y.toFixed(1)],speaking:L.speaking,stood:+(L.stood??0).toFixed(1),
        p:[+p.x.toFixed(1),+p.z.toFixed(1)],a:[+a.position.x.toFixed(1),+a.position.z.toFixed(1)],f:[+f.x.toFixed(2),+f.y.toFixed(2),+f.z.toFixed(2)],stage:s.data.stage,q:s.scene.q?.kind,ahead:(()=>{try{const v=L.ahead(p,a.position,true);return v?[+v.x.toFixed(1),+v.y.toFixed(1)]:null}catch(err){return String(err)}})(),retry:+(L.retry-L.clock).toFixed(1),shut:L.shut,wantsStood:L.stood}:null})
    note('  HELPED',room,kind,JSON.stringify(why))
    ;(log.unaided??=[]).push({room,kind,helped:true,why})
    while(Date.now()-from<seconds*1000){
      const w=await said()
      if(done?await done():w.some(x=>!kind||x.startsWith(kind)))return w.length?w:['(done)']
      const a=await where('small')
      if(a){
        const d=await page.evaluate(([x,,z])=>{const p=audit.engine.camera.position;return Math.hypot(p.x-x,p.z-z)},a)
        if(d>near)await approach(a,near-1.3,6)
        await faceWho('small',.55)
      }
      await wait(300)
    }
    return []
  }
  const untilQuiet=async(seconds=12)=>{for(let i=0;i<seconds*4&&(await said()).some(x=>x.startsWith('line'));i++)await wait(250)}
  const jump=async(at,id,known,answers,word)=>{
    const entered=await page.evaluate(()=>document.body.classList.contains('entered'))
    await page.evaluate(([at,id,entered,known,answers,word])=>{
      const s=audit.story
      Object.assign(s.data,{at,stage:0,answers,known},word?{word}:{})
      s.save()
      if(entered)audit.travel(id)
    },[at,id,entered,known,answers,word])
    if(!entered)await page.click('#story')
    await wait(600);await settle()
    if(await page.evaluate(()=>audit.engine.world.id)!==id){await page.evaluate(id=>audit.travel(id),id);await wait(400);await settle()}
  }
  const answersBefore=i=>Object.fromEntries(beats.slice(0,i).filter(b=>b.ask).map(b=>[b.ask.id,typeof reply[b.ask.id]==='number'?reply[b.ask.id]:0]))
  const title=()=>page.evaluate(()=>[document.querySelector('#story span').textContent,document.getElementById('storyHint').textContent,document.querySelector('.eyebrow em').textContent].join(' | '))

  // ------------------------------------------------------------------ the first minute
  async function opening(){
    start('open',0)
    await shot('title',true)
    const first=await title()
    note('title:',first)
    // Measured at every one of these; a still at the ones that differ.
    const t0=Date.now(),beatsAt=[.35,1.2,2.4,3.3,3.9,4.4,5,5.8,6.8,8,10,13],stills={1.2:'black-room-tone',5:'the-deck-takes-the-tape',5.8:'the-gold-blooms',8:'skymall-and-the-counter',13:'the-instruments-come-back'},keyed=[1.2,8]
    const seen=[]
    await page.click('#story')
    for(const t of beatsAt){
      await wait(Math.max(0,t0+t*1000-Date.now()))
      const s=await sense()
      const dark=await page.evaluate(()=>{const n=document.querySelector('#cord .dark');return n?+getComputedStyle(n).opacity:-1})
      seen.push({t,dark:+dark.toFixed(2),hud:s.hud,words:s.words,body:s.body})
      if(stills[t])await shot(stills[t],keyed.includes(t))
    }
    log.opening={title:first,seen}
    for(const f of seen)note('  open t='+f.t,'dark',f.dark,'hud',f.hud.length?f.hud.join('; '):'none','| words',f.words.join('; ')||'none')
    await keep()
  }

  // ------------------------------------------------------------------ one room, as the night plays it
  async function play(id,{first=false}={}){
    const i=route.indexOf(id),beat=beatOf[id],story=i>=7,began=Date.now()
    start(id,i+1)
    row=log[id]={n:i+1,act:beat.act,errorsBefore:errors.length}
    await settle()
    if(i>0&&id!=='maze'){
      // Turned round at once, as somebody might: the arch just come through, six frames over 1.5 s.
      const prev=route[i-1]
      await page.evaluate(prev=>{const e=audit.engine,w=e.world,p=e.camera.position,g=w.gates.find(g=>g.target===prev)??w.gates[0];if(g){e.yaw=Math.atan2(p.x-g.x,p.z-g.z);e.pitch=-.12}},prev)
      row.lookback=[]
      for(let k=0;k<6;k++){row.lookback.push({file:await burst('lookback-'+k),small:(await sense()).small});await wait(220)}
      await ahead()
    }else await wait(1400)
    row.arrive=await shot('arrive',!beat.ask&&!beat.line&&!['mall','disc','maze','procession'].includes(id))
    let s=await sense()
    Object.assign(row,{prints:s.prints,badPrints:s.badPrints,line:s.line,arrivedSmall:s.small,arrivedTall:s.tall,arrivedWords:s.words,arrivedHud:s.hud,arrivedOver:s.over,object:!!s.object})
    note(`${String(i+1).padStart(2,'0')} ${id}`,'| prints',s.prints,'bad',s.badPrints,'| small',s.small?`${s.small.d}m inFrame=${s.small.inFrame} gate=${s.small.gate} inWall=${s.small.inWall}`:'-',
      '| tall',s.tall?`${s.tall.d}m vis=${s.tall.visible}`:'-','| object',!!s.object,'| hud',s.hud.join('; ')||'none','| dest',JSON.stringify(s.dest))
    if(s.over.length)note('  OVERLAP on arrival:',s.over.join(', '))

    if(id==='mall'&&first){
      // Somebody is crossing the floor in the glass, and nobody is above to cast them.
      const glass=await page.evaluate(()=>{const a=audit.engine.world.actors.find(a=>!a.visible)?.position;return a?[a.x,a.y,a.z]:null})
      if(glass){await face(glass[0],.4,glass[2]);await wait(900);await shot('somebody-in-the-glass',true)}
      // Walk the gold a little, and turn round: the cord.
      await ahead();await page.keyboard.down('KeyW');await wait(3200);await page.keyboard.up('KeyW')
      await ahead(-.38);await wait(700);await shot('gold-underfoot')
      await page.evaluate(()=>{audit.engine.yaw+=Math.PI;audit.engine.pitch=-.32})
      await wait(1900);row.cord=await shot('turned-round-the-cord',true)
      s=await sense();row.cordKnown=s.known.includes('cord')
      note('  cord found by turning round:',row.cordKnown)
      await ahead()
    }
    if(id==='wardrobe'){
      // The last hanger of the right-hand rail is bare, and a pair of canvas shoes stands under it.
      const bare=await page.evaluate(()=>{const o=audit.engine.world.scene.children.find(o=>o.isMesh&&o.userData.motion&&Math.abs(o.scale.z-.86)<1e-3&&!o.visible);return o?[o.position.x,0,o.position.z]:null})
      row.bareHanger=!!bare
      if(bare){
        // Seen from the gold where it passes nearest: nobody is sent off it to find them.
        const by=await page.evaluate(([x,,z])=>{const l=audit.story.ways?.line;if(!l)return null;const q=l.reduce((b,q)=>Math.hypot(q.x-x,q.z-z)<Math.hypot(b.x-x,b.z-z)?q:b);return [q.x,q.y,q.z]},bare)
        if(by)await approach(by,.8,40)
        await face(bare[0],1.2,bare[2]);await wait(900);await shot('the-bare-hanger-and-the-shoes',true)
        s=await sense();note('  bare hanger at',bare.map(v=>v.toFixed(1)).join(','),'from',s.pos.join(','))
      }else note('  NO BARE HANGER IN THE VESTMENTS')
      await ahead()
    }
    if(id==='forest'){
      // On the lit edge of the boards, a cord somebody let go of: coiled, dull, its end across the gold.
      const by=await page.evaluate(()=>{const l=audit.story.ways?.line;if(!l)return null;const q=l.reduce((b,q)=>Math.hypot(q.x-.3,q.z-9.4)<Math.hypot(b.x-.3,b.z-9.4)?q:b);return [q.x,q.y,q.z]})
      if(by)await approach(by,.8,40)
      await face(1.1,-.6,7);await wait(900);row.shed=await shot('on-the-boards-a-cord-somebody-let-go',true)
      await ahead()
    }
    // The small one: has it come, and can it be seen from the door. Turned to only if it is not in the arriving picture.
    if(story&&s.small&&!s.small.inFrame&&id!=='disc'&&id!=='maze'){
      await wait(600)
      if(await faceWho('small',.55)){await wait(700);row.smallShot=await shot('the-small-one-turned-to');row.small=(await sense()).small}
      await ahead()
    }
    if(s.tall?.visible){await faceWho('tall',1.6);await wait(700);row.tallShot=await shot('the-tall-one-from-the-door',id==='arcade');row.tall=(await sense()).tall;await ahead()}
    // Its line.
    if(beat.stops){
      const f=await page.evaluate(()=>{const f=audit.engine.world.emitters.find(e=>e.kind==='falls');return f?[f.x,f.y,f.z]:null})
      if(f)await face(...f)
      // Still running after a while of looking: it stops at the visitor's first pulse here, not before.
      await wait(6000);await shot('falls-still-running-after-6s',true)
      note('  falls before any pulse: stopped',await page.evaluate(()=>audit.story.stops.stopped))
      await pulse()
      await page.waitForFunction(()=>audit.story.stops.stopped,null,{timeout:40000}).catch(()=>note('  FALLS DID NOT STOP'))
      await page.waitForFunction(()=>audit.story.stops.dry,null,{timeout:30000}).catch(()=>note('  FALLS NOT DRY'))
      await wait(600);await shot('falls-stopped-after-the-first-pulse')
    }
    if(beat.line&&id!=='disc'){
      const w=await lookFor(40,'line',id==='procession'?3.3:4.2)
      await wait(1500)
      row.lineShot=await shot('line',true);s=await sense()
      row.lineWords=s.words;row.lineOver=s.over;row.lineSmall=s.small
      note('  line:',w.join(' / ')||'NOT SAID','| small in frame',s.small?.inFrame,s.small?`${s.small.d}m`:'',s.over.length?'| OVERLAP '+s.over.join(', '):'')
      await untilQuiet()
    }
    if(id==='procession')await procession()
    else if(id==='disc')return disc()
    else if(id==='maze')return
    else if(id==='apex')await observatory()
    else if(id==='desert')await basin()
    else{
      if(beat.verb)await verb(beat)
      if(beat.after&&!beat.verb){
        // Said after the first pulse here: Vesper Falls. The falls are watched through it, and after it.
        const f=await page.evaluate(()=>{const f=audit.engine.world.emitters.find(e=>e.kind==='falls');return f?[f.x,f.y,f.z]:null})
        if(f)await face(...f)
        row.falls=[await falls('before')];await shot('falls-running-before-any-pulse',true)
        await through('first-pulse-the-bell-and-the-bicycle',true)
        row.falls.push(await falls('first pulse'))
      }
      if(beat.after&&!row.saidUp){
        const w=await lookFor(20,'line');await wait(1300)
        row.afterShot=await shot('after');s=await sense();row.afterSmall=s.small
        note('  after:',w.join(' / ')||'NOT SAID','| small in frame',s.small?.inFrame)
        await untilQuiet()
      }
      if(beat.ask)await question(beat.ask)
      if(beat.overlook)await overlook(beat.overlook)
      if(beat.pull?.verb==='look-up')await lookUp()
      if(beat.recall&&!row.recalled)await recall(beat.recall)
      if(beat.pull?.verb==='sit')await sit()
      // A pulse, from the gold, wherever the room's own business left the visitor.
      if(['ride','wade','notes'].includes(beat.verb)||beat.overlook||beat.pull)await toGold()
      // One pulse still a room: where the room's own gift was pulsed with (risen, the hour slowed), that was it.
      await pulses(beat,story,{still:!row.pulsed,key:!beat.ask&&!beat.recall&&!beat.overlook&&!beat.pull&&!beat.stops&&!['slow','veil','hold'].includes(beat.verb)})
      if(story&&beat.turns)await theOne()
    }
    row.seconds=Math.round((Date.now()-began)/1000)
    // On, along the gold.
    await onward(route[i+1])
  }

  async function procession(){
    // The first pulse turns a hood. The small one says: again. The second lets the older recording through.
    await ahead();await wait(1200)
    await pulse();await wait(700)
    let s=await sense()
    note('  first pulse: turned',s.turned,'level',s.level,'known',s.known.join(','))
    if(await faceWho('one',1.4)){await wait(900);row.firstPulse=await shot('first-pulse-a-hood-has-turned');row.firstOne=(await sense()).one}
    await ahead()
    const w=await lookFor(20,'line');await wait(1200)
    row.afterShot=await shot('again');s=await sense();row.afterSmall=s.small
    note('  after:',w.join(' / ')||'NOT SAID','| small in frame',s.small?.inFrame)
    await untilQuiet()
    await pulses(beatOf.procession,true)
    // Then it asks something the visitor can see for themselves, and waits for one pulse: that is how yes is learnt.
    const t=await lookFor(40,'ask')
    if(!t.length){note('  THE TEACHING QUESTION WAS NEVER ASKED');row.teach='never'}
    else{
      await wait(1400);await faceWho('small',.55);await wait(400)
      await pulse()
      // Nothing inside the 1.2 s window; then the warm tone and the dip.
      await wait(700);const inside=await sense()
      await wait(1500);row.teach=await shot('taught-can-you-see-the-gold-one-pulse-its-head-dips',true);s=await sense()
      note('  teach:',t.join(' / '),'| inside the window still asking',inside.words.some(x=>x.startsWith('ask')),'| after it',s.words.join(' / ')||'nothing said','| answers',JSON.stringify(s.answers))
      // Then something the visitor can see is not so. One pulse (a yes it cannot be): it answers it itself.
      const no=await lookFor(30,'ask')
      if(!no.some(x=>x.includes('raining'))){note('  THE NO WAS NEVER SHOWN');row.teachNo='never'}
      else{
        await wait(1300);await faceWho('small',.55);row.teachNoAsk=await shot('teach-no-is-it-raining-here',true)
        const answersBefore=JSON.stringify((await sense()).answers)
        await pulse()
        const yaw=()=>page.evaluate(()=>{const L=audit.story.listeners;return +L.child.yaw.toFixed(2)})
        const yaws=[]
        for(let k=0;k<26;k++){await wait(200);yaws.push(await yaw());if(k===10)row.teachNoTurn1=await shot('teach-no-it-answers-itself-turned-away-once',true);if(k===21)row.teachNoTurn2=await shot('teach-no-turned-away-again',true)}
        s=await sense()
        row.teachNo={asked:no,yaws,answersBefore,answersAfter:JSON.stringify(s.answers),stage:s.stage,words:s.words}
        note('  teach no:',no.join(' / '),'| one pulse | its head yaw over 5 s',yaws.join(','),'| answers unchanged',answersBefore===JSON.stringify(s.answers),'| stage',s.stage)
      }
      await ahead()
    }
    await theOne()
  }

  // An overlook: a high place off the gold, called to by one stray print and a chime. Walked to the print, flown up,
  // looked straight down until the floor thins onto the visitor's own room, far below.
  const looks={sanctum:{eye:[-9.6,9.26,23.9],print:[-2.5,27.6]},valley:{eye:[5,15.4,-1.6],print:[1.7,11.9],via:[[1.8,15.4,-1]]},spires:{eye:[-5.5,42.2,10.4],print:[-3.4,16.2]}}
  async function flyTo([x,y,z],near=1,seconds=30){
    if(!await page.evaluate(()=>audit.engine.flight.active))await page.keyboard.press('KeyL')
    const from=Date.now();let up=false,on=false,r
    while(Date.now()-from<seconds*1000){
      r=await page.evaluate(([x,y,z])=>{const e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-x,p.z-z);e.pitch=0
        return {dy:y-p.y,dh:Math.hypot(p.x-x,p.z-z)}},[x,y,z])
      const wantUp=r.dy>.25,wantOn=r.dh>near&&r.dy<1.6
      if(wantUp!==up){up=wantUp;await page.keyboard[up?'down':'up']('Space')}
      if(wantOn!==on){on=wantOn;await page.keyboard[on?'down':'up']('KeyW')}
      if(r.dh<=near&&Math.abs(r.dy)<1.2)break
      await wait(80)
    }
    if(up)await page.keyboard.up('Space');if(on)await page.keyboard.up('KeyW')
    return r
  }
  async function overlook(o){
    const at=looks[room]
    if(!at){note('  NO OVERLOOK KNOWN FOR',room);return}
    await approach([at.print[0],0,at.print[1]],1,40)
    await face(at.eye[0],at.eye[1],at.eye[2]);await wait(600);await shot('the-stray-print-and-the-high-place')
    // (Round the side of whatever stands between: the Valley's is the tall backing of the arch they came in by.)
    for(const v of at.via??[])await flyTo(v,.7,30)
    const r=await flyTo(at.eye,1.2,35)
    await page.keyboard.up('KeyW');await wait(600)
    await page.evaluate(()=>{audit.engine.pitch=-1.55})
    let open=0
    for(let k=0;k<40&&open<.9;k++){await wait(250);open=await page.evaluate(()=>audit.story.over?.open??0)}
    const said=o.line?await untilWords(8,'line'):[]
    await wait(o.line?1200:2500)
    row.overlook={stage:o.stage,dh:+r.dh.toFixed(1),dy:+r.dy.toFixed(1),open:+open.toFixed(2),said,
      near:await page.evaluate(()=>audit.story.over?.near),known:(await sense()).known.includes('below')}
    row.overShot=await shot(`overlook-${o.stage}-looking-straight-down-the-room-below`,true)
    note('  overlook stage',o.stage,'| up there',r.dh.toFixed(1),'m off,',r.dy.toFixed(1),'m under | open',open.toFixed(2),'| said',said.join(' / ')||'-')
    if(open<.5)note('  THE FLOOR DID NOT THIN AT THE OVERLOOK')
    await untilQuiet(8)
    // Looked away: it closes. Down again, back by the print.
    await page.evaluate(()=>{audit.engine.pitch=0});await wait(900)
    await flyTo([at.print[0],at.eye[1],at.print[1]],1.5,20)
    await page.keyboard.press('KeyL');await wait(5200)
  }
  // City Above Clouds: the gold ends mid-avenue. Look up long enough and the hour stops and every head lifts with yours.
  async function lookUp(){
    const end=await page.evaluate(()=>{const v=audit.story.pull.end;return v?[v.x,v.y,v.z]:null})
    if(!end){note('  THE GOLD DOES NOT END UNDER THE SKY');return}
    await approach(end,.8,40)
    const clock=()=>page.evaluate(()=>{const n=document.querySelector('#cord .counter');return n?[n.querySelector('time')?.textContent,+(+getComputedStyle(n).opacity).toFixed(2)].join(' @'):'-'})
    const c0=await clock()
    await page.evaluate(()=>{audit.engine.pitch=1.05})
    const said=await untilWords(12,'line');await wait(900)
    row.lookUpShot=await shot('looked-up-the-hour-stops',true)
    const held=await page.evaluate(()=>({holds:audit.story.pull.holds,sky:+audit.story.listeners.skyward.toFixed(2)})),c1=await clock()
    await untilQuiet(8)
    // Half down while they are still looking up: the heads, lifted.
    // Looked down again, they are caught still looking up for a moment.
    await page.evaluate(()=>{audit.engine.pitch=.02});await wait(450)
    row.headsShot=await shot('looked-down-their-heads-are-still-lifted',true)
    await page.evaluate(()=>{audit.engine.pitch=-.08});await wait(2200)
    const c2=await clock(),gold=await page.evaluate(()=>!audit.story.pull.end)
    row.lookUp={said,held,clock:[c0,c1,c2],relaid:gold}
    note('  looked up:',said.join(' / ')||'NOT SAID','| holds',held.holds,'sky',held.sky,'| counter',c0,'→',c1,'→',c2,'| gold on to the arch',gold)
  }
  // Ovoid Terrace: stand at a chair of the table laid for two and you sit.
  async function sit(){
    const seats=await page.evaluate(()=>audit.story.pull.seats.map(v=>[v.x,0,v.z]))
    if(!seats.length){note('  NO CHAIRS AT THE TERRACE');return}
    await approach(seats[0],.35,45)
    await face(seats[1][0],1.1,seats[1][2]);await wait(4200)
    // Round 24: a wait like any other, and counted with them. Sat, looking at the table as they were when they sat down, for up
    // to 14 s from reaching the chair, and nothing is done to find the small one. Only then is it turned to.
    const from=Date.now();let sitLine=await untilWords(9.8,'line'),helped=false
    if(!sitLine.length){helped=true;note('  HELPED terrace sit');await faceWho('small',.55);sitLine=await untilWords(10,'line')}
    ;(log.unaided??=[]).push({room,kind:'sit',s:+((Date.now()-from)/1000+4.2).toFixed(1),helped})
    await wait(700);row.sitLineShot=await shot('sat-its-line',true)
    note('  sat, its line:',sitLine.join(' / ')||'NOT SAID','after',((Date.now()-from)/1000+4.2).toFixed(1),'s at the chair')
    const sat=await page.evaluate(()=>({seat:+audit.engine.flight.seat.toFixed(2),y:+audit.engine.camera.position.y.toFixed(2),table:audit.story.object?.group?.visible,level:+audit.story.strip.level.toFixed(2)}))
    row.sitShot=await shot('sat-at-the-table-for-two',true)
    await page.keyboard.down('KeyS');await wait(400);await page.keyboard.up('KeyS');await wait(1200)
    const up=await page.evaluate(()=>+audit.engine.flight.seat.toFixed(2))
    row.sit={...sat,after:up}
    note('  sat:',JSON.stringify(sat),'| stood again, seat',up)
  }

  // A pulse, and the one moment of it that is kept: the ghost fully through, the tear gone over the top of the frame.
  async function through(label,key=true){
    await wait(300)
    await pulse()
    await wait(950)
    const file=await shot(label,key),s=await sense()
    row.pulse={shot:file,level:s.level,ghost:s.ghost,tear:s.tear,hiss:s.hiss,object:s.object,one:s.one,turned:s.turned}
    note('  '+label+':','level',s.level,'ghost pass',s.ghost,'object',s.object?`${s.object.d}m inFrame=${s.object.inFrame} sight=${s.object.sight}`:'none',
      '| the one',s.one?`${s.one.d}m inFrame=${s.one.inFrame} turned=${s.turned}`:'-')
    await wait(2700)
    const closed=await sense()
    if(closed.level>.05&&!closed.holding&&!closed.lasting)note('  NOT CLOSED 3.6 s after the pulse: level',closed.level)
    return s
  }
  async function pulses(beat,story,{still=true,key=true}={}){
    if(!story){
      // Act I: every hood only dips. Looked at the nearest of them, as anyone would who saw one move: on the visitor's
      // own floor, not up on a gallery.
      const near=await page.evaluate(()=>{const {story:s,engine:e}=audit,p=e.camera.position,L=s.listeners,y=e.world.floor(p.x,p.z)
        const h=L.hoods.filter(h=>h.hears&&h.actor.visible&&Math.abs(h.actor.position.y-y)<1.5).map(h=>h.actor.position).sort((a,b)=>a.distanceTo(p)-b.distanceTo(p))[0];return h&&h.distanceTo(p)<16?[h.x,h.y,h.z,+h.distanceTo(p).toFixed(1)]:null})
      if(near)await face(near[0],near[1]+1.2,near[2]);else await ahead()
      await wait(400)
      const before=await page.evaluate(()=>audit.story.listeners.hoods.filter(h=>h.hears).map(h=>h.bow))
      await pulse();await wait(620)
      row.pulse=await shot(near?'act1-pulse-the-hoods-dip':'act1-pulse-no-hood-near-enough-to-see');const s=await sense()
      const dipped=await page.evaluate(before=>audit.story.listeners.hoods.filter(h=>h.hears).filter((h,i)=>h.bow-before[i]>.04).length,before)
      row.act1={level:s.level,dipped,nearest:near?.[3]??null}
      note('  act I pulse: level',s.level,'hoods that dipped',dipped,'of',before.length,'| nearest',near?near[3]+'m':'none in sight')
      if(s.level>0)note('  ACT I PULSE LET SOMETHING THROUGH: level',s.level)
      await wait(1500);await ahead()
      return
    }
    await wait(500)
    if(!beat.leak){
      await ahead()
      // Where nobody grieves, the dream bends to the visitor instead: a gold bloom through the room's own lights.
      const s=await through(beat.wonder?'pulse-the-dream-bends-gold-nobody-turns':'pulse-nothing-comes-through',key)
      if(beat.wonder)note('  wonder: gild',s.gild,'| the one turned',s.turned)
      return
    }
    // Is the thing in the picture of somebody walking on along the gold? If not, it is turned to: the one still shows it.
    if(still)await viewpoint()
    await ahead();await wait(250)
    const s=await sense(),o=s.object,walker=!!o&&o.inFrame&&o.sight&&Math.abs(o.sx)<.8&&Math.abs(o.sy)<.8
    row.objectAlongGold=o?{d:o.d,sx:o.sx,sy:o.sy,inFrame:o.inFrame,sight:o.sight,walker}:null
    if(o&&!walker)await faceWho('object',.8)
    const label=!o?(room==='park'?'pulse-no-tear-no-ghost-only-the-sound':'pulse-sound-only'):walker?'pulse-ghost-through':'pulse-ghost-through-turned-to-it'
    if(o)note('  the thing, looking along the gold:',`${o.d}m at ${o.sx},${o.sy} inFrame=${o.inFrame} sight=${o.sight}`)
    if(still)await through(label,key)
    else{
      await pulse();await wait(950);const t=await sense();await wait(2700)
      note('  pulsed from the ground too, without a second still: level',t.level,'| the one turned',t.turned)
    }
  }
  // Go and stand with the one who turns. One still: beside it, with what it remembers held through.
  async function theOne(){
    const at=await where('one')
    if(!at){note('  NOBODY TURNS HERE');row.theOne='nobody';return}
    await faceWho('one',1.4);await wait(700)
    let s=await sense();row.one=s.one
    note('  the one who turns:',s.one?`${s.one.d}m yaw=${s.one.yaw} since=${s.one.since} sight=${s.one.sight} inFrame=${s.one.inFrame}`:'?','turned',s.turned)
    if(s.one&&s.one.d>60){note('  too far to walk to tonight');await shot('the-one-who-turns-too-far-to-reach');return}
    // Stood on the side of it away from what it remembers, a little to one side: the one near, the thing beyond it.
    const side=await page.evaluate(()=>{
      const {story:s,engine:e}=audit,p=e.camera.position,a=s.listeners.one.position,o=s.object?.pivot,g=s.ways.ground
      if(!o)return null
      const far=Math.hypot(a.x-o.x,a.z-o.z)
      if(far<.3||far>9)return null
      const ux=(a.x-o.x)/far,uz=(a.z-o.z)/far
      const places=[.5,-.5,.95,-.95,0].map(t=>[a.x+(ux*Math.cos(t)-uz*Math.sin(t))*2.5,0,a.z+(ux*Math.sin(t)+uz*Math.cos(t))*2.5])
        .filter(([x,,z])=>g.clear(x,z)&&g.reachable(x,z)&&Math.abs(g.floor(x,z)-g.floor(a.x,a.z))<.6)
        .sort((m,n)=>Math.hypot(m[0]-p.x,m[2]-p.z)-Math.hypot(n[0]-p.x,n[2]-p.z))
      return places[0]??null
    })
    let d=side?await approach(side,.5,45):await approach(at,2.3,45)
    d=await page.evaluate(()=>{const p=audit.engine.camera.position,a=audit.story.listeners.one.position;return Math.hypot(p.x-a.x,p.z-a.z)})
    if(d>2.75)d=await approach(at,2.3,30)
    if(d>2.8){note('  COULD NOT REACH THE ONE WHO TURNS: stopped',d.toFixed(1),'m short');row.reachOne=false;await faceWho('one',1.1);await shot('could-not-reach-the-one-who-turns');return}
    // Both in the picture if they stand near enough together: the one, and what it remembers.
    await page.evaluate(()=>{
      const {story:s,engine:e}=audit,p=e.camera.position,a=s.listeners.one.position,o=s.object?.pivot
      const ya=Math.atan2(p.x-a.x,p.z-a.z)
      let yaw=ya
      if(o){const yo=Math.atan2(p.x-o.x,p.z-o.z),gap=Math.atan2(Math.sin(yo-ya),Math.cos(yo-ya));if(Math.abs(gap)<1.25)yaw=ya+gap*.5}
      e.yaw=yaw;e.pitch=-.17
    })
    await wait(2800)
    row.standShot=await shot('standing-with-the-one-who-turns');s=await sense()
    row.stand={holding:s.holding,level:s.level,object:s.object,one:s.one}
    note('  standing with it: holding',s.holding,'level',s.level,'met',s.met,'| bow',s.one?.bow,'| object',s.object?`${s.object.d}m inFrame=${s.object.inFrame}`:'none')
    if(!s.holding)note('  NOT HELD beside the one who turns')
    await toGold(at,5.2);await wait(2600)
    s=await sense();row.released=!s.holding&&s.level<.05
    if(!row.released)note('  NOT RELEASED after walking away: holding',s.holding,'level',s.level,'| from the one',s.one?.d)
  }

  async function verb(beat){
    const v=beat.verb,story=row.n>7
    let s
    if(v==='rise'){
      await page.keyboard.press('KeyL');await page.keyboard.down('Space');await wait(2800);await page.keyboard.up('Space')
      await page.evaluate(()=>{audit.engine.pitch=-.62});await wait(600)
      s=await sense();row.alt=s.alt
      note('  rise: altitude',s.alt,'known',s.known.includes('rise'))
      if(story&&beat.leak){
        // What the small one has to say of an earlier room is said once they are up: heard out before anything else.
        if(beat.recall&&room!=='disc'){await recall(beat.recall,'risen-');row.recalled=true}
        // From the air the thing under the picture is the size of the room.
        if(!await faceWho('object',.6))await page.evaluate(()=>{audit.engine.pitch=-.7})
        await wait(300);await pulse();await wait(950)
        row.verbShot=await shot('risen-pulse-ghost-through-at-the-size-of-the-room',!beatOf[room].ask);s=await sense()
        row.risen={level:s.level,object:s.object};row.pulsed=true
        row.pulse={shot:row.verbShot,level:s.level,ghost:s.ghost,tear:s.tear,object:s.object,one:s.one,turned:s.turned}
        note('  pulse from the air: level',s.level,'object',s.object?`${s.object.d}m inFrame=${s.object.inFrame} grown=${s.object.grown}`:'none')
        if(s.object&&!s.object.grown)note('  NOT GROWN to the size of the room when pulsed from the air')
        await wait(2900)
      }else{
        row.verbShot=await shot('risen')
        // Round 23: what is said of being up there is said up there. Nothing is done to find it.
        if(beat.after){const w=await lookFor(20,'line');await wait(1300);row.afterShot=await shot('risen-after',true);note('  after, still up:',w.join(' / ')||'NOT SAID');row.saidUp=true;await untilQuiet()}
      }
      await page.keyboard.press('KeyL');await wait(3000)
    }else if(v==='slow'){
      await page.keyboard.press('KeyT');await wait(2400)
      s=await sense()
      note('  slow: timeScale',s.slow,'counter',s.words.filter(x=>x.startsWith('counter')).join(''))
      if(story&&beat.leak){
        await viewpoint()
        await faceWho('object',.8)
        await pulse();await wait(7000);row.verbShot=await shot('hour-slowed-pulse-ghost-through-and-still-held-after-7s',true);s=await sense()
        row.lasting={lasting:s.lasting,level:s.level,object:s.object};row.pulsed=true
        row.pulse={shot:row.verbShot,level:s.level,ghost:s.ghost,tear:s.tear,object:s.object,one:s.one,turned:s.turned}
        note('  a leak under a slowed hour lasts: lasting',s.lasting,'level',s.level,'object',s.object?`${s.object.d}m inFrame=${s.object.inFrame}`:'none')
        await page.keyboard.press('KeyT');await wait(3200);s=await sense()
        if(s.level>.05)note('  STILL THROUGH after the hour was let go: level',s.level)
      }else{row.verbShot=await shot('hour-slowed',true);await page.keyboard.press('KeyT');await wait(1200)}
    }else if(v==='wade'){
      const spot=await page.evaluate(()=>{
        const {story:s,engine:e}=audit,w=e.world,p=e.camera.position,[l,r,b,f]=w.bounds,g=s.ways.ground
        let best=null,far=1e9
        for(let x=l;x<=r;x+=.5)for(let z=b;z<=f;z+=.5){
          if(!w.presence.submerged(x,z)||!g.clear(x,z))continue
          const d=Math.hypot(x-p.x,z-p.z)
          if(d<far){far=d;best=[x,0,z]}
        }
        return best
      })
      if(!spot){note('  NO WATER TO WADE IN');return}
      // What the water does is short: it is listened for all the way in, and on through it for a few steps.
      const heard={wet:false,heeding:false,near:0}
      let wading=true
      const listen=(async()=>{while(wading){
        const h=await page.evaluate(()=>{const L=audit.story.listeners,w=audit.engine.world;return {wet:w.presence.wet,heeding:L.heeding>L.clock,near:L.hoods.filter(h=>h.hears&&Math.hypot(h.actor.position.x-L.heard.x,h.actor.position.z-L.heard.z)<L.carry).length}})
        heard.wet||=h.wet;if(h.heeding){heard.heeding=true;heard.near=Math.max(heard.near,h.near)}
        await wait(150)
      }})()
      await approach(spot,.5,50)
      await page.keyboard.down('KeyW');await wait(2200);await page.keyboard.up('KeyW')
      wading=false;await listen
      s=await sense()
      row.wade=heard
      note('  wade: wet',heard.wet,'hoods heeding',heard.heeding?heard.near:0)
      // Look at the nearest hood from the water.
      const near=await page.evaluate(()=>{const L=audit.story.listeners,p=audit.engine.camera.position;const h=L.hoods.filter(h=>h.hears&&h!==L.child).sort((a,b)=>a.actor.position.distanceTo(p)-b.actor.position.distanceTo(p))[0];return h?[h.actor.position.x,h.actor.position.y,h.actor.position.z]:null})
      if(near)await face(near[0],near[1]+1.3,near[2])
      await page.keyboard.down('KeyA');await wait(900);await page.keyboard.up('KeyA');await page.keyboard.down('KeyD');await wait(900);await page.keyboard.up('KeyD')
      row.verbShot=await shot('wading-the-hoods-turn-to-the-ripples')
    }else if(v==='ride')await ride()
    else if(v==='pop'){
      // Walk the gold until a bubble hangs within reach, look at it, and touch it.
      let popped=false
      for(let k=0;k<40&&!popped&&await page.evaluate(()=>audit.engine.world.id)===room;k++){
        const hit=await page.evaluate(()=>{
          const {engine:e}=audit,p=e.camera.position
          let best=null,far=3.3
          e.world.scene.traverse(o=>{
            if(!o.isMesh||!o.visible||o.geometry?.type!=='SphereGeometry'||!o.material?.transparent||!o.material.uniforms)return
            const d=o.position.distanceTo(p)-o.scale.x
            if(d<far&&o.scale.x>.12&&o.scale.x<1.5){far=d;best=[o.position.x,o.position.y,o.position.z]}
          })
          return best
        })
        if(hit){
          await face(...hit);await wait(350)
          await page.mouse.click(640,360);await wait(650)
          popped=await page.evaluate(()=>audit.story.scene.popped>0)
          if(popped){row.verbShot=await shot('a-bubble-burst');s=await sense();row.pop={level:s.level,object:s.object};await wait(1200)}
        }
        if(!popped){await ahead();await page.keyboard.down('KeyW');await wait(450);await page.keyboard.up('KeyW')}
      }
      row.popped=popped
      note('  pop:',popped?`a bubble burst, level ${row.pop?.level}`:'NO BUBBLE COULD BE BURST')
    }else if(v==='notes'){
      await approach([-5.7,0,9.9],.7,40)
      await face(-5.7,1.5,8.1);await wait(900)
      s=await sense()
      const near=await page.evaluate(()=>audit.engine.world.organ?.near())
      row.organ={near,dest:s.dest,notes:s.hud.filter(x=>x.startsWith('playNotes'))}
      note('  organ: near',near,'label',JSON.stringify(s.dest),'keys shown',row.organ.notes.length>0)
      await wait(2600);s=await sense();row.organ.stood=s.dest
      note('  organ: label after standing there',JSON.stringify(s.dest),s.over.length?'| OVERLAP '+s.over.join(', '):'')
      await shot('at-the-organ-stood')
      for(const key of ['Digit1','Digit3','Digit5']){await page.keyboard.press(key);await wait(700)}
      await wait(300);s=await sense()
      note('  notes played',await page.evaluate(()=>audit.story.scene.notes),'turned',s.turned)
    }else if(v==='veil'){
      await shot('the-water-from-outside')
      await approach([4.6,0,-9.1],.6,50);await wait(900)
      // Whoever goes behind a fall turns round to look out through it.
      await page.evaluate(()=>{const e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-4.6,p.z-0);e.pitch=-.04});await wait(2600)
      row.verbShot=await shot('behind-the-water-looking-out-it-holds',true);s=await sense();row.veil={veiled:s.veiled,level:s.level,object:s.object}
      note('  behind the water: veiled',s.veiled,'level',s.level,'object',s.object?`${s.object.d}m inFrame=${s.object.inFrame}`:'none')
      await wait(4000);s=await sense();row.veil.after4s=s.level
      await toGold();await wait(2200)
      s=await sense();if(s.veiled||s.level>.05)note('  STILL VEILED after walking out: level',s.level)
    }else if(v==='hold'){
      // Nothing is pressed and nothing is steered: whoever just stands and looks is given it.
      await viewpoint()
      await faceWho('object',.8)
      let came=-1
      for(let k=0;k<70&&came<0;k++){await wait(200);if(await page.evaluate(()=>audit.story.strip.level>.45))came=k*.2}
      await wait(350)
      row.verbShot=await shot('held-still-it-came-through-by-itself',true);s=await sense();row.hold={level:s.level,ghost:s.ghost,after:came,object:s.object}
      note('  held still: came through after',came<0?'NEVER':came.toFixed(1)+' s','level',s.level,'ghost pass',s.ghost,'object',s.object?`${s.object.d}m inFrame=${s.object.inFrame}`:'none')
      await wait(3800)
    }
  }

  async function ride(){
    let s
    if(room==='park'){
      // The coaster's platform. Nothing names it: whoever walks up and stops finds out what the control does.
      await approach([-11.2,0,3.4],.9,60);await wait(600)
      s=await sense();const can=await page.evaluate(()=>audit.engine.world.rides.canBoard())
      row.station={can,dest:s.dest,age:s.age}
      await wait(3400);s=await sense();row.station.destAfterStanding=s.dest
      note('  platform: can board',can,'label on arriving',JSON.stringify(row.station.dest),'after standing 3 s',JSON.stringify(s.dest))
      await shot('at-the-platform-stood')
      await pulse();await wait(11000);await shot('riding-the-car-drops',true)
      s=await sense();const heed=await page.evaluate(()=>{const L=audit.story.listeners;return L.heeding>L.clock})
      await page.waitForFunction(()=>!audit.engine.world.rides.active,null,{timeout:60000}).catch(()=>note('  RIDE DID NOT END'))
      await wait(1500);row.verbShot=await shot('after-the-ride');s=await sense()
      row.ride={known:s.known.includes('ride'),heed}
      note('  ride: learnt',row.ride.known,'hoods followed it',heed,'| set down at',s.pos.join(','),'can board again',await page.evaluate(()=>audit.engine.world.rides.canBoard()))
    }else{
      // Neon Spires: the slide runs from where the visitor comes in.
      await face(0,41.4,10);await page.keyboard.down('KeyW')
      for(let k=0;k<40;k++){if(await page.evaluate(()=>audit.engine.world.rides.chute?.crest))break;await wait(100)}
      await page.keyboard.up('KeyW');await wait(500)
      s=await sense();const crest=await page.evaluate(()=>!!audit.engine.world.rides.chute?.crest)
      row.station={can:crest,dest:s.dest}
      await wait(3200);s=await sense();row.station.destAfterStanding=s.dest
      note('  crest:',crest,'label',JSON.stringify(row.station.dest),'after standing',JSON.stringify(s.dest))
      await shot('at-the-crest-stood')
      await pulse();await wait(4500);await shot('riding')
      await page.waitForFunction(()=>!audit.engine.world.rides.active,null,{timeout:40000}).catch(()=>note('  RIDE DID NOT END'))
      await wait(1500);row.verbShot=await shot('after-the-slide');s=await sense()
      note('  slide: ended at',s.pos.join(','),'small',s.small?`${s.small.d}m`:'-','prints lead on',s.prints)
      // The way back up.
      const lift=await approach([0,0,-23.2],4.2,60)
      s=await sense();row.lift={d:+lift.toFixed(1),dest:s.dest}
      await wait(3200);s=await sense();note('  lift: within',lift.toFixed(1),'label',JSON.stringify(row.lift.dest),'after standing',JSON.stringify(s.dest))
      await shot('at-the-lift-stood')
      await pulse();await wait(700);await settle();await wait(1500)
      await shot('back-at-the-top');s=await sense()
      note('  back up: at',s.pos.join(','),'small',s.small?`${s.small.d}m`:'-')
    }
  }

  // The A-Frame Observatory: the tall one stands at the gap in the glass, and this once it can be walked right up to.
  async function observatory(){
    const at=await where('tall')
    if(!at){note('  NO TALL ONE IN THE OBSERVATORY');row.tallStays='absent';await pulses(beatOf.apex,true);return}
    const d=await approach(at,2.5,60)
    await face(at[0],at[1]+2.1,at[2]);await wait(1500)
    let s=await sense()
    row.upTo={d:+d.toFixed(1),visible:s.tall?.visible,gone:s.tallGone}
    await shot('walked-right-up-to-the-tall-one')
    note('  walked up to it: within',d.toFixed(1),'m | still there',s.tall?.visible,'gone',s.tallGone)
    const pose=()=>page.evaluate(()=>{const a=audit.story.listeners.tall,m=a.children[0].userData.motion;return [a.rotation.y,m.x,m.y].map(v=>+v.toFixed(2))})
    const before=await pose()
    // Beside it, a pulse: the one ghost it answers to. Its lamp comes through at its feet, switched on.
    await pulse();await wait(300)
    // A step back, so that the lamp and the whole of it are in the picture.
    await page.keyboard.down('KeyS');await wait(1100);await page.keyboard.up('KeyS')
    await face(at[0],at[1]+1.1,at[2]);await wait(900)
    row.pulse=await shot('pulse-beside-it-its-lamp-comes-through',true);s=await sense()
    const lamp=await page.evaluate(()=>!!audit.engine.world.scene.getObjectByName('The lamp left on'))
    const lit=s
    const said=await untilWords(16,'line');await wait(1000)
    await face(at[0],at[1]+1.6,at[2]);await wait(300)
    row.lampLine=await shot('it-left-the-lamp-on',true)
    const after=await pose();s=await sense()
    note('  pulse beside it: level',lit.level,'lamp built',lamp,'| its pose before',before.join(','),'after',after.join(','),'| said',said.join(' / ')||'NOT SAID','| known',s.known.includes('lamp'))
    await untilQuiet(8);await wait(6000)
    // A second time beside it: only the tear.
    await pulse();await wait(500);const torn=await sense()
    row.dead={tear:torn.tear,hiss:torn.hiss,level:torn.level,before,after,visible:s.tall?.visible,lamp,said}
    note('  pulse again: tear',torn.tear,'level',torn.level)
    await toGold()
  }
  // The Ochre Basin: one figure walks a spiral and does not turn to any pulse. Nothing answers.
  async function basin(){
    const w=await page.evaluate(()=>{const a=audit.engine.world.actors.find(a=>a.userData.walking&&a!==audit.story.listeners.small);return a?[a.position.x,a.position.y,a.position.z]:null})
    if(w){await face(w[0],w[1]+1.2,w[2]);await wait(900)}
    row.spiral=!!w
    const before=await page.evaluate(()=>audit.story.listeners.hoods.map(h=>+h.bow.toFixed(3)))
    await through('pulse-the-one-on-the-spiral-nothing-answers')
    const after=await page.evaluate(()=>audit.story.listeners.hoods.map(h=>+h.bow.toFixed(3)))
    row.moved=before.filter((b,i)=>Math.abs(b-after[i])>.04).length
    note('  basin: somebody on the spiral',!!w,'| hoods that moved for the pulse',row.moved)
  }

  // Vesper Falls: nothing of the water may be taken away. No tap in any shader, the spray at its own strength.
  const falls=label=>page.evaluate(label=>{let taps=0;const spray=[];audit.engine.world.scene.traverse(o=>{const u=o.material?.uniforms;if(!u)return
    if(u.cordTap)taps++
    if(u.tm&&u.tint&&u.strength&&u.bloom&&!u.openings)spray.push(+u.strength.value.toFixed(3))
    else if(u.radius&&u.tm&&u.energy)spray.push(+u.energy.value.toFixed(3))})
    return {label,taps,spray,stopped:audit.story.stops.stopped,pulses:audit.story.pulses}},label)
  async function question(ask){
    // It waits for the small one to be near, and for the room's own business to be over.
    let w=await lookFor(90,'ask')
    if(!w.length){note('  QUESTION NEVER ASKED:',ask.q);row.ask='never';return}
    await wait(1700)
    row.askShot=await shot('asked',true);let s=await sense()
    row.askWords=s.words;row.askOver=s.over;row.askSmall=s.small;row.askAge=s.age
    note('  asked:',w.join(' / '),'at age',s.age,'| small',s.small?`${s.small.d}m inFrame=${s.small.inFrame} sight=${s.small.sight}`:'-',s.over.length?'| OVERLAP '+s.over.join(', '):'')
    if(s.small&&!s.small.inFrame)note('  THE SMALL ONE IS NOT IN THE PICTURE WHEN IT ASKS')
    const how=reply[ask.id]
    if(how===1){await pulse()}
    else if(how===2){await pulse();await wait(650);await pulse()}
    else if(how==='walk'){
      // Walked away from, without a word: on along the gold until it is out of earshot, or failing that off across
      // the room to whoever is standing furthest.
      const from=await page.evaluate(()=>{const q=audit.story.scene.q?.at;return q?[q.x,q.y,q.z]:null})
      const on=from&&await toGold(from,12.5)
      const far=!on&&await page.evaluate(()=>{
        const {story:s,engine:e}=audit,p=e.camera.position,d=a=>Math.hypot(a.position.x-p.x,a.position.z-p.z)
        const all=e.world.actors.filter(a=>a.visible&&a!==s.listeners.small&&a!==s.listeners.tall&&s.ways.ground.reachable(a.position.x,a.position.z)).sort((a,b)=>d(b)-d(a))
        return all[0]?[all[0].position.x,0,all[0].position.z]:null
      })
      if(far){
        const going=approach(far,2,45)
        for(let k=0;k<225&&await page.evaluate(()=>audit.story.scene.asking);k++)await wait(200)
        await going
      }
    }
    else{await ahead();await page.waitForFunction(()=>!audit.story.scene.asking,null,{timeout:90000}).catch(()=>{})}
    w=how==='walk'?await untilWords(8,'line'):await lookFor(14,'line');await wait(1400)
    row.replyShot=await shot(how==='walk'?'reply-walked-away':how==='wait'?'reply-waited-out':how===1?'reply-to-one-pulse-yes':'reply-to-two-pulses-no',true);s=await sense()
    row.reply={how,said:w,answer:s.answers[ask.id],level:s.level,over:s.over,small:s.small}
    note('  answered',how,'→',s.answers[ask.id],'| reply:',w.join(' / ')||'NOT SAID','| small in frame',s.small?.inFrame,'| level',s.level)
    await untilQuiet()
  }
  async function recall(r,pre=''){
    if(!(await lookFor(30,'',4.2,()=>page.evaluate(()=>audit.story.album.showing))).length)note('  RECALL DID NOT PLAY')
    await wait(3200)
    row.recallShot=await shot(pre+'recall-of-'+r.room,true);const s=await sense()
    const has=await page.evaluate(room=>audit.story.album.has(room),r.room)
    row.recall={words:s.words,still:has,over:s.over,small:s.small}
    note('  recall of',r.room,'| still kept',has,'| words',s.words.filter(x=>x.startsWith('line')).join(' / ')||'NOT SAID','| small in frame',s.small?.inFrame)
    await wait(9500)
  }
  async function onward(next){
    if(!next)return
    let took=false,went=false
    // A third of the way along what is left of it, at a walk: sooner in a room whose arch is only steps off.
    const left=await page.evaluate(()=>{const {story:s,engine:e}=audit,p=e.camera.position,l=s.ways?.line;if(!l)return 12
      let near=0,best=1e9,m=0;l.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}})
      for(let i=near;i<l.length-1;i++)m+=Math.hypot(l[i+1].x-l[i].x,l[i+1].z-l[i].z);return m})
    const at=Math.max(.9,Math.min(3.2,.33*left/3.55))
    const ok=await follow(next,170,async t=>{
      if(!took&&t>at){took=true;await page.evaluate(()=>{audit.engine.pitch=-.3});row.goldShot=await shot('walking-the-gold');const s=await sense();row.walkSmall=s.small
        // Walking on along the gold while looking back along it (S, turned round): the cord behind, near then far.
        await page.keyboard.up('KeyW');await page.evaluate(()=>{audit.engine.yaw+=Math.PI;audit.engine.pitch=-.55});await page.keyboard.down('KeyS')
        row.cordBack=[]
        for(let k=0;k<6;k++){if(k===3)await page.evaluate(()=>{audit.engine.pitch=-.14});await wait(160);row.cordBack.push(await burst('cord-behind-'+(k<3?'near':'far')+'-'+k))}
        await page.keyboard.up('KeyS');await page.evaluate(()=>{audit.engine.yaw-=Math.PI;audit.engine.pitch=-.1});await page.keyboard.down('KeyW')}
      // The tall one has always just turned away.
      if(!went&&row.arrivedTall&&room!=='apex'&&await page.evaluate(()=>audit.story.listeners.gone>.3)){
        went=true
        // Seen going already, from the door, and out in its arch by now: there is nothing left to take a still of.
        if(!await page.evaluate(()=>!!audit.story.listeners.tall?.visible)){row.tallWent={gone:'before'};note('  the tall one had already gone out')}
        else{
          await faceWho('tall',1.6);row.tallGoing=await shot('the-tall-one-going');const s=await sense()
          row.tallWent={d:s.tall?.d,gone:s.tallGone};note('  the tall one goes: from',s.tall?.d,'m')
        }
      }
    })
    if(!ok){
      row.reached=false
      await shot('did-not-reach-the-arch');const s=await sense()
      note('  DID NOT REACH',next,'from',room,'at',s.pos.join(','))
      await page.evaluate(id=>audit.travel(id),next);await wait(400)
    }else row.reached=true
    if(row.arrivedTall&&room!=='apex'&&!went)note('  THE TALL ONE WAS NOT SEEN GOING')
    row.errors=errors.slice(row.errorsBefore)
    await keep()
  }

  // ------------------------------------------------------------------ the World Disc
  async function disc(){
    let s
    const aim=()=>page.evaluate(()=>{const c=audit.story.under.aim,e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-c.x,p.z-c.z);e.pitch=Math.atan2(c.y-p.y,Math.hypot(c.x-p.x,c.z-p.z))})
    // The gold leads to the edge.
    let took=false
    await follow('never',70,async t=>{
      if(!took&&t>3){took=true;await page.evaluate(()=>{audit.engine.pitch=-.3});await shot('gold-to-the-edge')}
      if(await page.evaluate(()=>{const {story:s,engine:e}=audit,l=s.ways?.line,p=e.camera.position,q=l?.[l.length-1];return !q||Math.hypot(q.x-p.x,q.z-p.z)<.35}))await page.keyboard.up('KeyW')
    })
    await wait(600)
    // One warm star under the horizon, before it is looked at properly.
    await page.evaluate(()=>{const c=audit.story.under.aim,e=audit.engine,p=e.camera.position;e.yaw=Math.atan2(p.x-c.x,p.z-c.z);e.pitch=-.12})
    await wait(500);await shot('at-the-edge-a-light-under-the-horizon')
    await aim();await wait(1600);await shot('looking-down-it-comes-up');s=await sense();note('  looked down: down',s.down,'altitude',s.alt)
    // Round 22: why the room below did or did not come up.
    note('  edge:',JSON.stringify(await page.evaluate(()=>{const s=audit.story,u=s.under,p=audit.engine.camera.position;return {p:[+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2)],seen:u?.seen(p),gaze:s.gaze,small:s.listeners.small&&[+s.listeners.small.position.x.toFixed(1),+s.listeners.small.position.z.toFixed(1)]}})))
    await wait(7800);await aim();row.verbShot=await shot('the-room-below',true);s=await sense()
    row.below={down:s.down,alt:s.alt,small:s.small}
    await page.evaluate(()=>{audit.engine.yaw+=.9;audit.engine.pitch=-.35});await wait(700);await shot('those-who-came-to-the-edge-left',true)
    await page.evaluate(()=>{audit.engine.yaw-=1.8});await wait(700);await shot('those-who-came-to-the-edge-right')
    await aim()
    const w=await untilWords(30,'ask');await wait(1800)
    row.askShot=await shot('who-is-down-there',true);s=await sense()
    row.askWords=s.words;row.askOver=s.over;row.askSmall=s.small
    note('  asked:',w.join(' / ')||'NEVER ASKED','| small',s.small?`${s.small.d}m inFrame=${s.small.inFrame}`:'-',s.over.length?'| OVERLAP '+s.over.join(', '):'')
    await page.keyboard.type(name,{delay:150});await wait(600);await shot('the-word-typed')
    await page.keyboard.press('Enter')
    await untilWords(8,'line');await wait(1500)
    row.replyShot=await shot('keep-it');s=await sense()
    note('  word:',s.word,'stage',s.stage,'| said:',s.words.filter(x=>x.startsWith('line')).join(' / '))
    await untilQuiet()
    // A pulse given at the edge goes all the way down, and the screen answers a moment late.
    await aim();await pulse();await wait(1700);await shot('pulse-at-the-edge-the-screen-answers')
    await wait(2000)
    // Away from the edge: it sinks into the dark, the hoods stay.
    await page.evaluate(()=>{audit.engine.yaw+=Math.PI;audit.engine.pitch=-.05})
    await wait(900)
    await page.keyboard.down('KeyW');await wait(3200);await page.keyboard.up('KeyW');await wait(2500)
    s=await sense();row.left={down:s.down,alt:s.alt,prints:s.prints,line:s.line}
    note('  walked away: down',s.down,'altitude',s.alt,'| gold leads on:',s.line,'points')
    await page.evaluate(()=>{audit.engine.yaw+=Math.PI;audit.engine.pitch=-.1});await wait(700);await shot('walked-away-they-stay-at-the-edge')
    await ahead(-.3);await wait(600);await shot('the-gold-leads-on')
    row.seconds=0
    await onward('maze')
  }

  // ------------------------------------------------------------------ the last passage: home
  async function home(){
    start('maze',34);row=log.maze={n:34,act:5,errorsBefore:errors.length}
    await settle();await wait(1600)
    row.arrive=await shot('arrive');let s=await sense()
    note('34 maze | phase',s.phase,'| small',s.small?`${s.small.d}m inFrame=${s.small.inFrame}`:'-','| gild',s.gild,'| hud',s.hud.join('; ')||'none')
    // Standing still is neutral.
    await wait(5000);s=await sense()
    note('  stood still five seconds: phase',s.phase,'rewind',s.rewind,'gild',s.gild)
    await ahead();await page.keyboard.down('KeyW');await wait(2600);await page.keyboard.up('KeyW')
    await wait(500);await shot('the-gold-arch-ahead');s=await sense();note('  toward the arch: gild',s.gild,'heart',s.heart,'taut',s.taut)
    // Turn round. The cord.
    const back=(pitch=-.2)=>page.evaluate(pitch=>{const s=audit.story,e=audit.engine,v=s.thread.home(new e.camera.position.constructor());if(s.passage.phase==='open'){e.yaw=Math.atan2(-v.x,-v.z);e.pitch=pitch}},pitch)
    await back(-.24);await wait(900);await shot('turned-round-the-cord',true)
    await page.keyboard.down('KeyW')
    const t0=Date.now()
    let spoke='',since=0,taken=false,bars=false,k=0
    row.saidBack=[]
    // Round 24, stream H: the stills kept at the questions, and every frame of the walk: where the small one is and faces.
    mkdirSync(dir+'/moments',{recursive:true})
    for(const [k,d] of await page.evaluate(()=>[...audit.story.album.moments].map(([k,c])=>[k,c.toDataURL('image/jpeg',.85)])))writeFileSync(`${dir}/moments/${k}.jpg`,Buffer.from(d.split(',')[1],'base64'))
    await page.evaluate(()=>{const log=window.__walk=[],w=x=>Math.atan2(Math.sin(x),Math.cos(x));const f=()=>{const s=audit.story,P=s.passage;if(P.phase!=='open')return;requestAnimationFrame(f)
      const L=s.listeners,a=L.small?.position,c=s.e.camera,p=c.position,g=L.flight;if(!a)return
      const at=Math.atan2(p.x-a.x,p.z-a.z),q=h=>{const q=p.clone().set(a.x,a.y+h,a.z).project(c);return [+q.x.toFixed(2),+q.y.toFixed(2)]}
      log.push({effort:+P.effort.toFixed(2),said:P.said,hush:+P.hush.toFixed(2),late:+P.late.toFixed(2),framed:L.framed,off:+w(at-g.yaw-g.ahead).toFixed(2),body:+w(at-g.yaw).toFixed(2),d:+Math.hypot(a.x-p.x,a.z-p.z).toFixed(2),hood:q(1.33),hem:q(0)})};requestAnimationFrame(f)})
    for(let i=0;i<520;i++){
      await wait(240);await back()
      const q=await page.evaluate(()=>({phase:audit.story.passage.phase,effort:audit.story.passage.effort,line:[...document.querySelectorAll('#cord .line.on')].map(n=>n.textContent)[0]??''}))
      if(q.phase!=='open')break
      if(q.line!==spoke){spoke=q.line;since=Date.now();taken=false}
      // Each answer, once it is fully up; and once, the walk between two of them.
      if(spoke&&!taken&&Date.now()-since>1500){
        taken=true;s=await sense()
        const file=await shot(`said-back-${++k}-at-${String(Math.round(q.effort)).padStart(2,'0')}s`,k<3)
        row.saidBack.push({file,line:spoke,effort:+q.effort.toFixed(1),rewind:s.rewind,expose:s.expose,small:s.small,over:s.over})
        note('  said back',Math.round(q.effort)+'s:',spoke,'| rewind',s.rewind,'expose',s.expose,'| small in frame',s.small?.inFrame,s.small?`${s.small.d}m`:'',s.over.length?'| OVERLAP '+s.over.join(', '):'')
      }
      if(!spoke&&!bars&&q.effort>20&&Date.now()-since>2600){bars=true;s=await sense();await shot('walking-back-the-tape-running-back');note('  between two answers: rewind',s.rewind,'expose',s.expose)}
    }
    const walk=await page.evaluate(()=>window.__walk);writeFileSync(dir+'/walk.json',JSON.stringify(walk))
    row.lines=[...new Set(walk.filter(r=>r.hush>0).map(r=>r.said))].map(k=>{const h=walk.filter(r=>r.said===k&&r.hush>0);return {k,effort:h[0].effort,late:walk.filter(r=>r.said===k-1).at(-1)?.late,frames:h.length,framed:h.filter(r=>r.framed).length,worstHead:Math.max(...h.map(r=>Math.abs(r.off))),worstBody:Math.max(...h.map(r=>Math.abs(r.body))),near:Math.min(...h.map(r=>r.d)),far:Math.max(...h.map(r=>r.d))}})
    note('  the lines, every frame of the 4.4 s:',JSON.stringify(row.lines))
    row.walkedBack=Math.round((Date.now()-t0)/1000)
    note('  the cord takes over after',row.walkedBack,'s of walking')
    // Drawn out backward through the arch: eight seconds. One still for each thing in it: turned round (1.45 s) with the
    // small one left at the sill and nothing over it yet (until 1.85 s), each of the four rooms at the height of its
    // exposure, and the tape running off.
    row.drawn=[]
    const beatsOut=[[1.7,'turned-round-the-small-one-left-at-the-sill'],[2.6,'terrace-over-the-maze'],[4.05,'evapopark'],[5.3,'processional-way'],[6.6,'skymall'],[7.45,'the-tape-running-off']]
    for(let i=0,k=0;i<400&&k<beatsOut.length;i++){
      const q=await page.evaluate(()=>{const s=audit.story,u=s.e.deck.film.u;return {phase:s.passage.phase,t:s.passage.t,rewind:+u.rewind.value.toFixed(2),expose:+u.expose.value.toFixed(2),
        line:[...document.querySelectorAll('#cord .line.on')].map(n=>n.textContent)[0]??'',counter:!!document.querySelector('#cord .counter.on'),room:s.e.world.id}})
      if(q.phase!=='home')break
      if(q.t>=beatsOut[k][0]){
        const file=await shot(`drawn-out-${beatsOut[k][1]}`,[0,1,5].includes(k))
        row.drawn.push({file,...q})
        note('  drawn out',q.t.toFixed(1)+'s',beatsOut[k][1],'| rewind',q.rewind,'expose',q.expose,'counter',q.counter,'|',q.line)
        k++
      }
      await wait(40)
    }
    await page.keyboard.up('KeyW')
    await wait(4200);await shot('black-the-time',true)
    await wait(5400);await shot('black-get-up',true)
    await wait(6000);await shot('black-the-word',true)
    const woke=await page.evaluate(()=>[...document.querySelectorAll('#cord .wake>*')].map(n=>n.textContent).join(' / '))
    s=await sense();row.woke=woke;row.ending=s.ending
    note('  woke:',woke,'| ending',s.ending,'| address',page.url().replace(root,''))
    await wait(2800)
    row.saidBackCount=row.saidBack.length;note('  said back',row.saidBack.length,'lines (three at most)')
    await flush()
    // Round 23: stream L's run was not returned to the title here. What the last black's own clock says at each press.
    const at=()=>page.evaluate(()=>({rest:+(audit.story.passage.rest??-1).toFixed(2),phase:audit.story.passage.phase,entered:document.body.classList.contains('entered')})).catch(()=>null)
    row.presses=[]
    for(let k=0;k<8;k++){
      const b=await at();const nav=page.waitForNavigation({timeout:3000}).then(()=>true).catch(()=>false)
      await page.keyboard.press('Enter');const went=await nav;row.presses.push({...b,went})
      if(went)break
    }
    note('  the title again: presses',JSON.stringify(row.presses));if(!row.presses.at(-1).went)note('  NO RELOAD AFTER THE BLACK')
    await ready();await wait(1300)
    await shot('title-after-returning',true)
    row.titleAfter=await title()
    note('  title after returning:',row.titleAfter)
    // A visit on a cord that holds: blue prints lead out.
    await page.click('#story');await wait(1500);await settle();await wait(2600)
    await ahead();await page.keyboard.down('KeyW');await wait(2800);await page.keyboard.up('KeyW')
    await ahead(-.4);await wait(1500);await shot('after-returning-blue-prints-beside-the-gold',true);s=await sense()
    note('  after returning:',s.room,'ending',s.ending,'heft',s.heart,'small',!!s.small,'hud',s.hud.join('; ')||'none','dest',JSON.stringify(s.dest))
    row.errors=errors.slice(row.errorsBefore);await keep()
  }

  // ------------------------------------------------------------------ a second ticket, which stays; and the days after
  const all=['cord','pulse','rise','slow','ride','notes','turn','strip']
  const startOver=async label=>{
    await page.evaluate(()=>document.getElementById('atlasButton').click());await wait(600)
    await page.click('#atlasTicket');await wait(700)
    await page.locator('#pages button',{hasText:/start over/i}).first().click();await wait(400)
    await shot(label)
    await page.locator('#pages .confirm button').first().click()
  }
  async function after(){
    start('second-ticket',35);row=log.stay={errorsBefore:errors.length}
    let s
    if(await page.evaluate(()=>!document.body.classList.contains('entered'))){await page.click('#story');await wait(1500);await settle()}
    // Start over, from the ticket.
    await startOver('ticket-start-over')
    await wait(10700);await settle();await shot('second-night-skymall')
    s=await sense();note('35 a second ticket | at',s.at,'ending',s.ending,'known',s.known.join(',')||'none')
    // Tonight is not played again room by room: the ticket is carried to the maze with the same answers and the same word.
    await jump(33,'maze',all,answersBefore(34),name)
    await wait(2200);await shot('maze-arrive');s=await sense();note('  maze: phase',s.phase,'word',s.word)
    // On, toward the gold arch, holding the key the whole way: the visitor is brought to rest at the small one's line,
    // and its word for them comes up. Held on for four seconds more, nothing happens. Let go, and a fresh step: staying.
    const probe=()=>page.evaluate(()=>{const s=audit.story,e=audit.engine,w=e.world,g=w.gates.find(g=>g.target===w.next),p=e.camera.position,a=s.listeners.small?.position,P=s.passage
      return {room:w.id,d:g?+Math.hypot(p.x-g.x,p.z-g.z).toFixed(2):-1,halt:+P.halt.toFixed(2),clock:+P.clock.toFixed(2),read:+P.read.toFixed(2),push:+P.push.toFixed(2),freed:P.freed,
        ending:s.data.ending??'',line:[...document.querySelectorAll('#cord .line.on')].map(n=>n.textContent)[0]??'',small:a?+Math.hypot(a.x-p.x,a.z-p.z).toFixed(2):null,
        fetched:s.listeners.fetched,v:+Math.hypot(e.velocity.x,e.velocity.z).toFixed(2)}})
    const steer=()=>page.evaluate(()=>{const {story:s,engine:e}=audit,w=e.world,p=e.camera.position,line=s.ways?.line,g=w.gates.find(g=>g.target===w.next)
      let q=g
      if(line){let near=0,best=1e9;line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}});if(near<line.length-3)q=line[Math.min(line.length-1,near+2)]}
      if(q){e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.1}})
    row.approach=[]
    await page.keyboard.down('KeyW')
    let q,haltAt=0,far=false
    for(let i=0;i<900;i++){
      await steer();q=await probe();row.approach.push(q)
      if(!far&&q.d>0&&q.d<15){far=true;s=await sense();await shot('the-gold-arch-ahead');note('  the arch ahead at',q.d,'m: gild',s.gild,'heart',s.heart)}
      if(q.halt>=0&&!haltAt)haltAt=Date.now()
      if(haltAt&&Date.now()-haltAt>4500)break
      if(q.room!=='maze'||q.ending)break
      await wait(80)
    }
    const held=row.approach.filter(x=>x.halt>=0)
    row.halted={at:held[0]?.d,least:Math.min(...held.map(x=>x.d)),last:held[held.length-1]?.d,heldFor:held.length?+(held[held.length-1].clock-held[0].clock).toFixed(1):0,ending:q.ending,name:held.map(x=>x.line).find(Boolean)}
    note('  brought to rest: halted at',row.halted.at,'m from the arch | nearest while holding on',row.halted.least,'| after',row.halted.heldFor,'s still',row.halted.last,'| stayed?',q.ending||'no','| word',row.halted.name)
    s=await sense();row.named={small:s.small,gild:s.gild,taut:s.taut,over:s.over,words:s.words}
    await shot('held-at-the-line-its-word-for-them',true)
    // Let go of the key once the word has been read, then a fresh step toward the arch.
    await page.keyboard.up('KeyW')
    for(let i=0;i<120;i++){await steer();q=await probe();if(q.read>=0&&q.clock-q.read>1.1)break;await wait(80)}
    row.readAt=q
    const pressed=Date.now()
    await page.keyboard.down('KeyW')
    for(let i=0;i<60;i++){await steer();q=await probe();if(q.ending==='stayed')break;await wait(60)}
    await page.keyboard.up('KeyW')
    row.fresh={seconds:+((Date.now()-pressed)/1000).toFixed(2),ending:q.ending,d:q.d}
    note('  a fresh step: stayed after',row.fresh.seconds,'s, at',q.d,'m from the arch')
    // Turned round by the story to see it take up the cord.
    row.holding=[]
    let shotHold=false,shotDark=false,heldAt=0
    for(let i=0;i<220&&q.room==='maze';i++){
      q=await probe();row.holding.push(q)
      if(!shotHold&&q.line.startsWith('let me hold')){
        heldAt=Date.now()
        await wait(900);q=await probe();s=await sense()
        row.held={said:q.line,small:q.small,fetched:q.fetched,d:q.d,frame:s.small}
        await shot('turned-round-it-holds-the-cord-once',true);shotHold=true
        note('  "let me hold it once." with the small one',q.small,'m away | fetched',q.fetched,'| in frame',s.small?.inFrame)
      }
      if(shotHold&&!shotDark&&Date.now()-heldAt>5400){await shot('the-cord-gone-dark-in-its-hands',true);shotDark=true}
      await wait(100)
    }
    if(!shotHold)note('  NOBODY HELD THE CORD AT THE ARCH')
    const walked=await page.waitForFunction(()=>audit.engine.world.id==='mall',null,{timeout:30000}).then(()=>true).catch(()=>false)
    await settle();await wait(2600);row.stayed=await shot('inside-the-skymall-the-tall-one',true);s=await sense()
    note(walked?'  walked through the gold arch':'  DID NOT REACH THE ARCH','| ending',s.ending,'gild',s.gild,'heft',s.heart,'small',!!s.small,'tall',s.tall?`${s.tall.d}m inFrame=${s.tall.inFrame}`:'-','| sink',await page.evaluate(()=>audit.engine.flight.sink),'| counter',s.words.filter(x=>x.startsWith('counter')).join(''))
    row.inside={ending:s.ending,gild:s.gild,tall:s.tall,small:!!s.small}
    // Behind them the arch is a wall.
    const here=s.pos
    await page.evaluate(()=>{audit.engine.yaw+=Math.PI;audit.engine.pitch=.02});await wait(1500);await shot('looked-back-the-arch-is-a-wall',true)
    await page.keyboard.down('KeyW');await wait(2600);await page.keyboard.up('KeyW');await wait(600)
    s=await sense();row.wall={from:here,to:s.pos,room:s.room}
    await shot('walked-into-the-wall');note('  walked at the wall: from',here.join(','),'to',s.pos.join(','),'still in',s.room)
    // The tall one, a little way in: it does not turn, and does not leave.
    const tall=await where('tall')
    if(tall){
      const d=await approach(tall,2.4,40)
      await face(tall[0],tall[1]+2.4,tall[2]);await wait(1300);await shot('beside-the-tall-one-it-does-not-turn');s=await sense()
      note('  beside the tall one: within',d.toFixed(1),'m | still there',s.tall?.visible,'gone',s.tallGone)
    }else note('  NO TALL ONE INSIDE THE WALL')
    // As high as they like.
    await page.keyboard.press('KeyL');await page.keyboard.down('Space');await wait(5200);await page.keyboard.up('Space')
    await page.evaluate(()=>{audit.engine.pitch=-.5});await wait(600);await shot('risen-as-high-as-you-like');s=await sense();const rose=s.alt
    await wait(4000);s=await sense();note('  risen to',rose,'| four seconds later, still at',s.alt)
    row.rise=[rose,s.alt]
    await page.keyboard.press('KeyL');await wait(3500)
    row.errors=errors.slice(row.errorsBefore);await keep()

    // The same pulse in the same room, on the day of staying and on each of the three later days.
    start('later-days',36);row=log.days={errorsBefore:errors.length,days:[]}
    await page.evaluate(()=>{const b=audit.story.below;audit.leaked=[];const leak=b.leak.bind(b);b.leak=(kind,seconds,gain,...rest)=>{audit.leaked.push([kind,+(gain??1).toFixed(2)]);return leak(kind,seconds,gain,...rest)}})
    for(let day=0;day<=3;day++){
      if(day)await page.evaluate(day=>{const d=new Date();d.setDate(d.getDate()+day);globalThis.__cordToday=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');audit.story.open()},day)
      await page.evaluate(()=>audit.travel('procession'));await wait(500);await settle();await wait(1500)
      s=await sense()
      const arrived={small:!!s.small,one:!!s.one,object:!!s.object,gild:s.gild,fade:s.fade,counter:s.words.filter(x=>x.startsWith('counter')).join(''),hour:s.hour}
      if(day===3)await shot('day-3-procession-arrive-the-counter-has-no-hour',true)
      await faceWho('object',.7)||await ahead()
      await page.evaluate(()=>{audit.leaked.length=0})
      await pulse();await wait(300);const torn=await sense()
      // Day 2 has only the tear, which is gone in half a second; the others are kept at the moment a ghost would be through.
      if(day>=2)await shot(day===2?'day-2-pulse-only-the-tear':'day-3-pulse-nothing-at-all')
      await wait(650);s=await sense()
      if(day<2)await shot(day?'day-1-pulse-ghost-through-without-its-sound':'day-0-pulse-ghost-through',day===0)
      const sound=await page.evaluate(()=>audit.leaked.slice())
      const d={day,...arrived,tear:torn.tear,level:s.level,ghost:s.ghost,sound,turned:s.turned}
      row.days.push(d)
      note('  day',day,JSON.stringify(d))
      await wait(2800)
    }
    row.errors=errors.slice(row.errorsBefore);await keep()

    // Start over: a new night, with one more hood in the Skymall that does not turn.
    start('new-night',37);row=log.newNight={errorsBefore:errors.length}
    await page.evaluate(()=>{delete globalThis.__cordToday})
    await startOver('ticket-start-over-after-staying')
    await wait(11500);await settle();await wait(1200)
    await shot('a-new-night-skymall',true);s=await sense()
    const deaf=await page.evaluate(()=>{const a=audit.engine.world.actors.find(a=>a.userData.deaf);return a?[a.position.x,a.position.y,a.position.z,a.rotation.y,audit.story.ways?.off(a.position.x,a.position.z)??null]:null})
    note('37 a new night: at',s.at,'ending',s.ending,'| one more hood',JSON.stringify(deaf?.map(v=>+(+v).toFixed(2))),'| small',!!s.small,'| counter',s.words.filter(x=>x.startsWith('counter')).join(''))
    row.pale=deaf
    if(deaf){
      await approach(deaf,3.4,50);await face(deaf[0],deaf[1]+1.2,deaf[2]);await wait(900);await shot('the-one-who-stayed-taller-head-up',true)
      const pose=()=>page.evaluate(()=>{const a=audit.engine.world.actors.find(a=>a.userData.deaf),m=a.children[0].userData.motion;return [a.rotation.y,m.x,m.y].map(v=>+v.toFixed(2))})
      const before=await pose()
      await pulse();await wait(1500);const then=await pose()
      row.paleDeaf={before,after:then}
      note('  a pulse beside it: pose before',before.join(','),'after',then.join(','))
      // On past it along the gold, and a look back: its head is down.
      await ahead();await page.keyboard.down('KeyW');await wait(2300);await page.keyboard.up('KeyW')
      await face(deaf[0],deaf[1]+1.2,deaf[2]);await wait(1100);await shot('looked-back-at-it-its-head-is-down')
    }else note('  NO HOOD LEFT BEHIND IN THE SKYMALL')
    row.errors=errors.slice(row.errorsBefore);await keep()
  }

  // ------------------------------------------------------------------ a visitor who never finds the pulse
  async function nopulse(){
    start('nopulse',40);row=log.nopulse={errorsBefore:errors.length}
    await jump(6,'wardrobe',[],{})
    await wait(2000)
    await follow('procession',120);await settle();await wait(1500)
    let s=await sense();note('40 never pulses | procession, known',s.known.join(',')||'none')
    const w=await untilWords(16,'line');await wait(1200);await shot('line');note('  line:',w.join(' / '))
    const t0=Date.now()
    let hinted=0
    for(let k=0;k<26&&!hinted;k++){await wait(2000);s=await sense();if(s.words.some(x=>x.startsWith('hint')))hinted=(Date.now()-t0)/1000}
    await wait(3800);await shot('waited');s=await sense()
    row.hintAfter=hinted;row.hintWords=s.words
    note('  stood and waited: the letter came after',hinted?hinted.toFixed(0)+' s':'NEVER','|',s.words.join(' / '))
    // Suppose they walk on without ever pressing it.
    await follow('curtain',150);await settle();await wait(1500)
    const q=await untilWords(40,'ask');await wait(1500);await shot('first-question');s=await sense()
    note('  star drapes:',q.join(' / ')||'not asked','| hint',s.words.filter(x=>x.startsWith('hint')).join('')||'none')
    let again=0
    const t1=Date.now()
    for(let k=0;k<45&&!again;k++){await wait(1000);s=await sense();if(s.words.some(x=>x.startsWith('hint')))again=(Date.now()-t1)/1000}
    await wait(3600);await shot('first-question-waited');s=await sense()
    row.hintAtQuestion=again
    note('  with the question standing, the letter came after',again?again.toFixed(0)+' s':'NEVER','|',s.words.join(' / '),s.over.length?'| OVERLAP '+s.over.join(', '):'')
    await pulse();await wait(2600);await shot('first-pulse-ever');s=await sense()
    note('  then they press it:',s.words.join(' / '),'| answers',JSON.stringify(s.answers),'known',s.known.join(','))
    row.errors=errors.slice(row.errorsBefore);await keep()
  }

  // ------------------------------------------------------------------ run
  const known=i=>['cord','pulse',...(i>2?['rise']:[]),...(i>5?['slow']:[]),...(i>7?['turn','strip']:[]),...(i>9?['notes']:[]),...(i>20?['ride']:[])]
  // One room that fails is said so and left: the night goes on from the next.
  const room1=async(id,options)=>{
    try{await play(id,options)}
    catch(err){
      note('  HARNESS FAILED in',id,':',String(err?.message??err).split('\n')[0])
      await page.keyboard.up('KeyW').catch(()=>{})
      await shot('harness-failed-here').catch(()=>{})
      row.failed=String(err?.message??err).split('\n')[0];await keep()
      const next=route[route.indexOf(id)+1]
      if(next&&await page.evaluate(()=>audit.engine.world.id)===id){await page.evaluate(id=>audit.travel(id),next);await wait(400)}
    }
  }
  if(parts.includes('night')){
    if(only){
      for(const id of only){
        const i=route.indexOf(id)
        await jump(i,id,known(i),answersBefore(i),i>32?name:undefined)
        if(id==='maze')await home()
        else await room1(id)
      }
    }else{
      let i=from?route.indexOf(from):0
      if(!from)await opening()
      else await jump(i,from,known(i),answersBefore(i),i>32?name:undefined)
      for(;i<route.length-1;i++){
        await room1(route[i],{first:!from&&i===0})
        if(route[i]===process.env.STOP){await keep();return}
      }
      await home()
    }
  }
  if(parts.includes('after'))await after()
  if(parts.includes('nopulse'))await nopulse()
  await keep()
}
