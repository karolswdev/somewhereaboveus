import * as T from 'three'
import {skyline} from '../materials/spiresAssets'
import {sage,prism,glazing,billows,strides} from '../materials/apex'
import type {World,Pt} from '../world'

const {PI,sin,cos,sqrt}=Math
const TAU=2*PI
const smooth=T.MathUtils.smoothstep

function observatory(w:World){
  const brass=w.mat('#c5906c','metal',.075)
  const copper=w.mat('#703f4c','metal',.08)
  const ink=w.mat('#21192a','metal')
  const border=w.mat('#ff9f64','flat',.26)
  // The mezzanine runs down the full diameter of a circular shell. Build
  // transverse strips so the walking height follows the rising marble.
  const floor=new T.PlaneGeometry(1,1,1,168)
  const p=floor.attributes.position
  for(let i=0;i<p.count;i++){
    const a=PI*(i>>1)/168
    const x=(i%2?1:-1)*14.86*sin(a),z=4-14.86*cos(a)
    p.setXYZ(i,x,w.floor(x,z),z)
  }
  floor.computeVertexNormals()
  w.mesh(floor,w.mat('#302640','ceramic'))
  w.cyl(ink,0,-.55,4,14.86,14.62,1.08,108)
  for(let i=0;i<18;i++){
    const z=8.3+.319*i
    const lip=w.box(i%3?brass:border,0,w.floor(0,z),z,sqrt(14.86**2-(z-4)**2)*2,.024,.033)
    lip.rotation.x=-Math.atan((w.floor(0,z+.1)-w.floor(0,z-.1))*5)
  }
  // Observatory ceiling reveals the sky through a gilded annular lantern.
  const wheel=(r:number,y:number,d:number,m:T.Material)=>{
    const rim=w.mesh(new T.TorusGeometry(r,d,9,108).rotateX(-PI/2),m,0,y,4)
    rim.castShadow=false
  }
  for(const [a,b,y,m] of [[5.6,14.85,10.72,ink],[5.41,5.6,10.64,brass],[4.83,5.4,10.82,copper],
    [4.67,4.87,10.91,brass],[4.53,4.69,10.98,border]] as const){
    const ceiling=w.mesh(new T.RingGeometry(a,b,108).rotateX(PI/2),m,0,y,4)
    ceiling.castShadow=false
  }
  // The dark of the ceiling is the plate of an astrolabe: twenty-four hour
  // lines, the ecliptic as an off-centre circle touching both brass wheels,
  // and a scatter of small fixed stars.
  const hours=new T.BufferGeometry(),astrolabe:number[]=[],plate:number[]=[]
  for(let i=0;i<24;i++){
    const t=i*PI/12,c=cos(t),n=sin(t),from=i%2?8.6:7.45,k=.016
    const corners=[[from,-k],[13.68,-k],[13.68,k],[from,k]].map(([r,o])=>[r*c-o*n,r*n+o*c])
    const base=astrolabe.length/3
    for(const [x,z] of corners)astrolabe.push(x,10.705,4+z)
    plate.push(base,base+1,base+2,base,base+2,base+3)
  }
  hours.setAttribute('position',new T.Float32BufferAttribute(astrolabe,3));hours.setIndex(plate);hours.computeVertexNormals()
  w.mesh(hours,brass).castShadow=false
  const ecliptic=w.mesh(new T.TorusGeometry(10.56,.022,6,144).rotateX(-PI/2),border,-3.25*sin(.6),10.7,4-3.25*cos(.6))
  ecliptic.castShadow=false
  const fixed=new T.InstancedMesh(new T.SphereGeometry(.045,8,6),w.mat('#ffe2c4','flat',1.5),46)
  const place=new T.Matrix4()
  for(let i=0;i<46;i++){
    const r=7.9+5.4*((i*.618034)%1),t=i*2.39996+.7*sin(i*1.7),size=.6+1.1*((i*.381966)%1)**3
    fixed.setMatrixAt(i,place.makeScale(size,size*.5,size).setPosition(r*cos(t),10.7,4+r*sin(t)))
  }
  fixed.frustumCulled=false;w.scene.add(fixed)
  // The plate is not still. The ecliptic wheels about the pole once in four
  // minutes, a sun and a quicker moon ride it, and the fixed stars answer
  // Dream Resonance.
  const sun=w.mesh(new T.SphereGeometry(.24,24,14),w.mat('#ffc27a','flat',1.6),0,10.66,4)
  const moon=w.mesh(new T.SphereGeometry(.15,20,12),w.mat('#dfe6ff','flat',1.3),0,10.66,4)
  sun.castShadow=moon.castShadow=false
  w.resonance.swell(1.4,fixed.material as T.MeshStandardMaterial)
  w.tick(t=>{
    const a=.6+t*.026
    ecliptic.position.set(-3.25*sin(a),10.7,4-3.25*cos(a))
    for(const [body,b] of [[sun,2.2+t*.017],[moon,5+t*.071]] as const)
      body.position.set(ecliptic.position.x+10.56*cos(b),10.66,ecliptic.position.z+10.56*sin(b))
  })
  wheel(14.42,10.51,.262,copper)
  wheel(14.1,10.41,.054,border)
  wheel(13.81,10.69,.13,brass)
  wheel(7.31,10.68,.083,brass)
  wheel(5.41,10.61,.156,brass)
  wheel(4.78,10.85,.13,brass)
  const gap=PI/6
  w.mesh(new T.CylinderGeometry(14.82,14.82,10.79,128,1,true,PI+gap,TAU-2*gap),glazing(),0,5.35,4)
  for(let i=0;i<=30;i++){
    const a=PI+gap+i*PI/18, x=14.75*sin(a),z=4+14.75*cos(a)
    const rib=w.box(i%5?copper:brass,x,5.36,z,i%5?.046:.179,10.69,.136)
    rib.castShadow=false
    rib.rotation.y=a
    if(i%5===0){
      const lantern=w.box(border,x-.09*sin(a),5.36,z-.09*cos(a),.024,10.69,.037)
      lantern.castShadow=false;lantern.rotation.y=a
    }
    const edge=[] as Pt[]
    for(let j=0;j<=7;j++){
      const b=a+j*PI/126
      const x=14.61*sin(b),z=4+14.61*cos(b)
      edge.push([x,.11+w.floor(x,z),z])
      if(j<7||i===30)w.round(14.83*sin(b),4+14.83*cos(b),.21)
      if(i===30)break
    }
    if(edge.length>1)w.tube(brass,edge,.077,7)
  }
  for(let i=0;i<11;i++){
    const a=i/11*TAU
    w.mist('#a5aff9',11.61*sin(a),.24,4+11.61*cos(a),10.7,3.54,.23)
  }
}

