import {Geology} from '../materials/geology'
import {Color,LatheGeometry,Vector2,CylinderGeometry,TorusGeometry, PlaneGeometry, IcosahedronGeometry,
  BufferGeometry,Float32BufferAttribute,Mesh,ShaderMaterial,DoubleSide} from 'three'
import type {World,Pt} from '../world'
import {Landscape,step,bell,folds,signs,pi,sin,cos,min,max,abs} from './exteriorKit'
import {kit,motes} from '../materials/crown'
import {shaft} from '../materials/hallLight'
import {masonry,lamp,veil,ripples,barrow} from './fallsCrown'

function noon(w:World){
  w.light('#e4e6ff','#9583a5',1.45,'#fff2e9',3.3,[20,15,-9])
  w.sky('#09268a','#759dec','#cde7ff')
  w.fog('#6076a5',15,113)
}

function hillside(x:number,y:number,z:number,up:number){
  const dry=step(-2,3,y+.6*folds(x,z))
  const green=new Color('#346039').lerp(new Color('#9cbd51'),.18+dry*.55+.21*folds(.6*x,.8*z))
  const stone=new Color('#302a34').lerp(new Color('#66575e'),.48+.21*sin(y*5+folds(x,z)*3))
  return stone.lerp(green,step(.49,.86,up)).multiplyScalar(.89+.11*folds(x*1.7,z*1.7))
}

// A V of pale birds that crosses the sky from one point to another, then is
// gone until the next pass. Silent, small and far: something to look up for.
function skein(w:World,from:Pt,to:Pt,first:number,every:number,tint='#f2f2ff',count=9,speed=7.5){
  const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2],span=Math.hypot(dx,dy,dz),crossing=span/speed
  const at:number[]=[],wing:number[]=[],beat:number[]=[]
  for(let i=0;i<count;i++){
    const rank=Math.ceil(i/2),side=i%2?1:-1
    const ox=side*rank*1.5+.3*sin(i*7.1),oy=.35*sin(i*3.3),oz=-rank*1.25+.3*cos(i*5.3)
    // Each wing is two slender panels, shoulder to elbow and elbow to tip.
    for(const tip of [-1,1])for(const [x,z,k] of [[0,.13,0],[0,-.12,0],[.55,.02,.5],[.55,.13,.5],[.55,-.07,.5],[1.2,-.24,1]]){
      at.push(ox+tip*x,oy,oz+z);wing.push(k);beat.push(i*1.7)
    }
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new Float32BufferAttribute(at,3))
  geo.setAttribute('wing',new Float32BufferAttribute(wing,1))
  geo.setAttribute('beat',new Float32BufferAttribute(beat,1))
  const fade={value:0}
  const birds=new Mesh(geo,new ShaderMaterial({uniforms:{tm:w.u.tm,fade,tint:{value:new Color(tint)}},transparent:true,depthWrite:false,side:DoubleSide,
    vertexShader:`attribute float wing,beat;uniform float tm;
      void main(){vec3 p=position;p.y+=wing*.4*sin(tm*4.6+beat)+.5*wing*(1.-wing);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float fade;uniform vec3 tint;void main(){gl_FragColor=vec4(tint,fade);}`}))
  birds.frustumCulled=false;birds.rotation.y=Math.atan2(dx,dz);birds.scale.setScalar(2);birds.renderOrder=40;birds.visible=false
  w.scene.add(birds)
  w.tick(t=>{
    const phase=((t-first)%every+every)%every,k=phase/crossing
    birds.visible=t>=first&&k<1
    if(!birds.visible)return
    birds.position.set(from[0]+dx*k,from[1]+dy*k+.6*sin(t*.7),from[2]+dz*k)
    fade.value=.9*step(0,.08,k)*step(1,.92,k)
  })
}

