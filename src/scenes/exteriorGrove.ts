import {activity,damask,dust,lamp,pillar,shaft} from '../materials/crown'
import {pool} from './interiorForms'
import * as T from 'three'
import {type World} from '../world'
import {Landscape,signs,pi,sin,cos,min,max,abs} from './exteriorKit'

function night(w:World,near=8,far=64){
  w.light('#bdd4ff','#8564a7',1.25,'#ffc6ba',2.2,[-19,14,7])
  w.sky('#071541','#4464db',w.id==='temple'?'#757ce9':null,true)
  w.fog('#354f9f',near,far)
  w.celestial('moon',[-.27,.38,-1],.031,'#deebff')
  const l=new Landscape(w)
  l.skyline(w.mat('#312641','rock'),-3,18,53)
  return l
}
function shrub(w:World,x:number,y:number,z:number,r:number,h=r){
  const g=new T.SphereGeometry(r,20,16),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const a=1+w.rand()*.066
    p.setXYZ(i,a*p.getX(i),a*p.getY(i)*h/r,a*p.getZ(i))
  }
  g.computeVertexNormals()
  w.mesh(g,w.mat(w.rand()<.5?'#465725':'#2f512e','grass'),x,y,z)
}

export function forest(w:World){
  const l=night(w,4,50)
  dust(w,[0,3,0],[11,7,42],'#ffca42',1760,.053,activity(w,1.6),.84,true)
  dust(w,[0,4,-3],[13,9,47],'#6bffe1',879,.112,activity(w,1.2),.67)
  w.floor=(x,z)=>abs(x)<2.35||z<-13||z>19?0:-.7
  l.route([0,1.67,18],[0,1.85,-3],51,[[0,1.67,12],[0,1.6,4],[.4,1.7,-6],[0,1.7,-16],[0,1.65,-22],[0,1.67,-28]],[-10,11,-29,26],'#b08898','#85527c')
  w.gate('sanctum',-8.52,0,-18,'#c55870',3.33,4.4,pi/2)
  w.gate(w.links[0],9,0,-18,'#c4674c',3,4,-pi/2)
  const tile=w.mat('#e49072','tile'),dark=w.mat('#42394c','metal'),amber=w.mat('#ff8039','flat',1.72)
  const grass=w.mat('#36482d','grass')
  l.land(grass,(x,z)=>-.8+max(abs(x)-9,0)*(.5+.18*sin(z*.46))+.1*sin(x),80,85)
  w.box(grass,0,-.7,-24,26,1.4,22)
  w.box(grass,0,-.7,24,25,1.4,10)
  w.box(tile,0,-.22,3,4.2,.46,34)
  w.box(w.mat('#75527b','plaster'),0,-.09,-21.5,4,.2,17)
  l.grove(10,30,-40,35,100)
  for(const s of signs){
    w.box(dark,s*2.35,-.3,3,.54,.66,32)
    w.solid(s*2.34,3,.58,31.9)
    w.box(dark,s*2.27,1.12,3,.056,.055,32)
    for(let i=0;i<17;i++){
      const z=19-i*2
      w.cyl(dark,s*2.27,.55,z,.022,.035,1.14,8)
      if(i%2===0){
        w.cyl(dark,s*2.27,.38,z,.046,.054,2.38,8)
        w.ball(amber,s*2.27,1.64,z,.19)
        shaft(w,[s*2.27,1.6,z],[s*1.95,-.22,z],.17,1.23,'#ff9b37',activity(w,.38))
        pool(w,'#ffa23d',s*1.81,.026,z,.88,1.46,.36)
        w.cyl(w.mat('#bc8949','metal'),s*2.27,1.48,z,.124,.092,.103)
        w.glow('#ff7334',s*2.27,1.65,z,1.6,.51)
      }
    }
    for(let i=0;i<46;i++){
      const x=s*(3.8+w.rand()*7),z=w.rand()*31-12.5,h=9+w.rand()*17
      if(i%3===0){l.pine(x,-.78,z,h,.82);w.round(x,z,h*.029)}
      else l.pine(x,-.81,z,.7+w.rand()*3.8,1.5)
    }
    for(let i=0;i<7;i++){
      const z=-14.2-i*2.12,c=i%2?'#ff8b67':'#ff699f'
      w.box(w.mat(c,'ceramic',1.82),s*2.77,2.56,z,.51,5.1,.54)
      w.box(dark,s*2.77,.1,z,.91,.2,.9)
      w.glow(c,s*2.77,2.55,z+.34,5,.25)
      w.round(s*2.77,z,.41)
    }
    w.mist('#c085ca',s*2,1,-22,18,6,.45)
    for(let i=0;i<14;i++){const x=s*(2.9+w.rand()*1.2);shrub(w,x,-.56,w.rand()*30-12,.39+w.rand()*.63)}
    // Stepped pavilions with recessed warm lamps over the side galleries.
    for(let i=0;i<3;i++){
      const x=s*8.15,z=-14-i*5
      w.cyl('#8f7f74',x,3,z,3.35,3.35,.76)
      w.ball('#585578',x,3.3,z,2.15,1.37,2.15)
      w.cyl('#968686',x+s*1.98,1.26,z,.62,.65,2.76)
      w.round(x+s*1.98,z,.67)
      for(let j=0;j<3;j++)w.cyl(amber,x-s,2.57-j*.14,z,.54-j*.12,.5-j*.12,.079)
      w.glow('#ff6835',x-s,2.39,z,2.19,.67)
    }
  }
  for(const x of [-7,0,7]){
    const z=x===0?-38:-32
    w.cyl('#211b35',x,4.25,z,0,5.7,8.5,4).rotation.y=pi/4
    w.ball(amber,x,1.45,z+3.46,.75,.75,.13)
  }
  for(let i=0;i<9;i++){
    const a=i/9*2*pi,x=-7+cos(a)*2.1,z=-21.65+sin(a)*2.1
    w.figure(x,0,z,i%3?'#ee603a':'#d7c973',-a-pi/2)
  }
  // A fan of cold beams appears behind the clearing when the path turns.
  const beams=new T.MeshBasicMaterial({transparent:true,opacity:.08,depthWrite:false,blending:T.AdditiveBlending,color:'#cda4ff',side:T.DoubleSide})
  for(let j=-5;j<=5;j++){
    const strip=new T.BufferGeometry()
    strip.setAttribute('position',new T.Float32BufferAttribute([0,24,-33,j*4-1,0,-31,j*4+1,0,-31],3))
    w.mesh(strip,beams)
  }
  w.glow('#ff285a',0,24,-33,6,.83)
  l.clouds('#738deb',.3,-28,14)
  w.sound('wind',-5,3,9);w.sound('hum',0,2,-23,.63)
}

