import * as T from 'three'
import type {World} from '../world'
import {Plan} from './plan'

// Every trail of prints is worn along the room's plan (plan.ts): what can be
// walked there, read from the same test the walker obeys. So none can ever
// point through a wall or end somewhere unreachable. The gold is laid on the
// room as it stands when it is laid, with everybody who has been stood in it.
//
// A room may be a different floor to somebody on another level of it: the
// Rotunda's landing holds only whoever has climbed to it. `eye` is the height
// the room is read from, for a trail that has to end up there.
export class Ground{
  readonly cell:number
  readonly nx:number
  readonly nz:number
  private plan:Plan
  private snug:Float32Array
  constructor(private w:World,private eye?:number){
    const plan=this.plan=Plan.of(w,eye).fork(),{nx,nz,open}=plan
    this.cell=plan.cell;this.nx=nx;this.nz=nz
    // A step beside a wall costs more than a step in the open: nobody wears a path along a skirting board.
    const snug=this.snug=new Float32Array(nx*nz).fill(1)
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      if(open[j*nx+i])continue
      for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){
        const a=i+di,b=j+dj
        if(a>=0&&b>=0&&a<nx&&b<nz)snug[b*nx+a]=Math.max(snug[b*nx+a],Math.max(Math.abs(di),Math.abs(dj))<2?2.2:1.4)
      }
    }
  }
  /** The floor, as it is to whoever this ground was read for. */
  floor(x:number,z:number){
    const at=this.w.camera.position,y=at.y
    if(this.eye!==undefined)at.y=this.eye
    const h=this.w.floor(x,z)
    at.y=y
    return h
  }
  private at(k:number){
    const [x,z]=this.plan.at(k)
    return new T.Vector3(x,this.plan.y[k],z)
  }
  /** Walking distance from a point to every sample, as the gold counts it. */
  flood(x:number,z:number){return this.plan.flood(x,z,this.snug).far}
  /** Walkable and clear, tested against the room itself. */
  clear(x:number,z:number){return this.reachable(x,z)&&!this.w.blocked(x,this.floor(x,z)+1.67,z)}
  reachable(x:number,z:number){return this.plan.door.far[this.plan.index(x,z)]<Infinity}
  /** The reachable spot nearest a wish, or the wish itself. */
  settle(x:number,z:number){
    const k=this.plan.index(x,z),{far}=this.plan.door,nx=this.nx
    if(far[k]<Infinity)return this.at(k)
    let best=-1,d=Infinity
    for(let n=0;n<far.length;n++){
      if(far[n]===Infinity)continue
      const p=(n%nx-k%nx)**2+(Math.floor(n/nx)-Math.floor(k/nx))**2
      if(p<d){d=p;best=n}
    }
    return best<0?new T.Vector3(x,this.floor(x,z),z):this.at(best)
  }
  /** A walkable line of points from a to b, or nothing. */
  path(ax:number,az:number,bx:number,bz:number){
    const plan=this.plan,goal=plan.nearest(plan.index(bx,bz))
    if(goal<0)return
    const dist=this.flood(bx,bz)
    let k=plan.nearest(plan.index(ax,az))
    if(k<0||dist[k]===Infinity)return
    const points=[this.at(k)]
    for(let guard=0;k!==goal&&guard<4000;guard++){
      let next=-1,best=dist[k]
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
        const n=di||dj?plan.step(k,di,dj):-1
        if(n>=0&&dist[n]<best){best=dist[n];next=n}
      }
      if(next<0)break
      k=next;points.push(this.at(k))
    }
    // Pull the staircase of grid steps into a line a person would walk.
    for(let pass=0;pass<3;pass++)for(let i=1;i<points.length-1;i++){
      const a=points[i-1],b=points[i+1],p=points[i]
      const x=(a.x+b.x+2*p.x)/4,z=(a.z+b.z+2*p.z)/4,y=this.floor(x,z)
      if(this.free(a,x,z)&&this.free(b,x,z))p.set(x,y,z)
    }
    return points
  }
  private free(a:T.Vector3,x:number,z:number){
    // Whatever stops a walker is half a metre through at the least: the room keeps a quarter of a metre off every wall.
    const d=Math.hypot(x-a.x,z-a.z),n=Math.max(1,Math.ceil(d/.15))
    for(let i=0;i<=n;i++){
      const u=i/n,px=a.x+(x-a.x)*u,pz=a.z+(z-a.z)*u
      if(this.w.blocked(px,this.floor(px,pz)+1.67,pz))return false
    }
    return true
  }
}

const sole=`
  varying vec2 mark;varying float glow;
  uniform vec3 ink;uniform float fade;
  void main(){
    vec2 p=mark;
    float toe=length((p-vec2(.02+.034*sin(8.*p.y),.23))*vec2(1.85,1.));
    float heel=length((p+vec2(.02,.34))*vec2(1.45,1.));
    float d=min(toe-.32,heel-.185);
    float halo=exp(-7.*abs(d));
    float body=(1.-smoothstep(-.02,.02,d))*.34;
    float rim=1.-smoothstep(.0,.03,abs(d));
    gl_FragColor=vec4(ink*1.5,min(1.,(body*1.5+rim+.7*halo))*fade*glow);
  }`
