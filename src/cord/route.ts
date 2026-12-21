import * as T from 'three'

// The way the visitor actually came, as the cord keeps it: a crumb wherever they went, from the dark of the arch
// they came in by to where they stand. The newest crumbs settle for a moment (a thread finding where it lies) and
// then lock; a locked crumb never moves again. Walking back along it reels it in; crossing an older stretch of it
// on the same floor lets the loop between go. thread.ts decides what is recorded; drape.ts gives the floor heights.
const {clamp}=T.MathUtils

export type Kind='floor'|'air'|'gate'|'ride'
/** One reading of the walk. `s`: metres from the tail when it was laid (a stable key: it never changes with the crumb).
 * `level`: the floor walked at that place (the storey a gallery room is walked on). `y`: where the cord is there
 * (for a floor crumb the floor it was walked on; in the air, the height it was carried at). */
export type Crumb={x:number,y:number,z:number,s:number,kind:Kind,level:number,locked:boolean,age:number,
  /** Where it was first laid, so that settling never carries it far from the walk. */
  ox:number,oz:number,
  /** In the air: the height it sags toward once the flight it belongs to is over. NaN while it is still flying. */
  sag:number}

/** Readings taken along the route for drawing: the plan, the floor level walked there, the height carried (air),
 * 0 floor / 1 air / 2 in the arch, and the stable key (metres from the tail). */
export type Readings={x:Float32Array,z:Float32Array,lv:Float32Array,yr:Float32Array,kd:Uint8Array,key:Float32Array}
/** The most crumbs kept. The oldest half is thinned (within 3 cm) long before this is reached. */
export const most=320
/** One crumb every 0.2 m walked; in the air every 0.3 m. */
const pace=.2,flown=.3
/** Crumbs younger than this settle; then they lock. */
const young=1.2

/** Is the floor clear between two places: no wall, body or drop. thread.ts answers it. */
export type Clear=(ax:number,az:number,bx:number,bz:number)=>boolean

/** A run of the cord that has been let go (a loop cut, a ride's stretch), kept a moment to fade. */
export type Fading={x:Float32Array,y:Float32Array,z:Float32Array,key:Float32Array,d:Float32Array,n:number,left:number,span:number}

