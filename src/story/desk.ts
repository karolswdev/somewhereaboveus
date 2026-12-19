import * as T from 'three'
import {attach,block,hoop,painted} from './cast'
import {objectFor} from './objects'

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
export function office(){
  const group=new T.Group()
  const timber=painted('#733327',.18,.19),brass=painted('#f6b55e',.44,.68)
  const blue=painted('#122b53',.27,.1),trim=painted('#441e20')
  block(group,timber,0,.49,0,2.52,.94,.77)
  for(const y of [.08,.87,1.04])block(group,brass,0,y,0,2.64,.045,.85)
  block(group,trim,0,.98,0,2.72,.1,.92)
  block(group,blue,0,.475,.394,1.94,.69,.04)
  for(const s of [-1,1]){
    for(let i=0;i<5;i++)block(group,brass,s*(1.008+i*.052),.47,.391,.019,.7,.038)
    block(group,brass,s*1.22,1.68,-.316,.047,1.28,.047)
    hoop(group,brass,s*1.22,2.25,-.316,.119,.022)
  }
  block(group,trim,0,2.18,-.316,2.43,.394,.156)
  block(group,brass,0,2.4,-.316,2.52,.057,.21)
  attach(group,new T.PlaneGeometry(2.3,.29),sign('L O S T   &   F O U N D'),0,2.175,-.232)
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
  lamp.position.set(.82,1.064,.13)
  attach(lamp,new T.CylinderGeometry(.029,.086,.36,16),brass,0,.191,0)
  attach(lamp,new T.CylinderGeometry(.103,.178,.184,24),light,0,.425,0)
  const rota=attach(group,new T.PlaneGeometry(1.48,.249),sign('D A Y   O F F','#174587','#fff4e1'),0,2.175,-.218)
  rota.name='Day off'
  const pears=objectFor('arcade')
  pears.position.set(-.56,1.244,.08)
  group.add(pears)
  const early=new T.PointLight('#ffe3a2',0,4)
  early.position.set(.8,1.45,.36)
  group.add(early)
  let count=-1,departure=0
  function restore(n:number,dt:number,ending:number|undefined,morning:boolean){
    rota.visible=pears.visible=morning
    lamp.visible=ending===0&&!morning
    rail.visible=ending===1&&!morning
    early.intensity=morning?3.5:lamp.visible?1.32:0
    if(rail.visible){
      departure=(departure+dt*.375)%3.89
      coaches.forEach((car,i)=>{
        const x=departure-i*.335-1.42
        car.position.x=x
        car.scale.setScalar(1-T.MathUtils.smoothstep(Math.abs(x),.87,1.21))
      })
    }
    if(n!==count){
      count=n
      for(let j=0;j<34;j++)eyes.setColorAt(j,j<n?on:off)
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
  block(group,casework,0,.134,0,1.06,.265,.283)
  block(group,brass,0,.275,0,1.12,.025,.32)
  const windows:T.MeshBasicMaterial[]=[]
  for(let j=0;j<6;j++){
    const lamp=new T.MeshBasicMaterial({color:'#fff1ad'})
    const x=-.4125+j*.165
    block(group,lamp,x,.138,.147,.124,.167,.012)
    block(group,brass,x,.177,.157,.127,.012,.012)
    block(group,brass,x,.115,.157,.009,.13,.012)
    windows.push(lamp)
  }
  function show(load:number){
    windows.forEach((m,j)=>m.color.set(j<6-load?'#ffc869':'#291529'))
  }
  return {group,show}
}
