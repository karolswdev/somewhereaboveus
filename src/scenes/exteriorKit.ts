import {conifer} from '../materials/botanical'
import {cloudShade} from '../materials/sky'
import * as T from 'three'
import {type World, type Pt} from '../world'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

export const signs=[-1,1], pi=Math.PI, {sin,cos,abs,max,min}=Math
export type M=T.Material|string

export const step=(lo:number,hi:number,v:number)=>{
  const t=min(1,max(0,(v-lo)/(hi-lo)))
  return t*t*(3-2*t)
}
export const bell=(a:number)=>Math.exp(-a*a)
export const folds=(x:number,z:number)=>.5*sin(x*.21+z*.13+1.4*cos(z*.29))+.28*cos(z*.34-x*.13)+.18*sin(z*.49+x*.36)+.04*sin(x*1.17+z*.86)

/** Geometric motifs shared by the exterior sets. */
export class Landscape {
  constructor(public w:World,private movingShade=false){}
  route(start:Pt,look:Pt,fov:number,path:Pt[],bounds:[number,number,number,number],color:string,back:string,width=3.6,height=5,yaw=0){
    const w=this.w
    w.start=start; w.look=look; w.fov=fov; w.bounds=bounds; w.path=[start,...path]
    const [x,,z]=path[path.length-1], rear=bounds[3]-1.2
    w.gate(w.next,x,w.floor(x,z),z,color,width,height,yaw)
    w.gate(w.prev,0,w.floor(0,rear),rear,back,3.8,4.8,pi)
    for (const [cx,cz,d] of [[x,z,width],[0,rear,3.8]])for (const s of signs)w.round(cx+s*(d/2+.38),cz,.43)
  }
  land(mat:M,y:(x:number,z:number)=>number,width=135,depth=135,z0=0,n=128){
    const geo=new T.PlaneGeometry(width,depth,n,n).rotateX(-pi/2).translate(0,0,z0)
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,y(p.getX(i),p.getZ(i)))
    geo.computeVertexNormals()
    this.w.mesh(geo,mat)
  }
  rock(m:M,x:number,y:number,z:number,a:number,b:number,c:number,rough=.32){
    const raw=new T.IcosahedronGeometry(1,7)
    raw.deleteAttribute('normal');raw.deleteAttribute('uv')
    const g=mergeVertices(raw),p=g.attributes.position
    const seed=x+z*.31
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i),l=p.getZ(i)
      const r=1+rough*(sin(4*u+v+seed)*sin(5*l+seed)+.33*sin(15*u+14*l-6*v)+.19*cos(34*u+26*l+2*v))
      p.setXYZ(i,a*r*u,b*v*(1+rough*.25*cos(8*l+6*u+seed)),c*l*r)
    }
    g.computeVertexNormals()
    this.w.mesh(g,m,x,y,z)
  }
  ridge(color:string,h=18,r=70){
    const w=this.w,m=w.mat(color,'rock')
    for(let i=0;i<42;i++){
      const t=2*pi*i/42
      this.rock(m,r*sin(t),-5,r*cos(t),8+w.rand()*9,h*(.58+w.rand()*.67),11,.23)
    }
  }
  lathe(m:M,x:number,y:number,z:number,r:number,h:number,profile:number[][]){
    this.w.mesh(new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*h)),32),m,x,y,z)
  }
  needle(m:M,x:number,y:number,z:number,r:number,h:number){
    this.lathe(m,x,y,z,r,h,[[1.6,0],[1.2,.09],[1,.24],[.92,.54],[.74,.56],[.74,.63],[.62,.65],[.04,1],[0,1]])
    for(let i=0;i<8;i++){
      const t=i*pi/4
      this.w.cyl(m,x+r*cos(t)*.88,y+.28*h,z+r*sin(t)*.88,.08*r,.15*r,h*.58,6)
    }
    for(const f of [.54,.61,.64]){
      const radius=r*(f>.54?.77:.95)
      this.w.cyl(m,x,y+f*h,z,radius,radius+.036,h*.012,24)
    }
    this.w.cyl('#eadac2',x,y+h,z,.012,.026*r,h*.15,6)
  }
  pine(x:number,y:number,z:number,h:number,scale=1){
    conifer(this.w,x,y,z,h,scale)
  }
  grove(lo:number,hi:number,start:number,end:number,count=55){
    const w=this.w
    for(const s of signs)for(let i=0;i<count;i++){
      const x=s*(lo+(hi-lo)*w.rand()),z=start+(end-start)*w.rand()
      this.pine(x,min(4,w.floor(x,z))-.1,z,7+w.rand()*16,.7+w.rand()*.6)
    }
  }
  meadow(lo:number,hi:number,start:number,end:number,count=1400,skip?:(x:number,z:number)=>boolean){
    const w=this.w,verts:number[]=[]
    for(let i=0;i<count;i++){
      const x=(w.rand()>.5?1:-1)*(lo+(hi-lo)*w.rand()),z=start+w.rand()*(end-start)
      if(skip?.(x,z))continue
      const y=w.floor(x,z)-.025,h=.058+w.rand()*.075
      for(let j=0;j<7;j++){
        const a=x+w.rand()*.27-.135,b=z+w.rand()*.19-.095
        verts.push(a-.012,y,b,a+.012,y,b,a-.051+w.rand()*.071,y+h*(.68+w.rand()*.52),b+.045)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
    geo.computeVertexNormals()
    const m=new T.MeshStandardMaterial({color:this.w.id==='pyramids'?'#345844':'#658334',side:T.DoubleSide})
    if(this.movingShade)cloudShade(m,w.u.tm)
    w.mesh(geo,m).castShadow=false
  }
  clouds(color:string,y:number,z:number,count=28){
    const w=this.w
    for(let i=0;i<count;i++)w.mist(color,(w.rand()-.5)*68,y+w.rand()*1.5,z+(w.rand()-.5)*53,24+w.rand()*28,4+w.rand()*6,.59)
  }
  haze(x:number,y:number,z:number,h=3){
    this.w.mist('#ebd5fa',x,y,z,12,h,.5)
  }
  /** The elevation and slope blend meadow tops, damp banks, rock faces and sediment. */
  terrain(height:(x:number,z:number)=>number,width:number,depth:number,centerZ:number,
    tint:(x:number,y:number,z:number,up:number)=>T.Color,kind='grass',nx=224,nz=224){
    const g=new T.PlaneGeometry(width,depth,nx,nz).rotateX(-pi/2).translate(0,0,centerZ)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,height(p.getX(i),p.getZ(i)))
    g.computeVertexNormals()
    const c=new T.BufferAttribute(new Float32Array(p.count*3),3)
    for(let i=0;i<p.count;i++){
      const tone=tint(p.getX(i),p.getY(i),p.getZ(i),g.attributes.normal.getY(i))
      c.setXYZ(i,tone.r,tone.g,tone.b)
    }
    g.setAttribute('color',c)
    const m=this.w.mat('#ffffff',kind).clone()
    m.onBeforeCompile=this.w.mat('#ffffff',kind).onBeforeCompile
    m.customProgramCacheKey=()=>kind
    m.vertexColors=true
    if(this.movingShade)cloudShade(m,this.w.u.tm)
    const mesh=this.w.mesh(g,m)
    mesh.userData.live=true
    return mesh
  }
  /** Radiating stone courses around an arched opening. Local +Z points toward the approach. */
  escarpment(x:number,y:number,z:number,width:number,height:number,yaw:number,material:M,spread=3.6){
    const r=width*.5,cy=height-r,n=80,m=24
    const g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position
    for(let i=0;i<=n;i++){
      const t=i/n,angle=pi*max(0,min(1,(t-.2)/.6))
      const A=cos(angle),B=sin(angle),drop=max(0,abs(2*t-1)-.6)*2.5
      const layers=cos(37*t)+.39*sin(94*t)+.42*cos(t*22)
      for(let j=0;j<=m;j++){
        const s=j/m,L=Math.sin(pi*s),k=j*(n+1)+i
        const reach=(spread+layers*.52)*(.5-.5*cos(s*pi))
        const h=r+.22+reach*(1+.15*sin(t*19))
        const u=(h+.15*L*cos(6*s+t*71))*A
        const v=cy+B*(h+.16*cos(8*s-41*t)*L)-drop*(height+.7)
        const d=-.28-s**3*5.2+L*(.37+layers*.32+.14*cos(23*s+51*t))
        p.setXYZ(k,u,v,d)
      }
    }
    // The plane's V axis becomes outward depth here.
    g.computeVertexNormals()
    this.w.mesh(g,material,x,y,z).rotation.y=yaw
    // The rock flares sideways as it runs back from the arch: a volume
    // each side keeps a walker out of it and leaves the opening free.
    const back=-cos(yaw)
    for(const side of signs)this.w.solid(x+side*(r+.3+spread*.45),z+back*1.85,spread*.9,3)
  }
  // An unbroken, ridged mountain silhouette behind the nearer landforms.
  skyline(material:M,base:number,elevation:number,radius:number,phase=0){
    const n=512,m=24
    const g=new T.PlaneGeometry(1,1,n,m),p=g.attributes.position
    for(let i=0;i<=n;i++){
      const t=i/n*2*pi
      const ridge=1+.22*cos(t*8+phase)+.09*sin(t*16)+.068*cos(t*29)+.015*sin(t*83)+.009*sin(t*119)
      for(let j=0;j<=m;j++){
        const f=j/m,u=t+f*.08*sin(t*7)
        const l=radius*(1-f*.28+.034*sin(u*22-1.6*f)+.018*cos(u*38)+.009*cos(u*84))
        p.setXYZ(j*(n+1)+i,sin(t)*l,base+elevation*(ridge-f*1.35),-cos(t)*l)
      }
    }
    g.computeVertexNormals()
    this.w.mesh(g,material)
  }
  /** The upstream basin bends from a narrow spillway to catch the cascade above.
   * Keep the front edge behind the incoming tongue, never out over the drop. */
  headwater(x:number,y:number,z:number,width:number,depth:number,tailX:number,tint:string){
    const sheet=this.w.water(x,y,z,1,1,tint)
    const g=new T.PlaneGeometry(1,1,14,54)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i)+.5
      const center=(tailX-x)*step(.11,.88,v)+.094*sin(v*8.6)
      const w=width*(.96+.12*sin(v*3.1)+.054*sin(v*13)*v)
      const lip=.21+.072*cos(u*18)+.05*sin(u*29)
      // Tuck the dark undercurrent below the rising tongues before the lip.
      const dip=.128*(step(0,.071,v)-1)
      p.setXYZ(i,center+u*w,dip,-lip-(depth-lip)*v)
    }
    g.computeVertexNormals()
    sheet.geometry.dispose();sheet.geometry=g
  }

  /** Weather-rounded basalt with a green, upward-facing cap and damp underside. */
  spillstone(x:number,y:number,z:number,rx:number,ry:number,rz:number,moss=true){
    const raw=new T.IcosahedronGeometry(1,4)
    raw.deleteAttribute('normal');raw.deleteAttribute('uv')
    const g=mergeVertices(raw),p=g.attributes.position
    const phase=x*11.3+z*2.7
    const colors=new T.BufferAttribute(new Float32Array(p.count*3),3)
    const sky=new T.Color(moss?'#719036':'#706072'),wet=new T.Color('#262230')
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i)
      const split=.086*sin(a*7+b*2+phase)+.053*sin(c*12+a*6+phase)
      const scale=1+split+.12*cos(b*5)
      const top=b*(1+.1*sin(a*7+c*6+phase))+.08*a
      p.setXYZ(i,a*rx*scale,ry*top,c*rz*scale)
      const col=wet.clone().lerp(sky,step(.32,.68,b+split*2)).multiplyScalar(.8+split)
      colors.setXYZ(i,col.r,col.g,col.b)
    }
    g.computeVertexNormals();g.setAttribute('color',colors)
    const m=this.w.mat('#fffefe','rock')
    m.vertexColors=true
    this.w.mesh(g,m,x,y,z)
  }

  /** A continuous scarp and three unequal, partially split discharges. */
  /** `tight` (-1 or 1) keeps that end's shoulder stone slim, for a spillway that meets a gate. */
  spillway(x:number,y:number,z:number,width:number,bottom:number,moss=true,tight=0){
    const w=this.w,h=y-bottom
    const breaks=moss?[-.5,-.227,.112,.5]:[-.5,-.103,.216,.5]
    const g=new T.PlaneGeometry(1,1,96,34),p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=.5-p.getY(i)
      const ledge=step(0,.27,v),finish=step(.73,1,v)
      const stripe=sin(u*22+x)+.45*cos(u*53)+.26*sin(v*37+u*79)
      p.setXYZ(i,u*width*1.25,-.145-h*(.87*v*v+.35*v)+.07*stripe,
        -.87+ledge*.86+.086*stripe+.12*finish)
    }
    g.computeVertexNormals()
    w.mesh(g,w.mat(moss?'#35363a':'#473142','rock'),x,y,z)
    for(let i=0;i<3;i++){
      const u=breaks[i],v=breaks[i+1],a=x+.5*(u+v)*width
      const lip=y+.017*(i===1?1:-1)
      w.fall(a,lip,z+.08+.14*sin(x+i*8),width*(v-u)*1.018,lip-bottom,0,moss?'#c5e0fc':'#c3b9e8')
    }
    for(const [i,t] of breaks.entries()){
      const edge=i===0||i===3
      const a=x+t*width
      const r=edge?.94:.26+.13*sin(y+i)
      this.spillstone(a,y-.15,z-.05,r,.23+r*.42,.61+r*.49,moss)
      if(edge){
        if(Math.sign(t)===tight)this.spillstone(a+tight*.1,y-h*.51,z-1.3,.74,h*.67,1.1,moss)
        else this.spillstone(a+Math.sign(t)*.67,y-h*.51,z-.48,1.36,h*.67,1.69,moss)
        this.spillstone(a+Math.sign(t)*.38,bottom+.08,z+1.23,.84,.71,1.12,moss)
      }else if(i===1){
        this.spillstone(a-.12,bottom+.09,z+.68,.72,.69,.78,moss)
      }
    }
  }
  wave(m:T.Object3D,freq:number,amp:number){
    m.userData.live=true
    const base=m.position.y,bias=this.w.rand()*6
    this.w.tick(t=>{m.position.y=base+sin(t*freq+bias)*amp})
  }
}
