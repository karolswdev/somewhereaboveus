import * as T from 'three'
import {type World} from '../world'
import {Landscape,signs,pi,sin,cos,min,max,abs} from './exteriorKit'
import {kit,finish,gilt,brassTone,motes,lightCurtain} from '../materials/crown'
import {emergeGeometry} from '../materials/emergeAssets'
import {interiors,fireflies,lampCones} from './groveCrown'
import type {Pt} from '../world'
import {barrow,masonry,lamp} from './fallsCrown'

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
  w.floor=(x,z)=>abs(x)<2.35||z<-13||z>19?0:-.7
  l.route([0,1.67,18],[0,1.85,-3],51,[[0,1.67,12],[0,1.6,4],[.4,1.7,-6],[0,1.7,-16],[0,1.65,-22],[0,1.67,-28]],[-10,11,-29,26],'#b08898','#85527c')
  barrow(w,0,24.8,w.mat('#36482d','grass'),'#8f88b4',{flare:'#b9c8ff'})
  // The far bank rises a metre short of the boundary either side of the gate.
  w.solid(-6.5,-28.8,6.6,.9);w.solid(7.3,-28.8,7.2,.9)
  w.gate('sanctum',-8.52,0,-18,'#c55870',3.33,4.4,pi/2)
  w.gate(w.links[0],9,0,-18,'#c4674c',3,4,-pi/2)
  const tile=w.mat('#e49072','tile'),dark=w.mat('#42394c','metal'),amber=w.mat('#ff8039','flat',1.72)
  const grass=w.mat('#36482d','grass')
  l.land(grass,(x,z)=>-.8+max(abs(x)-9,0)*(.5+.18*sin(z*.46))+.1*sin(x),80,85)
  w.box(grass,0,-.7,-24,26,1.4,22)
  w.box(grass,0,-.7,24,25,1.4,10)
  w.box(tile,0,-.22,3,4.2,.46,34)
  // The plaster walk ends where the tiles begin (z −14): the two share a height.
  w.box(w.mat('#75527b','plaster'),0,-.09,-22,4,.2,16)
  l.grove(10,30,-40,35,100)
  const lamps:Pt[]=[]
  const cage=kit(w,'LanternCage',finish(w,'grove-bronze',{rough:.42,metal:.55,glow:.2}),18,false)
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
        w.cyl(w.mat('#bc8949','metal'),s*2.27,1.48,z,.124,.092,.103)
        w.glow('#ff7334',s*2.27,1.65,z,1.6,.51)
        cage(s*2.27,1.64,z,'#8a5a4c',i*.4)
        lamps.push([s*2.27,1.47,z])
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
  const beams=new T.MeshBasicMaterial({transparent:true,opacity:.08,depthWrite:false,blending:T.AdditiveBlending,color:'#cda4ff',side:T.DoubleSide,
    // Each is one triangle: seen from either side it is one draw, not a back and a front.
    forceSinglePass:true})
  for(let j=-5;j<=5;j++){
    const strip=new T.BufferGeometry()
    strip.setAttribute('position',new T.Float32BufferAttribute([0,24,-33,j*4-1,0,-31,j*4+1,0,-31],3))
    w.mesh(strip,beams)
  }
  const star=w.glow('#ff285a',0,24,-33,6,.83)
  l.clouds('#738deb',.3,-28,14)
  w.sound('wind',-5,3,9);w.sound('hum',0,2,-23,.63)
  // Every bridge globe throws a cone of amber onto the tiles.
  lampCones(w,lamps,.02,'#ff9a52',.86,.62,.62)
  w.mist('#8f8fe0',-9,8,-9,22,7,.1);w.mist('#8f8fe0',9,9,-2,22,7,.1)
  // Fireflies leave the bridge and climb through the crowns to the star.
  const swarm={value:1}
  fireflies(w,{count:440,centre:[0,6.6,-8],size:[30,13,56],tint:'#ffd36a',tint2:'#7ff0ff',drift:[0,.11,-.46],pixels:48,blink:.35,wander:.7,energy:swarm})
  fireflies(w,{count:150,centre:[0,1.7,2],size:[13,3.2,36],tint:'#ffc75e',tint2:'#8af2ee',drift:[0,.03,-.24],pixels:36,blink:.5,wander:.4,energy:swarm})
  // The star answers Dream Resonance: it swells and its cold fan opens.
  w.tick(()=>{
    const b=w.resonance.bloom.value
    star.scale.setScalar(1+1.1*b)
    beams.opacity=.08+.17*b
    swarm.value=1+.8*b
  })
}