function circle(w:World){
  const mirror=w.mat('#100f1c','mirror')
  const steel=w.mat('#32263a','metal')
  const brass=w.mat('#bf8569','metal',.126)
  const incandescence=w.mat('#ffab80','flat',.51)
  w.cyl(steel,0,1.445,3,3.22,3.26,2.88,96)
  w.cyl(steel,0,2.807,3,3.84,3.43,.199,96)
  w.cyl(brass,0,2.886,3,3.855,3.855,.032,96)
  w.cyl(incandescence,0,2.868,3,3.844,3.844,.018,96)
  w.floorReflection(2.94)
  const glass=w.cyl(mirror,0,2.92,3,3.81,3.81,.04,96)
  glass.userData.live=true
  w.pools.push(glass)
  w.cyl(brass,0,.074,3,3.328,3.328,.148,96)
  for(let i=0;i<24;i++){
    const a=TAU*i/24
    w.box(brass,3.24*sin(a),1.36,3+3.24*cos(a),.049,2.7,.044).rotation.y=a
  }
  for(const r of [.88,1.081,3.68]){
    const torus=new T.TorusGeometry(r,.012,6,96).rotateX(PI/2)
    w.mesh(torus,r<1?incandescence:brass,0,2.944,3)
  }
  const spectrum=['#6155ca','#ff843a','#a7b744','#ff666e','#ff8a43','#261934','#ba7aaf','#dd4535','#ff8a3d','#ea7cbf']
  spectrum.forEach((c,j)=>{
    const a=TAU*(j+.18)/spectrum.length
    const x=2.664*sin(a),z=3+2.664*cos(a)
    w.figure(x,2.953,z,c,a+PI,undefined,.97+.09*w.rand())
  })
  w.round(0,3,3.85)
  w.point('#ffc97b',0,4.682,3,9.12,6.1)
  prism(w,4.603)
}

function velvet(w:World){
  const gold=w.mat('#c78c66','metal',.12)
  const fabric=w.mat('#8c2943','carpet',.045)
  w.cyl(fabric,10.5,.165,4,1.68,1.61,.33,72)
  w.cyl(gold,10.5,.311,4,1.694,1.694,.039,72)
  w.cyl(w.mat('#c47786','carpet'),10.5,.33,4,1.658,1.658,.04,72)
  w.round(10.5,4,1.68)
  for(const s of [-1,1]){
    const curtain=new T.PlaneGeometry(1,1,104,22)
    const p=curtain.attributes.position
    for(let i=0;i<p.count;i++){
      const v=p.getY(i)+.5
      const u=p.getX(i)+.5
      const a=.453+1.23*u+.182*sin(PI*v)
      const r=2.54+.116*sin(u*66.8+1.3*sin(3*v))+.057*cos(u*101+v)
      p.setXYZ(i,10.5+r*cos(a),10.71*v,4+s*r*sin(a))
    }
    curtain.computeVertexNormals()
    const m=w.mat('#8d2846','velvet',.083)
    m.side=T.DoubleSide
    w.mesh(curtain,m)
    for(let i=0;i<=12;i++){
      const a=.48+1.16*i/12
      w.round(10.5+2.5*cos(a),4+s*2.5*sin(a),.327)
    }
    w.cyl(gold,12.76,5.3,4+s*1.12,.06,.073,10.6)
    w.ball(gold,12.76,2.2,4+s*1.12,.104)
  }
  sage(w)
}

