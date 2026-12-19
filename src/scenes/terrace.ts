import * as T from 'three'
import type {World,Pt} from '../world'
import {guide,sage} from '../materials/celestial'
import {courtyardNursery} from '../materials/topiary'
import {canalSurface,faience,ovalCasting} from '../materials/ovoid'
import {pool,ring,shade,flat} from './interiorForms'

const {PI:pi,sin,cos}=Math
const TAU=pi*2,sides=[-1,1]
type Plant=ReturnType<typeof courtyardNursery>

// The same turned section appears as a planter lip, a bridge across a
// passage, and, at the largest scale, a continuous curved balcony fascia.
function sweep(w:World,m:T.Material,x:number,y:number,z:number,section:number[][],start=0,arc=TAU){
  const g=new T.LatheGeometry(section.map(([r,h])=>new T.Vector2(r,h)),arc===TAU?64:94,start,arc)
  return w.mesh(g,m,x,y,z)
}

function deck(w:World,m:T.Material,x:number,y:number,z:number,r:number,deep:number,h:number,start=0,arc=TAU){
  return sweep(w,m,x,y,z,[[r-deep,0],[r-.086,0],[r-.026,.023],[r,.061],[r,h-.06],
    [r-.026,h-.019],[r-.086,h],[r-deep+.074,h],[r-deep,h-.046],[r-deep,.038],[r-deep,0]],start,arc)
}

