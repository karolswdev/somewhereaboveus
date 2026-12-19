import * as T from 'three'
import type {Engine} from '../engine'
import type {Story} from '../story'
import {book} from './book'
import {attach,block,cast,hoop,painted,performer} from './cast'
import {answer} from './answers'
import {objectFor} from './objects'
import {theatre} from './theatres'
import {station} from './field'
import {office,tester} from './desk'

const {sin,cos,hypot}=Math
const {damp,smoothstep}=T.MathUtils
const workbench=new Set(['mall','maze'])
const longScenes=['lobby','curtain','valley','forest','villa','apex']
const turn=(current:number,goal:number,dt:number)=>current+Math.atan2(sin(goal-current),cos(goal-current))*(1-Math.exp(-dt*3.5))

// Choose a patch of level, empty floor beside the route. Keep the centre
// line and the two-way approach to a threshold clear, including on stairs.
function blocking(e:Engine,at:T.Vector3,towards:T.Vector3,spacing:number){
  const w=e.world
  const angle=Math.atan2(towards.x-at.x,towards.z-at.z)
  const base=w.floor(at.x,at.z)
  for(const delta of [1.32,-1.32,1.8,-1.8,2.52,-2.52,Math.PI,.78,-.78]){
    const x=at.x+spacing*sin(angle+delta),z=at.z+spacing*cos(angle+delta)
    const y=w.floor(x,z)
    if(Math.abs(y-base)>.68||w.blocked(x,y+1.6,z)||w.gates.some(g=>hypot(g.x-x,g.z-z)<2.1))continue
    return new T.Vector3(x,y,z)
  }
  return new T.Vector3(at.x,base,at.z)
}
const angleTo=(a:T.Vector3,b:T.Vector3)=>Math.atan2(b.x-a.x,b.z-a.z)

