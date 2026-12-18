import {activity,casting,copies,dust,shaft} from '../materials/crown'
import {ring} from './interiorForms'
import {Geology} from '../materials/geology'
import {Color,LatheGeometry,Vector2,CylinderGeometry,TorusGeometry, PlaneGeometry, IcosahedronGeometry} from 'three'
import type {World} from '../world'
import {Landscape,step,bell,folds,signs,pi,sin,cos,min,max,abs} from './exteriorKit'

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

function bastion(w:World,x:number,y:number,z:number,r:number,h:number,tone:string){
  const brass=w.mat('#cc8761','metal',.26)
  casting(w,'Bastion',w.mat(tone,'tile',.14),x,y,z,r,h,r)
  casting(w,'Lantern',brass,x,y+h,z,r*.95,r*2.7,r*.95)
  for(const f of [.41,.82,.976])ring(w,brass,x,y+f*h,z,r*1.04,r*.043)
  for(let j=0;j<12;j++){
    const a=pi*j/6
    const px=x+r*sin(a),pz=z+r*cos(a)
    w.box(brass,px,y+.87*h,pz,r*.31,.078*h,.21*r).rotation.y=a
    for(const f of [.61,.918]){
      w.box(w.mat('#ffa650','flat',.32),x+.92*r*sin(a),y+f*h,z+.92*r*cos(a),.081*r,(f>.9?.057:.118)*h,.159*r).rotation.y=a
    }
  }
  w.glow('#ffb771',x,y+h*1.05,z,r*3.79,.21)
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
  l.meadow(1.6,8,-3,21,1400,(x,z)=>Math.hypot(x-5.8,z-3.15)<3.25||abs(x-track(z))<1.38&&z>=3)
  l.route([0,1.67,14],[.83,2.4,0],51,[[.75,2.17,11],[2,2.99,8],[2.5,3.15,5],[-2.8,2.31,7.3],[-5.9,height(-5.9,17.4)+1.67,17.4]],[-7,8,-5.7,22],'#ad6658','#be8581',2.92,3.8,pi)
  w.gaze=[w.look,[2,2,2],[5,2,3],[-1,3,-12],[-6,1.84,17],[-6,1.65,20]]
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
  const ridge=w.mat('#a38370','rock',.21),moss=w.mat('#787f4c','rock',.18)
  for(let j=0;j<19;j++){
    const a=(j/18-.5)*pi
    const x=5.8+3.46*sin(a),z=2.14+1.79*sin(a)-.45*cos(7*a)
    const top=5.15+3.54*cos(a)+.72*sin(8*a)
    const foot=5.34*step(3.61,2.76,abs(x-5.8))
    casting(w,'Schist',j%4?ridge:moss,x,(top+foot)*.5,z,.88,(top-foot)*.52,1.07,j*1.69)
  }
  for(const s of signs)for(let k=0;k<6;k++){
    const x=5.8+s*(2.76+.28*k),z=2.97+s*1.43+.32*sin(k*2)
    casting(w,'Schist',k%3?ridge:moss,x,1.43,z,.57,2.13+.92*sin(k*4),.84,k)
  }
  w.point('#ffe3af',2,6,6,44,12)
  w.solid(6,1,6,3.4);w.round(4.05,2.35,.67);w.round(7.7,3.95,.65)
  casting(w,'Schist',ridge,10,1,-7.7,7,10,5.2,.23)
  casting(w,'Schist',ridge,11.8,0,4,3.76,8.6,4,.2)
  l.escarpment(-5.9,height(-5.9,17.4),17.4,2.92,3.8,pi,rock,1.6)
  l.escarpment(0,height(0,20.8),20.8,3.8,4.8,pi,rock,2.8)
  for(const [z,offset,c] of [[10.5,-.35,'#f1954e'],[9.35,.08,'#fe6b45'],[8.51,.45,'#fe855b'],[6.28,-.38,'#ec6739']] as const){
    const x=track(z)+offset
    const garment=w.figure(x,height(x,z),z,c,2.48,undefined,1,true)
    w.tick(t=>{
      const beat=.32*t+.08
      const a=z+.34-1.68*sin(beat)
      const b=track(a)+offset
      garment.position.set(b,height(b,a)+.02,a)
      garment.rotation.y=pi*(.5+.5*Math.tanh(10*cos(beat)))-Math.atan2(track(a-.05)-track(a),.05)
    })
  }
  for(let j=0;j<3;j++){
    const city=Array.from({length:31},(_,i)=>{
      const x=-17+i*.95+sin(i*4.25+j)*1.33
      const radius=.49+.47*cos(i*4.33+j)**2
      const h=7.65+9.34*sin(i*1.24+j*4)**8+6.6*bell((x+3)/5.7)-j*.55
      return [x,5.31,-40-j*6.8+2.55*cos(2*i),radius,h,radius,i*.27]
    })
    copies(w,'Lance',w.mat(['#f8e6d5','#ffbdcb','#ecd2ff'][j],'ceramic',.46),city)
    w.mist('#ffdbbc',-3,9+j,-35-j*7,38,9,.33)
  }
  dust(w,[-9,2,-9],[11,7,5],'#affaff',1350,.72,activity(w,1.35),.86,true)
  shaft(w,[-14,22,-17],[-4,-2,-4],1.6,5,'#fff5b8',activity(w,.14))
  for(const [x,top,z,width,plunge] of [[-8.72,2.35,-10.97,8.04,-1.34],[-12.6,6.21,-19.13,8.64,2.35]]){
    l.headwater(x,top,z,width,8.85,-12.6,'#456984')
    l.spillway(x,top,z,width,plunge)
    l.haze(x,plunge+.3,z+1)
  }
  w.water(-8.3,-1.34,-5.04,20,15,'#237282',true)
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
  l.meadow(7.5,11,-11,19,800)
  l.route([0,1.67,16],[0,3.8,-7],48,[[.1,1.6,11],[3.6,1.19,7],[7.8,1.69,3],[8.95,1.69,-5],[9,1.67,-13]],[-10,11,-14,24],'#db775a','#e48664')
  w.gaze=[w.look,[0,3,-8],[0,2,-9],[3,3,-7],[9,2,-13],[9,2,-18]]
  const clay=w.mat('#f88968','ceramic'),stone=w.mat('#a68291','tile')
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
    for(let j=-3;j<=3;j++)w.box(clay,x+.55*j,h+.9,-7,.45,1.4,1.3)
    w.box(stone,x,h-.1,-8.5,4.25,.78,4)
  }
  for(const s of signs){
    const x=s*2.1
    bastion(w,x,0,-6.36,.97,10.36,'#b38978')
    bastion(w,s*6.44,0,-6.61,.71,6.79,'#a87c76')
  }
  w.mist('#c2efff',0,.41,-5.24,16,2.9,.61)
  dust(w,[0,.86,-4.89],[13,2.25,4],'#d2f3ff',1208,.74,activity(w,1.41))
  shaft(w,[6,14,-7],[-2,-1,-1],1.41,3.37,'#ffe9b8',activity(w,.16))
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
  w.mesh(new CylinderGeometry(1.42,1.42,5.14,64,1,true),clay,-8.4,1.1,2).rotation.z=pi/2
  const rim=w.mat('#d38c57','metal',.21)
  for(const x of [-9,-7.5,-6.18]){
    casting(w,'Flange',rim,x,1.1,2,1.65,.43,1.65).rotation.z=-pi/2
    for(let k=0;k<16;k++){
      const a=k*pi/8
      w.cyl('#553848',x+.433,1.1+1.37*sin(a),2+1.37*cos(a),.071,.071,.085,6).rotation.z=pi/2
    }
  }
  const bore=new CylinderGeometry(1.16,1.23,1.53,64,1,true).scale(1,1,-1)
  bore.computeVertexNormals()
  w.mesh(bore,w.mat('#673433','ceramic'),-6.57,1.1,2).rotation.z=pi/2
  w.cyl('#312238',-7.31,1.1,2,1.22,1.22,.1).rotation.z=pi/2
  const trim=new TorusGeometry(1.287,.127,14,64)
  w.mesh(trim,clay,-5.83,1.1,2).rotation.y=pi/2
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
}