export function temple(w:World){
  const l=night(w,19,80)
  const gain={value:0}
  w.tick(()=>gain.value=.4+.53*T.MathUtils.smoothstep(w.camera.position.y,1.66,5.7)+w.resonance.pulse.value)
  const silk=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{tm:w.u.tm,gain},
    vertexShader:`varying vec2 v;uniform float tm;
      void main(){
        v=uv;vec3 p=position;p.z+=.77*sin(v.x*12.+tm*.34+v.y*3.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec2 v;uniform float gain,tm;
      void main(){
        float y=v.y-.19*sin(6.7*v.x+tm*.31);
        float thread=.4+.6*pow(.5+.5*sin(v.x*148.+y*4.+tm),3.);
        vec3 col=.52+.48*cos(vec3(1.,3.,5.)+v.x*6.+y*2.-tm*.16);
        float a=smoothstep(.04,.31,y)*(1.-smoothstep(.24,.82,y));
        gl_FragColor=vec4(col,thread*gain*a*sin(v.x*3.14)*sin(v.y*3.14));
      }`})
  for(const s of signs)w.mesh(new T.PlaneGeometry(18,15,84,6),silk,s*3.94,8,-10).rotation.y=s*pi/2
  w.mesh(new T.PlaneGeometry(21,17,84,6),silk,0,12,-21)
  dust(w,[0,6,-9],[8,11,21],'#65fec7',943,.31)
  const grass=w.mat('#314a2e','grass'),stone=w.mat('#796886','tile')
  w.floor=(_,z)=>max(0,min(4,(-z-3)*.365))
  l.route([0,1.67,16],[0,5.9,-5],51,[[0,1.37,10],[0,1.44,1],[0,2.44,-5],[0,4.2,-10],[0,5.68,-15],[0,5.67,-19]],[-10,10,-20,24],'#ff6892','#c94d52')
  w.gate(w.links[0],8.4,4,-16,'#eb5658',3,4.8,-pi/2)
  l.grove(11,28,-34,29,100)
  l.meadow(2.4,9,-3,19,810)
  l.land(grass,(x,z)=>w.floor(x,z)-.13+.14*sin(x*.42)*cos(z*.54),75,85)
  for(let i=0;i<27;i++)w.box(stone,0,-.045,23-i,1.86,.13,.915)
  for(let i=0;i<21;i++)w.box(stone,0,.1+i*.188,-3.3-i*.53,12,.24,.53)
  w.box(stone,0,3.75,-19,21,.5,10)
  for(const s of signs){
    for(let i=0;i<20;i++){
      const x=s*(5+w.rand()*4.7),z=w.rand()*20-3
      shrub(w,x,0,z,.68+w.rand()*1.38);w.round(x,z,.92)
    }
    // Two pairs of orange lamps frame the approach. Leave clear sky
    // between them and the mint lights running up the flight (frame 55).
    for(let i=0;i<7;i++){
      const outer=i<2
      const z=outer?8.4-i*8.6:-5.2-(i-2)*3.1,x=s*(outer?4.7:3.42),y=w.floor(x,z)
      const h=outer?9.8-i*1.95:5.12,r=outer?.72:.375
      const palette=outer?['#fe2038','#ff6928','#ff5923']:i<6?['#ff4933','#53e9a1','#c4e763']:['#ee2f84','#f439af','#ff7b32']
      const g=new T.CylinderGeometry(r,r,h,40,16)
      const points=g.attributes.position,arr=[]
      for(let j=0;j<points.count;j++){
        const f=points.getY(j)/h+.5
        const rim=Math.pow(abs(points.getX(j)/r),6)
        const intensity=(outer?.53:.84)+.15*points.getZ(j)+1.21*rim
        arr.push(...new T.Color(palette[f<.45?0:1]).lerp(new T.Color(palette[f<.45?1:2]),f<.45?f/.45:(f-.45)/.55).multiplyScalar(intensity).toArray())
      }
      g.setAttribute('color',new T.Float32BufferAttribute(arr,3))
      w.resonance.sacred(x,y+h/2,z,[w.mesh(g,new T.MeshBasicMaterial({vertexColors:true}),x,y+h/2,z)])
      w.ball(w.mat(palette[2],'flat',outer?-.39:-.14),x,y+h,z,r)
      w.glow(palette[1],x,y+h*.52,z+r,4,.1)
      w.round(x,z,r)
    }
  }
  w.mist('#5a75f8',0,13,-29,70,34,.052)
  const porcelain=w.mat('#c5acc8','metal')
  for(let j=-4;j<=4;j++){
    const x=j*2.24,z=-25+abs(j)*.42,h=17-abs(j)*2+(j%2?0:5)
    l.needle(porcelain,x,3,z,1.73,h)
    w.box(w.mat('#f563aa','flat',.52),x,h*.26+3,z+1.77,.4,h*.52,.31)
  }
  w.mist('#ce57da',0,5,-12,21,5,.25);w.glow('#fe44cf',0,10,-18,20,.23)
  w.point('#fa238a',0,6,-14,44,12)
  w.sound('hum',0,6,-18);w.sound('wind',6,1,7,.4)
}

