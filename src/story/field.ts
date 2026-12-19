import * as T from 'three'
import type {Engine} from '../engine'
import type {World} from '../world'

// Middle scenes use the instrument, landscape or ride at that address.
export const tasks:Record<string,string>={
  mall:'Go up the right escalator. Step onto the upper gallery.',
  emerge:'Look up into the vault from the light. Hold for three seconds.',
  sanctum:'At the lamp, levitate beneath the beams.',
  arcade:'Sound the vault with {act} under the coloured glass.',
  lobby:'Look down into the pool from the light. Hold for three seconds.',
  suite:'Slow the tape with Dream Time by the light.',
  wardrobe:'Brush past the coats to reach the next lamp.',
  procession:'Stand still on the light for five seconds. Let the shadows pass.',
  curtain:'Look up from the lamp at the hanging moons for three seconds.',
  organ:'Face the organ on the left. Play 1, 3, 5, 8 in order.',
  cathedral:'Use {act} at the light to send a note down the cable.',
  ritual:'At the lamp, levitate over the ring.',
  pool:'Look down into the water from the light for three seconds.',
  gallery:'Walk under the waterfall on the right.',
  valley:'Follow the procession to the light and look back at the entrance.',
  reservoir:'Slow the rain with Dream Time at the lamp.',
  citadel:'Look up at the rising water from the light for three seconds.',
  bubbles:'Tap a low bubble nearby or sprint into one to pop it.',
  spores:'At the lamp, levitate into the mist.',
  desert:'Walk to the light. Look down at the foundations for three seconds.',
  park:'Climb the left stairs by the loop. Board with {act} and ride a full circuit.',
  gorge:'Go to the light and turn back to face the way you came.',
  pyramids:'Stand still at the light for eight seconds or sound the beams with {act}.',
  forest:'At the light, use {act} to knock on the door.',
  temple:'At the light, levitate beside the towers.',
  canal:'Look down from the lamp for three seconds to read the bill.',
  villa:'Slow the recording with Dream Time at the lamp.',
  cloud:'At the light, use {act} to close the circuit.',
  spires:'Walk straight into the orange chute. Ride it to the bottom.',
  masks:'Approach the fountain and sound the masks with {act}.',
  apex:'At the light, look towards the ceiling for three seconds.',
  terrace:'Look down at the tiles from the light for three seconds.',
  disc:'Cross the bridge and use {act} at the lamp to mend the contact.',
  maze:'At the light, look up after the guide for three seconds.'
}

export function station(e:Engine,page:number){
  const w=e.world
  if(w.id==='gallery'&&page===2)return new T.Vector3(4.53,w.floor(4.53,-9.6)+1.55,-9.6)
  if(w.id==='desert'&&page===2)return new T.Vector3(-1.6,w.floor(-1.6,-9)+1.55,-9)
  if(w.id==='mall'&&page===0)return new T.Vector3(4.5,1.55,11.9)
  if(w.id==='mall'&&page===2)return new T.Vector3(1.05,6.75,-29.65)
  if(w.id==='spires'&&page===0)return new T.Vector3(-3.1,41.55,19.5)
  if(w.id==='spires')return page===2?new T.Vector3(5,41.5,20.86):new T.Vector3(0,41.5,17.4)
  if(page===1){
    const fixed:Record<string,number[]>={
      mall:[6.37,6.87,-28],organ:[-5.7,1.67,9.7],gallery:[4.53,1.67,-7.91],
      park:[-10.5,2.7,3.3],masks:[0,1.67,6],disc:[0,1.67,11]
    }
    const p=fixed[w.id]
    if(p)return new T.Vector3(p[0],p[1],p[2])
  }
  const p=e.track.getPointAt([.17,.48,.8][page])
  p.y=w.floor(p.x,p.z)+1.55
  return p
}

export function instrument(id:string){
  if(['sanctum','ritual','spores','temple'].includes(id))return 'Levitate'
  if(['suite','reservoir','villa'].includes(id))return 'Dream Time'
}

// A suspended miniature of the brass rings around the mall's ceiling glass.
export function makeLamp(w:World,answers:number[]){
  const g=new T.Group()
  g.name='Ada’s lamp'
  const cool=w.id==='disc'&&answers[4]===1
  const gold=new T.MeshBasicMaterial({color:cool?0x88baff:0xffcc75,toneMapped:false})
  const glass=new T.MeshBasicMaterial({color:0xfff6cf,toneMapped:false})
  const heart=new T.Mesh(new T.OctahedronGeometry(.15),glass)
  heart.scale.y=1.65
  g.add(heart)
  const rings=[.32,.42].map((r,i)=>{
    const m=new T.Mesh(new T.TorusGeometry(r,.013,6,56),gold)
    m.rotation.x=i*.8
    g.add(m)
    return m
  })
  for(const s of [-1,1]){
    const bead=new T.Mesh(new T.OctahedronGeometry(.045),gold)
    bead.position.y=s*.52
    g.add(bead)
  }
  if(w.id==='cloud'){
    // Kit's little window. A loaf from home, or a new star.
    const sky=answers[3]===1
    const token=new T.Mesh(sky?new T.OctahedronGeometry(.2):new T.SphereGeometry(.18,20,10),sky?glass:gold)
    token.scale.set(sky?.65:1.55,sky?1.7:.7,1)
    token.position.y=.99
    g.add(token)
    w.tick(t=>{token.rotation.y=t*.66})
  }
  if(w.id==='villa'){
    const cloth=new T.Mesh(new T.PlaneGeometry(1.3,.52,16,6),new T.MeshBasicMaterial({color:0xe47752,side:T.DoubleSide}))
    cloth.position.y=-.91
    g.add(cloth)
    const points=cloth.geometry.attributes.position
    w.tick(t=>{
      for(let j=0;j<points.count;j++)points.setZ(j,.11*Math.sin(t*1.6+points.getX(j)*5))
      points.needsUpdate=true
    })
    if(answers[2])for(let i=0;i<17;i++){
      const reed=new T.Mesh(new T.ConeGeometry(.026,.26,5),gold)
      reed.position.set((i-8)*.071,-.64,.09)
      reed.rotation.z=Math.sin(i)*.27
      g.add(reed)
    }
  }
  w.scene.add(g)
  w.tick(t=>{
    if(!g.visible)return
    rings[0].rotation.y=t*.68
    rings[1].rotation.y=-t*.47
    heart.position.y=.045*Math.sin(t*2.7)
    heart.rotation.y=t
  })
  return g
}

export function direction(e:Engine,point:T.Vector3){
  const p=e.camera.position,dx=point.x-p.x,dz=point.z-p.z
  const turn=Math.atan2(dx,-dz)+e.yaw
  const side=Math.cos(turn)<-.78?'Behind you':Math.abs(Math.sin(turn))<.25?'Ahead':Math.sin(turn)>0?'Right':'Left'
  return side+' · '+Math.ceil(Math.hypot(dx,dz))+' m'+(point.y>p.y+3?' · above':point.y<p.y-3?' · below':'')
}
