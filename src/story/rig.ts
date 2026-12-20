import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {casting} from '../materials/castings'
import {pilgrim} from '../materials/drapery'
import type {World} from '../world'

const {scene:kit}=await casting('night')
const paint=(color:string,shine=.16,metalness=.28)=>
  new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:shine,metalness,roughness:.43})
function put(parent:T.Object3D,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){
  const piece=new T.Mesh(g,m)
  piece.position.set(x,y,z);parent.add(piece)
  return piece
}
const box=(p:T.Object3D,m:T.Material,x:number,y:number,z:number,a:number,b:number,c:number)=>put(p,new T.BoxGeometry(a,b,c),m,x,y,z)
function cast(parent:T.Object3D,name:string,m:T.Material){
  const g=(kit.getObjectByName(name) as T.Mesh).geometry
  g.userData.shared=true
  return put(parent,g,m)
}
// Joinery is merged by material so a set costs a handful of draws.
function merge(from:T.Group,into:T.Object3D){
  const bins=new Map<T.Material,T.BufferGeometry[]>()
  for(const item of from.children as T.Mesh[]){
    item.updateMatrix()
    const m=item.material as T.Material
    if(!bins.has(m))bins.set(m,[])
    bins.get(m)!.push(item.geometry.applyMatrix4(item.matrix))
  }
  for(const [m,parts] of bins){
    const mesh=put(into,mergeGeometries(parts),m)
    mesh.castShadow=mesh.receiveShadow=true
    for(const part of parts)part.dispose()
  }
}

/** The machine. One and the same in every room: it is always already there. */
export function recorder(){
  const deck=new T.Group()
  deck.name='Recorder'
  const timber=paint('#733327',.18,.19),brass=paint('#f6b55e',.44,.68)
  const nickel=paint('#d1c3aa',.32,.56),ebony=paint('#170f1c',.09,.21)
  const ruby=paint('#ff3411',2)
  cast(deck,'Wood',timber);cast(deck,'Black',ebony);cast(deck,'Chrome',nickel)
  cast(deck,'Enamel',paint('#b7ae91',.22,.16));cast(deck,'Oxide',paint('#501e15',.16,.09))
  cast(deck,'Gilt',brass);cast(deck,'Backlight',paint('#ffca8d',1.22,.02));cast(deck,'Ruby',ruby)
  const reels=[-1,1].map(side=>{
    const wheel=new T.Group()
    wheel.position.set(.183*side,.054,.151)
    deck.add(wheel)
    cast(wheel,'Spool',nickel);cast(wheel,'Core',ebony);cast(wheel,'Lip',brass)
    const needle=cast(deck,'Needle',ebony)
    needle.position.set(.119*side,-.19,.137)
    return {wheel,needle}
  })
  let level=0
  return {deck,
    /** Reels wind only while tape is moving. The needles read what the tape hears. */
    run(dt:number,moving:number,heard:number){
      level=T.MathUtils.damp(level,heard,heard>level?26:7,dt)
      reels.forEach(({wheel,needle},j)=>{
        wheel.rotation.z-=dt*moving*.14/(j?.088:.123)
        needle.rotation.z=.68-level*1.38*(j?.92:1)
      })
      ruby.emissiveIntensity=moving?1.4+.9*Math.sin(performance.now()*.004):.25
    }}
}

