// How the small one moves, checked without a picture: 10 s of a scripted visitor (walk, stop, turn off at a right
// angle, stop), followed the way listeners.ts follows (crumbs, then a place in their sight), through glide.ts and the
// being's own springs (small.ts). At 8 s it answers no, at 9.2 s yes. Prints the largest speed, acceleration, body
// yaw rate and hood yaw and pitch rates, beside the same numbers for the feet it used to have. Node only, no browser.
//   node analysis/cord-glide.mjs
import {build} from 'esbuild'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const dir=mkdtempSync(join(tmpdir(),'glide-'))
const res=await build({entryPoints:['src/cord/small.ts','src/cord/glide.ts'],bundle:true,format:'esm',platform:'node',write:false,outdir:dir,splitting:true,logLevel:'error'})
for(const f of res.outputFiles)writeFileSync(f.path,f.text)
const {Small}=await import(join(dir,'small.js')),{Glide,calm}=await import(join(dir,'glide.js'))
const {hypot,atan2,sin,cos,min,max,abs,exp,PI}=Math
const wrap=a=>atan2(sin(a),cos(a)),clamp=(v,a,b)=>v<a?a:v>b?b:v,damp=(x,y,l,dt)=>x+(y-x)*(1-exp(-l*dt))
const sstep=(x,a,b)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
const dt=1/60,frames=600

// The visitor: walks +z at 3.55 m/s, stops at 3 s, walks -x from 5 s, stops at 6.5 s. Facing the way they walk.
function visitor(t){
  const legs=[[0,3,0,1],[3,5,0,0],[5,6.5,-1,0],[6.5,99,0,0]],p={x:0,z:0},v={x:0,z:0}
  let face=0
  for(const [a,b,dx,dz] of legs){if(t<=a)break;const u=min(t,b)-a;p.x+=dx*3.55*u;p.z+=dz*3.55*u;if(dx||dz)face=atan2(dx,dz)}
  return {p,face}
}
function run(feet){
  const g=new Glide(),s=new Small(),a={x:1.4,z:-2.2},crumbs=[]
  g.place(0)
  let step=0,yaw=0,prev=null,stood=0,spot=null,speed=0,last=visitor(0).p,bow=.16,hy=0,shown=[]
  const out={speed:0,accel:0,spin:0,hoodSpin:0,nod:0,gestureSpin:0}
  for(let i=0;i<=frames;i++){
    const t=i*dt,{p,face}=visitor(t),mx=p.x-last.x,mz=p.z-last.z
    speed=damp(speed,hypot(mx,mz)/dt,8,dt);last=p
    const way={x:sin(face),z:cos(face)},dx=p.x-a.x,dz=p.z-a.z,gap=hypot(dx,dz),moving=speed>.3
    stood=moving?0:stood+dt
    if(!crumbs.length||hypot(p.x-crumbs.at(-1).x,p.z-crumbs.at(-1).z)>.4)crumbs.push({...p})
    if(gap<2.1)crumbs.length=0
    // What the room asks of it this frame: a way, how fast, how far from stopping, which way to face.
    let tx=0,tz=0,want=0,left=0,look=atan2(dx,dz)
    if(stood>1.5){
      spot??={x:p.x+way.x*4.2-way.z*1.4,z:p.z+way.z*4.2+way.x*1.4}
      tx=spot.x-a.x;tz=spot.z-a.z;left=hypot(tx,tz);want=left>.15?3.4:0
    }else{
      spot=null
      if(crumbs.length){
        tx=crumbs[0].x-a.x;tz=crumbs[0].z-a.z
        const behind=gap-2.3
        want=moving?clamp(speed+behind*1.6,0,4.4):behind>0?calm:0;left=moving?behind+speed*1.5:behind
        if(hypot(tx,tz)<.3)crumbs.shift()
      }
    }
    const d=hypot(tx,tz)||1
    if(feet){
      // As it was: damped straight to the speed wanted, stepping, its body snapped round at rate 7.
      const top=stood>1.5?min(3.4,.7+left*1.5):want
      step=damp(step,top,top>step?5:9,dt)
      a.x+=tx/d*step*dt;a.z+=tz/d*step*dt
      const walking=step>.25
      yaw+=wrap((walking?atan2(tx,tz):look)-yaw)*(1-exp(-dt*(walking?7:3.4)))
    }else{
      const [sx,sz]=g.steer(dt,tx/d,tz/d,want,left,look)
      a.x+=sx;a.z+=sz;yaw=g.yaw
    }
    // Its head, as listeners.ts holds it: a no at 8 s, a yes at 9.2 s; looking up at them when it has stopped.
    let b=(feet?step:g.speed)>.35?.14:-clamp(.3+atan2(1.67-.95,max(gap,.5))*1.1,.22,.62),y=0
    if(!feet&&t>=8&&t<10.2){const u=t-8;y=1.3*sstep(u,0,.8)*(1-sstep(u,1.5,2.2));b+=.16}
    if(!feet&&t>=9.2&&t<10.6)b+=1.05*sin(PI*clamp((t-9.2)/1.4,0,1))
    bow=damp(bow,b,5,dt);hy=damp(hy,y,3.2,dt)
    s.group.rotation.y=yaw
    s.pose(dt,bow,hy,0,feet?{vx:0,vz:0,yaw,ahead:0,lift:.1}:g)
    const hood=yaw+s.robe.rotation.y+s.head.rotation.y,pitch=s.robe.rotation.x+s.head.rotation.x
    if(prev){
      const vx=(a.x-prev.x)/dt,vz=(a.z-prev.z)/dt
      out.speed=max(out.speed,hypot(vx,vz))
      if(prev.vx!==undefined)out.accel=max(out.accel,hypot(vx-prev.vx,vz-prev.vz)/dt)
      const spin=abs(wrap(yaw-prev.yaw))/dt,hs=abs(wrap(hood-prev.hood))/dt
      out.spin=max(out.spin,spin);out.nod=max(out.nod,abs(pitch-prev.pitch)/dt)
      if(t>=8&&t<10.4)out.gestureSpin=max(out.gestureSpin,hs);else out.hoodSpin=max(out.hoodSpin,hs)
      prev={x:a.x,z:a.z,vx,vz,yaw,hood,pitch}
    }else prev={x:a.x,z:a.z,yaw,hood,pitch}
    if(i%60===0)shown.push(`${t.toFixed(0).padStart(2)}s gap ${gap.toFixed(2)} speed ${(feet?step:g.speed).toFixed(2)} lift ${(feet?.1:g.lift).toFixed(2)}`)
  }
  return {out,shown}
}
const now=run(false),then=run(true),f=(x,u)=>x.toFixed(2).padStart(6)+' '+u
console.log('                     glide (now)    feet (before)')
for(const [k,label,u] of [['speed','max speed','m/s'],['accel','max acceleration','m/s²'],['spin','max body yaw rate','rad/s'],['hoodSpin','max hood yaw rate','rad/s'],['nod','max hood pitch rate','rad/s'],['gestureSpin','hood yaw, no-turn','rad/s']])
  console.log(label.padEnd(21)+f(now.out[k],u).padEnd(15)+f(then.out[k],u))
console.log('\nglide, once a second:\n'+now.shown.join('\n'))
