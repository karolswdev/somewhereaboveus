import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import type {World} from '../world'

export function miniatureRailway(w:World,curve:T.CatmullRomCurve3){
  curve.arcLengthDivisions=2048
  const length=curve.getLength()
  const s=new T.Vector3(),u=new T.Vector3(),f=new T.Vector3(),p=new T.Vector3()
  const upright=new T.Vector3(0,1,0),axle=new T.Vector3(0,0,-1)
  const pose=new T.Matrix4()
  function frame(d:number){
    const t=curve.getUtoTmapping(T.MathUtils.euclideanModulo(d,length)/length,0)
    curve.getPoint(t,p)
    curve.getTangent(t,f)
    const n=curve.points.length*t
    const loop=T.MathUtils.smoothstep(n,6.6,7.36)*(1-T.MathUtils.smoothstep(n,18.55,19.5))
    s.crossVectors(upright,f).normalize().lerp(axle,loop)
    s.addScaledVector(f,-s.dot(f)).normalize()
    const slot=T.MathUtils.euclideanModulo(d,length)/segment
    const bank=T.MathUtils.lerp(roll[Math.floor(slot)%intervals],roll[(Math.floor(slot)+1)%intervals],slot%1)
    s.applyAxisAngle(f,bank*(1-loop))
    u.crossVectors(f,s)
    pose.makeBasis(s,u,f).setPosition(p)
  }
  // Integrate an arc-length timetable once. Broad bends pick up speed;
  // the inversion and the tight reverse turns take longer than the straights.
  const intervals=1024,segment=length/intervals
  const forward=Array.from({length:intervals},(_,i)=>curve.getTangentAt(i/intervals))
  const roll=new Float32Array(intervals)
  const schedule=[0]
  for(let i=0;i<intervals;i++){
    const a=forward[(i+intervals-5)%intervals],b=forward[(i+5)%intervals]
    const bend=b.clone().sub(a).multiplyScalar(.1/segment)
    const lean=bend.dot(new T.Vector3().crossVectors(upright,forward[i]))
    roll[i]=T.MathUtils.clamp(lean*1.72,-.216,.216)
    schedule.push(schedule[i]+1+Math.min(3.35,bend.length()*5.13))
  }
  const station=curve.getLengths()[Math.round(19.14/curve.points.length*curve.arcLengthDivisions)]/segment
  const departure=T.MathUtils.lerp(schedule[Math.floor(station)],schedule[Math.ceil(station)],station%1)
  const cycle=schedule[intervals]
  const stops=Array.from({length:intervals},(_,i)=>{
    const goal=(departure+cycle*i/intervals)%cycle
    let a=0,b=intervals
    while(a+1<b){
      const m=(a+b)>>1
      if(schedule[m]>goal)b=m
      else a=m
    }
    return (a+(goal-schedule[a])/(schedule[b]-schedule[a]))*segment
  })
  const head=(phase:number)=>{
    const index=phase*intervals,i=Math.floor(index)%intervals
    const a=stops[i],b=stops[(i+1)%intervals]
    return a+(b<a?b+length-a:b-a)*(index%1)
  }
  const lengths=curve.getLengths()
  const origin=lengths[Math.round(13/curve.points.length*curve.arcLengthDivisions)]
  let carry:number|null=null,offset=0
  const distance=(time:number)=>carry??(origin+(time-2.1)*9.62+offset)
  const travel=new T.Vector3(),toward=new T.Vector3(),seat=new T.Vector3()
  const orientation=new T.Matrix4(),attitude=new T.Quaternion(),aim=new T.Quaternion()
  let seated=false
  const location=()=>w.camera.position
  w.rides.railway(()=>{
    const {x,y,z}=location()
    return x< -7.76&&x> -14.58&&z>1.92&&z<4.92&&y<4.21
  },progress=>{
    if(progress===null){
      if(carry!==null)offset=carry-origin-(w.u.tm.value-2.1)*9.62
      carry=null;seated=false
      return 0
    }
    // Ride the front bucket. Exactly the same travelled distance is sampled
    // below for the four coaches and their short incandescent tail trails.
    const d=head(progress)
    carry=d
    frame(d)
    const c=w.camera
    c.position.copy(p).addScaledVector(u,1.777).addScaledVector(f,-.043)
    // Let the passenger look into the park on open curves. Through the
    // loop, the world rotates around the local car frame without a pole flip.
    const glance=T.MathUtils.smoothstep(Math.hypot(p.x,p.z),22,30)
    toward.set(-p.x,0,-p.z).normalize()
    const altitude=T.MathUtils.smoothstep(p.y,5.,12.)*glance
    travel.copy(f).addScaledVector(toward,glance*.83+altitude*.49).addScaledVector(u,-.089-glance*.16)
    travel.y=T.MathUtils.lerp(travel.y,-.35-.37*altitude,glance*.69)
    orientation.lookAt(c.position,seat.copy(c.position).add(travel),u)
    aim.setFromRotationMatrix(orientation)
    if(!seated)attitude.copy(aim)
    attitude.slerp(aim,1-Math.exp(-14*Math.max(0,progress-lastProgress)*30))
    lastProgress=progress;seated=true
    c.quaternion.copy(attitude)
    const k=Math.floor(progress*intervals)%intervals
    return T.MathUtils.clamp(.12+(stops[(k+1)%intervals]-stops[k]+length)%length*1.56-.19*f.y,.19,1)
  })
  let lastProgress=0
  const rail=w.mat('#ec6722','metal'),support=w.mat('#f19526','metal')
  const rows:T.Vector3[][]=[[],[]]
  for(let i=0;i<620;i++){
    frame(length*i/620)
    for(const j of [0,1])rows[j].push(p.clone().addScaledVector(s,(j-.5)*.86))
    if(i%6===0){
      const lamp=w.mat(i%18===0?'#ff8e72':'#ffe6b4','flat',1.31)
      for(const sign of [-1,1]){
        const end=p.clone().addScaledVector(s,.553*sign)
        w.mesh(new T.IcosahedronGeometry(.081,1),lamp,end.x,end.y,end.z)
      }
    }
    if(i%2===0)w.box(support,p.x,p.y,p.z,1.15,.09,.1).quaternion.setFromRotationMatrix(pose)
    if(i%10===0&&Math.abs(p.x)>7&&p.z<21&&u.y>.41&&!(p.x< -20&&p.x> -26&&p.z< -7&&p.z> -14&&p.y>4))w.cyl(rail,p.x,p.y/2-.16,p.z,.118,.15,p.y+.3,8)
  }
  for(const path of rows)w.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path,true),720,.083,8,true),rail)

  // The brass belt, bullnose fairing and curved bucket seats are a single
  // casting, repeated on four linked bogies at equal arc-length intervals.
  const parts:T.BufferGeometry[]=[]
  function part(g:T.BufferGeometry,tint:string,x:number,y:number,z:number){
    const geometry=g.index?g.toNonIndexed():g
    geometry.translate(x,y,z)
    const col=new T.Color(tint)
    const attr=new T.BufferAttribute(new Float32Array(geometry.attributes.position.count*3),3)
    for(let i=0;i<attr.count;i++)attr.setXYZ(i,col.r,col.g,col.b)
    geometry.setAttribute('color',attr)
    parts.push(geometry)
  }
  function shell(x:number,y:number,z:number,width:number,h:number,depth:number,curve:number,tint:string){
    part(new RoundedBoxGeometry(width,h,depth,2,curve),tint,x,y,z)
  }
  shell(0,.27,0,1.19,.19,1.78,.08,'#352438')
  shell(0,.51,0,1.38,.46,1.82,.21,'#c73d26')
  shell(0,.581,0,1.424,.112,1.866,.045,'#ffb74c')
  shell(0,.746,0,1.35,.15,1.76,.065,'#ee7256')
  shell(0,.796,0,1.16,.135,1.45,.063,'#532835')
  shell(0,.958,-.57,1.26,.547,.22,.102,'#ed5c4a')
  shell(0,.924,.68,1.34,.31,.43,.148,'#ffe7ac')
  for(const sign of [-1,1]){
    shell(sign*.29,.977,-.42,.51,.448,.17,.073,'#793532')
    shell(sign*.637,.833,0,.137,.2,1.61,.062,'#ffcc7c')
    for(const z of [-.61,.61]){
      const wheel=new T.CylinderGeometry(.132,.132,.18,12).rotateZ(Math.PI/2)
      part(wheel,'#3c2533',.49*sign,.211,z)
    }
  }
  const car=mergeGeometries(parts)
  const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.18})
  paint.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*.24;
      #include <opaque_fragment>`)
  }
  const train:T.Mesh[]=[]
  const reflections:(()=>void)[]=[]
  const lamps=new T.MeshBasicMaterial({color:new T.Color('#ffdfa2').multiplyScalar(5)})
  for(let i=0;i<4;i++){
    const coach=new T.Mesh(car,paint)
    coach.name='Coaster '+(i+1)
    w.scene.add(coach)
    train.push(coach)
    if(i===1||i===2)continue
    for(const side of [-1,1]){
      const light=new T.Mesh(new T.SphereGeometry(.093,14,9),lamps)
      light.position.set(side*.41,i?.515:.933,i?-.923:.898)
      coach.add(light)
      const glow=w.glow(i?'#ff6436':'#ffe6ac',0,0,0,1.04,i?.63:1.04)
      reflections.push(()=>glow.position.copy(light.position).applyQuaternion(coach.quaternion).add(coach.position))
    }
  }
  const trailCount=18
  for(const side of [-1,1]){
    const strip=new T.PlaneGeometry(1,1,trailCount,1)
    const m=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;void main(){
        float fade=(1.-v.x)*(1.-v.x)*(1.-abs(2.*v.y-1.));
        gl_FragColor=vec4(1.,.23,.061,.55*fade);
      }`})
    const trail=new T.Mesh(strip,m)
    trail.frustumCulled=false
    w.scene.add(trail)
    w.tick(time=>{
      const a=strip.attributes.position
      for(let j=0;j<=trailCount;j++){
        frame(distance(time)-6.92-2.19*j/trailCount)
        p.addScaledVector(s,side*.41).addScaledVector(u,.45)
        a.setXYZ(j,p.x,p.y,p.z)
        p.addScaledVector(u,.156)
        a.setXYZ(j+trailCount+1,p.x,p.y,p.z)
      }
      a.needsUpdate=true
    })
  }
  w.tick(time=>{
    for(const [i,coach] of train.entries()){
      frame(distance(time)-i*2.013)
      coach.position.copy(p)
      coach.quaternion.setFromRotationMatrix(pose)
    }
    for(const glow of reflections)glow()
  })
}

// Terracotta stairs lead from the avenue to the inside of the loop.
// The narrow landing is clear of the car envelope, including its bank.
export function boardingPlatform(w:World){
  const trim=w.mat('#ffaf58','metal',.26)
  const wood=w.mat('#833842','plaster')
  const enamel=w.mat('#fd864e','ceramic',.14)
  const lamp=w.mat('#ffd08c','flat',1.22)
  const deck=w.mat('#a06061','tile')
  const z=3.45,rise=1.94,start=-3.45,end=-9.96
  w.bounds[0]=-15.33
  w.floor=(x,b)=>Math.abs(b-z)<1.55?rise*T.MathUtils.clamp((start-x)/(start-end),0,1):0
  for(const s of [-1,1]){
    w.solid(-10.14,z+s*22.38,8.35,41.91)
    const a=z+s*.97
    w.solid((start+end)/2,a,6.51,.085)
    w.solid(-12.28,z+s*1.43,4.71,.082)
    w.solid(end,z+s*1.24,.088,.5)
    w.tube(trim,[[start,.93,a],[end,rise+.93,a],[end-.26,rise+.93,z+s*1.43],[-14.64,rise+.93,z+s*1.43]],.054)
    for(let i=0;i<=6;i++){
      const t=i/6,x=start+(end-start)*t
      w.cyl(trim,x,rise*t+.43,a,.037,.037,1.04,12)
      w.ball(lamp,x,rise*t+.97,a,.077)
      if(i<5)w.cyl(trim,-10.28-i*1.036,rise+.46,z+s*1.43,.035,.035,.95,12)
    }
  }
  w.solid(-14.65,z,.1,2.95)
  w.tube(trim,[[-14.64,rise+.93,z-1.43],[-14.64,rise+.93,z+1.43]],.054)
  for(let i=0;i<14;i++){
    const pitch=(start-end)/14,x=start-(i+.5)*pitch,h=rise*(i+1)/14
    w.box(wood,x,h*.5,z,pitch,h,1.93)
    // The enamel tread stands proud of the riser as it does of the sides.
    w.box(enamel,x,h-.035,z,pitch+.008,.078,1.94)
    w.box(trim,x+pitch*.45,h+.009,z,.046,.023,1.94)
    if(!(i%3))w.box(lamp,x+pitch*.5,h-.068,z,.02,.032,1.77)
  }
  w.box(wood,-12.31,.91,z,4.7,1.83,2.86)
  w.box(deck,-12.31,1.88,z,4.7,.12,2.91)
  w.box(lamp,-12.31,1.842,z,4.72,.05,2.93)
  // Two opaline lanterns and a pearl-edged departure bench.
  for(const x of [-12.44,-14.26]){
    w.cyl(trim,x,2.99,z+1.35,.055,.086,2.14)
    w.cyl(wood,x,4.03,z+1.35,.215,.131,.12)
    w.ball(lamp,x,4.23,z+1.35,.274,.25,.274)
    w.glow('#ffb338',x,4.23,z+1.35,2.04,.43)
  }
  w.box(enamel,-12.38,2.24,z+.995,2.53,.61,.56)
  w.box(trim,-12.38,2.565,z+.995,2.59,.043,.6)
  w.box(wood,-12.38,2.81,z+1.229,2.56,.53,.105)
  w.solid(-12.38,z+.995,2.55,.61)
}