function archway(w:World){
  // Two nested triangular castings. The intrados rolls over into a
  // rounded arch. Its warm lining contrasts with the cool rear opening.
  const rose=w.mat('#ff9da7','ceramic',.36)
  const dusk=w.mat('#b74653','ceramic',.096)
  const lavender=w.mat('#a79aff','ceramic',.52)
  const trim=w.mat('#ff966c','flat',.58)
  const inlay=w.mat('#7a3a4b','metal',.12)
  function portal(z:number,depth:number,outer:number,tip:number,foot:number,head:number,neck:number,face:T.Material){
    const shape=new T.Shape()
    shape.moveTo(-outer,-.09);shape.lineTo(-.078,tip-.174)
    shape.quadraticCurveTo(0,tip,.078,tip-.174);shape.lineTo(outer,-.09)
    shape.lineTo(foot,-.09);shape.lineTo(neck,head-.816)
    shape.bezierCurveTo(neck*.81,head+.266,-neck*.81,head+.266,-neck,head-.816)
    shape.lineTo(-foot,-.09);shape.closePath()
    const g=new T.ExtrudeGeometry(shape,{depth,bevelSize:.061,bevelThickness:.063,bevelSegments:4,curveSegments:26})
    const cast=new T.Mesh(g,[face,dusk])
    cast.position.z=z-depth
    cast.castShadow=cast.receiveShadow=true
    w.scene.add(cast)
    const path=shape.getPoints(26).map(p=>new T.Vector3(p.x,p.y,z+.062))
    for(let i=0;i<path.length-1;i++){
      const a=path[i],b=path[i+1]
      if(a.y<0&&b.y<0)continue
      w.tube(trim,[a.toArray(),b.toArray()],.019,1)
    }
  }
  portal(-27.67,3.21,6.21,14.93,3.627,8.52,1.284,rose)
  portal(-30.875,1.61,4.967,11.67,2.715,5.78,1.843,lavender)
  w.arch(dusk,0,0,-33.16,4.34,5.2,1.55,1.66)
  w.box(inlay,0,11.56,-27.592,.023,6.37,.024)
  w.box(inlay,0,12.71,-27.59,1.823,.026,.023)
  for(const s of [-1,1]){
    w.solid(s*4.38,-29.22,3.69,3.45)
    w.solid(s*3.68,-29.22,3.55,3.45,3.3)
    w.solid(s*3.21,-31.63,3.08,1.55,3.32)
    w.solid(s*3.47,-31.63,2.386,1.55)
    w.point('#ff7043',s*3.51,.62,-27.15,10.3,5.53)
    w.glow('#ff9367',s*3.71,.69,-27.25,4.46,.74)
    w.box(trim,4.91*s,.055,-27.54,2.55,.074,.106)
  }
  w.cyl(inlay,0,7.17,-29.5,.021,.021,3.31)
  const orb=w.ball(w.mat('#ff5e15','ceramic',.274),0,6.45,-29.5,.535)
  w.ball(w.mat('#ff7a28','ceramic',.49),0,5.68,-29.5,.122)
  w.glow('#ff7133',0,6.5,-29.43,2.84,.32)
  const amber=w.point('#ff8c56',.82,6.75,-28.46,3.7,4.4)
  w.tick(t=>amber.intensity=3.76+.336*sin(t*1.45)+5.42*w.ascendancy)
  w.resonance.sacred(0,6.45,-29.5,[orb])
  w.gate('disc',0,0,-34.2,'#ee845f',4.1,5.24)
  // Retract the far amber light before the destination mirage develops.
  const penumbra=w.glow('#ff5923',0,2.38,-34.17,6.17,.47)
  w.tick(()=>{
    const {x,z}=w.camera.position
    const weight=smooth(Math.hypot(x,z+34.2),3.7,7.2)
    penumbra.visible=weight>.005
    penumbra.scale.setScalar(weight)
  })
}

