import {open} from './harness.mjs'
const {b,p}=await open()
// Never attached, as in Free Explore: every call is a no-op and the room is untouched.
console.log('never attached',JSON.stringify(await p.evaluate(async()=>{
  const {Listeners}=await import('/src/cord/listeners.ts')
  e.load('procession')
  const w=e.world,c=e.camera,idle=new Listeners(e)
  let t=0
  for(let i=0;i<60;i++)e.draw(t+=1/60,1/60)
  const count=()=>[w.gaits.length,w.actors.length,w.scene.children.length].join()
  const before=count()
  const got=idle.pulse(c.position)
  idle.gather(c.position);idle.lower(w.actors[0],1);idle.update(1/60,c.position);idle.detach()
  for(let i=0;i<60;i++){idle.update(1/60,c.position);e.draw(t+=1/60,1/60)}
  return {pulse:got===undefined,one:idle.one===undefined,small:idle.small===undefined,tall:idle.tall===undefined,same:before===count(),before}
})))
await b.close()
