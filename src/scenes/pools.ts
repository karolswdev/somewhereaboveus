import * as T from 'three'
import {immersion} from './immersion'
import {anoint} from '../materials/ritualFx'
import {type World,type Pt} from '../world'
import {vert,noise} from '../materials/surfaces'
import {pool as lightPool, shade, ring} from './interiorForms'
import {aperture} from './interiorSky'
import {finish,kit,cast,motes,causticPanel,lightCurtain} from '../materials/crown'
import {masonry,veil,ripples,skyWell,floorPulse,waterLight} from './fallsCrown'
const pi=Math.PI, sides=[-1,1]
const robes=['#f47339','#f2c334','#ca4268','#e6acfa','#ef5634','#f8ced0','#7341ad']
const midnight='#090613'

function cut(w:World,shape:T.Shape,c:T.Material|string,depth:number,x:number,y:number,z:number,round=.079){
  return w.mesh(new T.ExtrudeGeometry(shape,{depth,bevelSize:round,bevelThickness:round,bevelSegments:4,curveSegments:26}),c,x,y,z)
}

// One continuous ceramic surface defines the coping and the same footprint
// determines the change in eye height as a visitor wades into the pool.
function basin(w:World,x:number,z:number,rx:number,rz:number,r:number,tile:string,trim:string,water:string){
  const inset=(b:number)=>{
    const a=rx+b,d=rz+b,l=r+b
    const s=new T.Shape()
    s.moveTo(a-l,d);s.lineTo(-a+l,d);s.absarc(-a+l,d-l,l,pi/2,pi,false)
    s.lineTo(-a,-d+l);s.absarc(-a+l,-d+l,l,pi,pi*1.5,false)
    s.lineTo(a-l,-d);s.absarc(a-l,-d+l,l,pi*1.5,pi*2,false)
    s.lineTo(a,d-l);s.absarc(a-l,d-l,l,0,pi/2,false)
    return s
  }
  const floor=new T.Shape()
  floor.moveTo(-20,-26);floor.lineTo(20,-26);floor.lineTo(20,26);floor.lineTo(-20,26);floor.closePath()
  floor.holes.push(inset(.265))
  const edge=inset(.267); edge.holes.push(inset(0))
  cut(w,floor,w.mat(tile,'tile'),.81,x,-.837,z,.034).rotation.x=-pi/2
  cut(w,edge,w.mat(trim,'ceramic'),.71,x,-.743,z,.049).rotation.x=-pi/2
  w.box('#201332',x,-1.23,z,30,.33,39)
  w.floorReflection(-.147)
  w.water(x,-.147,z,2*rx+.28,2*rz+.28,water)
  return (a:number,b:number)=>{
    const u=Math.max(0,Math.abs(a-x)-rx+r), v=Math.max(0,Math.abs(b-z)-rz+r)
    return -.53*T.MathUtils.smoothstep(r-Math.hypot(u,v),.02,.58)
  }
}

// A swept, seamless glazed shell. The rolled edge and the layer of running
// water use the same spline, preserving the profile around tight turns.
function slide(w:World,c:string,points:Pt[],radius:number,stream?:string,recessed=false){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const shell=w.mat(c,'ceramic',.12);shell.side=T.DoubleSide
  const tracks:Pt[][]=[[],[]]
  for(let layer=0;layer<=Number(!!stream);layer++){
    const geo=new T.PlaneGeometry(1,1,42,100)
    const p=geo.attributes.position
    for(let i=0;i<=100;i++){
      const u=i/100,center=curve.getPointAt(u),d=curve.getTangentAt(u)
      // In the narrow recessed grotto, orient the cross sections parallel
      // to the opening. This keeps both walls continuous at the hairpin.
      const normal=recessed?new T.Vector3(1,0,0):new T.Vector3(d.z,0,-d.x).normalize()
      for(let j=0;j<=42;j++){
        const a=(j/42-.5)*pi*(layer?.79:1.04)
        const width=radius*(recessed?.68+.33*T.MathUtils.smoothstep(u,0,.52):.53+.47*T.MathUtils.smoothstep(u,.04,.28))
        const height=width*Math.pow(1-Math.cos(a),1.63)*(layer?.61:.79)*(.9+.17*Math.sin(7*u))
          *(recessed?1-.67*T.MathUtils.smoothstep(u,.59,1):1)
        const pt=center.clone().addScaledVector(normal,width*Math.sin(a)*(layer?.91:1.03))
        pt.y+=height+(layer?.134:0)
        p.setXYZ(i*43+j,pt.x,pt.y,pt.z)
        if(!layer&&(j===0||j===42))tracks[j===0?0:1].push([pt.x,pt.y,pt.z])
      }
    }
    geo.computeVertexNormals()
    if(!layer)w.mesh(geo,shell)
    else w.mesh(geo,new T.ShaderMaterial({
      side:T.DoubleSide,uniforms:{tm:w.u.tm,base:{value:new T.Color(stream)}},vertexShader:vert,
      fragmentShader:`varying vec2 v;varying vec3 wp;uniform float tm;uniform vec3 base;
      ${noise}
      void main(){
        float streak=fb(vec2(v.x*12.,v.y*5.+tm*1.9));
        float a=fb(vec2(v.x*8.+streak,v.y*26.+tm*6.));
        vec3 nrm=normalize(cross(dFdx(wp),dFdy(wp)));
        float glint=pow(1.-abs(dot(nrm,normalize(cameraPosition-wp))),2.);
        gl_FragColor=vec4(base*(.75+.84*streak)+vec3(.44,.67,1.)*(glint*.25+smoothstep(.59,.87,a)*.39),1.);
      }`
    })).castShadow=false
  }
  for(const rail of tracks){
    w.tube(shell,rail,recessed?.067:.089,96)
    if(!recessed)continue
    // Close the ceramic apron under the chute, down to the tiled deck.
    const wall=new T.PlaneGeometry(1,1,100,1),p=wall.attributes.position
    for(const [i,[x,y,z]] of rail.entries()){
      p.setXYZ(i,x,y,z);p.setXYZ(i+101,x,-.1,z)
    }
    wall.computeVertexNormals()
    const apron=w.mat('#e68150','plaster',.19)
    apron.side=T.DoubleSide
    w.mesh(wall,apron)
  }
  return curve
}