export function temple(w:World){
  const l=night(w,19,80)
  const grass=w.mat('#314a2e','grass'),stone=w.mat('#796886','tile')
  w.floor=(_,z)=>max(0,min(4,(-z-3)*.365))
  l.route([0,1.67,16],[0,5.9,-5],51,[[0,1.37,10],[0,1.44,1],[0,2.44,-5],[0,4.2,-10],[0,5.68,-15],[0,5.67,-19]],[-10,10,-20,24],'#ff6892','#c94d52')
  barrow(w,0,22.8,w.mat('#314a2e','grass'),'#8f88b4',{flare:'#b9c8ff'})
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
      // Each mound stops a walker at its own girth, not a fixed one.
      const r=.68+w.rand()*1.38
      shrub(w,x,0,z,r);w.round(x,z,max(.5,r-.35))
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
  // Harmonic curtains hang between the spires and wake with the climb.
  const power={value:.16}
  const chord=[['#53e9a1','#7a6bff'],['#ff5fb0','#63d8ff'],['#c4e763','#ff4fa8'],['#63d8ff','#b06bff']]
  for(const s of signs)for(let k=0;k<4;k++){
    const x=s*3.42,z=-5.2-k*3.1,[low,high]=chord[(k+(s>0?1:0))%4]
    lightCurtain(w,[x,w.floor(x,z)+.1,z],[x,0,z-3.1],8.5+k*1.2,low,high,power,.8+.22*k)
  }
  for(const [k,z] of [-8.3,-14.5].entries())
    lightCurtain(w,[-3.42,w.floor(0,z)+3.6,z],[3.42,0,z],8+k*2,chord[k+2][0],chord[k+2][1],power,.6+.3*k)
  for(const s of signs)lightCurtain(w,[s*4.7,.2,8.4],[s*4.7,0,-.2],11,'#ff6928','#ff4fa8',power,.5)
  lightCurtain(w,[-12,5.5,-22.6],[12,0,-22.6],17,'#63d8ff','#ff4fd0',power,.45)
  const dust=motes(w,{count:300,centre:[0,5.4,-9],size:[8.4,9,22],tint:'#7df5c0',tint2:'#ff7ad0',rise:.13,sway:.32,pixels:22,energy:.5})
  w.tick(t=>{
    const c=w.camera.position
    const climb=T.MathUtils.smoothstep(w.floor(c.x,c.z),0,4)
    const b=w.resonance.bloom.value
    power.value=(.38+.42*climb)*(1+.1*sin(t*1.3)+.06*sin(t*3.7))
    dust.energy.value=.4+.6*climb+.8*b
  })
}

type Rooms=ReturnType<typeof interiors>
/** A band of lit rooms behind a projecting frame: the mullions stand a
 * hand's breadth off the glass and the rooms recede behind it. */
function litWindows(w:World,rooms:Rooms,x:number,y:number,z:number,length:number,angle=0){
  const batten=w.mat('#573243','metal')
  const at=(t:number,a:number):[number,number]=>[x+t*cos(angle)+a*sin(angle),z-t*sin(angle)+a*cos(angle)]
  function panel(t:number,a:number,d:number,h:number,depth:number,dy=0){
    const [px,pz]=at(t,a)
    w.box(batten,px,y+dy,pz,d,h,depth).rotation.y=angle
  }
  const n=max(1,Math.round(length/2.4)),span=length/n
  for(let i=0;i<n;i++){
    const [px,pz]=at(-length/2+(i+.5)*span,.03)
    const k=abs(Math.round(i*7+length+x*3+z*5))%3
    rooms.pane(px,y,pz,span,1.72,angle,{depth:1.9+.45*k,hue:['#f69538','#ffb745','#ffa748'][k],
      lamp:[span*(.2-.2*k),.36],curtains:k===2?.5:.32,columns:k===1?1.15:0})
    if(i)panel(-length/2+i*span,.075,.11,1.74,.11)
  }
  // A shallow frame: seen along the canal, a deep one would close over the glass.
  for(const s of signs){
    panel(0,.08,length+.2,.09,.14,s*.9)
    panel(s*(length/2+.05),.08,.1,1.86,.14)
  }
  panel(0,.1,length,.04,.04,.4)
  for(let i=1;i<length;i++)panel(-length/2+i,.1,.045,1.74,.045)
}

