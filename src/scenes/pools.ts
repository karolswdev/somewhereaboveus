import {activity,casting,dust,lens,pillar,ripple,shaft} from '../materials/crown'
import * as T from 'three'
import {immersion} from './immersion'
import {anoint} from '../materials/ritualFx'
import {type World,type Pt} from '../world'
import {vert,noise} from '../materials/surfaces'
import {pool as lightPool, shade} from './interiorForms'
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
    block(porcelain,x,h-.024,z,half*2,.056,pitch)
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

function skylight(w:World,x:number,y:number,z:number,r:number){
  const tone=x>0?'#87cbff':'#ffb9c1'
  lens(w,x,y-.02,z,r,tone,0,pi/2)
  if(z>-11||r>2)shaft(w,[x,y-.14,z],[x*.69,-.61,z+2],.54*r,r*1.76,tone,activity(w,.14),'#b583ed')
  lightPool(w,'#79bbff',x,.031,z,r*2.4,r*2.4,.15)
}

function column(w:World,x:number,z:number,h:number,c:string){
  pillar(w,x,0,z,.72,h,c)
  w.round(x,z,.62)
  shade(w,x,.026,z,1.55,1.43)
}

function spa(w:World){
  const pool=w.id==='pool'
  for(const z of [-5,.3,4.7]){
    w.mist(z>0?'#f6c6d1':'#c3d5ff',pool?0:-1,.31,z,9,1.88,.33)
  }
  dust(w,[-1,1.8,0],[10,3.8,19],'#bce3ff',690,.21)
  const tile=w.mat('#bb6b53','tile',.17)
  for(const s of sides){
    const x=(pool?14.36:13.12)*s
    for(const z of [-12,-6,0,6,12]){
      w.arch(tile,x,0,z,5.1,5.23,.35,.74,pi/2)
      pillar(w,x,0,z+2.95,.49,5.74,'#d78969')
      lens(w,x-.04*s,3.19,z,1.19,'#ffb16b',-s*pi/2)
    }
  }
}

