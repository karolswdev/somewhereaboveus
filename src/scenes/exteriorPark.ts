import {Geology,windRipples} from '../materials/geology'
import {obsidian} from '../materials/botanical'
import {miniatureRailway,boardingPlatform} from './parkRail'
import * as T from 'three'
import {type World,type Pt} from '../world'
import {Landscape,step,bell,folds,signs,pi,sin,cos,min,max,abs} from './exteriorKit'
import {crownPark,crownDesert,crownGorge} from './mistCrown'

function sign(w:World,x:number,y:number,z:number,r:number){
  const enamel=w.mat('#a23f22','rock')
  const brass=w.mat('#c08a4d','metal',.1)
  const lettering=w.mat('#f4d0a4','plaster',.3)
  // Hand-set raised lettering, recessed enamel and a burnished brass surround.
  w.box(brass,x,y,z,r+.23,.2*r+.12,.34)
  w.box(enamel,x,y,z,r,.2*r,.37)
  const glyphs:Record<string,number[][]>={
    E:[[7,0,0,0,0,10,7,10],[0,5,5,5]],V:[[0,0,3.5,10,7,0]],
    A:[[0,10,3.5,0,7,10],[1.6,6,5.4,6]],P:[[0,10,0,0,5,0,7,1.5,7,4,5,5,0,5]],
    O:[[1.6,0,5.4,0,7,2,7,8,5.4,10,1.6,10,0,8,0,2,1.6,0]],
    R:[[0,10,0,0,5,0,7,1.5,7,4,5,5,0,5],[3.6,5,7,10]],K:[[0,10,0,0],[0,6,7,0],[3,4,7,10]]}
  const size=r/93
  Array.from('EVAPOPARK').forEach((letter,j)=>{
    for(const path of glyphs[letter])for(let i=2;i<path.length;i+=2){
      const dx=path[i]-path[i-2],dy=path[i+1]-path[i-1]
      const a=x+size*((j-4)*10.1+path[i]-dx/2-3.5),b=y+size*(5-path[i+1]+dy/2)
      w.box(lettering,a,b,z+.212,size*(Math.hypot(dx,dy)+.95),size*1.41,.054).rotation.z=Math.atan2(-dy,dx)
    }
  })
  for(const s of signs){
    w.box(brass,x+3.41*s,y,z-.18,1.27,.15,.23)
    w.cyl(brass,x+2.66*s,y+.354,z+.186,.035,.035,.077).rotation.x=pi/2
  }
}