export function valley(w:World){
  const l=new Landscape(w,true)
  w.light('#e4eeff','#88729c',1.31,'#fff2e4',4.29,[-7.6,8.2,-18])
  w.sky('#09268a','#759dec','#cde7ff')
  w.fog('#697eaf',13,126)
  l.skyline(w.mat('#3e4655','rock'),-2,16,75)
  const rock=w.mat('#3c3a43','rock')
  const track=(z:number)=>5.67*bell((z-3)/4.47)-1.75*bell((z-10)/3.31)
  // Two shelves cut through a continuous valley. Horizontal water surfaces intersect
  // the banks above the bed, so the contour of the land defines each pool.
  function height(x:number,z:number){
    const near=step(-4,8,z)
    const open=step(9,24,abs(x))
    const path=step(1.35,5,abs(x-track(z)))
    const approach=.11*sin(.21*z)+path*(.44*folds(x,z)+.022*x)+open*(4+4*folds(x*.5,z*.8))
    const spill=step(-10.44,-11.24,z+.094*sin(x*2.7))
    const crown=step(-18.78,-19.49,z+.08*sin(x*2.2))
    const channel=step(3,8.5,abs(x+8.8+3*crown+.35*sin(z*.56)))
    const shelves=-2+3.99*spill+3.66*crown
    const bank=shelves+.08*folds(x,z)+channel*(1.95+1.15*folds(.84*x,.7*z))
    const far=step(26,41,-z)
    const distance=7.6+3.6*folds(x,z)+step(11,30,abs(x))*(4+5*folds(x*.4,z*.7))
    const rolling=bank*(1-far)+distance*far
    const mask=near+(1-near)*step(-8,1,z)*step(-2,3.8,x)
    const blend=mask+(1-mask)*step(-1,4,z)*bell((x-track(z))/3.3)
    return approach*blend+rolling*(1-blend)
  }
  w.floor=height
  l.terrain(height,110,111,-21,hillside,'grass',288,288)
  // The hills run on behind the arrival to the foot of the mountains, so a
  // levitating visitor never sees them end against open sky.
  l.terrain(height,110,30,49.5,hillside,'grass',288,78)
  l.meadow(1.6,8,-3,21,1400,(x,z)=>Math.hypot(x-5.8,z-3.15)<3.25||abs(x-track(z))<1.38&&z>=3)
  l.route([0,1.67,14],[.83,2.4,0],51,[[.75,2.17,11],[2,2.99,8],[2.5,3.15,5],[-2.8,2.31,7.3],[-5.9,height(-5.9,17.4)+1.67,17.4]],[-7,8,-5.7,22],'#ad6658','#be8581',2.92,3.8,pi)
  w.gaze=[w.look,[2,2,2],[4,2,1],[-7,3,-4],[-6,1.84,17],[-6,1.65,20]]
  const path=w.mat('#c7bedf','plaster')
  const ribbon=new PlaneGeometry(1,1,16,130).rotateX(-pi/2),p=ribbon.attributes.position
  for(let i=0;i<p.count;i++){
    const z=2.18+(p.getZ(i)+.5)*20.5
    const x=track(z)+2.36*p.getX(i)
    p.setXYZ(i,x,height(x,z)+.027,z)
  }
  ribbon.computeVertexNormals();w.mesh(ribbon,path)
  const sill=height(5.8,3.15)
  w.gate(w.links[0],5.8,sill,3.15,'#fc99ba',3.14,5.25,-.46)
  w.arch(w.mat('#f699bc','plaster',.3),5.8,sill,3.15,3.88,5.62,.76,1.36,-.46)
  // Splintered, sun-warmed crags close round the Pink Arch: strata catch
  // the afternoon on their edges and moss lies in every ledge.
  const cliff=masonry(w,{rough:.92,glow:.07,rim:.34,flare:'#ffc890',gain:.16})
  const face=kit(w,'ArchCrag',cliff,1),shard=kit(w,'CragTall',cliff,12),outcrop=kit(w,'CragBroad',cliff,12)
  face(5.8,sill,3.15,'#ffffff',-.46,1)
  w.solid(6,1,6,3.4);w.round(4.05,2.35,.67);w.round(7.7,3.95,.65)
  shard(10,-1,-7.7,'#f4ece6',.4,[6.4,3.3,5.6])
  shard(11.8,-1,4,'#fff4ea',2.1,[3.9,2.5,4.3])
  shard(14.6,-1,-1.5,'#efe6e2',4.4,[4.6,3.8,4.4])
  outcrop(3.05,height(3.05,1.5)-.1,1.5,'#fff2e2',1.2,[1.25,1.1,1.25])
  outcrop(9.25,height(9.25,4.6)-.1,4.6,'#fff2e2',3.3,[1.7,1.5,1.5])
  outcrop(8.2,height(8.2,-2.6)-.2,-2.6,'#f2e8e2',.7,[2.6,2.2,2.2])
  outcrop(1.2,height(1.2,-3.4)-.3,-3.4,'#efe8e6',5.1,[1.9,1.2,1.6])
  w.round(7.8,-2.5,1.25);w.round(1.2,-3.4,.7)
  // Warm motes drift out of the mirage held in the arch.
  veil(w,5.75,sill+.15,3.25,2.7,4.5,'#ffcf9a',.3,.8,2)
  motes(w,{count:80,centre:[5.6,sill+2.3,3.5],size:[2.8,4.3,3.2],tint:'#ffd9a0',tint2:'#ffb6de',rise:.1,sway:.3,pixels:24,energy:.9,answer:2.6})
  l.escarpment(-5.9,height(-5.9,17.4),17.4,2.92,3.8,pi,rock,1.6)
  l.escarpment(0,height(0,20.8),20.8,3.8,4.8,pi,rock,2.8)
  for(const [z,offset,c] of [[10.5,-.35,'#f1954e'],[9.35,.08,'#fe6b45'],[8.51,.45,'#fe855b'],[6.28,-.38,'#ec6739']] as const){
    const x=track(z)+offset
    const garment=w.figure(x,height(x,z),z,c,2.48,undefined,1,true)
    w.tick(t=>{
      // An unhurried pace toward the arch, with the sway and breath of a
      // body under the cloth.
      const beat=.25*t+.08
      const a=z+.34-1.68*sin(beat)
      const b=track(a)+offset
      const stride=t*1.45+z*1.9
      garment.position.set(b,height(b,a)+.02+.017*abs(sin(stride)),a)
      garment.rotation.y=pi*(.5+.5*Math.tanh(10*cos(beat)))-Math.atan2(track(a-.05)-track(a),.05)
      garment.rotation.z=.026*sin(stride)
      garment.rotation.x=.014*sin(stride*.5+1.1)
      garment.scale.y=1+.014*sin(t*1.2+z)
    })
  }
  // The city of needles: ivory and rose, slender as reeds, crowded rank
  // behind rank into the haze. A sung note climbs every spire at once.
  const ivory=masonry(w,{rough:.5,glow:.2,rim:.4,flare:'#fff2d2',gain:1.5,mode:'rise'})
  const cluster=kit(w,'SpireCluster',ivory,18,false),needle=kit(w,'NeedleSpire',ivory,84,false)
  const seat=(x:number,z:number)=>height(x,z)-1.4
  const tints=['#ffeadc','#ffc6da','#f6b1cf','#e2c4ff','#ffe1c2']
  for(const [i,[x,z,h]] of [[-1,-48,29],[-9,-45,22],[7,-46,24],[-15,-50,27],[13,-50,21],[-5,-55,35],[4,-56,30],[-20,-46,17],
    [18,-45,15],[-11,-58,31],[11,-59,28],[-3.5,-42,15],[3.5,-41.5,13],[-25,-52,22],[22,-54,20],[-30,-47,14],[27,-48,13]].entries()){
    cluster(x,seat(x,z),z,tints[i%5],i*2.4,[h*.98,h,h*.98])
  }
  for(let i=0;i<64;i++){
    const x=-31+60*w.rand(),z=-40-21*w.rand()
    const h=(5+12*w.rand())*(1+.55*bell((x+1)/13))
    needle(x,seat(x,z),z,tints[i%5],w.rand()*6.28,[h*1.15,h,h*1.15])
  }
  w.mist('#f8e8ee',-2,9.6,-39,62,5,.4)
  w.mist('#f4e2f0',1,10.5,-45,72,6,.3)
  w.mist('#efe0f4',-4,11,-53,84,8,.3)
  veil(w,-2,6.5,-38.5,74,9,'#ffe8d4',.3,.35)
  veil(w,2,7,-50,86,15,'#ffdce6',.2,.3)
  for(const [x,top,z,width,plunge] of [[-8.72,2.35,-10.97,8.04,-1.34],[-12.6,6.21,-19.13,8.64,2.35]]){
    l.headwater(x,top,z,width,8.85,-12.6,'#456984')
    l.spillway(x,top,z,width,plunge)
    l.haze(x,plunge+.3,z+1)
    // Sunlit spray stands up off each plunge.
    veil(w,x,plunge-.2,z+1.5,width*1.25,5.4,'#fff4e2',.5,1.5)
    veil(w,x+1.2,plunge,z+2.8,width*.9,3.3,'#e6fbff',.34,2)
  }
  w.water(-8.3,-1.34,-5.04,20,15,'#395374',true)
  ripples(w,-8.3,-1.325,-5.04,20,15,'#5ff2e2',.62,[[-8.72,-9.5,1],[-5.4,-9.9,.6],[-11.6,-9.9,.6]])
  w.mist('#cfefff',-10,.6,-8,14,2,.36)
  for(let i=0;i<80;i++){
    const x=(i%2?1:-1)*(3.1+w.rand()*3.8),z=w.rand()*15-4
    if(abs(x-track(z))<1.45&&z>=3)continue
    const radius=.035+w.rand()*.23
    w.mesh(new IcosahedronGeometry(radius,1),rock,x,height(x,z)-.045,z).scale.y=.45
  }
  w.figure(-6.27,height(-6.27,7.36),7.36,'#ec7135',.45)
  w.sound('falls',-9,1,-7)
  w.sound('wind',7,7,-4,.46)
  w.point('#ffe1af',-3,3.4,10,8,8)
  for(let i=0;i<12;i++){
    const x=4.5+cos(i*pi/6)*1.6,z=17+sin(i*pi/6)*1.55
    w.figure(x,height(x,z),z,i%2?'#ff8b49':'#ffb2b1',-pi/2-i*pi/6,undefined,.8)
  }
  // Now and then, high over the valley, a skein of white birds crosses.
  skein(w,[-130,31,-66],[130,39,-42],24,96)
}

