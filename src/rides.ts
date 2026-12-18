import * as T from 'three'
import {pigmentMap} from './materials/pigment'
import type {SkyChute} from './scenes/skyChute'
import type {World,Pt} from './world'

const {smoothstep,clamp}=T.MathUtils
export const beltSpeed=.85/Math.hypot(1,.4)
type Flume={mouth:T.Vector3,curve:T.CatmullRomCurve3,landing:T.Vector3,duration:number}

// Only walking can engage a slide. The Drift camera never drives this state.
export class Rides {
  chute?:SkyChute
  active=false
  progress=0
  private flumes:Flume[]=[]
  private ride!:Flume
  private path!:T.CatmullRomCurve3
  private attitude=new T.Quaternion()
  private splash?:(p:T.Vector3)=>void
  constructor(private w:World){}
  moisture=0
  wind=0
  cocoon=0
  choir=0
  onCoaster=false
  private train?:{
    board:()=>boolean
    seat:(progress:number|null)=>number
    wash:T.MeshBasicMaterial
    origin:T.Vector3
    view:T.Quaternion
    clock:number
    exit:number
  }
  railway(board:()=>boolean,seat:(progress:number|null)=>number){
    // A soft shutter hides the moment the waiting passenger takes a seat.
    const wash=new T.MeshBasicMaterial({color:'#190e27',transparent:true,opacity:0,depthTest:false,depthWrite:false,fog:false})
    wash.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','gl_Position = vec4(position.xy,0.,1.);')
    }
    const screen=this.w.mesh(new T.PlaneGeometry(2,2),wash)
    screen.frustumCulled=false;screen.renderOrder=999
    this.w.tick(()=>{screen.visible=wash.opacity>0})
    this.train={board,seat,wash,origin:new T.Vector3(),view:new T.Quaternion(),clock:0,exit:-1}
  }
  canBoard(){
    return !!this.train&&!this.active&&this.w.altitude<.18&&this.train.board()
  }
  toggleCoaster(){
    const t=this.train,c=this.w.camera
    if(!t)return
    if(this.onCoaster){
      if(t.exit<0)t.exit=0
    }else if(this.canBoard()){
      this.onCoaster=this.active=true
      t.origin.copy(c.position);t.view.copy(c.quaternion)
      this.progress=t.clock=0;t.exit=-1
    }
  }
  private circuit(dt:number){
    const t=this.train!,c=this.w.camera
    t.clock+=dt
    const elapsed=Math.max(0,t.clock-.36)
    this.progress=Math.min(1,elapsed/30)
    if(this.progress>=1&&t.exit<0)t.exit=0
    if(t.exit>=0)t.exit+=dt
    const fade=(a:number)=>smoothstep(a,0,.29)*(1-smoothstep(a,.39,.78))
    t.wash.opacity=Math.max(fade(t.clock),fade(t.exit))
    let rush=0
    if(t.exit>=.35){
      t.seat(null)
      c.position.copy(t.origin);c.quaternion.copy(t.view)
      if(t.exit>=.78)this.active=this.onCoaster=false
    }else if(elapsed>0){
      rush=t.seat(this.progress)
    }
    this.wind=T.MathUtils.damp(this.wind,rush,4.2,dt)
    return true
  }

  belt(position:T.Vector3){
    if(this.w.id!=='mall'||this.w.altitude>.18)return 0
    const {x,y,z}=position
    if(Math.abs(Math.abs(x)-6.37)>1.21||z> -13.55||z< -27.45)return 0
    if(z< -26.65&&y<4.9)return 0
    return -Math.sign(x)*beltSpeed
  }
  add(mouth:Pt,curve:T.CatmullRomCurve3,landing:Pt,duration:number){
    this.flumes.push({mouth:new T.Vector3(...mouth),curve,landing:new T.Vector3(...landing),duration})
    this.splash??=spray(this.w)
  }
  private start(f:Flume){
    const c=this.w.camera
    this.attitude.copy(c.quaternion)
    this.ride=f
    this.active=true
    this.progress=0
    // Build the view trajectory from the very curve used to sweep the chute.
    // The lip lets the rider sit down; the last metre continues into the pool.
    const points=[c.position.clone()]
    for(let i=0;i<=24;i++){
      const u=i/24,p=f.curve.getPointAt(u)
      p.y+=.99+.19*(1-smoothstep(u,0,.24))-.15*smoothstep(u,.79,1)
      points.push(p)
    }
    const end=f.landing.clone();end.y+=.61
    points.push(end)
    this.path=new T.CatmullRomCurve3(points)
    this.path.arcLengthDivisions=360
  }
  advance(dt:number,velocity:T.Vector3){
    const w=this.w,c=w.camera
    if(this.onCoaster)return this.circuit(dt)
    if(this.chute){
      if(!this.active&&this.chute.mouth)this.chute.start(velocity)
      if(this.active){this.chute.advance(dt);return true}
      return false
    }
    this.wind=T.MathUtils.damp(this.wind,0,5,dt)
    if(!this.active){
      if(!this.flumes.length||w.altitude>.18)return false
      const f=this.flumes.find(({mouth:p})=>Math.abs(p.y+1.67-c.position.y)<.8&&
        Math.abs(p.x-c.position.x)<.61&&Math.abs(p.z-c.position.z)<.43)
      if(!f)return false
      this.start(f)
    }
    const prev=this.progress,t=this.progress=Math.min(1,prev+dt/this.ride.duration)
    const plunge=.846,q=Math.min(t/plunge,1)
    const u=q*(.36+.64*q),path=this.path
    const eye=path.getPointAt(u)
    const a=path.getPointAt(Math.max(0,u-.039))
    const b=path.getPointAt(Math.min(1,u+.092))
    const d=b.clone().sub(a).normalize()
    const turn=new T.Vector3().crossVectors(path.getTangentAt(u),path.getTangentAt(Math.min(1,u+.1))).y
    const pitch=clamp(Math.asin(d.y)*.71-.149,-.68,.17)
    const yaw=Math.atan2(-d.x,-d.z)
    const settle=smoothstep(t,.76,1)
    const roll=clamp(turn*.23,-.134,.134)*(1-settle)
    c.rotation.set(T.MathUtils.lerp(pitch,-.075,settle),yaw,roll,'YXZ')
    c.quaternion.slerp(this.attitude,1-smoothstep(t,0,.235))
    const p=this.ride.landing
    if(t>=plunge){
      if(prev<plunge){
        this.splash!(p)
        w.wake(p.x,p.z,2)
        w.play('splash',p,1)
      }
      const r=(t-plunge)/(1-plunge)
      eye.y=T.MathUtils.lerp(eye.y,w.floor(p.x,p.z)+1.67,smoothstep(r,.17,1))-.16*Math.sin(Math.PI*r)**2
    }
    c.position.copy(eye)
    if(t>=1)this.active=false
    return true
  }
}