function terraces(w:World,plant:Plant){
  const blush=w.mat('#d9b2b4','plaster',.016)
  const stone=w.mat('#c7a69d','plaster',.012)
  const cream=w.mat('#edcac8','ceramic',.009)
  const apricot=w.mat('#eeaa9d','plaster',.085)
  const loam=w.mat('#183123','grass')
  const warm=flat(w,'#ff694b',1.72)
  // Dream Resonance: every coral line of the garden glows fuller, then settles.
  w.resonance.swell(1.1,warm)
  const marble=w.mat('#93737b','terrazzo')
  w.box(marble,0,-.213,18,57,.41,52)
  // The apron between the house and the tiled garden carries two fine coral
  // inlays, concentric with the wall, like rings going out from it.
  for(const d of [2.3,4.6]){
    const a=20.3+d,b=22.5+d,reach=Math.asin(17.1/a),ripple:number[]=[],faces:number[]=[]
    for(let i=0;i<=96;i++){
      const f=reach*(i/48-1)
      for(const k of [-.028,.028])ripple.push((a+k)*sin(f),0,20.5-(b+k)*cos(f))
      if(i<96)faces.push(2*i,2*i+2,2*i+1,2*i+1,2*i+2,2*i+3)
    }
    const inlay=new T.BufferGeometry()
    inlay.setAttribute('position',new T.Float32BufferAttribute(ripple,3))
    inlay.setIndex(faces);inlay.computeVertexNormals()
    const line=w.mesh(inlay,warm,0,.002,0)
    line.castShadow=false
  }
  // Outside the garden wall the slab's two flanks are a still pool that runs
  // to the edge of the platform, with one coral line where the marble ends.
  for(const s of sides){
    const outline=new T.Shape()
    outline.moveTo(17.3*s,8);outline.lineTo(28.5*s,8);outline.lineTo(28.5*s,-44);outline.lineTo(17.3*s,-44)
    for(let i=0;i<=24;i++){
      const t=.551-1.102*i/24
      outline.lineTo(20.3*cos(t)*s,-20.5-22.5*sin(t))
    }
    const flank=w.water(0,.03,0,1,1,'#3b3a78')
    flank.geometry.dispose()
    flank.geometry=new T.ShapeGeometry(outline,1).rotateX(-pi/2)
    w.box(stone,s*17.3,.05,.36,.26,.16,16.72)
    w.box(warm,s*17.16,.135,.36,.022,.03,16.72).castShadow=false
  }

  // A stair descends from the high overlook to the intertwining lower courts.
  const ledge=4.2
  w.box(blush,0,2.09,36.73,9.52,4.22,9.51)
  for(let i=0;i<24;i++){
    const h=(i+1)*ledge/24,z=22.4+(i+.5)*.4
    w.box(stone,0,h*.5,z,4.9,h,.4)
    if(i%3===0)w.box(apricot,0,h-.053,z-.201,4.92,.048,.024)
  }
  for(const s of sides){
    const x=2.49*s
    w.solid(x,27.15,.146,9.74,-10,5.32)
    w.solid(s*4.74,36.51,.22,9.44,-10,5.17)
    w.solid(s*3.67,32,2.17,.26,-10,5.17)
    const spine=w.box(blush,x,2.32,27.2,.23,.47,10.48)
    spine.rotation.x=-Math.atan2(4.2,9.6)
    w.tube(cream,[[x,.62,22.4],[x,4.82,32]],.074,8)
    w.box(blush,s*4.71,4.51,36.7,.24,.64,9.4)
    w.box(blush,s*3.64,4.5,32.06,2.26,.62,.22)
    for(const z of [34.5,37.7]){
      w.cyl(stone,s*3.93,4.43,z,.591,.42,.49)
      plant(5,s*3.93,4.64,z,.61,.8)
      plant(0,s*3.93,4.64,z,1.66,2.42)
      w.round(s*3.93,z,.61)
    }
  }
  w.box(stone,0,6.85,40.44,9.8,5.51,.43)
  // High court, backed by a garden above the gate to the clouds.
  w.box(blush,0,9.94,40.42,9.96,.97,2.44)
  w.box(warm,0,9.66,39.17,9.91,.068,.071)
  for(const s of sides){
    const x=s*3.51
    deck(w,stone,x,9.51,39.73,1.65,1.62,1.04)
    deck(w,warm,x,9.43,39.73,1.56,1.51,.09)
    plant(5,x,10.48,39.73,1.51,.89)
    plant(3,x,10.45,39.73,4.87,2.13)
    for(let i=0;i<6;i++)w.cyl(cream,s*(2.61+i*.38),6.86,40.18,.167,.167,5.36,20)
  }
  pool(w,'#ffa689',0,4.209,39.21,3.8,2.41,.4)
  w.solid(0,36.74,9.52,9.46,-10,4.17)
  for(let i=0;i<24;i++)w.solid(0,22.6+i*.4,4.86,.399,-10,(i+1)*ledge/24-.072)
  w.round(3.38,32.97,.31,4.2,6.31)
  w.gate('cloud',-7.94,0,28.36,'#f5a483',3.24,4.82,pi)
  w.gate(w.prev,0,ledge,39.86,'#f5a483',3.24,4.82,pi)
  sage(w,3.38,4.2,32.97,-.61)
  shade(w,3.38,4.211,32.97,.92,.72)
  w.point('#ffe1ce',2.08,6.76,34.41,6.5,4.8)
  w.point('#ffe9ca',1.22,8.91,26.35,5.74,7.86)

  function planter(x:number,z:number,r:number,h:number,height:number,kind:number){
    w.round(x,z,r+.04,-10,h+1.22)
    w.cyl(stone,x,h*.43,z,r-.12,r-.27,h*.86,52)
    deck(w,blush,x,h-.39,z,r,.57,.39)
    deck(w,cream,x,h-.007,z,r-.026,.45,.092)
    ring(w,apricot,x,h-.39,z,r-.133,.036)
    w.cyl(loam,x,h-.12,z,r-.444,r-.44,.17,48)
    plant(5,x,h-.053,z,r-.44,.96)
    plant(kind,x,h-.044,z,height*(kind<2?.92:.71),height)
    shade(w,x,.012,z,r+.89,r+.82,.76)
    // An eccentric return keeps the beds from reading as identical pots.
    const facing=x<0?.12:pi+.12
    deck(w,stone,x,h*.44,z,r+.278,.67,.193,facing,pi*1.35)
    deck(w,apricot,x,h*.44-.078,z,r+.18,.36,.076,facing,pi*1.35)
  }
  for(const s of sides){
    for(let i=0;i<5;i++){
      // The bed at the foot of the stair on the gate's side stands off from
      // the stair, leaving a walk along its flank to the gate under the landing.
      const near=s<0&&!i
      const x=near?-6:s*[5.34,3.18,3.08,3.19,3.63][i]
      const z=24.6-i*5.79+s*1.15
      planter(x,z,near?1.9:[2.39,1.96,1.96,2.0,2.16][i],[2.43,2.95,3.41,2.94,3.17][i]+s*.11,3.37+w.rand()*2.04,i%2?2:1)
      const r=2.17+.54*w.rand()
      if(i!==1)planter(s*(10.1+sin(i)),z-.31,r,2.1+w.rand()*.67,3.9+w.rand()*3.8,(i+2)%5)
    }
    for(const z of [26,31.8,38]){
      planter(s*(11.9+cos(z)),z,2.48,2.53,5.3+w.rand()*3.6,4)
      if(z>28)planter(s*6.92,z+1,1.82,2.59,4.1+w.rand()*2.49,0)
    }
  }
  // Facing walls curl back around a set of small salmon-lit passages.
  for(const [i,z] of [19.9,13.8,7.27].entries()){
    const x=[-.37,.28,-.35][i]
    const axis=z-6.64
    const a=-.475,arc=.95
    deck(w,stone,x,2.72,axis,7.41,2.16,.243,a,arc)
    deck(w,blush,x,2.949,axis,7.41,.324,.14,a,arc)
    deck(w,apricot,x,2.631,axis,7.29,1.37,.092,a,arc)
    w.solid(x,z,5.82,1.63,2.57,3.12)
    for(const s of sides){
      const offset=x+s*1.724
      w.box(apricot,offset,1.351,z-.2,.58,2.72,1.369)
      w.solid(offset,z-.2,.62,1.39,-10,2.88)
      w.box(warm,offset-s*.299,1.39,z-.54,.021,2.53,.057)
      const start=s>0?-pi*.74:.36
      deck(w,stone,offset+s*1.47,0,z,1.74,.35,2.728,start,pi*.62)
    }
    pool(w,'#ff6842',x,.031,z,2.66,3.01,.71)
    w.point('#ff6948',x,1.89,z-.37,7,5.07)
  }

  // Rounded bays have real openings, all the way through to the sky.
  const arc=Math.PI*1.25,origin=pi-arc*.5
  const balcony=(level:number,depth:number)=>{
    const y=4.39+level*3.82
    const r=19.45-depth
    deck(w,stone,0,y,18,20.45,20.45-r,.86,origin,arc)
    deck(w,blush,0,y-.42,18,20.4,20.33-r,.46,origin,arc)
    deck(w,warm,0,y-.218,18,r+.225,.265,.091,origin,arc)
    deck(w,warm,0,y-.461,18,r+.491,.329,.082,origin,arc)
    for(let i=0;i<16;i++){
      const theta=(i+.5)*arc/16+origin
      const x=sin(theta)*19.25,z=18+cos(theta)*19.25
      plant(level?3:2,x,y+.77,z,4.32,level===2?3.11+w.rand():1.32+w.rand()*.72)
      plant(5,x,y+.79,z,1.61,1.23)
    }
  }
  for(let level=0;level<3;level++)balcony(level,[1.72,1.12,2.05][level])
  const bay=new T.Shape()
  bay.moveTo(-2.127,0);bay.lineTo(2.127,0);bay.lineTo(2.127,3.23);bay.lineTo(-2.127,3.23);bay.closePath()
  const arch=new T.Path()
  arch.moveTo(-.78,.349);arch.absarc(-.78,1.61,1.261,-pi/2,-1.5*pi,true)
  arch.lineTo(.78,2.871);arch.absarc(.78,1.61,1.261,pi/2,-pi/2,true);arch.closePath()
  bay.holes.push(arch)
  const window=new T.ExtrudeGeometry(bay,{depth:.91,curveSegments:26,bevelSegments:3,bevelThickness:.062,bevelSize:.038})
  for(let i=-9;i<=9;i++){
    const a=i*.211,x=20.12*sin(a),z=18-20.12*cos(a)
    for(const j of [0,1]){
      const y=4.91+j*3.82
      w.mesh(window,apricot,x,y,z).rotation.y=-a
      w.box(warm,x-.943*sin(a),y+.282,z+.943*cos(a),3.88,.052,.09).rotation.y=-a
    }
    if(i===0)continue
    w.cyl(stone,x,2.193,z,.59,.78,4.436,36)
    w.round(x,z,.79,0,4.31)
  }
  for(const s of sides){
    w.box(stone,s*17.76,2.4,17.92,.62,4.8,8.4)
    const light=s<0?'#ffa36e':'#cabeff'
    pool(w,light,s*16.36,.018,17.92,4.1,3.6,.6)
    for(const n of sides){
      const bz=17.92+n*3.03
      w.cyl(blush,s*16.85,.54,bz,.83,.68,1.08,44)
      w.round(s*16.85,bz,.813,0,2.48)
      deck(w,cream,s*16.85,1.02,bz,.91,.37,.14)
      plant(5,s*16.85,1.11,bz,.86,1.37)
      plant(1,s*16.85,1.08,bz,2.3,2.71)
      for(let j=0;j<4;j++)w.cyl(cream,s*17.39,2.25,bz+n*(j-1.5)*.394,.167,.167,4.5,20)
    }
    w.gate(w.links[s<0?0:1],s*16.71,0,17.92,s<0?'#ff8e69':'#b0a7fe',3.34,4.12,-s*pi/2)
    for(const z of [13,22.84,29.3,36.52]){
      w.cyl(blush,s*15.37,3.78,z,.53,.74,7.56,44)
      w.round(s*15.37,z,.71,0,7.59)
      w.round(s*15.37,z,3.56,6.98,8.35)
      deck(w,blush,s*15.37,7.34,z,3.62,3.58,.89)
      deck(w,warm,s*15.37,7.09,z,3.35,3.177,.131)
      plant(4,s*15.37,8.2,z,7.6,6.5)
    }
  }
  const x=3.82,z=4.12
  w.cyl(apricot,x,6.12,z,.36,.53,12.25,46)
  w.round(x,z,.51,-1,12.63)
  w.round(x,z,2.33,12.01,13.94)
  for(const [h,r] of [[12.13,1.97],[12.38,2.13],[12.63,2.29]]){
    deck(w,blush,x,h,z,r,r-.04,.282)
    deck(w,warm,x,h,z,r+.008,.162,.065)
  }
  deck(w,stone,x,12.91,z,2.36,2.23,.98)
  plant(5,x,13.87,z,2.06,1.4)
  plant(3,x,13.84,z,6.74,2.98)
  lift(w,-3.67,1.28)
}

