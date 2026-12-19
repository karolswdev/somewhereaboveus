import * as T from 'three'
import type {World} from '../world'
import {skyline,spiresGeometry,type Spire} from '../materials/spiresAssets'
import {glaze,fountain,footSpray} from '../materials/masks'
import {courtyardNursery} from '../materials/topiary'
import {urn} from '../materials/botanical'
import {flat,ring,shade,pi,sides,pool} from './interiorForms'

const {sin,cos,hypot}=Math
const TAU=pi*2
const {damp,smoothstep}=T.MathUtils
const copper='#c06847'
type Bed=ReturnType<typeof courtyardNursery>

function arcade(w:World,plant:Bed){
  const arch=w.mat('#523f48','plaster',.146)
  const column=w.mat('#b1a09a','ceramic',.119)
  const shadeStone=w.mat('#513b42','plaster',.049)
  const polished=w.mat('#a89284','mirror',.148)
  const runner=w.mat('#a74327','carpet',.163)
  const braid=w.mat('#faba70','metal',.26)
  const shadow=w.mat('#100b14','plaster')
  const glass=flat(w,'#ff5b26',1.061)
  // Dream Resonance: the ember glass and the pool rims glow fuller.
  w.resonance.swell(1.1,glass,flat(w,'#ff985e',.81))
  const n=14,pitch=3.78,entry=12.74
  const screen=new T.Shape()
  screen.moveTo(-3.64,-.14);screen.lineTo(-2.51,-.14)
  screen.lineTo(-2.51,4.632);screen.absarc(0,4.632,2.51,pi,0,true)
  screen.lineTo(2.51,-.14);screen.lineTo(3.64,-.14)
  screen.lineTo(3.64,7.77);screen.lineTo(-3.64,7.77);screen.closePath()
  const bay=new T.ExtrudeGeometry(screen,{depth:.65,curveSegments:26,bevelSegments:2,bevelThickness:.038,bevelSize:.038})
  const stone=w.mat('#2f2435','metal',.118)
  w.box(polished,0,-.077,38.52,10.2,.154,53.42)
  w.box(runner,0,.012,37.22,1.256,.019,55.81)
  for(const s of sides){
    w.box(braid,.635*s,.025,37.22,.024,.021,55.81)
    w.box(shadeStone,4.89*s,.213,38.7,.32,.49,53.1)
    w.solid(4.89*s,38.7,.31,53.1)
    w.solid(11.45*s,38.64,12.86,52.92)
    w.box(arch,s*3.13,7.41,38.75,1.19,.783,53.37)
    w.box(runner,s*3.57,.013,38.68,1.78,.023,53.37)
  }
  for(let i=0;i<n;i++){
    const z=entry+pitch*i
    const lens=z+pitch*.5
    w.mesh(bay,arch,0,0,z-.325).castShadow=false
    w.box(shadow,0,7.928,lens,7.4,.569,pitch+.009).castShadow=false
    const lamp=w.cyl(glass,0,7.238,lens,1.956,1.956,.057,68)
    lamp.scale.z=.856
    lamp.castShadow=false
    const trim=ring(w,stone,0,7.241,lens,1.986,.081)
    trim.scale.y=.856
    for(const s of sides){
      const x=2.833*s
      w.solid(x,z,.79,.78)
      w.box(column,x,2.35,z,.655,4.71,.772).castShadow=false
      for(let j=0;j<5;j++)w.cyl(column,s*(2.574+j*.126),2.48,z+.39,.052,.059,4.66,10).castShadow=false
      w.box(stone,x,.088,z,.74,.177,.851).castShadow=false
      if(i%2===0){
        const x=s*4.06
        w.cyl(stone,x,.44,lens,.55,.44,.88,40)
        w.round(x,lens,.574)
        plant(1,x,.84,lens,3.8,2.37+w.rand())
        plant(5,x,.84,lens,.7,1.)
      }
    }
    pool(w,'#f77143',0,.036,lens,3.48,2.76,.066)
    if(i%3===0)w.point('#ff894e',0,6.53,lens,13.4,8.7)
  }
  for(const z of [21.6,29.3,36.69,47.36]){
    w.mist('#927bbc',0,1.741,z,12.7,6.46,z===29.3?.773:.356)
    w.point('#b9a2ff',-3.98,2.53,z,17.4,8)
  }
  w.box(shadeStone,0,3.91,65.1,10.13,7.84,.39)
  w.gate(w.prev,0,0,64.45,'#f89548',3.31,4.95,pi)
}

