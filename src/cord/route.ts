import * as T from 'three'

// The way the visitor actually came, as the cord keeps it: a crumb wherever they went, from the dark of the arch
// they came in by to where they stand. The newest crumbs settle for a moment (a thread finding where it lies) and
// then lock; a locked crumb never moves again. Walking back along it reels it in; crossing an older stretch of it
// on the same floor lets the loop between go. thread.ts decides what is recorded; drape.ts gives the floor heights.
const {clamp,smoothstep}=T.MathUtils

export type Kind='floor'|'air'|'gate'|'ride'
/** One reading of the walk. `s`: metres from the tail when it was laid (a stable key: it never changes with the crumb).
 * `level`: the floor walked at that place (the storey a gallery room is walked on). `y`: where the cord is there
 * (for a floor crumb the floor it was walked on; in the air, the height it was carried at). */
export type Crumb={x:number,y:number,z:number,s:number,kind:Kind,level:number,locked:boolean,age:number,
  /** Where it was first laid, so that settling never carries it far from the walk. */
  ox:number,oz:number,
  /** In the air: the height it sags toward once the flight it belongs to is over. NaN while it is still flying. */
  sag:number,
  /** Already part of a rounded turn (or a turn that could not be rounded): it is not rounded again. */
  rounded:boolean}

/** Readings taken along the route for drawing: the plan, the floor level walked there, the height carried (air),
 * 0 floor / 1 air / 2 in the arch, and the stable key (metres from the tail). */
export type Readings={x:Float32Array,z:Float32Array,lv:Float32Array,yr:Float32Array,kd:Uint8Array,key:Float32Array}
/** The most crumbs kept. The oldest half is thinned (within 3 cm) long before this is reached. */
export const most=320
/** One crumb every 0.2 m walked; in the air every 0.3 m. */
const pace=.2,flown=.3
/** Crumbs younger than this settle; then they lock. */
const young=1.2
/** A turn sharper than this (40 degrees, measured over 0.35 m either side) is rounded before it locks: across 0.9 m of
 * the walk where that is clear, else across 0.65 m, never carried more than 0.45 m off where it was walked. */
const sharp=40*Math.PI/180,arm=.35,spans=[.45,.325],furthest=.45
/** Off what has already locked (reeled in to there, or stopped there, and gone off another way): sharper than this. */
const slight=25*Math.PI/180
/** Turns are laid as arcs that leave the walk and come back onto it along the way it was going, and never bend tighter
 * than 0.16 m: as wide as lies nearest the walk (a turn round of over 100 degrees no wider than 0.32 m). */
const round=100*Math.PI/180,radii=[.6,.45,.32,.27,.22,.19,.16],before=[.55,.45,.35,.2,0],after=[.35,.45,.55,.7,.9,1.1]
/** Turned by more than 80 degrees, a bend this wide or wider is laid before any tighter one. (Not only a turn right round: the
 * tightest seen were off a walk reeled in and left again at 90 to 120 degrees.) */
const about=80*Math.PI/180,wide=.22
/** Crumbs along such a bend lie this far apart. */
const fineBend=.055
/** Under this (m/s) the visitor is standing. */
const still=.15
/** A walk turned back on itself by more than 145 degrees is reeled in from further off. */
const reversal=Math.cos(145*Math.PI/180)

/** Is the floor clear between two places: no wall, body or drop. thread.ts answers it. */
export type Clear=(ax:number,az:number,bx:number,bz:number)=>boolean

/** A run of the cord that has been let go (a loop cut, a ride's stretch), kept a moment to fade. */
export type Fading={x:Float32Array,y:Float32Array,z:Float32Array,key:Float32Array,d:Float32Array,n:number,left:number,span:number}

