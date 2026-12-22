import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {RoomId} from '../script'
import type {World} from '../../world'

// Leaks of the middle rooms: a bus stop, a garden hose. Each is
// the plainest version of the thing, at the size it really is, in paint that
// never glows.
const {PI:pi,sin,cos,atan2,max}=Math
type P=[number,number,number]

/** One ordinary object: a group of matte parts, placed on the room's ground. */
class Prop{
  g=new T.Group()
  private paints=new Map<string,T.MeshLambertMaterial>()
  constructor(name:string,x=0,y=0,z=0,yaw=0){
    this.g.name=name;this.g.position.set(x,y,z);this.g.rotation.y=yaw
  }
  paint(c:string){
    if(!this.paints.has(c))this.paints.set(c,new T.MeshLambertMaterial({color:c}))
    return this.paints.get(c)!
  }
  add(geo:T.BufferGeometry,c:string,x=0,y=0,z=0,to:T.Object3D=this.g){
    const m=new T.Mesh(geo,this.paint(c))
    m.position.set(x,y,z);m.castShadow=m.receiveShadow=true
    to.add(m);return m
  }
  box(c:string,x:number,y:number,z:number,w:number,h:number,d:number,to?:T.Object3D){
    return this.add(new T.BoxGeometry(w,h,d),c,x,y,z,to)
  }
  /** A cylinder, bottom radius first. */
  cyl(c:string,x:number,y:number,z:number,r:number,h:number,n=10,top=r,to?:T.Object3D){
    return this.add(new T.CylinderGeometry(top,r,h,n),c,x,y,z,to)
  }
  ball(c:string,x:number,y:number,z:number,rx:number,ry=rx,rz=rx,n=12,to?:T.Object3D){
    const m=this.add(new T.SphereGeometry(1,n,Math.ceil(n*.66)),c,x,y,z,to)
    m.scale.set(rx,ry,rz);return m
  }
  tube(c:string,pts:P[],r:number,n:number,sides=6,to?:T.Object3D){
    return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,sides),c,0,0,0,to)
  }
  /** A part lying along a direction instead of standing up. */
  along(m:T.Mesh,dx:number,dy:number,dz:number){
    m.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP,new T.Vector3(dx,dy,dz).normalize());return m
  }
  /** Bake the parts down to one mesh a paint: a leak is a handful of draws, not sixty. */
  done(){
    const g=this.g,parts:T.Mesh[]=[]
    g.updateMatrixWorld(true)
    g.traverse(o=>{if(o instanceof T.Mesh)parts.push(o)})
    const home=g.matrixWorld.clone().invert()
    g.clear()
    for(const paint of this.paints.values()){
      const same=parts.filter(o=>o.material===paint)
      const m=new T.Mesh(mergeGeometries(same.map(o=>o.geometry.applyMatrix4(o.matrixWorld.premultiply(home)))),paint)
      // Strip blends a leak in, which queues it among the room's waters and
      // films. Drawn ahead of them it still hides, and is hidden, like a solid.
      m.castShadow=same[0].castShadow;m.receiveShadow=true;m.renderOrder=-1
      g.add(m)
    }
    return g
  }
}