function bathers(w:World){
  spa(w)
  w.light('#ccd1ff','#bb7d9a',.91,'#b3bffc',2.47,[-5,8,-14])
  w.sky('#020117','#141626',null,true)
  w.fog('#1b173c',13,64)
  w.start=[-3.78,1.31,9.81];w.look=[-.33,1.89,-6.2];w.fov=46
  w.path=[w.start,[-1.28,1.31,7.63],[2.5,1.34,2.4],[4.91,1.64,-2.16],[5.66,1.69,-8],[5.81,1.7,-12],[5.7,1.67,-16]]
  w.gaze=[w.look,[-2,1,-7],[-2,2,-6],[0,2.4,-9],[2,4,-10],[5,2,-16],[5.7,2,-18]]
  w.bounds=[-13.6,13.6,-16.6,17]
  w.wakes.immerse()
  w.floor=basin(w,0,1.61,4.4,9.37,2.47,'#d7b597','#81445c','#5469ed')
  for(const s of sides){
    w.box('#301e39',15*s,2.6,0,.4,5.2,36)
    const x=6.9*s
    for(const z of [-3,6,14]){
      if(z===-3&&s===-1)continue
      if(s===-1&&z===6){column(w,-6.29,2.91,8.65,'#d67aa2');continue}
      column(w,x,z,8.65,'#d67aa2')
    }
    w.box('#100d16',10*s,8.8,0,10.8,.4,36).castShadow=false
    for(const z of [-9,1,10])skylight(w,10*s,8.55,z,1.43)
  }
  w.box(w.mat('#925763','tile',.19),0,2.2,-18,31,4.45,1)
  for(const x of [-12,-8,-4,0,10,14]){
    w.arch('#bb7c65',x,0,-17.29,3.53,5.35,.24,.4)
    lens(w,x,3.25,-17.13,1.03,'#ff9b72')
  }
  w.box('#231626',0,3.6,18,31,7.2,1)
  // A distant star wall and the small crowns beyond the curving parapet.
  for(let i=0;i<32;i++){
    const x=(w.rand()-.5)*86
    w.cyl(w.mat(i%2?'#7369a8':'#995595','plaster',.28),x,1,-25-w.rand()*15,.05,4+w.rand()*6,9+w.rand()*15,7)
  }
  skylight(w,0,11.93,-11,3.56)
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
    cut(w,profile,'#29132a',4.95,x,4.95,-14.21,.14).rotation.x=pi/2
    cut(w,profile,melon,.68,x,5.63,-14.21,.18).rotation.x=pi/2
    if(s<0)w.solid(x,-11.99,8.97,3.71,-100,4.91)
    else w.solid(x,-13.1,8.97,5.92)
    for(const d of sides){
      const b=x+d*.81
      casting(w,'Calix',w.mat('#e9b38a','ceramic',.14),b,5.84,-12.06,.56,.63,.56)
      casting(w,'Cypress',w.mat('#598269','grass',.22),b,6.36,-12.06,.36,1.63,.36)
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
  casting(w,'Calix',w.mat('#b97e69','tile',.21),3.72,-.44,-4.86,1.09,1.31,1.09)
  const pearl=casting(w,'Sconce',w.mat('#ffbb7b','ceramic',1),3.72,1.38,-4.86,.96)
  w.tick(t=>pearl.position.y=1.48+.071*Math.sin(t*.56)+.61*w.resonance.pulse.value)
  w.glow('#ffb575',3.72,1.36,-4.86,4,.45)
  for(const x of [9.07,12.36,-5.24]){
    pillar(w,x,0,-13.75,.65,5.34)
    for(const h of [1.32,3.83])w.cyl('#ad635b',x,h,-13.75,.58,.58,.22)
  }
  w.round(3.72,-4.86,.84)
  immersion(w)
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
  spa(w)
  for(const x of [7.71,11.31,-2.62])pillar(w,x,0,-7.53,.43,5.91)
  w.arch(w.mat('#ebb78a','ceramic',.24),9.48,.46,-7.57,2.77,4.49,.22,.38)
  lens(w,9.43,3.21,-7.43,.92,'#ffbd8b')
  for(const h of [.4,.62,5.32,5.57])w.box(w.mat('#bb926e','tile',.29),9.48,h,-7.57,4.04,.17,.22)
  shaft(w,[5,5.71,-7.12],[3,-.25,-3.6],.65,2.44,'#88bdff',activity(w,.16))
  w.light('#ccd1ff','#ad777b',1.1,'#eed0a6',1.72,[7,15,-9])
  w.sky('#1b1552','#7d749a','#ff9aa1')
  w.fog('#1b1431',17,49)
  w.bounds=[-12,12,-22,14.8]
  w.start=[3.42,2.11,7.52]; w.look=[-.38,2.26,-7.2];w.fov=47
  w.path=[w.start,[2.93,1.67,4.58],[.18,1.29,1.36],[-3.13,1.27,-1.23],[-5.48,1.67,-4],[-5.13,1.7,-9],[-3.46,1.68,-12.1],[0,1.8,-17],[0,3.04,-21.5]]
  w.gaze=[w.look,[-.5,2,-6.5],[1.84,2.2,-6.5],[1.8,1.66,-6.5],[0,2.9,-8],[0,2.5,-12],[4.8,2.8,-16],[0,3,-21],[0,3,-24]]
  const wade=basin(w,-1.26,2.68,3.61,6.53,1.61,'#b3b6a6','#362737','#5742d1')
  w.floor=(x,z)=>wade(x,z)+T.MathUtils.clamp((-z-17)*.28,0,1.4)
  const terra=w.mat('#dd744f','tile',.17),mint=w.mat('#619d8b','tile',.18)
  w.box('#a67078',0,3,16,30,6,1)
  w.box('#0d0911',0,6.12,1,30,.32,30).castShadow=false
  w.box('#0d0911',0,6.44,-18,30,.28,10).castShadow=false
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
  cut(w,flank,mint,1.82,0,0,-9.62,.12)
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
  w.box('#777555',-9.64,1.04,-7.86,4.72,2.08,.63)
  w.box('#251927',-9.64,2.53,-9.16,4.72,5.06,.65)
  const relief=new T.Shape()
  relief.moveTo(-2.61,0);relief.lineTo(-2.61,.62)
  relief.bezierCurveTo(-.85,3.13,.42,1.56,2.58,.81)
  relief.lineTo(2.59,0);relief.closePath()
  cut(w,relief,w.mat('#435abe','flat',-.51),.21,-9.55,2.06,-8.71,.014)
  for(let i=0;i<11;i++){
    const heights=[.41,.84,.52,.76,.44,.49,.21,.38,.31,.28,.18]
    const x=-11.76+i*.41,h=heights[i]
    w.ball('#243221',x,2.04,-8.25,.25,h,.25)
  }
  w.arch('#61453b',-5.21,0,-10.59,3.74,4.27,.41,.81)
  for(const s of sides)w.solid(-5.21+2.08*s,-10.59,.43,.83)
  w.solid(-9.64,-8.5,4.72,2.04)
  for(const z of [-3.75,5.8,12.41]){
    for (const x of [-9,-3,3.5,9])skylight(w,x,5.93,z,.86+w.rand()*.31)
  }
  for(const z of [-12,-17,-21])for(const x of [-8,0,8])skylight(w,x,6.23,z,.67)
  for(const s of sides){
    w.box('#684854',14*s,3,-3,1,6,40)
    for(const z of [-16,-9,-3,3,9]){
      w.arch('#b88a77',12.89*s,0,z,4.5,5,.64,1,pi/2)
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
    for(let j=0;j<4;j++)w.cyl(j%2?'#fc8137':'#765389',s*(4.7+j*1.7),.018,-11,1.28,1.28,.03,32)
  }
  for(let i=0;i<10;i++){
    const width=10-.45*i
    w.box(terra,0,.14*i,-17.25-.5*i,27,.28,.5)
    w.box(w.mat('#ffa690','flat',.83),0,.14*i+.101,-16.989-.5*i,width,.05,.038)
  }
  w.box(terra,0,1.31,-22.4,27,.16,1.1)
  w.point('#8384ee',-3,3,1,21,10)
  w.point('#ffbd87',-5.2,4.26,-4.62,18,8)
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
  ripple(w,0,.068,0,10.6,'#ffd680')
  for(const x of [-8,8])for(const z of [-7,7]){
    dust(w,[x,5.34,z],[3.6,8,3.6],'#ffb83b',373,.72,activity(w,1.56),.35,true)
  }
  w.light('#ae9cd0','#d4737d',1.1,'#ff9b67',1.43,[6,13,-2])
  w.fog('#200f25',12,44);w.floorReflection(0)
  w.start=[0,1.67,10.25];w.look=[0,2.57,-4];w.fov=54
  w.path=[w.start,[-2,2.43,8],[-4.1,4.76,3.5],[-3.8,9.33,0],[-4.5,5.1,-4],[-2,2,-8],[0,1.67,-12]]
  w.gaze=[w.look,[0,3,0],[0,2,0],[0,.51,0],[0,2,0],[1,2,-11],[0,2,-16]]
  w.bounds=[-10.65,10.65,-13,14]
  w.box(w.mat('#ab96ba','tile'),0,-.11,0,38,.22,36)
  w.box('#10091c',0,11.75,0,38,.7,36).castShadow=false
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
      w.round(9*x,10*z,.9)
    }
    if(i%2===0){
      // A half-spacing at each end of the aisle. As the traveller approaches,
      // the nearest pair quietly opens a passage to the rim of the basin.
      const angle=a+pi/18
      const pilgrim=w.figure(Math.sin(angle)*3.32,0,Math.cos(angle)*3.32,robes[(i/2)%7],pi+angle,undefined,1.12)
      let part=0
      w.tick((_,dt)=>{
        const p=w.camera.position
        const reach=Math.hypot(p.x,p.z)
        const delta=angle-Math.atan2(p.x,p.z)
        const gap=Math.atan2(Math.sin(delta),Math.cos(delta))
        const near=(1-T.MathUtils.smoothstep(reach,3.8,6.6))*(1-T.MathUtils.smoothstep(p.y,2.1,3.41))
        const target=Math.sign(gap)*near*.218*(1-T.MathUtils.smoothstep(Math.abs(gap),.05,.95))
        part=T.MathUtils.damp(part,target,5,dt)
        const yaw=angle+part
        pilgrim.position.set(Math.sin(yaw)*3.32,0,Math.cos(yaw)*3.32)
        pilgrim.rotation.y=pi+yaw+part
      })
    }
  }
  w.round(0,0,2.33,-100,3.45)
  anoint(w)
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