export function citadel(w:World){
  const l=new Landscape(w)
  w.light('#e0acff','#60415e',1.25,'#ffb0ca',2.4,[-15,10,2])
  w.sky('#281527','#ef5728','#692738')
  w.fog('#763f50',19,102); w.celestial('sun',[-1.95,41,-85],.109,'#ff6327')
  l.route([0,1.67,17],[0,5.1,0],52,[[1,1.8,12],[2.3,1.67,7],[2.43,1.67,1],[3.86,1.67,-5]],[-6,7,-6,25],'#d994aa','#a96b99')
  const stone=w.mat('#443440','rock'),crags=new Geology(w)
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
      bastion(w,x,0,z,r,y+2.4,i%2?'#ab6879':'#c4868f')
      casting(w,'Lance',w.mat('#ecb3ac','metal',.22),x-s*1.58,0,z-.95,.77,y*1.68,.77)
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
    l.spillway(-2,y+.088,z+.22,6,i===0?waterline:y-3.45+.088,false)
    l.headwater(-2,y+.088,z+.22,6,7.37,-2,'#5b67aa')
    for(const side of signs)for(let k=0;k<4;k++){
      l.spillstone(-2+side*(3.46+.28*sin(k)),y-.13,z-1-k*1.67,.88,.48+.17*sin(y+k),1.48,false)
    }
    l.haze(-2,y-3,z+1)
    const x=i%2?-6.5:3.1
    const h=7.6+5.1*w.rand()
    bastion(w,x,y,z-2,1.12,h*.72,'#e1a3b4')
    w.mist('#ffccaa',-2,y-2.67,z+1,10,3.63,.48)
    dust(w,[-2,y-1.96,z+1],[6,3,2],'#ffe8b6',447,.73)
    casting(w,'Lantern',w.mat('#ef9574','metal',.3),x+2.67,y,z-1.28,1.11,4.14,1.11)
    w.cyl('#dbb24b',x+2.67,y+.12,z-1.28,1.96,2.1,.4)
  }
  for(const s of signs)for(let i=0;i<3;i++){
    const x=s*5.2,z=i*4+3
    casting(w,'Calix',w.mat(i%2?'#ce6552':'#cd9456','ceramic',.25),x,0,z,1.14,1.52,1.14)
    ring(w,w.mat('#ffbf76','flat',.52),x,1.49,z,.87,.039)
    casting(w,'Sconce',w.mat('#ffc17a','ceramic',.9),x,1.94,z,.77)
    w.glow('#ff9c43',x,1.94,z,3.88,.41)
    w.cyl(stone,x,-.16,z,.98,1.12,.34,12)
    w.round(x,z,1.6)
  }
  w.box(w.mat('#8c6576','plaster'),2.68,-.08,8,2.62,.26,25)
  for(const s of signs)for(let i=0;i<19;i++){
    const x=s*(6.71+w.rand()*1.7),z=18-i*1.69
    crags.add('Shingle',x,-.241,z,.922+w.rand()*.324,.691+w.rand()*1.42,1.24+w.rand()*.58,w.rand()*pi,'#644355')
  }
  for(let k=-2;k<=2;k++)shaft(w,[-1.3,25,-40],[k*6-3,-1,6],1.21,3.67,'#ffb25d',activity(w,.24),'#f84627')
  w.point('#efbca9',-.54,2.38,11.86,7.5,8.5)
  w.sound('falls',-2,2,-4);w.sound('wind',0,6,10,.4)
}