function crescent(w:World,x:number,z:number,yaw:number,companion=false){
  const effect={value:0}
  const robes=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.36})
  const curls=new T.MeshStandardMaterial({vertexColors:true,roughness:.77})
  const head=new T.Group()
  const garment=w.mesh(spiresGeometry(companion?'ObsidianStole':'CoralStole'),robes,x,.214,z)
  garment.rotation.y=yaw
  garment.name=companion?'Vigil':'Sentinel'
  garment.castShadow=false
  head.position.set(x,2.492,z)
  head.rotation.order='YXZ'
  head.name=companion?'Attendant':'Crescent sentinel'
  w.scene.add(head)
  function detail(name:string,m:T.Material){
    const piece=new T.Mesh(spiresGeometry(name),m)
    piece.name=name
    head.add(piece)
    return piece
  }
  detail(companion?'VioletVeil':'AlabasterVeil',glaze(effect))
  detail(companion?'CrescentGold':'CrescentFlame',glaze(effect,false,true))
  detail(companion?'SilkRuff':'JetRuff',curls)
  w.cyl(w.mat('#2f2435','metal',.118),x,.104,z,1.08,1.16,.221,56)
  ring(w,flat(w,'#ff985e',.81),x,.181,z,1.1,.022)
  shade(w,x,.231,z,.924,.838)
  w.round(x,z,.987,0,3.61)
  w.point('#ffca99',x+sin(yaw)*1.314,2.976,z+cos(yaw)*1.314,1.48,4.6)
  w.glow('#ff7748',x-sin(yaw)*.09,2.92,z-cos(yaw)*.09,2.79,.139)
  let look=yaw
  w.tick((t,dt)=>{
    const viewer=w.camera.position
    const dx=viewer.x-x,dz=viewer.z-z
    const proximity=1-smoothstep(hypot(dx,dz),1.2,6.3)
    const delta=Math.atan2(dx,dz)-yaw
    const gaze=.407*proximity*Math.tanh(2.12*sin(delta))
    const r=w.resonance.origin
    const distance=hypot(r.x-x,r.z-z),age=t-w.resonance.start-.075*distance
    const nod=distance<11&&age>0&&age<3.83?sin(pi*age/3.83)**2:0
    look=damp(look,yaw+gaze,2.07,dt)
    effect.value=nod
    head.rotation.set(.037+.029*sin(t*.71)+nod*.297,look,.026*cos(t*.62)+(companion?0:.103))
  })
}

