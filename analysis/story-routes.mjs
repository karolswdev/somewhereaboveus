// Every room: the standing spot is clear, and the drawn route to it and on
// to the next arch can really be walked. Samples world.blocked every 8 cm.
import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
await p.goto('http://localhost:5187/?audit')
await p.waitForFunction(()=>!document.querySelector('#story').disabled)
await p.click('#story');await p.waitForTimeout(1500)
const rooms=await p.evaluate(()=>audit.zones.map(z=>z.id))
let bad=0,cards=0
for(const [i,id] of rooms.entries()){
  const r=await p.evaluate(async([i,id])=>{
    const s=audit.story,w0=audit.engine
    const walk=(pts,w)=>{let hits=0,len=0
      for(let k=1;k<pts.length;k++){const a=pts[k-1],c=pts[k],d=Math.hypot(c.x-a.x,c.z-a.z);len+=d
        for(let u=0;u<d;u+=.08){const x=a.x+(c.x-a.x)*u/d,z=a.z+(c.z-a.z)*u/d;if(w.blocked(x,w.floor(x,z)+1.67,z))hits++}}
      return {hits,len:+len.toFixed(1)}}
    Object.assign(s.data,{at:i,stage:0});audit.load(id)
    const w=w0.world,sp=s.spot
    const spotClear=!w.blocked(sp.x,w.floor(sp.x,sp.z)+1.67,sp.z)
    const inn=s.path?walk(s.path,w):null
    const hidden=!!s.card
    const spare=s.card?.at
    const toCard=spare&&s.ground.path(w.start[0],w.start[2],spare.x,spare.z)
    // Optional cards have no drawn path. If a synthetic straight segment clips
    // a corner, require a walkable detour around that same obstacle.
    let card=toCard?walk(toCard,w):null
    if(card?.hits){
      const straightHits=card.hits
      outer: for(let k=1;k<toCard.length-1;k++){
        if(!walk(toCard.slice(k-1,k+2),w).hits)continue
        for(const [x,z] of [[.2,0],[-.2,0],[0,.2],[0,-.2]]){
          const trial=toCard.slice()
          const q=trial[k]=trial[k].clone()
          q.x+=x;q.z+=z
          const edge=walk(trial,w)
          if(!edge.hits){card={...edge,straightHits,detour:[k,x,z]};break outer}
        }
      }
    }
    Object.assign(s.data,{at:i+1,stage:0})
    w0.camera.position.copy(sp);w0.camera.position.y+=1.67
    s.phase='lead';s.aim()
    const out=s.path?walk(s.path,w0.world):null
    return {id,spotClear,inn,out,hidden,card,phase:s.phase}
  },[i,id])
  const ok=r.spotClear&&r.inn&&!r.inn.hits&&r.out&&!r.out.hits&&(!r.hidden||r.card&&!r.card.hits)
  if(r.hidden)cards++
  if(!ok)bad++
  console.log(ok?'ok  ':'FAIL',JSON.stringify(r))
}
console.log(bad?bad+' rooms need attention':'all routes walkable',cards,'loose cards',errors)
if(bad||errors.length||cards!==26||rooms.length!==34)process.exitCode=1
await b.close()
