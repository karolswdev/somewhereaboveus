import * as T from 'three'

// THE SMALL ONE'S CLOTH, MOVING. A coarse stand-in for each free piece of it (the robe's skirts, the lace shawl, the
// hood's lace fringe), a few hundred points in all, worked out from whatever the model is: its vertices are gathered
// into cells, each cell is one point, cells the mesh joins are joined, and where the cloth does not move (the `flow`
// weights, 0 at the neck) the points are pinned. Each point is pulled back to where the model put it (the drape is
// the model's), so the simulation only adds what motion does to it: it is carried in the body's own frame and the
// body's going, stopping, turning, bobbing and the hood's dipping are fed in as the world it lags behind; air drags
// on it against a slow wind that travels through; joined points hold their distance, so a tug at the throat travels
// out to the edge. The lace is all air and little weight, slow to settle; the velvet is heavier and settles soon.
// Each render vertex follows its nearest points (weights fixed at load) through a small float texture the cloth
// shaders read. Plain arithmetic per frame, nothing allocated, so analysis/qa/cord/cloth can run it without a picture.

export type Part='robe'|'shawl'|'hood'
const parts:Part[]=['robe','shawl','hood']
/** How each piece is cut and how it moves. `cell` m (grown until no more than `budget` free points), `pin` the flow
 * below which a point is held, `w` rad/s its pull back to its drape, `damp` /s its linear drag, `drag` /m its drag
 * against the air (quadratic), `inertia` how much of the world it keeps when the body moves under it (1: all),
 * `grav` how much it hangs anew when the body tilts, `stiff`/`bend` how hard joined / twice-joined points keep their
 * distance (never longer; shorter only down to `give` of it, as cloth gathers), `reach` m the most it is ever moved from its drape, `wind` how much the air moves it. */
const specs:Record<Part,{cell:number,budget:number,pin:number,w:number,damp:number,drag:number,inertia:number,grav:number,stiff:number,bend:number,give:number,reach:number,wind:number}>={
  robe:{cell:.065,budget:200,pin:.035,w:6.2,damp:5.5,drag:1.2,inertia:1,grav:.35,stiff:.9,bend:.3,give:1,reach:.12,wind:.5},
  shawl:{cell:.05,budget:240,pin:.03,w:2.7,damp:.9,drag:4,inertia:.7,grav:.45,stiff:.55,bend:.08,give:1,reach:.26,wind:1},
  hood:{cell:.034,budget:120,pin:.03,w:3.4,damp:1.1,drag:3,inertia:.85,grav:.45,stiff:.5,bend:.08,give:.8,reach:.13,wind:.8},
}
/** The texture the shaders read the cloth from: one texel a point for its offset (the first `rows` rows), and one
 * for how its surface has turned (a quaternion, the next `rows`). */
export const W=64,rows=16,most=W*rows,H=rows*2

/** The cloth's stand-in, worked out once per model and shared by every small one that wears it. */
export interface Rig{
  n:number
  rest:Float32Array;held:Uint8Array;part:Uint8Array;k:Float32Array;reach:Float32Array;flow:Float32Array
  /** Joined pairs, nearest the pins first, with their rest lengths and how hard they keep them. */
  links:Uint16Array;len:Float32Array;stiff:Float32Array;give:Float32Array;direct:number
  /** The robe's girth (its rest surface, max distance from its axis) on rings up its height, and how far inside it
   * each point may go (robe: a fraction of it; lace: as deep as it lay at rest). */
  girth:{cx:number,cz:number,y0:number,y1:number,ny:number,na:number,r:Float32Array};inner:Float32Array;slack:Float32Array
  /** Each point's own: how much of the world it keeps, its linear and air drag, how it hangs, how the wind takes it. */
  keep:Float32Array;damp:Float32Array;drag:Float32Array;grav:Float32Array;wind:Float32Array
  /** Each link's share for each end (0 for a held end), its stiffness divided by their sum. */
  wa:Float32Array;wb:Float32Array
  /** Two pairs of neighbours each point's surface is read across (-1: none; it does not turn), the second's sign
   * against the first, and the surface's way at rest (unit). */
  across:Int16Array;sign:Float32Array;normal:Float32Array
  /** Which points belong to which piece: [start, end). */
  span:Record<Part,[number,number]>
}

const smooth=(x:number,a:number,b:number)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}

/** Work out the stand-in from the model's cloth: each geometry, with its `flow` set, and which piece it is (anything
 * else is left out and does not move); `neck` m, where the hood's frame sits on the robe's. Writes `clothIdx`/`clothW` (vec4) onto every geometry given. */
