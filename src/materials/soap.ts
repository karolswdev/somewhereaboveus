import * as T from 'three'
import type {World} from '../world'

// A film ruptures from its thinnest point. Only a few broken arcs and tiny
// beads catch the light as the edge recoils, in the plane facing the visitor.
function glint(w:World){
  const film=new T.ShaderMaterial({
    uniforms:{age:{value:0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`varying vec2 plane;void main(){
      plane=uv*2.-1.;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 plane;uniform float age;
    void main(){
      float a=atan(plane.y,plane.x);
      float r=length(plane);
      float t=1.-pow(1.-age,3.);
      float fold=.022*sin(7.*a+age*3.)+.014*cos(11.*a-age);
      float dr=r-(.44+.37*t+fold*t);
      float arc=(1.-smoothstep(.0,.017+.014*age,abs(dr)))*smoothstep(-.77,.5,cos(5.*a+2.*sin(3.*a))+1.-2.*age);
      float mist=exp(-abs(dr)*25.)*.15;
      float beads=pow(max(0.,cos(29.*a+4.*sin(5.*a))),27.)*exp(-abs(dr-.098*t*sin(9.*a))*68.);
      vec3 iridescence=.86+.59*cos(vec3(.4,2.,4.)+a*3.+t*4.);
      gl_FragColor=vec4(iridescence,(arc+mist+beads)*(1.-age)*(1.-age)*.84);
    }`
  })
  const ring=w.mesh(new T.PlaneGeometry(1,1),film) as T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
  ring.visible=false
  return ring
}

export function bubblesInAir(w:World,orbs:T.Mesh[]){
  const springs=orbs.map((orb,i)=>({
    orb,origin:orb.position.clone(),radius:orb.scale.x,drift:new T.Vector3(),v:new T.Vector3(),
    freq:.34+.18*w.rand(),phase:6*w.rand(),birth:-10,side:i%2?-1:1
  }))
  const flashes=Array.from({length:4},()=>({ring:glint(w),start:-1}))
  let next=0
  function pop(b:typeof springs[number]){
    const f=flashes[next++%flashes.length]
    f.start=w.u.tm.value
    f.ring.position.copy(b.orb.position)
    f.ring.scale.setScalar(Math.max(.45,b.radius*4.3))
    f.ring.quaternion.copy(w.camera.quaternion)
    w.play('bubble',b.orb.position,Math.min(1,.27+b.radius))
    const {x,y,z}=b.orb.position
    if(Math.abs(x)<4&&y-b.radius-w.floor(x,z)<.42)w.wake(x,z,.5+b.radius*.4)
    b.birth=f.start+3.4+w.rand()*1.8
    b.orb.visible=false
    b.v.setScalar(0);b.drift.setScalar(0)
  }
  w.popBubble=ray=>{
    const candidates=springs.filter(b=>b.orb.visible&&b.birth<w.u.tm.value)
    const hit=ray.intersectObjects(candidates.map(b=>b.orb),false)[0]
    if(!hit||hit.distance>3.9)return false
    pop(candidates.find(b=>b.orb===hit.object)!)
    return true
  }
  w.tick((t,dt)=>{
    for(const f of flashes){
      const age=(t-f.start)/.64
      f.ring.visible=age>=0&&age<1
      f.ring.material.uniforms.age.value=age
    }
    const visitor=w.presence,p=w.camera.position,h=Math.min(dt,.06)
    for(const b of springs){
      const {orb,origin,v,drift,radius}=b
      if(t<b.birth)continue
      if(!orb.visible&&Math.abs(origin.x)<4)w.wake(origin.x,origin.z,.32+.43*radius)
      const lift=T.MathUtils.smootherstep(t-b.birth,0,2.1)
      orb.visible=true
      orb.scale.setScalar(radius*(.25+.75*lift))
      const bob=Math.sin(t*b.freq+b.phase)*Math.min(.51,radius*.73+.11)
      const y=T.MathUtils.lerp(w.floor(origin.x,origin.z)-radius*.2,origin.y+bob,lift)
      const x=origin.x+drift.x-p.x,z=origin.z+drift.z-p.z
      const dy=Math.max(0,Math.abs(y+drift.y-p.y+.53)-.72)
      const gap=Math.hypot(x,z,dy)-radius
      const near=visitor.active&&lift>.7&&Math.abs(origin.x)<5.4
      if(near&&visitor.sprint&&gap<.36){pop(b);continue}
      const force=near?1-T.MathUtils.smoothstep(gap,.11,.73):0
      const inv=1/Math.max(.15,Math.hypot(x,z))
      v.x+=(force*(x*inv*8+b.side*2)-drift.x*2.15-v.x*1.72)*h
      v.z+=(force*z*inv*5-drift.z*2.15-v.z*1.72)*h
      v.y+=(force*3.4-drift.y*3.6-v.y*1.82)*h
      drift.addScaledVector(v,h)
      orb.position.set(origin.x,y,origin.z).add(drift)
    }
  })
}