export class Route{
  readonly c:Crumb[]=Array.from({length:most},()=>({x:0,y:0,z:0,s:0,kind:'floor' as Kind,level:0,locked:true,age:0,ox:0,oz:0,sag:NaN}))
  n=0
  /** Bumped on any change at all, so the drawing knows when it must be rebuilt. */
  version=0
  /** The crumb on the sill. Metres paid are counted from it. -1: no arch. */
  door=-1
  readonly fading:Fading[]=[]
  // A crossing of an older stretch waits 0.3 s to be sure of itself.
  private loopAt=-1
  private loopHeld=0
  clear:Clear=()=>true
  /** Is this one place clear floor, walked at about `level`. thread.ts answers it. */
  spot:(x:number,z:number,level:number)=>boolean=()=>true
  reset(){this.n=0;this.door=-1;this.loopAt=-1;this.loopHeld=0;this.fading.length=0;this.version++}
  get last(){return this.c[this.n-1]}
  /** Lay a crumb. Returns it. Full, the oldest half is thinned first. */
  push(x:number,y:number,z:number,kind:Kind,level:number,locked=false){
    if(this.n>=most-8)this.simplifyOld()
    // Never past the end, whatever the thinning could do: the newest crumb is laid again instead.
    if(this.n>=most)this.n=most-1
    const p=this.n?this.c[this.n-1]:undefined,k=this.c[this.n++]
    k.x=k.ox=x;k.y=y;k.z=k.oz=z;k.kind=kind;k.level=level;k.locked=locked;k.age=0;k.sag=NaN
    k.s=p?p.s+Math.hypot(x-p.x,y-p.y,z-p.z):0
    this.version++
    return k
  }
  /** Where the visitor's feet are now (after collision), on foot. A crumb every 0.2 m, and one more at a turn
   * of over 12 degrees or a rise of over 8 cm. Returns true if anything was laid. */
  record(x:number,y:number,z:number,level:number,kind:Kind='floor'){
    const k=this.last
    if(!k)return!!this.push(x,y,z,kind,level)
    const air=kind!=='floor',dx=x-k.x,dz=z-k.z,dy=y-k.y,d=air?Math.hypot(dx,dy,dz):Math.hypot(dx,dz),step=air?flown:pace
    if(d<.06)return false
    let lay=d>=step||Math.abs(dy)>.08&&!air
    if(!lay&&this.n>1&&d>.08){
      const p=this.c[this.n-2],ax=k.x-p.x,az=k.z-p.z,la=Math.hypot(ax,az)
      lay=la>.01&&(ax*dx+az*dz)/(la*d)<Math.cos(12*Math.PI/180)
    }
    if(!lay)return false
    // Run faster than a crumb a frame: the missing ones are laid along the way.
    const parts=Math.min(40,Math.max(1,Math.floor(d/step)))
    for(let i=1;i<=parts;i++){const f=i/parts;this.push(k.x+dx*f,k.y+dy*f,k.z+dz*f,kind,level)}
    return true
  }
  /** Every frame: the newest crumbs settle toward their neighbours (only where the floor between stays clear),
   * age, and lock. Air crumbs of a flight that is over sink toward their sag. */
  smoothNewest(dt:number){
    const c=this.c,n=this.n,rate=clamp(4*dt,0,.4)
    let moved=false
    const from=Math.max(1,n-60)
    for(let i=from;i<n;i++)if(!c[i].locked)c[i].age+=dt
    // Three light passes: the young part of the walk relaxes into bends of the better part of a metre.
    for(let pass=0;pass<3;pass++)for(let i=n-2;i>=from;i--){
      const k=c[i]
      if(k.locked)continue
      if(k.kind!=='floor')continue
      const a=c[i-1],b=c[i+1]
      if(b.kind!=='floor'&&b.kind!=='gate'||a.kind!=='floor'&&a.kind!=='gate')continue
      let x=k.x+((a.x+b.x)/2-k.x)*rate,z=k.z+((a.z+b.z)/2-k.z)*rate
      // Never further than 0.35 m from where it was walked.
      const ox=x-k.ox,oz=z-k.oz,o=Math.hypot(ox,oz)
      if(o>.35){x=k.ox+ox*.35/o;z=k.oz+oz*.35/o}
      if(Math.abs(x-k.x)+Math.abs(z-k.z)<1e-5)continue
      // Between crumbs a fifth of a metre apart, the place itself is what needs to be clear.
      if(this.spot(x,z,k.level)){k.x=x;k.z=z;moved=true}
    }
    for(let i=from;i<n;i++){const k=c[i];if(!k.locked&&k.age>=young){k.locked=true;moved=true}}
    for(let i=0;i<n;i++){
      const k=c[i]
      if(k.kind!=='air'||k.sag!==k.sag||Math.abs(k.y-k.sag)<.002)continue
      k.y+=(k.sag-k.y)*clamp(1.6*dt,0,1);moved=true
    }
    for(let i=this.fading.length-1;i>=0;i--){const f=this.fading[i];f.left-=dt;moved=true;if(f.left<=0)this.fading.splice(i,1)}
    if(moved)this.version++
  }
  /** Walking back along the newest 3 m of it, toward the arch, within 0.32 m of it, however slowly: what is behind
   * is reeled in to where they are. `vx,vz`: which way the visitor is going. Returns true if they are retracing it
   * (and so nothing new is laid). */
  retract(x:number,z:number,vx:number,vz:number){
    const c=this.c,v=Math.hypot(vx,vz)
    if(this.n<3||v<.02)return false
    let best=.32,at=-1,f=0,run=0
    for(let i=this.n-1;i>0&&run<3;i--){
      const a=c[i-1],b=c[i]
      if(a.kind==='gate'||b.kind!=='floor'||a.kind!=='floor')break
      const ux=b.x-a.x,uz=b.z-a.z,l2=ux*ux+uz*uz,l=Math.sqrt(l2)
      run+=l
      if(l<1e-4)continue
      const t=clamp(((x-a.x)*ux+(z-a.z)*uz)/l2,0,1),d=Math.hypot(a.x+ux*t-x,a.z+uz*t-z)
      // Going homeward: against the way it was laid.
      if(d<best&&-(ux*vx+uz*vz)/(l*v)>.3){best=d;at=i;f=t}
    }
    if(at<0)return false
    // Everything laid after the place they have come back to.
    const keep=f>.5?at+1:at
    if(keep<this.n){
      this.n=Math.max(keep,this.door+1,1)
      if(this.loopAt>=this.n-1)this.loopAt=-1
      this.version++
    }
    return true
  }
  /** Taken up at (x, z): the walk is drawn in to the nearest place on its newest `back` metres, and ends there. */
  trim(x:number,z:number,back:number){
    const c=this.c
    let best=Infinity,at=-1,f=0,run=0
    for(let i=this.n-1;i>Math.max(this.door,0)&&run<back;i--){
      const a=c[i-1],b=c[i],ux=b.x-a.x,uz=b.z-a.z,l2=ux*ux+uz*uz
      run+=Math.sqrt(l2)
      if(l2<1e-8)continue
      const t=clamp(((x-a.x)*ux+(z-a.z)*uz)/l2,0,1),d=Math.hypot(a.x+ux*t-x,a.z+uz*t-z)
      if(d<best){best=d;at=i;f=t}
    }
    if(at<0||at===this.n-1&&f>.98)return
    const a=c[at-1],b=c[at],px=a.x+(b.x-a.x)*f,pz=a.z+(b.z-a.z)*f,lv=a.level+(b.level-a.level)*f
    this.n=at
    const k=this.push(px,a.y+(b.y-a.y)*f,pz,b.kind,lv,true)
    k.age=9
  }
  /** Coming back onto an older stretch of it (older than the last 3 m), on the same floor (under 0.25 m between)
   * with nothing in the way, and still there 0.3 s on: the loop between fades over 0.45 s and is let go. */
  cutLoop(x:number,y:number,z:number,dt:number,read:(i:number)=>number){
    const c=this.c,n=this.n
    if(n<20){this.loopAt=-1;return false}
    let run=0,newest=n-1
    for(;newest>0&&run<3;newest--)run+=Math.hypot(c[newest].x-c[newest-1].x,c[newest].z-c[newest-1].z)
    // Near an older stretch: within 0.45 m of the line between two of its crumbs, on the same floor.
    let best=.45,at=-1,bx=0,bz=0
    for(let i=Math.max(this.door+1,1);i<newest-1;i++){
      const a=c[i],b=c[i+1]
      if(a.kind!=='floor'||b.kind!=='floor'||Math.abs(a.level-y)>.25)continue
      const ux=b.x-a.x,uz=b.z-a.z,l2=ux*ux+uz*uz||1e-9,t=clamp(((x-a.x)*ux+(z-a.z)*uz)/l2,0,1),px=a.x+ux*t,pz=a.z+uz*t,d=Math.hypot(px-x,pz-z)
      if(d<best){best=d;at=i;bx=px;bz=pz}
    }
    // It has to stay on it, with nothing between, for the whole 0.3 s; a near miss lets nothing go.
    if(at<0||!this.clear(bx,bz,x,z)){this.loopAt=-1;return false}
    if(this.loopAt<0){this.loopAt=at;this.loopHeld=0;return false}
    this.loopHeld+=dt
    if(this.loopHeld<.3)return false
    // Cut where they are now on it: walked along it homeward, that is further home.
    this.loopAt=-1
    const k=c[at]
    this.let(at+1,n-1,read)
    // The walk goes on from where it came back onto itself.
    if(Math.hypot(bx-k.x,bz-k.z)>.05){const p=this.push(bx,k.y,bz,'floor',k.level,true);p.age=9}
    return true
  }
  /** Crumbs `i` to `j` are let go: they are kept a moment where they lay, to fade over 0.45 s, and the walk closes
   * up behind them. `read`: where the cord lies at a crumb. */
  let(i:number,j:number,read:(i:number)=>number){
    const c=this.c,m=j-i+1
    if(m<1||i<1)return
    if(m>1){
      const f:Fading={x:new Float32Array(m),y:new Float32Array(m),z:new Float32Array(m),key:new Float32Array(m),d:new Float32Array(m),n:m,left:.45,span:.45}
      // How far along the cord from the body each of it was: it goes dark from there, not from somewhere nearer.
      let d=0
      for(let k=this.n-1;k>j;k--)d+=Math.hypot(c[k].x-c[k-1].x,c[k].z-c[k-1].z)
      for(let k=m-1;k>=0;k--){const p=c[i+k];f.x[k]=p.x;f.y[k]=read(i+k);f.z[k]=p.z;f.key[k]=p.s;f.d[k]=d;if(k)d+=Math.hypot(p.x-c[i+k-1].x,p.z-c[i+k-1].z)}
      this.fading.push(f)
      if(this.fading.length>4)this.fading.shift()
    }
    for(let k=j+1;k<this.n;k++){const t=c[k-m];c[k-m]=c[k];c[k]=t}
    this.n-=m
    if(this.loopAt>j)this.loopAt-=m;else if(this.loopAt>=i)this.loopAt=-1
    this.version++
  }
  /** All of it past the arch is let go (no way back over the floor from where the visitor now is): it fades where it
   * lay. The stretch through the arch stays, and the walk is laid again from the visitor. */
  drop(read:(i:number)=>number){
    const keep=Math.max(this.door,0)
    if(this.n-1>keep)this.let(keep+1,this.n-1,read)
    this.loopAt=-1;this.version++
  }
  /** Over the limit: the oldest half is thinned, within 3 cm of what it was (up to 12 cm only if it must be), never
   * across anything in the way. Should that not be enough (a walk of nothing but take-offs and landings), every other
   * crumb of the oldest half goes. */
  simplifyOld(){
    const c=this.c
    this.loopAt=-1
    for(let eps=.03;this.n>most*.75&&eps<=.12;eps*=2){
      const from=Math.max(this.door+1,1),to=Math.max(from+2,Math.floor(this.n/2))
      if(to>=this.n-1)break
      const keep=new Uint8Array(this.n)
      keep.fill(1)
      const stack:[number,number][]=[[from,to]]
      for(let i=from+1;i<to;i++)keep[i]=0
      while(stack.length){
        const [a,b]=stack.pop()!
        let far=-1,worst=eps
        const A=c[a],B=c[b],ux=B.x-A.x,uy=B.y-A.y,uz=B.z-A.z,l2=ux*ux+uy*uy+uz*uz||1
        for(let i=a+1;i<b;i++){
          const k=c[i]
          // A take-off, a landing or a change of kind is kept.
          if(k.kind!==A.kind||k.kind!==c[i+1].kind){far=i;break}
          const t=clamp(((k.x-A.x)*ux+(k.y-A.y)*uy+(k.z-A.z)*uz)/l2,0,1),d=Math.hypot(A.x+ux*t-k.x,A.y+uy*t-k.y,A.z+uz*t-k.z)
          if(d>worst){worst=d;far=i}
        }
        // A straight run that would cut across a wall is not a straight run.
        if(far<0&&b-a>1&&A.kind==='floor'&&B.kind==='floor'&&!this.clear(A.x,A.z,B.x,B.z))far=(a+b)>>1
        if(far>0){keep[far]=1;stack.push([a,far],[far,b])}
      }
      this.compact(keep)
    }
    if(this.n>=most-8){
      const from=Math.max(this.door+1,1),to=Math.floor(this.n/2),keep=new Uint8Array(this.n)
      keep.fill(1)
      for(let i=from+1;i<to;i+=2)keep[i]=0
      this.compact(keep)
    }
    this.version++
  }
  private compact(keep:Uint8Array){
    const c=this.c
    let w=0
    for(let i=0;i<this.n;i++)if(keep[i]){const t=c[w];c[w]=c[i];c[i]=t;if(i===this.door)this.door=w;w++}
    this.n=w
  }
  /** Readings along the walk, every `pitch` metres or so, from crumb `i0` to the newest and then on to `foot` if it is
   * given (where the visitor stands, on foot). The plan is a centripetal Catmull-Rom curve through the crumbs; heights
   * are carried straight between them (drape.ts lays the floor-walked ones on the floor). Returns how many were written. */
  sample(i0:number,foot:Crumb|undefined,out:Readings,pitch:number,max:number){
    const c=this.c,n=this.n,m=n-i0+(foot?1:0),q=[0,0]
    if(m<1)return 0
    const P=(i:number)=>i<n-i0?c[i0+i]:foot!
    let w=0
    const put=(x:number,z:number,a:Crumb,b:Crumb,t:number)=>{
      if(w>=max)return
      out.x[w]=x;out.z[w]=z
      out.lv[w]=a.level+(b.level-a.level)*t;out.yr[w]=a.y+(b.y-a.y)*t
      out.key[w]=a.s+(b.s-a.s)*t
      out.kd[w]=a.kind==='gate'&&b.kind==='gate'?2:a.kind==='air'||a.kind==='ride'||b.kind==='air'||b.kind==='ride'?1:0
      w++
    }
    for(let i=0;i<m-1;i++){
      const a=P(Math.max(0,i-1)),b=P(i),d=P(i+1),e=P(Math.min(m-1,i+2))
      const len=Math.hypot(d.x-b.x,d.z-b.z),parts=Math.max(1,Math.ceil(len/pitch))
      // The far neighbours of an end are its own reflection, so the curve leaves an end straight.
      const ax=i?a.x:2*b.x-d.x,az=i?a.z:2*b.z-d.z,ex=i+2<m?e.x:2*d.x-b.x,ez=i+2<m?e.z:2*d.z-b.z
      // A long run bends only where the floor lets it: if the middle of the curve is not clear, it goes straight.
      // Bent through the crumbs where they lie close (every fifth of a metre, as walked); a long run left by the
      // thinning is straight, as it was within 3 cm, so that a curve can never swing wide of where it went.
      const curve=len>.02&&len<.6&&b.kind!=='gate'&&d.kind!=='gate'
      for(let j=0;j<parts;j++){
        const t=j/parts
        if(curve)bend(ax,az,b.x,b.z,d.x,d.z,ex,ez,t,q);else{q[0]=b.x+(d.x-b.x)*t;q[1]=b.z+(d.z-b.z)*t}
        put(q[0],q[1],b,d,t)
      }
    }
    const z=P(m-1)
    put(z.x,z.z,z,z,0)
    return w
  }
  /** Metres from the crumb `i` to the newest one, along it. */
  between(i:number,j:number){
    let d=0
    for(let k=i+1;k<=j;k++){const a=this.c[k-1],b=this.c[k];d+=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)}
    return d
  }
}

