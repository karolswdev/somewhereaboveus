import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {World} from '../../world'

// What the later leaks are built with. A thing is modelled in metres about
// its own foot, +z toward whoever finds it, from primitives painted one flat
// colour each, and baked into a single matte mesh: one draw, no glow.
const {PI:pi}=Math
export type P=[number,number,number]
const up=new T.Vector3(0,1,0),q=new T.Quaternion(),m=new T.Matrix4()

/** Painted primitives, collected and then merged. */
export class Kit{
  private parts:T.BufferGeometry[]=[]
  private frame=new T.Matrix4()
  /** What is added next stands in this frame: a chair, a place at table. `roll` tips it about its own z. */
  at(x=0,y=0,z=0,yaw=0,roll=0){this.frame.makeRotationFromEuler(new T.Euler(0,yaw,roll,'YXZ')).setPosition(x,y,z)}
  add(c:string,geo:T.BufferGeometry,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    const g=geo.index?geo.toNonIndexed():geo
    g.applyMatrix4(m.makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')).setPosition(x,y,z)).applyMatrix4(this.frame)
    g.deleteAttribute('uv')
    if(!g.attributes.normal)g.computeVertexNormals()
    const n=g.attributes.position.count,paint=new Float32Array(n*3),tone=new T.Color(c)
    for(let i=0;i<n;i++)tone.toArray(paint,i*3)
    this.parts.push(g.setAttribute('color',new T.BufferAttribute(paint,3)))
  }
  box(c:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
    this.add(c,new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz)
  }
  /** A cylinder, bottom radius first. Turned by rx=pi/2 its top points along +z. */
  cyl(c:string,x:number,y:number,z:number,r:number,h:number,n=12,top=r,rx=0,rz=0){
    this.add(c,new T.CylinderGeometry(top,r,h,n),x,y,z,rx,0,rz)
  }
  ball(c:string,x:number,y:number,z:number,rx:number,ry=rx,rz=rx,n=10){
    this.add(c,new T.SphereGeometry(1,n,Math.ceil(n*.7)).scale(rx,ry,rz),x,y,z)
  }
  /** Turned on a lathe: [radius,height] from under the foot, round the outside, to the middle of the well. */
  turn(c:string,x:number,y:number,z:number,profile:number[][],n=14,rx=0,ry=0,rz=0){
    this.add(c,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n),x,y,z,rx,ry,rz)
  }
  /** A round bar from a to b. */
  rod(c:string,a:P,b:P,r:number,n=6,end=r){
    const d=new T.Vector3(...b).sub(new T.Vector3(...a)),h=d.length()
    this.add(c,new T.CylinderGeometry(end,r,h,n).translate(0,h/2,0).applyQuaternion(q.setFromUnitVectors(up,d.normalize())),...a)
  }
  tube(c:string,pts:P[],r:number,n:number,sides=4){
    this.add(c,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,sides))
  }
  /** A flat sheet, its corners counter-clockwise as seen from its face. */
  sheet(c:string,pts:P[],flip=false){
    const v=flip?[...pts].reverse():pts,flat:number[]=[]
    for(let i=1;i<v.length-1;i++)flat.push(...v[0],...v[i],...v[i+1])
    this.add(c,new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(flat,3)))
  }
  /** A curved panel: f(u,v) over the unit square, `nu` by `nv` faces, smooth across them. Its face is the side from which u runs right and v runs up. */
  skin(c:string,f:(u:number,v:number)=>P,nu:number,nv:number){
    const pos:number[]=[],index:number[]=[]
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)pos.push(...f(i/nu,j/nv))
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
      const a=j*(nu+1)+i,b=a+nu+1
      index.push(a,a+1,b+1,a,b+1,b)
    }
    const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex(index);g.computeVertexNormals()
    this.add(c,g)
  }
  /** An outline [x,y] given `depth` along z and centred on it: a section cut through something. `bevel` rounds its two faces into its edge without growing it. */
  slab(c:string,outline:number[][],depth:number,x=0,y=0,z=0,rx=0,ry=0,rz=0,bevel=0){
    const shape=new T.Shape(outline.map(([a,b])=>new T.Vector2(a,b)))
    this.add(c,new T.ExtrudeGeometry(shape,bevel?{depth:depth-2*bevel,bevelSize:bevel,bevelOffset:-bevel,bevelThickness:bevel,bevelSegments:2}:{depth,bevelEnabled:false})
      .translate(0,0,bevel-depth/2),x,y,z,rx,ry,rz)
  }
  /** One mesh in a group at its foot. `lean` lays the foot along the slope it stands on. */
  bake(name:string,w:World,x:number,z:number,yaw=0,y=w.floor(x,z),lean=false){
    const mesh=new T.Mesh(mergeGeometries(this.parts),new T.MeshLambertMaterial({vertexColors:true})),g=new T.Group().add(mesh)
    mesh.castShadow=mesh.receiveShadow=true
    // Strip blends a leak in, which queues it with the room's water and glows: drawn first, it still hides like a solid.
    mesh.renderOrder=-1
    g.name=name;g.position.set(x,y,z);g.rotation.y=yaw
    if(lean)g.quaternion.premultiply(q.setFromUnitVectors(up,
      new T.Vector3(w.floor(x-.4,z)-w.floor(x+.4,z),.8,w.floor(x,z-.4)-w.floor(x,z+.4)).normalize()))
    return g
  }
}

/** A rounded rectangle about its centre. */
export function rounded(w:number,h:number,r:number){
  const s=new T.Shape(),x=w/2-r,y=h/2-r
  s.absarc(x,y,r,0,pi/2);s.absarc(-x,y,r,pi/2,pi);s.absarc(-x,-y,r,pi,pi*1.5);s.absarc(x,-y,r,pi*1.5,pi*2)
  return s
}
