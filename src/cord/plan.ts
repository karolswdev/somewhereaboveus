import type {World} from '../world'

// What can be walked in a room: one grid of samples, read from the same test
// the walker obeys, and shared by everything the story stands in a room or
// leads across it (footing.ts places people by it, trail.ts wears the gold
// along it). Reading a big room is a tenth of a second of that test, so it is
// read a few milliseconds at a time while the room is still dissolving in.
// Whoever cannot wait may finish it on the spot.

/** Walking distance from one spot to every sample, and the neighbour that leads back to it. */
export interface Route{far:Float32Array,via:Int32Array}

const plans=new WeakMap<World,Map<string,Plan>>()

export class Plan{
  readonly cell:number
  readonly nx:number
  readonly nz:number
  /** The floor at each sample, and whether a walker can stand on it. */
  readonly y:Float32Array
  readonly open:Uint8Array
  /** From the door. far is Infinity where a walker cannot get. Whole once `ready`. */
  readonly door:Route
  /** Read to the last sample, and walked from the door. */
  ready=false
  private x0:number
  private z0:number
  // Whether anything thin stands between a sample and its neighbour: a rail, a pane. Four to a sample (east,
  // north-west, north, north-east), each shared with the sample on its far side. 0 untried, 1 clear, 2 shut.
  private edge:Uint8Array
  private read=0
  private queue?:number[]
  private head=0
  // Who was a body in the room when this was begun: where, and how wide.
  private stood:[x:number,z:number,r:number][]

