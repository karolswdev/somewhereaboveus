import * as T from 'three'
import type {World} from '../world'
import {Relief} from './relief'
import type {Fading,Readings} from './route'
import {Strand,most} from './strand'

// How the cord lies. route.ts keeps where the visitor walked; thread.ts reads it every few centimetres and hangs
// the newest of it from the hip. Here each reading is given its height, as a light thread has it: on the floor
// where it was walked, bridging a stair from nosing to nosing and a kerb down to the floor; on the sill and in the
// dark of the arch; where it was carried through the air, there. Then the ribbon is written from as few of the
// readings as keep that shape.
const {smoothstep}=T.MathUtils
/** Readings along the cord: every five centimetres. */
export const fine=2200
/** How far a resting cord bridges, in metres to either side: a stair is spanned, a slope is followed. And how many
 * readings to either side it eases over. */
const bridge=1.2,ease=9
/** Clear of the inlays and discs let into some floors. */
const proud=.04
/** A turn at the foot of a step is carried at the height of the step, or the step's edge hides the tip of it from whoever
 * looks back from above, and the cord looks cut there. A turn: over 55 degrees within 0.35 m either side of a place, all of
 * it from 75 (`turned`). A step: an edge (not a slope) where the floor rises by up to 20 cm (nothing over 26), all of it
 * within 0.2 m and none beyond 0.48 (`beside`), looked for every 8 cm out in twelve directions. The turn comes down again
 * over 0.7 m of the cord on either side: over the 0.35 m first asked for, it is seen to have a foot. Nothing is carried in
 * the last quarter of a metre by the body, where the walk may double back a step as it is reeled in. Every part of it comes
 * and goes gradually, so that nothing jumps as a turn settles or is pushed aside. */
const reach=.35,turned=[55*Math.PI/180,75*Math.PI/180],beside=[.2,.48],probe=.08,edge=[.045,.065],tall=[.2,.26],easeDown=.7,loose=.25
const compass=Array.from({length:12},(_,k)=>[Math.cos(k*Math.PI/6),Math.sin(k*Math.PI/6)])

/** The newest stretch of the cord, hung from the hip (thread.ts Tether), body first. */
export type Hung={x:Float32Array,y:Float32Array,z:Float32Array,d:Float32Array,hang:Float32Array,key:Float32Array,n:number}