// A cloud breaks into low plumes of atomised water. The translucent layers
// billow out from the impact rather than drawing a solid wall around the eye.
function spray(w:World){
  const age={value:2},grain={value:pigmentMap}
  function instances(count:number,material:T.ShaderMaterial){
    const quad=new T.PlaneGeometry(1,1)
    const g=new T.InstancedBufferGeometry()
    g.index=quad.index;g.setAttribute('position',quad.attributes.position)
    g.instanceCount=count
    g.setAttribute('seed',new T.InstancedBufferAttribute(Float32Array.from({length:count*4},w.rand),4))
    const part=w.mesh(g,material)
    part.frustumCulled=false;part.visible=false
    return part
  }
  const plumes=instances(29,new T.ShaderMaterial({
    uniforms:{age,grain},transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 seed;
      uniform float age;
      varying vec2 uv0,flow;
      varying float mist;
      void main(){
        float t=clamp((age-seed.y*.18)/(.67+.34*seed.z),0.,1.);
        float a=seed.x*6.2831853+seed.z*t*.17;
        float radius=.19+(1.45+.92*seed.y)*pow(t,.74);
        float y=.051+(.47+.46*seed.w)*4.*t*(1.-t);
        vec4 eye=modelViewMatrix*vec4(radius*cos(a),y,radius*sin(a),1.);
        uv0=position.xy*2.;
        float size=(.69+.56*seed.w)*(.25+.89*sin(t*2.36));
        eye.xy+=uv0*vec2(1.02,.76)*size;
        gl_Position=projectionMatrix*eye;
        mist=smoothstep(.03,.24,t)*(1.-smoothstep(.31,1.,t))*smoothstep(.17,.6,-eye.z);
        flow=seed.zw*4.+vec2(seed.w*.17,-.28)*t;
      }`,
    fragmentShader:`
      varying vec2 uv0,flow;
      varying float mist;
      uniform sampler2D grain;
      void main(){
        vec2 p=uv0*.23+flow;
        vec4 cloud=texture2D(grain,p);
        vec2 eddy=texture2D(grain,p*1.52+cloud.ra*.28).rg;
        float vapor=cloud.r*.56+eddy.r*.37+eddy.g*.24;
        float density=smoothstep(.32,.89,vapor);
        float mask=1.-smoothstep(.0,.97,dot(uv0,uv0));
        vec3 col=mix(vec3(.21,.32,.6),vec3(.68,.77,.94),vapor);
        gl_FragColor=vec4(col,mist*mask*(.061+.32*density));
      }`
  }))
  // The finest drops receive a dim blue transmitted body and a small,
  // off-axis specular edge. Orient the footprint along the ballistic tangent.
  const drops=instances(1750,new T.ShaderMaterial({
    uniforms:{age},transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 seed;
      uniform float age;
      varying vec2 uv0;
      varying float veil,glint;
      void main(){
        float a=6.2831853*seed.x;
        float t=clamp((age-.175*seed.w)/(.57+.41*seed.z),0.,1.);
        float lift=.14+1.06*seed.z*seed.z;
        float reach=1.05+1.74*seed.y;
        vec3 dir=vec3(cos(a),0.,sin(a));
        vec3 p=dir*(.128+reach*t);
        p.y=.043+4.*lift*t*(1.-t);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        vec3 vel=mat3(modelViewMatrix)*(dir*reach+vec3(0.,4.*lift*(1.-2.*t),0.));
        vec2 axis=vel.xy+eye.xy*vel.z/max(-eye.z,.12);
        float magnitude=length(axis);
        axis/=max(magnitude,.001);
        uv0=position.xy*2.;
        float size=.00069+.0043*seed.w*seed.w;
        eye.xy+=axis*uv0.y*(size+.00143*magnitude)+vec2(axis.y,-axis.x)*uv0.x*size;
        gl_Position=projectionMatrix*eye;
        veil=smoothstep(.01,.13,t)*(1.-smoothstep(.51,1.,t))*smoothstep(.13,.41,-eye.z);
        glint=seed.z;
      }`,
    fragmentShader:`
      varying vec2 uv0;
      varying float veil,glint;
      void main(){
        vec2 offset=uv0-vec2(.17,.39);
        float edge=1.-smoothstep(.18,1.,dot(uv0,uv0));
        float peak=exp(-dot(offset,offset)*6.)*(.44+.5*glint);
        gl_FragColor=vec4(vec3(.19,.32,.56)+peak*.64,veil*edge*.71);
      }`
  }))
  drops.renderOrder=1
  let birth=-10
  w.tick(time=>{
    age.value=time-birth
    plumes.visible=drops.visible=age.value<1.2
    w.rides.moisture=1-smoothstep(age.value,.028,.82)
  })
  return (p:T.Vector3)=>{birth=w.u.tm.value;plumes.position.copy(p);drops.position.copy(p)}
}
