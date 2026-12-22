// Shared by the listener checks: a page with the engine, a Listeners, and a visitor that can be walked.
import {chromium} from 'playwright'
export const out='analysis/qa/cord/listeners/'
export async function open(){
  const root=process.env.SKY_URL
  if(!root)throw new Error('SKY_URL=http://127.0.0.1:<port>')
  const b=await chromium.launch({channel:'chrome'})
  const p=await b.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log('console',m.text().slice(0,300))}})
  await p.goto(root+'/analysis/check.html')
  await p.waitForFunction(()=>window.shot!==undefined)
  await p.evaluate(async()=>{
    const {Listeners}=await import('/src/cord/listeners.ts')
    const {Ground}=await import('/src/cord/trail.ts')
    const L=window.L=new Listeners(e),c=e.camera
    let time=0
    /** Build a room and dress it. */
    window.go=(id,options)=>{
      e.load(id)
      L.attach(e.world,window.options={turns:false,small:false,tall:false,fade:0,...options})
      window.ground=new Ground(e.world)
      time=0
      window.frames(2)
    }
    window.frames=(n,dt=1/60)=>{for(let i=0;i<n;i++){L.update(dt,c.position);e.draw(time+=dt,dt)}}
    window.seconds=s=>window.frames(Math.round(s*60))
    /** Look from one place at another without disturbing the story. */
    window.view=(x,y,z,tx,ty,tz,fov)=>{
      const keep=[c.position.clone(),c.quaternion.clone(),c.fov]
      c.position.set(x,y,z);c.lookAt(tx,ty,tz);if(fov){c.fov=fov;c.updateProjectionMatrix()}
      e.draw(time,0)
      c.position.copy(keep[0]);c.quaternion.copy(keep[1]);c.fov=keep[2];c.updateProjectionMatrix()
    }
    /** Stand the visitor somewhere, facing something. */
    window.stand=(x,z,tx,tz)=>{
      const w=e.world
      c.position.set(x,w.floor(x,z)+1.67,z);c.lookAt(tx,w.floor(tx,tz)+1.3,tz);e.align()
    }
    /** Walk the visitor to a spot on foot, by a route that can be walked. Returns what the small one did. */
    window.walkTo=(x,z,speed=3.55)=>{
      const w=e.world,path=window.ground.path(c.position.x,c.position.z,x,z),log={gaps:[],doorway:0,inside:0,frames:0}
      if(!path)return null
      const dt=1/60,s=L.small
      for(const q of path.slice(1)){
        for(let guard=0;guard<600;guard++){
          const dx=q.x-c.position.x,dz=q.z-c.position.z,d=Math.hypot(dx,dz)
          if(d<.05)break
          const step=Math.min(d,speed*dt)
          c.position.x+=dx/d*step;c.position.z+=dz/d*step
          c.position.y=w.floor(c.position.x,c.position.z)+1.67
          c.rotation.set(0,Math.atan2(-dx,-dz),0)
          window.frames(1)
          if(s){
            const a=s.position
            log.gaps.push(Math.hypot(a.x-c.position.x,a.z-c.position.z));log.frames++
            if(w.gates.some(g=>{const ex=a.x-g.x,ez=a.z-g.z;return Math.abs(ex*Math.cos(g.yaw)-ez*Math.sin(g.yaw))<g.width*.5&&Math.abs(ex*Math.sin(g.yaw)+ez*Math.cos(g.yaw))<1.2}))log.doorway++
            if(w.blocked(a.x,a.y+.9,a.z))log.inside++
          }
        }
      }
      e.align()
      const g=log.gaps,tail=g.slice(Math.floor(g.length/3))
      return {frames:log.frames,doorway:log.doorway,inside:log.inside,least:Math.min(...g),most:Math.max(...g),settled:[Math.min(...tail),Math.max(...tail)]}
    }
    /** A spot a visitor can stand on with a clear line to (x,z), as near as possible to bearing `a` from it. */
    window.vantage=(x,z,r,a)=>{
      const w=e.world,y=w.floor(x,z)
      let best
      for(let i=0;i<24;i++){
        const b=a+(i%2?1:-1)*Math.ceil(i/2)*.262,px=x+Math.sin(b)*r,pz=z+Math.cos(b)*r
        if(!window.ground.clear(px,pz)||Math.abs(w.floor(px,pz)-y)>1)continue
        let open=true
        for(let u=.25;u<1;u+=.05)if(w.blocked(x+(px-x)*u,y+1.67,z+(pz-z)*u,true))open=false
        if(open){best=[px,pz];break}
      }
      return best
    }
    /** Stand the visitor where they can see someone. */
    window.face=(actor,r=4,off=.9)=>{
      const a=actor.position,v=window.vantage(a.x,a.z,r,actor.rotation.y+off)
      if(v)window.stand(v[0],v[1],a.x,a.z)
      return !!v
    }
    window.hoods=()=>e.world.actors.map(a=>({name:a.name,p:a.position.toArray().map(v=>+v.toFixed(2)),yaw:+a.rotation.y.toFixed(2),s:+a.scale.x.toFixed(2),
      bow:+a.children[0].userData.motion.x.toFixed(3),turn:+a.children[0].userData.motion.y.toFixed(3),home:!!a.userData.home,vis:a.visible}))
  })
  return {b,p,errors,shot:name=>p.screenshot({path:out+name+'.png'})}
}
