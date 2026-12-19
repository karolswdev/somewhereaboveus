import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Landscape,step,folds} from './exteriorKit'
import {casting,pilgrimage,shafts} from '../materials/sanctum'
import type {World} from '../world'
import {barrow} from './fallsCrown'

const {PI,sin,cos,hypot,abs,min,max}=Math
const TAU=2*PI
const sides=[-1,1]
const floorLevel=(x:number,z:number)=>{
  const path=step(3,8,abs(x))*step(16,24,abs(x))+.068*step(3,7,abs(x))*step(1.7,3.8,axes(x,z))
  const ledge=.265*(1-step(5.91,6.51,hypot(x,z+24)))
  return path*(1.9+folds(x,z)*1.95)+ledge-.024
}
const axes=(x:number,z:number)=>min(
  abs(x-1.6*step(2,20,z)*sin(z*.104)),Math.abs(z-19)+step(-2,3,x)*8,
  abs(z-7)+step(-1,4,-x)*8,abs(z+28)+step(-2,2,x)*8,
  abs(z-15)+step(-1,3,-x)*8
)

function understory(w:World,land:Landscape){
  const turf=new T.Color('#354736'),moss=new T.Color('#71905b'),soil=new T.Color('#504346')
  const road=new T.Color('#ac857c'),peat=new T.Color('#493d39')
  land.terrain(w.floor,115,146,-4,(x,y,z,up)=>{
    const relief=.6*folds(x*2,z*2)+.4*folds(x*7,z*7)
    const circle=hypot(x,z+24)
    const lane=1-step(1.81,2.4,axes(x,z)+.18*relief)
    const c=turf.clone().lerp(moss,step(-.4,.74,relief)).lerp(peat,1-step(.72,.96,up))
    c.lerp(z>3?road:soil,lane*(.9-.76*step(4.9,6.5,6.5-abs(circle-3))))
    if(circle<7)c.lerp(turf,.72)
    if(z< -33)c.lerp(soil,(1-step(2,5,abs(x)))*.66)
    return c.multiplyScalar(.84+.25*relief)
  },'grass',160,208).castShadow=false
  const fernMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83})
  // Nine arching pinnae on each frond. The tips are folded down on either
  // side of the spine so each catches a different patch of moonlight.
  const leaves:number[]=[],colors:number[]=[]
  function pinna(side:number,t:number,k:number){
    const c=t*(1.1-.48*t)+k*(.35+.1*side)
    leaves.push(t*c,.24+.63*t-.72*t*t+.029*side,k)
    colors.push(.058+.033*c,.19+.143*t,.077+.019*side)
  }
  for(let i=0;i<9;i++){
    const u=i*.1,v=u+.134,reach=.06+.104*sin(i*.36)
    for(const s of sides){
      pinna(0,u,0);pinna(s,v,reach*s);pinna(0,v,0)
      pinna(0,v,0);pinna(s,v,reach*s);pinna(s,v+.041,reach*s*.93)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(leaves,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();geo.translate(0,-.139,0)
  const ferns=new T.InstancedMesh(geo,fernMat,5000),obj=new T.Object3D()
  ferns.count=0;ferns.receiveShadow=true
  w.scene.add(ferns)
  const doors=[[1,39.9],[-15.7,-28],[-15.6,19],[15.8,7],[0,-41]]
  const rosette=(x:number,y:number,z:number,r:number)=>{
    for(let i=0;i<7&&ferns.count<5000;i++){
      obj.position.set(x,y,z)
      obj.rotation.set((w.rand()-.5)*.49,i*2.39+x,.138+w.rand()*.86,'YXZ')
      obj.scale.setScalar(r*(.75+w.rand()*.61))
      // No fronds on a threshold (the dice are still rolled, so nothing
      // else in the wood moves).
      if(doors.some(([a,b])=>hypot(x-a,z-b)<2.7))continue
      obj.updateMatrix();ferns.setMatrixAt(ferns.count++,obj.matrix)
    }
  }
  function allowed(x:number,z:number){
    if(x>6&&abs(z+24)<5)return false
    if(abs(x)>18)return true
    if(axes(x,z)<2.78||hypot(x,z+24)<7.3||hypot(x,z+45)<11)return false
    if(x>1&&x<13&&z<7&&z> -18)return false
    if(x<0&&x> -9&&z>5&&z<29)return false
    return !(x>9&&x<17&&z>11&&z<20)
  }
  for(let i=0;i<570;i++){
    const x=(w.rand()-.5)*43,z=w.rand()*84-44
    if(allowed(x,z))rosette(x,w.floor(x,z),z,.46+w.rand()*.97)
  }
  const plant=(x:number,z:number,h:number,b:number)=>{
    if(abs(z+24)<3&&abs(x)<17)return
    if(hypot(x,z+45)<11.15)z-=11.4
    const y=w.floor(x,z)
    land.pine(x,y-.067,z,h,b)
    if(abs(x)<17)w.round(x,z,h*.022*b)
    if(abs(x)<22)rosette(x+.35,y,z,1.3)
  }
  // The clearing keeps a clear, low line of sight toward the western sky.
  for(let i=0;i<244;i++){
    const x=(w.rand()-.5)*90,z=w.rand()*111-62
    if((abs(x)<19&&z<35&&z> -46)||x< -12&&(abs(z+24)<6||z>5&&z<27))continue
    if(x<12&&z>34)continue
    plant(x,z,12+w.rand()*26,.63+.45*w.rand())
  }
  for(let i=0;i<78;i++){
    const x=(w.rand()-.5)*36,z=w.rand()*79-42
    if(allowed(x,z)&&!(x<2&&z>6&&z<34)&&!(x<10&&z>24))plant(x,z,14+w.rand()*22,.57+w.rand()*.24)
  }
  for(const [x,z,h,b] of [[7.5,29,25,.73],[5.12,23,25,.63],[-8.4,31,23,.55],[-4.7,-13,28,.76],
    [7.67,-12.2,28,.53],[10.54,-15.88,24,.56],[9.6,-21,28,.94],[13.88,-22,35,.76],
    [6.97,-28.3,25,.68],[5.3,-32.3,28,.66],[-4.9,-31.42,26,.76],[-8.75,-19,21,.69],
    [-7.55,-25,19,.81],[8.65,11.67,27,.91],[9.32,18,24,.75]])plant(x,z,h,b)
  const rockIndex=w.scene.children.length
  for(let i=0;i<46;i++){
    const x=(w.rand()-.5)*38,z=(w.rand()-.5)*74
    if(!allowed(x,z))continue
    const a=.44+w.rand()*1.35,b=.27+w.rand()*.81,c=.45+w.rand()
    land.spillstone(x,w.floor(x,z)-.13,z,a,b,c)
    // Stones that stand above the knee stop a walker.
    if(b>.6)w.round(x,z,Math.min(a,c)*.7)
  }
  // Dark rock crown over an unbroken barrel vault, and banks falling
  // towards the procession on either side of the threshold.
  const bore=w.mat('#0f0b18','rock')
  w.arch(bore,0,-.27,-2.14,5.46,4.59,.66,10.56)
  for(const s of sides){
    const talus=w.mat('#536d3c','rock');talus.side=T.DoubleSide
    land.escarpment(0,-.28,-2.14+s*5.87,5.51,4.632,s===1?0:PI,talus,3.8)
    w.arch(w.mat('#a6979c','plaster'),0,-.28,-2.14+s*5.417,5.398,4.58,.541,.426)
    // The volume covers the banks as far as they stand above the knee,
    // including the talus that runs on behind the vault.
    w.solid(5.9*s,-1.55,6.38,13.1)
    w.solid(4.1*s,-10.5,2.78,4.6)
    for(let i=0;i<12;i++){
      const z=2.58-i*.888,x=s*(4.86+w.rand()*.47)
      land.spillstone(x,1.19,z,1.594,2.88+w.rand()*.9,2.13)
      land.spillstone(x+s*2.2,.72,z,1.72,1.92+w.rand(),2.12)
      for(let j=0;j<10;j++){
        const dy=w.rand()*3.8
        rosette(s*(2.89+.31*dy+w.rand()),dy,-8.33+w.rand()*.72,1.22+w.rand()*.56)
        rosette(s*(2.89+.31*dy+w.rand()),dy,3.8+w.rand()*.67,1.07+w.rand()*.68)
      }
    }
  }
  for(let i=0;i<10;i++){
    const z=2-i*.912
    land.spillstone((w.rand()-.5)*1.68,5.371,z,3.35,.776+w.rand()*.74,1.674)
    land.pine((w.rand()-.5)*6.7,4.55,z,11+w.rand()*13,.74)
  }
  for(let i=0;i<36;i++){
    const s=i%2?1:-1,z=-7.76-w.rand()*5.4,x=s*(3.28+w.rand()*1.16)
    const r=1.48-.134*(-z-7.65)
    land.spillstone(x,.04,z,.83+r*.44,r,.84)
    rosette(x-.46*s,.75*r,z,1.04)
  }
  for(const [x,z,h,b] of [[2.28,-17.35,25.9,.45],[6.79,-17.81,28.44,.45],[-1.93,-17.8,25.2,.51]]){
    land.pine(x,0,z,h,b)
    w.round(x,z,h*.022*b)
  }
  land.pine(-9.85,0,-22.77,14,.77)
  land.pine(-8.66,0,-25.68,16,.91)
  land.pine(-10.31,0,-27.9,19,.86)
  for(const tree of w.scene.children){
    if(!(tree instanceof T.InstancedMesh)||!['Hemlock','BlueFir','Nordmann'].includes(tree.name))continue
    const mat=tree.material as T.MeshStandardMaterial
    const original=mat.onBeforeCompile
    mat.customProgramCacheKey=()=>'high-crown'
    mat.onBeforeCompile=(shader,renderer)=>{
      original(shader,renderer)
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
        if(uv.x>.0){
          float high=smoothstep(.03,.065,length(instanceMatrix[1].xyz)*.003);
          transformed.y+=high*(1.-transformed.y)*.45;
        }else{
          transformed.xz*=1.35;
        }
        #include <project_vertex>`)
    }
    tree.castShadow=false
  }
  // Keep the many different rocks in one static draw per side of the pass.
  const rock=w.mat('#fffefe','rock')
  for(const s of sides){
    const chunks=[]
    for(const obj of w.scene.children.slice(rockIndex)){
      if(!(obj instanceof T.Mesh)||obj.material!==rock||Math.sign(obj.position.x)!==s)continue
      chunks.push(obj.geometry.translate(obj.position.x,obj.position.y,obj.position.z))
      w.scene.remove(obj)
    }
    if(chunks.length)w.mesh(mergeGeometries(chunks),rock)
    chunks.forEach(g=>g.dispose())
  }
  land.skyline(w.mat('#353453','rock'),-2,28,69,.92)
}

function avenue(w:World){
  const iron=w.mat('#392d3e','metal'),glass=w.mat('#ffd08c','flat',1.45)
  for(let i=0;i<3;i++){
    const x=-6.62+1.32*i,z=23.77-i*8.46
    casting(w,'SanctumPortico',w.scene,x,-.016*i,z)
    w.round(x,z,1.17)
    for(let j=0;j<3;j++){
      const a=TAU*j/3+.26,x1=x+cos(a)*2.89,z1=z+sin(a)*2.89
      const y=6.21-.016*i
      casting(w,'PorticoOpal',w.scene,x1,y,z1)
      casting(w,'PorticoSetting',w.scene,x1,y,z1)
      w.glow('#ff5929',x1,y-.28,z1,3.3,.28)
      w.beam('#ff6323',x1,y*.47,z1,.41,1.71,5.59,.05)
    }
    const a=4.34,b=z+.94
    w.cyl(iron,a,1.435,b,.056,.076,2.87,12)
    w.cyl(iron,a,.25,b,.097,.171,.6,12)
    w.tube(iron,[[a,2.79,b],[a-.13,3.08,b],[a-.38,3.14,b],[a-.61,3.04,b],[a-.72,2.83,b]],.034,24)
    w.cyl(iron,a-.72,2.742,b,.079,.256,.17,8)
    w.cyl(glass,a-.72,2.511,b,.215,.119,.296,8)
    w.ball(iron,a-.72,2.338,b,.178,.068,.178)
    for(let k=0;k<6;k++){
      const c=cos(k*TAU/6),s=sin(k*TAU/6)
      w.tube(iron,[[a-.72+c*.118,2.336,b+s*.118],[a-.72+c*.25,2.66,b+s*.25]],.017,3)
    }
    w.glow('#ffbc6e',a-.72,2.47,b,2.56,.36)
    w.round(a,b,.136)
  }
  w.point('#fc6835',-2.67,4.65,24,12,8)
  const ship=new T.Group()
  ship.name='Avenue craft'
  w.scene.add(ship)
  casting(w,'ForestCraft',ship)
  const attach=(mesh:T.Mesh,x:number,y:number,z:number)=>{
    mesh.position.set(x,y,z);ship.add(mesh);return mesh
  }
  attach(w.cyl(w.mat('#ff6d2d','flat',1.17),0,0,0,.427,.401,.056),0,-.641,0)
  attach(w.ball(w.mat('#a2c2ff','flat',2.3),0,0,0,.125,.095,.07),0,.092,1.769)
  attach(w.glow('#979dff',0,0,0,1.9,.65),0,.122,1.829)
  attach(w.glow('#ff6e28',0,0,0,2.43,.48),0,-.698,0)
  const lamp=w.point('#ff7744',0,2,0,6,6)
  const shadow=w.mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:'#0c0217',transparent:true,opacity:.37,depthWrite:false}))
  shadow.rotation.x=-PI/2;shadow.scale.set(1.78,1.34,1)
  w.tick(t=>{
    const f=t*.119+.95
    ship.position.set(.13+.97*sin(f*1.71),3.33+.32*sin(t*.614),17.84+7.82*cos(f))
    ship.rotation.set(.044*sin(f*4),.23*sin(f*2),.048*cos(f*3))
    lamp.position.copy(ship.position);lamp.position.y-=.91
    shadow.position.set(ship.position.x,.019,ship.position.z)
  })
}