// Gates, Drift and the poolside promenade all pass outside these narrow
// flights. The walking floor follows the pitch line between the brass nosings.
function chuteSteps(w:World,from:Pt,to:Pt,across=false){
  const [x0,y0,z0]=from,[x1,y1,z1]=to
  const run=Math.hypot(x1-x0,z1-z0),rise=y1-y0
  const count=Math.ceil(rise/.203),pitch=run/count
  const clay=w.mat('#bb6767','ceramic',.049),brass=w.mat('#f4b783','metal',.26)
  const porcelain=w.mat('#ffdcad','ceramic',.12)
  const half=.729
  function block(mat:T.Material,x:number,y:number,z:number,width:number,h:number,d:number){
    return w.box(mat,x,y,z,across?d:width,h,across?width:d)
  }
  for(let i=0;i<count;i++){
    const u=(i+.5)/count,h=y0+rise*(i+1)/count
    const x=x0+(x1-x0)*u,z=z0+(z1-z0)*u
    block(clay,x,h/2-.063,z,half*2,h+.126,pitch)
    // The tread stands 4 mm proud of the step on every side, so the two never share a face.
    block(porcelain,x,h-.024,z,half*2+.008,.056,pitch+.008)
    block(brass,x+(across?.38*pitch:0),h+.009,z-(across?0:.38*pitch),half*2,.013,.028)
  }
  for(const s of sides){
    const dx=across?0:s*half,dz=across?s*half:0
    const a:Pt=[x0+dx,y0+.95,z0+dz],b:Pt=[x1+dx,y1+.95,z1+dz]
    w.tube(brass,[a,b],.048,8)
    for(let i=0;i<=6;i++){
      const u=i/6
      w.cyl(brass,a[0]+u*(x1-x0),y0+rise*u+.44,a[2]+u*(z1-z0),.029,.029,1.08,10)
    }
    w.solid((x0+x1)/2+dx,(z0+z1)/2+dz,across?run:.05,across?.05:run)
  }
  const floor=w.floor
  w.floor=(x,z)=>{
    const u=across?(x-x0)/(x1-x0):(z-z0)/(z1-z0)
    if(u>=0&&u<=1&&Math.abs(across?z-z0:x-x0)<=half)return y0+rise*u
    return floor(x,z)
  }
}

// The 1970s dream-spa kit shared by both bathhouses: travertine pilasters,
// shell niches, glazed mosaic and the stepped wells of the cloud skylights.
type Spa={collar:ReturnType<typeof kit>,pilaster:ReturnType<typeof kit>,niche:ReturnType<typeof kit>,
  band:ReturnType<typeof kit>,reveal:ReturnType<typeof kit>,sky:T.Material,wells:[number,number,number,number,number][]}
const spas=new WeakMap<World,Spa>()
function spa(w:World){
  let s=spas.get(w)
  if(!s){
    const stone=masonry(w,{rough:.66,glow:.2,rim:.22,flare:'#ffd7a6',gain:.45})
    s={collar:kit(w,'OculusCollar',finish(w,'well',{rough:.6,glow:.34}),24,false),
      pilaster:kit(w,'SpaPilaster',stone,40),
      niche:kit(w,'SpaNiche',masonry(w,{rough:.42,glow:.55,rim:.2,flare:'#ffe2a8',gain:.9}),14,false),
      band:kit(w,'MosaicBand',masonry(w,{rough:.22,glow:.34,rim:.3,flare:'#c9f8ff',gain:1.5,speed:7}),96,false),
      reveal:kit(w,'ArchReveal',stone,12,false),sky:skyWell(w),wells:[]}
    spas.set(w,s)
  }
  return s
}

// A recessed oculus: the sky sits at the head of a stepped well, so it
// slides against the rim as the visitor passes below.
function skylight(w:World,x:number,y:number,z:number,r:number,stretch=1){
  const {collar,sky,wells}=spa(w)
  const top=y+.05,depth=r*.42
  wells.push([x,top,z,r*stretch,r])
  collar(x,top,z,'#fff1e4',0,[r*stretch,depth,r])
  const pane=w.mesh(new T.CircleGeometry(.865,48),sky,x,top+.83*depth,z)
  pane.rotation.x=pi/2;pane.scale.set(r*stretch,r,1);pane.castShadow=false;pane.userData.live=true
  w.glow('#9fd4ff',x,y-.22,z,4.2*r,.09)
  w.beam('#a6d2ff',x,y*.5,z,r*.9,r*2.2,y-.1,.05)
  lightPool(w,'#8fc4ff',x,.031,z,r*2.4,r*2.4,.15)
}

/** A ceiling slab whose underside is at `y`, pierced by every skylight
 * well already set into that height. */
function roof(w:World,c:T.Material|string,x:number,y:number,z:number,width:number,depth:number,thick:number){
  const shape=new T.Shape()
  shape.moveTo(-width/2,-depth/2);shape.lineTo(width/2,-depth/2);shape.lineTo(width/2,depth/2);shape.lineTo(-width/2,depth/2);shape.closePath()
  for(const [a,top,b,rx,rz] of spa(w).wells){
    if(Math.abs(top-y)>.12||Math.abs(a-x)>width/2-rx||Math.abs(b-z)>depth/2-rz)continue
    const hole=new T.Path()
    hole.absellipse(a-x,z-b,rx*1.03,rz*1.03,0,pi*2,true)
    shape.holes.push(hole)
  }
  const slab=w.mesh(new T.ExtrudeGeometry(shape,{depth:thick,bevelEnabled:false,curveSegments:28}),c,x,y,z)
  slab.rotation.x=-pi/2;slab.castShadow=false
  return slab
}
/** A wall with real arched recesses; each receives a shell niche. `s` is
 * the side of the room the wall stands on, its face turned inward. */
function nicheWall(w:World,x:number,s:number,z0:number,z1:number,height:number,niches:number[],c:T.Material|string,scale=1.5){
  const shape=new T.Shape()
  shape.moveTo(z0,0);shape.lineTo(z1,0);shape.lineTo(z1,height);shape.lineTo(z0,height);shape.closePath()
  for(const z of niches){
    const u=-s*z,r=.6*scale,sill=.92*scale,spring=2.5*scale
    const hole=new T.Path()
    hole.moveTo(u-r,sill);hole.lineTo(u-r,spring);hole.absarc(u,spring,r,pi,0,true);hole.lineTo(u+r,sill);hole.closePath()
    shape.holes.push(hole)
    spa(w).niche(x,0,z,'#ffffff',-s*pi/2,scale)
  }
  const wall=w.mesh(new T.ExtrudeGeometry(shape,{depth:.4,bevelEnabled:false,curveSegments:20}),c,x,0,0)
  wall.rotation.y=s*pi/2
  return wall
}
/** Mosaic frieze from a to b along a wall whose face looks along `yaw`. */
function frieze(w:World,a:[number,number],b:[number,number],y:number,yaw:number,tint='#ffffff',height=.8){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(len/(height*4)))
  for(let i=0;i<n;i++){
    const u=(i+.5)/n
    spa(w).band(a[0]+(b[0]-a[0])*u,y,a[1]+(b[1]-a[1])*u,tint,yaw,[len/n/2,height/.5,1])
  }
}
/** Caustic light wrapped round a column. */
function sleeve(w:World,m:T.Material,x:number,y:number,z:number,r:number,h:number){
  const mesh=w.mesh(new T.CylinderGeometry(r,r,h,28,1,true),m,x,y,z)
  mesh.castShadow=false;mesh.userData.live=true
}