export function canal(w:World){
  const l=night(w,14,76)
  l.route([0,1.67,18],[0,1.48,-7],51,[[.5,1.45,12],[.2,1.24,4],[-1,1.46,-6],[.6,1.46,-14],[0,1.67,-23]],[-5.7,5.7,-24,25],'#d2a89a','#d87554')
  l.grove(10,24,-33,33)
  for(let i=0;i<35;i++)l.pine(w.rand()*33-16,0,-31-w.rand()*5,w.rand()*16+8)
  const grass=w.mat('#5c872e','grass')
  w.floor=(_,z)=>-.29*T.MathUtils.smoothstep(Math.min(23+z,23-z),0,3)
  w.floorReflection(-.06);w.water(0,-.06,0,18,55,'#1b2b51')
  // Inside each pontoon house, a pendant hangs behind a deep lintel.
  // Corrugated curtains flank the warm pool of light on a back wall.
  const wood=w.mat('#522839','ceramic'),bronze=w.mat('#9e5451','metal',.12)
  const rooms=interiors(w)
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
    const swing=.37*sin(i*4.7+s)
    rooms.pane(x-s*2.052,1.31,z,3.84,1.26,yaw,{depth:1.7+.3*(i%3),curtains:.66,lamp:[-swing*2.2,.12],
      hue:['#ff9a3d','#ffb04a','#ff8a4a'][i%3],columns:i%3===1?1.3:0})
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
    pendant(2.158,1.502,swing)
    if(i%2){
      litWindows(w,rooms,x-s*3.4,3.76,z,4,yaw)
    }else{
      w.mesh(oval,wood,x-s*3.378,3.82,z).rotation.y=yaw
      w.mesh(trim,bronze,x-s*3.625,3.82,z).rotation.y=yaw
      rooms.shaped(new T.CircleGeometry(1,96).scale(1.92,.94,1),x-s*3.393,3.82,z,3.84,1.88,yaw,
        {depth:2.2,curtains:.6,lamp:[-.62,.1],hue:i%4?'#ffa446':'#ff8f52',columns:i%4?0:1.4})
      pendant(3.44,4.101,.36)
      bar(3.521,4.426,.36,.026,.478,.071,wood)
    }
  }
  // Forest floor out to the mountains, so a levitating visitor never sees
  // the banks end against open sky.
  const apron=new T.Shape()
  apron.moveTo(-60,-60);apron.lineTo(60,-60);apron.lineTo(60,60);apron.lineTo(-60,60);apron.closePath()
  const basin=new T.Path()
  basin.moveTo(-13.8,-27.8);basin.lineTo(-13.8,27.8);basin.lineTo(13.8,27.8);basin.lineTo(13.8,-27.8);basin.closePath()
  apron.holes.push(basin)
  w.mesh(new T.ShapeGeometry(apron).rotateX(-pi/2),w.mat('#2c4a2b','grass'),0,.16,0).receiveShadow=true
  for(const s of signs){
    w.box(grass,s*10,-.42,0,8,1.3,56)
    for(let i=0;i<7;i++){
      const z=23-i*7.7+s*1.3,x=s*(8.1+sin(z))
      const c=['#e899a2','#f27952','#a6bbec','#ecce74','#c6ce69','#dfbcde'][(i+(s===1?2:0))%6]
      w.ball(grass,x,-.72,z+3.6,4.48,1.41,3.17)
      w.round(x,z+3.6,3.7)
      houseFront(s,x,z,c,i)
      // The plinth stands 4 mm above the lawn it is set into.
      w.box('#382837',x,.044,z,5.19,.38,5.72)
      w.box(c,x-.62*s,3.83,z,5.5,2.75,5.95)
      w.box('#382837',x-.62*s,5.25,z,5.72,.14,6.12)
      w.box('#998ba9',x-.62*s,5.33,z,5.79,.08,6.18)
      // Seen only from above: most houses have a roof light, round where the
      // front has its oval window and square where it has casements.
      if(i%3!==2){
        const roofX=x-.62*s-.5*s,glazing=w.mat('#ffc98a','flat',.78)
        if(i%2){
          w.box('#382837',roofX,5.42,z,2.3,.14,3)
          w.box(glazing,roofX,5.5,z,2.02,.03,2.72).castShadow=false
          w.box('#382837',roofX,5.52,z,.06,.03,2.72).castShadow=false
          for(const k of signs)w.box('#382837',roofX,5.52,z+k*.68,2.02,.03,.06).castShadow=false
        }else{
          w.cyl('#382837',roofX,5.42,z,1.5,1.5,.14,48).scale.x=.72
          const eye=w.cyl(glazing,roofX,5.5,z,1.34,1.34,.03,48)
          eye.scale.x=.7;eye.castShadow=false
          w.box('#382837',roofX,5.52,z,.06,.03,2.66).castShadow=false
        }
      }
      w.solid(x-.25*s,z,5.49,5.98)
      w.box(c,x,3.4,z+3.06,4.9,.26,.7)
      litWindows(w,rooms,x,4.1,z+2.99,4)
      for(let j=0;j<10;j++){
        const a=x-3.39*s+w.rand()*.82,b=z+3.36+w.rand()*.72
        w.ball(w.mat(j%2?'#df5848':'#973650','ceramic'),a,.66,b,.09)
      }
      for(let j=0;j<4;j++)shrub(w,x+w.rand()*2*s-2.61*s,.42,z+3.33+w.rand()*.78,.5+w.rand()*.75)
    }
  }
  w.sound('pool',1,0,1);w.sound('wind',-4,2,-17,.5)
  // Glints ride the surface, and a file of paper lanterns drifts with the current.
  fireflies(w,{count:300,centre:[0,.02,0],size:[17,.03,50],tint:'#ffe6ad',tint2:'#a4ecff',drift:[.015,0,.05],pixels:15,blink:.92,wander:.1,energy:.85})
  const count=12
  const cages=kit(w,'LanternCage',finish(w,'grove-bronze',{rough:.42,metal:.55,glow:.25}),count,false)
  const flames=new T.InstancedMesh(new T.SphereGeometry(.185,14,10),new T.MeshBasicMaterial({color:'#ffbf74'}),count)
  flames.frustumCulled=false;w.scene.add(flames)
  const boats=Array.from({length:count},(_,i)=>{
    cages(0,0,0,i%3?'#8d5a4a':'#b0704e')
    return {lane:(i%2?1:-1)*(1.7+((i*.618)%1)*3.4),phase:(i*.381)%1,halo:w.glow(i%3?'#ff9a4a':'#ffb86a',0,0,0,1.5,.34)}
  })
  const m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),at=new T.Vector3(),size=new T.Vector3()
  w.tick(t=>{
    const lift=w.resonance.bloom.value
    boats.forEach((b,i)=>{
      const u=(b.phase+t*.0026*(1+.4*b.phase))%1
      const fade=T.MathUtils.smoothstep(u,0,.05)*(1-T.MathUtils.smoothstep(u,.95,1))
      // On Dream Resonance the lanterns leave the water for a few breaths.
      at.set(b.lane+.5*sin(t*.13+i*2.1),.13+.022*sin(t*1.1+i*1.7)+lift*(1.1+1.5*b.phase),-22+44*u)
      m.compose(at,q.setFromAxisAngle(up,t*.07+i),size.setScalar(.8*fade+1e-4))
      cages.mesh.setMatrixAt(i,m);flames.setMatrixAt(i,m)
      b.halo.position.copy(at);b.halo.scale.setScalar(fade*(1+.7*lift)+1e-4)
    })
    cages.mesh.instanceMatrix.needsUpdate=flames.instanceMatrix.needsUpdate=true
  })
}