function lift(w:World,x:number,z:number){
  const light=w.mat('#ecb3ac','ceramic',.09),gold=w.mat('#be955e','metal',.127)
  const glass=w.mat('#0b0a1d','metal')
  const shell=w.mat('#cfb6b8','ceramic',.075)
  const face=w.mesh(new T.CylinderGeometry(.97,.97,16.03,80,1,true,.709,TAU-1.418),shell,x,8.03,z)
  face.castShadow=false
  w.round(x,z,1.11)
  w.cyl(shell,x,15.77,z,.97,.97,.62,72)
  w.cyl(glass,x,7.77,z,.803,.803,15.54,72)
  w.arch(light,x,0,z+.79,1.174,15.61,.14,.21)
  for(const s of sides)w.cyl(gold,x+s*.544,7.56,z+.803,.019,.019,15.08,12)
  for(const [h,r] of [[.16,1.018],[16.09,.987]])w.cyl(light,x,h,z,r,r,.147,64)
  const cage=w.cyl(w.mat('#ab8b6a','metal',.169),x,2.32,z+.665,.485,.485,1.58,54)
  cage.userData.live=true
  const edge=w.cyl(flat(w,'#e1caa3',.9),x,3.24,z+.665,.49,.49,.034,48)
  edge.userData.live=true
  w.tick(time=>{cage.position.y=7.76+6.04*cos(time*.207);edge.position.y=cage.position.y+.81})
  for(const i of [-1,0,1])w.cyl(gold,x+i*.32,7.45,z+1.122,.013,.013,14.84,8)
}