function plaza(w:World,plant:Bed){
  const plum=w.mat('#492635','plaster',.06),stone=w.mat('#2f2435','metal',.118)
  const rose=w.mat('#694144','plaster',.078)
  // The terrazzo stops at the foot of the polished nave (z 11.81) instead of running under it.
  w.box(w.mat('#342639','terrazzo'),0,-.23,-6.06,36.4,.46,35.74)
  const bed=(x:number,z:number,r:number,h:number,big=false)=>{
    w.cyl(plum,x,h*.5,z,r,r-.133,h,44)
    ring(w,rose,x,h-.019,z,r,.067)
    w.cyl('#161222',x,h-.019,z,r-.058,r-.058,.03,32)
    // Reaches past eye height, so the beds stop a walker but not a floater.
    w.round(x,z,r-.06,-1,h+1.75)
    plant(5,x,h,z,r,1.37)
    if(big)plant(3,x,h,z,4.69+w.rand(),3.83+3*w.rand())
    else urn(w,x,h-.07,z,r*.84)
  }
  for(const side of sides){
    const x=side*17.83
    w.box(plum,x,.46,-5.72,.44,.96,36.38)
    w.box(stone,x,.961,-5.72,.57,.082,36.32)
    w.box(plum,side*11.52,.46,12.33,12.66,.96,.49)
    w.solid(side*11.19,12.38,12.83,.5)
    w.box(plum,side*10.47,.47,-23.53,15.32,.951,.43)
    for(let i=0;i<5;i++){
      const dx=side*(8.66+3.46*sin(i*1.63)*.51)
      bed(dx,9.76-i*3.37,1.28+.27*w.rand(),.65+.44*w.rand(),i%2===0)
      bed(side*(12.67+sin(i)),10.18-i*3.26,1.43,.74,i%2!==0)
    }
    for(let j=0;j<4;j++)bed(side*(6.34+j*2.83),-18.47+(j%2)*2.77,1.44,.68,j%2===0)
    for(const a of [.48,1.05,1.91,2.44]){
      const x=side*6.86*sin(a)
      bed(x,6.86*cos(a),.737,.47,false)
    }
    w.mist('#9d81b4',side*21.81,1.53,2.4,26.8,10.35,.371)
  }
  // Both passages are recessed into stepped obsidian screens.
  w.box(plum,0,3.46,-23.43,6.28,6.95,.49)
  w.box(rose,0,6.93,-23.43,6.63,.19,.68)
  w.box(plum,-17.56,3.32,0,.37,6.73,6.58)
  w.box(rose,-17.56,6.67,0,.58,.17,6.88)
  w.gate(w.next,0,0,-22.6,'#fa874a',3.68,5.63)
  w.gate(w.links[0],-16.8,0,0,'#cf88cc',3.49,5.24,pi/2)
  crescent(w,3.71,-20.74,-.29)
  crescent(w,-15.47,-3.94,1.43,true)
  w.mist('#9d9ddd',5.81,3.87,-26.48,16.9,12.16,.93)
  w.mist('#ad8bd7',-23.62,2.97,-3.18,13.34,8.81,.89)
}

const songs=['Reverie','Astonishment','Canticle','Delight','Repose']
function basin(w:World){
  const stone=w.mat('#2f2435','metal',.118)
  const bronze=w.mat('#ce8368','metal',.11)
  const rim=w.mat('#784942','ceramic',.063)
  w.cyl(stone,0,.011,0,6.48,6.48,.022,108)
  w.water(0,.067,0,12.8,12.8,'#213d55',true)
  ring(w,rim,0,.101,0,6.397,.182)
  ring(w,bronze,0,.272,0,6.384,.024)
  ring(w,stone,0,.146,0,5.089,.139)
  ring(w,bronze,0,.252,0,5.094,.04)
  const singers=songs.map((name,i)=>{
    const x=(i-2)*2.18,z=[1.06,-.061,-1.34,.213,1.013][i]
    const voice={value:0}
    const mesh=w.mesh(spiresGeometry(name),glaze(voice,true))
    mesh.name=name;mesh.castShadow=false;mesh.userData.live=true
    const scale=[1.705,1.845,1.606,1.746,1.653][i]
    mesh.scale.setScalar(scale)
    w.cyl(bronze,x,.194,z,.161,.242,.292,32)
    ring(w,stone,x,.332,z,.158,.024)
    w.sound('pool',x,1.44,z,1)
    w.plunge(x,.071,z,.54,0,0,.717)
    w.round(x,z,.28,.01,5.85)
    return {x,z,scale,voice,mesh,jet:2,level:0,yaw:0}
  })
  const animate=fountain(w,singers)
  const pulse=TAU*76.43/60
  let playing=0
  w.tick((time,dt)=>{
    const viewer=w.camera.position
    const approach=1-smoothstep(hypot(viewer.x,viewer.z),7,11)
    playing=damp(playing,approach,1.83,dt)
    const o=w.resonance.origin
    const arrived=hypot(o.x,o.z)<14.5
    let level=0
    for(const [i,p] of singers.entries()){
      const age=time-w.resonance.start-i*.196
      const extra=arrived&&age>0&&age<5.68?smoothstep(age,0,.434)*(1-smoothstep(age,1.08,5.68)):0
      const a=time*pulse*.25*(1+(i%3)*.5)+i*2.14
      const counter=.5+.5*cos(a+.53*sin(a*2.13))
      p.level=playing*.56+extra
      p.jet=2.167+.26*sin(a*.438)+.22*cos(i*1.33)+.689*extra+p.level*(.17+.59*counter)
      p.mesh.position.set(p.x,p.jet+p.scale*.497+.056,p.z)
      const active=Math.min(1,playing+extra)
      const target=Math.atan2(viewer.x-p.x,viewer.z-p.z)
      const yaw=-.16*(i-2)+.18*sin(a*.551)
      const rot=yaw+active*Math.atan2(sin(target-yaw),cos(target-yaw))
      p.yaw+=Math.atan2(sin(rot-p.yaw),cos(rot-p.yaw))*(1-Math.exp(-2.16*dt))
      p.mesh.rotation.set(.08+.06*sin(a)+.21*active,p.yaw,.104*cos(.716*a+.632*i),'YXZ')
      p.voice.value=(.127+.891*p.level)*(.59+.41*sin(2*a+.13*i))
      level=Math.max(level,p.level)
    }
    animate(time,level)
  })
}

