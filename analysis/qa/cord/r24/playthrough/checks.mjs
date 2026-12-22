// Round 24, stream L: r23's focused checks again, and two more. PARTS=hidden,own,far,fresh,home,backoff,bars
//  far:    the visitor steps back to 4.05 m during the first turn, in the first twelve seconds (the limit is 3.8): turned again.
//  EARLY=1 (home): the visitor steps off for home the moment the word has cleared.
//  hidden: the teach-no's first turn is looked away from: it is turned again, and no is kept only after two seen whole.
//  own:    shown the no, the visitor gives it back with two pulses: kept at once.
//  fresh:  the first meeting is had, then another ticket is put in its place in the same session: a first meeting again.
//  backoff: the visitor backs away to 4 m once the first meeting's line is pending: it comes to them and says it.
//  bars:   six places let alone that cover everything: a still visitor is answered all the same.
//  home:   at the line in the maze, after the word: how long its face is along the way home.
//   SKY_URL=http://localhost:5962 PARTS=hidden node analysis/qa/cord/r24/playthrough/checks.mjs
import {open,ticket} from '../../r21/A/lib.mjs'
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
const dir='analysis/qa/cord/r24/playthrough/checks',parts=(process.env.PARTS||'hidden,own,fresh,backoff,bars,home').split(',')
const file=dir+'/checks.json',out=existsSync(file)?JSON.parse(readFileSync(file)):{}
for(const part of parts){
  const {browser,page,errors,route,shot,wait}=await open(dir+'/'+part,{width:1280,height:720}),row=out[part]={}
  const words=()=>page.evaluate(()=>[...document.querySelectorAll('#cord .line.on,#cord .ask.on')].map(n=>n.textContent).join('|'))
  const until=async(re,s=40)=>{for(let i=0;i<s*5;i++){const w=await words();if(re.test(w))return true;await wait(200)}return false}
  const at=()=>page.evaluate(()=>{const s=audit.story,L=s.listeners,a=L.small?.position,p=audit.engine.camera.position,f=v=>+v.toFixed(2);return {age:f(s.age),clock:f(s.clock),first:L.first,met:L.met,known:[...s.data.known],d3:a?f(Math.hypot(a.x-p.x,a.y-p.y+1.67,a.z-p.z)):null,framed:L.framed,doing:L.doing,demo:s.scene.demo&&{...s.scene.demo}}})
  const enter=async(id,data)=>{await ticket(page,route.indexOf(id),0);await page.evaluate(d=>{const s=audit.story;Object.assign(s.data,d);s.save()},data);await page.click('#story');await page.waitForFunction(id=>audit.engine.world.id===id&&!audit.target&&audit.story.listeners.present,id,{timeout:60000})}
  if(part==='hidden'||part==='own'||part==='far'){
    await enter('procession',{stage:2,known:['pulse','cord','strip','turn','met','yes'],leaks:['procession']})
    row.asked=await until(/raining/);await wait(600);await page.keyboard.press('KeyE')
    const track=[];let turned=false
    for(let i=0;i<110;i++){
      await wait(100);const r=await at();track.push({clock:r.clock,seen:r.demo?.seen,since:r.demo?.since,hidden:r.demo&&+r.demo.hidden.toFixed(2),no:r.known.includes('no')})
      // Looked away a third of a second into the first turn, for a second.
      if(part==='hidden'&&!turned&&r.demo?.since>0){turned=true;await wait(250);await page.evaluate(()=>{audit.engine.yaw+=2.6});await wait(1000);await page.evaluate(()=>{audit.engine.yaw-=2.6})}
      if(part==='far'&&!turned&&r.demo?.since>0){turned=true;row.limit=await page.evaluate(()=>audit.story.scene.limit)
        const go=d=>page.evaluate(d=>{const p=audit.engine.camera.position,a=audit.story.listeners.small.position,n=Math.hypot(p.x-a.x,p.z-a.z);const was=[p.x,p.z];p.x=a.x+(p.x-a.x)/n*d;p.z=a.z+(p.z-a.z)/n*d;return was},d),was=await go(4.05);await wait(150);row.back=await at();await wait(1000);await page.evaluate(([x,z])=>{const p=audit.engine.camera.position;p.x=x;p.z=z},was)}
      if(part==='own'&&!turned&&r.demo?.since>0){turned=true;await wait(700);await page.keyboard.press('KeyE');await wait(180);await page.keyboard.press('KeyE');await wait(150);row.after=(await at()).known.includes('no');row.demoAfter=(await at()).demo??null}
      if(r.known.includes('no')&&i>5)break
    }
    row.turnsBegun=[...new Set(track.map(t=>t.since).filter(v=>v>0))];row.keptAt=track.find(t=>t.no)?.clock;row.track=track;await shot('end')
  }
  if(part==='fresh'){
    await enter('procession',{known:['pulse','cord','strip','turn']});row.line1=await until(/still have yours/);row.a=await at();await wait(1500)
    // Another ticket, as from a file, at the same room and never met.
    row.restored=await page.evaluate(()=>{const s=audit.story,t=JSON.parse(s.export());t.known=['pulse'];t.stage=0;return s.restore(JSON.stringify(t))})
    await page.evaluate(()=>audit.travel('procession'));await page.waitForFunction(()=>!audit.target&&audit.story.listeners.present&&audit.story.age<3,null,{timeout:30000})
    row.b=await at();row.line2=await until(/still have yours/,15);row.c=await at()
  }
  if(part==='backoff'){
    await enter('procession',{known:['pulse','cord','strip','turn']})
    await page.waitForFunction(()=>audit.story.scene.gazing>.1,null,{timeout:20000})
    await page.evaluate(()=>{const p=audit.engine.camera.position,a=audit.story.listeners.small.position,n=Math.hypot(p.x-a.x,p.z-a.z);p.x+=(p.x-a.x)/n*.7;p.z+=(p.z-a.z)/n*.7});row.a=await at()
    row.line=await until(/still have yours/,20);row.b=await at();await shot('said')
  }
  if(part==='bars'){
    await enter('valley',{stage:0,known:['pulse','cord','strip','turn','met','yes','no']});await wait(1500)
    await page.evaluate(()=>{const s=audit.story,L=s.listeners,p=audit.engine.camera.position,f=audit.engine.camera.getWorldDirection(p.clone()),n=Math.hypot(f.x,f.z),fx=f.x/n,fz=f.z/n
      for(const [on,off] of [[3.4,1.2],[3.4,-1.2],[3.6,.4],[3.6,-.4],[4,0],[3.1,0]])L.barred.push({x:p.x+fx*on-fz*off,z:p.z+fz*on+fx*off,at:L.clock,px:p.x,pz:p.z,fx,fz})})
    row.from=await at();row.asked=await until(/sky today/,20);row.at=await at();await shot('asked')
  }
  if(part==='home'){
    await enter('maze',{word:'',answers:{window:1},known:['pulse','cord','strip','turn','met','yes','no']});await wait(2500)
    const steer=()=>page.evaluate(()=>{const {story:s,engine:e}=audit,w=e.world,p=e.camera.position,line=s.ways?.line,g=w.gates.find(g=>g.target===w.next);let q=g;if(line){let near=0,best=1e9;line.forEach((q,i)=>{const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<best){best=d;near=i}});if(near<line.length-3)q=line[Math.min(line.length-1,near+2)]}e.yaw=Math.atan2(p.x-q.x,p.z-q.z);e.pitch=-.1;return s.passage.halt})
    await page.keyboard.down('KeyW');for(let i=0;i<900;i++){if(await steer()>=0)break;await wait(60)}await wait(500);await page.keyboard.up('KeyW')
    // Turned round to it, as anyone spoken to is. (LATE=1: only once it has done it.)
    if(!process.env.LATE&&!process.env.EARLY)await page.evaluate(()=>{const e=audit.engine,p=e.camera.position,a=audit.story.listeners.small.position;e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=-.3})
    // (They stand turned toward home already, the small one beside them, and set off as the word goes.)
    const homeward=()=>page.evaluate(()=>{const s=audit.story,e=audit.engine,v=s.thread.home(e.camera.position.clone());e.yaw=Math.atan2(-v.x,-v.z);e.pitch=-.25})
    if(process.env.EARLY){await homeward();await page.waitForFunction(()=>audit.story.passage.read>=0,null,{timeout:30000,polling:16});await page.keyboard.down('KeyW')}
    const rows=row.rows=[];let hot=0
    for(let i=0;i<140;i++){
      const r=await page.evaluate(()=>{const s=audit.story,L=s.listeners,h=L.child,a=L.small.position,p=audit.engine.camera.position,v=s.thread.home(p.clone()),w=x=>Math.atan2(Math.sin(x),Math.cos(x)),head=h.actor.rotation.y+L.flight.ahead+h.yaw
        return {clock:+s.clock.toFixed(2),read:s.passage.read,homing:+L.homing.toFixed(2),toHome:+Math.abs(w(Math.atan2(p.x+v.x*5-a.x,p.z+v.z*5-a.z)-head)).toFixed(2),toYou:+Math.abs(w(Math.atan2(p.x-a.x,p.z-a.z)-head)).toFixed(2),framed:L.glimpsed,again:L.homeAgain,company:L.company,doing:L.doing}})
      rows.push(r);if(r.homing>0&&hot++%5===0)await shot('homeward-'+hot)
      if(process.env.EARLY)await homeward()
      if(process.env.LATE&&i===80)await page.evaluate(()=>{const e=audit.engine,p=e.camera.position,a=audit.story.listeners.small.position;e.yaw=Math.atan2(p.x-a.x,p.z-a.z);e.pitch=-.3})
      await wait(80)
    }
    await page.keyboard.up('KeyW')
    const look=rows.filter(r=>r.homing>0),held=look.filter(r=>r.toHome<.4)
    row.sum={readAt:rows.find(r=>r.read>=0)?.read,began:look[0]?.clock,held:held.length?[held[0].clock,held.at(-1).clock]:null,seenShare:+(look.filter(r=>r.framed).length/(look.length||1)).toFixed(2),back:rows.at(-1).toYou};delete row.rows;writeFileSync(dir+'/home-rows'+(process.env.LATE?'-late':process.env.EARLY?'-early':'')+'.json',JSON.stringify(rows))
  }
  row.errors=errors.length;await browser.close();writeFileSync(file,JSON.stringify(out,null,1))
  const {track,...say}=row;console.log(part,JSON.stringify(say))
}
