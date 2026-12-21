import * as T from 'three'
import type {World} from '../world'
import {Relief} from './relief'
import {Strand,most} from './strand'

// How the cord hangs. thread.ts says where the string runs on the plan: from
// the body, round each corner that holds it, across the sill and into the arch.
// Here it is given its height, as a heavy string has it: slack, it drops from
// the body and lies where the floor is, bridging a stair from nosing to nosing;
// drawn tight, it is the shortest line over whatever stands under it.
const {clamp,lerp,smoothstep}=T.MathUtils
/** Readings along the string: every five centimetres, or further apart on a very long one. */
const fine=2200,pitch=.05
/** How far a slack cord bridges, in readings to either side: a stair is spanned, a slope is followed. */
const bridge=24,ease=9
/** Clear of the inlays and discs let into some floors. */
const proud=.04

export class Drape{
  readonly strand=new Strand()
  private w?:World
  private relief?:Relief
  private waters:number[][]=[]
  private sill=0
  private q:number[]=[]
  private len:number[]=[]
  private mid:number[]=[]
  private x=new Float32Array(fine);private z=new Float32Array(fine);private s=new Float32Array(fine)
  /** The floor under each reading, what a slack cord rests at over it, and where the cord is. */
  private g=new Float32Array(fine);private b=new Float32Array(fine);private y=new Float32Array(fine)
  private rough=new Uint8Array(fine)
  private hull=new Int32Array(fine)
  /** `sill`: the floor of the arch the cord leaves by. */
  attach(w:World,r:T.WebGLRenderer,sill:number){
    this.w=w;this.sill=sill+proud
    this.relief=new Relief(r,w)
    // Shallow water carries the cord on its surface.
    this.waters=w.pools.map(m=>{
      const g=m.geometry
      if(!g.boundingBox)g.computeBoundingBox()
      const b=g.boundingBox!
      return [m.position.x,m.position.z,(b.max.x-b.min.x)*m.scale.x/2,(b.max.z-b.min.z)*m.scale.z/2,m.position.y,m.rotation.y,+(g.type==='CircleGeometry')]
    })
    const fog=w.scene.fog,u=this.strand.u
    if(fog instanceof T.Fog)u.haze.value.set(fog.near,fog.far)
    else u.haze.value.set(60,300)
    // The room's own clock, read where the room keeps it.
    u.tm=w.u.tm
    w.scene.add(this.strand.pool,this.strand.cord)
  }
  detach(){this.w=this.relief=undefined;this.strand.pool.removeFromParent();this.strand.cord.removeFromParent()}
  // Where the cord can lie over a place walked at `y`: on what is built there, or on water shallow enough to wade.
  private rest(x:number,z:number,y:number){
    let top=this.relief!.over(x,z,y)
    for(const [a,c,rx,rz,level,yaw,round] of this.waters){
      if(level<=top||level>y+1.6)continue
      const dx=x-a,dz=z-c,cos=Math.cos(yaw),sin=Math.sin(yaw),u=(dx*cos-dz*sin)/rx,v=(dx*sin+dz*cos)/rz
      if(round?u*u+v*v<1:Math.abs(u)<1&&Math.abs(v)<1)top=level
    }
    return top+proud
  }
  // The walking line at a place. Where a gallery stands over the floor there are two, and the cord is on the one nearer `by`.
  private walked(x:number,z:number,by:number){
    const w=this.w!
    if(!this.relief!.storeyed)return w.floor(x,z)
    const eye=w.camera.position,keep=eye.y
    eye.y=-1e4
    const low=w.floor(x,z)
    eye.y=1e4
    const high=w.floor(x,z)
    eye.y=keep
    return Math.abs(high-by)<Math.abs(low-by)?high:low
  }
  /** Where the cord lies at this place, on the storey nearer the height `by`. */
  ground(x:number,z:number,by:number){return this.rest(x,z,this.walked(x,z,by))}
  // The shortest line over the readings from i0 to i1, held at y0 and y1 and clear of the floor between.
  private tight(i0:number,y0:number,i1:number,y1:number,clear:number,out:Float32Array){
    const {s,b,hull}=this,at=(i:number)=>i===i0?y0:i===i1?y1:b[i]+clear
    let top=0
    for(let i=i0;i<=i1;i++){
      const yi=at(i)
      while(top>1){
        const p=hull[top-2],m=hull[top-1],yp=at(p)
        if((at(m)-yp)*(s[i]-s[p])>(yi-yp)*(s[m]-s[p]))break
        top--
      }
      hull[top++]=i
    }
    for(let k=1;k<top;k++){
      const p=hull[k-1],m=hull[k],yp=at(p),ym=at(m),run=s[m]-s[p]||1
      for(let i=p;i<=m;i++)out[i]=yp+(ym-yp)*(s[i]-s[p])/run
    }
  }
  /** Rebuild both ribbons. `c`: the string on the plan, body first, x and z in turn. The first `held` corners after
   * the body are held by walls; corner `door` lies on the sill, and whatever follows it is inside the arch. */
  lay(c:number[],held:number,door:number,a:T.Vector3,tense:number,weight:number,gone:number){
    const S=this.strand,u=S.u,{q,len,mid,x,z,s,g,b,y,rough}=this,n=c.length/2,free=gone>=0
    // Round every corner: a thread bends, it does not fold. Never by more than the margin a wall is given.
    const soft=lerp(.45,.12,tense),cuts=n>24?2:n>10?4:6
    q.length=mid.length=0
    q.push(c[0],c[1]);mid.push(0)
    for(let i=1;i<n-1;i++){
      const cx=c[2*i],cz=c[2*i+1]
      let ax=c[2*i-2]-cx,az=c[2*i-1]-cz,bx=c[2*i+2]-cx,bz=c[2*i+3]-cz
      const la=Math.hypot(ax,az),lb=Math.hypot(bx,bz),r=Math.min(soft,la*.45,lb*.45)
      if(r<.02){mid.push(q.length/2);q.push(cx,cz);continue}
      ax*=r/la;az*=r/la;bx*=r/lb;bz*=r/lb
      mid.push(q.length/2+cuts/2)
      for(let j=0;j<=cuts;j++){const t=j/cuts,o=1-t;q.push(cx+ax*o*o+bx*t*t,cz+az*o*o+bz*t*t)}
    }
    mid.push(q.length/2);q.push(c[2*n-2],c[2*n-1])
    const m=q.length/2
    let total=len[0]=0
    for(let i=1;i<m;i++)len[i]=total+=Math.hypot(q[2*i]-q[2*i-2],q[2*i+1]-q[2*i-1])
    total=Math.max(total,.1)
    const inside=door>0?len[mid[door]]:total,step=Math.max(pitch,total/(fine-2)),count=Math.min(fine,Math.ceil(total/step)+1)
    const under=this.ground(a.x,a.z,a.y-1.2),drop=Math.max(0,a.y-under)
    // Slack, it drops from the body and lies on the floor. Drawn tight, the place where it lands runs out to the
    // arch, and then the whole of it lifts. A heavy cord needs more drawing to lift, and lands sooner.
    const pull=tense*(1-.2*weight),near=Math.min(inside,Math.max(1,drop*(1.5-.5*weight)))
    const reach=lerp(near,total,smoothstep(pull,0,.45)),lift=smoothstep(pull,.45,1)
    // Lying loose, no thread is quite straight. Where it is held, and where it leaves, it is.
    const sway=.075*(1-tense)*(1-tense)*(1+.25*smoothstep(gone,0,1.2))
    let seg=1,pin=1
    for(let i=0;i<count;i++){
      const si=s[i]=i===count-1?total:i*step
      while(seg<m-1&&len[seg]<si)seg++
      while(pin<held&&len[mid[pin+1]]+len[mid[pin]]<2*si)pin++
      const x0=q[2*seg-2],z0=q[2*seg-1],tx=q[2*seg]-x0,tz=q[2*seg+1]-z0,tl=Math.hypot(tx,tz)||1,f=(si-len[seg-1])/tl,d=inside-si
      const knot=held?smoothstep(Math.abs(si-len[mid[pin]]),.4,2.4):1
      const off=sway*knot*smoothstep(si,reach*.5,reach+2)*smoothstep(d,0,2)*(Math.sin(d*.9+1.7)+.22*Math.sin(d*1.9+.4)+.8*Math.sin(d*.37))/tl
      x[i]=x0+tx*f-tz*off;z[i]=z0+tz*f+tx*off
    }
    // The floor is asked every quarter of a metre and what is built on it at every reading.
    // It is followed from the arch, so that under a gallery it stays on the storey it came in on.
    const last=count-1
    let level=this.sill
    for(let i=last;i>=0;i=i===last&&last%5?last-last%5:i-5)level=g[i]=s[i]>inside?level:this.walked(x[i],z[i],level)
    for(let i=0;i<count;i++){
      if(i%5&&i!==last){const p=i-i%5,o=Math.min(last,p+5);b[i]=g[p]+(g[o]-g[p])*(i-p)/(o-p)}else b[i]=g[i]
    }
    for(let i=0;i<count;i++)g[i]=s[i]>inside?this.sill:this.rest(x[i],z[i],b[i])
    // At rest it spans what a string would: from one nosing of a stair to the next, and from a kerb down to
    // the floor over most of a metre. Where it bears on an edge it bends; where it lands it eases.
    rough.fill(0,0,count)
    for(let i=1;i<last;i++)if(Math.abs(g[i-1]-2*g[i]+g[i+1])>.004)rough.fill(1,Math.max(0,i-bridge),Math.min(count,i+bridge+1))
    for(let i=0;i<count;i++){
      let best=g[i]
      // No span is longer than the bridge, so that a cord coming off a kerb is down by the end of one.
      if(rough[i])for(let p=Math.max(0,i-bridge+1);p<i;p+=2)for(let o=Math.min(last,p+bridge);o>i;o-=2){
        const v=g[p]+(g[o]-g[p])*(i-p)/(o-p)
        if(v>best)best=v
      }
      y[i]=best
    }
    for(let i=0;i<count;i++){
      b[i]=y[i]
      if(!rough[i])continue
      let sum=0,k=0
      for(let p=Math.max(0,i-ease);p<=Math.min(last,i+ease);p++,k++)sum+=y[p]
      if(sum/k>b[i])b[i]=sum/k
    }
    // Drawn tight: held at the body, at each corner no higher than a wall would hold it, and a hand above the sill in the dark of the arch.
    const high=a.y-b[0],far=.5,line=(si:number)=>clamp(lerp(high,far,si/total),.3,1)
    let from=0,at=Math.max(a.y,b[0])
    for(let k=1;k<=held+1;k++){
      const to=k>held?last:clamp(Math.round(len[mid[k]]/step),from+1,last),end=k>held?b[last]+far:b[to]+line(s[to])
      if(to<=from)continue
      this.tight(from,at,to,end,.1,y)
      // A heavy string is never quite a line: each run of it bellies a little.
      const run=s[to]-s[from],belly=Math.min(.3+.3*weight,run*run*(.0004+.0011*weight))
      for(let i=from;i<=to;i++){const t=(s[i]-s[from])/run;y[i]-=belly*4*t*(1-t)}
      from=to;at=end
      if(to===last)break
    }
    // What is in the air is one clean curve: slack, the fall from the body to where it lands; drawn, that curve
    // lifted toward the tight line. It comes down onto the floor as the floor is where it lands, lies on it only
    // where the floor comes up to meet it, and higher up never copies the kerb or the stair under it.
    const land=b[Math.min(last,Math.ceil(reach/step))],fall=a.y-land
    for(let i=0;i<count;i++){
      const t=1-s[i]/reach
      y[i]=t>0?Math.max(b[i],lerp(lerp(b[i],land,smoothstep(t,0,.35))+fall*t*t,y[i],lift)):b[i]
    }
    // The ribbon is rebuilt from as few of the readings as keep its shape: close together by the body and on a stair, far apart on open floor.
    const {line:ribbon,mark,bed,cast}=S
    let e=0,points=0
    const put=(i:number)=>{
      const o=points*6,j=Math.min(last,i+1),p=Math.max(0,i-1),tx=x[j]-x[p],tz=z[j]-z[p],tl=Math.hypot(tx,tz)||1,nx=-tz/tl,nz=tx/tl
      const up=Math.max(0,y[i]-b[i]),back=total-s[i]
      ribbon[o+6]=ribbon[o+9]=x[i];ribbon[o+7]=ribbon[o+10]=y[i];ribbon[o+8]=ribbon[o+11]=z[i]
      mark[o+1]=mark[o+4]=back
      mark[o+2]=mark[o+5]=smoothstep(up,.03,.22)
      // The light it throws: narrow and bright where it lies, wide and faint under where it hangs.
      const half=.21+.06*weight+.42*Math.min(1.3,up),shed=1/(1+(up/.3)**2)
      for(const side of [-1,1]){
        const k=o+(side>0?3:0),ex=x[i]+nx*half*side,ez=z[i]+nz*half*side
        bed[k]=ex;bed[k+2]=ez
        bed[k+1]=(s[i]>inside?this.sill:Math.min(this.ground(ex,ez,b[i]),b[i]+.12))-proud+.012
        cast[k+1]=back;cast[k+2]=shed
      }
      points++
    }
    put(0)
    for(let i=1;i<last&&points<most-1;i++){
      const o=i+1,run=s[o]-s[e]
      let keep=run>Math.min(.9,.1+.045*s[i])
      if(!keep){
        const slack=.004+Math.min(.016,.002*s[i])
        for(let k=e+1;k<o&&!keep;k++){
          const t=(s[k]-s[e])/run
          keep=Math.abs(y[k]-y[e]-(y[o]-y[e])*t)>slack||Math.abs(x[k]-x[e]-(x[o]-x[e])*t)>slack||Math.abs(z[k]-z[e]-(z[o]-z[e])*t)>slack
        }
      }
      if(keep){put(i);e=i}
    }
    put(last)
    // One more point off each end, for the direction the ribbon leaves in.
    for(let i=0;i<6;i++){
      ribbon[i]=2*ribbon[i+6]-ribbon[i+12]
      ribbon[points*6+6+i]=2*ribbon[points*6+i]-ribbon[points*6-6+i]
    }
    S.show(points)
    // Light at first and easily missed; by the end a rope.
    u.span.value=total
    u.girth.value=.024+.02*weight
    u.strand.value=.002+.002*weight
    u.glow.value=.8+.45*weight+.25*tense
    u.shine.value=.3+.12*weight
    u.pace.value=1.25-.4*weight
    u.hum.value=(.011+.007*weight)*smoothstep(tense,.55,1)
    // Let go, the light runs out of it toward the arch, and is gone in two seconds however long the cord.
    u.drain.value=free?(total+2)*Math.min(1,gone/1.85)**2.2:-1
    return points
  }
}