function runners(w:World){
  const c=['#ff3133','#ff56b4','#eb4495','#ff762d','#ff8a30','#c2ee59']
  w.water(0,.067,-10.3,30,5.8,'#442d46')
  const brass=w.mat(copper,'metal',.108)
  for(const s of sides)w.box(brass,0,.064,-10.3+s*2.93,30.18,.128,.097)
  const sole=w.mat('#381826','leather',.028)
  const cast=c.map((color,i)=>{
    const actor=w.figure(0,.067,-10.3,color,0,undefined,1.043+.078*w.rand(),true)
    const shoes=sides.map(side=>{
      const shoe=w.ball(sole,0,0,0,.076,.085,.166)
      shoe.userData.live=true;shoe.castShadow=false
      actor.add(shoe)
      return {side,shoe}
    })
    // Long strides pull the back hem clear of the water and roll it up
    // around the trailing leg. The feet alternately plant and kick back.
    const robe=actor.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    const old=robe.material.onBeforeCompile
    const gait={value:0}
    robe.material.customProgramCacheKey=()=>actor.userData.eyes?'Splash-runner with eyes':'Splash-runner'
    robe.material.onBeforeCompile=(shader,renderer)=>{
      old(shader,renderer)
      shader.uniforms.stride=gait
      shader.vertexShader='uniform float stride;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        float hem=1.-smoothstep(.0,.97,transformed.y);
        float heel=sin(stride)*sin(transformed.x*7.);
        transformed.z-=hem*.29*(.71+.37*heel);
        transformed.y+=hem*(.123+.127*heel+.29*max(0.,-transformed.z));
        transformed.x+=.057*hem*sin(stride*2.+6.*transformed.z);
        #include <project_vertex>`)
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight+=diffuseColor.rgb*.287;
        #include <opaque_fragment>`)
    }
    const spray=footSpray(w)
    const index=w.wakes.uniforms.count.value
    w.wakes.add(0,.067,0,.43,.211,0,.61)
    return {actor,spray,shoes,gait,source:w.wakes.uniforms.sources.value[index],direction:w.wakes.uniforms.tangents.value[index]}
  })
  w.tick(t=>{
    for(const [i,{actor,spray,shoes,gait,source,direction}] of cast.entries()){
      const a=t*.325+i*.065+(i%2)*.139-.19
      const x=13.22*sin(a)
      const z=-10.3+(i-2.5)*.711+.258*cos(a*3.13+i)
      const speed=cos(a),step=t*12.23+i*2.13
      gait.value=step
      for(const {shoe,side} of shoes){
        const back=Math.max(0,side*sin(step))
        shoe.position.set(side*.128,.083+.278*back,-side*.386*sin(step)-.076)
        shoe.rotation.x=.279-.94*back
      }
      const turn=pi*.5*Math.tanh(8*speed)
      actor.position.set(x,.065+.05*cos(step)**2,z)
      actor.rotation.y=turn
      actor.rotation.x=-.071*speed
      const power=Math.abs(speed)*(.68+.32*cos(step)**2)
      const trail=x-.285*speed
      source.x=trail;source.y=z+sin(step)*.121
      direction.set(.483*speed,0,power)
      spray(trail,source.y,turn,power)
    }
  })
}