function pavilion(w:World){
  const z0=-45
  casting(w,'SanctumCanopy',w.scene,0,0,z0)
  w.round(0,z0,3.66)
  for(let j=0;j<8;j++){
    const a=TAU*(j+.5)/8,x=6.33*sin(a),z=z0+6.33*cos(a)
    casting(w,'SanctumColumn',w.scene,x,0,z)
    w.round(x,z,.665)
  }
  for(const [count,r,diameter] of [[12,8.56,.94],[6,5.04,.775]]){
    for(let i=0;i<count;i++){
      const a=(i+.5)*TAU/count,x=r*sin(a),z=z0+r*cos(a)
      const opal=w.cyl(w.mat('#ff6830','flat',.65),x,8.049,z,diameter*.983,diameter*.983,.053,48)
      opal.castShadow=false
      if(z>z0-2){
        w.glow('#ff592e',x,7.877,z,diameter*3.4,.22)
        w.beam('#ff743b',x,3.91,z,.599,2,7.82,.064)
      }
    }
  }
  for(const s of sides)w.point('#ff8c56',s*3.68,4.82,-37.4,15,11)
  w.gate('ritual',0,0,-41.05,'#f38453',2.79,4.05)
}

function niche(w:World){
  const x=14.85,z=15.4
  // A rounded recess is cut through the face before the pyramid tapers
  // back. The rear seat, circular nimbus and portrait remain in shadow.
  const face=new T.Shape()
  face.moveTo(-2.87,-.08);face.lineTo(0,4.93);face.lineTo(2.87,-.08);face.closePath()
  const opening=new T.Path()
  opening.moveTo(-1.28,.576);opening.lineTo(1.28,.576);opening.lineTo(1.28,1.42)
  opening.absarc(0,1.42,1.28,0,PI,false);opening.closePath()
  face.holes.push(opening)
  const geo=new T.ExtrudeGeometry(face,{depth:1.55,bevelSegments:4,bevelSize:.062,bevelThickness:.062,curveSegments:26})
  geo.translate(0,0,-1.55)
  const p=geo.attributes.position
  for(let j=0;j<p.count;j++)p.setZ(j,p.getZ(j)-p.getY(j)*.154)
  geo.computeVertexNormals()
  w.mesh(geo,w.mat('#ab72da','ceramic',.068),x,0,z).rotation.y=-PI/2
  w.box('#211331',x+1.327,1.623,z,.192,2.22,2.568)
  w.box(w.mat('#815031','metal'),x+.45,.647,z,1.244,.236,2.36)
  const nimbus=w.cyl(w.mat('#edb741','metal',.29),x+.196,2.175,z,.512,.512,.074,60)
  nimbus.rotation.z=PI/2
  const guardian=casting(w,'NicheKeeper',w.scene,x+.29,.006,z)
  guardian.scale.setScalar(1.11);guardian.rotation.y=-PI/2
  const oracle=casting(w,'Oracle',w.scene,x+.135,2.009,z)
  oracle.scale.setScalar(.87);oracle.rotation.y=-PI/2
  w.point('#ffe1ad',x-1.78,3,z-.41,4.56,6)
  w.solid(x+.662,z,2.23,5.64)
  w.sound('hum',x,1.98,z,.31)
}