export function desert(w:World){
  const l=new Landscape(w)
  w.light('#ecd0ff','#935c6c',.84,'#ffdfc5',2.08,[-18,14,1])
  w.sky('#030337','#1133ac','#e0ddfb',true)
  w.celestial('sun',[.092,.394,-1],.036,'#5d4ac3')
  w.fog('#806083',32,168)
  const dunes=(x:number,z:number)=>{
    const crest=z+11-.14*x+1.4*sin(.23*x)
    const barchan=(5.72+.75*cos(.3*x))*bell((x+1.5)/12.6)*bell(crest/(crest>0?8.3:4.7))
    return barchan+.68*folds(x*.5,z*.54)+2.73*step(4,17,abs(x))*bell((z+3)/8)+.22*sin(.58*x+.22*z)
      +step(23,39,-z)*(4+3.1*folds(.6*x,.57*z))
  }
  w.floor=dunes
  const eye=(x:number,z:number):Pt=>[x,dunes(x,z)+1.67,z]
  l.route(eye(0,17),[0,3.5,-9],47,[eye(.5,12),eye(1,5),eye(.4,-2),eye(-2,-8),eye(-5,-13),eye(-8,-18)],[-13,13,-19,25],'#b27250','#a45957',3.2,4.24)
  w.gaze=[w.look,[0,5,-12],[2,6,-18],[4,7,-24],[-3,5,-22],[-8,2,-18],[-8,2,-22]]
  const sand=l.terrain(dunes,126,126,-18,(x,y,z,up)=>{
    const tone=new T.Color('#bd6753').lerp(new T.Color('#efa17d'),step(.64,.99,up))
    return tone.lerp(new T.Color('#dd9eb1'),step(-2,10,z)*.74).multiplyScalar(.91+.1*folds(x,z))
  },'plaster',240,228)
  const cliff=w.mat('#883f2c','rock')
  l.escarpment(-8,dunes(-8,-18),-18,3.2,4.24,0,cliff,3.76)
  l.escarpment(0,dunes(0,23.8),23.8,3.8,4.8,pi,cliff,5.3)
  l.skyline(cliff,-3,13,74)
  windRipples(sand)
  const outcrop=new Geology(w)
  // Separate, raked silhouettes leave sky between the distant monuments.
  for(const [shape,x,z,rx,h,rz,turn,tint] of [
    ['Caprock',-5.22,-37,8.6,16.9,6.41,-.26,'#d08161'],
    ['Cleft',5.51,-34.2,5.74,14.61,5.46,.32,'#cc7650'],
    ['Scree',9,-48,8.7,14,7,.13,'#b26248'],
    ['Thumb',20.5,-11.4,6.4,20.8,5.34,-.41,'#ea9855'],
    ['Caprock',25,-23,8,14,7,.47,'#d97646'],
    ['Cleft',-21,1,6.1,14.3,6.3,.73,'#c06442'],
    ['Thumb',-18.5,-10.8,4.52,10.3,4.46,.46,'#bc633a'],
    ['Scree',-16.6,-2.5,4.32,8.87,9.12,-1.23,'#9b5038']
  ] as const)outcrop.add(shape,x,-.36,z,rx,h,rz,turn,tint)
  for(const side of signs)for(let i=0;i<8;i++){
    const x=side*(15.44+w.rand()*6.67),z=-16.6+i*3.1
    outcrop.add('Scree',x,dunes(x,z)-.98,z,1.3+w.rand()*2.13,1.8+w.rand()*4.1,3.8,w.rand()*.4,side<0?'#ab573c':'#d57f4b')
  }
  // Patches of grey-green sage anchor the toe of the dune. Keep the ridge
  // line and the route into the saddle clear.
  for(let i=0;i<158;i++){
    const x=(w.rand()-.5)*27,z=17.6-w.rand()*27
    if(abs(x)<1.07||z<-.5&&abs(x)<5.35)continue
    const y=dunes(x,z),r=.088+w.rand()**1.32*.321
    outcrop.add('Sagebrush',x,y-.012,z,r,1.18*r,r,w.rand()*pi*2,i%4?'#d5bb84':'#b8c2ad')
    if(i%3===0){
      const a=x+.22+r,h=.038+w.rand()*.14
      outcrop.add('Shingle',a,dunes(a,z)-.027,z,h*1.22,h*.78,h,w.rand()*pi,'#9d5736')
    }
  }
  // Seen whole only from the air: one unbroken line drawn in the east plain,
  // a spiral whose tail runs out over the ridge toward the sun.
  const course:[number,number][]=[]
  for(let i=0;i<=260;i++){
    const t=i/260,a=t*8*pi,r=.9+6.3*t
    course.push([24+r*cos(a),13.5-r*sin(a)])
  }
  for(let i=1;i<=60;i++)course.push([31.2+.09*i*.42,13.5-i*.42])
  const furrow:number[]=[],lip:number[]=[]
  course.forEach(([x,z],i)=>{
    const [ax,az]=course[max(0,i-1)],[bx,bz]=course[min(course.length-1,i+1)]
    const n=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/n,nz=(bx-ax)/n
    for(const [list,from,to] of [[furrow,-.24,.24],[lip,.24,.36]] as const)for(const k of [from,to]){
      const px=x+nx*k,pz=z+nz*k
      list.push(px,dunes(px,pz)+.05,pz)
    }
  })
  const strip:number[]=[]
  for(let i=0;i<course.length-1;i++)strip.push(2*i,2*i+2,2*i+1,2*i+1,2*i+2,2*i+3)
  for(const [list,tone] of [[furrow,'#864850'],[lip,'#f4b490']] as const){
    const geoglyph=new T.BufferGeometry()
    geoglyph.setAttribute('position',new T.Float32BufferAttribute(list,3))
    geoglyph.setIndex(strip);geoglyph.computeVertexNormals()
    const paint=w.mat(tone,'plaster');paint.side=T.DoubleSide
    paint.polygonOffset=true;paint.polygonOffsetFactor=-2;paint.polygonOffsetUnits=-2
    w.mesh(geoglyph,paint,0,0,0).castShadow=false
  }
  crownDesert(w,dunes)
  // One pilgrim stands on the crest under the sun, off the route: the only
  // figure in the basin, and the measure of the dune.
  w.figure(7.4,dunes(7.4,-11.2),-11.2,'#f1d7c2',pi)
  // And one more, far off the route, stands at the heart of the line it drew.
  w.figure(24,dunes(24,13.5),13.5,'#f6e4d2',-.4)
  w.sound('wind',-8,3,7)
}

