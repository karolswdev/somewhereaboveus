import * as T from 'three'
import type {World} from '../world'
import {Plan,type Route} from './plan'

// Whoever the story stands in a room, or walks across it, is placed by the
// room's plan (plan.ts): what can be walked there, read from the same test the
// walker obeys. Nobody is ever put inside a wall, across a doorway, or
// somewhere a visitor could not go and stand with them.
export type {Route} from './plan'

/** The same roll every visit, whatever else the room has built since. */
export function roll(id:string,n:number){
  let h=16
  for(const c of id+'#'+n)h=Math.imul(h^c.charCodeAt(0),16777619)
  return (Math.imul(h^(h>>>16),0x7feb352d)>>>0)/4294967296
}

export class Footing{
  readonly cell:number
  private nx:number
  private nz:number
  private most?:number
  private box=new T.Box3();private local=new T.Box3();private inverse=new T.Matrix4();private whole=new T.Matrix4()
  private tri=new T.Triangle();private ball=new T.Sphere();private spot=new T.Vector3()
  private built?:T.Mesh[]
  constructor(private w:World,private plan=Plan.of(w)){
    this.cell=plan.cell;this.nx=plan.nx;this.nz=plan.nz
  }
  /** The room has been read to the end: nothing asked of it now holds a frame up. Asked sooner, it is finished there and then. */
  get ready(){return this.plan.ready}
  /** From the door. far is Infinity where a walker cannot get. */
  get door():Route{return this.plan.finish().door}
  /** The furthest anyone can walk from the door. */
  get span(){return this.most??=this.door.far.reduce((most,d)=>d<Infinity&&d>most?d:most,0)}
  /** The sample nearest a spot. */
  index(x:number,z:number){return this.plan.index(x,z)}
  /** Where sample k lies. */
  at(k:number){return this.plan.at(k)}
  flood(x:number,z:number):Route{return this.plan.flood(x,z)}
  /** Walking distance along a route from a spot, or Infinity. */
  reach(x:number,z:number,route=this.door){
    const [l,r,b,f]=this.w.bounds
    return x<l||x>r||z<b||z>f?Infinity:route.far[this.index(x,z)]
  }
  // Whoever stands is their own obstacle: where their own sample is closed, a route is joined beside them.
  private join(route:Route,x:number,z:number){
    const {nx,nz}=this,k0=this.index(x,z),i0=k0%nx,j0=(k0-i0)/nx
    let k=k0
    if(route.far[k]===Infinity)for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){
      const i=i0+di,j=j0+dj
      if(i>=0&&j>=0&&i<nx&&j<nz&&route.far[j*nx+i]<route.far[k])k=j*nx+i
    }
    return k
  }
  /** How far someone standing at a spot would have to walk along a route, or Infinity. */
  walk(route:Route,x:number,z:number){return route.far[this.join(route,x,z)]}
  /** A few steps back along a route from a spot: where to walk next. */
  toward(route:Route,x:number,z:number,steps=2){
    let k=this.join(route,x,z)
    for(let i=0;i<steps&&route.via[k]>=0;i++)k=route.via[k]
    return this.at(k)
  }
  /** Room to stand, and to be walked all the way round: reachable, nothing within r, and level to within `tilt`. */
  clear(x:number,z:number,r:number,tilt=.2){
    const w=this.w,y=w.floor(x,z)
    if(this.reach(x,z)===Infinity||w.blocked(x,y+1.67,z))return false
    for(let i=0;i<8;i++){
      const px=x+r*Math.sin(i*.785),pz=z+r*Math.cos(i*.785)
      if(w.blocked(px,y+1.67,pz)||Math.abs(w.floor(px,pz)-y)>tilt)return false
    }
    return true
  }
  /** Inside an arch, or on its threshold. */
  doorway(x:number,z:number){
    return this.w.gates.some(g=>{
      const dx=x-g.x,dz=z-g.z,c=Math.cos(g.yaw),s=Math.sin(g.yaw)
      return Math.abs(dx*c-dz*s)<g.width*.5+.5&&Math.abs(dx*s+dz*c)<2
    })
  }
  /** Floor someone small could pass over from height y, though `fits` refuses it: an arch's threshold, and, for the
   * one arch `gate` (the one it is coming through), the passage behind it as far as its mist. Inside the arch's
   * width less a hand either side, level with y, and nothing in the way. */
  passes(x:number,z:number,y:number,gate?:{x:number,z:number,yaw:number,width:number},least=0){
    const w=this.w
    return w.gates.some(g=>{
      const dx=x-g.x,dz=z-g.z,c=Math.cos(g.yaw),s=Math.sin(g.yaw),across=dx*c-dz*s,into=dx*s+dz*c
      const mine=!!gate&&Math.abs(gate.x-g.x)<.01&&Math.abs(gate.z-g.z)<.01
      // (`least`: no nearer the arch's mouth than that, on the room's side of it.)
      // (And a step out from it, past its sides as well: it may go by there, close to the wall.)
      if(Math.abs(across)>=g.width*.5+(into>.9?.6:-.25)||into>2.1||into<(mine?-2.6:least))return false
      // Behind the sill there is no room's floor to ask: the passage is level with the sill.
      const f=into<0?g.y:w.floor(x,z)
      return Math.abs(f-y)<.5&&(into<0||!w.blocked(x,f+.9,z))
    })
  }
  /** Floor someone small could step onto from height y: no wall, no ledge, no doorway. */
  fits(x:number,z:number,y:number){
    const w=this.w,f=w.floor(x,z)
    return Math.abs(f-y)<.5&&!w.blocked(x,f+.9,z)&&!this.doorway(x,z)
  }
  /** Beside the door: a few steps in and to one side, where whoever comes through it will see them, never on the threshold.
   * `wish` is tried first: places [ahead, to the right] of the door, in metres, where whoever asks knows they will be
   * seen whole (at three metres a small figure is a hood at the foot of the frame). Failing those, beside the door
   * or just behind it. `free` may refuse any of them. */
  entry(free?:(x:number,z:number)=>boolean,wish:[ahead:number,side:number][]=[]):[x:number,z:number]{
    const w=this.w,[sx,,sz]=w.start,fx=w.look[0]-sx,fz=w.look[2]-sz,n=Math.hypot(fx,fz)||1
    return this.seek(free,wish)??[sx+fx/n*2,sz+fz/n*2]
  }
  /** The same, but nowhere at all where none of those will do: never the unchecked place two metres in. */
  seek(free?:(x:number,z:number)=>boolean,wish:[ahead:number,side:number][]=[]):[x:number,z:number]|undefined{
    const w=this.w,[sx,,sz]=w.start,fx=w.look[0]-sx,fz=w.look[2]-sz,n=Math.hypot(fx,fz)||1,y=w.floor(sx,sz)
    const near=[[4,1.8],[4,-1.8],[2.6,1.5],[2.6,-1.5],[3.4,1.7],[3.4,-1.7],[2.2,1.9],[2.2,-1.9],[1.2,1.6],[1.2,-1.6],[1.2,.9],[1.2,-.9],[3.2,1.5],[3.2,-1.5],[.2,1.8],[.2,-1.8],
      [.4,2.6],[.4,-2.6],[-.6,2],[-.6,-2],[-1.4,1.5],[-1.4,-1.5]]
    // On the door's own level first: nobody waits for a visitor down in a basin if there is a dry place to wait,
    // nor with a shrub through them if there is a clear one.
    for(const spots of [wish,near])for(const [level,bare] of [[.12,1],[.5,1],[.5,0]])for(const [ahead,side] of spots){
      const x=sx+(fx*ahead-fz*side)/n,z=sz+(fz*ahead+fx*side)/n
      if(this.reach(x,z)<Infinity&&this.fits(x,z,y)&&Math.abs(w.floor(x,z)-y)<level&&(!bare||this.bare(x,z,.4))&&(!free||free(x,z)))return [x,z]
    }
  }
  /** The way through: as the room was drawn to be walked, and as the gold will be worn from the door to `to`. */
  private way(to?:{x:number,z:number},drawn=true){
    const door=this.door,way=!drawn?[]:new T.CatmullRomCurve3(this.w.path.map(p=>new T.Vector3(...p))).getSpacedPoints(96).map(p=>[p.x,p.z])
    if(to)for(let k=this.join(door,to.x,to.z),n=0;k>=0&&n<4000;k=door.via[k],n++)way.push(this.at(k))
    return way
  }
  /** How far places are from the way through to `to`: the way is worked out once, for many places. */
  offFrom(to?:{x:number,z:number}){
    const way=this.way(to)
    return (x:number,z:number)=>way.reduce((least,[qx,qz])=>Math.min(least,Math.hypot(qx-x,qz-z)),Infinity)
  }
  /** How far a place is from the way through to `to`. */
  off(x:number,z:number,to?:{x:number,z:number}){
    return this.way(to).reduce((least,[qx,qz])=>Math.min(least,Math.hypot(qx-x,qz-z)),Infinity)
  }
  /** Somebody stood at a place is met by whoever walks from the door to `to`: they pass within `by` metres of it, or see
   * it (its hood at least, with nothing the room is built of between) from no more than `far`. */
  met(x:number,z:number,to:{x:number,z:number}|undefined,by:number,far=9.5){
    const w=this.w,y=w.floor(x,z)+1.4
    return this.way(to,!to).some(([px,pz])=>{
      const d=Math.hypot(px-x,pz-z)
      if(d<by)return true
      if(d>far)return false
      const eye=w.floor(px,pz)+1.67
      for(let i=1;i<30;i++){
        const u=i/30,qx=px+(x-px)*u,qy=eye+(y-eye)*u,qz=pz+(z-pz)*u
        if(w.walls.some(([a,c,hw,hd,lo,hi,round])=>qy>=lo&&qy<=hi&&(round?Math.hypot(qx-a,qz-c)<hw:Math.abs(qx-a)<hw&&Math.abs(qz-c)<hd)))return false
      }
      return true
    })
  }
  /** A place to stand by a thing at (x,z) that reaches `girth` from there: a step or two beyond it, level, dry, clear
   * all round, out of every doorway and apart from whoever is `taken`, with the way they would be facing: toward the
   * thing. Of all such places it is the one a visitor can hardly miss: beside the way through to `to` and never on
   * it, not in the door's face, and not between the door and the thing. */
  by(x:number,z:number,taken:{x:number,z:number}[],girth=1,to?:{x:number,z:number}):[x:number,z:number,yaw:number]|undefined{
    const w=this.w,[sx,,sz]=w.start,far=Math.hypot(x-sx,z-sz)||1,way=this.way(to)
    const waters=w.pools.map(pool=>new T.Box3().setFromObject(pool).expandByScalar(.4))
    const wet=(px:number,pz:number)=>waters.some(b=>px>b.min.x&&px<b.max.x&&pz>b.min.z&&pz<b.max.z&&w.floor(px,pz)<b.max.y-.43)
    for(const [room,tilt,dry] of [[.8,.3,1],[.55,.6,1],[.55,.6,0]]){
      let best:[x:number,z:number,yaw:number]|undefined,most=-Infinity
      for(const gap of [1.2,1.7,2.3,3,3.8])for(let i=0;i<16;i++){
        const a=i*.3927,r=girth+gap,px=x+r*Math.sin(a),pz=z+r*Math.cos(a),d=Math.hypot(px-sx,pz-sz)
        if(d<3.4||!this.clear(px,pz,room,tilt)||this.doorway(px,pz)||!this.beside(px,w.floor(px,pz),pz)||dry&&wet(px,pz))continue
        if(w.gates.some(g=>Math.hypot(g.x-px,g.z-pz)<4)||taken.some(t=>Math.hypot(t.x-px,t.z-pz)<2.2))continue
        const off=way.reduce((least,[qx,qz])=>Math.min(least,Math.hypot(qx-px,qz-pz)),Infinity)
        if(off<1.5)continue
        // How nearly it would stand in front of the thing, as the door sees them both.
        const across=Math.abs((px-sx)*(z-sz)-(pz-sz)*(x-sx))/far
        const score=-.6*Math.abs(off-2.6)-.4*gap-(d<far&&across<girth+.6?3:0)+.25*Math.min(d-far,1.5)
        if(score>most&&this.bare(px,pz)){most=score;best=[px,pz,Math.atan2(x-px,z-pz)]}
      }
      if(best)return best
    }
  }
  /** Nothing the room is built of stands or hangs where a robed figure would be: no trunk through it, no bough
   * across its hood, nothing in its lap. What stops a walker is already known (clear); this is for everything
   * a walker passes through, which somebody stood there for good would be seen standing inside.
   * It is asked while a room is being built, so it is kept cheap: the figure is a box from the shin to the hood,
   * and a triangle is only looked at when it comes inside that box in its own mesh's space. */
  bare(x:number,z:number,r=.52){
    const w=this.w,y=w.floor(x,z),{box,local,inverse,whole,tri,ball,spot}=this
    if(!this.built){
      const ours=new Set<T.Object3D>([...w.actors,...w.pools]),built=this.built=[] as T.Mesh[]
      w.scene.updateMatrixWorld()
      const visit=(o:T.Object3D)=>{
        if(!o.visible||ours.has(o)||o.userData.plain||o.name==='Prints')return
        const m=o as T.Mesh,paint=m.isMesh?[m.material].flat()[0]:undefined
        // Light, mist and water are walked through, and stood in.
        if(paint&&!(paint.transparent&&!paint.depthWrite)&&m.geometry.getAttribute('position'))built.push(m)
        o.children.forEach(visit)
      }
      visit(w.scene)
    }
    const half=r*.85
    box.min.set(x-half,y+.38,z-half);box.max.set(x+half,y+2.1,z+half)
    const touches=(m:T.Mesh,matrix:T.Matrix4)=>{
      const g=m.geometry,at=g.getAttribute('position'),index=g.index
      // A room merged into a few meshes is a great many triangles: plain arrays are read as arrays.
      const flat=at instanceof T.BufferAttribute&&!at.normalized&&at.itemSize===3?at.array:undefined,order=index?.array
      const X=(v:number)=>flat?flat[v*3]:at.getX(v),Y=(v:number)=>flat?flat[v*3+1]:at.getY(v),Z=(v:number)=>flat?flat[v*3+2]:at.getZ(v)
      local.copy(box).applyMatrix4(inverse.copy(matrix).invert())
      const {min,max}=local,n=index?index.count:at.count
      for(let i=0;i<n;i+=3){
        const a=order?order[i]:i,b=order?order[i+1]:i+1,c=order?order[i+2]:i+2
        const ax=X(a),bx=X(b),cx=X(c)
        if(ax<min.x&&bx<min.x&&cx<min.x||ax>max.x&&bx>max.x&&cx>max.x)continue
        const ay=Y(a),by=Y(b),cy=Y(c)
        if(ay<min.y&&by<min.y&&cy<min.y||ay>max.y&&by>max.y&&cy>max.y)continue
        const az=Z(a),bz=Z(b),cz=Z(c)
        if(az<min.z&&bz<min.z&&cz<min.z||az>max.z&&bz>max.z&&cz>max.z)continue
        tri.a.set(ax,ay,az).applyMatrix4(matrix);tri.b.set(bx,by,bz).applyMatrix4(matrix);tri.c.set(cx,cy,cz).applyMatrix4(matrix)
        if(box.intersectsTriangle(tri))return true
      }
      return false
    }
    for(const m of this.built){
      const g=m.geometry,all=m as unknown as T.InstancedMesh
      if(!g.boundingSphere)g.computeBoundingSphere()
      if(!all.isInstancedMesh){
        if(box.intersectsSphere(ball.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld))&&touches(m,m.matrixWorld))return false
        continue
      }
      // Every tree of a wood is one mesh. Only the ones standing here are looked at.
      const each=all.instanceMatrix.array,reach=g.boundingSphere!.radius,mid=g.boundingSphere!.center
      for(let i=0;i<all.count;i++){
        const o=i*16,size=Math.max(Math.hypot(each[o],each[o+1],each[o+2]),Math.hypot(each[o+4],each[o+5],each[o+6]),Math.hypot(each[o+8],each[o+9],each[o+10]))
        spot.set(each[o+12]+each[o]*mid.x+each[o+4]*mid.y+each[o+8]*mid.z,each[o+13]+each[o+1]*mid.x+each[o+5]*mid.y+each[o+9]*mid.z,each[o+14]+each[o+2]*mid.x+each[o+6]*mid.y+each[o+10]*mid.z).applyMatrix4(m.matrixWorld)
        ball.center.copy(spot);ball.radius=reach*size*m.matrixWorld.getMaxScaleOnAxis()
        if(!box.intersectsSphere(ball))continue
        whole.fromArray(each,o).premultiply(m.matrixWorld)
        if(touches(m,whole))return false
      }
    }
    return true
  }
  /** Can a walker come and stand next to someone whose feet are at this spot? */
  beside(x:number,y:number,z:number){
    for(const r of [.9,1.4])for(let i=0;i<8;i++){
      const px=x+r*Math.sin(i*.785),pz=z+r*Math.cos(i*.785)
      if(this.reach(px,pz)<Infinity&&Math.abs(this.w.floor(px,pz)-y)<.6)return true
    }
    return false
  }
  /** Places somebody might have stood all along: level, dry, off the way through, clear of every arch and
   * every waterfall, well into the room and well apart. Each comes with the way they would be facing: toward the way through. */
  stations(count:number,kept:{x:number,z:number}[]=[]){
    const w=this.w,{far}=this.door,found:[x:number,z:number,yaw:number][]=[]
    const way=new T.CatmullRomCurve3(w.path.map(p=>new T.Vector3(...p))).getSpacedPoints(96)
    // Each water's box, grown by .4 all round: its surface is .4 below the top.
    const waters=w.pools.map(pool=>new T.Box3().setFromObject(pool).expandByScalar(.4))
    // Nobody is stood on top of anyone, the visitor least of all: a body there would pin them.
    const taken=[w.camera.position,...w.actors.map(a=>a.position),...kept]
    // Where water comes down: each impact's place, radius and half-width.
    const {sources,tangents,count:falls}=w.wakes.uniforms
    const spray=(x:number,z:number)=>sources.value.slice(0,falls.value).some((s,i)=>Math.hypot(s.x-x,s.y-z)<s.w+Math.hypot(tangents.value[i].x,tangents.value[i].y)+2.5)
    const least=Math.min(8,this.span*.35),apart=T.MathUtils.clamp(this.span*.12,3.5,7)
    const spots:{x:number,z:number,off:number,score:number,yaw:number}[]=[]
    far.forEach((d,k)=>{
      if(d===Infinity||d<least)return
      const [x,z]=this.at(k)
      if(w.gates.some(g=>Math.hypot(g.x-x,g.z-z)<5)||spray(x,z))return
      let off=Infinity,yaw=0
      for(const p of way){const q=Math.hypot(p.x-x,p.z-z);if(q<off){off=q;yaw=Math.atan2(p.x-x,p.z-z)}}
      // Near enough the way through to be noticed, far enough from the door to be found.
      spots.push({x,z,off,yaw:yaw+.9*(roll(w.id,k+3)-.5),score:Math.min(d,30)*.2-Math.abs(Math.min(off,14)-4.5)*.55+3*roll(w.id,k)})
    })
    spots.sort((a,b)=>b.score-a.score)
    // A wide, level, dry place first. On a hillside or a quay there may be none and a narrower one will do;
    // where the street itself is under water, they stand in the shallows.
    for(const [room,tilt,aside,deep] of [[1.2,.2,2.4,.03],[.8,.5,1.5,.03],[.55,.9,1,.03],[1.2,.2,2.4,.3],[.8,.5,1.5,.3]])for(const s of spots){
      if(found.length>=count)break
      if(s.off<aside||taken.some(t=>Math.hypot(t.x-s.x,t.z-s.z)<apart)||!this.clear(s.x,s.z,room,tilt))continue
      if(waters.some(b=>s.x>b.min.x&&s.x<b.max.x&&s.z>b.min.z&&s.z<b.max.z&&w.floor(s.x,s.z)<b.max.y-.4-deep)||!this.bare(s.x,s.z))continue
      taken.push(new T.Vector3(s.x,0,s.z));found.push([s.x,s.z,s.yaw])
    }
    return found
  }
}
