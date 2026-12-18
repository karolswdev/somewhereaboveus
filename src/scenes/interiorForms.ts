import {urn} from '../materials/botanical'
import * as T from 'three'
import type {World, Pt} from '../world'

export const pi = Math.PI
export const sides = [-1, 1]
export const robes = ['#ff914b','#afb0ff','#ffc936','#f773a9','#93d3b7','#d74e27']
export const flat = (w:World,c:string,p=1)=>w.mat(c,'flat',p-1)

export function room(w:World, x:number, z:number, h:number, wall:string, floor:T.Material, roof='#0c0811'){
  w.bounds=[-x+.4,x-.4,-z+.4,z-.4]
  w.box(floor,0,-.12,0,x*2,.24,z*2)
  if(roof) w.box(roof,0,h+.1,0,x*2,.2,z*2).castShadow=false
  for(const s of sides){
    // Walls overrun the floor and the roof by 0.3 m and each other at the
    // corners, so no join shows the void behind it.
    w.box(wall,s*(x+.1),h/2,0,.2,h+.6,2*z+.4).castShadow=false
    w.box(wall,0,h/2,s*(z+.1),2*x+.4,h+.6,.2).castShadow=false
  }
  w.floorReflection(0)
}

export function aisle(w:World,d:number, start:number, lookY:number,fov:number){
  w.start=[0,1.67,start]; w.look=[0,lookY,0]; w.fov=fov
  w.path=[w.start,[.45,1.8,start*.56],[-.65,1.78,1],[.3,1.73,-d*.61],[0,1.67,-d]]
  w.gate(w.prev,0,0,d,'#987ece',3.3,4,pi)
  w.gate(w.next,0,0,-d,'#ffb798',3.5,4.7)
  w.sound('hum',0,4,-4,.56)
}

// A signed-distance pool of diffuse light. Scales are radius in local metres.
const glowMaterials = new WeakMap<World,Map<string,T.ShaderMaterial>>()
export function pool(w:World,c:string,x:number,y:number,z:number,a:number,b:number,alpha=.52,yaw=0) {
  if(!glowMaterials.has(w)) glowMaterials.set(w,new Map())
  const cache=glowMaterials.get(w)!
  const key=c+alpha
  if(!cache.has(key)) cache.set(key,new T.ShaderMaterial({
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    uniforms:{tint:{value:new T.Color(c).multiplyScalar(alpha)}},
    vertexShader:`varying vec2 v;
      void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform vec3 tint;
      void main(){float f=1.-smoothstep(.0,1.,length(v));gl_FragColor=vec4(tint,f*f);}`
  }))
  const m=w.mesh(new T.PlaneGeometry(a*2,b*2),cache.get(key)!,x,y,z)
  m.rotation.order='YXZ'; m.rotation.set(-pi/2,yaw,0)
  m.castShadow=false
  return m
}

export function pane(w:World,m:T.Material|string,x:number,y:number,z:number,width:number,h:number,yaw=0){
  const r=width/2
  const path=new T.Shape()
  path.moveTo(-r,0); path.lineTo(r,0); path.lineTo(r,h-r)
  path.absarc(0,h-r,r,0,pi,false); path.closePath()
  const face=w.mesh(new T.ShapeGeometry(path),m,x,y,z)
  face.rotation.y=yaw;face.castShadow=false
  return face
}

export function ring(w:World,m:T.Material|string,x:number,y:number,z:number,r:number,t:number) {
  const mesh=w.mesh(new T.TorusGeometry(r,t,8,64),m,x,y,z)
  mesh.rotation.x=-pi/2
  return mesh
}

export function drape(w:World,c:string,x:number,y:number,z:number,width:number,h:number,yaw=0,gather=.34){
  const g=new T.PlaneGeometry(1,1,80,10)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i)+.5
    const a=pi*(u*16.5+Math.cos(u*14)*.11+.045*v)
    p.setXYZ(i,u*width*(1-gather*v)+.075*Math.sin(pi*v),v*h+.042*Math.sin(a)*(1-v),
      (.16*Math.cos(a)+.045*Math.sin(a*2))*(1-.5*v))
  }
  g.computeVertexNormals()
  const m=w.mat(c,'cloth',.09);m.side=T.DoubleSide
  w.mesh(g,m,x,y,z).rotation.y=yaw
}

export function pot(w:World,x:number,y:number,z:number,f=1){
  urn(w,x,y,z,f)
  w.round(x,z,.56*f,y-.5,y+3)
}

export function stars(w:World,y:number,x:number,z:number,count:number){
  const m=flat(w,'#ece8ff',1.45)
  for(let i=0;i<count;i++){
    w.mesh(new T.OctahedronGeometry(.009+w.rand()**5*.052),m,(w.rand()*2-1)*x,y-.1-w.rand()*.55,(w.rand()*2-1)*z)
  }
}

export function rail(w:World,a:Pt,b:Pt,h=1.05,c='#e1b5b1'){
  const n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/.24)
  for(let i=0;i<=n;i++){
    const t=i/n
    w.box(c,a[0]*(1-t)+b[0]*t,h/2+a[1]*(1-t)+b[1]*t,a[2]*(1-t)+b[2]*t,.038,h,.038)
  }
  w.tube(c,[[a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]]],.065,2)
}

// A soft, projected shadow to retain contact in broad ambient illumination.
export function shade(w:World,x:number,y:number,z:number,rx:number,rz:number,yaw=0) {
  const cache=glowMaterials.get(w)??new Map<string,T.ShaderMaterial>()
  glowMaterials.set(w,cache)
  if(!cache.has('shade')) cache.set('shade',new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`varying vec2 v;
      void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
      void main(){float a=1.-smoothstep(.42,1.,length(v));gl_FragColor=vec4(.008,.003,.018,a*.73);}`
  }))
  const p=w.mesh(new T.PlaneGeometry(rx*2,rz*2),cache.get('shade')!,x,y,z)
  p.rotation.order='YXZ'; p.rotation.set(-pi/2,yaw,0)
  return p
}