function column(w:World,x:number,z:number,h:number,c:string){
  const profile=[[.64,0],[.64,.11],[.55,.14],[.52,.23],[.5,1.33],[.47,1.43],[.456,h-.96],[.47,h-.81],[.56,h-.64],[.76,h-.43],[1.17,h-.17],[1.27,h-.09],[1.27,h]]
  w.mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),56),w.mat(c,'ceramic',.073),x,0,z)
  w.round(x,z,.62)
  shade(w,x,.026,z,1.55,1.43)
}

function bathers(w:World){
  w.light('#ccd1ff','#bb7d9a',.91,'#b3bffc',2.47,[-5,8,-14])
  w.sky('#020117','#141626',null,true)
  w.fog('#1b173c',13,64)
  w.start=[-3.78,1.31,9.81];w.look=[-.33,1.89,-6.2];w.fov=46
  w.path=[w.start,[-1.28,1.31,7.63],[2.5,1.34,2.4],[4.91,1.64,-2.16],[5.66,1.69,-8],[5.81,1.7,-12],[5.7,1.67,-16]]
  w.gaze=[w.look,[-2,1,-7],[-2,2,-6],[0,2.4,-9],[2,4,-10],[5,2,-16],[5.7,2,-18]]
  w.bounds=[-13.6,13.6,-16.6,17]
  w.wakes.immerse()
  w.floor=basin(w,0,1.61,4.4,9.37,2.47,'#d7b597','#81445c','#5469ed')
  const kits=spa(w),ripple=waterLight(w,'#9fc8ff',.8,2.4),soffit=waterLight(w,'#8fd8ff',.36,1.7,.8)
  for(const s of sides){
    // Plum plaster walls to the full height of the hall, cut with shell
    // niches between travertine pilasters under a turquoise-and-gold frieze.
    nicheWall(w,14.8*s,s,-18,18,8.6,s>0?[-12,-6,9.6]:[-12,-6,0,6,12],w.mat('#70465a','plaster',.07))
    for(const z of s>0?[-15,-9,-3,1.2,6.8,12.4]:[-15,-9,-3,3,9,15])kits.pilaster(14.8*s,0,z,'#f6e2c8',-s*pi/2,[1.3,8.6/6,1.3])
    frieze(w,[14.77*s,-18],[14.77*s,18],5.55,-s*pi/2)
    const upper=w.box(w.mat('#3a2440','plaster',.05),4.76*s,10.3,0,.32,3.4,36)
    upper.castShadow=false
    frieze(w,[4.59*s,-18],[4.59*s,18],9.1,-s*pi/2,'#fff0dc',.7)
    causticPanel(w,ripple,14.76*s,3,1.6,32,5.8,-s*pi/2)
    causticPanel(w,ripple,4.58*s,10.5,1.6,30,2.6,-s*pi/2)
    causticPanel(w,soffit,10*s,8.585,1.6,10.4,32,0,pi/2)
    const x=6.9*s
    for(const z of [-3,6,14]){
      if(z===-3&&s===-1)continue
      if(s===-1&&z===6){column(w,-6.29,2.91,8.65,'#d67aa2');sleeve(w,ripple,-6.29,3.4,2.91,.54,5.4);continue}
      column(w,x,z,8.65,'#d67aa2');sleeve(w,ripple,x,3.4,z,.54,5.4)
    }
    for(const z of [-9,1,10])skylight(w,10*s,8.55,z,1.43)
    roof(w,'#100d16',10*s,8.6,0,10.8,36,.4)
  }
  w.box(w.mat('#4d3048','plaster',.06),0,2.2,-18,31,4.45,1)
  // The wall behind the bather was bare. It takes up the hall's order:
  // pilasters, the frieze at the height of the side walls, two shell niches.
  const entry=new T.Shape()
  entry.moveTo(-15.5,0);entry.lineTo(15.5,0);entry.lineTo(15.5,7.2);entry.lineTo(-15.5,7.2);entry.closePath()
  for(const x of [-7.2,7.2]){
    const r=.9,sill=1.38,spring=3.75,hole=new T.Path()
    hole.moveTo(x-r,sill);hole.lineTo(x-r,spring);hole.absarc(x,spring,r,pi,0,true);hole.lineTo(x+r,sill);hole.closePath()
    entry.holes.push(hole)
    kits.niche(x,0,17.5,'#ffffff',pi,1.5)
  }
  w.mesh(new T.ExtrudeGeometry(entry,{depth:.4,bevelEnabled:false,curveSegments:20}),w.mat('#4d3048','plaster',.06),0,0,17.5)
  w.box(w.mat('#4d3048','plaster',.06),0,3.6,18.2,31,7.2,.6)
  for(const x of [-13.2,-9.8,-4.6,4.6,9.8,13.2])kits.pilaster(x,0,17.5,'#f6e2c8',pi,[1.1,7.2/6,1.1])
  frieze(w,[-14.6,17.47],[14.6,17.47],5.55,pi)
  for(const x of [-13.2,-9.4,1.4,9.4,13.2])kits.pilaster(x,0,-17.5,'#f6e2c8',0,[1.1,4.46/6,1.1])
  frieze(w,[-14.6,-17.47],[14.6,-17.47],3.72,0)
  // The raised nave closes over the pool; its far end stays open to the night.
  causticPanel(w,soffit,0,11.965,1.6,9,30,0,pi/2)
  // A distant star wall and the small crowns beyond the curving parapet.
  for(let i=0;i<32;i++){
    const x=(w.rand()-.5)*86
    w.cyl(w.mat(i%2?'#7369a8':'#995595','plaster',.28),x,1,-25-w.rand()*15,.05,4+w.rand()*6,9+w.rand()*15,7)
  }
  skylight(w,0,11.93,-11,3.56,1.18)
  roof(w,'#100d16',0,11.98,0,9.84,36,.4)
  w.glow('#788aea',0,10.68,-11,15,.31)
  w.point('#b0c1ff',0,5,0,62,15)
  lightPool(w,'#5168ee',-.42,-.141,1.42,7,13,.37)
  w.point('#fa83b1',8,3,-8,58,12)
  w.point('#ff845c',-8,4,11,45,11)
  w.point('#ffb87d',1.4,6.1,-7,18,8)
  const melon=w.mat('#e68946','ceramic',.18)
  for(const s of sides){
    const x=s>0?12.4:-4.7
    const profile=new T.Shape()
    profile.moveTo(-4.18,s<0?.36:-2);profile.bezierCurveTo(-4.3,1.6,-2.8,4.3,1.3,4)
    profile.bezierCurveTo(3.75,3.7,4.56,2,4.36,s<0?.36:-2);profile.closePath()
    // The balcony drums are tiled like the hall, with a pale course under the
    // parapet. A satin glaze: a mirror one drew the lamps as bright slits.
    const glaze=w.mat('#4a2c50','tile');glaze.roughness=.66
    cut(w,profile,glaze,4.95,x,4.95,-14.21,.14).rotation.x=pi/2
    cut(w,profile,w.mat('#e9c9a8','ceramic',.1),.09,x,4.7,-14.21,.02).rotation.x=pi/2
    cut(w,profile,melon,.68,x,5.63,-14.21,.18).rotation.x=pi/2
    if(s<0)w.solid(x,-11.99,8.97,3.71,-100,4.91)
    else w.solid(x,-13.1,8.97,5.92)
    for(let j=0;j<2;j++){
      const b=x+(j-.5)*1.64
      for(let k=0;k<3;k++){
        w.ball(w.mat(j?'#aece80':'#be7abb','ceramic',.19),b,6.14+k*.44,-12.06,.55-k*.11,.36-k*.043,.55-k*.11)
      }
    }
  }
  // A rear stair emerges on the warm parapet behind the curved chute.
  // Its landing turns toward the opening in the balustrade.
  chuteSteps(w,[4.1,0,-14.72],[-1.88,5.824,-14.72],true)
  const prior=w.floor
  w.floor=(x,z)=>x< -1.88&&x> -3.4&&z< -12.9&&z> -15.53?5.824:prior(x,z)
  const rail=w.mat('#f5b773','metal',.28)
  w.box(melon,-2.61,2.911,-14.12,1.464,5.822,2.67)
  w.solid(-3.34,-14.12,.1,2.74)
  w.solid(-2.61,-15.44,1.48,.06)
  w.solid(-1.88,-13.56,.08,.91)
  for(const x of [-3.34,-1.88]){
    const z=x< -2?-15.44:-14.0
    w.tube(rail,[[x,6.76,z],[x,6.76,-13.21],[x,6.62,-13.07],[x,5.77,-13.07]],.052)
  }
  w.tube(rail,[[-3.34,6.76,-15.44],[-1.88,6.76,-15.44]],.052)
  w.point('#ffe1a3',1.8,4.32,-14.81,10,7)
  const main=slide(w,'#ff6327',[[-2.61,5.87,-12.97],[-2.13,5.76,-11.82],[.02,5.27,-11.33],[1.54,4.34,-10.65],[3.72,3.32,-9.41],[3.32,2.34,-7.2],[1.51,1.54,-6.49],[.14,.47,-5.78],[-.17,-.18,-4.58]],1.37,'#e76930')
  w.rides.add([-2.61,5.824,-13.51],main,[-.42,-.147,-3.11],3.87)
  w.solid(.94,-8,7.92,5.45)
  w.solid(.21,-5.17,3.54,1.16)
  w.plunge(-.19,-.147,-4.36,.98,.69,-.23,1.1)
  w.mist('#c2d7ff',-.19,.05,-4.44,4.8,1.3,.57)
  // Two stepped, oblique weirs put the near end to the left of the viewer.
  const yaw=.91
  for(const [x,z,h,width] of [[-8.78,-6.17,5.75,12.35],[-7.38,-4.47,3.04,13.8]]){
    const wall=w.box('#281d30',x-Math.sin(yaw)*1.39,h*.5,z-Math.cos(yaw)*1.39,width,h,2.78)
    wall.rotation.y=yaw
    const upper=h>5,depth=upper?1.84:2.48,level=upper?3.084:.067
    const px=x+Math.sin(yaw)*depth*.48,pz=z+Math.cos(yaw)*depth*.48
    const trough=w.water(px,level,pz,width-.18,depth,'#506193')
    trough.rotation.order='YXZ';trough.rotation.y=yaw
    const lip=w.box(w.mat('#544764','ceramic'),x-Math.sin(yaw)*.16,h-.18,z-Math.cos(yaw)*.16,width,.24,.31)
    lip.rotation.y=yaw
    if(upper){
      const reservoir=w.water(x-Math.sin(yaw)*1.51,h+.05,z-Math.cos(yaw)*1.51,width-.2,2.33,'#485784')
      reservoir.rotation.y=yaw
      const rim=w.box('#594258',x-Math.sin(yaw)*2.71,h,z-Math.cos(yaw)*2.71,width,.37,.18)
      rim.rotation.y=yaw
      for(const s of sides){
        const edge=w.box('#594258',x-Math.sin(yaw)*1.39+s*Math.cos(yaw)*(width*.5-.053),h,
          z-Math.cos(yaw)*1.39-s*Math.sin(yaw)*(width*.5-.053),.18,.34,2.78)
        edge.rotation.y=yaw
      }
    }else{
      const curb=w.box(w.mat('#84536a','ceramic'),x+Math.sin(yaw)*2.46,.059,z+Math.cos(yaw)*2.46,width+.17,.156,.23)
      curb.rotation.y=yaw
    }
    for(const s of sides){
      const end=w.box('#594258',px+s*Math.cos(yaw)*(width*.5-.02),level,pz-s*Math.sin(yaw)*(width*.5-.02),.23,.25,depth+.07)
      end.rotation.y=yaw
    }
    w.fall(x+.01,h+.055,z+.01,width-.3,h+.055-level,yaw,'#a8b5dc',false,'weir')
    for(let i=-7;i<=7;i++){
      const a=x+Math.cos(yaw)*i,b=z-Math.sin(yaw)*i
      w.round(a,b,.94)
      w.round(a-Math.sin(yaw)*1.99,b-Math.cos(yaw)*1.99,.91)
    }
  }
  // A glazed lotus rides the water where the plain float sat.
  const glaze=masonry(w,{rough:.2,glow:.22,rim:.55,flare:'#d9ffe9',gain:1.3,mode:'rise'})
  glaze.color.set('#8fe0b6')
  const lotus=cast(w,'SpaLotus',glaze,3.72,-.11,-4.86,.9)
  lotus.castShadow=lotus.receiveShadow=true
  w.tick(t=>{lotus.position.y=-.11+.028*Math.sin(t*.9);lotus.rotation.y=t*.06})
  w.round(3.72,-4.86,.84)
  immersion(w)
  // Steam lies over the water and stands at each plunge. A sung note
  // sends one bright ring the length of the pool.
  for(const [x,z] of [[-2.6,6.2],[2.4,2.2],[-1.5,-1.4],[2.8,8.6],[0,11.2]])veil(w,x,-.14,z,5.6,3.5,'#ffd9c6',.13,.7,1)
  veil(w,-.19,-.14,-4.1,4.2,4.4,'#ffe3d2',.3,1.2)
  veil(w,-7.38+Math.sin(yaw)*2.3,.07,-4.47+Math.cos(yaw)*2.3,9.5,3.2,'#dfe6ff',.2,1.1)
  veil(w,-8.78+Math.sin(yaw)*1.5,3.1,-6.17+Math.cos(yaw)*1.5,8.5,2.7,'#dfe6ff',.16,1.1)
  ripples(w,0,-.134,1.61,8.6,18.5,'#7fe9ff',.5,[[-.19,-4.36,1]],.7)
  for(let i=0;i<3;i++){
    const z=8-i*8
    w.cyl('#db6350',12,3.7,z,.48,.48,7.4)
    for(const y of [2.4,5.1,7.5])w.cyl('#dc7956',12,y,z,2.2,2.1,.41,48)
    w.round(12,z,.54)
  }
  w.gate(w.next,5.7,0,-16,'#e99872',3,4)
  w.gate(w.prev,0,0,16.75,'#df8adb',4,5,pi)
  w.gate('mall',13.5,0,4,'#9b93ed',3.3,4.3,-pi/2)
  w.sound('falls',-9,1.7,-3);w.sound('pool',-1,0,-5)
}