export const two:Partial<Record<RoomId,(w:World)=>T.Group>>={
  // The view from a school bus. A request stop at the edge of the pale
  // road: a pole, a flag with a bus on it and no words, a bench nobody waits on. It
  // stands a metre clear of the line the drift flies.
  valley(w){
    const x=-.87,z=7.11,yaw=.71,y=w.floor(x,z)
    const k=new Prop('bus stop',x,y,z,yaw),zinc='#8d9397',plate='#dcdad1',wood='#7b5d40',iron='#3a4541',ink='#22262b'
    const foot=(lx:number,lz:number)=>w.floor(x+lx*cos(yaw)+lz*sin(yaw),z-lx*sin(yaw)+lz*cos(yaw))-y
    k.cyl(zinc,0,1.33,0,.038,2.86,10)
    k.cyl(zinc,0,2.77,0,.043,.02,10)
    // The flag stands off the pole toward the road, face on to whoever comes along it.
    const flag=new T.Group()
    flag.rotation.y=.5;k.g.add(flag)
    k.box(plate,0,2.5,.32,.014,.4,.5,flag)
    // Both faces: a band of the operator's blue, and the bus that stops here.
    for(const f of [-1,1]){
      k.box('#2f5486',f*.0075,2.655,.32,.003,.09,.5,flag)
      k.box(ink,f*.0075,2.47,.32,.003,.14,.3,flag)
      k.box(plate,f*.0085,2.495,.32,.003,.045,.25,flag)
      for(const d of [-.09,.09])k.cyl(ink,f*.0075,2.39,.32+d,.03,.004,10,.03,flag).rotation.z=pi/2
    }
    for(const h of [2.38,2.62])k.box(zinc,0,h,.03,.05,.04,.13,flag)
    // The timetable case, as blank as the flag.
    k.box('#555b60',0,1.42,.052,.25,.34,.03)
    k.box(plate,0,1.42,.069,.2,.29,.004)
    const bx=-1.2,bz=-.55,feet=[-.5,.5].flatMap(s=>[foot(bx+s,bz+.17),foot(bx+s,bz-.17)])
    const seat=max(...feet)+.45
    for(const s of [-.5,.5]){
      const front=foot(bx+s,bz+.17)-.1,back=foot(bx+s,bz-.17)-.1
      k.box(iron,bx+s,(front+seat)/2,bz+.17,.045,seat-front,.045)
      k.box(iron,bx+s,(back+seat+.4)/2,bz-.17,.045,seat+.4-back,.045)
      k.box(iron,bx+s,seat-.035,bz,.045,.04,.38)
    }
    for(const d of [-.13,-.01,.11])k.box(wood,bx,seat,bz+d+.03,1.2,.032,.1)
    for(const h of [.2,.34])k.box(wood,bx,seat+h,bz-.2,1.2,.1,.03).rotation.x=-.1
    return k.done()
  },
  // A garden sprinkler. The hose is coiled the way it was left, the
  // nozzle still on it, and the sprinkler is where the lawn needed it.
  reservoir(w){
    const x=11.9,z=-2.4,k=new Prop('garden hose',x,w.floor(x,z),z,-.53),green='#c2a93b',brass='#a98a3f',zinc='#8e9396',grip='#43474b'
    const run:P[]=[]
    for(let i=0;i<=150;i++){
      const a=i/20*2*pi,r=.3+.045*sin(a*.37+.8)+.012*sin(a*2.3)
      run.push([r*cos(a),.014+.0125*a/(2*pi)+.004*sin(a*1.7),r*sin(a)])
    }
    // The last turn drops off the pile and wanders over the grass.
    const tail:P[]=[[.3,.08,.21],[.34,.03,.43],[.42,.013,.66],[.56,.013,.9],[.63,.013,1.14],[.57,.013,1.38],[.45,.013,1.56]]
    k.tube(green,[...run,...tail],.012,180)
    const [ax,ay,az]=run[0],end=tail[tail.length-1]
    k.cyl(grip,ax,ay,az-.012,.017,.032,6).rotation.x=pi/2
    const nozzle=new T.Group()
    nozzle.position.set(...end);nozzle.rotation.y=atan2(end[0]-tail[5][0],end[2]-tail[5][2]);k.g.add(nozzle)
    k.cyl(grip,0,.004,.014,.017,.03,6,.017,nozzle).rotation.x=pi/2
    k.cyl(grip,0,.004,.07,.0125,.085,10,.011,nozzle).rotation.x=pi/2
    k.cyl('#b3542a',0,.004,.052,.0165,.022,12,.0165,nozzle).rotation.x=pi/2
    k.cyl(brass,0,.004,.122,.011,.022,10,.007,nozzle).rotation.x=pi/2
    // An impact sprinkler on a ground spike, a stride away, not yet connected.
    const s=new T.Group()
    s.position.set(-.95,-.039,.75);s.rotation.y=-.9;s.scale.setScalar(1.35);k.g.add(s)
    k.cyl(zinc,0,.02,0,.004,.06,6,.01,s)
    k.box(zinc,.03,.04,0,.09,.008,.028,s)
    k.cyl(zinc,-.012,.058,0,.014,.07,8,.014,s).rotation.z=pi/2
    k.cyl(brass,-.058,.058,0,.018,.024,6,.018,s).rotation.z=pi/2
    k.cyl(zinc,0,.17,0,.0105,.2,8,.0105,s)
    k.cyl(brass,0,.278,0,.0135,.02,6,.0135,s)
    for(const h of [.293,.3])k.cyl(zinc,0,h,0,.02,.003,12,.02,s)
    k.cyl(brass,0,.33,0,.012,.056,10,.012,s)
    // The barrel, its tail jet, and the sprung arm that knocks the stream round.
    k.along(k.cyl(brass,.038,.352,0,.0085,.075,8,.006,s),.89,.45,0)
    k.along(k.cyl(brass,-.02,.343,0,.006,.026,6,.005,s),-.93,.36,0)
    k.box(brass,-.013,.375,0,.006,.05,.02,s)
    k.box(brass,0,.4,0,.032,.006,.02,s)
    k.cyl(zinc,0,.38,0,.008,.034,8,.008,s)
    k.box(brass,.022,.366,.017,.105,.007,.008,s)
    k.box(brass,.078,.372,.004,.006,.022,.022,s)
    k.box(brass,-.034,.366,.02,.028,.016,.014,s)
    // It lies along the bank it was left on, a stride and a half off the prints.
    const g=k.done()
    g.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(T.Object3D.DEFAULT_UP,
      new T.Vector3(w.floor(x-.6,z)-w.floor(x+.6,z),1.2,w.floor(x,z-.6)-w.floor(x,z+.6)).normalize()))
    return g
  }
}