function litWindows(w:World,x:number,y:number,z:number,length:number,angle=0){
  const batten=w.mat('#573243','metal'),glow=w.mat('#ed7e41','flat',.01)
  function panel(t:number,a:number,d:number,h:number,m:string|T.Material){
    w.box(m,x+t*cos(angle)+a*sin(angle),y,z-t*sin(angle)+a*cos(angle),d,h,.08).rotation.y=angle
  }
  panel(0,0,length,1.72,glow)
  const glazing=new T.MeshPhongMaterial({color:'#f9a989',transparent:true,opacity:.18,depthWrite:false})
  panel(0,.15,length,1.69,glazing)
  panel(0,.05,length,.064,batten)
  for(const s of signs)w.box(batten,x,y+s*.884,z,length+.12,.083,.192).rotation.y=angle
  for(let i=0;i<length;i++){
    const t=-length*.5+i+.5
    panel(t,.043,.93,1.66,w.mat(['#f69538','#ffb745','#ffa748'][(i*7+length)%3],'ceramic',.52+i%2*.37))
  }
  for(let i=0;i<=length;i++)panel(-length/2+i,.07,.07,1.76,batten)
}

export function canal(w:World){
  const l=night(w,14,76)
  dust(w,[0,.037,0],[11,.14,46],'#ffdf95',764,.016,activity(w,1.53),.08,true)
  l.route([0,1.67,18],[0,1.48,-7],51,[[.5,1.45,12],[.2,1.24,4],[-1,1.46,-6],[.6,1.46,-14],[0,1.67,-23]],[-5.7,5.7,-24,25],'#d2a89a','#d87554')
  l.grove(10,24,-33,33)
  for(let i=0;i<35;i++)l.pine(w.rand()*33-16,0,-31-w.rand()*5,w.rand()*16+8)
  const grass=w.mat('#5c872e','grass')
  w.floor=(_,z)=>-.29*T.MathUtils.smoothstep(Math.min(23+z,23-z),0,3)
  w.floorReflection(-.06);w.water(0,-.06,0,18,55,'#1b2b51')
  // Inside each pontoon house, a pendant hangs behind a deep lintel.
  // Corrugated curtains flank the warm pool of light on a back wall.
  const wood=w.mat('#522839','ceramic'),bronze=w.mat('#9e5451','metal',.12)
  const linen=new T.ShaderMaterial({
    uniforms:{pulse:w.resonance.pulse},
    vertexShader:`
      varying vec2 uv0;varying float phase;
      void main(){
        phase=modelMatrix[3].z*.5;
        uv0=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 uv0;varying float phase;uniform float pulse;
      void main(){
        vec2 p=uv0*2.-1.;
        float fold=cos(p.x*46.+.94*p.y+phase)+.36*cos(p.x*82.-p.y);
        float pleat=smoothstep(.43,.58,abs(p.x+.074*sin(phase))+.055*p.y);
        float soft=exp(-dot(p,p)*1.51);
        vec3 hue=mix(vec3(1.,.393,.122),vec3(1.13,.255,.087),.45+.45*cos(phase));
        vec3 color=hue*(.45+soft*1.04+.24*p.y+.45*pulse);
        color*=mix(vec3(1.),vec3(.69,.64,.74)*(.88+fold*.36),pleat);
        color*=1.-.33*smoothstep(.72,1.,abs(p.y));
        gl_FragColor=vec4(color,1.);
      }`
  })
  const surround=new T.Shape()
  surround.absellipse(0,0,1.975,.986,0,pi*2,false,0)
  const reveal=new T.Path()
  reveal.absellipse(0,0,1.806,.809,0,pi*2,true,0)
  surround.holes.push(reveal)
  const oval=new T.ExtrudeGeometry(surround,{depth:.219,bevelSize:.034,bevelThickness:.028,bevelSegments:4,curveSegments:56})
  const trim=new T.ExtrudeGeometry(surround,{depth:.018,bevelSize:.012,bevelThickness:.009,bevelSegments:3,curveSegments:56})
  const lamp=w.mat('#ffd08b','flat',2)
  function houseFront(s:number,x:number,z:number,c:string,i:number){
    const yaw=-s*pi*.5
    function bar(d:number,y:number,u:number,width:number,h:number,depth:number,m:T.Material|string){
      w.box(m,x-d*s,y,z+s*u,depth,h,width)
    }
    function pendant(d:number,y:number,u:number){
      const a=x-d*s,b=z+s*u
      w.cyl(wood,a,y+.24,b,.015,.015,.53,10)
      w.cyl(bronze,a,y+.04,b,.08,.23,.157,32)
      w.ball(lamp,a,y-.041,b,.166,.128,.166)
    }
    const back=w.mesh(new T.PlaneGeometry(3.84,1.26),linen,x-s*2.052,1.31,z)
    back.rotation.y=yaw;back.castShadow=false
    // Recess runs from the rear glazing at 2.05 m to the facade at 2.50 m.
    w.box(c,x+.23*s,1.24,z,4.54,2.76,5.58)
    bar(2.27,.268,0,5.58,.816,.46,c)
    bar(2.27,2.28,0,5.58,.68,.46,c)
    for(const k of signs){
      bar(2.27,1.308,k*2.355,.87,1.264,.46,c)
      bar(2.295,1.31+k*.612,0,3.98,.089,.549,wood)
      bar(2.266,1.31,k*1.896,.074,1.21,.447,wood)
      bar(2.353,1.31,k*.766,.055,1.171,.065,bronze)
    }
    bar(2.351,1.72,0,3.76,.036,.062,bronze)
    bar(2.357,.621,0,4.16,.077,.69,bronze)
    pendant(2.158,1.502,.37*sin(i*4.7+s))
    if(i%2){
      litWindows(w,x-s*3.4,3.76,z,4,yaw)
    }else{
      w.mesh(oval,wood,x-s*3.378,3.82,z).rotation.y=yaw
      w.mesh(trim,bronze,x-s*3.625,3.82,z).rotation.y=yaw
      const pane=w.mesh(new T.CircleGeometry(1,112),linen,x-s*3.393,3.82,z)
      pane.scale.set(1.92,.94,1)
      pane.rotation.y=yaw;pane.castShadow=false
      pendant(3.44,4.101,.36)
      const glass=w.mesh(new T.CircleGeometry(1,56),new T.MeshPhongMaterial({color:'#ff9b6b',transparent:true,opacity:.14,depthWrite:false}),x-s*3.62,3.82,z)
      glass.rotation.y=yaw;glass.scale.set(1.81,.82,1)
      bar(3.521,4.426,.36,.026,.478,.071,wood)
    }
  }
  for(const s of signs){
    w.box(grass,s*10,-.42,0,8,1.3,56)
    for(let i=0;i<7;i++){
      const z=23-i*7.7+s*1.3,x=s*(8.1+sin(z))
      const c=['#e899a2','#f27952','#a6bbec','#ecce74','#c6ce69','#dfbcde'][(i+(s===1?2:0))%6]
      w.ball(grass,x,-.72,z+3.6,4.48,1.41,3.17)
      w.round(x,z+3.6,3.7)
      houseFront(s,x,z,c,i)
      w.box('#382837',x,.04,z,5.19,.38,5.72)
      w.box(c,x-.62*s,3.83,z,5.5,2.75,5.95)
      w.box('#382837',x-.62*s,5.25,z,5.72,.14,6.12)
      w.box('#998ba9',x-.62*s,5.33,z,5.79,.08,6.18)
      w.solid(x-.25*s,z,5.49,5.98)
      w.box(c,x,3.4,z+3.06,4.9,.26,.7)
      litWindows(w,x,4.1,z+2.99,4)
      for(let j=0;j<10;j++){
        const a=x-3.39*s+w.rand()*.82,b=z+3.36+w.rand()*.72
        w.ball(w.mat(j%2?'#df5848':'#973650','ceramic'),a,.66,b,.09)
      }
      for(let j=0;j<4;j++)shrub(w,x+w.rand()*2*s-2.61*s,.42,z+3.33+w.rand()*.78,.5+w.rand()*.75)
    }
  }
  w.sound('pool',1,0,1);w.sound('wind',-4,2,-17,.5)
}

