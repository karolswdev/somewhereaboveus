import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Surfaces,noise,vert } from './materials/surfaces'
import { Presence } from './presence'
import {Resonance} from './resonance'
import { Rides } from './rides'
import type {SoundKind} from './audio'
import { pilgrim } from './materials/drapery'
import { Banks } from './materials/fog'
import { passage } from './materials/portal'
import { Firmament } from './materials/sky'
import * as fx from './materials/weather'
import graph from '../specs/world_architecture.json'

export const zones=graph.zones
export type Pt=[number,number,number]
type M=T.Material|string
type Tick=(time:number,dt:number)=>void
type Source={kind:'falls'|'pool'|'wind'|'hum',x:number,y:number,z:number,gain:number}
export type Gate={target:string,x:number,y:number,z:number,width:number,height:number,yaw:number}

export class World extends Surfaces {
  scene=new T.Scene()
  next:string
  prev:string
  links:string[]
  start:Pt=[0,1.67,14]
  look:Pt=[0,2,0]
  path:Pt[]=[]
  gaze:Pt[]=[]
  fov=61
  altitude=0
  attunement=0
  ascendancy=0
  /** 0..1 while the story's tape runs back to an earlier take. */
  recall=0
  voidAt?:(x:number,z:number)=>boolean
  underpass=-Infinity
  ceiling?:(x:number,z:number)=>number
  orbits:T.Mesh[]=[]
  timeScale=1
  bud?:(x:number,z:number,strength:number)=>void
  onDiscLit?:()=>void
  lightDiscs?:()=>void
  /** Extra degrees of lens while a room draws its first breath. */
  lens=0
  arrival?:{hold:()=>void,begin:()=>void,release:()=>void}
  bounds=[-20,20,-20,20]
  floor: (x:number,z:number)=>number=()=>0
  gates:Gate[]=[]
  emitters:Source[]=[]
  walls:number[][]=[]
  ticks:Tick[]=[]
  actors:T.Group[]=[]
  /** Lamps a room lights only for a moment (Engine.warm). */
  flares:T.Light[]=[]
  readonly rides=new Rides(this)
  readonly resonance=new Resonance(this)
  readonly presence=new Presence(this)
  play: (kind:SoundKind,position:{x:number,y:number,z:number},value:number)=>void=()=>{}
  organ?:{near:()=>boolean,note:(i:number)=>void,pick:(ray:T.Raycaster)=>number}
  popBubble?:(ray:T.Raycaster)=>boolean
  gaits:((time:number)=>void)[]=[]
  private parts:T.Mesh[]=[]
  private seed=909
  constructor(public id:string,public camera:T.PerspectiveCamera){
    super()
    const zone=zones.find(z=>z.id===id)!
    this.next=zone.next;this.prev=zone.prev;this.links=zone.links
  }
  rand=()=>((this.seed=Math.imul(this.seed,1664525)+1013904223>>>0)/4294967296)
  tick(fn:Tick){this.ticks.push(fn)}
  update(t:number,dt:number){
    this.u.tm.value=t
    this.resonance.update(t)
    for(const fn of this.ticks)fn(t,dt)
    for(const gait of this.gaits)gait(t)
  }
  solid(x:number,z:number,w:number,d:number,lo=-100,hi=100){this.walls.push([x,z,w/2,d/2,lo,hi,0])}
  round(x:number,z:number,r:number,lo=-100,hi=100){this.walls.push([x,z,r,r,lo,hi,1])}
  blocked(x:number,y:number,z:number,air=false){
    if(!air&&(this.voidAt?.(x,z)||y<=this.underpass))return true
    const [l,r,b,f]=this.bounds
    if(x<l||x>r||z<b||z>f)return true
    // Asked hundreds of times a frame. Nothing nearer than `w` along either axis is nearer than `w`, so most of the
    // round ones are settled without the distance.
    const walls=this.walls
    for(let i=0;i<walls.length;i++){
      const s=walls[i]
      if(y<s[4]||y>s[5])continue
      const dx=x-s[0],dz=z-s[1],w=s[2]+.25
      if(s[6]?Math.abs(dx)<w&&Math.abs(dz)<w&&Math.hypot(dx,dz)<w:Math.abs(dx)<w&&Math.abs(dz)<s[3]+.25)return true
    }
    // Pilgrims who are standing where they were placed are bodies: a walker
    // goes round them, a floater over. Those a scene moves (the procession,
    // the bathers) are left passable so they can never pin the visitor.
    for(const actor of this.actors){
      const home=actor.userData.home as number[]|undefined
      if(!home||y<home[1]-.4||y>home[4])continue
      const p=actor.position
      if(Math.abs(p.x-home[0])+Math.abs(p.z-home[2])>.05)continue
      if(Math.hypot(x-p.x,z-p.z)<home[3])return true
    }
    return false
  }
  sound(kind:Source['kind'],x:number,y:number,z:number,gain=1){this.emitters.push({kind,x,y,z,gain})}
  light(sky:string,ground:string,intensity=1.55,sun='#fff2dd',power=2.25,pos:Pt=[12,22,10]){
    this.scene.add(new T.HemisphereLight(sky,ground,intensity))
    const key=new T.DirectionalLight(sun,power)
    key.position.set(...pos).normalize().multiplyScalar(66)
    key.castShadow=true
    Object.assign(key.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:130})
    if(this.id==='valley')Object.assign(key.shadow.camera,{left:-22,right:22,top:22,bottom:-22})
    key.shadow.mapSize.set(2048,2048)
    key.shadow.bias=-.00026;key.shadow.normalBias=.036
    this.scene.add(key)
    return key
  }
  point(tint:string,x:number,y:number,z:number,intensity:number,range:number){
    const l=new T.PointLight(tint,intensity,range,1.65)
    l.position.set(x,y,z);this.scene.add(l);return l
  }
  fog(c:string,a:number,b:number){this.scene.fog=new T.Fog(c,a,b);this.scene.background=new T.Color(c)}
  private skyDome=new Firmament()
  celestial(kind:'sun'|'moon',direction:Pt,radius:number,color:string,peak?:number){
    this.skyDome.body(kind,direction,radius,color,peak)
  }
  sky(top:string,horizon:string,clouds:string|null=null,stars=false){
    this.scene.add(this.skyDome.dome(top,horizon,clouds,stars,this.u.tm))
  }
  floorReflection(y:number){this.plane(y)}
  mesh(g:T.BufferGeometry,m:M,x=0,y=0,z=0){
    const obj=new T.Mesh(g,typeof m==='string'?this.mat(m):m)
    obj.position.set(x,y,z)
    obj.castShadow=obj.receiveShadow=!obj.material.transparent
    this.scene.add(obj);this.parts.push(obj)
    return obj
  }
  box(m:M,x:number,y:number,z:number,w:number,h:number,d:number){
    return this.mesh(new T.BoxGeometry(w,h,d),m,x,y,z)
  }
  cyl(m:M,x:number,y:number,z:number,rt:number,rb:number,h:number,segments=32){
    return this.mesh(new T.CylinderGeometry(rt,rb,h,segments),m,x,y,z)
  }
  ball(m:M,x:number,y:number,z:number,rx:number,ry=rx,rz=rx){
    const obj=this.mesh(new T.SphereGeometry(1,rx<.3?12:24,rx<.3?8:16),m,x,y,z)
    obj.scale.set(rx,ry,rz)
    return obj
  }
  tube(m:M,pts:Pt[],r:number,segments=32){
    return this.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),segments,r,10,false),m)
  }
  arch(m:M,x:number,y:number,z:number,width:number,height:number,b:number,d:number,yaw=0){
    const r=width/2,h=height-r
    const s=new T.Shape()
    s.moveTo(-r-b,0);s.lineTo(-r-b,h)
    s.absarc(0,h,r+b,Math.PI,0,true);s.lineTo(r+b,0);s.lineTo(r,0);s.lineTo(r,h)
    s.absarc(0,h,r,0,Math.PI,false);s.lineTo(-r,0)
    const bevel=Math.min(b*.14,d*.1,.055)
    const g=new T.ExtrudeGeometry(s,{depth:d,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:24}).translate(0,0,-d/2)
    const obj=this.mesh(g,m,x,y,z)
    obj.rotation.y=yaw
    return obj
  }
  gate(target:string,x:number,y:number,z:number,c:string,width=3.5,height=5,yaw=0){
    this.gates.push({target,x,y,z,width,height,yaw})
    for(const side of [-1,1]){
      const d=width*.57*side
      this.round(x+Math.cos(yaw)*d,z-Math.sin(yaw)*d,Math.min(.4,width*.072),y,y+height)
    }
    passage(this,this.gates[this.gates.length-1],c,this.gates.length-1)
  }
  banks=new Banks()
  mist(c:string,x:number,y:number,z:number,w:number,h:number,a=.35){
    this.banks.add(c,x,y,z,w,h,a)
  }
  glow(c:string,x:number,y:number,z:number,size:number,a=.5){
    const obj=this.mesh(new T.PlaneGeometry(size,size),fx.lightSheet(this,c,a,'glow'),x,y,z)
    obj.userData.live=true
    this.tick(()=>obj.quaternion.copy(this.camera.quaternion))
    return obj
  }
  beam(c:string,x:number,y:number,z:number,rt:number,rb:number,h:number,a=.2){
    return this.mesh(new T.CylinderGeometry(rt,rb,h,48,1,true),fx.lightSheet(this,c,a,'beam'),x,y,z)
  }
  readonly wakes=new fx.Wakes()
  wake(x:number,z:number,strength:number){this.wakes.step(x,z,this.u.tm.value,strength)}
  water(x:number,y:number,z:number,w:number,d:number,c='#416fc1',ellipse=false){
    const g=ellipse?new T.CircleGeometry(1,96).scale(w/2,d/2,1):new T.PlaneGeometry(w,d)
    const obj=this.mesh(g.rotateX(-Math.PI/2),fx.water(this,c,this.wakes),x,y,z)
    obj.castShadow=false;this.pools.push(obj);return obj
  }
  fall(x:number,y:number,z:number,w:number,h:number,yaw=0,c='#c4d5ff',curtain=false,profile:fx.Flow='natural',contact?:[number,number]){
    const style=curtain?'silver':profile
    const {g,reach}=fx.cascade(w,h,style,false)
    const obj=this.mesh(g,fx.stream(this,c,style,w,h,false),x,y,z)
    obj.rotation.y=yaw
    if(!curtain){
      const spray=fx.cascade(w,h,style,true)
      const outer=this.mesh(spray.g,fx.stream(this,c,style,w,h,true),x,y,z)
      outer.rotation.y=yaw
    }
    const px=x+Math.sin(yaw)*reach,pz=z+Math.cos(yaw)*reach,impact=y-h
    const radius=curtain?.41:style==='pipe'?.77:style==='slide'?.83:style==='weir'?.56:style==='sluice'&&h>4?.63:Math.min(.93,.43+.19*w)
    // A sculpted return can occlude part of a curtain at pool level.
    const [shift,span]=contact??[0,style==='pipe'?w*.17:w*.417]
    this.mist(c,px,impact+radius*.38,pz,w*1.72+radius*2.3,radius*2.1,curtain?.19:.37)
    this.plunge(px+shift*Math.cos(yaw),impact,pz-shift*Math.sin(yaw),radius,span,yaw,curtain?.72:1)
    if(style==='weir'||curtain){
      const haze=fx.atomized(this,span)
      const fringe=this.mesh(haze.g,haze.m,px+shift*Math.cos(yaw),impact,pz-shift*Math.sin(yaw))
      fringe.rotation.y=yaw
      if(curtain)fringe.scale.set(1,.49,.5)
    }
    return obj
  }
  plunge(x:number,y:number,z:number,radius:number,span=0,yaw=0,energy=1){
    this.wakes.add(x,y,z,radius,span,yaw,energy)
    const {g,m}=fx.apron(this,radius,span,energy)
    const obj=this.mesh(g,m,x,y,z)
    obj.rotation.y=yaw
    const count=Math.max(1,Math.ceil(span/1.14))
    for(let i=0;i<count;i++){
      const side=((i+.5)/count*2-1)*span
      this.splash(x+side*Math.cos(yaw),y+.052,z-side*Math.sin(yaw),radius*1.43*energy)
    }
  }
  splash(x:number,y:number,z:number,size=1){
    const geo=new T.BufferGeometry(),pts=[]
    let state=14471+Math.round(x*391+z*131)
    const spray=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
    for(let i=0;i<164;i++)pts.push(spray(),spray(),spray())
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    const obj=new T.Points(geo,new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{tm:this.u.tm,radius:{value:size}},
      vertexShader:`uniform float tm,radius;varying float a;void main(){
        float t=fract(position.z+tm*(.95+position.y*.7));a=(1.-t)*.64;
        vec2 dir=vec2(sin(position.x*6.28),cos(position.x*6.28))*(.12+t*.9);
        vec4 p=modelViewMatrix*vec4(vec3(dir.x,4.*t*(1.-t)*(.11+position.y*.47),dir.y)*radius,1.);
        gl_Position=projectionMatrix*p;gl_PointSize=clamp(24.*radius/-p.z,1.,9.);}`,
      fragmentShader:`varying float a;void main(){gl_FragColor=vec4(1.,1.48,2.13,a*max(0.,1.-2.*length(gl_PointCoord-.5)));}`}))
    obj.position.set(x,y,z);obj.frustumCulled=false;this.scene.add(obj)
  }
  figure(x:number,y:number,z:number,c:string,yaw=0,to?:Pt,scale=1,walking=!!to,eyes=false){
    const phase=this.rand()*6.28
    const group=pilgrim(this,c,phase,walking,eyes)
    group.userData.walking=walking
    group.scale.setScalar(scale)
    this.scene.add(group)
    this.actors.push(group)
    group.position.set(x,y,z);group.rotation.y=yaw
    // A standing pilgrim is a body (see blocked): remember where it stood.
    if(!walking)group.userData.home=[x,y,z,.3*scale+.25,y+3.7*scale]
    this.tick(t=>{
      // A figure a scene moves gives up its body for good, so one that
      // walks a loop can never close on a visitor standing in its place.
      const home=group.userData.home as number[]|undefined
      if(home&&Math.abs(group.position.x-home[0])+Math.abs(group.position.z-home[2])>.05)group.userData.home=undefined
      if(to){
        const u=(1-Math.cos(t*.124+phase))*.5
        group.position.set(x+(to[0]-x)*u,y+(to[1]-y)*u,z+(to[2]-z)*u)
        group.rotation.y=Math.atan2(to[0]-x,to[2]-z)+Math.PI*(.5-.5*Math.tanh(Math.sin(t*.124+phase)*12))
      }
    })
    return group
  }
  batch(){
    this.banks.bake()
    const bins=new Map<string,T.Mesh[]>()
    for(const obj of this.parts){
      const m=obj.material as T.Material
      if(obj.userData.live||obj.parent!==this.scene||m.transparent||(m as T.MeshStandardMaterial).vertexColors||!(m instanceof T.MeshStandardMaterial))continue
      const k=m.uuid+obj.castShadow+obj.receiveShadow
      if(!bins.has(k))bins.set(k,[])
      bins.get(k)!.push(obj)
    }
    for(const list of bins.values()){
      if(list.length<2)continue
      const first=list[0]
      const gs=list.map(obj=>{
        obj.updateMatrix()
        const g=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone()
        g.applyMatrix4(obj.matrix)
        if(!g.attributes.normal)g.computeVertexNormals()
        for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')g.deleteAttribute(k)
        if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
        return g
      })
      const combined=new T.Mesh(mergeGeometries(gs),first.material)
      combined.receiveShadow=first.receiveShadow;combined.castShadow=first.castShadow
      this.scene.add(combined)
      for(const obj of list)this.scene.remove(obj)
      gs.forEach(g=>g.dispose())
    }
    this.parts=[]
  }
  override dispose(){
    this.scene.traverse(obj=>{
      if(obj instanceof T.Mesh||obj instanceof T.Points||obj instanceof T.Line){
        if(obj instanceof T.InstancedMesh)obj.dispose()
        if(obj instanceof T.SkinnedMesh)obj.skeleton.dispose()
        if(!obj.geometry.userData.shared)obj.geometry.dispose()
        for(const m of [obj.material].flat()){m.map?.dispose();m.dispose()}
      }
      // (Every sprite shares one shape, which three keeps.)
      if(obj instanceof T.Sprite){obj.material.map?.dispose();obj.material.dispose()}
      if(obj instanceof T.DirectionalLight)obj.shadow.dispose()
    })
    this.banks.dispose()
    super.dispose()
  }
}
