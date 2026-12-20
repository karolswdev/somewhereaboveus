import * as T from 'three'
import type {World} from '../world'

// What can be walked in a room, sampled once from the same test the walker
// obeys. Routes and hiding places both come from it, so neither can ever
// point through a wall or sit somewhere unreachable.
export class Ground{
  readonly cell:number
  readonly nx:number
  readonly nz:number
  private x0:number
  private z0:number
  private open:Uint8Array
  private height:Float32Array
  private fromStart:Float32Array
  private edge:Uint8Array
  constructor(private w:World){
    const [l,r,b,f]=w.bounds
    const span=Math.max(r-l,f-b)
    this.cell=Math.max(.5,span/150)
    this.x0=l;this.z0=b
    this.nx=Math.ceil((r-l)/this.cell)+1;this.nz=Math.ceil((f-b)/this.cell)+1
    const n=this.nx*this.nz
    this.open=new Uint8Array(n);this.height=new Float32Array(n);this.edge=new Uint8Array(n*8)
    for(let j=0;j<this.nz;j++)for(let i=0;i<this.nx;i++){
      const x=l+i*this.cell,z=b+j*this.cell,y=w.floor(x,z)
      this.height[j*this.nx+i]=y
      this.open[j*this.nx+i]=Number(!w.blocked(x,y+1.67,z))
    }
    this.fromStart=this.flood(w.start[0],w.start[2])
  }
  private index(x:number,z:number){
    const i=T.MathUtils.clamp(Math.round((x-this.x0)/this.cell),0,this.nx-1)
    const j=T.MathUtils.clamp(Math.round((z-this.z0)/this.cell),0,this.nz-1)
    return j*this.nx+i
  }
  private at(k:number){return new T.Vector3(this.x0+(k%this.nx)*this.cell,this.height[k],this.z0+Math.floor(k/this.nx)*this.cell)}
  private neighbours(k:number,visit:(n:number,cost:number)=>void){
    const i=k%this.nx,j=Math.floor(k/this.nx)
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
      if(!di&&!dj)continue
      const a=i+di,b=j+dj
      if(a<0||b<0||a>=this.nx||b>=this.nz)continue
      const n=b*this.nx+a
      if(!this.open[n]||Math.abs(this.height[n]-this.height[k])>1.3*this.cell*Math.hypot(di,dj)+.25)continue
      // No cutting a corner between two blocked cells.
      if(di&&dj&&(!this.open[k+di]||!this.open[k+dj*this.nx]))continue
      // Nothing thin may stand between two open cells.
      // Tested against the room once, then remembered for every later flood.
      const e=k*8+(dj+1)*3+(di+1)-((dj+1)*3+(di+1)>4?1:0)
      if(!this.edge[e]){
        const mx=this.x0+(i+di*.5)*this.cell,mz=this.z0+(j+dj*.5)*this.cell
        this.edge[e]=this.w.blocked(mx,(this.height[n]+this.height[k])/2+1.67,mz)?2:1
      }
      if(this.edge[e]===2)continue
      visit(n,di&&dj?1.414:1)
    }
  }
  /** Walking distance from a point to every cell (Dijkstra on a bucketless queue is plenty here). */
  flood(x:number,z:number){
    const dist=new Float32Array(this.nx*this.nz).fill(Infinity)
    let k=this.nearestOpen(this.index(x,z))
    if(k<0)return dist
    dist[k]=0
    const queue=[k]
    for(let head=0;head<queue.length;head++){
      k=queue[head]
      this.neighbours(k,(n,cost)=>{
        const d=dist[k]+cost*this.cell
        if(d<dist[n]-.01){dist[n]=d;queue.push(n)}
      })
    }
    return dist
  }
  private nearestOpen(k:number){
    if(this.open[k])return k
    const i=k%this.nx,j=Math.floor(k/this.nx)
    for(let r=1;r<14;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){
      const a=i+di,b=j+dj
      if(a>=0&&b>=0&&a<this.nx&&b<this.nz&&this.open[b*this.nx+a])return b*this.nx+a
    }
    return -1
  }
  /** Something has been stood on the floor since the room was sampled. */
  close(x:number,z:number,r:number){
    const reach=Math.ceil((r+.3)/this.cell)
    const i0=Math.round((x-this.x0)/this.cell),j0=Math.round((z-this.z0)/this.cell)
    for(let j=j0-reach;j<=j0+reach;j++)for(let i=i0-reach;i<=i0+reach;i++){
      if(i<0||j<0||i>=this.nx||j>=this.nz)continue
      if(Math.hypot(this.x0+i*this.cell-x,this.z0+j*this.cell-z)<r+.3)this.open[j*this.nx+i]=0
    }
  }
  /** Measure again from the door, once everything has been stood in place. */
  survey(){this.fromStart=this.flood(this.w.start[0],this.w.start[2])}
  /** Walkable and clear, tested against the room itself. */
  clear(x:number,z:number){return this.reachable(x,z)&&!this.w.blocked(x,this.w.floor(x,z)+1.67,z)}
  reachable(x:number,z:number){return this.fromStart[this.index(x,z)]<Infinity}
  /** The reachable spot nearest a wish, or the wish itself. */
  settle(x:number,z:number){
    const k=this.index(x,z)
    if(this.fromStart[k]<Infinity)return this.at(k)
    let best=-1,d=Infinity
    for(let n=0;n<this.fromStart.length;n++){
      if(this.fromStart[n]===Infinity)continue
      const p=(n%this.nx-k%this.nx)**2+(Math.floor(n/this.nx)-Math.floor(k/this.nx))**2
      if(p<d){d=p;best=n}
    }
    return best<0?new T.Vector3(x,this.w.floor(x,z),z):this.at(best)
  }
  /** A walkable line of points from a to b, or nothing. */
  path(ax:number,az:number,bx:number,bz:number){
    const goal=this.nearestOpen(this.index(bx,bz))
    if(goal<0)return
    const dist=this.flood(bx,bz)
    let k=this.nearestOpen(this.index(ax,az))
    if(k<0||dist[k]===Infinity)return
    const points=[this.at(k)]
    for(let guard=0;k!==goal&&guard<4000;guard++){
      let next=-1,best=dist[k]
      this.neighbours(k,n=>{if(dist[n]<best){best=dist[n];next=n}})
      if(next<0)break
      k=next;points.push(this.at(k))
    }
    // Pull the staircase of grid steps into a line a person would walk.
    for(let pass=0;pass<3;pass++)for(let i=1;i<points.length-1;i++){
      const a=points[i-1],b=points[i+1],p=points[i]
      const x=(a.x+b.x+2*p.x)/4,z=(a.z+b.z+2*p.z)/4,y=this.w.floor(x,z)
      if(this.free(a,x,z)&&this.free(b,x,z))p.set(x,y,z)
    }
    return points
  }
  private free(a:T.Vector3,x:number,z:number){
    const d=Math.hypot(x-a.x,z-a.z),n=Math.max(1,Math.ceil(d/.07))
    for(let i=0;i<=n;i++){
      const u=i/n,px=a.x+(x-a.x)*u,pz=a.z+(z-a.z)*u
      if(this.w.blocked(px,this.w.floor(px,pz)+1.67,pz))return false
    }
    return true
  }
  /** Somewhere off the route: far from the door, the microphone and every arch. */
  hide(avoid:T.Vector3[],seed:number){
    const w=this.w
    let best=-1,score=-Infinity
    for(let k=0;k<this.fromStart.length;k++){
      const d=this.fromStart[k]
      if(d===Infinity||d<6)continue
      const p=this.at(k)
      if(w.voidAt?.(p.x,p.z)||w.gates.some(g=>Math.hypot(g.x-p.x,g.z-p.z)<5))continue
      let near=Infinity
      for(const a of avoid)near=Math.min(near,Math.hypot(a.x-p.x,a.z-p.z))
      // Prefer a corner: count the blocked cells around it.
      let walls=0
      const i=k%this.nx,j=Math.floor(k/this.nx)
      for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){
        const a=i+di,b=j+dj
        if(a<0||b<0||a>=this.nx||b>=this.nz||!this.open[b*this.nx+a])walls++
      }
      const jitter=((Math.imul(k^seed,2654435761)>>>0)/4294967296)*3
      const s=Math.min(d,45)*.5+Math.min(near,30)+Math.min(walls,9)*.9+jitter
      if(s>score){score=s;best=k}
    }
    return best<0?undefined:this.at(best)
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
/** Up to 48 prints in one draw. Each has its own brightness. */
export class Prints{
  readonly mesh:T.InstancedMesh
  private lit:T.InstancedBufferAttribute
  private goal=new Float32Array(48)
  private ink={value:new T.Color('#ffb85a')}
  private fade={value:1}
  private o=new T.Object3D()
  count=0
  constructor(w:World){
    const g=new T.PlaneGeometry(1,1)
    this.lit=new T.InstancedBufferAttribute(new Float32Array(48),1)
    this.lit.setUsage(T.DynamicDrawUsage)
    g.setAttribute('lit',this.lit)
    this.mesh=new T.InstancedMesh(g,new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
      uniforms:{ink:this.ink,fade:this.fade},
      vertexShader:`attribute float lit;varying vec2 mark;varying float glow;
        void main(){mark=uv*2.-1.;glow=lit;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:sole
    }),48)
    this.mesh.frustumCulled=false
    this.mesh.count=0
    this.mesh.name='Prints'
    w.scene.add(this.mesh)
  }
  tint(color:string){this.ink.value.set(color)}
  /** Lay prints along a line. `bare` is a smaller, narrower foot. */
  lay(w:World,points:T.Vector3[],stride:number,bare=false){
    const size=bare?.8:1.05
    let carried=stride*.5,n=0
    for(let i=1;i<points.length&&n<48;i++){
      const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.z-a.z)
      if(len<1e-4)continue
      const yaw=Math.atan2(a.x-b.x,a.z-b.z)
      while(carried<=len&&n<48){
        const u=carried/len,x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u
        const side=(n%2?1:-1)*.12*size
        const px=x+side*Math.cos(yaw),pz=z-side*Math.sin(yaw)
        this.o.position.set(px,w.floor(px,pz)+.03,pz)
        this.o.rotation.set(-Math.PI/2,yaw,0,'YXZ')
        this.o.scale.set(size*(bare?.42:.5),size*.62,1)
        this.o.updateMatrix()
        this.mesh.setMatrixAt(n,this.o.matrix)
        this.spots[n]=[px,pz]
        n++;carried+=stride
      }
      carried-=len
    }
    this.count=this.mesh.count=n
    this.goal.fill(0)
    for(let i=0;i<48;i++)this.lit.setX(i,0)
    this.mesh.instanceMatrix.needsUpdate=this.lit.needsUpdate=true
  }
  readonly spots:[number,number][]=[]
  show(i:number,amount:number){if(i>=0&&i<this.count)this.goal[i]=amount}
  shown(i:number){return this.goal[i]}
  clear(){this.goal.fill(0)}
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