export function reservoir(w:World){
  const l=new Landscape(w,true)
  noon(w);l.skyline(w.mat('#544860','rock'),-3,18,72)
  w.floor=(x,z)=>{
    const rim=abs(x)-6.8-.44*sin(z*.57)-.18*cos(z*1.23)
    const toe=z-10.08+2.28*(x/6.7)**2+.38*sin(.86*x+.61)+.15*sin(1.38*x)
    const edge=(Math.hypot(rim-toe,.51)+rim+toe)*.5
    const drain=1-step(1.24,2.04,Math.hypot((x+6.46)*1.21,z-2))
    const deck=step(-1.22,.55,max(edge,-z-12))*(1-drain)
    const rolling=step(10.6,22,max(abs(x),-z-5))
    return -.53+deck*.62+rolling*(4.4+4.4*folds(x,z))+rolling*step(19,40,-z)*3
  }
  l.terrain(w.floor,102,108,-20,hillside,'grass',252,252)
  // As in the Valley: the hills run on behind the arrival to the mountains.
  l.terrain(w.floor,102,30,49,hillside,'grass',252,70)
  l.meadow(7.5,11,-11,19,800)
  l.route([0,1.67,16],[0,3.8,-7],48,[[.1,1.6,11],[3.6,1.19,7],[7.8,1.69,3],[8.95,1.69,-5],[9,1.67,-13]],[-10,11,-14,24],'#db775a','#e48664')
  barrow(w,0,22.8,w.mat('#557a3e','grass'),'#e9dfe6',{flare:'#ffc890'})
  w.gaze=[w.look,[0,3,-8],[0,2,-9],[3,3,-7],[9,2,-13],[9,2,-18]]
  const clay=w.mat('#f88968','ceramic'),stone=w.mat('#a68291','tile')
  // The dam is dressed as a monument: battered ashlar buttresses, corbelled
  // battlements over each sluice, and two lit towers with slit windows.
  const ashlar=masonry(w,{rough:.8,glow:.08,rim:.2,flare:'#ffe0b0',gain:.45,speed:9})
  const tower=kit(w,'SluiceTower',ashlar,4),roof=kit(w,'SluiceRoof',ashlar,4)
  const panes=kit(w,'SluiceLights',lamp(w,'#ffc66e',1.35,2.6),4,false)
  const prop=kit(w,'Buttress',ashlar,8),walk=kit(w,'Battlement',ashlar,8)
    w.water(0,-.08,-1.5,18,27,'#47708b')
  w.floorReflection(-.08)
  l.escarpment(9,w.floor(9,-13),-13,3.6,5,0,w.mat('#745654','rock'),3.15)
  for(const s of signs){
    for(let i=0;i<15;i++){
      const x=s*(12+w.rand()*14),z=w.rand()*35-17
      l.pine(x,w.floor(x,z)-.26,z,4+w.rand()*8)
    }
  }
  for(const x of [-4.25,0,4.25]){
    const h=x===0?8:6.4
    w.arch(stone,x,0,-9,3,h,1,5)
    w.box('#221b29',x,h*.5,-10.65,3,h,1)
    w.box(stone,x,1.3,-8,3,2.72,3.55)
    w.cyl(w.mat('#7a5e67','ceramic'),x,2.49,-6.27,.146,.146,3).rotation.z=pi/2
    w.water(x,2.733,-8.25,2.94,3.55,'#3b5f7c')
    w.fall(x,2.74,-6.14,2.8,2.82,0,'#c7cdef',false,'sluice')
    for(const s of signs){
      l.spillstone(x+s*1.53,2.52,-6.24,.34,.34,.47)
      l.spillstone(x+s*1.5,-.043,-5.7,.51,.38,.59)
    }
    w.solid(x,-9,5,6)
    for(const s of signs)walk(x+s*1.0625,h+.2,-6.52,'#f0a58c',0,[1.0625,1,1])
    w.box(stone,x,h-.1,-8.5,4.25,.78,4)
    veil(w,x,-.1,-5.45,3.7,3.5,'#f4fbff',.42,1.6)
  }
  for(const s of signs){
    const x=s*2.1
    for(const cast of [tower,roof,panes])cast(x,-.5,-6.5,cast===roof?'#f08460':cast===tower?'#d8bcc4':'#ffffff',s*.4,[.8,1.4,.8])
    for(const cast of [tower,roof,panes])cast(s*7.35,-.4,-9.3,cast===roof?'#f08460':cast===tower?'#cfb2bc':'#ffffff',s*1.1,[.98,.94,.98])
    prop(s*6.5,-.3,-6.5,'#c9a9b4',0,[1.15,1.02,1.2])
    prop(s*6.75,-.3,-9.6,'#c9a9b4',s*pi/2,[1.15,.96,1.1])
    w.solid(s*7.7,-9.3,1.3,2)
  }
  w.mist('#eaf5ff',0,.55,-5.1,13.5,2.3,.4)
  ripples(w,0,-.066,-1.5,17,26,'#6ff0e6',.5,[[-4.25,-5.5,.8],[0,-5.5,1],[4.25,-5.5,.8]])
  // The ribbed rose silo above the outlet at 02:39, with two recessed
  // expansion joints cut below the hemispherical crown.
  const profile=[[1.84,-1],[1.84,5.51],[1.82,5.54],[1.73,5.55],[1.73,5.6],
    [1.84,5.61],[1.84,5.78],[1.73,5.79],[1.73,5.84],[1.83,5.85],[1.84,5.89]]
  for(let i=0;i<=24;i++)profile.push([1.84*cos(i*pi/48),6+1.84*sin(i*pi/48)])
  const silo=new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),288)
  const wall=silo.attributes.position
  for(let i=0;i<wall.count;i++){
    if(wall.getY(i)>5.52)continue
    const a=32*Math.atan2(wall.getX(i),wall.getZ(i))
    const groove=1-.018*((1+cos(a))*.5)**6
    wall.setXYZ(i,wall.getX(i)*groove,wall.getY(i),wall.getZ(i)*groove)
  }
  silo.computeVertexNormals()
  w.mesh(silo,w.mat('#ed927f','ceramic'),-11,0,3)
  for(const y of [5.57,5.81])w.cyl('#653245',-11,y,3,1.79,1.79,.058)
  w.round(-11,3,1.84,-1,7.85)
  w.mesh(new CylinderGeometry(1.42,1.42,5.14,64,1,true),w.mat('#cf9484','ceramic'),-8.4,1.1,2).rotation.z=pi/2
  // Riveted bronze collars bind the main where its lengths meet, and a
  // heavier one finishes the mouth; nothing stands proud of the grass.
  const bronze=w.mat('#c98a58','metal',.2),rivet=w.mat('#5a3a44','metal',.05)
  for(const [x,size] of [[-9.7,1],[-8.25,1],[-6.8,1],[-5.93,1.09]]){
    const band=[[1.43,-.2],[1.5,-.2],[1.53,-.15],[1.53,-.07],[1.63,-.05],[1.66,0],[1.63,.05],[1.53,.07],[1.53,.15],[1.5,.2],[1.43,.2]]
    const collar=w.mesh(new LatheGeometry(band.map(([r,y])=>new Vector2(r*(size>1?1.02:1),y*size)),64),bronze,x,1.1,2)
    collar.rotation.z=pi/2
    for(const side of signs)for(let k=0;k<16;k++){
      const a=(k+.5)*pi/8
      w.cyl(rivet,x+side*.115*size,1.1+1.555*sin(a),2+1.555*cos(a),.05,.062,.05,8).rotation.set(a,0,0)
    }
  }
  veil(w,-4.8,-.1,2,3.5,2.7,'#f4fbff',.36,1.6)
  const bore=new CylinderGeometry(1.16,1.23,1.53,64,1,true).scale(1,1,-1)
  bore.computeVertexNormals()
  w.mesh(bore,w.mat('#673433','ceramic'),-6.57,1.1,2).rotation.z=pi/2
  w.cyl('#312238',-7.31,1.1,2,1.22,1.22,.1).rotation.z=pi/2
  w.fall(-5.84,.828,2,1.98,.908,pi/2,'#b7d2ef',false,'pipe')
  w.solid(-8,2,5,3)
  for(const [x,z] of [[2,6],[-1,-1],[-3,4]]){
    const ring=w.mesh(new TorusGeometry(.52,.14,10,40),clay,x,.03,z);ring.rotation.x=pi/2;l.wave(ring,.94,.045)
  }
  for(let j=0;j<4;j++){
    const x=1.3+(j%2)*2.34,z=-2.72+j*1.76
    w.figure(x,-1.34,z,j%2?'#be5647':'#80658a',-.7,[x+.31,-1.32,z+1.12],.89)
  }
  w.sound('falls',0,1,-6);w.sound('pool',-5,0,2)
  // Seen only from the air: in a dell behind the eastern ridge, seven robed
  // figures stand in a ring round a small light.
  const dell:[number,number]=[35,-15]
  ;['#f3a7d8','#e04fb4','#f2cf5a','#ee8a4c','#8f6ad8','#f4ecf7','#d9504c'].forEach((c,i)=>{
    const a=2*pi*i/7,x=dell[0]+2.5*sin(a),z=dell[1]+2.5*cos(a)
    w.figure(x,w.floor(x,z),z,c,a+pi)
  })
  w.ball(w.mat('#fff1c9','flat',1.5),dell[0],w.floor(...dell)+.55,dell[1],.16).castShadow=false
  w.glow('#ffd28a',dell[0],w.floor(...dell)+.6,dell[1],4.2,.55)
}