function assembly(w:World){
  const dais=w.cyl(w.mat('#535343','rock'),0,.144,-24,6.12,6.29,.214,96)
  dais.castShadow=false
  const colors=['#ed4848','#ffa132','#8d2588','#ff7744','#efbb35','#cd2558','#f8783a','#a64493','#f7a329','#fa573f']
  for(let j=0;j<10;j++){
    const angle=(j+.5)*TAU/10,x=sin(angle)*4.91,z=-24+cos(angle)*4.91
    const a=w.figure(x,.248,z,colors[j],angle+PI)
    const body=a.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    const mat=body.material,fn=mat.onBeforeCompile,key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'-candle'
    mat.onBeforeCompile=(shader,renderer)=>{
      fn(shader,renderer)
      shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
        float hem=1.-smoothstep(.0,.32,position.y);
        transformed.xz*=1.+hem*.79;
        #include <project_vertex>`)
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        outgoingLight+=diffuseColor.rgb*(.115+.203*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),1.56));
        #include <opaque_fragment>`)
    }
    w.glow(colors[j],x,.996,z,2.97,.081)
  }
  const orb=w.ball(w.mat('#ff7241','flat',3.2),0,4.45,-24,.153)
  // Dream Resonance: every lamp in the wood, the gills, the lanterns and
  // the orb glow fuller.
  w.resonance.lamps(1.3)
  w.resonance.swell(1.1,w.mat('#ff7241','flat',3.2),w.mat('#ff6830','flat',.65),w.mat('#ffd08c','flat',1.45),w.mat('#ff6d2d','flat',1.17))
  const halo=w.glow('#ff7543',0,4.45,-24,2.96,.52)
  w.tick(t=>{orb.position.y=halo.position.y=4.45+.127*sin(t*.83)})
  w.point('#ff8f54',0,3.48,-24,12,8)
  w.sound('hum',0,3,-24,.59)
}

