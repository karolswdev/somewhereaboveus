import * as T from 'three'
import type {Engine} from '../engine'
import type {Story} from '../story'
import {listeners} from './other-ear'
import {book} from './book'
import {attach,block,cast,hoop,painted,performer} from './cast'
import {answer} from './answers'
import {objectFor} from './objects'
import {theatre} from './theatres'
import {station,passing,onLocation} from './field'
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
  const officeSet=workbench.has(id)?office(id==='mall',s.data.prints):undefined
  const officeSpot=place(id==='mall'?offer:finish)
  if(officeSet){
    root.add(officeSet.group)
    officeSet.group.position.copy(officeSpot)
    if(id==='mall'){
      officeSet.group.position.set(13.13,0,-12)
      officeSet.group.rotation.y=-Math.PI/2
      const blocked=w.blocked.bind(w)
      w.blocked=(x,y,z,air=false)=>blocked(x,y,z,air)||root.visible&&y<4.64&&x>12.29&&Math.abs(z+12)<2.95
    }else{
      officeSet.group.rotation.y=angleTo(officeSpot,action)
      const blocked=w.blocked.bind(w)
      const side=sin(officeSet.group.rotation.y),front=cos(officeSet.group.rotation.y)
      w.blocked=(x,y,z,air=false)=>{
        const dx=x-officeSpot.x,dz=z-officeSpot.z
        return blocked(x,y,z,air)||root.visible&&y<officeSpot.y+2.6&&
          Math.abs(dx*front-dz*side)<1.39&&Math.abs(dx*side+dz*front)<.79
      }
    }
  }

  const worker=performer(w,role.role)
  worker.name=role.name
  const home=blocking(e,offer,start,id==='mall'?1.83:1.04)
  const clerk=id==='mall'?performer(w,'clerk'):undefined
  if(clerk){
    if(c.aspect<.82)home.set(11.94,0,-12.93)
    else home.set(11.62,0,-13.31)
    clerk.position.set(13.81,.16,-11.17)
    clerk.rotation.y=-Math.PI/2
    root.add(clerk)
  }
  if(c.aspect<.82&&['lobby','valley','gorge','cloud'].includes(id)){
    const angle=angleTo(offer,start)
    const x=offer.x-.91*sin(angle)+.26*cos(angle),z=offer.z-.91*cos(angle)-.26*sin(angle)
    if(!w.blocked(x,home.y+1.6,z)&&Math.abs(w.floor(x,z)-home.y)<.48)home.set(x,w.floor(x,z),z)
  }
  worker.position.copy(home)
  worker.rotation.y=id==='mall'?-1.07:angleTo(home,start)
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
  const base=(onLocation.has(id)?action:finish).clone()
  base.y-=1.55
  const passingThrough=passing.has(id)
  const supply=passingThrough?null:tester()
  if(id!=='maze'&&supply){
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
  if(passingThrough){
    // Project the little scene directly onto the landscape at the sound
    // source. In these rooms the prop stays in the hands of its owner.
    stand.position.copy(base)
    stand.position.y-=.91
    stand.rotation.y=angleTo(finish,action)
    root.add(stand)
  }
  const react=answer(w,stand)
  const object=objectFor(id,s.data.prints)
  const material=['emerge','organ','ritual','pool','citadel','gorge','forest','villa','cloud','disc','maze'].includes(id)?1:
    ['sanctum','lobby','cathedral','reservoir','pyramids','masks'].includes(id)?2:
    ['wardrobe','valley','terrace'].includes(id)?3:0
  const lift=passingThrough?undefined:new T.PointLight('#faddab',1.14,2)
  if(lift)root.add(lift)
  const dawn=id==='temple'?new T.DirectionalLight('#fff1bd',0):undefined
  if(dawn){dawn.position.set(-6,4,3);root.add(dawn)}
  // A possibility gives the witness a different light. Ease it away
  // on withdrawal without advancing the chapter or touching the save.
  const cool=new T.Color('#85dfff'),warm=new T.Color('#ffd399')
  let attention=0
  let sunrise=-1
  let sounding=false
  object.name='Lost property · '+role.item
  root.add(object)
  const bearing=angleTo(offer,start)
  const from=place(offer)
  from.y+=id==='mall'?1.163:1.29
  const to=base.clone()
  to.y+=id==='maze'?1.46:1.63
  const dest=new T.Vector3(),carry=new T.Vector3()
  const localRot=new T.Quaternion(),roll=new T.Euler()
  const dispatch=new T.Vector3()
  let carried=false
  let took=-1,placed=-1,last=-1,sceneTime=0
  const gallery=longScenes.indexOf(id)
  const visitors:ReturnType<typeof performer>[]=[]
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
  const cuff=new T.Vector3(),release=new T.Vector3(),releaseScale=new T.Vector3()
  const releaseRot=new T.Quaternion()
  let frame=1,available=false,approached=false,clerkFrame=131,skipped=false,clerkWait=0
  const tempo=role.role==='child'?31:role.role==='older'?21:role.role==='kit'?34:27
  const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
  const target=focus.clone()
  target.y+=1.17
  const view=new T.Vector3()
  const channel=listeners.indexOf(id)
  let tuning=0,transmitting=false,beckon=0,invited=false
  function tune(dt:number,free:boolean){
    if(channel<0||!worker.jewel)return -1
    const heard=s.data.heard&(1<<channel)
    const missingEnd=s.data.reverse===63&&!(s.data.heard&64)
    // Let the gesture finish against the listener. Only release the
    // head when the recording ends or the visitor moves away.
    if(transmitting&&!free&&c.position.distanceToSquared(worker.position)<20){
      worker.jewel.emissiveIntensity=2.2+3.1*s.tapeLevel()
      return -1
    }
    if(transmitting){
      transmitting=false
      tuning=0
    }
    const open=free&&s.data.relay===-1&&!s.onDuty&&(!heard||missingEnd)&&
      (s.index>index||s.index===index&&s.page>0)
    const aim=view.copy(worker.position)
    aim.y+=1.62*worker.scale.y
    const range=aim.distanceTo(c.position),near=range<4
    if(range>6)invited=false
    if(open&&near&&!invited){
      invited=true;beckon=1
      w.play('projector',aim,.93)
    }
    beckon=Math.max(0,beckon-dt*.72)
    if(open&&near)aim.project(c)
    const centred=open&&near&&aim.z<1&&Math.abs(aim.x)<.49&&Math.abs(aim.y)<.58
    const listening=centred&&e.velocity.lengthSq()<.13
    tuning=listening?Math.min(1,tuning+dt/1.82):Math.max(0,tuning-3*dt)
    worker.jewel.emissiveIntensity=heard&&!missingEnd?.45:1.75+11*tuning+7*Math.sin(Math.PI*beckon)
    if(tuning<1||!open)return -1
    transmitting=true
    if(heard)return 6
    if(!(s.data.reverse&(1<<channel))){
      s.data.reverse|=1<<channel
      s.save()
    }
    return channel
  }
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
    const level=clerk?s.tapeLevel():0
    const reel=s.reelTime()
    officeSet?.restore(Math.max(0,s.index),dt,s.data.answers[5],s.done&&s.percent===100,level,reel)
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
      react(t,dt,distanceToEnd<6||onLocation.has(id),completed)
      if(phase===2&&distanceToEnd<6)stand.rotation.y=turn(stand.rotation.y,angleTo(to,c.position),dt)
    }
    if(piece&&door?.visible){
      if(completed)sceneTime=4
      else if(phase===2||s.data.ready&&watching())sceneTime=Math.min(4,sceneTime+(reduced?4:dt))
      const branch=s.data.answers[[0,1,2,3,2,4][gallery]]??0
      if(last!==phase||!completed&&c.position.distanceToSquared(target)<28*28)
        piece.animate(t,reduced&&sceneTime>0?1:sceneTime/4,branch)
      if(!sounding&&sceneTime>0&&!completed){
        sounding=true
        w.play(id==='forest'?'brush':id==='valley'?'rustle':'filament',target,gallery+1)
      }
    }
    const distance=c.position.distanceTo(from)
    const lean=1-smoothstep(distance,1.2,5)
    const following=phase===1&&took>=0&&t-took<1.53
    // On the return visit the child hears the knock before we hear it.
    // Leave the ticket sleeve empty. The late shift looks back at us,
    // the departing visitor turns to the rail.
    const hearing=reel>=0&&!reduced
    const lookBack=hearing&&reel>=45.7&&(!s.data.answers[5]||reel<50)
    const guestLook=lookBack||beckon>0||tuning>.02||phase===0&&lean>.025||following?c.position:
      hearing?offer:phase===0?start:focus
    const parting=phase>=1&&!passingThrough&&!officeSet&&id!=='apex'?.49:0
    const turnAside=angleTo(offer,home)
    const x=home.x+sin(turnAside)*parting,z=home.z+cos(turnAside)*parting
    if(!w.blocked(x,home.y+1.6,z)&&Math.abs(w.floor(x,z)-home.y)<.2){
      worker.position.x=damp(worker.position.x,x,2.1,dt)
      worker.position.z=damp(worker.position.z,z,2.1,dt)
    }
    const response=s.considering
    attention=damp(attention,response<0?0:response?1:-1,4,dt)
    worker.face(angleTo(home,guestLook)+(reduced?0:attention*.19),dt)

    if(last!==phase){
      if(!passingThrough&&phase===1&&last===0){
        took=t
        skipped=frame<42
        release.copy(object.position)
        releaseRot.copy(object.quaternion)
        releaseScale.copy(object.scale)
        w.play('handoff',release,material)
      }
      if(phase===2&&!passingThrough)carried=true
      if(phase===3&&last===2)w.play('swell',to,.86)
      last=phase
    }
    // Two thresholds keep a stalled step from playing the reach back
    // and forth. Once the sleeve moves it can finish even if we stop.
    const near=c.position.distanceTo(home)
    if(near<5.4)approached=true
    if(near>6.25)approached=false
    if(distance<3.86&&near<4.6)available=true
    if(distance>4.65||near>5.3)available=false
    if(!reduced){
      const goal=passingThrough?(available?51:approached?28:1):phase===0?(here&&available?56:approached?28:1):skipped?1:144
      if(!passingThrough&&((phase!==0&&took<0)||completed))frame=144
      frame+=Math.sign(goal-frame)*Math.min(Math.abs(goal-frame),Math.min(dt,.1)*tempo)
      const listening=hearing?smoothstep(reel,.72,2.4)*(1-smoothstep(reel,56,60)):0
      worker.pose(listening?1+27*listening:frame,attention*.23+.19*tuning,-.025*sin(t*1.14)*lean-.09*tuning)
      if(clerk){
        clerkWait=available&&here?clerkWait+dt:0
        const regard=clerkWait>.2&&phase===0
        const receipt=took>=0?smoothstep(t-took,.2,.77)*(1-smoothstep(t-took,1.42,2.7)):0
        clerk.face(-1.94-(regard?.19:0),dt)
        clerkFrame=damp(clerkFrame,(regard?118:135)-receipt*21,2.1,dt)
        clerk.pose(clerkFrame,-.093*receipt,.025*level)
      }
      for(const [j,v] of visitors.entries()){
        if(!v.visible)continue
        const reach=smoothstep(6-distanceToEnd,0,3.8)
        const leave=s.data.answers[5]===1
        const towards=completed?(leave?start:c.position):s.considering===j?c.position:officeSpot
        v.face(angleTo(v.position,towards),dt)
        const chosen=smoothstep(j?attention:-attention,0,.8)
        v.pose(j?1+27*reach+chosen*14:134-23*reach-13*chosen,
          (j?1:-1)*.12*(1-chosen),.04*sin(t*(j?.83:.51))-.11*chosen)
      }
    }
    if(phase===2&&carried&&distanceToEnd<(id==='gallery'?2.35:4.2)){
      placed=t
      carried=false
      dispatch.copy(object.position)
      if(dispatch.distanceTo(c.position)>2)dispatch.copy(c.position)
      w.play('handoff',to,material)
    }
    stand.visible=phase>=2
    supply?.show(s.data.load)
    object.visible=here||completed
    if(lift)lift.visible=object.visible
    if(!object.visible)return
    if(lift){
      lift.color.copy(warm).lerp(cool,Math.max(0,attention))
      lift.intensity=1.14+3.1*Math.abs(attention)
      lift.position.copy(object.position).lerp(c.position,.18).lerp(view.copy(worker.position).setY(worker.position.y+1.23),Math.abs(attention)*.66)
      lift.position.y+=.36
    }
    const scale=.94+.025*sin(2*t)
    if(phase===0||passingThrough){
      object.position.copy(from)
      object.position.y+=sin(t*2)*(id==='mall'?.011:.034)
      object.rotation.set(-.1,turn(bearing,angleTo(from,c.position),lean)+.13*sin(t*.7),.045)
      if(id==='mall')object.rotation.set(-.6,-Math.PI/2,-.12,'YXZ')
      if(!reduced&&frame>28){
        // Draw the prop out of the bay into the articulated sleeve.
        // Transfer from its exact world transform if interrupted early.
        const u=smoothstep(frame,30,53)*smoothstep(near,.76,1.34)
        worker.wrist.getWorldPosition(cuff)
        const outward=id==='mall'?.098:.067
        cuff.x+=cos(worker.rotation.y)*outward
        cuff.z-=sin(worker.rotation.y)*outward
        cuff.y+=id==='mall'?.126:.198
        object.position.lerp(cuff,u)
        object.position.y+=.21*sin(u*Math.PI)
        if(id==='mall'){
          const delta=worker.rotation.y+Math.PI/2-.17
          object.rotation.set(-.6+.34*u,-Math.PI/2+u*Math.atan2(sin(delta),cos(delta)),-.12+.21*u,'YXZ')
        }
      }
      object.scale.copy(full).multiplyScalar(scale*(id==='mall'?.83:1.12))
    }else if(phase===1||phase===2&&carried){
      // A foreground carry anchor in lens space. The object stays upright
      // relative to the visitor, including while levitating or zooming.
      const rise=Math.tan(c.fov*Math.PI/360)
      const span=Math.min(.91,c.aspect)
      const paper=id==='mall'||id==='apex'
      dest.set((paper?.53:.62)*span*rise,(paper?-.22:-.31)*rise+.012*sin(t*2.65),-1)
      const stow=took<0?1:smoothstep(t-took,paper?2.45:1.75,paper?3.55:2.86)
      const reach=phase===2?1-smoothstep(distanceToEnd,4.2,6.6):0
      dest.y-=stow*(1-reach)*rise*1.72
      dest.multiplyScalar(.62).applyQuaternion(c.quaternion).add(c.position)
      const u=took<0||reduced?1:smoothstep(t-took,0,.89)
      carry.lerpVectors(release,dest,u)
      carry.y+=(paper?.115:.18)*sin(u*Math.PI)
      object.position.copy(carry)
      roll.set(-.16,.2+.17*sin(t*.6),.109+.033*sin(t*1.11))
      localRot.setFromEuler(roll).premultiply(c.quaternion)
      object.quaternion.slerpQuaternions(releaseRot,localRot,u)
      object.scale.copy(full).multiplyScalar((paper?1.06:.67)*span*rise).lerp(releaseScale,1-u)
      object.visible=(stow<1||reach>0)&&!w.rides.active&&!document.body.classList.contains('ascending')
      if(lift)lift.intensity*=1-stow*(1-reach)
    }else{
      const u=placed<0||reduced?1:smoothstep(t-placed,0,1.13)
      object.position.lerpVectors(dispatch,to,u)
      object.position.y+=.27*Math.sin(u*Math.PI)+.025*Math.sin(t*2)
      object.scale.copy(full).multiplyScalar(.4+.78*u)
      object.rotation.set(-.11,angleTo(to,c.position)+.14*sin(t*.9),id==='disc'?u*Math.PI*.5:.056)
    }
  }
  w.tick(tick)
  return {root,worker,tune,focus,offer,action,finish,
    performance:piece?{target,watching,get remaining(){return Math.ceil(4-sceneTime)}}:undefined
  }
}
