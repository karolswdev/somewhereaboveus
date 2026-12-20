// A continuous ticket. Feed simulated movement and instrument events into
// the real director and operate the journal buttons, including every repair.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
try{
const p=await browser.newPage({viewport:{width:720,height:405}})
p.on('pageerror',err=>errors.push(err.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.text().startsWith('PASS'))console.log(m.text())})
await p.goto('http://localhost:5187/analysis/check.html')
await p.waitForFunction(()=>window.shot!==undefined)
const result=await p.evaluate(async alternate=>{
  const {Story}=await import('/src/story.ts')
  const {journal}=await import('/src/story/journal.ts')
  const {book}=await import('/src/story/book.ts')
  const {station}=await import('/src/story/field.ts')
  const {lamp,move}=await import('/src/story/lamps.ts')
  const {doors,route,nightNames,parse}=await import('/src/story/save.ts')
  document.body.insertAdjacentHTML('beforeend','<dialog id="journal"><h2 id="journalTitle"></h2><div id="pages"></div></dialog>')
  const check=(pass,where)=>{if(!pass)throw Error(where+' at '+s.data.step)}
  const one=sel=>document.querySelector('#pages '+sel)
  function click(prefix){
    const button=[...document.querySelectorAll('#pages button')].find(b=>b.textContent.startsWith(prefix))
    check(button,'No '+prefix)
    button.click()
  }
  localStorage.clear()
  const s=new Story()
  s.start()
  const noop=()=>{}
  const ui=journal(s,noop,noop,noop,noop)
  function visit(id){
    s.unloaded()
    e.load(id)
  }
  const tick=(dt=.016)=>s.field(e,dt,'E',noop)
  const pos=e.camera.position
  let repairs=0
  function solve(i,slot){
    const b=lamp(i,slot)
    const cells=b.initial.slice()
    const buttons=document.querySelectorAll('.lampGrid button')
    check(buttons.length===cells.length,'Grid dimensions')
    for(let j=0;j<cells.length&&one('.lampGrid');j++){
      for(let n=0;n<4&&cells[j]!==b.solution[j]&&one('.lampGrid');n++){
        buttons[j].click()
        move(b,cells,j)
      }
    }
    check(!one('.lampGrid'),'Repair '+i+'/'+slot)
    repairs++
  }
  function entry(i){
    ui.home()
    document.querySelectorAll('.register')[i].click()
  }
  for(const name of ['call','cross','rise','reply','home'])s.advance(name)
  for(const [i,{room:id}] of book.entries()){
    visit(id)
    const w=e.world
    for(let j=0;j<3;j++){
      const point=station(e,j)
      pos.copy(point);tick()
      if(s.path?.active()){
        for(const spot of s.path.spots){
          pos.copy(spot.point);tick();s.use()
          check(new Story().data.stroke===s.data.stroke,'Stroke checkpoint')
        }
        pos.copy(point);tick()
      }
      if(j===1){
        e.velocity.setScalar(0)
        e.flight.active=true;w.timeScale=.35
        e.pitch=1;tick(9);e.pitch=-1;tick(9)
        e.yaw=-Math.atan2(w.start[0]-pos.x,pos.z-w.start[2]);tick()
        if(id==='bubbles')s.listen(w,'bubble',1)
        if(id==='organ'){
          const falling=s.data.answers[1]===0
          for(const v of (falling?[0,2,4,7]:[6,1]))s.listen(w,'organ',v)
          check(!s.data.ready,'Other score unlocked the chapel')
          for(const v of (falling?[6,1]:[0,2,4,7]))s.listen(w,'organ',v)
        }
        if(id==='park'||id==='spires')w.rides.progress=1
        s.listen(w,'resonance',1)
        tick()
        const scene=s.production?.performance
        if(scene){
          e.camera.lookAt(scene.target);e.align()
          for(let f=0;f<85;f++)w.update(f*.05,.05)
          tick()
        }
      }
      check(s.canRead,id+' field')
      ui.read()
      if(one('.lampGrid'))solve(i,2)
      if(s.data.step===5+i*3+j&&one('.reply'))document.querySelectorAll('#pages .reply')[(s.data.answers.length+alternate)%2].click()

      check(s.data.step===6+i*3+j,'Progress')
      s.data=parse(JSON.stringify(s.data))
    }
    console.log('PASS chapter '+(i+1)+' '+id)
  }
  check(s.done&&s.data.answers.length===6,'Ending')
  for(const [i,{room}] of book.entries()){
    for(const slot of [0,1,2,3,4,5,6]){
      entry(i);click(nightNames[slot]+' ·')
      if(slot===1||slot===2){
        click('Start shift')
        check(s.onDuty,'Assigned')
        visit(s.destination)
        const points=[0,1,2].map(j=>station(e,j))
        if(s.destination==='spires')points[1].set(-5.4,41.5,23)
        for(let f=0;f<3&&s.onDuty;f++)for(const p of points){
          if(!s.onDuty)break
          pos.copy(p);tick();s.work()
        }
        check(!s.onDuty,'Clocked out')
      }else if(slot===6){
        const path=route(i)
        for(let n=0;n<5;n++)s.crossing(path[n],path[n+1])
      }else solve(i,slot+3)
      check(new Story().nightCount===i*7+slot+1,'Shift count')
    }
    console.log('PASS seven shifts '+room)
  }
  for(const edge of doors)s.crossing(...edge.split('/'))
  const ticket=new Story()
  ui.home()
  check(document.getElementById('pages').textContent.includes('Morning shift'),'Morning')
  return [ticket.data.step,ticket.nightCount,ticket.data.crossed.length,repairs,ticket.percent]
},Number(process.argv.includes('--alternate')))
assert.deepEqual(errors,[])
assert.deepEqual(result,[107,238,114,140,100])
console.log('PASS 107 steps, 238 shifts, 114 directed crossings, 140 repairs and 100% ending on one ticket')
}finally{await browser.close()}