/** A microphone on a stand, the machine on its case, a cross of tape on the floor. */
export function station(){
  const group=new T.Group()
  group.name='Station'
  const parts=new T.Group()
  const steel=paint('#8d8791',.1,.7),black=paint('#16121d',.05,.2),tape=paint('#e9e2cf',.5,0)
  const leather=paint('#5a2f2a',.12,.1)
  // Tripod, pole, shock mount.
  const up=new T.Vector3(0,1,0)
  for(let i=0;i<3;i++){
    const a=i*2.094+.4,foot=new T.Vector3(.3*Math.sin(a),.01,.3*Math.cos(a)),top=new T.Vector3(0,.34,0)
    const leg=put(parts,new T.CylinderGeometry(.009,.011,foot.distanceTo(top),8),steel)
    leg.position.copy(foot).add(top).multiplyScalar(.5)
    leg.quaternion.setFromUnitVectors(up,top.clone().sub(foot).normalize())
  }
  put(parts,new T.CylinderGeometry(.013,.016,1.22,10),steel,0,.86,0)
  put(parts,new T.CylinderGeometry(.026,.026,.07,12),black,0,.33,0)
  const ring=put(parts,new T.TorusGeometry(.062,.006,6,24),steel,0,1.5,.02)
  ring.rotation.y=Math.PI/2
  const body=put(parts,new T.CylinderGeometry(.024,.021,.19,14),paint('#c9c2b4',.2,.75),0,1.5,.02)
  body.rotation.x=Math.PI/2
  const grille=put(parts,new T.SphereGeometry(.031,14,10),paint('#3b3642',.12,.6),0,1.5,.125)
  grille.scale.z=1.25
  // The transit case the machine sits on, and its strap.
  box(parts,leather,.62,.2,.02,.5,.4,.34)
  for(const y of [.03,.37])box(parts,steel,.62,y,.02,.52,.014,.36)
  // Two strips of white tape: where to put your feet.
  for(const r of [.785,-.785]){
    const strip=box(parts,tape,0,.006,.62,.34,.004,.045)
    strip.rotation.y=r
  }
  merge(parts,group)
  // The cable sags from the microphone to the machine.
  const cable=put(group,new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(0,1.48,-.07),new T.Vector3(.02,1.2,-.05),new T.Vector3(.08,.5,.0),
    new T.Vector3(.2,.03,.16),new T.Vector3(.5,.02,.3),new T.Vector3(.62,.44,.12)
  ]),28,.006,5),black)
  cable.castShadow=true
  const machine=recorder()
  machine.deck.scale.setScalar(.62)
  machine.deck.position.set(.62,.41,.0)
  machine.deck.rotation.x=-Math.PI/2
  group.add(machine.deck)
  // Her card, clipped to the pole.
  const card=put(group,new T.PlaneGeometry(.125,.075),new T.MeshStandardMaterial({color:'#f4ecd8',emissive:'#f4ecd8',emissiveIntensity:.55,side:T.DoubleSide,roughness:.9}),.02,1.18,.03)
  card.rotation.set(-.2,0,.06)
  const lamp=paint('#ff3b1c',2.4,0)
  put(group,new T.SphereGeometry(.011,8,6),lamp,0,1.535,.0)
  const halo=new T.PointLight('#ffb38a',.9,4.2,1.8)
  halo.position.set(.2,1.2,.4)
  group.add(halo)
  return {group,run:machine.run,lamp,card}
}

/** A card she dropped. It catches a little light and nothing else gives it away. */
export function looseCard(){
  const m=new T.MeshStandardMaterial({color:'#f4ecd8',emissive:'#fff1cf',emissiveIntensity:.7,roughness:.9,side:T.DoubleSide})
  const card=new T.Mesh(new T.PlaneGeometry(.2,.125),m)
  card.rotation.set(-Math.PI/2+.05,0,.5,'YXZ')
  card.name='Loose card'
  return card
}

/** The bay under the right-hand gallery of the mall. */
export function bay(){
  const group=new T.Group()
  group.name='Lost and Found'
  const timber=paint('#733327',.18,.19),brass=paint('#f6b55e',.44,.68)
  const blue=paint('#122b53',.27,.1),trim=paint('#441e20')
  const shade=paint('#220f20',.23,.04),light=paint('#ffca8d',1.22,.02)
  const panels=new T.Group()
  box(panels,timber,0,.49,0,2.52,.94,.77)
  for(const y of [.08,.87,1.04])box(panels,brass,0,y,0,2.64,.045,.85)
  box(panels,trim,0,.98,0,2.72,.1,.92)
  box(panels,blue,0,.475,.394,1.94,.69,.04)
  for(const s of [-1,1])for(let i=0;i<5;i++)box(panels,brass,s*(1.008+i*.052),.47,.391,.019,.7,.038)
  box(panels,shade,0,3.29,-.317,3.38,.49,.18)
  for(const s of [-1,1])box(panels,brass,0,3.29+s*.23,-.202,3.47,.019,.027)
  box(panels,shade,0,2.29,-1.47,5.85,4.58,.22)
  box(panels,shade,0,4.07,-.32,5.84,1.14,2.42)
  box(panels,timber,0,3.57,-.39,5.94,.18,2.76)
  box(panels,trim,0,.012,.06,5.72,.021,3.1)
  for(let i=0;i<64;i++)box(panels,timber,(i-31.5)*.09,4.08,.91,.047,1,.053)
  for(const side of [-1,1]){
    const x=side*2.52
    box(panels,shade,x,1.77,-.34,.71,3.54,2.25)
    for(let j=0;j<7;j++)box(panels,brass,x+(j-3)*.1,1.76,.81,.032,3.46,.041)
    box(panels,light,x-side*.425,1.81,.78,.045,2.84,.045)
    box(panels,timber,side*1.81,.51,-.015,1.02,1.02,.76)
    box(panels,trim,side*1.81,.99,0,1.08,.097,.94)
    const x1=1.773*side
    box(panels,brass,x1,2.84,.104,.018,1.22,.018)
    put(panels,new T.SphereGeometry(.162,22,18),light,x1,2.17,.105)
    const lamp=new T.PointLight('#ffbb7a',2.45,3.85)
    lamp.position.set(x1,2.11,.26);group.add(lamp)
  }
  // The back wall is drawers. Things that were handed in and never asked for.
  for(let i=0;i<11;i++)for(let j=0;j<9;j++){
    const x=(i-5)*.378,y=.77+j*.283
    box(panels,(i+j*3)%7===0?timber:trim,x,y,-1.32,.361,.263,.086)
    box(panels,brass,x,y,-1.261,.109,.055,.024)
  }
  merge(panels,group)
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=128
  const c=canvas.getContext('2d')!
  c.fillStyle='#281526';c.fillRect(0,0,1024,128)
  c.strokeStyle='#ffe5b6';c.lineWidth=4;c.strokeRect(7,7,1010,114)
  c.font='500 65px "DM Sans", sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#ffe5b6';c.fillText('L O S T    &    F O U N D',512,68,952)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  put(group,new T.PlaneGeometry(3.24,.409),new T.MeshBasicMaterial({map}),0,3.29,-.215)
  const machine=recorder()
  machine.deck.position.set(.13,1.31,-.137)
  machine.deck.rotation.x=-.26
  group.add(machine.deck)
  // The claim ticket, tied to the handle.
  const ticket=put(group,new T.PlaneGeometry(.11,.2),new T.MeshStandardMaterial({color:'#f1d9a0',emissive:'#f1d9a0',emissiveIntensity:.5,side:T.DoubleSide}),-.42,1.17,.2)
  ticket.rotation.set(-1.2,.3,.2)
  return {group,run:machine.run}
}