export function villa(w:World){
  const l=night(w,20,82)
  dust(w,[0,1.1,4],[22,2.6,22],'#ffdc62',1420,.093,activity(w,1.5),.67,true)
  w.floor=(_,z)=>min(1.12,max(0,(-z-4)*.27))
  l.route([-4.4,1.67,15],[.36,4.15,-3],46,[[1,1.7,9],[2,1.7,4],[2,1.7,-3],[2,2.26,-6],[2,2.79,-9.6]],[-12,12,-11,24],'#ffac40','#c56a3e',4,3.31)
  const lavender='#d8aace'
  w.gate(w.links[0],-10,0,5,'#da7573',3,4.6,pi/2)
  w.celestial('moon',[.411,.454,-1],.037,'#e1ebff')
  // Preserve a gap in the crowns above the right-hand eave.
  for(let i=0;i<215;i++){
    const x=i<42?w.rand()*40-20:(i%2?1:-1)*(13+w.rand()*15)
    const z=i<42?-22-w.rand()*9:-25+w.rand()*52
    const inGlade=abs((x+4.4)/(15-z)-.411)<.218
    const h=inGlade?min(11,(15-z)*.32):7+w.rand()*17
    l.pine(x,-.1,z,h,.82+w.rand()*.43)
  }
  w.box(w.mat('#42712f','grass'),0,-.3,0,65,.6,80)
  const stone=w.mat('#8385ad','plaster')
  const road=new T.PlaneGeometry(4.5,30,3,44).rotateX(-pi/2).translate(0,.026,10)
  const p=road.attributes.position
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i)
    p.setX(i,p.getX(i)+1.2-3.6*Math.exp(-((z-13)**2)/52))
  }
  w.mesh(road,stone)
  for(let i=0;i<7;i++)w.box(stone,2,.07+.155*i,-4.29-i*.59,16,.21,.6)
  w.box(stone,2,.6,-12,17,1,7.7)
  w.box(lavender,2,2.64,-15.19,16,5.24,4.62)
  w.box(lavender,2,4.97,-11.66,16,.91,2.54)
  w.box('#553445',2,4.88,-9.41,16.75,.16,2.94)
  for(const s of signs){
    const x=2+s*4.85
    w.box(lavender,x,6.42,-13.1,7.6,3.95,9.12)
    w.box('#5e3445',x,4.59,-13.18,7.91,.37,9.67)
    w.box('#61374b',x,8.39,-13.18,8.61,.26,10.48)
    w.box(lavender,x,8.85,-13.18,8.66,.8,10.52)
    litWindows(w,x,6.6,-8.5,7)
    litWindows(w,x+s*3.88,6.6,-13,7,s*pi/2)
    for(let j=0;j<33;j++)w.box('#af7c8e',x-4.1+j*.252,8.85,-7.907,.026,.81,.04)
    w.box(lavender,2+s*1.32,8.8,-10,.83,8.77+s*.88,2.72)
    w.box('#68445a',2+s*1.32,8.8,-8.62,.52,8.24+s*.88,.04)
    const brass=w.mat('#c58753','metal',.26)
    const clay=w.mat('#f4bca0','plaster',.19)
    for(const h of [4.23,4.43,8.19,9.24])w.box(brass,x,h,-13.18,8.79,.084,10.72)
    const cap=8.8+(8.77+s*.88)/2
    for(const h of [cap-.44,cap-.27,cap-.05])w.box(clay,2+s*1.32,h,-10,1.04,.104,2.95)
    // A real hollow arcade. The back wall ends at -12.88, leaving a
    // two-metre parallax gap for drapery, the pendant and inner piers.
    w.box(lavender,x,4.35,-10.07,5.36,.41,1.64)
    w.arch(clay,x,1.11,-9.86,3.54,2.93,.36,1.2)
    w.arch(brass,x,1.1,-9.19,3.57,2.97,.062,.1)
    w.box(w.mat('#e0773b','plaster',.69),x,2.82,-12.78,4.9,3.68,.14)
    for(const d of signs){
      w.box(lavender,x+2.41*d,2.79,-11.02,.92,3.44,3.66)
      pillar(w,x+1.23*d,1.1,-11.52,.23,3.24)
      damask(w,'#873746',x+d*1.58,1.12,-12.28,1.31,3.33)
      w.cyl(brass,x+d*.78,2.49,-9.68,.031,.031,2.7,10)
    }
    lamp(w,x,2.84,-11.73,.65,'#ffbe63')
    w.cyl(brass,x,4.07,-11.73,.026,.026,.55)
    w.point('#ff953b',x,2.8,-11.61,4.7,5)
    shaft(w,[x,3.51,-11.45],[x,.75,-8.08],.39,1.82,'#ffab56',activity(w,.23))
    pool(w,'#ff9248',x,1.147,-9.51,2.44,2.67,.67)
    w.box('#895366',x,5.46,-8.25,7.86,.19,.81)
    w.box('#60304b',x,7.73,-8.28,7.85,.13,.86)
    w.point('#ff9f3f',x,6.35,-7.68,13,7)
    w.solid(x+s*.29,-11.82,5.76,2.44)
    for(let i=0;i<16;i++){
      const a=s*(6+w.rand()*4),b=-2.2+15*w.rand()
      if(s===-1&&abs(b-5)<2)continue
      shrub(w,a,0,b,.37+w.rand(),.65+w.rand()*1.22)
      w.round(a,b,.8)
    }
    const a=s*6
    w.cyl('#ec8560',a,4.1,21,1.66,1.73,8)
    w.ball('#ec8560',a,8,21,1.66);w.round(a,21,1.74)
    for(let i=0;i<3;i++)w.cyl('#ad5048',a,7-i*.58,21,1.75,1.75,.12)
  }
  l.meadow(5,10,-3,20,1110)
  w.point('#ff8440',2,2.56,-8,22,10)
  w.sound('wind',6,3,12,.58);w.sound('hum',1,4,-9,.47)
}