  /** The one plan of a room. A room with a landing is another floor to somebody up there: `eye` is the height it
   * is read from, and each height has its own. */
  static of(w:World,eye?:number){
    let all=plans.get(w)
    if(!all)plans.set(w,all=new Map())
    const key=eye===undefined?'':eye.toFixed(1)
    let plan=all.get(key)
    if(!plan)all.set(key,plan=new Plan(w,eye??w.camera.position.y))
    return plan
  }
  /** Read on at whatever of this room is still unread, for about `ms`. True once all of it is known. */
  static warm(w:World,ms:number){
    const until=performance.now()+ms
    let whole=true
    for(const plan of plans.get(w)?.values()??[])whole=plan.work(until-performance.now())&&whole
    return whole
  }
  private constructor(private w:World,private eye:number,from?:Plan){
    const [l,r,b,f]=w.bounds
    const cell=this.cell=Math.max(.5,Math.max(r-l,f-b)/150)
    const nx=this.nx=Math.ceil((r-l)/cell)+1,nz=this.nz=Math.ceil((f-b)/cell)+1,n=nx*nz
    this.x0=l;this.z0=b
    this.stood=w.actors.flatMap(({position:p,userData:{home}})=>home?[[p.x,p.z,home[3]] as [number,number,number]]:[])
    this.door=this.blank()
    if(!from){
      this.y=new Float32Array(n);this.open=new Uint8Array(n);this.edge=new Uint8Array(n*4)
      return
    }
    // The same floor, with whoever stands on it now.
    this.y=from.y;this.open=from.open.slice();this.edge=from.edge.slice()
    this.read=n
    for(const [x,z,r] of [...from.stood,...this.stood])this.reread(x,z,r)
    this.spread(this.door,this.seed(this.door,w.start[0],w.start[2]),0,Infinity)
    this.ready=true
  }
  /** A few more milliseconds of reading. True when there is nothing left to read. */
  work(ms=Infinity){
    if(this.ready)return true
    const until=performance.now()+ms,{w,nx,cell,x0,z0,y,open}=this,n=y.length,at=w.camera.position,keep=at.y
    // Some floors are a different floor to somebody higher up: this one is read from one height throughout.
    at.y=this.eye
    for(;this.read<n;this.read++){
      if(!(this.read&31)&&performance.now()>=until)break
      const k=this.read,x=x0+(k%nx)*cell,z=z0+Math.floor(k/nx)*cell
      y[k]=w.floor(x,z)
      open[k]=Number(!w.blocked(x,y[k]+1.67,z))
    }
    at.y=keep
    if(this.read<n)return false
    const queue=this.queue??=this.seed(this.door,w.start[0],w.start[2])
    while(this.head<queue.length){
      if(performance.now()>=until)return false
      this.head=this.spread(this.door,queue,this.head,24)
    }
    this.queue=undefined
    return this.ready=true
  }
  /** All of it, now. */
  finish(){
    this.work()
    return this
  }
  /** The same room as it stands now. Whoever was standing in it when it was read may have walked off since, and
   * others have been stood in it: the samples round each of them are read again. Nothing else is. */
  fork(){return new Plan(this.w,this.eye,this.finish())}
  /** The sample nearest a spot. */
  index(x:number,z:number){
    const i=Math.min(this.nx-1,Math.max(0,Math.round((x-this.x0)/this.cell))),j=Math.min(this.nz-1,Math.max(0,Math.round((z-this.z0)/this.cell)))
    return j*this.nx+i
  }
  /** Where sample k lies. */
  at(k:number):[x:number,z:number]{return [this.x0+(k%this.nx)*this.cell,this.z0+Math.floor(k/this.nx)*this.cell]}
  /** The open sample nearest sample k, or -1. */
  nearest(k:number){
    const {nx,nz,open}=this,i0=k%nx,j0=(k-i0)/nx
    for(let ring=0;ring<14;ring++)for(let dj=-ring;dj<=ring;dj++)for(let di=-ring;di<=ring;di++){
      const i=i0+di,j=j0+dj
      if(i>=0&&j>=0&&i<nx&&j<nz&&open[j*nx+i])return j*nx+i
    }
    return -1
  }
  /** The sample one step from k that way, if a walker can take that step; or -1. */
  step(k:number,di:number,dj:number){
    const {nx,nz,y,open,edge,cell}=this,i=k%nx,j=(k-i)/nx,a=i+di,c=j+dj,m=c*nx+a
    if(a<0||c<0||a>=nx||c>=nz||!open[m])return -1
    if(Math.abs(y[m]-y[k])>1.3*cell*Math.hypot(di,dj)+.25)return -1
    // No cutting a corner between two closed samples.
    if(di&&dj&&(!open[k+di]||!open[k+dj*nx]))return -1
    // Tried against the room once, from whichever side comes to it first, then remembered.
    const ours=dj>0||!dj&&di>0,e=(ours?k:m)*4+(dj?2+(ours?di:-di):0)
    if(!edge[e])edge[e]=this.w.blocked(this.x0+(i+di*.5)*cell,(y[m]+y[k])/2+1.67,this.z0+(j+dj*.5)*cell)?2:1
    return edge[e]===1?m:-1
  }
  /** Walking distance to every sample from a spot. `weight` makes a step onto a sample cost that much more. */
  flood(x:number,z:number,weight?:Float32Array):Route{
    this.finish()
    const route=this.blank()
    this.spread(route,this.seed(route,x,z),0,Infinity,weight)
    return route
  }
  private blank():Route{
    const n=this.nx*this.nz
    return {far:new Float32Array(n).fill(Infinity),via:new Int32Array(n).fill(-1)}
  }
  // The spot may fall on a closed sample: a route starts from the nearest open one.
  private seed(route:Route,x:number,z:number){
    const from=this.nearest(this.index(x,z))
    if(from<0)return []
    route.far[from]=0
    return [from]
  }
  // `count` samples further along a route that is being walked out. Returns how far along its queue it has got.
  private spread({far,via}:Route,queue:number[],head:number,count:number,weight?:Float32Array){
    const cell=this.cell
    for(let left=count;left>0&&head<queue.length;left--,head++){
      const k=queue[head]
      for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
        if(!di&&!dj)continue
        const m=this.step(k,di,dj)
        if(m<0)continue
        const d=far[k]+cell*(di&&dj?1.414:1)*(weight?weight[m]:1)
        if(d<far[m]-.01){far[m]=d;via[m]=k;queue.push(m)}
      }
    }
    return head
  }
  private reread(x:number,z:number,r:number){
    const {nx,nz,cell,x0,z0,w}=this,reach=Math.ceil(r/cell)+2,i0=Math.round((x-x0)/cell),j0=Math.round((z-z0)/cell)
    for(let dj=-reach;dj<=reach;dj++)for(let di=-reach;di<=reach;di++){
      const i=i0+di,j=j0+dj,k=j*nx+i
      if(i<0||j<0||i>=nx||j>=nz)continue
      // Every step that passes them is tried again when it is next wanted.
      this.edge.fill(0,k*4,k*4+4)
      if(Math.max(Math.abs(di),Math.abs(dj))<reach)this.open[k]=Number(!w.blocked(x0+i*cell,this.y[k]+1.67,z0+j*cell))
    }
  }
}