// The hood nods and turns in the vertex shader (surfaces.ts, kind 'robe'):
// a rotation about X through y=1.33, then a turn about Y, then a small sway.
// Above 1.58 m the nod and turn are rigid, so one matrix follows them for
// anything worn on the head (measured: under 2 mm). Nothing may be parented to the robe without it.
const pivot=new T.Matrix4().makeTranslation(0,1.33,0),nod=new T.Matrix4(),turn=new T.Matrix4()
const back=new T.Matrix4().makeTranslation(0,-1.33,0),sway=new T.Matrix4()
export function headSocket(w:World,actor:T.Group){
  const robe=actor.children[0] as T.Mesh
  const motion=robe.userData.motion as T.Vector3
  const socket=new T.Group()
  socket.name='Head socket'
  socket.matrixAutoUpdate=false
  actor.add(socket)
  const follow=()=>{
    const tm=w.u.tm.value
    const breeze=tm*1.16+actor.position.x+actor.position.z*.71
    robe.updateMatrix()
    nod.makeRotationX(motion.x)
    turn.makeRotationY(motion.y)
    // The shader adds its sway last, weighted by height: .62 at ear level.
    sway.makeTranslation(0,0,.011*.62*Math.sin(breeze+tm*.52))
    socket.matrix.copy(robe.matrix).multiply(sway).multiply(turn).multiply(pivot).multiply(nod).multiply(back)
    socket.matrixWorldNeedsUpdate=true
  }
  return {socket,follow}
}

/** The small one. An ordinary robe, three-quarter height, wearing her headphones. */
export function listener(w:World){
  const actor=pilgrim(w,'#5d74b8',2.2,false,null)
  actor.scale.setScalar(.72)
  actor.name='The small one'
  const {socket,follow}=headSocket(w,actor)
  const finish={brass:paint('#f0b875',.39,.68),shell:paint('#713332',.14,.42),felt:paint('#24111d',.13,.04),ruby:paint('#ff6239',1.8,.24)}
  for(const [part,dye] of Object.entries(finish))cast(socket,'Monitor_'+part,dye).castShadow=true
  const motion=(actor.children[0] as T.Mesh).userData.motion as T.Vector3
  let bow=0,target=0,last=-1
  // Runs after the robe's own gait, which writes a fresh bow every frame.
  // The turn of the head is left entirely to that gait: it damps from its
  // own last value, so anything added here would accumulate.
  w.gaits.push(t=>{
    const dt=last<0?0:Math.min(.06,Math.max(0,t-last))
    last=t
    bow=T.MathUtils.damp(bow,target,target>bow?16:5,dt)
    target=T.MathUtils.damp(target,0,7,dt)
    motion.x+=bow
    follow()
  })
  return Object.assign(actor,{
    /** One nod for one footstep. */
    nod(depth=.3){target=depth}
  })
}