function coaster(w:World){
  const p:Pt[]=[[31,3,-8],[26,6,-21],[18,10,-29],[0,4,-33],[-16,11,-29],[-23,2.4,-15],[-24,5.6,4.7],[-15,1.5,6]]
  for(let i=1;i<=12;i++){
    const t=i*pi/6
    p.push([-15+sin(t)*5.5,7-5.5*cos(t),6-i*.42])
  }
  p.push([-7,3,-7],[-13,12,-14],[-30,8,-5],[-31,16,7],[-24,4,15],[-10,9,24],[8,3,28],[22,14,18],[31,3,-8])
  const curve=new T.CatmullRomCurve3(p.slice(0,-1).map(t=>new T.Vector3(...t)),true)
  miniatureRailway(w,curve)
}
export function park(w:World){
  const l=new Landscape(w)
  w.light('#b4c6ff','#b88894',1.18,'#ffd4af',3.3,[17,16,3])
  w.sky('#080e42','#335bd1',null,true)
  w.fog('#545078',24,115); l.ridge('#683a35',19,50)
  l.route([0,1.67,28],[0,3,-8],52,[[0,1.65,19],[0,1.68,13],[0,1.69,6],[-.76,1.65,-2],[-.64,1.65,-9],[0,1.67,-19]],[-6,6,-20,32],'#efa13f','#f3a043')
  w.gate(w.links[0],5.63,0,-.8,'#da7251',3.6,4.2,-pi/2)
  w.box(w.mat('#3a3448','plaster'),0,-.45,0,80,.8,80)
  const stalks:number[]=[],petals:number[]=[],hues:number[]=[]
  const hash=(n:number)=>{const v=sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v)}
  for(const s of signs){
    const x=s*5
    w.box('#ffb454',s*.34,.01,21,.049,.03,22)
    w.box('#d26e50',s*16,1.4,10,22,2.8,.78)
    l.lathe('#fba65b',x,0,10,1.54,5.2,[[.9,0],[.73,.54],[1,.78],[1.23,.86],[1.25,1],[0,1]])
    for(let i=0;i<4;i++)w.cyl(['#874aa7','#62a694','#e0694f','#673651'][i],x,3.1+i*.58,10,1.42+i*.24,1.29+i*.24,.62)
    for(let i=0;i<12;i++){
      const a=i*pi/6
      w.cyl('#733959',x+cos(a)*1.79,5.21,10+sin(a)*1.79,.02,.49,1.2,5)
    }
    w.ball('#fb7b3d',x,5.83,10,.61)
    w.round(x,10,1.58)
    // The coaster sees the opposite side of the entrance pavilions.
    // Carry their terracotta, opal and brass details around all four faces.
    const windows=w.mat('#ffb776','flat',.65)
    const belt=w.mat('#eeac63','metal',.12)
    w.box(windows,s*16,2.63,10,22,.074,.82)
    // Broad geometric planting beds trace the outer bends from above.
    for(const [x,z,r] of [[15,-7,7.1],[18,21,4.1],[11,-24,5.4]]){
      const lawn=w.mat('#394841','grass')
      w.cyl(lawn,s*x,.016,z,r,r,.045,54)
      const edging=w.mesh(new T.TorusGeometry(r,.08,6,64),belt,s*x,.05,z)
      edging.rotation.x=pi*.5
      for(let j=0;j<12;j++){
        const a=j*pi/6
        w.mesh(new T.IcosahedronGeometry(.13,1),windows,s*x+r*sin(a),.171,z+r*cos(a))
      }
      // The beds were bare lawn. Each is a parterre now: a clipped hedge
      // ring, a band of night-blooming flowers inside it and a topiary cone.
      const hedge=w.mesh(new T.TorusGeometry(r*.66,.3,8,72),w.mat('#2c5a3c','grass'),s*x,.12,z)
      hedge.rotation.x=pi*.5;hedge.scale.z=.8
      l.lathe('#2c5a3c',s*x,0,z,r*.14,r*.42,[[1,0],[.94,.1],[.5,.62],[.12,.96],[0,1]])
      w.ball(w.mat('#ffb776','flat',.5),s*x,r*.42+.1,z,.13)
      for(let k=0;k<Math.round(r*r*5.4);k++){
        const u=hash(k+x*7.3+s),v=hash(k*1.7+z*3.1+s*.5),d=r*(.24+.34*Math.sqrt(u)),a=v*2*pi
        const fx=s*x+d*sin(a),fz=z+d*cos(a),h=.14+.2*hash(k+.41),q=.07+.05*hash(k+.77),turn=hash(k+.13)*pi
        const tone=k%3?[.98,.52,.4]:[1,.8,.46]
        stalks.push(fx-.009,.03,fz,fx+.009,.03,fz,fx,h,fz)
        for(let j=0;j<4;j++){
          const p=turn+j*pi/2
          for(const e of [-1,1]){
            const o=p+e*.5
            petals.push(fx,h,fz,fx+q*cos(p),h+q*.5,fz+q*sin(p),fx+q*.6*cos(o),h+q*.25,fz+q*.6*sin(o))
            hues.push(tone[0]*.5,tone[1]*.4,tone[2]*.5,...tone,tone[0]*.8,tone[1]*.7,tone[2]*.7)
          }
        }
      }
    }
    l.pine(s*7,0,16,5.73,.6)
    for(let i=0;i<11;i++){const x=s*(6.4+w.rand()*2);w.ball(w.mat('#4a522b','grass'),x,.04,17+w.rand()*5,.22+w.rand()*.47,.45,.56)}
    for(let i=0;i<6;i++){
      const z=5-i*4.66
      if((i===1&&s===1)||(i===0&&s===-1))continue
      w.box('#ea8e38',s*5.36,.32,z,3.69,.64,3.47)
      w.water(s*5.36,.654,z,3.51,3.21,'#5b87aa')
      w.solid(s*5.36,z,3.69,3.48)
      if(i%2===0)l.lathe(s>0?'#eea1b5':'#e57c31',s*5.36,.656,z,1.46,7,[[1,0],[.62,.06],[.35,.17],[.24,.45],[.22,.93],[.14,.99],[0,1]])
    }
  }
  const bloom=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  for(const [list,m] of [[stalks,new T.MeshStandardMaterial({color:'#3f6b46',side:T.DoubleSide})],[petals,bloom]] as const){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(list,3))
    if(m===bloom)g.setAttribute('color',new T.Float32BufferAttribute(hues,3))
    g.computeVertexNormals()
    w.mesh(g,m).castShadow=false
  }
  sign(w,0,4.71,10.12,5.45)
  w.box('#ec7954',0,.02,-6,5,.04,31)
  w.box('#8b84ba',0,.046,-6,3,.04,31)
  w.figure(.58,.07,-3,'#ec8255',pi,[.58,.07,-12])
  crownPark(w)
  coaster(w)
  boardingPlatform(w)
  // Obsidian bather spilling over a canary pedestal.
  w.cyl(w.mat('#efb435','ceramic'),-3,1,-1,1.12,1,2,64)
  obsidian(w)
  w.round(-3,-1,1.2)
  w.sound('pool',4,1,4,.65);w.sound('wind',-8,6,-7)
}