export class Drape{
  readonly strand=new Strand()
  /** The readings: thread.ts fills the plan (route.ts `sample`), `heights` the rest. */
  readonly r:Readings={x:new Float32Array(fine),z:new Float32Array(fine),lv:new Float32Array(fine),yr:new Float32Array(fine),
    kd:new Uint8Array(fine),key:new Float32Array(fine)}
  /** Metres along the readings from the first, and where the cord is at each. */
  readonly s=new Float32Array(fine)
  readonly y=new Float32Array(fine)
  /** How far off what it rests on each reading is. */
  readonly up=new Float32Array(fine)
  private w?:World
  private relief?:Relief
  private waters:number[][]=[]
  private sill=0
  private g=new Float32Array(fine);private b=new Float32Array(fine)
  private q=new Float32Array(fine)
  private rough=new Uint8Array(fine)
  private asked=new Uint8Array(fine)
  // Which way it is going at each reading, unwound; how far each is to be raised, for a step beside it (NaN: not asked); and
  // how much is added to each.
  private way=new Float32Array(fine)
  private rise=new Float32Array(fine)
  private add=new Float32Array(fine)
  // What the floor was asked last time, so that the part of the walk that has not moved is not asked again.
  private was={x:new Float32Array(fine),z:new Float32Array(fine),lv:new Float32Array(fine),kd:new Uint8Array(fine),key:new Float32Array(fine),
    g:new Float32Array(fine),b:new Float32Array(fine),rise:new Float32Array(fine),asked:new Uint8Array(fine),n:0}
  /** `sill`: the floor of the arch the cord leaves by. */
  attach(w:World,r:T.WebGLRenderer,sill:number){
    this.w=w;this.sill=sill+proud;this.was.n=0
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
    w.scene.add(this.strand.cord)
  }
  detach(){this.w=this.relief=undefined;this.was.n=0;this.strand.cord.removeFromParent()}
  get sillY(){return this.sill}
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
  /** Give `count` readings their heights, and their distances along from the first. */
  heights(count:number){
    const {r,s,g,b,y,up,rough}=this,{x,z,lv,yr,kd}=r,last=count-1
    if(count<1)return
    // The floor is asked every quarter of a metre, and what is built on it at every reading; but where the walk
    // has not moved since the last time (most of it), what was found then is kept.
    const was=this.was,{key}=r
    let off=-1
    if(was.n){
      let lo=0,hi=was.n-1
      while(lo<hi){const m=(lo+hi)>>1;if(was.key[m]<key[0])lo=m+1;else hi=m}
      if(was.key[lo]===key[0])off=lo
    }
    const same=(i:number)=>{const j=i+off;return off>=0&&j<was.n&&was.x[j]===x[i]&&was.z[j]===z[i]&&was.lv[j]===lv[i]&&was.kd[j]===kd[i]}
    const asked=this.asked
    asked.fill(0,0,count)
    for(let i=0;i<count;i=i===last||i+5<=last?i+5:last){
      // Only a height that was asked of the floor last time is taken again as one (not one filled in between).
      b[i]=same(i)&&was.asked[i+off]?was.b[i+off]:kd[i]===2?this.sill-proud:this.walked(x[i],z[i],lv[i])
      asked[i]=1
    }
    for(let i=0;i<count;i++){
      if(i%5&&i!==last){const p=i-i%5,o=Math.min(last,p+5);b[i]=b[p]+(b[o]-b[p])*(i-p)/(o-p)}
      g[i]=same(i)&&was.b[i+off]===b[i]?was.g[i+off]:kd[i]===2?this.sill:this.rest(x[i],z[i],b[i])
    }
    const rose=this.rise
    for(let i=0;i<count;i++)rose[i]=same(i)&&Math.abs(was.g[i+off]-g[i])<.005&&Math.abs(was.b[i+off]-b[i])<.005?was.rise[i+off]:NaN
    was.x.set(x.subarray(0,count));was.z.set(z.subarray(0,count));was.lv.set(lv.subarray(0,count));was.kd.set(kd.subarray(0,count))
    was.key.set(key.subarray(0,count));was.g.set(g.subarray(0,count));was.b.set(b.subarray(0,count));was.asked.set(asked.subarray(0,count));was.n=count
    // At rest it spans what a thread would: from one nosing of a stair to the next, and from a kerb down to the
    // floor over most of a metre. Where it bears on an edge it bends; where it lands it eases.
    // (Measured along the floor: in a turn round the readings lie closer.)
    const q=this.q;q[0]=0
    for(let i=1;i<count;i++)q[i]=q[i-1]+Math.hypot(x[i]-x[i-1],z[i]-z[i-1])
    rough.fill(0,0,count)
    for(let i=1;i<last;i++)if(!kd[i]&&Math.abs(g[i-1]-2*g[i]+g[i+1])>.004){let a=i,b=i;while(a>0&&q[i]-q[a-1]<=bridge)a--;while(b<last&&q[b+1]-q[i]<=bridge)b++;rough.fill(1,a,b+1)}
    for(let i=0;i<count;i++){
      let best=g[i]
      if(rough[i])for(let p=i-1;p>=0&&q[i]-q[p]<bridge;p-=2)for(let o=i+1;o<=last&&q[o]-q[p]<=bridge;o+=2){
        const v=g[p]+(g[o]-g[p])*(q[i]-q[p])/(q[o]-q[p]||1)
        if(v>best)best=v
      }
      b[i]=best
    }
    for(let i=0;i<count;i++){
      let v=b[i]
      if(rough[i]){
        let sum=0,k=0
        for(let p=Math.max(0,i-ease);p<=Math.min(last,i+ease);p++,k++)sum+=b[p]
        if(sum/k>v)v=sum/k
      }
      // Carried through the air, it is where it was carried, and never under the floor.
      if(kd[i]===1)v=Math.max(g[i],yr[i])
      y[i]=v;up[i]=v-g[i]
    }
    this.turns(count)
    was.rise.set(rose.subarray(0,count))
    // Metres along it, up and down as well as across: a flight straight up is as long as it is high.
    s[0]=0
    for(let i=1;i<count;i++)s[i]=s[i-1]+Math.hypot(x[i]-x[i-1],y[i]-y[i-1],z[i]-z[i-1])
  }
  // Every turn beside a step, carried at the step's height (see `turned`). After everything else has its height; it only
  // ever raises.
  private turns(count:number){
    const {r:{x,z,lv,kd},q,y,g,up,way,rise,add}=this,last=count-1
    let end=last
    while(end>0&&q[last]-q[end]<loose)end--
    if(end<2)return
    // way[i]: the way it goes on from reading i (it is taken to be that half way to the next, and to turn evenly between).
    let h=0,was=NaN
    for(let i=0;i<=end;i++){
      const dx=x[i+1]-x[i],dz=z[i+1]-z[i]
      if(Math.abs(dx)+Math.abs(dz)>1e-3){const a=Math.atan2(dz,dx);if(was===was)h+=Math.atan2(Math.sin(a-was),Math.cos(a-was));was=a}
      way[i]=h
    }
    let from=count,to=-1
    const mid=(i:number)=>(q[i]+q[i+1])/2
    // The way it goes `at` metres along, between the halves a and a+1.
    const goes=(a:number,at:number)=>{const m=mid(a),n=a<end?mid(a+1):m;return a<end&&n>m?way[a]+(way[a+1]-way[a])*Math.min(1,Math.max(0,(at-m)/(n-m))):way[a]}
    for(let k=0,a=0,b=0;k<=end;k++){
      const back=q[k]-reach,on=q[k]+reach
      while(a<end&&mid(a+1)<=back)a++
      while(b<end&&mid(b+1)<=on)b++
      const turn=Math.abs(goes(b,on)-goes(a,back))
      if(turn<=turned[0]||kd[k])continue
      if(rise[k]!==rise[k])rise[k]=this.step(x[k],z[k],lv[k],g[k])
      const lift=rise[k]*smoothstep(turn,turned[0],turned[1])*smoothstep(q[last]-q[k],loose,2*loose+reach)
      if(lift<.002)continue
      let i=k,j=k
      while(i>0&&q[k]-q[i-1]<easeDown)i--
      while(j<last&&q[j+1]-q[k]<easeDown)j++
      if(to<0){from=i;add.fill(0,i,count)}
      to=Math.max(to,j)
      for(let o=i;o<=j;o++){const v=(g[k]+lift-y[o])*(1-smoothstep(Math.abs(q[o]-q[k]),0,easeDown));if(v>add[o])add[o]=v}
    }
    for(let o=from;o<=to;o++)if(add[o]>0&&!kd[o]){y[o]+=add[o]*smoothstep(q[last]-q[o],loose,3*loose);up[o]=y[o]-g[o]}
  }
  // How far above where the cord lies at this place (`y`) the edge of a step beside it is, by how near it is: 0 if there is none.
  private step(x:number,z:number,lv:number,y:number){
    const at=(c:number,s:number,d:number)=>this.rest(x+c*d,z+s*d,this.walked(x+c*d,z+s*d,lv))
    let most=0
    for(const [c,s] of compass){
      // An edge: it rises by more here than just before and just after (a slope goes on rising).
      let low=y,before=0,top=at(c,s,probe)
      for(let d=probe;d<=beside[1]+1e-6;d+=probe){
        const next=at(c,s,d+probe),rises=top-low,sheer=rises-Math.max(0,before,next-top),high=top-y
        if(sheer>edge[0]&&high<tall[1]){
          // How far off its edge is, to a centimetre.
          let a=d-probe,b=d
          for(let k=0;k<3;k++){const m=(a+b)/2;if(at(c,s,m)-low>rises/2)b=m;else a=m}
          most=Math.max(most,high*smoothstep(sheer,edge[0],edge[1])*(1-smoothstep(high,tall[0],tall[1]))*(1-smoothstep((a+b)/2,beside[0],beside[1])))
        }
        low=top;before=rises;top=next
      }
    }
    return most
  }
  /** How high the cord was last drawn at the place on the walk with this key (metres from the tail), if it was. */
  drawn(at:number){
    const n=this.was.n,{r}=this,key=Math.fround(at)
    if(!n||key<r.key[0]||key>r.key[n-1])return
    let lo=0,hi=n-1
    while(lo<hi){const m=(lo+hi)>>1;if(r.key[m]<key)lo=m+1;else hi=m}
    return this.y[lo]
  }
  /** Rebuild the ribbon: the hung stretch `h` (body first), then the readings from `to` back to `from` (`d0`: metres
   * along the cord from the body at reading `to`), then whatever is fading, each run apart from the last.
   * `gone`: seconds since it was let go (-1: held), for the light running out of it. */
  write(h:Hung,to:number,from:number,d0:number,fading:Fading[],
    weight:number,gone:number){
    const S=this.strand,u=S.u,{line,mark,info}=S,{s,y,up}=this,{x,z,key,kd}=this.r
    let points=0
    const put=(px:number,py:number,pz:number,d:number,hang:number,k:number,lit:number,pin:number)=>{
      if(points>=most)return
      const o=points*6
      line[o+6]=line[o+9]=px;line[o+7]=line[o+10]=py;line[o+8]=line[o+11]=pz
      mark[o+1]=mark[o+4]=d;mark[o+2]=mark[o+5]=hang
      info[o]=info[o+3]=k;info[o+1]=info[o+4]=lit;info[o+2]=info[o+5]=pin
      points++
    }
    const hang=(v:number)=>smoothstep(v,.03,.22)
    // The hung stretch, curved between its points (a Catmull-Rom through them, two more between each two), so that a
    // chain of a few links reads as a thread where it bends: a loop in somebody's hands, a turn close to the body.
    const cr=(p0:number,p1:number,p2:number,p3:number,t:number)=>.5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t)
    for(let i=0;i<h.n;i++){
      put(h.x[i],h.y[i],h.z[i],h.d[i],hang(h.hang[i]),h.key[i],1,1)
      if(i===h.n-1)break
      const a=Math.max(0,i-1),b=i+1,c=Math.min(h.n-1,i+2)
      for(let k=1;k<3;k++){
        const t=k/3
        // (Never lower than the lower of the two it lies between: the curve does not dip through the floor.)
        put(cr(h.x[a],h.x[i],h.x[b],h.x[c],t),Math.max(Math.min(h.y[i],h.y[b]),cr(h.y[a],h.y[i],h.y[b],h.y[c],t)),cr(h.z[a],h.z[i],h.z[b],h.z[c],t),
          h.d[i]+(h.d[b]-h.d[i])*t,hang(h.hang[i]+(h.hang[b]-h.hang[i])*t),h.key[i]+(h.key[b]-h.key[i])*t,1,1)
      }
    }
    // The readings that keep the shape: close together where it bends or climbs, far apart on open floor.
    let e=to,total=d0
    const at=(i:number)=>d0+s[to]-s[i]
    for(let i=to-1;i>from&&points<most-40;i--){
      const o=i-1,run=s[e]-s[o]
      if(run<1e-6)continue
      // Short of points (a long, winding walk), it is kept coarser the fewer are left, rather than cut short.
      const spare=Math.max(1,(points-(most-160))/30)
      let keep=run>Math.min(.9*spare,(.1+.045*at(i))*spare)||kd[i]!==kd[e]
      if(!keep){
        // Nor does it turn by more than a few degrees between two of them: a rounded turn seen from a step or two away
        // shows its facets otherwise. (Further off, where a degree is less than a pixel, more.)
        const fx=x[e-1]-x[e],fz=z[e-1]-z[e],gx=x[o]-x[e],gz=z[o]-z[e],fl=Math.hypot(fx,fz),gl=Math.hypot(gx,gz)
        keep=fl>1e-4&&gl>1e-4&&(fx*gx+fz*gz)/(fl*gl)<1-.5*(Math.min(1.2,(3+Math.max(0,at(i)-6)*.6)*spare*Math.PI/180))**2
      }
      if(!keep){
        const slack=(.004+Math.min(.016,.002*at(i)))*spare
        for(let k=e-1;k>o&&!keep;k--){
          const t=(s[e]-s[k])/run
          keep=Math.abs(y[k]-y[e]-(y[o]-y[e])*t)>slack||Math.abs(x[k]-x[e]-(x[o]-x[e])*t)>slack||Math.abs(z[k]-z[e]-(z[o]-z[e])*t)>slack
        }
      }
      if(keep){put(x[i],y[i],z[i],at(i),hang(up[i]),key[i],1,kd[i]===2?0:1);e=i}
    }
    if(from<to){put(x[from],y[from],z[from],at(from),hang(up[from]),key[from],1,kd[from]===2?0:1);total=at(from)}
    else if(h.n)total=h.d[h.n-1]
    // A loop let go lies where it lay and goes dark; it is drawn apart from the cord, with nothing between: each run
    // ends on an unlit copy of its last point.
    for(const f of fading){
      if(points+f.n+3>=most||!points)break
      // Each of it as far along as it was, so that what was too far to be lit stays dark while it fades.
      const lit=Math.max(0,f.left/f.span),o=(points-1)*6+6,d=(i:number)=>Math.max(.7,Math.min(f.d[i],total-1.3))
      put(line[o],line[o+1],line[o+2],mark[o-6+1],0,info[o-6],0,1)
      put(f.x[0],f.y[0],f.z[0],d(0),0,f.key[0],0,1)
      for(let i=0;i<f.n;i++)put(f.x[i],f.y[i],f.z[i],d(i),0,f.key[i],lit,1)
      put(f.x[f.n-1],f.y[f.n-1],f.z[f.n-1],d(f.n-1),0,f.key[f.n-1],0,1)
    }
    // One more point off each end, for the direction the ribbon leaves in.
    for(let i=0;i<6;i++){
      line[i]=2*line[i+6]-line[i+12]
      line[points*6+6+i]=2*line[points*6+i]-line[points*6-6+i]
    }
    S.show(points)
    u.span.value=total
    u.heft.value=weight
    // Let go, the light runs out of it toward the arch, and is gone in two seconds however long the cord.
    u.drain.value=gone>=0?(total+2)*Math.min(1,gone/1.85)**2.2:-1
    return points
  }
}
