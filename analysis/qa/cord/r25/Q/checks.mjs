// Every way round a question leads back to it, and the hold gives on an answer every time. PARTS=
import {open,enter,walk,until,pulse,rows,save,at,log} from './lib.mjs'
import {writeFileSync,existsSync,readFileSync} from 'node:fs'
const dir='analysis/qa/cord/r25/Q/checks',file=dir+'/checks.json',out=existsSync(file)?JSON.parse(readFileSync(file)):{}
const night=p=>p.evaluate(()=>({room:audit.engine.world.id,at:audit.story.data.at,stage:audit.story.data.stage,answers:{...audit.story.data.answers},open:{...audit.story.data.open},known:audit.story.data.known.filter(k=>k==='yes'||k==='no')}))
const said=async p=>(await rows(p)).filter(r=>r.say||r.ask||r.answer).map(r=>[r.t,r.say?'say':r.ask?'ask':'keys',r.say??r.ask??r.answer,r.fr])
for(const part of (process.env.PARTS||'silence,off,reload,bracket,atlas,float,back,touch,pad,never,sprint').split(',')){
  const g=await open(dir,part==='touch'?{width:390,height:844,touch:true}:{width:960,height:540}),{page,wait}=g,row=out[part]={}
  const gone=(r,s=9)=>page.waitForFunction(r=>audit.engine.world.id!==r&&!audit.target,r,{timeout:s*1000}).then(()=>true,()=>false)
  if(part==='silence'){ // The Sea of Pyramids: silence, "listen.", asked again, again less soon; then answered.
    await enter(g,'pyramids',{stage:2});await walk(g,'pyramids',1.5);await wait(110000);row.n=await night(page);await until(page,/next room/,60,(await rows(page)).length);await wait(1500);await pulse(g);await wait(4500);row.after=await night(page)
  }
  if(part==='off'){ // The Violet Rift: walked off from; said behind their back; held at the arch.
    await enter(g,'gorge');await walk(g,'gorge',14);row.held=await at(page);row.n=await night(page);await pulse(g,1);await wait(1500);await walk(g,'gorge',5);row.gone=await gone('gorge');row.after=await night(page)
  }
  if(part==='reload'){ // A question standing, the page shut and opened, and the ticket through a file.
    await enter(g,'curtain');await until(page,/window/,30);await wait(1500);row.before=await night(page)
    await page.evaluate(()=>audit.story.save());await page.reload();await page.waitForFunction(()=>window.audit&&!document.getElementById('story').disabled);row.kept=await night(page)
    row.file=await page.evaluate(()=>{const s=audit.story,t=s.export();return s.restore(t)&&t.match(/"open":\{[^}]*\}/)?.[0]})
    await page.click('#story');await page.waitForFunction(()=>audit.engine.world.id==='curtain'&&!audit.target);await log(page);row.again=await until(page,/window/,40)>=0;await wait(1500);await g.shot('reload');await pulse(g);await wait(2500);row.after=await night(page)
  }
  if(part==='bracket'||part==='atlas'){ // Sent on past the arch: refused by the key; by the Atlas the night stays and the question goes with them.
    await enter(g,'curtain',{stage:2});await until(page,/window/,30);await wait(900)
    await page.keyboard.press('BracketRight');await wait(2600);row.key=await night(page)
    if(part==='atlas'){await page.evaluate(()=>{document.getElementById('visit-organ').click()});await gone('curtain');row.sent=await night(page);await walk(g,'organ',9);row.organ=await at(page);row.again=await until(page,/window/,30,(await rows(page)).findIndex(r=>r.room==='organ'))>=0;await wait(1200);await g.shot('atlas');await pulse(g,2);await wait(5000);row.after=await night(page)}
  }
  if(part==='float'){ // In the air, fast, at the arch.
    await enter(g,'masks',{stage:0});await page.keyboard.press('KeyL');await page.keyboard.down('Space');await wait(2600);await page.keyboard.up('Space');await walk(g,'masks',32,undefined,{sprint:true});row.held=await at(page);row.alt=await page.evaluate(()=>audit.engine.world.altitude);await g.shot('float');await pulse(g,2);await wait(300);await walk(g,'masks',6);row.gone=await gone('masks')
  }
  if(part==='back'){ // Back the way they came with it standing: free, and it is asked when they return.
    await enter(g,'curtain',{stage:2});await until(page,/window/,30);await wait(800)
    await page.evaluate(()=>{const e=audit.engine,g=e.world.gates.find(g=>g.target==='procession'),p=e.camera.position;e.yaw=Math.atan2(p.x-g.x,p.z-g.z)});await page.keyboard.down('KeyW');row.free=await gone('curtain',12);await page.keyboard.up('KeyW');row.there=await night(page);await wait(600)
    const n=(await rows(page)).length;await page.evaluate(()=>audit.travel('curtain'));await gone('procession');row.again=await until(page,/window/,30,n)>=0;row.n=await night(page)
  }
  if(part==='touch'||part==='pad'){ // A finger: two double taps; a pad: X twice.
    if(part==='pad')await page.evaluate(()=>{const b=Array.from({length:17},()=>({pressed:false,value:0}));window.__pad={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:b,index:0,id:'x'};navigator.getGamepads=()=>[window.__pad]})
    const tap=async()=>{if(part==='touch'){for(let i=0;i<2;i++){await page.touchscreen.tap(200,300);await wait(110)}}else{await page.evaluate(()=>{const b=window.__pad.buttons[2];b.pressed=true;b.value=1});await wait(80);await page.evaluate(()=>{const b=window.__pad.buttons[2];b.pressed=false;b.value=0})}}
    await enter(g,'curtain')
    if(part==='pad'){await tap();await wait(1500)}
    const go=async(s)=>{if(part==='pad'){await page.evaluate(()=>window.__pad.axes[1]=-1);await walk({...g,page:{...page,evaluate:page.evaluate.bind(page),keyboard:{down:async()=>{},up:async()=>{}}}},'curtain',s);await page.evaluate(()=>window.__pad.axes[1]=0)}else await walk(g,'curtain',s)}
    await go(13);await wait(3000);row.held=await at(page);await g.shot(part+'-held');await wait(2600);await g.shot(part+'-keys');await tap();await wait(450);await tap();await wait(600);await g.shot(part+'-free');row.n=await night(page);await go(5);row.gone=await gone('curtain')
  }
  if(part==='never'){ // Straight through the Processional Way without a pulse, at the arch, silent; then the two lessons there, wrong first.
    await enter(g,'procession',{stage:0,known:['cord'],leaks:[]});await walk(g,'procession',22);row.held=await at(page);await wait(9000);await g.shot('never');row.n=await night(page)
    await pulse(g,2);await until(page,/see the gold/,20,(await rows(page)).length);await wait(1500);row.wrong=await night(page);await pulse(g);await until(page,/raining/,30);await wait(4500);await g.shot('never-no');row.mid=await night(page)
    await pulse(g,1);await wait(7000);row.wrongNo=await night(page);await pulse(g,2);await wait(300);row.done=await night(page);await walk(g,'procession',6);row.gone=await gone('procession');row.after=await night(page)
  }
  if(part==='file'){ // Tickets from files: old ones, muddled ones.
    row.r=await page.evaluate(async()=>{const {parse}=await import('/src/cord/state.ts'),t=o=>{try{const s=parse(JSON.stringify({v:1,visits:[],...o}));return [s.at,s.stage,s.known.join(),JSON.stringify(s.open),JSON.stringify(s.answers)].join(' | ')}catch(e){return e.message}}
      return {oldNo:t({at:7,stage:4,known:['yes','no']}),oldLater:t({at:9,stage:1,known:['yes','no'],answers:{window:0}}),stage3:t({at:8,stage:3,open:{window:1}}),wrongRoom:t({at:9,stage:3,open:{window:1}}),answered:t({at:8,stage:3,answers:{window:2},open:{window:1}}),junk:t({at:8,open:{nope:1}}),ended:t({at:33,ending:'returned',endedOn:'2026-12-22',known:['yes','no']})}})
  }
  if(part==='reopen'){ // Known already, two pulses at the arch between askings: a no.
    await enter(g,'curtain',{stage:2});await walk(g,'curtain',11);row.n=await page.evaluate(()=>{const s=audit.story,c=s.scene;c.q=undefined;s.slate.ask('');c.quiet=1e9;c.steady=-1e9;const z=c.held=0;return [s.hold.taut,!!c.q]});await pulse(g,2);await wait(300);row.after=await night(page)
  }
  if(part==='strand'){ // Answered while it is still coming out of the arch.
    await enter(g,'terrace',{stage:2});await page.evaluate(()=>{window.__e=0;const L=audit.story.listeners,u=L.update.bind(L);L.update=(d,p)=>{u(d,p);if(L.coming&&!window.__e)window.__e=1}})
    await walk(g,'terrace',40,async()=>page.evaluate(()=>window.__e>0));row.came=await page.evaluate(()=>window.__e);await pulse(g,1);await wait(250);row.q=await night(page);await wait(2600);await pulse(g,1);await wait(6500);row.at=await at(page);row.after=await night(page);await g.shot('strand')
  }
  if(part==='disc'||part==='carry'){ // Sent on by the Atlas with a question open: to the World Disc; and from Evapopark to the Violet Rift.
    const [a,b]=part==='disc'?['terrace','disc']:['park','gorge'];await enter(g,a,{stage:2});await wait(700);await page.evaluate(b=>document.getElementById('visit-'+b).click(),b);await gone(a);row.sent=await night(page)
    await until(page,part==='disc'?/eaten/:/laugh/,30,(await rows(page)).findIndex(r=>r.room===b));await wait(1200);await pulse(g,1);await wait(1500);row.after=await night(page);await page.keyboard.press('BracketRight');await wait(2500);row.key=await night(page);await wait(4000);row.words=(await said(page)).slice(-3)
  }
  if(part==='turned'){ // The first silence with their back to it, held at the arch: it does not wait for ever to say its line. And no footfalls against the cord.
    await enter(g,'pyramids',{stage:2});await walk(g,'pyramids',14);const n=(await rows(page)).length
    row.steps=await page.evaluate(async()=>{const e=audit.engine,a=e.step;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));await new Promise(r=>setTimeout(r,4000));dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));return +((e.step-a)/3.5).toFixed(2)})
    await page.evaluate(()=>{const s=audit.story,c=s.scene;c.q=undefined;s.slate.ask('');s.data.open.next=1;c.quiet=1e9;c.reply={at:s.clock,text:'listen.',from:audit.engine.camera.position.clone(),stay:true};window.__i=setInterval(()=>{audit.engine.pitch=1.4},16)})
    row.line=await until(page,/^listen/,20,n)>=0;row.again=await until(page,/next room/,30,n+1)>=0;await wait(1000);await pulse(g,2);await wait(400);row.after=await night(page)
  }
  if(part==='sprint'){await enter(g,'villa');await walk(g,'villa',12,undefined,{sprint:true});row.held=await at(page);await g.shot('sprint');await pulse(g,1);await wait(1500);await walk(g,'villa',5);row.gone=await gone('villa')}
  row.said=await said(page).catch(()=>[]);row.errors=g.errors;writeFileSync(file,JSON.stringify(out,null,0).replace(/,"(\w+)":\{"/g,',\n"$1":{"'));save(dir,part,await rows(page).catch(()=>[]));console.log(part,JSON.stringify(row));await g.browser.close()
}