export function citadel(w:World){
  const l=new Landscape(w)
  w.light('#e0acff','#60415e',1.25,'#ffb0ca',2.4,[-15,10,2])
  w.sky('#281527','#ef5728','#692738')
  w.fog('#763f50',19,102); w.celestial('sun',[-1.95,41,-85],.109,'#ff6327')
  l.route([0,1.67,17],[0,5.1,0],52,[[1,1.8,12],[2.3,1.67,7],[2.43,1.67,1],[3.86,1.67,-5]],[-6,7,-6,25],'#d994aa','#a96b99')
  const stone=w.mat('#443440','rock'),crags=new Geology(w)
  // From above the citadel's cliffs stood on nothing, an island in flat
  // orange. Dusk upland now runs away behind them on either side, and the
  // valley floor carries on, dark, before and beyond the city.
  const upland=(x:number,z:number)=>{
    const shoulder=step(15.5,23,abs(x)+1.2*sin(z*.17)+.6*sin(z*.43))
    return -3.2+shoulder*(8.2+2.2*folds(x*.21,z*.19)+1.2*sin(x*.07-z*.05))+step(45,130,abs(x))*7
  }
  l.terrain(upland,280,280,0,(_,y,__,up)=>new Color('#2c1d2b').lerp(new Color('#6b4352'),step(1,8,y)*step(.5,.95,up)),'rock',170,170)
  // The citadel in its last light: lit towers, ribbed domes, fluted deco
  // shafts and needle clusters, each in its own dusk colour.
  const dusk=masonry(w,{rough:.6,glow:.15,rim:.34,flare:'#ffcf8a',gain:.36,speed:10})
  const glass=lamp(w,'#ffb85a',1.45,2.8)
  const tower=kit(w,'SluiceTower',dusk,6),roof=kit(w,'SluiceRoof',dusk,6),panes=kit(w,'SluiceLights',glass,6,false)
  const dome=kit(w,'Dome',dusk,12),domeGlass=kit(w,'DomeLights',glass,12,false)
  const flute=kit(w,'FlutedTower',dusk,12),fluteGlass=kit(w,'FlutedLights',glass,12,false)
  const cluster=kit(w,'SpireCluster',dusk,12),prop=kit(w,'Buttress',dusk,24),walk=kit(w,'Battlement',dusk,20)
  const hues=['#eaa9cc','#c7a3ee','#f6c6b2','#f39a68','#9d9cf2']
  // Two receding cliff courses leave the pale spires silhouetted against
  // open sky, with low columnar basalt catching light at the river's foot.
  for(const s of signs){
    for(let i=0;i<13;i++){
      const z=24-i*5.16,x=s*(13.9+w.rand()*3.84)
      const h=7.6+step(17,-26,z)*11.8+w.rand()*5.6
      crags.add(i%3?'Escarpment':'Basalt',x,-.68,z,5.87,h,5.99,-s*1.53+.22*sin(i),i%2?'#493949':'#58424d')
      crags.add('Basalt',s*(9.51+w.rand()*.77),-.37,z,4.52,h*(.21+.23*w.rand()),2.37,-s*1.46,'#54404f')
    }
    for(const [i,z] of [-1,-8.61,-16.29,-23.9,-31.7].entries()){
      const x=s*(i===0?9.44:8.47+1.11*sin(i+s)),y=5.28+i*1.52+.71*sin(i*2.7+s)
      const r=1.62+.26*cos(i*2.23+s)
      const kind=(i+(s>0?1:0))%3,hue=hues[(i*2+(s>0?1:3))%5],lift=(i===0?7.47:9.33)+1.88*sin(s*.93+i*2.4)
      if(kind===0){
        const size:[number,number,number]=[r*.96,(y+lift*.62)/10,r*.96]
        tower(x,-.3,z,hue,i,size);roof(x,-.3,z,'#f28c54',i,size);panes(x,-.3,z,'#ffffff',i,size)
      }else if(kind===1){
        w.cyl(hue,x,y*.5,z,r,r*1.13,y)
        w.cyl('#efc7b1',x,y-.08,z,r*1.026,r*1.036,.14)
        dome(x,y,z,'#dcb6f4',i,r*1.03);domeGlass(x,y,z,'#ffffff',i,r*1.03)
        const h=y+lift*.5
        flute(x-s*1.7,-.3,z+1.9,'#f8ccb8',0,[h*.6,h,h*.6]);fluteGlass(x-s*1.7,-.3,z+1.9,'#ffffff',0,[h*.6,h,h*.6])
      }else{
        const h=y+lift
        flute(x,-.3,z,hue,0,[h*.66,h,h*.66]);fluteGlass(x,-.3,z,'#ffffff',0,[h*.66,h,h*.66])
        // The cluster beside the gate stands clear of its passage wall.
        cluster(x-s*(s>0&&i===1?.1:1.9),y*.22,z+1.7,'#ffe0ea',i,[8.5,11.5,8.5])
      }
    }
    for(let i=0;i<5;i++){
      const z=5.8-i*5.58,x=s*(8.71+.28*sin(i+s))
      crags.add('Basalt',x,-.27,z,3.54,4.41+1.39*sin(i*2.41+s),1.85,-s*1.37,'#664956')
    }
  }
  l.escarpment(0,0,23.8,3.8,4.8,pi,stone,3.8)
  w.arch('#bd7297',3.86,0,-5.48,4.48,5.43,.67,1.22)
  for(const s of signs)w.cyl('#b97091',3.86+s*2.57,2.67,-5.23,.38,.45,5.34)
  const waterline=-.174
  const side=(s:number,z:number)=>-2+s*(2.97+.19*sin(z*1.84+s)+.184*cos(z*.79)+.083*folds(4*s,z*4))
  const toe=(x:number)=>13.68-.156*(x+2)**2+.24*cos(x*2.31)+.17*folds(5*x,12)
  // The actual bed descends in two broken terraces. Extend the water well
  // under the surrounding dry rock so only the carved contour is visible.
  const bed=(x:number,z:number)=>{
    const rim=max(side(-1,z)-x,x-side(1,z))
    const end=max(z-toe(x),-z-6.1)
    const edge=(Math.hypot(rim-end,.754)+rim+end)*.5
    const platform=step(.51,1.06,Math.hypot(x+5.2,z-3-4*min(2,max(0,Math.round((z-3)/4)))))
    const wet=.298*step(-.76,-.28,edge)+.24*step(-.214,.061,edge)+.18*step(.14,.46,edge)-.725
    return wet*platform+.049*folds(x*3.2,z*2.1)*platform+step(5.61,8.46,abs(x))*(.46+.47*folds(x,z))
  }
  l.terrain(bed,38,66,0,(x,y,z,up)=>{
    const base=new Color('#45313b').lerp(new Color('#755662'),step(-.35,.04,y))
    return base.lerp(new Color('#3c513c'),step(.24,.74,y)*up).multiplyScalar(.79+.16*folds(x,z))
  },'rock',202,324)
  w.floor=(x,z)=>min(.28,max(-.42,bed(x,z)))
  w.water(-2,waterline,4,9.3,24,'#485784')
  for(const s of signs)for(let i=0;i<21;i++){
    const z=-5.15+i*.884,x=side(s,z)
    if(s<0&&[3,7,11].some(center=>abs(center-z)<.7))continue
    const size=.32+.32*w.rand()
    crags.add('Shingle',x+s*.083,-.312,z,size,.31+.29*w.rand(),.765+.243*w.rand(),pi*w.rand(),'#6b4d55')
  }
  for(let i=0;i<=11;i++){
    const x=-5.27+i*.552
    crags.add('Shingle',x,-.274,toe(x),.46+.1*w.rand(),.32+.14*w.rand(),.54+.26*w.rand(),i*1.47,'#805b58')
    if(i%3===0)crags.add('Shingle',x+.31,-.27,toe(x)-.54,.22,.21,.26,i,'#7c5658')
  }
  for(let i=0;i<4;i++){
    const y=3.45*(i+1),z=-6-i*7
    if(i===0){
      w.box(stone,-3.36,y*.5,z-4,9.96,y,8)
      w.box(stone,7.41,y*.5,z-4,2.21,y,8)
      w.box(stone,3.9,y*.5,z-5.73,5,y,4.54)
    }else w.box(stone,0,y*.5,z-4,17,y,8)
    // The lowest fall ends against the gate: keep its shoulder out of the arch.
    l.spillway(-2,y+.088,z+.22,6,i===0?waterline:y-3.45+.088,false,i===0?1:0)
    l.headwater(-2,y+.088,z+.22,6,7.37,-2,'#5b67aa')
    for(const side of signs)for(let k=0;k<4;k++){
      l.spillstone(-2+side*(3.46+.28*sin(k)),y-.13,z-1-k*1.67,.88,.48+.17*sin(y+k),1.48,false)
    }
    l.haze(-2,y-3,z+1)
    veil(w,-2,i===0?waterline:y-3.45,z+1.5,7.6,3.3,'#ffd2b4',.34,1.5)
    const x=i%2?-6.5:3.1
    const h=7.6+5.1*w.rand()
    // The first terrace's spires and dome stand behind the gate's passage,
    // which runs 2.6 m into the rock.
    const back=i===0?z-3.2:z
    cluster(x,y-.2,back-2,'#ffd3e2',i*1.3,[h*.85,h*1.3,h*.85])
    w.cyl('#de4f29',x+2.67,y+1,back-1.28,.94,1.06,2)
    dome(x+2.67,y+2,back-1.28,'#f2a69c',i,.99);domeGlass(x+2.67,y+2,back-1.28,'#ffffff',i,.99)
    w.cyl('#dbb24b',x+2.67,y+.12,back-1.28,1.96,2.1,.4)
    // Each tier front is buttressed and carries a crenellated walk.
    for(const bx of i===0?[-7.3,-5.75,7.4]:[-7.6,-5.75,1.75,4.4,7.3])prop(bx,y-3.45,z,'#a98398',0,[1,3.45/6.3,1])
    for(const bx of i===0?[-7.2,7.4]:[-7.2,2.9,4.9,6.9])walk(bx,y-.2,z,'#dba2b6',0,1)
  }
  const urnProfile=[[.6,0],[.64,.07],[.5,.15],[.3,.25],[.23,.4],[.29,.52],[.56,.66],[.9,.9],[1.03,1.16],[1,1.36],[.9,1.46],[.96,1.5],[.9,1.54],[.78,1.5],[0,1.46]]
  const alabaster=lamp(w,'#ffd9a4',1.2,1.7)
  for(const s of signs)for(let i=0;i<3;i++){
    const x=s*5.2,z=i*4+3
    // Fluted urn braziers carry a globe of lit alabaster down both banks.
    const urn=new LatheGeometry(urnProfile.map(([r,y])=>new Vector2(r,y)),40)
    const side=urn.attributes.position
    for(let k=0;k<side.count;k++){
      const y=side.getY(k)
      if(y<.56||y>1.36)continue
      const flute=1-.1*(.5+.5*cos(14*Math.atan2(side.getX(k),side.getZ(k))))**2
      side.setXYZ(k,side.getX(k)*flute,y,side.getZ(k)*flute)
    }
    urn.computeVertexNormals()
    w.mesh(urn,w.mat(i%2?'#ce6552':'#cd9456','ceramic',.22),x,0,z)
    const lip=w.mesh(new TorusGeometry(.9,.04,8,48),w.mat('#ffbf76','flat',.5),x,1.53,z);lip.rotation.x=pi/2
    w.ball(alabaster,x,1.98,z,.62).castShadow=false
    w.glow('#ff9c43',x,2,z,4.1,.38)
    w.cyl(stone,x,-.16,z,.98,1.12,.34,12)
    w.round(x,z,1.15)
  }
  w.box(w.mat('#8c6576','plaster'),2.68,-.08,8,2.62,.26,25)
  for(const s of signs)for(let i=0;i<19;i++){
    const x=s*(6.71+w.rand()*1.7),z=18-i*1.69
    crags.add('Shingle',x,-.241,z,.922+w.rand()*.324,.691+w.rand()*1.42,1.24+w.rand()*.58,w.rand()*pi,'#644355')
  }
  w.point('#efbca9',-.54,2.38,11.86,7.5,8.5)
  // Golden-amber god-rays from the low sun cut diagonally across the
  // cascading tiers; a sung note opens them wide.
  const rays={value:.8}
  for(let k=0;k<6;k++){
    const sx=-21+k*4.3+2*sin(k*2.1),sy=23+3*cos(k*1.7),sz=-33+k*2.6
    shaft(w,[sx-9.3,sy+13.8,sz-18],[sx+15.5,sy-23,sz+30],1.6+1.7*sin(k*1.3)**2,'#ffad52',.46,rays)
  }
  w.tick(t=>{rays.value=.74+.14*sin(t*.21)+1.1*w.resonance.bloom.value})
  w.sound('falls',-2,2,-4);w.sound('wind',0,6,10,.4)
  // At long intervals a skein of birds goes home across the face of the sun.
  skein(w,[80,28,-45],[-80,35,-45],30,112,'#ffc79a')
}