/** Footprints worn into a floor, all in one draw. Each has its own brightness; each trail is a run of them. */
export class Prints{
  readonly mesh:T.InstancedMesh
  readonly spots:[number,number][]=[]
  private lit:T.InstancedBufferAttribute
  private goal:Float32Array
  private fade={value:1}
  private o=new T.Object3D()
  count=0
  constructor(w:World,ink:string,private most=200){
    const g=new T.PlaneGeometry(1,1)
    this.goal=new Float32Array(most)
    this.lit=new T.InstancedBufferAttribute(new Float32Array(most),1)
    this.lit.setUsage(T.DynamicDrawUsage)
    g.setAttribute('lit',this.lit)
    this.mesh=new T.InstancedMesh(g,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
      uniforms:{ink:{value:new T.Color(ink)},fade:this.fade},
      vertexShader:`attribute float lit;varying vec2 mark;varying float glow;
        void main(){mark=uv*2.-1.;glow=lit;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:sole
    }),most)
    this.mesh.frustumCulled=false
    this.mesh.count=0
    this.mesh.name='Prints'
    w.scene.add(this.mesh)
  }
  /** Lay prints along a line, after any already laid. Returns the run: its first print and one past its last. */
  lay(ground:Ground,points:T.Vector3[],stride:number):[number,number]{
    const from=this.count
    let carried=stride*.5,n=from
    for(let i=1;i<points.length&&n<this.most;i++){
      const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.z-a.z)
      if(len<1e-4)continue
      const yaw=Math.atan2(a.x-b.x,a.z-b.z)
      while(carried<=len&&n<this.most){
        const u=carried/len,x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u
        const side=(n%2?1:-1)*.126
        let px=x+side*Math.cos(yaw),pz=z-side*Math.sin(yaw)
        // Along a wall the outer foot comes in onto the line. Nobody ever stepped where nobody can stand.
        if(!ground.clear(px,pz)){
          px=x;pz=z
          if(!ground.clear(px,pz)){carried+=stride;continue}
        }
        this.o.position.set(px,ground.floor(px,pz)+.03,pz)
        this.o.rotation.set(-Math.PI/2,yaw,0,'YXZ')
        this.o.scale.set(.525,.65,1)
        this.o.updateMatrix()
        this.mesh.setMatrixAt(n,this.o.matrix)
        this.spots[n]=[px,pz]
        n++;carried+=stride
      }
      carried-=len
    }
    this.count=this.mesh.count=n
    this.mesh.instanceMatrix.needsUpdate=true
    return [from,n]
  }
  /** Show a run a few at a time ahead of whoever walks it: the eleven past the nearest, as far as a mark on a
   * floor can be made out. `coming`: the run was walked the other way, toward them, and it is the eleven before.
   * Returns a print that has just come up, or -1. */
  lead([from,to]:[number,number],p:T.Vector3,amount=1,coming=false){
    let nearest=from,best=Infinity,fresh=-1
    for(let i=from;i<to;i++){
      const [x,z]=this.spots[i],d=Math.hypot(x-p.x,z-p.z)
      if(d<best){best=d;nearest=i}
    }
    // From well off the trail, the nearest of it can still just be found.
    const far=10.5+Math.max(0,best-5)
    for(let i=from;i<to;i++){
      const [x,z]=this.spots[i]
      const lit=(coming?i<nearest&&i>=nearest-11:i>nearest&&i<=nearest+11)?amount*(1-T.MathUtils.smoothstep(Math.hypot(x-p.x,z-p.z),far-4.5,far)):0
      if(lit>.2&&this.goal[i]<=.2)fresh=i
      this.goal[i]=lit
    }
    return fresh
  }
  clear(){this.goal.fill(0)}
  /** One print, laid by hand: where it is and the way its toe points. Returns its index. */
  stray(x:number,y:number,z:number,yaw:number){
    const n=this.count
    if(n>=this.most)return -1
    this.o.position.set(x,y+.03,z);this.o.rotation.set(-Math.PI/2,yaw,0,'YXZ');this.o.scale.set(.525,.65,1);this.o.updateMatrix()
    this.mesh.setMatrixAt(n,this.o.matrix);this.spots[n]=[x,z]
    this.count=this.mesh.count=n+1
    this.mesh.instanceMatrix.needsUpdate=true
    return n
  }
  /** How brightly one print should show; it comes to it in its own time. */
  light(i:number,amount:number){if(i>=0)this.goal[i]=amount}
  update(dt:number,fade=1){
    this.fade.value=fade
    let any=false
    for(let i=0;i<this.count;i++){
      const v=this.lit.getX(i),g=this.goal[i]
      if(Math.abs(v-g)>.003){this.lit.setX(i,T.MathUtils.damp(v,g,g>v?5:1.6,dt));any=true}
    }
    if(any)this.lit.needsUpdate=true
  }
}