export function stage(e:Engine,s:Story){
  const w=e.world,id=w.id,c=e.camera
  const index=book.findIndex(b=>b.room===id)
  const role=cast[id]
  const root=new T.Group()
  root.name='Night crew · '+id
  w.scene.add(root)
  const start=new T.Vector3(...w.start)
  const [offer,action,finish]=[0,1,2].map(j=>station(e,j))
  const place=(p:T.Vector3)=>new T.Vector3(p.x,w.floor(p.x,p.z),p.z)
  const officeSet=workbench.has(id)?office():undefined
  const officeSpot=place(id==='mall'?offer:finish)
  if(officeSet){
    root.add(officeSet.group)
    officeSet.group.position.copy(officeSpot)
    officeSet.group.rotation.y=angleTo(officeSpot,id==='mall'?start:action)
  }

  const worker=performer(w,role.role)
  worker.name=role.name
  const home=blocking(e,offer,start,id==='mall'?1.83:1.04)
  if(id==='mall'){
    const clerk=performer(w,'clerk')
    clerk.position.copy(officeSpot).add(new T.Vector3(-1.69,0,-.54))
    clerk.rotation.y=angleTo(clerk.position,start)
    root.add(clerk)
  }
  worker.position.copy(home)
  worker.rotation.y=angleTo(home,start)
  root.add(worker)
  const piece=theatre(id)
  if(piece){
    const g=piece.group
    g.name='Night theatre · '+id
    const focal=blocking(e,action,offer,1.45)
    // Keep the side of the installation open to a visitor walking the line.
    g.position.copy(focal)
    g.rotation.y=angleTo(focal,action)
    const fill=new T.PointLight('#ffe3b2',3.3,4)
    fill.position.set(.56,1.81,1.52)
    g.add(fill)
    if(id==='apex'){
      home.copy(new T.Vector3(0,0,-.55).applyQuaternion(g.quaternion).add(focal))
      worker.position.copy(home)
    }
    root.add(g)
  }
  const stand=new T.Group()
  const bronze=painted('#a16b33',.24,.63),wood=painted('#3c1b29',.17)
  const wire=painted('#ffca74',1.25)
  const base=finish.clone()
  base.y-=1.55
  const supply=tester()
  if(id!=='maze'){
    stand.position.copy(base)
    stand.rotation.y=angleTo(finish,action)
    // The same meter fits a pool float, easel, trestle or suspended rail.
    if(['pool','gallery','reservoir','citadel','canal','bubbles'].includes(id)){
      const porcelain=painted('#438ca3',.21,.51)
      for(let j=0;j<4;j++){
        const r=.68-j*.089
        attach(stand,new T.CylinderGeometry(r,r-.12,.224,32),porcelain,0,.135+.218*j,0)
        hoop(stand,wire,0,.246+.218*j,0,r,.019).rotation.x=Math.PI/2
      }
    }else if(['desert','valley','wardrobe','park','gorge','forest','sanctum','terrace'].includes(id)){
      for(const s of [-1,1])for(const z of [-.16,.16]){
        block(stand,wood,s*.39,.47,z,.087,.99,.085).rotation.z=s*.27
        block(stand,bronze,s*.502,.076,z,.11,.14,.12)
      }
      block(stand,bronze,0,.342,0,.88,.065,.09)
    }else if(['spores','curtain','spires','cloud','apex','disc','pyramids','masks'].includes(id)){
      for(const s of [-1,1]){
        const wireArm=hoop(stand,bronze,s*.21,1.01,0,.63,.03)
        wireArm.rotation.y=s*.28
        attach(stand,new T.OctahedronGeometry(.075),wire,s*.82,1.01,0)
      }
      for(let j=0;j<3;j++)hoop(stand,wire,0,.09+j*.126,0,.4-.094*j,.009).rotation.x=Math.PI/2
    }else{
      attach(stand,new T.CylinderGeometry(.13,.25,.94,12),bronze,0,.49,0)
      for(const y of [.07,.19,.81,.9])hoop(stand,wire,0,y,0,.26-.122*y,.013).rotation.x=Math.PI/2
    }
    block(stand,wood,0,.95,0,1.22,.14,.56)
    supply.group.position.y=1.02
    stand.add(supply.group)
    root.add(stand)
  }
  const react=answer(w,stand)
  const object=objectFor(id)
  const material=['emerge','organ','ritual','pool','citadel','gorge','forest','villa','cloud','disc','maze'].includes(id)?1:
    ['sanctum','lobby','cathedral','reservoir','pyramids','masks'].includes(id)?2:
    ['wardrobe','valley','terrace'].includes(id)?3:0
  const lift=new T.PointLight('#faddab',1.14,2)
  root.add(lift)
  const dawn=id==='temple'?new T.DirectionalLight('#fff1bd',0):undefined
  if(dawn){dawn.position.set(-6,4,3);root.add(dawn)}
  let sunrise=-1
  let sounding=false
  object.name='Lost property · '+role.item
  root.add(object)
  const bearing=angleTo(offer,start)
  const from=place(offer)
  from.y+=id==='mall'?1.44:1.29
  const to=base.clone()
  to.y+=id==='maze'?1.46:1.63
  const aura=hoop(root,wire,0,0,0,.364,.008)
  const orbit=hoop(root,bronze,0,0,0,.389,.013)
  const dest=new T.Vector3(),carry=new T.Vector3()
  const worldRot=new T.Quaternion(),localRot=new T.Quaternion(),roll=new T.Euler()
  const dispatch=new T.Vector3()
  let carried=false
  let took=-1,placed=-1,last=-1,sceneTime=0
  const gallery=longScenes.indexOf(id)
  const visitors:T.Group[]=[]
  if(id==='maze'){
    for(const [j,who] of (['ada','child'] as const).entries()){
      const guest=performer(w,who)
      guest.position.copy(officeSpot)
      guest.position.x+=j?-1.77:1.77
      guest.rotation.y=j?.55:-.55
      root.add(guest);visitors.push(guest)
    }
  }
  const door=piece?.group
  const focus=door?.position??action
  const full=object.scale.clone()
  const forward=new T.Vector3()
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  const target=focus.clone()
  target.y+=1.17
  const view=new T.Vector3()
  function watching(){
    if(!door)return false
    const to=view.subVectors(target,c.position)
    if(to.length()>6.2)return false
    to.applyQuaternion(localRot.copy(c.quaternion).invert()).normalize()
    return to.z<-.83&&Math.abs(to.x)<Math.min(.5,c.aspect*.46)
  }
  // Phase 0 shows the object by its owner, 1 carries it, 2 returns it.
  function tick(t:number,dt:number){
    const here=s.index===index&&s.data.relay===-1
    const completed=s.index>index
    const phase=completed?3:here?s.page:0
    const play=s.active&&!s.onDuty&&(here||completed||id==='mall')
    root.visible=play
    if(!play)return
    officeSet?.restore(Math.max(0,s.index),dt,s.data.answers[5],s.done&&s.percent===100)
    if(id==='mall')officeSet!.group.visible=true
    worker.visible=here||completed||id==='mall'
    for(const guest of visitors)guest.visible=phase>=2
    if(door)door.visible=phase>=1||id==='apex'
    if(dawn){
      if(phase===1&&s.data.ready&&sunrise<0)sunrise=t
      dawn.intensity=sunrise<0?0:Math.max(0,Math.sin(Math.PI*Math.min(1,(t-sunrise)/7)))*3.1
    }
    const distanceToEnd=c.position.distanceTo(to)
    if(phase>=2){
      react(t,dt,distanceToEnd<6,completed)
      if(phase===2&&distanceToEnd<6)stand.rotation.y=turn(stand.rotation.y,angleTo(to,c.position),dt)
    }
    if(piece&&door?.visible){
      if(completed)sceneTime=4
      else if(phase===2||s.data.ready&&watching())sceneTime=Math.min(4,sceneTime+(reduced?4:dt))
      const branch=s.data.answers[[0,1,2,3,2,4][gallery]]??0
      piece.animate(t,reduced&&sceneTime>0?1:sceneTime/4,branch)
      if(!sounding&&sceneTime>0&&!completed){
        sounding=true
        w.play(id==='forest'?'brush':id==='valley'?'rustle':'filament',target,gallery+1)
      }
    }
    const distance=c.position.distanceTo(from)
    const lean=1-smoothstep(distance,1.2,5)
    const guestLook=phase===0&&lean>.025?c.position:phase===0?start:focus
    const parting=phase>=1&&!officeSet&&id!=='apex'?.49:0
    const turnAside=angleTo(offer,home)
    const x=home.x+sin(turnAside)*parting,z=home.z+cos(turnAside)*parting
    if(!w.blocked(x,home.y+1.6,z)&&Math.abs(w.floor(x,z)-home.y)<.2){
      worker.position.x=damp(worker.position.x,x,2.1,dt)
      worker.position.z=damp(worker.position.z,z,2.1,dt)
    }
    worker.rotation.y=turn(worker.rotation.y,angleTo(home,guestLook),dt)
    worker.rotation.x=damp(worker.rotation.x,phase===0?.077*lean:0,3.8,dt)
    if(last!==phase){
      if(phase===1&&last===0){took=t;w.play('handoff',from,material)}
      if(phase===2)carried=true
      if(phase===3&&last===2)w.play('swell',to,.86)
      last=phase
    }
    if(phase===2&&carried&&distanceToEnd<(id==='gallery'?2.35:4.2)){
      placed=t
      carried=false
      dispatch.copy(object.position)
      if(dispatch.distanceTo(c.position)>2)dispatch.copy(c.position)
      w.play('handoff',to,material)
    }
    const lamp=phase===0?from:to
    aura.visible=orbit.visible=here&&phase!==1
    aura.position.copy(lamp);orbit.position.copy(lamp)
    orbit.rotation.set(.38,t*.61,.18)
    aura.quaternion.copy(c.quaternion)
    aura.scale.setScalar(1+.045*sin(t*2.7))
    stand.visible=phase>=2
    supply.show(s.data.load)
    object.visible=here||completed
    lift.visible=object.visible
    if(!object.visible)return
    lift.position.copy(object.position).lerp(c.position,.18)
    lift.position.y+=.36
    const scale=.94+.025*sin(2*t)
    if(phase===0){
      object.position.copy(from)
      object.position.y+=sin(t*2)*.034
      object.rotation.set(-.1,turn(bearing,angleTo(from,c.position),lean)+.13*sin(t*.7),.045)
      object.scale.copy(full).multiplyScalar(scale*1.24)
    }else if(phase===1||phase===2&&carried){
      // A foreground carry anchor in lens space. The object stays upright
      // relative to the visitor, including while levitating or zooming.
      const rise=Math.tan(c.fov*Math.PI/360)
      const span=Math.min(.91,c.aspect)
      dest.set(.62*span*rise,-.31*rise+.012*sin(t*2.65),-1)
      dest.multiplyScalar(.62).applyQuaternion(c.quaternion).add(c.position)
      const u=took<0||reduced?1:smoothstep(t-took,0,.89)
      carry.lerpVectors(from,dest,u)
      carry.y+=.36*Math.sin(u*Math.PI)
      object.position.copy(carry)
      roll.set(-.16,.2+.17*sin(t*.6),.109+.033*sin(t*1.11))
      localRot.setFromEuler(roll).premultiply(c.quaternion)
      worldRot.setFromAxisAngle(forward.set(0,1,0),bearing)
      object.quaternion.slerpQuaternions(worldRot,localRot,u)
      object.scale.copy(full).multiplyScalar(T.MathUtils.lerp(1.19,.67*span*rise,u))
      object.visible=!w.rides.active&&!document.body.classList.contains('ascending')
    }else{
      const u=placed<0||reduced?1:smoothstep(t-placed,0,1.13)
      object.position.lerpVectors(dispatch,to,u)
      object.position.y+=.27*Math.sin(u*Math.PI)+.025*Math.sin(t*2)
      object.scale.copy(full).multiplyScalar(.4+.78*u)
      object.rotation.set(-.11,angleTo(to,c.position)+.14*sin(t*.9),id==='disc'?u*Math.PI*.5:.056)
    }
  }
  w.tick(tick)
  return {root,focus,offer,action,finish,
    performance:piece?{target,watching,get remaining(){return Math.ceil(4-sceneTime)}}:undefined
  }
}