export function rig(meshes:{part:Part|'',geometry:T.BufferGeometry}[],neck=.86):Rig{
  const rest:number[]=[],held:number[]=[],part:number[]=[],flows:number[]=[],linkA:number[]=[],linkB:number[]=[],stiff:number[]=[],give:number[]=[],bendA:number[]=[],bendB:number[]=[],bendK:number[]=[],bendG:number[]=[]
  const span={} as Record<Part,[number,number]>,across:number[]=[],sign:number[]=[],normal:number[]=[]
  // The robe's girth first: the shawl and the hood's fringe never sink into it.
  const ny=20,na=24,gr=new Float32Array(ny*na)
  let cx=0,cz=0,y0=0,y1=1
  {
    const robe=meshes.filter(m=>m.part==='robe').map(m=>m.geometry.getAttribute('position'))
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;y0=Infinity;y1=-Infinity
    for(const p of robe)for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z0=Math.min(z0,z);z1=Math.max(z1,z)}
    if(!robe.length){x0=x1=z0=z1=0;y0=0;y1=1}
    cx=(x0+x1)/2;cz=(z0+z1)/2
    for(const p of robe)for(let i=0;i<p.count;i++){
      const dx=p.getX(i)-cx,dz=p.getZ(i)-cz,iy=Math.min(ny-1,Math.floor((p.getY(i)-y0)/(y1-y0+1e-6)*ny)),ia=Math.floor((Math.atan2(dz,dx)/Math.PI*.5+.5)*na)%na
      gr[iy*na+ia]=Math.max(gr[iy*na+ia],Math.hypot(dx,dz))
    }
    // Rings the model leaves empty take their neighbours'.
    for(let pass=0;pass<na;pass++)for(let iy=0;iy<ny;iy++)for(let ia=0;ia<na;ia++)if(!gr[iy*na+ia]){
      const a=gr[iy*na+(ia+1)%na],b=gr[iy*na+(ia+na-1)%na];gr[iy*na+ia]=Math.max(a,b)*.999
    }
  }
  const girth={cx,cz,y0,y1,ny,na,r:gr}
  for(const name of parts){
    const s=specs[name],mine=meshes.filter(m=>m.part===name),start=rest.length/3
    const geo=mine.map(m=>({pos:m.geometry.getAttribute('position'),flow:m.geometry.getAttribute('flow') as T.BufferAttribute|undefined,index:m.geometry.index}))
    // Cells: grown until the free ones are few enough.
    let size=s.cell,cells=new Map<number,number>(),of:Int32Array[]=[],sum:number[]=[]
    for(let tries=0;tries<14;tries++,size*=1.18){
      cells=new Map();of=[];sum=[]
      for(const g of geo){
        const at=new Int32Array(g.pos.count)
        for(let i=0;i<g.pos.count;i++){
          const key=(Math.floor(g.pos.getX(i)/size)+512)+(Math.floor(g.pos.getY(i)/size)+512)*1024+(Math.floor(g.pos.getZ(i)/size)+512)*1048576
          let c=cells.get(key);if(c===undefined){c=cells.size;cells.set(key,c);sum.push(0,0,0,0,0)}
          at[i]=c;sum[c*5]+=g.pos.getX(i);sum[c*5+1]+=g.pos.getY(i);sum[c*5+2]+=g.pos.getZ(i);sum[c*5+3]+=g.flow?g.flow.getX(i):0;sum[c*5+4]++
        }
        of.push(at)
      }
      let free=0;for(let c=0;c<cells.size;c++)if(sum[c*5+3]/sum[c*5+4]>=s.pin)free++
      if(free<=s.budget)break
    }
    const nc=cells.size,mean=(c:number,k:number)=>sum[c*5+k]/sum[c*5+4],isFree=(c:number)=>mean(c,3)>=s.pin
    // Joined where the mesh joins them.
    const near:Set<number>[]=Array.from({length:nc},()=>new Set())
    geo.forEach((g,gi)=>{
      const at=of[gi],tri=g.index?g.index.count:g.pos.count,id=(k:number)=>g.index?g.index.getX(k):k
      for(let k=0;k+2<tri;k+=3)for(let e=0;e<3;e++){
        const a=at[id(k+e)],b=at[id(k+(e+1)%3)]
        if(a!==b){near[a].add(b);near[b].add(a)}
      }
    })
    // Keep the free cells and the held ones they hang from.
    const keep=new Int32Array(nc).fill(-1),order:number[]=[]
    for(let c=0;c<nc;c++)if(isFree(c)||[...near[c]].some(isFree)){keep[c]=start+order.length;order.push(c)}
    if(start+order.length>most)throw new Error('cloth: too many points')
    for(const c of order){rest.push(mean(c,0),mean(c,1),mean(c,2));held.push(isFree(c)?0:1);part.push(parts.indexOf(name));flows.push(mean(c,3))}
    // Its surface's way, read across the two most nearly square pairs of its neighbours.
    for(const c of order){
      const i=keep[c],P=i*3,nb=[...near[c]].filter(d=>keep[d]>=0).map(d=>keep[d]),pairs:[number,number,number,number,number,number][]=[]
      for(let a=0;a<nb.length;a++)for(let b=a+1;b<nb.length;b++){
        const A=nb[a]*3,B=nb[b]*3,ax=rest[A]-rest[P],ay=rest[A+1]-rest[P+1],az=rest[A+2]-rest[P+2],bx=rest[B]-rest[P],by=rest[B+1]-rest[P+1],bz=rest[B+2]-rest[P+2]
        const cx=ay*bz-az*by,cy=az*bx-ax*bz,cz=ax*by-ay*bx,l=Math.hypot(cx,cy,cz),q=l/(Math.hypot(ax,ay,az)*Math.hypot(bx,by,bz)+1e-12)
        if(q>.3)pairs.push([q,nb[a],nb[b],cx/l,cy/l,cz/l])
      }
      pairs.sort((x,y)=>y[0]-x[0])
      if(!pairs.length||!isFree(c)&&![...near[c]].some(isFree)){across.push(-1,-1,-1,-1);sign.push(0);normal.push(0,1,0);continue}
      const [,a1,b1,nx,ny,nz]=pairs[0],second=pairs.find(x=>x[1]!==a1||x[2]!==b1)??pairs[0],sg=Math.sign(second[3]*nx+second[4]*ny+second[5]*nz)||1
      const mx=nx+sg*second[3],my=ny+sg*second[4],mz=nz+sg*second[5],ml=Math.hypot(mx,my,mz)||1
      across.push(a1,b1,second[1],second[2]);sign.push(sg);normal.push(mx/ml,my/ml,mz/ml)
    }
    // Nearest the pins first, so a tug at the throat is passed outward within one sweep.
    const depth=new Map<number,number>(),queue:number[]=[]
    for(const c of order)if(!isFree(c)){depth.set(c,0);queue.push(c)}
    for(let q=0;q<queue.length;q++)for(const d of near[queue[q]])if(keep[d]>=0&&!depth.has(d)){depth.set(d,depth.get(queue[q])!+1);queue.push(d)}
    const pairs:[number,number,number,number][]=[],bends:[number,number,number,number][]=[]
    for(const c of order)for(const d of near[c])if(c<d&&keep[d]>=0&&(isFree(c)||isFree(d)))pairs.push([keep[c],keep[d],Math.min(depth.get(c)??99,depth.get(d)??99),s.stiff])
    // And, more softly, twice joined: it bends rather than creases.
    for(const c of order){
      if(!isFree(c))continue
      let added=0
      for(const d of near[c])for(const e of near[d]){
        if(added>=2||e===c||keep[e]<0||near[c].has(e)||c>e&&isFree(e))continue
        bends.push([keep[c],keep[e],depth.get(c)??99,s.bend]);added++
      }
    }
    pairs.sort((a,b)=>a[2]-b[2]);bends.sort((a,b)=>a[2]-b[2])
    for(const [a,b,,k] of pairs){linkA.push(a);linkB.push(b);stiff.push(k);give.push(s.give)}
    for(const [a,b,,k] of bends){bendA.push(a);bendB.push(b);bendK.push(k);bendG.push(s.give)}
    // Each vertex follows its own cell's point and the nearest of those joined to it; none where it does not move.
    geo.forEach((g,gi)=>{
      const n=g.pos.count,idx=new Float32Array(n*4),wt=new Float32Array(n*4),at=of[gi],pick:[number,number][]=[]
      for(let i=0;i<n;i++){
        const c=at[i],f=g.flow?g.flow.getX(i):0,x=g.pos.getX(i),y=g.pos.getY(i),z=g.pos.getZ(i)
        if(keep[c]<0)continue
        pick.length=0
        for(const d of [c,...near[c]])if(keep[d]>=0){const p=keep[d]*3;pick.push([keep[d],Math.hypot(rest[p]-x,rest[p+1]-y,rest[p+2]-z)])}
        pick.sort((a,b)=>a[1]-b[1])
        let total=0
        for(let k=0;k<Math.min(4,pick.length);k++){const w=1/(pick[k][1]+size*.25)**2;idx[i*4+k]=pick[k][0];wt[i*4+k]=w;total+=w}
        const fade=smooth(f,0,2*s.pin)
        for(let k=0;k<4;k++)wt[i*4+k]*=fade/total
      }
      mine[gi].geometry.setAttribute('clothIdx',new T.BufferAttribute(idx,4))
      mine[gi].geometry.setAttribute('clothW',new T.BufferAttribute(wt,4))
    })
    span[name]=[start,rest.length/3]
  }
  // Joined first (passed through twice a step), twice joined after (once).
  const direct=linkA.length;linkA.push(...bendA);linkB.push(...bendB);stiff.push(...bendK);give.push(...bendG)
  // Whatever is not cloth does not move.
  for(const m of meshes)if(!m.part){const n=m.geometry.getAttribute('position').count;m.geometry.setAttribute('clothIdx',new T.BufferAttribute(new Float32Array(n*4),4));m.geometry.setAttribute('clothW',new T.BufferAttribute(new Float32Array(n*4),4))}
  const n=rest.length/3,k=new Float32Array(n),reach=new Float32Array(n),inner=new Float32Array(n),slack=new Float32Array(n)
  const len=new Float32Array(linkA.length),links=new Uint16Array(linkA.length*2)
  for(let i=0;i<linkA.length;i++){
    const a=linkA[i],b=linkB[i];links[i*2]=a;links[i*2+1]=b
    len[i]=Math.hypot(rest[a*3]-rest[b*3],rest[a*3+1]-rest[b*3+1],rest[a*3+2]-rest[b*3+2])
  }
  const r=new Float32Array(rest),keep=new Float32Array(n),damp=new Float32Array(n),drag=new Float32Array(n),grav=new Float32Array(n),wind=new Float32Array(n)
  const wa=new Float32Array(linkA.length),wb=new Float32Array(linkA.length)
  for(let i=0;i<linkA.length;i++){const a=held[linkA[i]]?0:1,b=held[linkB[i]]?0:1;wa[i]=a*stiff[i]/Math.max(1,a+b);wb[i]=b*stiff[i]/Math.max(1,a+b)}
  for(let i=0;i<n;i++){
    const s=specs[parts[part[i]]]
    keep[i]=s.inertia;damp[i]=s.damp;drag[i]=s.drag;grav[i]=s.grav;wind[i]=s.wind
    k[i]=s.w*s.w;reach[i]=s.reach*Math.min(1,.3+flows[i])
    // The robe's own hem keeps out of the middle of it; the lace keeps outside it, as far in as it was made.
    if(parts[part[i]]==='robe'){inner[i]=.55;slack[i]=0}
    else{
      const y=r[i*3+1]+(parts[part[i]]==='hood'?neck:0)
      // The hood's fall about the chin and throat is held close by its neighbours: only what lies over the shoulders
      // and chest is kept out (a point held both ways at once only shivers).
      inner[i]=parts[part[i]]==='hood'&&Math.hypot(r[i*3]-cx,r[i*3+2]-cz)<.11?0:1;slack[i]=Math.min(0,Math.hypot(r[i*3]-cx,r[i*3+2]-cz)-girthAt(girth,r[i*3]-cx,y,r[i*3+2]-cz))-.004
    }
  }
  return {n,rest:r,held:new Uint8Array(held),part:new Uint8Array(part),k,reach,flow:new Float32Array(flows),links,len,stiff:new Float32Array(stiff),girth,inner,slack,span,direct,give:new Float32Array(give),across:new Int16Array(across),sign:new Float32Array(sign),normal:new Float32Array(normal),keep,damp,drag,grav,wind,wa,wb}
}
function girthAt(g:Rig['girth'],dx:number,y:number,dz:number){
  if(y<g.y0||y>g.y1)return 0
  const fy=Math.min(g.ny-1.001,Math.max(0,(y-g.y0)/(g.y1-g.y0)*g.ny-.5)),fa=(Math.atan2(dz,dx)/Math.PI*.5+.5)*g.na-.5
  const iy=Math.floor(fy),ty=fy-iy,a0=Math.floor(fa),ta=fa-a0,ia=(a0+g.na)%g.na,ib=(a0+1+g.na)%g.na,r=g.r,na=g.na
  return (r[iy*na+ia]*(1-ta)+r[iy*na+ib]*ta)*(1-ty)+(r[(iy+1)*na+ia]*(1-ta)+r[(iy+1)*na+ib]*ta)*ty
}

