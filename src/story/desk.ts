import * as T from 'three'
import {attach,block,painted} from './cast'
import {casting} from '../materials/castings'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sketch,type Print} from './prints'
import {objectFor} from './objects'

const {scene:kit}=await casting('night')
function fitting(parent:T.Group,name:string,material:T.Material){
  const g=(kit.getObjectByName(name) as T.Mesh).geometry
  g.userData.shared=true
  const piece=attach(parent,g,material,0,0,0)
  piece.name=name
  return piece
}

export function sign(text:string,ink='#42220d',paper='#ffe1a3'){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=128
  const c=canvas.getContext('2d')!
  c.fillStyle=paper;c.fillRect(0,0,1024,128)
  c.strokeStyle=ink;c.lineWidth=4;c.strokeRect(7,7,1010,114)
  c.font='500 65px "DM Sans", sans-serif'
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=ink;c.fillText(text,512,68,952)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshBasicMaterial({map})
}

// A child's blueprint is a route map. Thirty-four brass eyelets sit on the
// street, each lit by the chapter whose worker has been relieved.
export function office(recess=false,prints:Print[]=[]){
  const group=new T.Group()
  const timber=painted('#733327',.18,.19),brass=painted('#f6b55e',.44,.68)
  const blue=painted('#122b53',.27,.1),trim=painted('#441e20')
  block(group,timber,0,.49,0,2.52,.94,.77)
  for(const y of [.08,.87,1.04])block(group,brass,0,y,0,2.64,.045,.85)
  block(group,trim,0,.98,0,2.72,.1,.92)
  block(group,blue,0,.475,.394,1.94,.69,.04)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)block(group,brass,s*(1.008+i*.052),.47,.391,.019,.7,.038)
  }
  const header=recess?3.29:2.38
  const shade=painted('#220f20',.23,.04)
  const lightbox=painted('#ffca8d',1.22,.02)
  const front=sign('L O S T    &    F O U N D','#ffe5b6','#281526')
  block(group,shade,0,header,-.317,3.38,.49,.18)
  for(const s of [-1,1])block(group,brass,0,header+s*.23,-.202,3.47,.019,.027)
  attach(group,new T.PlaneGeometry(3.24,.409),front,0,header,-.215)
  if(!recess){
    for(const side of [-1,1]){
      block(group,timber,side*1.16,1.66,-.32,.081,1.31,.09)
      block(group,brass,side*1.16,1.66,-.267,.022,1.31,.018)
    }
  }
  if(recess){
    const panels=new T.Group()
    // A six-metre bay beneath the balcony. The coffer meets the soffit,
    // a bank of numbered drawers fills the back wall behind the attendant.
    block(panels,shade,0,2.29,-1.47,5.85,4.58,.22)
    block(panels,shade,0,4.07,-.32,5.84,1.14,2.42)
    block(panels,timber,0,3.57,-.39,5.94,.18,2.76)
    block(panels,trim,0,.012,.06,5.72,.021,3.1)
    for(const z of [.99,1.33,1.39])block(panels,brass,0,.027,z,5.72,.012,.016)
    for(let i=0;i<64;i++){
      const x=(i-31.5)*.09
      block(panels,timber,x,4.08,.91,.047,1,.053)
    }
    for(const side of [-1,1]){
      const x=side*2.52
      block(panels,shade,x,1.77,-.34,.71,3.54,2.25)
      for(let j=0;j<7;j++)block(panels,brass,x+(j-3)*.1,1.76,.81,.032,3.46,.041)
      for(const h of [.14,3.37])block(panels,timber,x,h,.8,.82,.22,.21)
      block(panels,lightbox,x-side*.425,1.81,.78,.045,2.84,.045)
      block(panels,timber,side*1.81,.51,-.015,1.02,1.02,.76)
      for(let j=0;j<13;j++)block(panels,brass,side*1.81+(j-6)*.076,.56,.365,.019,.68,.018)
      block(panels,trim,side*1.81,.99,0,1.08,.097,.94)
      const x1=1.773*side
      block(panels,brass,x1,2.84,.104,.018,1.22,.018)
      attach(group,new T.SphereGeometry(.162,22,18),lightbox,x1,2.17,.105)
      attach(group,new T.CylinderGeometry(.063,.106,.114,20),brass,x1,2.33,.105)
      const lamp=new T.PointLight('#ffbb7a',2.45,3.85)
      lamp.position.set(x1,2.11,.26);group.add(lamp)
    }
    for(let i=0;i<11;i++)for(let j=0;j<9;j++){
      const x=(i-5)*.378,y=.77+j*.283
      block(panels,(i+j*3)%7===0?timber:trim,x,y,-1.32,.361,.263,.086)
      block(panels,brass,x,y,-1.261,.109,.055,.024)
      block(panels,shade,x,y,-1.245,.077,.034,.01)
    }
    for(const y of [.052,.886,1.038,3.573,3.661])block(panels,brass,0,y,y>2?1.012:.48,y>2?5.95:4.54,.022,.021)
    for(const x of [-2.12,2.12])block(panels,brass,x,2.21,.02,.031,2.38,.05)
    for(let i=0;i<3;i++){
      const x=1.47+.042*i,w=.62-i*.083
      block(panels,i%2?timber:blue,x,1.145+i*.207,-.038,w,.195,.468)
      for(const d of [-1,1])block(panels,brass,x+d*w*.26,1.145+i*.207,-.038,.021,.201,.48)
    }
    // Batch the joinery by material, including the drawer labels.
    const batches=new Map<T.Material,T.BufferGeometry[]>()
    for(const item of panels.children as T.Mesh[]){
      item.updateMatrix()
      const m=item.material as T.Material
      if(!batches.has(m))batches.set(m,[])
      batches.get(m)!.push(item.geometry.applyMatrix4(item.matrix))
    }
    for(const [m,parts] of batches){
      attach(group,mergeGeometries(parts),m,0,0,0)
      for(const part of parts)part.dispose()
    }
  }
  const drawing=document.createElement('canvas')
  drawing.width=1024;drawing.height=360
  const c=drawing.getContext('2d')!
  c.fillStyle='#ffecb3';c.fillRect(0,0,1024,360)
  c.strokeStyle='#184796';c.lineWidth=4;c.lineCap='round';c.lineJoin='round'
  c.beginPath()
  for(let i=0;i<=100;i++){
    const a=2*Math.PI*i/100
    c.lineTo(512+392*Math.cos(a)+Math.sin(a*21)*4,180+121*Math.sin(a)+Math.sin(a*13)*3)
  }
  c.stroke()
  for(let i=0;i<8;i++){
    const x=268+63*i,y=217-Math.sin(i*37)*15,h=30+(i*29)%51
    c.beginPath()
    c.moveTo(x,y);c.lineTo(x+2,y-h);c.lineTo(x+27,y-h-25)
    c.lineTo(x+48,y-h);c.lineTo(x+53,y);c.closePath();c.stroke()
    c.strokeRect(x+14,y-24,12,23)
  }
  c.fillStyle=c.strokeStyle='#a03625'
  sketch(c,prints,290,101,442,134)
  const plan=new T.CanvasTexture(drawing);plan.colorSpace=T.SRGBColorSpace;plan.anisotropy=4
  attach(group,new T.PlaneGeometry(1.86,.65),new T.MeshBasicMaterial({map:plan}),0,.476,.417)
  const eyes=new T.InstancedMesh(new T.CircleGeometry(.019,12),new T.MeshBasicMaterial(),34)
  const matrix=new T.Matrix4(),on=new T.Color('#ff9b40').multiplyScalar(2.4),off=new T.Color('#222044')
  for(let i=0;i<34;i++){
    const a=2*Math.PI*i/34
    eyes.setMatrixAt(i,matrix.makeTranslation(.712*Math.cos(a),.475+.218*Math.sin(a),.42))
  }
  group.add(eyes)
  const bell=attach(group,new T.SphereGeometry(.125,20,10),brass,-.84,1.086,.16)
  bell.scale.y=.74
  attach(group,new T.CylinderGeometry(.026,.015,.07),trim,-.84,1.196,.16)
  const pen=attach(group,new T.CylinderGeometry(.014,.014,.32,8),blue,.56,1.086,.17)
  pen.rotation.z=1.58;pen.rotation.y=.62
  const door=new T.Group()
  door.position.set(-.334,1.053,-.32)
  group.add(door)
  block(door,blue,.334,.455,0,.662,.91,.053)
  for(const y of [.24,.68])block(door,timber,.335,y,.035,.532,.364,.02)
  attach(door,new T.SphereGeometry(.043,12,8),brass,.553,.455,.086)
  const deck=new T.Group()
  deck.position.set(.13,1.31,-.137)
  deck.rotation.x=-.26
  group.add(deck)
  deck.name='Recorder'
  const nickel=painted('#d1c3aa',.32,.56),ebony=painted('#170f1c',.09,.21)
  fitting(deck,'Wood',timber)
  fitting(deck,'Black',ebony)
  fitting(deck,'Chrome',nickel)
  fitting(deck,'Enamel',painted('#b7ae91',.22,.16))
  fitting(deck,'Oxide',painted('#501e15',.16,.09))
  fitting(deck,'Gilt',brass)
  fitting(deck,'Backlight',lightbox)
  fitting(deck,'Ruby',painted('#ff3411',2))
  const reels=[-1,1].map(side=>{
    const wheel=new T.Group()
    wheel.position.set(.183*side,.054,.151)
    deck.add(wheel)
    fitting(wheel,'Spool',nickel)
    fitting(wheel,'Core',ebony)
    fitting(wheel,'Lip',brass)
    const needle=fitting(deck,'Needle',ebony)
    needle.position.set(.119*side,-.19,.137)
    return {wheel,needle}
  })
  // The desk is a working miniature railway. The two sides of the ticket
  // both fit here, and the same door now opens towards the morning shift.
  const rail=new T.Group()
  rail.name='Last train'
  group.add(rail)
  rail.position.set(0,1.076,.22)
  for(const z of [-.049,.049])block(rail,brass,0,.01,z,2.52,.012,.014)
  const coaches:T.Group[]=[]
  const light=painted('#ffca69',1.31)
  for(let i=0;i<4;i++){
    const car=new T.Group()
    rail.add(car);coaches.push(car)
    block(car,i===0?timber:blue,0,.086,0,.296,.107,.166)
    block(car,brass,0,.188,0,.314,.024,.18)
    for(const x of [-.099,0,.099]){
      block(car,light,x,.143,.082,.062,.054,.013)
      attach(car,new T.CylinderGeometry(.036,.036,.16,10),trim,x,.038,0).rotation.x=Math.PI/2
    }
    if(i===0)attach(car,new T.CylinderGeometry(.032,.024,.079,10),brass,.097,.222,0)
  }
  const lamp=new T.Group()
  lamp.name='Late shift'
  group.add(lamp)
  lamp.position.set(1.11,1.064,.13)
  attach(lamp,new T.CylinderGeometry(.029,.086,.36,16),brass,0,.191,0)
  attach(lamp,new T.CylinderGeometry(.103,.178,.184,24),light,0,.425,0)
  const rota=attach(group,new T.PlaneGeometry(3.27,.421),sign('O P E N','#174587','#fff4e1'),0,header,-.207)
  rota.name='Day off'
  const pears=objectFor('arcade')
  pears.position.set(-.56,1.244,.08)
  group.add(pears)
  const early=new T.PointLight('#ffe3a2',0,4)
  early.position.set(1.08,1.45,.36)
  group.add(early)
  let count=-1,departure=0
  function restore(n:number,dt:number,ending:number|undefined,morning:boolean,level:number,seconds:number){
    door.visible=!recess||n===34
    deck.visible=!door.visible
    reels.forEach(({wheel,needle},j)=>{
      // Equal linear transport speed over the two different winding radii.
      wheel.rotation.z-=dt*.14/(j?.088:.123)
      needle.rotation.z=T.MathUtils.damp(needle.rotation.z,.68-level*1.38,j?12:19,dt)
    })
    rota.visible=pears.visible=morning
    lamp.visible=ending===0&&!morning
    rail.visible=ending===1&&!morning
    const open=seconds<0?0:T.MathUtils.smoothstep(seconds,44,55)*(1-T.MathUtils.smoothstep(seconds,57,60))
    early.intensity=morning?3.5+open*2.7:lamp.visible?1.32+open*.84:0
    if(rail.visible){
      departure=(departure+dt*.375)%3.89
      coaches.forEach((car,i)=>{
        const x=departure-i*.335-1.42
        car.position.x=x
        car.scale.setScalar(1-T.MathUtils.smoothstep(Math.abs(x),.87,1.21))
      })
    }
    const lamps=seconds<0?n:Math.min(34,1+Math.floor(seconds*34/56))
    if(lamps!==count){
      count=lamps
      for(let j=0;j<34;j++)eyes.setColorAt(j,j<lamps?on:off)
      eyes.instanceColor!.needsUpdate=true
    }
    door.rotation.y=T.MathUtils.damp(door.rotation.y,n===34?-1.42:0,2.2,dt)
  }
  return {group,restore}
}

// A bank of small shop windows is the electrician's load tester.
export function tester(){
  const group=new T.Group(),brass=painted('#d0a050',.27,.69)
  const casework=painted('#262337',.18)
  fitting(group,'Case',casework)
  fitting(group,'Rim',brass)
  fitting(group,'Vent',casework)
  const windows:T.MeshBasicMaterial[]=[]
  for(let j=0;j<6;j++){
    const lamp=new T.MeshBasicMaterial({color:'#fff1ad'})
    const x=-.4125+j*.165
    block(group,lamp,x,.138,.147,.124,.167,.012)
    windows.push(lamp)
  }
  function show(load:number){
    windows.forEach((m,j)=>m.color.set(j<6-load?'#ffc869':'#291529'))
  }
  return {group,show}
}