export function villa(w:World){
  const l=night(w,20,82)
  w.floor=(_,z)=>min(1.12,max(0,(-z-4)*.27))
  // The porch soffit is a roof to a levitating visitor; above it is the
  // inside of the house.
  w.ceiling=(_,z)=>z< -7.2?4.6:Infinity
  l.route([-4.4,1.67,15],[.36,4.15,-3],46,[[1,1.7,9],[2,1.7,4],[2,1.7,-3],[2,2.26,-6],[2,2.79,-9.6]],[-12,12,-11,24],'#ffac40','#c56a3e',4,3.31)
  const lavender='#d8aace'
  const rooms=interiors(w)
  const pale='#f1d9e8'
  const stonework=finish(w,'grove-stone',{rough:.78,glow:.05})
  const bronze=finish(w,'grove-bronze',{rough:.42,metal:.55,glow:.12})
  const cornice=kit(w,'Cornice',stonework,60)
  const column=kit(w,'ChamberColumn',finish(w,'grove-chamber',{rough:.7,glow:.1}),4)
  const chandelier=kit(w,'Chandelier',gilt(w),2,false)
  const fanlight=kit(w,'Fanlight',bronze,2,false)
  const caps=kit(w,'ChimneyCap',stonework,2)
  const lodgeStone=masonry(w,{rough:.7,glow:.1,rim:.3,flare:'#ffcf8a',gain:.3,speed:10})
  const lodge=kit(w,'SluiceTower',lodgeStone,2),lodgeRoof=kit(w,'SluiceRoof',lodgeStone,2)
  const lodgeLights=kit(w,'SluiceLights',lamp(w,'#ffb85a',1.3,2.4),2,false)
  const gardenWall=kit(w,'TerraceWall',stonework,8)
  const gardenHedge=kit(w,'Hedge',finish(w,'leaf',{rough:.9,glow:.1}),8)
  const drapes=new T.InstancedMesh(emergeGeometry('Velour'),new T.MeshStandardMaterial({vertexColors:true,roughness:.92,side:T.DoubleSide}),4)
  drapes.count=0;drapes.frustumCulled=false;w.scene.add(drapes)
  const drape=(x:number,y:number,z:number,width:number,h:number,color:string)=>{
    const i=drapes.count++
    drapes.setMatrixAt(i,new T.Matrix4().makeScale(width/3,h/10,.8).setPosition(x,y,z))
    drapes.setColorAt(i,new T.Color(color))
  }
  const liner=w.mat('#c9783f','plaster',.2),parquet=w.mat('#6f3a2c','ceramic',.08)
  const flame=w.mat('#ffd9a0','flat',2.2)
  const glass=new T.MeshBasicMaterial({color:'#93a9ff',transparent:true,opacity:.055,depthWrite:false,blending:T.AdditiveBlending})
  const halos:T.Object3D[]=[],hearths:T.PointLight[]=[]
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
    litWindows(w,rooms,x,6.6,-8.5,7)
    litWindows(w,rooms,x+s*3.88,6.6,-13,7,s*pi/2)
    for(let j=0;j<33;j++)w.box('#af7c8e',x-4.1+j*.252,8.85,-7.907,.026,.81,.04)
    // Twin stacks: a stepped cap, a necking band and fillets beside the flue slot.
    const cx=2+s*1.32,crest=13.185+s*.44
    w.box(lavender,cx,8.8,-10,.83,8.77+s*.88,2.72)
    w.box('#68445a',cx,8.8,-8.62,.52,8.24+s*.88,.04)
    caps(cx,crest,-10,pale,0,[.415,.46,1.36])
    w.box(pale,cx,crest-.82,-10,.9,.07,2.79)
    w.box('#b98aa8',cx,crest-.95,-10,.87,.045,2.76)
    w.box(pale,cx,9.34,-10,1.01,.17,2.9)
    for(const k of signs)w.box(pale,cx+k*.285,8.8,-8.615,.035,8.24+s*.88,.05)
    w.box('#ffb45e',cx,crest-2.4,-8.61,.3,.05,.03)
    // Seen only from above: a roof light over each wing, lit from the rooms below.
    const skyX=2+s*5.4
    w.box('#61374b',skyX,9.35,-14.2,3.7,.2,4.5)
    w.box(w.mat('#ffc98a','flat',.78),skyX,9.46,-14.2,3.34,.03,4.14).castShadow=false
    w.box('#61374b',skyX,9.48,-14.2,.07,.04,4.14).castShadow=false
    for(const k of signs)w.box('#61374b',skyX,9.48,-14.2+k*.69,3.34,.04,.07).castShadow=false
    // Mouldings: a dentil bed under each eave and beneath the cantilevered slab.
    for(let j=0;j<8;j++){
      const a=x-3.8+(j+.5)*.95
      cornice(a,7.955,-8.54,pale,-pi/2,[1,1,.95])
      cornice(a,4.44,-8.345,'#e2c1d6',-pi/2,[1,1,.95])
    }
    for(let j=0;j<9;j++)cornice(x+s*3.8,7.955,-9.05-j,pale,s>0?0:pi)
    w.box(pale,x,8.535,-7.925,8.68,.035,.05)
    w.box(pale,x,9.235,-7.905,8.7,.03,.05)
    // The arcade is a real room now: a deep reveal, glazing bars, and a
    // lamplit chamber with columns, drawn curtains and a chandelier.
    const bx=x+s*.44,sill=1.11,rise=1.16,r=1.77
    const wall=new T.Shape()
    wall.moveTo(-2.715,.02);wall.lineTo(2.715,.02);wall.lineTo(2.715,5.26);wall.lineTo(-2.715,5.26)
    const door=new T.Path(),ox=-s*.44
    door.moveTo(ox-r,sill);door.lineTo(ox-r,sill+rise)
    door.absarc(ox,sill+rise,r,pi,0,true);door.lineTo(ox+r,sill)
    wall.holes.push(door)
    w.mesh(new T.ExtrudeGeometry(wall,{depth:.36,bevelEnabled:false,curveSegments:40}),lavender,bx,0,-10.83)
    for(const k of signs){
      w.box(lavender,bx+k*2.565,2.64,-11.89,.3,5.24,2.12)
      w.box(liner,bx+k*2.4,2.78,-11.83,.03,3.36,2)
    }
    w.box(lavender,bx,4.855,-11.89,5.43,.81,2.12)
    w.box(lavender,bx,2.64,-12.89,5.43,5.24,.12)
    w.box(liner,bx,4.44,-11.83,4.8,.03,2)
    w.box(parquet,bx,1.115,-11.83,4.8,.03,2)
    rooms.pane(bx,2.78,-12.82,4.8,3.34,0,{depth:2.6,hue:'#ffa850',lamp:[s*1.1,.5],columns:1.6,curtains:0,seed:.2+s*.1})
    for(const k of signs){
      column(x+k*1.12,sill,-12.25,'#c79a86',0,[1,1.212,1])
      drape(x+k*1.52,sill,-11.05,1.05,3.2,k*s>0?'#8f3340':'#a8443c')
    }
    chandelier(x,4.44,-11.72,brassTone,s,1.22)
    for(let j=0;j<6;j++){
      const a=j*pi/3+s
      w.ball(flame,x+sin(a)*.634,3.79,-11.72+cos(a)*.634,.028,.05,.028)
    }
    halos.push(w.glow('#ffc477',x,3.72,-11.72,2.7,.42))
    // A standing lamp in the far corner of each room.
    const lx=x-s*1.9
    w.cyl('#3b2430',lx,1.86,-12.4,.016,.022,1.5,8)
    w.cyl(w.mat('#ffcf8f','flat',1.5),lx,2.72,-12.4,.11,.2,.3,20)
    halos.push(w.glow('#ffb765',lx,2.7,-12.4,1.5,.36))
    hearths.push(w.point('#ffae5c',x,3.2,-11.7,9,6.5))
    const pane=new T.Shape()
    pane.moveTo(-r,0);pane.lineTo(-r,rise);pane.absarc(0,rise,r,pi,0,true);pane.lineTo(r,0)
    w.mesh(new T.ShapeGeometry(pane,40),glass,x,sill,-10.62)
    fanlight(x,sill,-10.6,'#5a3646')
    w.arch(pale,x,sill,-10.36,3.54,2.93,.2,.3)
    w.arch(w.mat('#ffb057','ceramic',.5),x,sill,-10.44,3.54,2.93,.05,.2)
    w.box(pale,x,1.14,-10.3,4.3,.07,.42)
    w.box('#895366',x,5.46,-8.25,7.86,.19,.81)
    w.box('#60304b',x,7.73,-8.28,7.85,.13,.86)
    w.point('#ff9f3f',x,6.35,-7.68,13,7)
    w.solid(x+s*.29,-11.82,5.76,2.44)
    for(let i=0;i<16;i++){
      const a=s*(6+w.rand()*4),b=-2.2+15*w.rand()
      if(s===-1&&abs(b-5)<2)continue
      const r=.37+w.rand()
      shrub(w,a,0,b,r,.65+w.rand()*1.22)
      w.round(a,b,max(.5,r-.2))
    }
    const a=s*6
    // Two gate lodges keep the way back: slit windows lit like the house,
    // tiled caps, and a garden wall running out to the pines.
    const size:[number,number,number]=[1.2,.8,1.2]
    lodge(a,-.2,21,'#e2b4d2',s*.6,size);lodgeRoof(a,-.2,21,'#ec8560',s*.6,size);lodgeLights(a,-.2,21,'#ffffff',s*.6,size)
    w.round(a,21,1.74)
    w.solid(s*7.25,23.4,9.5,1.3)
    for(let i=0;i<4;i++){
      const x=s*(2.5+1.19+i*2.38)
      gardenWall(x,-.1,23.05,i%2?'#e9c3da':'#f0cde0',pi/2,[1.5,1.32,1.19])
      gardenHedge(x,-.1,23.75,i%2?'#3f6a3c':'#467243',pi/2,[2.1,4.3,1.19])
    }
  }
  l.meadow(5,10,-3,20,1110)
  w.box(pale,2,4.975,-7.925,16.8,.035,.05)
  w.point('#ff8440',2,2.56,-8,22,10)
  w.sound('wind',6,3,12,.58);w.sound('hum',1,4,-9,.47)
  drapes.instanceMatrix.needsUpdate=true
  if(drapes.instanceColor)drapes.instanceColor.needsUpdate=true
  // Fireflies over the moonlit lawn; the whole house brightens to Dream Resonance.
  const lawn={value:1}
  fireflies(w,{count:230,centre:[0,1.25,7],size:[30,2.3,26],tint:'#ffe27a',tint2:'#c8ff8c',drift:[.05,0,.03],pixels:30,blink:.5,wander:.55,energy:lawn})
  w.tick(t=>{
    const b=w.resonance.bloom.value
    halos.forEach((h,i)=>h.scale.setScalar(1+.05*sin(t*2.3+i*1.9)+.75*b))
    for(const h of hearths)h.intensity=9*(1+.04*sin(t*3.1)+1.2*b)
    lawn.value=1+b
  })
  // Moonflowers on the east lawn. From the path they are a drift of pale
  // blooms; from above they are the crescent that hangs over the house.
  const stems:number[]=[],blooms:number[]=[],shade:number[]=[]
  const hash=(n:number)=>{const v=sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v)}
  for(let i=0,n=0;n<430&&i<9000;i++){
    const x=3.8+7*hash(i),z=10.5+7*hash(i+.37)
    if(Math.hypot(x-7.3,z-14)>3.5||Math.hypot(x-8.75,z-13.15)<3.15)continue
    n++
    const h=.12+.2*hash(i+.71),r=.05+.045*hash(i+.13),turn=hash(i+.53)*pi,lift=r*(.35+.5*hash(i+.29))
    stems.push(x-.008,0,z,x+.008,0,z,x,h,z)
    // Five pointed petals, cupped: violet at the throat, pale at the tips.
    for(let j=0;j<5;j++){
      const p=turn+j*2*pi/5
      const tip=[x+r*cos(p),h+lift,z+r*sin(p)]
      for(const k of [-1,1]){
        const q=p+k*.46
        blooms.push(x,h,z,...tip,x+r*.62*cos(q),h+lift*.5,z+r*.62*sin(q))
        shade.push(.42,.36,.66, .8,.78,.98, .62,.58,.86)
      }
    }
  }
  const petal=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  // The crescent answers Dream Resonance with the rest of the lawn.
  w.tick(()=>petal.color.setScalar(1+.75*w.resonance.bloom.value))
  for(const [list,m] of [[stems,new T.MeshStandardMaterial({color:'#3c6e48',side:T.DoubleSide})],[blooms,petal]] as const){
    const moonflower=new T.BufferGeometry()
    moonflower.setAttribute('position',new T.Float32BufferAttribute(list,3))
    if(m===petal)moonflower.setAttribute('color',new T.Float32BufferAttribute(shade,3))
    moonflower.computeVertexNormals()
    w.mesh(moonflower,m).castShadow=false
  }
}