export class Route{
  readonly c:Crumb[]=Array.from({length:most},()=>({x:0,y:0,z:0,s:0,kind:'floor' as Kind,level:0,locked:true,age:0,ox:0,oz:0,sag:NaN,rounded:false}))
  n=0
  /** Bumped on any change at all, so the drawing knows when it must be rebuilt. */
  version=0
  /** The crumb on the sill. Metres paid are counted from it. -1: no arch. */
  door=-1
  readonly fading:Fading[]=[]
  // A crossing of an older stretch waits 0.3 s to be sure of itself.
  private loopAt=-1
  private loopHeld=0
  // Seconds they have been walking back along an earlier leg of it.
  private backFor=0
  // The way they were last going, kept while they stand.
  private hx=0
  private hz=0
  // A sharp turn that has yet to be rounded: what lies past it does not lock before it has been (-1: none).
  private pending=-1
  private tried=-1
  // A sharp turn still being walked: the walk about it is left as it was walked until it is rounded (-1: none).
  private open=-1
  clear:Clear=()=>true
  /** Is this one place clear floor, walked at about `level`. thread.ts answers it. */
  spot:(x:number,z:number,level:number)=>boolean=()=>true
  reset(){this.n=0;this.hx=this.hz=0;this.pending=this.tried=this.open=-1;this.door=-1;this.loopAt=-1;this.loopHeld=this.backFor=0;this.fading.length=0;this.version++}
  get last(){return this.c[this.n-1]}
  /** Lay a crumb. Returns it. Full, the oldest half is thinned first. */
  push(x:number,y:number,z:number,kind:Kind,level:number,locked=false){
    if(this.n>=most-8)this.simplifyOld()
    // Never past the end, whatever the thinning could do: the newest crumb is laid again instead.
    if(this.n>=most)this.n=most-1
    const p=this.n?this.c[this.n-1]:undefined,k=this.c[this.n++]
    k.x=k.ox=x;k.y=y;k.z=k.oz=z;k.kind=kind;k.level=level;k.locked=locked;k.age=0;k.sag=NaN;k.rounded=false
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
    for(let i=1;i<n;i++)if(!c[i].locked)c[i].age+=dt
    // A sharp turn is laid as a thread would lie round it, not as an elbow.
    if(this.corners())moved=true
    // Three light passes: the young part of the walk relaxes into bends of the better part of a metre.
    const to=this.open<0?this.n-2:Math.min(this.n-2,this.open-4)
    for(let pass=0;pass<3;pass++)for(let i=to;i>=from;i--){
      const k=c[i]
      // (Only what lies past a turn they stopped too soon after is older than `young` and still not locked.)
      if(k.locked||k.rounded||k.age>=2*young)continue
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
    for(let i=1;i<this.n;i++){const k=c[i];if(!k.locked&&k.age>=young&&(this.pending<0||i<=this.pending)){k.locked=true;moved=true}}
    for(let i=0;i<this.n;i++){
      const k=c[i]
      if(k.kind!=='air'||k.sag!==k.sag||Math.abs(k.y-k.sag)<.002)continue
      k.y+=(k.sag-k.y)*clamp(1.6*dt,0,1);moved=true
    }
    for(let i=this.fading.length-1;i>=0;i--){const f=this.fading[i];f.left-=dt;moved=true;if(f.left<=0)this.fading.splice(i,1)}
    if(moved)this.version++
  }
  /** Walking back along the newest 3 m of it, toward the arch, within 0.32 m of it, however slowly: what is behind
   * is reeled in to where they are. `vx,vz`: which way the visitor is going. Returns true if they are retracing it
   * (and so nothing new is laid). Further along it than a step (the other leg of a turn made a moment ago), only once
   * they have been going back along it for 0.3 s. */
  retract(x:number,z:number,vx:number,vz:number,dt=1/60){
    const c=this.c,v=Math.hypot(vx,vz)
    if(v<still)this.backFor=0
    if(this.n<3||v<.02)return false
    // Turned right round on the way it was going (over 145 degrees from the newest 0.6 m of it): reeled in from up to
    // 0.42 m off it, along the newest 4 m. Otherwise from 0.32 m, along 3 m.
    const back=this.reversed(vx/v,vz/v)
    let best=back?.42:.32,at=-1,f=0,run=0,gone=0,close=0
    const along=back?4:3
    for(let i=this.n-1;i>0&&run<along;i--){
      const a=c[i-1],b=c[i]
      if(a.kind==='gate'||b.kind!=='floor'||a.kind!=='floor')break
      const ux=b.x-a.x,uz=b.z-a.z,l2=ux*ux+uz*uz,l=Math.sqrt(l2)
      // No further back along it than the window: a long run left by the thinning is only searched as far as that.
      const least=l>1e-4?clamp(1-(along-run)/l,0,1):0
      run+=l
      if(l<1e-4)continue
      const t=clamp(((x-a.x)*ux+(z-a.z)*uz)/l2,least,1),d=Math.hypot(a.x+ux*t-x,a.z+uz*t-z)
      // Going homeward: against the way it was laid.
      const way=-(ux*vx+uz*vz)/(l*v)
      if(d<best&&way>.3){best=d;at=i;f=t;gone=run-l*t;close=way}
    }
    if(at<0||gone<1){this.backFor=0;if(at<0)return false}
    else if(close<.85||(this.backFor+=dt)<.3){if(close<.85)this.backFor=0;return false}
    // Everything laid after the place they have come back to.
    const keep=f>.5?at+1:at
    if(keep<this.n){
      this.n=Math.max(keep,this.door+1,1)
      if(this.loopAt>=this.n-1)this.loopAt=-1
      // Where it was reeled in to, the walk may turn again: that turn is a new one.
      this.c[this.n-1].rounded=false
      this.version++
    }
    return true
  }
  // Is (dx, dz) turned back by more than 145 degrees from the way the newest 0.6 m of the walk was laid.
  private reversed(dx:number,dz:number){
    const c=this.c,k=this.last
    if(!k||k.kind!=='floor')return false
    let i=this.n-2,run=0
    for(;i>0&&c[i].kind==='floor';i--){run+=Math.hypot(c[i+1].x-c[i].x,c[i+1].z-c[i].z);if(run>=.6)break}
    if(i<0||c[i].kind!=='floor')return false
    const ux=k.x-c[i].x,uz=k.z-c[i].z,l=Math.hypot(ux,uz)
    return l>.15&&(ux*dx+uz*dz)/l<reversal
  }
  // The point `metres` along the walk from crumb `i`, forward (`way` 1) or back (-1), on the same floor, into `out`.
  // Returns the last crumb passed on the way (`i` itself if none): -1 if the walk runs out or leaves the floor first,
  // or (with `open`) if a crumb passed is locked.
  // `walked`: along where it was walked, not where it has settled.
  private reach(i:number,metres:number,way:1|-1,out:number[],open=false,walked=false){
    const c=this.c
    let left=metres,j=i
    for(;;){
      const k=j+way
      if(k<0||k>=this.n)return -1
      const a=c[j],b=c[k]
      // (Only measured, it may run on into the arch: a walk laid again from where the visitor stands begins at the sill.)
      if(b.kind!=='floor'&&(open||b.kind!=='gate')||Math.abs(b.level-c[i].level)>.25)return -1
      const ax=walked?a.ox:a.x,az=walked?a.oz:a.z,bx=walked?b.ox:b.x,bz=walked?b.oz:b.z
      const d=Math.hypot(bx-ax,bz-az)
      if(d>=left){const f=d>0?left/d:0;out[0]=ax+(bx-ax)*f;out[1]=az+(bz-az)*f;return j}
      if(open&&b.locked)return -1
      left-=d;j=k
    }
  }
  // How sharply the walk turns at crumb `i`, over `arm` metres either side, as it was walked (the settling must not
  // hide a corner before it is rounded): radians, or -1 if it cannot be told.
  // (`walked` false: as it lies now.)
  private turn(i:number,p:number[],q:number[],walked=true){
    const c0=this.c[i],cx=walked?c0.ox:c0.x,cz=walked?c0.oz:c0.z
    // (Beside a step, where the floor changes, over half as far.)
    if(this.reach(i,arm,-1,p,false,walked)<0&&this.reach(i,arm/2,-1,p,false,walked)<0)return -1
    if(this.reach(i,arm,1,q,false,walked)<0&&(this.last.level===c0.level||this.reach(i,arm/2,1,q,false,walked)<0))return -1
    const ax=cx-p[0],az=cz-p[1],bx=q[0]-cx,bz=q[1]-cz,la=Math.hypot(ax,az),lb=Math.hypot(bx,bz)
    if(la<.05||lb<.05)return -1
    return Math.acos(clamp((ax*bx+az*bz)/(la*lb),-1,1))
  }
  private p0=[0,0];private p2=[0,0]
  // The sharp turns among the crumbs still settling: each is rounded once, as soon as enough of the walk lies past it.
  private corners(){
    const c=this.c,n=this.n,p=this.p0,q=this.p2
    let first=n-1
    while(first>Math.max(this.door+1,1)&&!c[first-1].locked)first--
    let any=false
    this.pending=this.open=-1
    // (The crumb before the first still settling may be the corner: the walk reeled in to it and went off again.)
    for(let i=Math.max(1,first-1);i<this.n-1;i++){
      const k=c[i]
      if(k.rounded||k.kind!=='floor'||k.locked&&i>=first)continue
      const t=this.turn(i,p,q)
      if(t<(k.locked?slight:sharp)){
        // Too little of the walk past it to tell yet (they have stopped just round it): it waits.
        if(t<0&&this.pending<0&&!this.ledge(i)&&this.bent(i)){this.pending=i;if(this.open<0&&c[i+1].age<young*.8)this.open=i}
        continue
      }
      // The sharpest crumb of the turn is its corner.
      if(!k.locked&&(this.turn(i+1,p,q)>t||!c[i-1].rounded&&this.turn(i-1,p,q)>t))continue
      // Not before as much of the walk lies past it as the rounding takes, unless what does is about to lock.
      // (Made from the new walk alone it takes 0.9 m of it.) Then it is rounded across what there is, or waits.
      // If they are still coming round further on (a turn back a step to one side), all of it is one turn: 0.9 m of it too.
      const on=this.onward(i,t)
      const enough=this.reach(i,k.locked||on?2*spans[0]:t>round?before[0]:spans[0],1,q)>=0||this.ledge(i)
      if(!enough&&c[i+1].age<young*.8){
        if(this.open<0)this.open=i
        // (Off what has locked, whatever comes next is part of the same turn: it waits too.)
        if(k.locked)break
        continue
      }
      // Already settled into a wider bend than the rounding would make: left to settle.
      if(!on&&!k.locked&&this.turn(i,p,q,false)<sharp)continue
      // A turn that could not be rounded is tried once more when its corner has locked, from the new walk alone; and
      // one they stopped too soon after is tried until there is enough of the walk past it.
      if(!enough&&this.tried===this.last.s){if(this.pending<0)this.pending=i;continue}
      const done=this.wheel(i,t)||this.fillet(i,t)
      if(done)any=true
      if(done||k.locked&&enough)k.rounded=true
      else if(!enough){this.tried=this.last.s;if(this.pending<0)this.pending=i}
    }
    return any
  }
  // Does the floor the walk is on at crumb `i` end (a step, a take-off) in the 0.9 m past it: there will be no more of it.
  private ledge(i:number){
    const c=this.c
    for(let j=i+1,run=0;j<this.n&&run<2*spans[0];j++){
      if(c[j].kind!=='floor'||Math.abs(c[j].level-c[i].level)>.25)return true
      run+=Math.hypot(c[j].x-c[j-1].x,c[j].z-c[j-1].z)
    }
    return false
  }
  // Has the visitor gone on turning past the corner at crumb `i`: are they going over 20 degrees further round than `turn`.
  private onward(i:number,turn:number){
    const k=this.c[i],p=this.p0
    if(this.reach(i,arm,-1,p,false,true)<0)return false
    const ax=k.ox-p[0],az=k.oz-p[1]
    return Math.acos(clamp((ax*this.hx+az*this.hz)/(Math.hypot(ax,az)||1),-1,1))>turn+.35
  }
  // Is there an elbow at crumb `i`, from what little lies past it.
  private bent(i:number){
    const c=this.c,k=c[i],e=this.last,p=this.p0
    if(e.kind!=='floor'||this.reach(i,arm,-1,p,false,true)<0)return false
    const ax=k.ox-p[0],az=k.oz-p[1],bx=e.ox-k.ox,bz=e.oz-k.oz,l=Math.hypot(ax,az)*Math.hypot(bx,bz)
    return l>.02&&(ax*bx+az*bz)/l<Math.cos(sharp)
  }
  // The turn at crumb `i`, from the way the walk came to it to the way it left: arcs and a straight between them (or three arcs), tangent to the walk at both ends, no tighter than 0.16 m, on clear floor and
  // no more than 0.45 m off the walk, laid in crumbs close enough together to be round. What has locked stays: the turn
  // is then made in the new walk alone.
  private wheel(i:number,hard:number){
    const c=this.c,A=this.ends(i,-1),B=this.ends(i,1)
    if(!B.length)return false
    const tries:Bend[]=[],end=B[B.length-1].way
    for(const a of A)for(const b of B){
      if(b.m<(a.m>.2?.3:.38)&&b!==B[B.length-1])continue
      const turn=Math.abs(wrap(b.way-a.way))
      if(turn<slight)continue
      // (Come back onto the walk short of where it has finished turning, there would be an elbow there.)
      for(const r of radii)if(r<.4||turn<round)arcs(a,b,r,turn,1.5*Math.abs(wrap(end-b.way)),tries)
    }
    // A hard turn is taken wide wherever a wide one can be laid (0.22 to 0.32 m): tighter only where it cannot.
    tries.sort((a,b)=>a.score-b.score)
    for(const tight of [false,true]){
      let left=60
      for(const t of tries)if((Math.max(hard,t.turn)>about&&t.r<wide)===tight&&left-->0&&this.wind(t))return true
    }
    return false
  }
  // The places a bend at crumb `i` may leave the walk (`way` -1) or come back onto it (1): where, how far along the walk
  // from the corner, which way the walk is going there, and the crumb last passed on the way out from the corner.
  private ends(i:number,way:1|-1){
    const c=this.c,out:End[]=[],q=this.p0,u=this.p1,C=c[i]
    let far=0,end=i
    for(let j=i;;j+=way){const k=j+way;if(k<0||k>=this.n||c[k].kind!=='floor'||c[k].locked||Math.abs(c[k].level-C.level)>.25)break;far+=Math.hypot(c[k].x-c[j].x,c[k].z-c[j].z);end=k}
    const list=way<0?before:after,add=(m:number)=>{
      let j=i
      q[0]=C.x;q[1]=C.z
      if(m>1e-6&&(j=this.reach(i,m,way,q,true))<0)return
      // The way it goes there: along the fifth of a metre just beyond (in an earlier bend, much less: it is turning), or,
      // at the end of the walk, just before.
      const k=j+way,near=k>=0&&k<this.n&&c[k].rounded?.05:.2
      let ux=0,uz=0
      if(this.reach(i,m+near,way,u)>=0){ux=u[0]-q[0];uz=u[1]-q[1]}
      else if(this.reach(i,Math.max(0,m-.15),way,u)>=0){ux=q[0]-u[0];uz=q[1]-u[1]}
      if(Math.hypot(ux,uz)>.02)out.push({x:q[0],z:q[1],m,way:Math.atan2(uz*way,ux*way),at:way>0&&far-m<.01?end:j})
    }
    for(const m of list)if(m<=far)add(m)
    // They have stopped before there was as much of it as that (or there is a step there): to where it ends.
    if(way>0&&far<list[list.length-1]&&far>.25)add(far-1e-4)
    return out
  }
  // Lay the bend `b`: the crumbs between its ends give way to its own.
  private wind(b:Bend){
    const c=this.c,{from,to}=b,first=from.m?from.at:from.at+1,last=to.at
    if(last<first)return false
    const m=Math.max(4,Math.ceil(b.length/fineBend)),n0=last-first+1,more=m+1-(from.m?0:1)-n0
    if(this.n+more>most-8)return false
    // The walk as it was walked between the ends, and each place on the bend no further from it than 0.45 m, nor any
    // of it further than that from the bend.
    const w=this.walked;w.length=0
    for(let j=Math.max(0,first-1);j<=Math.min(this.n-1,last+1);j++)w.push(c[j].ox,c[j].oz)
    const x=this.nx,z=this.nz,lv=c[from.at].level
    for(let k=0;k<=m;k++){
      b.point(b.length*k/m,this.at)
      x[k]=this.at[0];z[k]=this.at[1]
      if(off(x[k],z[k],w,w.length/2)>furthest||!this.spot(x[k],z[k],lv))return false
    }
    for(let j=2;j<w.length-2;j+=2){
      let d=Infinity
      for(let k=0;k<=m;k++)d=Math.min(d,Math.hypot(x[k]-w[j],z[k]-w[j+1]))
      if(d>furthest)return false
    }
    // It goes across neither itself nor the walk either side of it.
    const near=this.near,add=(x:number,z:number)=>{const n=near.length;if(!n||Math.hypot(x-near[n-2],z-near[n-1])>.01)near.push(x,z)}
    near.length=0
    for(let j=Math.max(0,first-6);j<first;j++)add(c[j].x,c[j].z)
    for(let k=from.m?0:1;k<=m;k++)add(x[k],z[k])
    for(let j=last+1;j<Math.min(this.n,last+7);j++)add(c[j].x,c[j].z)
    if(knotted(near))return false
    // Its ends' keys and floors, and between them as far along as each crumb is.
    const A=c[first-1],F=c[first],Z=last+1<this.n?c[last+1]:c[last],age=c[last].age,z0=c[last]
    // How far between two crumbs the walk is left, and come back onto.
    const part=(px:number,pz:number,a:Crumb,b:Crumb)=>clamp(Math.hypot(px-a.x,pz-a.z)/(Math.hypot(b.x-a.x,b.z-a.z)||1),0,1)
    const f0=from.m?part(from.x,from.z,A,F):0,f1=Z===z0?0:part(to.x,to.z,z0,Z)
    // The walk as it was walked, metres to each of its points, from where it is left to where it is come back onto.
    const W=this.along,e=w.length/2
    W[0]=0
    for(let j=1;j<e;j++)W[j]=W[j-1]+Math.hypot(w[2*j]-w[2*j-2],w[2*j+1]-w[2*j-1])
    const g0=W[1]*f0,g1=Z===z0?W[e-1]:W[e-2]+(W[e-1]-W[e-2])*f1
    let h=0
    const s0=A.s+(F.s-A.s)*Math.min(.98,Math.max(from.m?.02:0,f0)),s1=Z===z0?z0.s:z0.s+(Z.s-z0.s)*Math.min(.98,f1),l1=Z.level,l0=A.level,y0=A.y,y1=Z.y
    const spare=from.m?0:1,count=m+1-spare
    if(more>0){
      for(let j=this.n-1;j>last;j--){const t=c[j+more];c[j+more]=c[j];c[j]=t}
    }else if(more<0)for(let j=last+1;j<this.n;j++){const t=c[j+more];c[j+more]=c[j];c[j]=t}
    this.n+=more
    if(this.loopAt>=first)this.loopAt=-1
    for(let j=0;j<count;j++){
      const k=c[first+j],f=(j+spare)/m,g=g0+(g1-g0)*f
      while(h<e-2&&W[h+1]<g)h++
      const v=clamp((g-W[h])/(W[h+1]-W[h]||1),0,1)
      k.x=x[j+spare];k.z=z[j+spare];k.s=s0+(s1-s0)*f;k.kind='floor';k.level=l0+(l1-l0)*f;k.y=y0+(y1-y0)*f
      k.ox=w[2*h]+(w[2*h+2]-w[2*h])*v;k.oz=w[2*h+1]+(w[2*h+3]-w[2*h+1])*v
      k.sag=NaN;k.age=age;k.locked=false;k.rounded=true
    }
    // Where they stand at the end of it they may turn again: that turn is a new one.
    if(first+count===this.n)this.last.rounded=false
    this.version++
    return true
  }
  private walked:number[]=[]
  private near:number[]=[]
  private along:number[]=[]
  // The turn at crumb `i` laid as one curve, tangent to the walk either side, across 0.9 m (or 0.65 m), wherever all of
  // it is clear floor and nothing is carried more than 0.45 m off where it was walked. A turn back on itself becomes a
  // small rounded hairpin. Where the walk before the turn has already locked (it was reeled in to here, and the visitor
  // went off again from it), the turn is made in the new walk alone: on from the corner the way the old walk was
  // going, round, and onto the new.
  private fillet(i:number,turn:number){
    const c=this.c,C=c[i],p=this.p0,q=this.p2,cx=C.x,cz=C.z
    for(const L of spans){
      const a=this.reach(i,L,-1,p,true),b=this.reach(i,L,1,q,true)
      if(b<0)continue
      if(a>=0){
        if(this.lay(a,b,L*2,Math.hypot(c[a].x-p[0],c[a].z-p[1]),t=>{const u=1-t;this.at[0]=u*u*p[0]+2*t*u*cx+t*t*q[0];this.at[1]=u*u*p[1]+2*t*u*cz+t*t*q[1]}))return true
        continue
      }
      // One-sided: from the corner itself, which stays, to 2L along the new walk.
      const e=this.reach(i,2*L,1,q,true),r=this.p1
      if(e<0||this.reach(i,arm,-1,r)<0)continue
      let ox=cx-r[0],oz=cz-r[1],l=Math.hypot(ox,oz)||1
      ox/=l;oz/=l
      const m=this.p3
      if(this.reach(i,2*L-.2,1,m)<0)continue
      let nx=q[0]-m[0],nz=q[1]-m[1]
      l=Math.hypot(nx,nz)||1;nx/=l;nz/=l
      // The further round it turns, the further on it goes before it comes round: a hairpin, not a kink.
      const k=2*L*(.3+.25*smoothstep(turn,Math.PI/2,Math.PI*.95)),ax=cx+ox*k,az=cz+oz*k,bx=q[0]-nx*k,bz=q[1]-nz*k
      if(this.lay(i+1,e,2*L,Math.hypot(c[i+1].x-cx,c[i+1].z-cz),t=>{
        const u=1-t,w0=u*u*u,w1=3*u*u*t,w2=3*u*t*t,w3=t*t*t
        this.at[0]=w0*cx+w1*ax+w2*bx+w3*q[0];this.at[1]=w0*cz+w1*az+w2*bz+w3*q[1]
      }))return true
    }
    return false
  }
  private p1=[0,0];private p3=[0,0];private at=[0,0]
  private nx=new Float64Array(most);private nz=new Float64Array(most)
  // Crumbs `a`..`b` moved onto a curve `curve(t)` (into `at`), each at its distance along the walk (the first `s0` from
  // the curve's start) over `total`; only if all of them can be.
  private lay(a:number,b:number,total:number,s0:number,curve:(t:number)=>void){
    const c=this.c,{nx,nz}=this
    if(b<a)return false
    let s=s0
    for(let j=a;j<=b;j++){
      if(j>a)s+=Math.hypot(c[j].x-c[j-1].x,c[j].z-c[j-1].z)
      const k=c[j]
      curve(clamp(s/total,0,1))
      const x=this.at[0],z=this.at[1]
      // Never further than 0.45 m from where it was walked (`ox`, `oz` are kept as walked).
      if(k.locked||Math.hypot(x-k.ox,z-k.oz)>furthest||!this.spot(x,z,k.level))return false
      nx[j-a]=x;nz[j-a]=z
    }
    for(let j=a;j<=b;j++){const k=c[j];k.x=nx[j-a];k.z=nz[j-a];k.rounded=true}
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
  cutLoop(x:number,y:number,z:number,dt:number,read:(i:number)=>number,vx=0,vz=0){
    const c=this.c,n=this.n,v=Math.hypot(vx,vz)
    // Standing, nothing is let go: they are where they stopped, and still going the way they were.
    if(v<still){this.loopAt=-1;return false}
    this.hx=vx/v;this.hz=vz/v
    if(n<20){this.loopAt=-1;return false}
    let run=0,newest=n-1
    for(;newest>0&&run<3;newest--)run+=Math.hypot(c[newest].x-c[newest-1].x,c[newest].z-c[newest-1].z)
    // The other leg of a turn made in the newest 8 m is walked alongside, not crossed: that is a hairpin, kept, unless
    // the walk goes across it, or back along it as close as retract() would reel it in from (0.42 m). Older than that,
    // coming back onto it lets the loop go.
    let near=newest
    for(let r=run;near>0&&r<8;near--)r+=Math.hypot(c[near].x-c[near-1].x,c[near].z-c[near-1].z)
    // Near an older stretch: within 0.45 m of the line between two of its crumbs, on the same floor.
    let best=.45,at=-1,bx=0,bz=0,across=false
    for(let i=Math.max(this.door+1,1);i<newest-1;i++){
      const a=c[i],b=c[i+1]
      if(a.kind!=='floor'||b.kind!=='floor'||Math.abs(a.level-y)>.25)continue
      const ux=b.x-a.x,uz=b.z-a.z,l2=ux*ux+uz*uz||1e-9,t=clamp(((x-a.x)*ux+(z-a.z)*uz)/l2,0,1),px=a.x+ux*t,pz=a.z+uz*t,d=Math.hypot(px-x,pz-z)
      if(d>=best)continue
      let over=false
      if(i>=near&&!((ux*this.hx+uz*this.hz)/Math.sqrt(l2)<-.85&&d<.42)&&!(over=this.crosses(a,b,x,z)))continue
      best=d;at=i;bx=px;bz=pz;across=over
    }
    // It has to stay on it, with nothing between, for the whole 0.3 s; a near miss lets nothing go.
    if(at<0||!this.clear(bx,bz,x,z)){this.loopAt=-1;return false}
    // (Walked right across, there is nothing to be sure of.)
    if(!across){
      if(this.loopAt<0){this.loopAt=at;this.loopHeld=0;return false}
      this.loopHeld+=dt
      if(this.loopHeld<.3)return false
    }
    // Cut where they are now on it: walked along it homeward, that is further home.
    this.loopAt=-1
    const k=c[at]
    this.let(at+1,n-1,read)
    // The walk goes on from where it came back onto itself (and it is still settling there: that turn is to be rounded).
    // (Hard by the crumb before, it goes on from that one: a turn made from a stub would leave an elbow where it joins.)
    if(Math.hypot(bx-k.x,bz-k.z)>.1)this.push(bx,k.y,bz,'floor',k.level)
    else k.rounded=false
    return true
  }
  // Does the newest metre of the walk, on to where they are now, go across the line from `a` to `b`, and are they now 5 cm
  // the other side of it (come up to it and turned back is no crossing).
  private crosses(a:Crumb,b:Crumb,x:number,z:number){
    const c=this.c,ux=b.x-a.x,uz=b.z-a.z,l=Math.hypot(ux,uz)||1,side=((x-a.x)*uz-(z-a.z)*ux)/l
    if(Math.abs(side)<.05)return false
    let px=x,pz=z,run=0
    for(let i=this.n-1;i>0&&run<1;i--){
      const k=c[i]
      if(k.kind!=='floor')return false
      const wx=k.x-px,wz=k.z-pz,d=ux*wz-uz*wx
      if(Math.abs(d)>1e-9){
        const t=((px-a.x)*wz-(pz-a.z)*wx)/d,s=((px-a.x)*uz-(pz-a.z)*ux)/d
        if(t>=0&&t<=1&&s>=0&&s<=1&&((k.x-a.x)*uz-(k.z-a.z)*ux)*side<0)return true
      }
      run+=Math.hypot(wx,wz);px=k.x;pz=k.z
    }
    return false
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
          // (A rounded turn is kept round: a fifth of that.)
          if(d*(k.rounded?5:1)>worst){worst=d*(k.rounded?5:1);far=i}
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
   * are carried straight between them (drape.ts lays the floor-walked ones on the floor). Twice as close in a turn
   * round, which is tighter. Returns how many were written. */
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
      const len=Math.hypot(d.x-b.x,d.z-b.z),parts=Math.max(1,Math.ceil(len/(b.rounded&&d.rounded&&len<.1?pitch/2:pitch)))
      // The far neighbours of an end are its own reflection, so the curve leaves an end straight.
      const ax=i?a.x:2*b.x-d.x,az=i?a.z:2*b.z-d.z,ex=i+2<m?e.x:2*d.x-b.x,ez=i+2<m?e.z:2*d.z-b.z
      // A long run bends only where the floor lets it: if the middle of the curve is not clear, it goes straight.
      // Bent through the crumbs where they lie close (every fifth of a metre, as walked); a long run left by the
      // thinning is straight, as it was within 3 cm, so that a curve can never swing wide of where it went.
      const curve=len>.02&&len<.6&&b.kind!=='gate'&&d.kind!=='gate'
      const t1=curve?knot(ax,az,b.x,b.z):0,t2=curve?t1+knot(b.x,b.z,d.x,d.z):0,t3=curve?t2+knot(d.x,d.z,ex,ez):0
      for(let j=0;j<parts;j++){
        const t=j/parts
        if(curve)bendAt(ax,az,b.x,b.z,d.x,d.z,ex,ez,t1,t2,t3,t,q);else{q[0]=b.x+(d.x-b.x)*t;q[1]=b.z+(d.z-b.z)*t}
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
  const t1=knot(ax,az,bx,bz),t2=t1+knot(bx,bz,cx,cz)
  return bendAt(ax,az,bx,bz,cx,cz,dx,dz,t1,t2,t2+knot(cx,cz,dx,dz),t,out)
}
const knot=(x:number,z:number,x2:number,z2:number)=>Math.max(1e-4,Math.sqrt(Math.hypot(x2-x,z2-z)))
/** The same, its knots worked out once for the whole run from `b` to `c`. */
function bendAt(ax:number,az:number,bx:number,bz:number,cx:number,cz:number,dx:number,dz:number,t1:number,t2:number,t3:number,t:number,out:number[]){
  const u=t1+(t2-t1)*t
  const p1=(t1-u)/t1,q1=u/t1,p2=(t2-u)/(t2-t1),q2=(u-t1)/(t2-t1),p3=(t3-u)/(t3-t2),q3=(u-t2)/(t3-t2)
  const a1x=p1*ax+q1*bx,a1z=p1*az+q1*bz,a2x=p2*bx+q2*cx,a2z=p2*bz+q2*cz,a3x=p3*cx+q3*dx,a3z=p3*cz+q3*dz
  const p4=(t2-u)/t2,q4=u/t2,p5=(t3-u)/(t3-t1),q5=(u-t1)/(t3-t1)
  const b1x=p4*a1x+q4*a2x,b1z=p4*a1z+q4*a2z,b2x=p5*a2x+q5*a3x,b2z=p5*a2z+q5*a3z
  out[0]=p2*b1x+q2*b2x;out[1]=p2*b1z+q2*b2z
  return out
}

const {abs,atan2,cos,sin,sqrt,acos,PI}=Math
const wrap=(a:number)=>atan2(sin(a),cos(a))
/** How far (x, z) is from the first `n` points of the line `w`. */
function off(x:number,z:number,w:number[],n:number){
  let best=Infinity
  for(let i=0;i<n-1;i++){
    const ax=w[2*i],az=w[2*i+1],ux=w[2*i+2]-ax,uz=w[2*i+3]-az,t=clamp(((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz||1e-9),0,1)
    best=Math.min(best,Math.hypot(ax+ux*t-x,az+uz*t-z))
  }
  return best
}
/** Does the line `w` go across itself. */
function knotted(w:number[]){
  const n=w.length/2
  for(let i=0;i<n-3;i++){
    const ax=w[2*i],az=w[2*i+1],ux=w[2*i+2]-ax,uz=w[2*i+3]-az
    for(let j=i+2;j<n-1;j++){
      const bx=w[2*j],bz=w[2*j+1],vx=w[2*j+2]-bx,vz=w[2*j+3]-bz,d=ux*vz-uz*vx
      if(abs(d)<1e-12)continue
      const t=((bx-ax)*vz-(bz-az)*vx)/d,s=((bx-ax)*uz-(bz-az)*ux)/d
      if(t>=0&&t<=1&&s>=0&&s<=1)return true
    }
  }
  return false
}
/** Where a bend leaves the walk or comes back onto it. */
type End={x:number,z:number,m:number,way:number,at:number}
/** One way of going round: the nearer the walk, the less it winds and the wider it is, the lower its `score`. */
type Bend={from:End,to:End,length:number,turn:number,r:number,score:number,point:(s:number,out:number[])=>void}
/** Every way round from `a` to `b` (turned by `turn`) in arcs of radius `r`: arc, straight, arc, or three arcs (Dubins'
 * six). `shy`: what is against ending there. */
function arcs(a:End,b:End,r:number,turn:number,shy:number,out:Bend[]){
  const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz)/r,th=atan2(dz,dx),A=a.way-th,B=b.way-th
  const sa=sin(A),sb=sin(B),ca=cos(A),cb=cos(B),cab=cos(A-B),on=(v:number)=>{v%=2*PI;return v<-1e-6?v+2*PI:Math.max(0,v)}
  const put=(w0:number,t:number,w1:number,p:number,w2:number,q:number)=>{
    const winds=t+(w1?p:0)+q
    // Never most of a half turn more than it has to.
    if(winds>turn+PI*.75)return
    const length=(t+p+q)*r
    out.push({from:a,to:b,length,turn,r,score:shy+winds-turn+.6*abs(length-a.m-b.m)+.25*(a.m+b.m)-3*r,point(s,o){
      let x=a.x,z=a.z,h=a.way,left=s/r
      for(const [w,l] of [[w0,t],[w1,p],[w2,q]]){
        const k=Math.min(left,l)
        if(w){x+=r*w*(sin(h+w*k)-sin(h));z-=r*w*(cos(h+w*k)-cos(h));h+=w*k}else{x+=r*k*cos(h);z+=r*k*sin(h)}
        left-=k
        if(left<=0)break
      }
      o[0]=x;o[1]=z
    }})
  }
  let p2=2+d*d-2*cab+2*d*(sa-sb)
  if(p2>=0){const t=atan2(cb-ca,d+sa-sb);put(1,on(t-A),0,sqrt(p2),1,on(B-t))}
  p2=2+d*d-2*cab+2*d*(sb-sa)
  if(p2>=0){const t=atan2(ca-cb,d-sa+sb);put(-1,on(A-t),0,sqrt(p2),-1,on(t-B))}
  p2=-2+d*d+2*cab+2*d*(sa+sb)
  if(p2>=0){const p=sqrt(p2),t=atan2(-ca-cb,d+sa+sb)-atan2(-2,p);put(1,on(t-A),0,p,-1,on(t-B))}
  p2=d*d-2+2*cab-2*d*(sa+sb)
  if(p2>=0){const p=sqrt(p2),t=atan2(ca+cb,d-sa-sb)-atan2(2,p);put(-1,on(A-t),0,p,1,on(B-t))}
  let k=(6-d*d+2*cab+2*d*(sa-sb))/8
  if(abs(k)<=1){const p=on(2*PI-acos(k)),t=on(A-atan2(ca-cb,d-sa+sb)+p/2);put(-1,t,1,p,-1,on(A-B-t+p))}
  k=(6-d*d+2*cab+2*d*(sb-sa))/8
  if(abs(k)<=1){const p=on(2*PI-acos(k)),t=on(-A-atan2(ca-cb,d+sa-sb)+p/2);put(1,t,-1,p,1,on(B-A-t+p))}
}