export function sanctum(w:World){
  w.bounds=[-17,17,-42.3,41]
  w.start=[3.03,1.67,36.73];w.look=[-3.62,5.21,19.5];w.fov=46
  w.path=[w.start,[1.34,1.79,29],[.51,1.58,23],[-.186,1.55,16.78],[.179,1.64,9],[-.46,1.67,3.13],
    [-.56,1.71,-3.3],[-.73,1.7,-9.6],[-.47,2.1,-13.6],[.94,3.13,-17.4],[0,2.45,-24],
    [-1.22,2.16,-29.3],[-5.46,1.92,-28.74],[-10,1.68,-27.76],[-15.72,1.66,-28]]
  w.gaze=[w.look,[-3.2,5.56,21],[.64,2.4,13],[13.4,2.51,15],[0,1.75,2],[.54,1.52,-2],[.38,1.56,-8],
    [2,3,-16],[5.3,22,-23.5],[1,1.5,-23.24],[0,3,-36],[0,4.41,-43],[-12,2,-28],[-16,2,-28],[-18,2,-28]]
  w.floor=floorLevel
  w.ceiling=(x,z)=>{
    if(z<3.86&&z> -8.13&&abs(x)<8.05)return 1.49+Math.sqrt(max(0,7.29-x*x))
    if(hypot(x,z+45)<10.7)return 7.72
    for(let i=0;i<3;i++)if(hypot(x+6.62-1.32*i,z-23.77+i*8.46)<4.71)return 5.57
    return Infinity
  }
  w.light('#c2caff','#b2736b',1.37,'#d7e2ff',1.85,[12,21,11])
  w.sky('#080418','#475da1',null,true)
  w.celestial('moon',[-.27,.271,-1],.038,'#ede6ff')
  w.fog('#485585',9.51,63)
  const firm=w.scene.children.find(c=>c instanceof T.Mesh&&c.material.uniforms?.zenith) as T.Mesh<T.SphereGeometry,T.ShaderMaterial>
  const blue=new T.Color('#5163bd'),night=new T.Color('#100c22')
  const indigo=new T.Color('#1f2c91'),zenith=new T.Color('#060410')
  const before=new T.Color('#5966a4'),after=new T.Color('#271e43')
  w.tick(()=>{
    const nocturne=1-step(-16,1,w.camera.position.z)
    firm.material.uniforms.base.value.lerpColors(blue,night,nocturne)
    firm.material.uniforms.zenith.value.lerpColors(indigo,zenith,nocturne)
    w.scene.fog!.color.lerpColors(before,after,nocturne)
  })
  w.gate(w.prev,1,0,39.86,'#da826b',3.18,4.85,PI)
  barrow(w,1,39.86,w.mat('#465c40','grass'),'#8f88b4',{flare:'#b9c8ff'},6)
  w.gate(w.next,-15.72,0,-28,'#b67ad5',3.4,4.8,PI/2)
  w.gate('forest',-15.56,0,19,'#7fc5b2',3.21,4.68,PI/2)
  w.gate('pyramids',15.78,0,7,'#c38ce6',3.21,4.68,-PI/2)
  const land=new Landscape(w)
  understory(w,land)
  avenue(w)
  niche(w)
  pavilion(w)
  pilgrimage(w)
  assembly(w)
  shafts(w)
  w.point('#b9deff',-3.7,4.5,-10.65,44,12)
  for(let i=0;i<14;i++){
    const x=i%2?13:-13
    w.mist('#525ea1',x,1+w.rand()*2,w.rand()*70-35,12+w.rand()*13,7.41,.185)
  }
  for(const z of [-36,9,21])w.mist('#67569e',0,.81,z,19,3.32,.12)
  w.mist('#090814',0,1.8,-.25,8,5.53,2.68)
  w.mist('#5368cd',-16,4.2,12,24,12,.48)
  w.sound('wind',0,8,16,.51)
  w.sound('wind',0,9,-18,.61)
}