function runway(w:World){
  const metal=w.mat('#30283e','metal')
  const edge=w.mat('#ffc199','flat',.28)
  const center=w.mat('#ece1ff','plaster',.435)
  w.box(metal,0,-.314,-22.82,14.73,.601,28.27)
  w.box(w.mat('#585073','plaster'),0,-.017,-21.6,4.85,.025,24.76)
  w.box(center,0,.006,-19.94,.118,.012,21.94)
  for(const s of [-1,1]){
    w.solid(s*11.19,-21.88,8.43,26.68)
    w.box(edge,s*7.29,-.018,-22.85,.074,.119,28.29)
    for(let j=0;j<16;j++){
      const z=-10.64-1.42*j
      w.box(metal,s*1.23,.009,z,2.33,.012,.027)
      w.box(edge,s*2.41,.007,z,.032,.011,.072)
    }
    for(let i=0;i<11;i++){
      const x=s*(4.4+3.3*w.rand())
      w.mist('#aba3ff',x,.13+w.rand(),-11-2.27*i,9.2,2.71+w.rand()*3.32,.19+w.rand()*.29)
    }
    w.mist('#e6c6ff',s*3.69,.68,-26.44,6.85,3.7,.86)
    w.mist('#ded4ff',s*3.1,.55,-27.54,6.23,4.53,1.37)
    w.mist('#d4cfff',s*1.51,.33,-31.43,5.86,2.92,.49)
    w.mist('#cac5ff',s*4.86,1.16,-24.68,7.44,6.31,1.08)
    w.mist('#d4caff',s*2.9,.61,-21.42,5.96,2.91,.775)
    w.mist('#b3baff',s*4.18,-.12,-17.63,6.95,4.69,.713)
    w.mist('#f4d0ff',s*3.43,.93,-25.23,5.72,3.52,1.32)
    w.mist('#cac7ff',s*3.18,.24,-23.43,6.34,3.27,.85)
    w.mist('#8484d2',s*12,-1.23,-21.21,27,6.1,.72)
  }
  w.mist('#fff7f3',0,.22,-34.33,4.74,2.58,.44)
  billows(w)
  const colors=['#ed631f','#f650aa','#f69023','#acba33','#ef576d','#805ddf','#f7a340','#ed7b40']
  colors.forEach((c,i)=>{
    const s=i%2?1:-1
    const actor=w.figure(0,0,0,c,PI,undefined,1,true)
    strides(w,actor)
    const phase=Math.floor(i/2)*.25+(i%2)*.014
    const robe=actor.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    w.tick(t=>{
      const f=(t*.046+phase)%1
      const spread=1.006-.42*smooth(f,.21,.9)
      const depth=-6.66-28.78*f
      actor.position.set(s*spread,.013,depth)
      const opacity=smooth(f,0,.084)*(1-smooth(f,.949,.998))
      robe.material.emissiveIntensity=.146+.24*smooth(f,.52,.84)
      robe.material.opacity=opacity
      actor.position.y-=.53*(1-opacity)
      actor.visible=opacity>.01
    })
  })
}

export function apex(w:World){
  w.bounds=[-14.58,14.58,-34.55,18.55]
  w.floor=(_x,z)=>4.12*smooth(z,8.03,13.97)
  w.ceiling=(_x,z)=>z< -26.8?5.65:10.45
  w.start=[-5.5,5.79,14.4]
  w.look=[0,4.18,3]
  w.fov=49
  w.fog('#1f153a',32,144)
  w.sky('#080418','#402552',null,true)
  w.light('#ded6ff','#b57eab',1.23,'#ffd3c6',2.96,[-4,27,-16])
  skyline(w,48,-53,74,45)
  observatory(w)
  velvet(w)
  circle(w)
  runway(w)
  archway(w)
  w.gate(w.prev,0,4.12,16.71,'#a990f3',3.3,4.63,PI)
  w.gate(w.next,-8.71,0,-4.83,'#ffb775',3.52,5.44,.78)
  w.path=[w.start,[.3,5.96,12.8],[5.39,4.71,9.52],[7.19,2.55,6.56],[7.61,1.57,3.92],
    [7.03,1.68,.09],[3.58,2.11,-3.76],[.21,1.75,-9.6],[0,1.51,-16.3],[0,1.67,-22.61],
    [.09,1.77,-27.5],[-1.79,1.72,-25.2],[-2.8,1.77,-22],[-3.61,1.81,-18.54],[-4.31,1.96,-9.25],[-5.28,1.75,-4.16],[-6.85,1.67,-3.04],[-8.75,1.67,-4.87]]
  w.gaze=[w.look,[0,4.09,3],[0,4.22,3],[10.5,1.86,4],[10.5,1.61,4],[10.8,2.2,-3],
    [0,5.14,-29.5],[0,5.48,-29.5],[0,5.27,-29.5],[0,4.92,-29.5],[0,5.32,-30.01],[-6,3.6,-28.5],[-10,3,-20],
    [-1.24,2.97,-6],[-3,3.6,2],[-9.5,3,-2.5],[-10.6,2.3,-5.6],[-12.5,1.75,-8.5]]
}