function gallery(w:World){
  w.light('#ccd1ff','#ad777b',1.1,'#eed0a6',1.72,[7,15,-9])
  w.sky('#1b1552','#7d749a','#ff9aa1')
  w.fog('#1b1431',17,49)
  w.bounds=[-12,12,-22,14.8]
  w.start=[3.42,2.11,7.52]; w.look=[-.38,2.26,-7.2];w.fov=47
  w.path=[w.start,[2.93,1.67,4.58],[.18,1.29,1.36],[-3.13,1.27,-1.23],[-5.48,1.67,-4],[-5.13,1.7,-9],[-3.46,1.68,-12.1],[0,1.8,-17],[0,3.04,-21.5]]
  w.gaze=[w.look,[-.5,2,-6.5],[1.84,2.2,-6.5],[1.8,1.66,-6.5],[-3.4,2.7,-11],[-2,2.6,-16],[3.6,2.8,-17],[0,3,-21],[0,3,-24]]
  const wade=basin(w,-1.26,2.68,3.61,6.53,1.61,'#b3b6a6','#362737','#5742d1')
  w.floor=(x,z)=>wade(x,z)+T.MathUtils.clamp((-z-17)*.28,0,1.4)
  const terra=w.mat('#e27a46','plaster',.16),mint=w.mat('#86c2a4','tile',.07)
  const kits=spa(w),ripple=waterLight(w,'#a9baff',.8,2.4),soffit=waterLight(w,'#9fd0ff',.3,1.7,.8)
  // The wall you came in by was a bare plane once you turned round. It now
  // holds four of the spa's shell niches between and beside the doors.
  const entry=new T.Shape()
  entry.moveTo(-15,0);entry.lineTo(15,0);entry.lineTo(15,6);entry.lineTo(-15,6);entry.closePath()
  for(const x of [-10.6,4.6,7.6,10.6]){
    const r=.6*1.3,sill=.92*1.3,spring=2.5*1.3,hole=new T.Path()
    hole.moveTo(x-r,sill);hole.lineTo(x-r,spring);hole.absarc(x,spring,r,pi,0,true);hole.lineTo(x+r,sill);hole.closePath()
    entry.holes.push(hole)
    kits.niche(x,0,15.5,'#ffffff',pi,1.3)
  }
  w.mesh(new T.ExtrudeGeometry(entry,{depth:.4,bevelEnabled:false,curveSegments:20}),w.mat('#a67078','plaster'),0,0,15.5)
  w.box('#a67078',0,3,16.2,30,6,.6)
  // The cut-out runs through the whole wall. Notice the slipping asymmetry
  // of the lip against the glassy blue runnel and its recessed dark cove.
  const gate=new T.Shape()
  gate.moveTo(-2.87,0);gate.lineTo(-2.87,5.78);gate.lineTo(-2.62,5.78);gate.lineTo(-2.62,5.25);gate.lineTo(2.94,5.25);gate.lineTo(2.94,5.78);gate.lineTo(3.21,5.78);gate.lineTo(3.21,0)
  gate.lineTo(1.49,0);gate.lineTo(1.49,1.24)
  gate.bezierCurveTo(3.44,2.08,2.97,4.63,.93,4.88)
  gate.bezierCurveTo(-1.32,5.21,-2.68,4.14,-2.58,2.24)
  gate.lineTo(-1.94,2.24);gate.bezierCurveTo(-1.36,2.24,-1.13,1.92,-1.17,1.72)
  gate.bezierCurveTo(-1.22,1.3,-1.28,1.37,-1.5,.87);gate.lineTo(-1.5,0);gate.closePath()
  cut(w,gate,terra,1.7,0,0,-9.41,.096)
  frieze(w,[-2.6,-7.6],[2.92,-7.6],5.515,0,'#ffffff',.5)
  for(const x of [-2.92,3.26])kits.pilaster(x,0,-7.62,'#f6e2c8',0,[.7,5.8/6,.7])
  causticPanel(w,ripple,.2,2.7,-7.59,6.2,5,0)
  // The door in the grotto is a real arch. Its far side is reached from
  // the second pool hall, below the soft light from the last skylight.
  const back=new T.Shape()
  back.moveTo(-2.87,0);back.lineTo(3.23,0);back.lineTo(3.23,5.72);back.lineTo(-2.87,5.72);back.closePath()
  const door=new T.Path()
  door.moveTo(-.22,2.77);door.lineTo(-.22,4.02)
  door.absarc(.72,4.02,.94,pi,0,true)
  door.lineTo(1.66,2.77);door.closePath()
  back.holes.push(door)
  cut(w,back,'#3c2342',.34,0,0,-10.26,.051)
  w.solid(.16,-8.84,6.14,3.11)
  const cove=new T.Shape()
  cove.moveTo(2.97,.04);cove.lineTo(2.97,5.21);cove.lineTo(1.64,5.21)
  cove.bezierCurveTo(1.91,4.16,2.53,3.6,1.48,2.31)
  cove.quadraticCurveTo(-1.16,1.45,-1.23,.04);cove.closePath()
  cut(w,cove,w.mat('#ee662c','ceramic',.34),.45,0,0,-9.85,.13)
  w.arch('#713c48',.72,2.72,-9.77,1.78,2.17,.155,.38)
  w.box(terra,.72,1.475,-10.12,1.72,2.95,1.37)
  chuteSteps(w,[.72,0,-15.71],[.72,2.97,-10.84])
  const chute=slide(w,'#ec7742',[[.72,2.97,-9.55],[.61,2.33,-8.92],[.32,1.82,-8.31],[.14,1.42,-7.51],[-.28,.84,-6.39],[-.92,.17,-4.99],[-1.12,-.071,-3.69]],1.16,'#335ae0',true)
  w.rides.add([.72,2.97,-11.03],chute,[-1.26,-.147,-2.12],3.4)
  w.solid(-.45,-5.64,3.51,3.54)
  w.fall(-1.11,.103,-3.65,2.12,.25,0,'#b9d1ff',false,'slide')
  w.mist('#b9d8fa',-1.1,.16,-3.24,2.79,1.26,.56)
  lightPool(w,'#9295ff',-1.06,-.121,-2.96,2.5,2.21,.74)
  w.point('#96acff',-.43,2.74,-5.3,11,7)
  lightPool(w,'#5947fd',-.64,-.136,1.36,5.5,8.48,.5)
  // Recessed silver curtain, with a continuous swept chartreuse return
  // rounding into the footbath. The flowing surface stays almost vertical.
  const flank=new T.Shape()
  flank.moveTo(5.81,.06)
  flank.bezierCurveTo(6.88,.75,7.43,3.29,7.48,5.64)
  flank.lineTo(11.45,5.64);flank.lineTo(11.45,0);flank.closePath()
  // A shell niche is let into the jade tile above the planter.
  const recess=new T.Path()
  recess.moveTo(9.6-.87,1.334);recess.lineTo(9.6-.87,3.625);recess.absarc(9.6,3.625,.87,pi,0,true);recess.lineTo(9.6+.87,1.334);recess.closePath()
  flank.holes.push(recess)
  cut(w,flank,mint,1.82,0,0,-9.62,.12)
  kits.niche(9.6,0,-7.69,'#ffffff',0,1.45)
  frieze(w,[7.78,-7.67],[11.42,-7.67],5.2,0,'#ffffff',.56)
  causticPanel(w,ripple,8.7,2.9,-7.66,5.4,5.2,0)
  w.box(w.mat('#302a48','tile'),5.6,2.79,-10.62,5.33,5.58,.58)
  w.box('#34233b',5.42,5.58,-8.11,4.24,.39,1.13)
  w.cyl(w.mat('#9b9ba8','metal'),5.45,5.32,-7.86,.058,.058,4.53).rotation.z=pi/2
  w.box('#352e4a',5.17,.029,-7.48,3.96,.063,1.68)
  w.water(4.96,.083,-8.51,3.52,3.65,'#656191')
  w.box(w.mat('#865367','ceramic'),5.23,.085,-6.69,4.19,.156,.13)
  // An inset planter casts a low, irregular silhouette beside the mint return.
  const ledge=new T.Shape()
  ledge.moveTo(7.87,-7.66);ledge.lineTo(11.62,-7.66);ledge.lineTo(11.62,-6.14)
  ledge.quadraticCurveTo(8.13,-6.01,7.87,-7.12);ledge.closePath()
  cut(w,ledge,'#44532b',.42,0,.42,0,.061).rotation.x=pi/2
  for(let i=0;i<34;i++){
    const x=8.24+2.94*w.rand(),z=-6.93+w.rand()*.48
    const h=.29+w.rand()*.31
    w.cyl('#295234',x,.42+h/2,z,.028,.022,h,8)
    const m=i%3?'#fb9279':'#e4b75f'
    for(let j=0;j<5;j++){
      const a=j*1.257
      const petal=w.mesh(new T.IcosahedronGeometry(.073,1),m,x+.05*Math.sin(a),.42+h,z+.05*Math.cos(a))
      petal.scale.y=.61
    }
  }
  w.solid(9.86,-6.71,3.88,1.5)
  w.fall(5.49,5.35,-7.91,4.59,5.267,0,'#9997b4',true,'silver',[-.88,1.14])
  // The return encloses a second, dimmer chamber. Leave the water itself
  // permeable, with low tile and a continuous pool on both sides.
  w.solid(8.76,-8.22,5.86,3.16)
  w.solid(5.6,-10.62,5.33,.59)
  w.solid(3.21,-8.76,.18,3.61)
  w.box(w.mat('#463d61','tile'),3.21,2.8,-8.93,.18,5.61,3.11)
  w.box(w.mat('#463d61','tile'),6.08,2.8,-9.91,.56,5.61,1.21)
  w.box(w.mat('#514056','ceramic'),4.54,5.51,-9.46,2.78,.18,1.93)
  const pearl=w.mat('#e2d5a5','flat',.83)
  w.box(pearl,4.54,4.46,-10.29,2.51,.045,.086)
  for(const x of [3.6,4.2,4.8,5.4]){
    w.cyl(w.mat('#796187','ceramic'),x,1.87,-10.33,.071,.089,3.77,16)
    w.ball(pearl,x,3.8,-10.29,.085)
  }
  w.point('#adc8fb',4.42,3.13,-9.39,7.6,4.1)
  const visitor=w.camera.position
  w.tick((_,dt)=>{
    const {x,y,z}=visitor
    const inside=T.MathUtils.smoothstep(x,3.12,3.53)*(1-T.MathUtils.smoothstep(x,5.72,6.17))*
      T.MathUtils.smoothstep(z,-10.62,-10.01)*(1-T.MathUtils.smoothstep(y,4.78,5.4))
    const fall=inside*(1-T.MathUtils.smoothstep(Math.abs(z+7.86),.059,.54))
    const shelter=inside*T.MathUtils.smoothstep(-z,7.69,8.48)
    w.rides.cocoon=T.MathUtils.damp(w.rides.cocoon,shelter,5.4,dt)
    w.rides.moisture=Math.max(w.rides.moisture,.83*fall)
  })
  w.point('#adeac1',6.88,2.46,-4.36,23,9)
  const lintel=new T.Shape()
  lintel.moveTo(3.26,5.63);lintel.lineTo(3.26,5.95);lintel.lineTo(10.75,5.95);lintel.lineTo(10.75,5.63)
  lintel.bezierCurveTo(8.37,5.63,7.45,5.84,6.86,5.93);lintel.bezierCurveTo(6.23,5.8,5.84,5.64,3.26,5.63)
  cut(w,lintel,'#271a29',1,0,0,-8.89,.008)
  // The planter is glazed like the niche wall and capped with a pale coping.
  w.box(w.mat('#5c8f7d','tile',.04),-9.64,1.0,-7.86,4.72,2.0,.63)
  w.box(w.mat('#efe3c8','ceramic',.06),-9.64,2.04,-7.86,4.86,.09,.77)
  w.box(w.mat('#3c2342','tile'),-9.64,2.53,-9.16,4.72,5.06,.65)
  const relief=new T.Shape()
  relief.moveTo(-2.61,0);relief.lineTo(-2.61,.62)
  relief.bezierCurveTo(-.85,3.13,.42,1.56,2.58,.81)
  relief.lineTo(2.59,0);relief.closePath()
  cut(w,relief,w.mat('#435abe','flat',-.51),.21,-9.55,2.06,-8.71,.014)
  for(let i=0;i<11;i++){
    const heights=[.41,.84,.52,.76,.44,.49,.21,.38,.31,.28,.18]
    const x=-11.76+i*.41,h=heights[i]
    w.ball(w.mat(i%3?'#2f5a34':'#3f6c3a','grass'),x,2.08,-8.05,.27,h,.27)
  }
  w.arch('#61453b',-5.21,0,-10.59,3.74,4.27,.41,.81)
  for(const s of sides)w.solid(-5.21+2.08*s,-10.59,.43,.83)
  w.solid(-9.64,-8.5,4.72,2.04)
  for(const z of [-3.75,5.8,12.41]){
    for (const x of [-9,-3,3.5,9])skylight(w,x,5.93,z,.86+w.rand()*.31,1.45)
  }
  for(const z of [-12,-17,-21])for(const x of [-8,0,8])skylight(w,x,6.23,z,.67,1.19)
  roof(w,'#0d0911',0,5.98,1,30,30,.32)
  roof(w,'#0d0911',0,6.28,-18,30,10,.3)
  for(const s of sides){
    w.box('#684854',14*s,3,-3,1,6,40)
    causticPanel(w,ripple,13.48*s,2.9,-2,30,5.4,-s*pi/2)
    for(const z of [-12.5,-6,0,6,12.4])kits.pilaster(12.4*s,0,z,'#f6e2c8',-s*pi/2,[.62,5.96/6,.62])
    for(const z of [-3,9]){
      veil(w,10.69*s,.1,z,3.2,2.9,'#e4e9ff',.2,1.1)
    }
    veil(w,5.36*s,.08,-15.3,3,2.4,'#e4e9ff',.18,1.1)
    for(const z of [-19,-13])sleeve(w,ripple,4*s,3.1,z,.53,4.4)
    for(const z of [-16,-9,-3,3,9]){
      w.arch('#b88a77',12.89*s,0,z,4.5,5,.64,1,pi/2)
      kits.reveal(12.385*s,0,z,'#f3d8bc',-s*pi/2,2.25)
      if(z!==3&&z!==-16&&z!==-9){
        w.box('#4c3441',12.76*s,4.74,z,1.39,.24,3.8)
        w.cyl(w.mat('#a18194','metal'),12.1*s,4.79,z,.077,.077,3.66).rotation.x=pi*.5
        w.water(10.69*s,.091,z,2.98,4.45,'#6463af',true)
        const rim=w.mesh(new T.TorusGeometry(1,.071,10,64),w.mat('#996674','ceramic'),10.69*s,.085,z)
        rim.rotation.x=pi*.5;rim.scale.set(1.48,2.24,1.2)
        w.fall(12.1*s,4.9,z,3.3,4.809,-s*pi/2,'#acbaf0',false,'sluice')
      }
    }
    for(const z of [-19,-13])column(w,4*s,z,6.34,'#e4b7a4')
    const flight=slide(w,s===1?'#c5ed76':'#fa89ad',[[10.9*s,3.81,-13.86],[10.49*s,3.38,-12.97],[9*s,2,-13],[7.8*s,.35,-14],[6*s,.11,-15]],1.08,'#5158d5')
    const outlet=s*Math.atan2(-1.8,-1)
    w.water(5.36*s,.075,-15.34,3.52,3.26,'#5757a3',true)
    const rim=w.mesh(new T.TorusGeometry(1,.058,10,64),w.mat('#996674','ceramic'),5.36*s,.075,-15.34)
    rim.rotation.x=pi*.5;rim.scale.set(1.76,1.63,1.43)
    w.fall(6*s,.242,-15,1.91,.167,outlet,'#b9d1ff',false,'slide')
    w.solid(s*7.89,-14,4.58,4)
    w.solid(s*10.91,-12.83,1.61,1.67)
    w.box(terra,10.9*s,1.87,-13.63,1.44,3.74,1.32)
    chuteSteps(w,[10.9*s,.938,-20.35],[10.9*s,3.78,-14.28])
    w.rides.add([10.9*s,3.78,-14.46],flight,[4.82*s,.075,-15.64],3.21)
    // The orange discs lie 4 mm over the violet ones they overlap.
    for(let j=0;j<4;j++)w.cyl(j%2?'#fc8137':'#765389',s*(4.7+j*1.7),.018+(j%2)*.004,-11,1.28,1.28,.03,32)
  }
  for(let i=0;i<10;i++){
    const width=10-.45*i
    w.box(terra,0,.14*i,-17.25-.5*i,27,.28,.5)
    w.box(w.mat('#ffa690','flat',.83),0,.14*i+.101,-16.989-.5*i,width,.05,.038)
  }
  w.box(terra,0,1.31,-22.4,27,.16,1.1)
  w.point('#8384ee',-3,3,1,21,10)
  w.point('#ffbd87',-5.2,4.26,-4.62,18,8)
  frieze(w,[-14,15.47],[14,15.47],5.1,pi)
  causticPanel(w,soffit,0,5.945,1,27,29,0,pi/2)
  for(const [x,z] of [[-2.6,6.2],[-.2,2.2],[-2.2,-.6],[.4,7.6]])veil(w,x,-.14,z,4.6,3.1,'#ffe0cc',.12,.7,1)
  veil(w,-1.1,-.14,-3.1,3.1,3.5,'#e9ecff',.28,1.2)
  veil(w,5.3,.09,-7.2,4.7,3.5,'#e4e9ff',.2,1.1)
  ripples(w,-1.26,-.134,2.68,7,12.8,'#8fd6ff',.45,[[-1.11,-3.4,1]],.7)
  // Silver Pools answers a sung note with curtains of pale light that
  // rise from both long edges of the basin and fall away again.
  const silver={value:.02}
  for(const x of [-5.02,2.5])lightCurtain(w,[x,-.05,-3.6],[x,-.05,9.1],4.6,'#cfd9ff','#ffe6f4',silver,x<0?1:-1.3)
  w.tick(()=>{silver.value=.02+.34*w.resonance.bloom.value})
  for(const [x,z,c,yaw] of [
    [.36,3.22,midnight,pi],[1.83,1.27,midnight,pi+.38],
    [-7.64,-3.42,'#e176ac',1.43],[-4.82,-5.52,'#faca36',1.38],
    [4.82,-.78,'#ff5531',-1.27],[-2.77,-3.43,'#b282c2',.36]
  ] as const){
    const y=w.floor(x,z)
    w.figure(x,y,z,c,yaw,undefined,z===-3.43?.79:1.04)
    shade(w,x,y<0?-.127:.033,z,.73,1.16,yaw)
  }
  w.gate(w.prev,0,0,14.45,'#e58bb5',4,5,pi)
  w.gate(w.next,0,1.4,-21.8,'#fcab82',4,5)
  w.gate('mall',-12,0,3,'#faac81',3,4,pi/2)
  w.gate('terrace',-6.64,0,14.4,'#e998ac',3.43,4.25,pi)
  w.gate('procession',12,0,3,'#ef90cf',3,4,-pi/2)
  w.sound('falls',5,2,-7);w.sound('pool',-1,0,-3)
}
function ritual(w:World){
  w.light('#ae9cd0','#d4737d',1.1,'#ff9b67',1.43,[6,13,-2])
  w.fog('#200f25',12,44);w.floorReflection(0)
  w.start=[0,1.67,10.25];w.look=[0,2.57,-4];w.fov=54
  w.path=[w.start,[-2,2.43,8],[-4.1,4.76,3.5],[-3.8,9.33,0],[-4.5,5.1,-4],[-2,2,-8],[0,1.67,-12]]
  w.gaze=[w.look,[0,3,0],[0,2,0],[0,.51,0],[0,2,0],[1,2,-11],[0,2,-16]]
  w.bounds=[-10.65,10.65,-13,14]
  w.box(w.mat('#ab96ba','tile'),0,-.11,0,38,.22,36)
  w.box('#10091c',0,11.75,0,38,.7,36).castShadow=false
  // The column of light leaves through an oculus open on the night: a
  // dark stepped collar, one amber line, and the stars beyond.
  const night=w.mesh(new T.CircleGeometry(3.6,96),aperture(w,'galaxy',[0,1,0],.1,'#070418'),0,11.385,0)
  night.rotation.x=-pi/2;night.castShadow=false
  ring(w,'#2c1730',0,11.36,0,3.72,.2).castShadow=false
  ring(w,'#3d2141',0,11.3,0,4.05,.13).castShadow=false
  ring(w,w.mat('#ff982d','flat',1.4),0,11.31,0,3.5,.03).castShadow=false
  for(const s of sides){
    w.box(w.mat('#64465f','tile'),s*13,5,0,.8,12,32)
    w.box('#391829',0,5,s*15,27,12,1)
    w.box(w.mat('#ff982d','flat',1.4),s*12.49,7,0,.23,.74,32)
    w.box(w.mat('#ff982d','flat',1.4),0,7,s*14.45,25,.74,.24)
    for(const z of [-7,7]){
      const x=s*8
      w.round(x,z,1.12)
      for(const y of [1,9.82]){
        w.cyl('#251125',x,y,z,1.13,1.13,2.5)
        for(const v of [-.7,.67])w.cyl(w.mat('#ff790e','flat',2),x,y+v,z,1.15,1.15,.42)
      }
      w.beam('#f59122',x,5.45,z,1,1,6.8,.63)
      w.beam('#ff7814',x,5.45,z,.51,.75,6.8,.95)
      w.mist('#ff9729',x,5,z,4,10,.61)
      w.glow('#ff5621',x,3,z,7,.6)
    }
  }
  // Lower the front fins enough to see the amber columns from the path.
  const fogCore=new T.ShaderMaterial({uniforms:{tm:w.u.tm},vertexShader:vert,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending,fragmentShader:`varying vec2 v;uniform float tm;
    ${noise}
    void main(){
      vec2 p=vec2(4.*v.x,5.*v.y-tm*.8);
      float heat=fb(p+fb(p*2.));
      gl_FragColor=vec4(1.,.26,.008,smoothstep(.22,.62,heat));
    }`})
  for(const s of sides)for(const d of sides){
    w.resonance.sacred(8*s,4,7*d,[w.cyl(fogCore,8*s,5.42,7*d,.67,.67,6.5)])
  }
  for(const s of sides) w.point('#ffa529',s*8,2,-6,39,9)
  for(let i=0;i<36;i++){
    const a=2*pi*i/36,x=Math.sin(a),z=Math.cos(a)
    if(Math.abs(x)>.31 && !(Math.abs(x)>.68 && Math.abs(x)<.87)){
      const o=w.box(['#724040','#cca080','#884c6e','#56539a','#ad7c65','#853625'][i%6],9*x,5,10*z,1.46,13,.75)
      o.rotation.order='YXZ';o.rotation.set(.22,a,0)
      // The fins lean out as they rise, so their feet stand 0.9 m inside
      // their centres: a second, low volume where a walker meets them.
      w.round(9*x,10*z,.9)
      w.round(8.2*x,9.2*z,.68,-100,1.95)
    }
    if(i%2===0)w.figure(x*3,0,z*3,robes[(i/2)%7],pi+a,undefined,1.12)
  }
  w.round(0,0,3.3,-100,3.45)
  anoint(w)
  // Embers climb the four amber pillars. A note sung at the robed circle
  // sends a slow radiance out across the floor and wakes the embers.
  const fervour={value:1}
  for(const s of sides)for(const d of sides){
    motes(w,{count:90,centre:[8*s,5.7,7*d],size:[2.7,10.6,2.7],tint:'#ff9a2a',tint2:'#fff1b4',rise:.62,sway:.3,pixels:34,energy:fervour,answer:1.5})
  }
  motes(w,{count:120,centre:[0,4,0],size:[21,7,24],tint:'#ffb650',tint2:'#f3c8ff',rise:.11,sway:.5,pixels:22,energy:.5,answer:2.2})
  const pulse=floorPulse(w,.016,34,18,3.95)
  let sung=-100
  w.resonance.heard(origin=>{
    const within=Math.hypot(origin.x,origin.z)<5.2
    pulse.born.value=sung=w.u.tm.value
    pulse.power.value=within?.62:.4
    if(within)pulse.centre.value.set(0,0);else pulse.centre.value.set(origin.x,origin.z)
  })
  w.tick(t=>{
    const age=t-sung
    fervour.value=1+(age>0&&age<8?2.4*pulse.power.value*T.MathUtils.smoothstep(age,0,.8)*(1-T.MathUtils.smoothstep(age,2.5,8)):0)
  })
  w.sound('hum',8,4,7);w.sound('falls',0,2,0,.47)
  w.gate('emerge',-5.67,0,13.21,'#fd7978',3.14,4.95,pi)
  w.gate('sanctum',5.67,0,13.21,'#ce6387',3.14,4.95,pi)
  w.gate('disc',-5.67,0,-12.36,'#918dff',3.22,5.1)
  w.gate(w.next,0,0,-12.8,'#d39afd',3.6,5.7)
  w.gate(w.prev,0,0,14,'#f49946',3.5,5.4,pi)
}
export function pools(w:World){
  if(w.id==='pool')bathers(w)
  else if(w.id==='gallery')gallery(w)
  else ritual(w)
}