/** A point of `arr` at `o`, carried a substep's worth by the frame's move `sub` (from `f`), by its own `keep` of it. */
function carry(arr:Float32Array,o:number,sub:Float32Array,f:number,keeps:Float32Array,i:number){
  const keep=keeps[i],X=arr[o],Y=arr[o+1],Z=arr[o+2]
  arr[o]+=keep*(sub[f]*X+sub[f+1]*Y+sub[f+2]*Z+sub[f+9]-X)
  arr[o+1]+=keep*(sub[f+3]*X+sub[f+4]*Y+sub[f+5]*Z+sub[f+10]-Y)
  arr[o+2]+=keep*(sub[f+6]*X+sub[f+7]*Y+sub[f+8]*Z+sub[f+11]-Z)
}
/** The most a point's surface turns (rad), as the cosine and sine of half of it. */
const tilt=.7,tiltW=Math.cos(tilt/2),tiltS=Math.sin(tilt/2)
/** The last cross product (Cloth.cross): in an array, so that a few hundred a frame make no garbage. */
const cr=new Float64Array(3)
const v=new T.Vector3(),q=new T.Quaternion(),sq=new T.Quaternion(),q2=new T.Quaternion(),sc=new T.Vector3(),one=new T.Quaternion(),m3=new T.Matrix3(),m4=new T.Matrix4()