const count=10,first=-10,pitch=4.94
function arcade(w:World,plant:Plant){
  const rose=faience(false),oval=faience(true)
  const frame=ovalCasting(),arches=new T.InstancedMesh(frame,oval,count)
  arches.name='Faience ovals'
  arches.castShadow=arches.receiveShadow=true
  w.scene.add(arches)
  const loam=w.mat('#152417','grass')
  const section=new T.Shape()
  section.moveTo(-1.27,-1.34);section.lineTo(1.27,-1.34)
  section.absarc(1.27,-.89,.45,-pi/2,0,false);section.lineTo(1.72,.89)
  section.absarc(1.27,.89,.45,0,pi/2,false);section.lineTo(-1.27,1.34)
  section.absarc(-1.27,.89,.45,pi/2,pi,false);section.lineTo(-1.72,-.89)
  section.absarc(-1.27,-.89,.45,pi,pi*1.5,false);section.closePath()
  const bed=new T.ExtrudeGeometry(section,{depth:1.04,bevelSegments:2,bevelThickness:.045,bevelSize:.038,curveSegments:9})
  const soil=new T.ShapeGeometry(section)
  const lamp=flat(w,'#3051c3',.69)
  function window(x:number,y:number,z:number){
    const a=pi*.25
    for(const i of [-1,0,1])for(const j of [-1,0,1]){
      const cell=w.box(lamp,x+(i-j)*.69,y,z+(i+j)*.69,.792,.061,.792)
      cell.rotation.y=a;cell.castShadow=false
    }
  }
  for(const s of sides){
    w.box(rose,s*7.54,-.27,-34,13.27,.54,52)
    w.box(rose,s*.929,-.127,-32.75,.12,.33,49.5)
    // The channel walls run on to z=-58.5; so does their volume.
    w.solid(s*2.35,-34.3,2.77,48.35,-10,2.44)
    w.solid(s*9.79,-34.86,8,54,-10,4.27)
    w.solid(s*14.19,-32.71,6.1,60.89)
  }
  w.box(w.mat('#1729a8','tile'),0,-.483,-32.75,1.86,.19,49.5)
  w.mesh(new T.PlaneGeometry(1.81,49.5).rotateX(-pi/2),canalSurface(w),0,-.077,-32.75).castShadow=false
  w.box(rose,0,-.29,-61.27,13.2,.58,7.53)
  for(let i=0;i<count;i++){
    const z=first-i*pitch
    arches.setMatrixAt(i,new T.Matrix4().makeTranslation(0,-.076,z))
    w.solid(0,z,3.39,.8,6.13,6.97)
    for(const s of sides){
      w.solid(2.093*s,z,.566,.79,1.28,5.58)
      w.solid(1.78*s,z,.91,.8,5.58,6.47)
      w.box(rose,2.352*s,.19,z,2.83,.385,1.47)
      // The tree wells alternate sides and heights; consecutive openings
      // overlap in perspective without making a straight hedge.
      const offset=s*(2.18+.08*sin(i*1.64)),d=z-2.44
      const h=.652+.467*(.5+.5*cos(i*1.7+s))
      const inner=w.mesh(bed,rose,offset,-.16,d)
      inner.rotation.set(-pi/2,0,pi*.5)
      inner.scale.z=h
      const top=h*1.04-.105
      const ground=w.mesh(soil,loam,offset,top,d)
      ground.rotation.copy(inner.rotation);ground.scale.set(.852,.773,1)
      plant(5,offset,top,d+.51,1.02,1.68)
      plant(5,offset,top,d-.54,1.01,1.49)
      if((i+(s>0?1:0))%4!==3){
        const fuzz=4.28+1.75*w.rand()
        plant(i%2+3,offset+s*.17,top,d,3.54+w.rand()*.43,fuzz)
      }
      for(let j=0;j<2;j++){
        const b=s*(6.85+j*2.41),base=1.38+1.25*j
        w.box(rose,b,base*.5,z-.41,2.31,base,pitch-.13)
        w.box(loam,b,base+.006,z-.41,1.83,.061,pitch-.62)
        plant(5,b,base+.03,z,1.52,1.18)
        if(!j||i%2===0)plant(j?0:4,b,base+.04,z-.69,4.76,3.8+j*2+w.rand()*2.11)
      }
    }
    window(0,8.52,z-2.61)
    if(i%2===0){
      for(const s of sides)window(s*5.22,8.31,z-.71)
    }
  }
  for(const z of [-8,-22,-36,-50])w.point('#b9b8ff',.31,5.74,z,11,11)
  // The faience uses its own grout shader. Cut a real reveal for the
  // mirage instead of relying on the standard plaster's doorway mask.
  const reveal=new T.Shape()
  reveal.moveTo(-9,0);reveal.lineTo(-1.92,0);reveal.lineTo(-1.92,3.47)
  reveal.absarc(0,3.47,1.92,pi,0,true)
  reveal.lineTo(1.92,0);reveal.lineTo(9,0);reveal.lineTo(9,6)
  reveal.lineTo(-9,6);reveal.closePath()
  w.mesh(new T.ExtrudeGeometry(reveal,{depth:.46,curveSegments:32,bevelEnabled:false}),rose,0,0,-61.9)
  w.box(rose,0,6,-61.03,15.12,.57,1.37)
  for(const s of sides){
    w.box(rose,s*4.4,.74,-59.76,3.32,1.48,3.12)
    w.solid(s*4.4,-59.76,3.32,3.12,-10,2.17)
    plant(5,s*4.4,1.48,-59.76,1.5,1.5)
    plant(2,s*4.4,1.48,-59.76,4.2,4.46)
  }
  w.gate(w.next,0,0,-60.94,'#be9eff',3.76,5.35)
  w.sound('pool',-.61,-.11,-19,.44)
  w.sound('pool',.61,-.11,-46,.41)
}