export function masks(w:World){
  w.light('#e3d8fb','#d0736e',.821,'#c7cdff',1.78,[-9,15,12])
  w.sky('#030209','#211753',null,true)
  w.celestial('moon',[.087,.41,-1],.031,'#ccd5ff',1.82)
  w.fog('#252035',33.7,116.3)
  w.floorReflection(.067)
  w.bounds=[-17.26,17.26,-23.07,64.81]
  w.ceiling=(_x,z)=>z>12.11?6.93:29
  const blocks:Spire[]=[]
  for(const s of sides){
    for(let i=0;i<5;i++)blocks.push([s*(22.7+6.17*w.rand()),4+13.57*i,-22,5+w.rand()*3.4,39+12.6*w.rand(),i%4,['#ff8b38','#ae8fff','#ff7498','#ffd174','#98fade'][i],s*.71])
  }
  blocks.push([-12.9,-28.3,-17,6.5,34,2,'#779bff'],[-5,-31,-14,5.43,27,1,'#eeeac2'],[11,-26.9,-13,5.49,31,2,'#efc097'])
  skyline(w,39,-24,52,36,blocks)
  // The colonnade extends beyond the city's inner ring. Leave a street
  // through its centre even for the wider stepped silhouettes.
  const transform=new T.Matrix4()
  for(const band of w.scene.children){
    if(!(band instanceof T.InstancedMesh)||!band.name.startsWith('Deco skyline'))continue
    for(let i=0;i<band.count;i++){
      band.getMatrixAt(i,transform)
      const p=transform.elements
      if(p[14]<-19&&p[12]>-.5&&p[12]<17.5){
        p[12]=p[12]>.6?17.7+.51*p[12]:-5.3
        band.setMatrixAt(i,transform)
      }
      if(p[14]>10&&Math.abs(p[12])<13.7){
        p[12]=Math.sign(p[12]||1)*(14.8+.51*Math.abs(p[12]))
        band.setMatrixAt(i,transform)
      }
    }
  }
  const plant=courtyardNursery(w)
  arcade(w,plant)
  plaza(w,plant)
  basin(w)
  runners(w)
  w.point('#fc9261',-5.22,5.53,5.32,24,12)
  w.point('#ecbee4',4.24,5.43,5.44,28,12)
  w.point('#98b6f6',0,6.7,-3.91,44,13)
  w.point('#ff84aa',-6.92,4.36,-11.19,28,12)
  w.point('#ffc35b',6.73,3.89,-9.6,28,12)
  w.start=[0,1.67,62.66];w.look=[0,1.97,22.69];w.fov=64
  w.path=[w.start,[.37,1.68,52],[-.47,1.74,39],[.28,1.75,29],[-.44,2.21,17],[.15,2.91,10.4],[2.11,2.32,6.94],[4.57,2.8,4.98],[2.17,3.09,3.73],[.29,3.27,2.32],
    [-1.04,3.21,.95],[-1.28,2.39,-1.71],[-.45,1.78,-5.47],[.34,1.72,-9.76],[1.68,1.69,-13.9],[3.16,2.24,-18.04],[2.97,2.31,-19.05],[.25,1.78,-20.39],[0,1.67,-22.6]]
  w.gaze=[w.look,[0,3.61,35],[0,4.61,23],[0,2.7,7],[0,3.11,0],[-.27,2.93,0],[0,3.28,-1],[2,3.51,.21],[2.12,3.7,.19],[0,3.49,-1.4],[0,3.49,-1.5],[-3.73,3.65,-4.75],[-4.83,2.27,-11],[0,1.8,-14],[3.64,2.2,-19],[3.72,2.44,-20.79],[3.71,2.51,-20.72],[0,1.74,-23],[0,1.7,-27]]
  w.sound('wind',4.1,8.5,-15,.21)
}