/** Centripetal Catmull-Rom between `b` and `c` (with `a` and `d` either side), at `t`, on the plan. */
export function bend(ax:number,az:number,bx:number,bz:number,cx:number,cz:number,dx:number,dz:number,t:number,out:number[]){
  const k=(x:number,z:number,x2:number,z2:number)=>Math.max(1e-4,Math.sqrt(Math.hypot(x2-x,z2-z)))
  const t1=k(ax,az,bx,bz),t2=t1+k(bx,bz,cx,cz),t3=t2+k(cx,cz,dx,dz),u=t1+(t2-t1)*t
  const l=(p:number,q:number,u0:number,u1:number)=>(u1-u)/(u1-u0)*p+(u-u0)/(u1-u0)*q
  const a1x=l(ax,bx,0,t1),a1z=l(az,bz,0,t1),a2x=l(bx,cx,t1,t2),a2z=l(bz,cz,t1,t2),a3x=l(cx,dx,t2,t3),a3z=l(cz,dz,t2,t3)
  const b1x=l(a1x,a2x,0,t2),b1z=l(a1z,a2z,0,t2),b2x=l(a2x,a3x,t1,t3),b2z=l(a2z,a3z,t1,t3)
  out[0]=l(b1x,b2x,t1,t2);out[1]=l(b1z,b2z,t1,t2)
  return out
}