export function terrace(w:World){
  w.light('#dad5ff','#b98e72',.921,'#fff5ee',2.27,[18,33,12])
  w.sky('#01000a','#03010a',null,true)
  w.fog('#090813',21,87)
  w.bounds=[-17.02,17.02,-61.4,40.31]
  const plant=courtyardNursery(w)
  terraces(w,plant)
  arcade(w,plant)
  w.floor=(x,z)=>{
    if(z>22.4&&Math.abs(x)<(z<32?2.48:4.88))return T.MathUtils.clamp((z-22.4)/9.6,0,1)*4.2
    if(z>=-8||z<=-57.5||Math.abs(x)>.91)return 0
    const dist=Math.abs(z-first-Math.round((z-first)/pitch)*pitch)
    const raised=.045+.26*x*x
    const bed=-.347*T.MathUtils.smoothstep(.91-Math.abs(x),0,.29)
    const floor=T.MathUtils.lerp(raised,bed,T.MathUtils.smoothstep(dist,.38,1.1))
    return floor*T.MathUtils.smoothstep(Math.min(-8-z,z+57.5),0,1.3)
  }
  w.start=[0,5.87,34.9];w.look=[0,5.49,8];w.fov=52
  w.path=[w.start,[.61,5.84,32],[-.53,4.19,27.39],[-.2,1.77,22.26],[-.37,1.71,19.9],
    [.28,1.69,13.8],[-.35,1.76,7.27],[-.3,2.13,2.1],[.07,2.81,-4.91],[0,2.68,-10.51],
    [.23,2.57,-20],[-.35,1.78,-31.6],[.26,2.96,-43.1],[0,2.65,-53.6],[0,1.67,-60.94]]
  w.gaze=[w.look,[2,3.67,21],[-.5,2.11,15],[0,1.77,13],[-.38,1.87,10],[.4,1.98,5],
    [-1,2.56,1],[0,3,-9],[0,3,-15],[0,3,-20],[-.3,2.9,-28],[0,2.62,-40],[0,3.01,-53],[0,2.2,-61],[0,1.8,-67]]
  const path:Pt[]=[[.96,7.78,23.92],[-.64,5.63,17.34],[.32,5.67,11.31],
    [-.18,5.68,6.31],[.03,3.47,2.46],[.28,3.32,-3.94],[0,3.84,-11.08],
    [-.31,3.68,-21.65],[.24,4.22,-31.32],[-.16,3.52,-45.5],[.22,3.39,-55.47]]
  guide(w,path)
  w.sound('wind',0,8,7,.34);w.sound('hum',-3.67,2,1.28,.6)
  // Dream Resonance: the garden's lamps swell one after another, outward
  // from the visitor, and settle again.
  const lamps:{light:T.PointLight,base:number}[]=[]
  w.scene.traverse(o=>{const light=o as T.PointLight;if(light.isPointLight)lamps.push({light,base:light.intensity})})
  w.tick(t=>{
    const r=w.resonance
    for(const {light,base} of lamps){
      const age=t-r.start-.07*light.position.distanceTo(r.origin)
      light.intensity=base*(1+(age>0&&age<4.4?1.6*sin(pi*age/4.4)**2:0))
    }
  })
}