/** One small one's cloth in motion. Call `step` every frame once its body and hood are posed. */
export class Cloth{
  readonly texture:T.DataTexture
  private data=new Float32Array(W*H*4)
  rig?:Rig
  private x=new Float32Array(0);private p=new Float32Array(0);private was=new Float32Array(0);private x0=new Float32Array(0);private frame=1/60;private gust=new Float32Array(0)
  /** The body's (0) and the hood's (1) place and turn in the world last frame, and now. */
  private at=[new T.Vector3(),new T.Vector3()];private turn=[new T.Quaternion(),new T.Quaternion()]
  private now=[new T.Vector3(),new T.Vector3()];private turned=[new T.Quaternion(),new T.Quaternion()]
  private sub=new Float32Array(24);private fall=new Float32Array(6);private air=new Float32Array(6);private hold=new Float32Array(12)
  private fresh=true
  /** Steps taken, and the time the last one took (ms): for the checks. */
  stats={steps:0,ms:0,resets:0}
  /** The air moving through the room (m/s, world): its own slow drift, plus whatever the room adds. */
  wind=1
  constructor(){
    this.still()
    this.texture=new T.DataTexture(this.data,W,H,T.RGBAFormat,T.FloatType)
    this.texture.minFilter=this.texture.magFilter=T.NearestFilter;this.texture.needsUpdate=true
  }
  bind(rig:Rig){this.rig=rig;this.x=new Float32Array(rig.rest);this.p=new Float32Array(rig.rest);this.was=new Float32Array(rig.rest);this.x0=new Float32Array(rig.rest);this.gust=new Float32Array(rig.n);this.fresh=true}
  /** Everything back on its drape, still: after it has been put somewhere new, or after a long gap. */
  /** No offsets, no turns. */
  private still(){this.data.fill(0);for(let i=0;i<most;i++)this.data[(most+i)*4+3]=1}
  reset(){if(!this.rig||this.fresh)return;this.x.set(this.rig.rest);this.p.set(this.rig.rest);this.was.set(this.rig.rest);this.x0.set(this.rig.rest);this.still();this.texture.needsUpdate=true;this.fresh=true;this.stats.resets++}
  /** One frame. `body`: the robe's world matrix (the model's frame, in metres); `head`: the hood's, on the robe;
   * `stir` 0..1 a rush of air; `t` s. */
  step(dt:number,body:T.Matrix4,head:T.Matrix4,stir=0,t=0){
    const r=this.rig;if(!r||!(dt>0))return
    const t0=performance.now()
    const {now,turned,at,turn}=this
    body.decompose(now[0],turned[0],sc)
    head.decompose(v,q,sc);turned[1].multiplyQuaternions(turned[0],q);now[1].copy(v).applyQuaternion(turned[0]).add(now[0])
    if(this.fresh||dt>.25||now[0].distanceToSquared(at[0])>.25){
      // Put somewhere new, or back after a long while: it starts still, on its drape.
      for(let f=0;f<2;f++){at[f].copy(now[f]);turn[f].copy(turned[f])}
      this.reset();this.fresh=false;return
    }
    // A hitch: it moves with the body this frame, keeping none of the world.
    const hitch=dt>.06,h0=Math.min(dt,.06),n=Math.max(1,Math.min(4,Math.ceil(h0*62))),h=h0/n
    const {sub,fall,air,hold}=this
    // How each frame moved, a substep's worth, as a turn and a shift of the old frame's points into the new; how
    // the world's pull leans in it; the air through it.
    const a=1.05+.45*Math.sin(t*.043),gs=this.wind*(.22+.07*Math.sin(t*.21))+stir*.3,wx=Math.sin(a)*gs,wz=Math.cos(a)*gs
    for(let f=0;f<2;f++){
      q2.copy(turned[f]).invert()
      sq.multiplyQuaternions(q2,turn[f]);q.copy(one).slerp(sq,1/n)
      m4.makeRotationFromQuaternion(q);m3.setFromMatrix4(m4)
      const e=m3.elements
      v.subVectors(at[f],now[f]).applyQuaternion(q2).multiplyScalar(1/n)
      // Row-major turn, then the shift.
      sub[f*12]=e[0];sub[f*12+1]=e[3];sub[f*12+2]=e[6];sub[f*12+3]=e[1];sub[f*12+4]=e[4];sub[f*12+5]=e[7];sub[f*12+6]=e[2];sub[f*12+7]=e[5];sub[f*12+8]=e[8]
      sub[f*12+9]=v.x;sub[f*12+10]=v.y;sub[f*12+11]=v.z
      v.set(0,-9.8,0).applyQuaternion(q2);fall[f*3]=v.x;fall[f*3+1]=v.y+9.8;fall[f*3+2]=v.z
      v.set(wx,0,wz).applyQuaternion(q2);air[f*3]=v.x;air[f*3+1]=v.y;air[f*3+2]=v.z
    }
    // The hood on the robe, to keep its fringe out of the robe.
    head.decompose(v,q,sc);m4.makeRotationFromQuaternion(q);const he=m4.elements
    for(let i=0;i<9;i++)hold[i]=he[(i%3)*4+Math.floor(i/3)];hold[9]=v.x;hold[10]=v.y;hold[11]=v.z
    const {x,p,gust}=this,{rest,held,part,k,reach,links,len,give,inner,slack,girth,keep,damp,drag,grav,wind,wa,wb}=r,N=r.n
    // The wind is not even: gusts travel through the room along it, a ripple in each.
    const bx=now[0].x,bz=now[0].z,ca=Math.sin(a),sa=Math.cos(a),drift=.7*Math.sin(t*.37)
    for(let i=0;i<N;i++){
      const u=(bx+rest[i*3])*ca+(bz+rest[i*3+2])*sa,y=rest[i*3+1]
      gust[i]=wind[i]*(.55+.45*Math.sin(u*4-t*1.9+y*2.3+drift)+.2*Math.sin(u*9.3-t*3.1+y*7)+(stir>.01?stir*.7*Math.sin(t*7.3-u*11+y*6):0))
    }
    for(let step=0;step<n;step++){
      for(let i=0;i<N;i++){
        const o=i*3,pi=part[i],f=pi===2?12:0
        if(held[i]){x[o]=p[o]=rest[o];x[o+1]=p[o+1]=rest[o+1];x[o+2]=p[o+2]=rest[o+2];continue}
        // The body moved under it: in its frame, the world it keeps hold of moves the other way.
        const kp=hitch?0:keep[i]
        if(kp){carry(x,o,sub,f,keep,i);carry(p,o,sub,f,keep,i)}
        if(hitch){p[o]=x[o];p[o+1]=x[o+1];p[o+2]=x[o+2]}
        const g=f/4,vx=(x[o]-p[o])/h,vy=(x[o+1]-p[o+1])/h,vz=(x[o+2]-p[o+2])/h
        const rx=vx-air[g]*gust[i],ry=vy-air[g+1]*gust[i],rz=vz-air[g+2]*gust[i],rv=Math.sqrt(rx*rx+ry*ry+rz*rz)
        // Its drape pulls it back; the air drags it (no more than stops it); it hangs anew as the body tilts.
        const d=Math.min(damp[i]+drag[i]*rv,.9/h),gv=grav[i]
        const ax=k[i]*(rest[o]-x[o])-d*rx+gv*fall[g],ay=k[i]*(rest[o+1]-x[o+1])-d*ry+gv*fall[g+1],az=k[i]*(rest[o+2]-x[o+2])-d*rz+gv*fall[g+2]
        p[o]=x[o];p[o+1]=x[o+1];p[o+2]=x[o+2]
        x[o]+=vx*h+ax*h*h;x[o+1]+=vy*h+ay*h*h;x[o+2]+=vz*h+az*h*h
      }
      // Joined points keep their distance: twice through, nearest the throat first.
      for(let it=0;it<2;it++)for(let l=0,L=it?r.direct:len.length;l<L;l++){
        const i=links[l*2]*3,j=links[l*2+1]*3
        const dx=x[j]-x[i],dy=x[j+1]-x[i+1],dz=x[j+2]-x[i+2],dl=Math.sqrt(dx*dx+dy*dy+dz*dz)
        // It never stretches; it may gather (as far as `give` lets it), as cloth does.
        const L0=len[l],to=dl>L0?L0:dl<L0*give[l]?L0*give[l]:dl
        if(dl<1e-7||to===dl)continue
        const c=(dl-to)/dl,ci=c*wa[l],cj=c*wb[l]
        x[i]+=ci*dx;x[i+1]+=ci*dy;x[i+2]+=ci*dz;x[j]-=cj*dx;x[j+1]-=cj*dy;x[j+2]-=cj*dz
      }
      // Never further from its drape than it can go; never into the robe.
      for(let i=0;i<N;i++){
        if(held[i])continue
        const o=i*3
        let dx=x[o]-rest[o],dy=x[o+1]-rest[o+1],dz=x[o+2]-rest[o+2]
        const dd=Math.sqrt(dx*dx+dy*dy+dz*dz)
        if(dd>reach[i]){const s=reach[i]/dd;x[o]=rest[o]+dx*s;x[o+1]=rest[o+1]+dy*s;x[o+2]=rest[o+2]+dz*s}
        // (The robe only nears its middle once it has swung out; the throat's lace never collides.)
        if(inner[i]&&(part[i]||dd>.015))this.collide(i,o,girth,inner,slack)
      }
    }
    for(let f=0;f<2;f++){at[f].copy(now[f]);turn[f].copy(turned[f])}
    this.was.set(this.x0);this.x0.set(x);this.frame=dt
    // Gone wrong somehow: back on its drape rather than anything strange.
    const data=this.data
    let bad=false
    for(let i=0;i<N;i++){
      const o=i*3,dx=x[o]-rest[o],dy=x[o+1]-rest[o+1],dz=x[o+2]-rest[o+2]
      if(!(Math.abs(dx)+Math.abs(dy)+Math.abs(dz)<1)){bad=true;break}
      data[i*4]=dx;data[i*4+1]=dy;data[i*4+2]=dz
    }
    // How each point's surface has turned from its rest: the shortest turn from its way at rest to its way now.
    const {across:ac,sign,normal}=r
    for(let i=0;i<N&&!bad;i++){
      const a=ac[i*4],q=(most+i)*4
      if(a<0)continue
      this.cross(i,a,ac[i*4+1])
      const nx=cr[0],ny=cr[1],nz=cr[2]
      this.cross(i,ac[i*4+2],ac[i*4+3])
      let mx=nx+sign[i]*cr[0],my=ny+sign[i]*cr[1],mz=nz+sign[i]*cr[2]
      const ml=Math.sqrt(mx*mx+my*my+mz*mz)
      if(ml<1e-9)continue
      mx/=ml;my/=ml;mz/=ml
      const rx=normal[i*3],ry=normal[i*3+1],rz=normal[i*3+2],d=rx*mx+ry*my+rz*mz
      if(d<-.8)continue
      let qx=ry*mz-rz*my,qy=rz*mx-rx*mz,qz=rx*my-ry*mx,qw=1+d
      const ql=Math.sqrt(qx*qx+qy*qy+qz*qz+qw*qw);qx/=ql;qy/=ql;qz/=ql;qw/=ql
      // A coarse stand-in can kink where the cloth does not: no point's surface turns more than `tilt`.
      if(qw<tiltW){const sl=Math.sqrt(qx*qx+qy*qy+qz*qz),k=tiltS/sl;qx*=k;qy*=k;qz*=k;qw=tiltW}
      data[q]=qx;data[q+1]=qy;data[q+2]=qz;data[q+3]=qw
    }
    if(bad)this.reset()
    this.texture.needsUpdate=true
    this.stats.steps++;this.stats.ms=performance.now()-t0
  }
  /** The cross product of (a − i) and (b − i), now: into `cr`. */
  private cross(i:number,a:number,b:number){
    const x=this.x,I=i*3,A=a*3,B=b*3,ax=x[A]-x[I],ay=x[A+1]-x[I+1],az=x[A+2]-x[I+2],bx=x[B]-x[I],by=x[B+1]-x[I+1],bz=x[B+2]-x[I+2]
    cr[0]=ay*bz-az*by;cr[1]=az*bx-ax*bz;cr[2]=ax*by-ay*bx
  }
  /** Out of the robe, if it has gone in: lace pieces against its girth (the hood's fringe through the hood's turn). */
  private collide(i:number,o:number,g:Rig['girth'],inner:Float32Array,slack:Float32Array){
    const {x,hold}=this,hood=this.rig!.part[i]===2
    let X=x[o],Y=x[o+1],Z=x[o+2]
    if(hood){const a=X,b=Y,c=Z;X=hold[0]*a+hold[1]*b+hold[2]*c+hold[9];Y=hold[3]*a+hold[4]*b+hold[5]*c+hold[10];Z=hold[6]*a+hold[7]*b+hold[8]*c+hold[11]}
    const dx=X-g.cx,dz=Z-g.cz,R=girthAt(g,dx,Y,dz)
    if(!R)return
    const want=R*inner[i]+slack[i],rr=Math.sqrt(dx*dx+dz*dz)
    if(rr>=want||want<=0)return
    // Out, without being thrown: the push moves where it was too, so it gains no speed from it.
    const s=(rr+(want-rr))/Math.max(rr,1e-5),nx=g.cx+dx*s-X,nz=g.cz+dz*s-Z,p=this.p
    if(hood){
      const ux=hold[0]*nx+hold[6]*nz,uy=hold[1]*nx+hold[7]*nz,uz=hold[2]*nx+hold[8]*nz
      x[o]+=ux;x[o+1]+=uy;x[o+2]+=uz;p[o]+=ux;p[o+1]+=uy;p[o+2]+=uz
    }else{x[o]+=nx;x[o+2]+=nz;p[o]+=nx;p[o+2]+=nz}
  }
  /** How far into the robe any point is beyond what it is allowed (m), for the checks. */
  depth(piece?:Part){
    const r=this.rig;if(!r)return 0
    let worst=0
    for(let i=0;i<r.n;i++){
      if(r.held[i]||!r.inner[i]||piece&&parts[r.part[i]]!==piece)continue
      const o=i*3;let X=this.x[o],Y=this.x[o+1],Z=this.x[o+2]
      if(r.part[i]===2){const h=this.hold,a=X,b=Y,c=Z;X=h[0]*a+h[1]*b+h[2]*c+h[9];Y=h[3]*a+h[4]*b+h[5]*c+h[10];Z=h[6]*a+h[7]*b+h[8]*c+h[11]}
      const g=r.girth,dx=X-g.cx,dz=Z-g.cz,R=girthAt(g,dx,Y,dz)
      if(R)worst=Math.max(worst,R*r.inner[i]+r.slack[i]-Math.hypot(dx,dz))
    }
    return worst
  }
  /** Each piece now: its fastest point and its mean speed in its body's frame (m/s, over the last frame), and its
   * mean and largest distance from its drape (m). For the checks. */
  measure(){
    const r=this.rig!,dt=this.frame,out={} as Record<Part,{fast:number,speed:number,off:number,far:number}>
    for(const name of parts){
      const [a,b]=r.span[name];let fast=0,speed=0,off=0,far=0,c=0
      for(let i=a;i<b;i++){
        if(r.held[i])continue
        const o=i*3,s=Math.hypot(this.x0[o]-this.was[o],this.x0[o+1]-this.was[o+1],this.x0[o+2]-this.was[o+2])/dt
        const d=Math.hypot(this.x[o]-r.rest[o],this.x[o+1]-r.rest[o+1],this.x[o+2]-r.rest[o+2])
        fast=Math.max(fast,s);speed+=s;off+=d;far=Math.max(far,d);c++
      }
      out[name]={fast,speed:speed/(c||1),off:off/(c||1),far}
    }
    return out
  }
}