export function gorge(w:World){
  const l=new Landscape(w)
  w.light('#afaddd','#644a7a',.91,'#ffc8b4',1.46,[-4,13,9])
  w.fog('#463977',15,66)
  w.sky('#03062b','#2638ad',null,true)
  w.celestial('moon',[.18,.44,-1],.025,'#e7d7fd')
  l.route([0,1.67,16],[0,4.1,-3],49,[[.1,1.66,10],[-.31,1.67,4],[.88,1.7,-3],[0,1.67,-9],[0,1.67,-13]],[-5.7,5.7,-14,23],'#86402f','#b37aea',7.9,9)
  // Inside the great gate its arch is the roof, or levitation would lift
  // the eye into the stone.
  w.ceiling=(x,z)=>z< -12.6?9-.19*x*x:Infinity
  const gorge=new Geology(w)
  const channel=(x:number,z:number)=>{
    const shelf=x<0?2.54+.117*sin(z*1.3):3.16+.423*cos(z*.76)+.19*sin(z*1.71)
    const inset=step(-.44,.32,max(abs(x)-shelf,z-20.2,-z-12.31))
    return -.62+.698*inset+.053*folds(x,z)+step(3.21,6.2,abs(x))*(.53+.31*folds(x*.72,z*.51))
  }
  l.terrain(channel,36,55,1,(_,y)=>new T.Color('#403846').lerp(new T.Color('#615266'),step(-.24,.61,y)),'rock',130,210)
  // From above, the Rift used to hang in empty sky: its walls stood on
  // nothing. It is a cleft in a high moor now, which runs off into the haze.
  const moor=(x:number,z:number)=>{
    const lip=step(11.2,16.5,abs(x)+.9*sin(z*.21)+.5*sin(z*.57))
    return -1.6+lip*(10.4+1.5*folds(x*.31,z*.27)+.9*sin(x*.09+z*.05))+step(30,90,abs(x))*5
  }
  l.terrain(moor,230,230,0,(_,y,__,up)=>new T.Color('#2f2a3c').lerp(new T.Color('#5a4d66'),step(2,11,y)*step(.55,.95,up)),'rock',170,170)
  w.floorReflection(.01);w.water(0,.01,4,9.14,36,'#883cbd')
  for(const side of signs){
    for(let i=0;i<37;i++){
      const z=-14.54+i*1.023
      if(side>0&&abs(z+4)<1.98)continue
      const x=side*(side<0?3.5:3.58+.32*cos(.76*z))
      gorge.add('Shingle',x,-.235,z,.71,.36+.33*w.rand(),1.08,w.rand()*pi,'#635875')
      if(i%3!==0){
        const edge=side<0?-2.64+.116*sin(z*1.76):x-.39
        gorge.add('Shingle',edge,-.169,z+.114,.284,.334+.064*sin(i),.523,i*2.39,'#746488')
      }
    }
    for(let i=0;i<14;i++){
      const z=29-i*4.68
      const h=10+w.rand()*11
      gorge.add(i%3?'Escarpment':'Basalt',side*(10.3+w.rand()*1.7),-.64,z,
        5.57,h,4.43,-side*pi*.5+w.rand()*.51-.256,i%2?'#736477':'#514358')
      if(side>0&&abs(z+4)<3.7)continue
      gorge.add('Basalt',side*(6.78+w.rand()*.52),-.31,z,3.46,2.4+w.rand()*4.9,2.21,-side*1.49,'#64576c')
    }
  }
  for(let i=-46;i<=46;i++){
    const x=i*.225
    w.cyl('#ab573e',x,6+x*x*.013,-14.26+x*x*.02,.158,.158,14+x*x*.018,8)
  }
  // At a distance the throat is a single violet glow. Approaching
  // reveals the passage and its destination plate on the rear wall.
  const lilac=w.mat('#c35dfc','flat',.35)
  lilac.transparent=true
  lilac.depthWrite=false
  const screen=w.ball(lilac,0,4,-12.88,4.08,5.11,.31)
  screen.name='Rift haze'
  const halo=w.glow('#e452ff',0,2,-11.8,15,.62)
  const glow=w.point('#b14bff',0,2,-10,78,22)
  w.tick(()=>{
    const eye=w.camera.position
    const light=step(1.5,4.5,Math.hypot(eye.x,eye.y-1.67,eye.z+13))
    screen.visible=halo.visible=light>.001
    lilac.opacity=light
    const shader=halo.material as T.ShaderMaterial
    shader.uniforms.strength.value=light*.62
    glow.intensity=17+61*light
  })
  for(let i=0;i<7;i++){
    const z=11-2.56*i
    const pilgrim=w.figure(-2.976,.065,z,'#eb834e',pi*.45)
    // Keep the material's cloth deformation and responses intact. Only
    // the grazing edge of the cowl catches the light from the aperture.
    pilgrim.traverse(obj=>{
      if(!(obj instanceof T.Mesh)||!(obj.material instanceof T.MeshStandardMaterial))return
      const robe=obj.material,cloth=robe.onBeforeCompile
      robe.customProgramCacheKey=()=>'rift-robe'
      robe.onBeforeCompile=(shader,renderer)=>{
        cloth.call(robe,shader,renderer)
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.1);
          outgoingLight+=vec3(.25,.113,.62)*smoothstep(1.01,1.64,yarn.y)*edge;
          #include <opaque_fragment>`)
      }
    })
  }
  w.mist('#886bbc',-3.1,.37,4.6,6.1,2.1,.24)
  w.mist('#974fc6',3.41,.63,2.86,8.74,2.7,.45)
  w.mist('#7667b6',-2.7,1.43,-4.2,12.41,4.88,.27)
  for(let i=0;i<7;i++)w.mist('#8153ac',i-4,.59,-10+w.rand()*3,11,2.35,.31)
  gorge.add('Escarpment',5.92,-.24,-4,2.68,4.57,2.29,-pi*.5,'#61536b')
  for(const s of signs)gorge.add('Basalt',4.49,-.41,-4+s*2.23,1.28,5.61,1.42,-pi*.5,'#564668')
  w.fall(4,4,-4,3.54,3.99,-pi/2,'#c598e0')
  crownGorge(w)
  w.sound('falls',4,0,-4);w.sound('hum',0,2,-12)
}
