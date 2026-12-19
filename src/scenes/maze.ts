import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {World} from '../world'
import {guide,sage} from '../materials/celestial'
import {pigmentMap} from '../materials/pigment'
import {ring,shade} from './interiorForms'
const {cos,sin,PI,hypot}=Math
const tau=2*PI

// Each gallery is a drum of recessed alcoves. The voussoirs follow
// the slope as the cylindrical tower turns inward above the trees.
function galleries(w:World){
  const recesses:T.BufferGeometry[]=[],lights:T.BufferGeometry[]=[],shell:T.BufferGeometry[]=[]
  const bronze=w.mat('#976047','metal',.12)
  const rows=[
    [24,0,24,4.4,36],[24,4.4,24,8.4,36],[24,8.4,24,12.4,36],[24,12.4,24,16.4,36],
    [24,16.4,23.5,19,36],[23.5,19,21.6,22.4,34],[21.6,22.4,18.3,25.9,32],
    [18.3,25.9,15.2,28,30],[15.2,28,12.3,29.3,28],[12.3,29.3,11.3,31.7,24],
    [11.3,31.7,10.4,34.3,24],[10.4,34.3,8.12,36.3,23],[8.12,36.3,6,37.9,19],[6,37.9,4,38.94,15]
  ]
  for(const [j,[r,y,r2,y2,count]] of rows.entries()){
    const slope=Math.atan2(r2-r,y2-y)
    const length=hypot(r2-r,y2-y)
    const width=tau*(r+r2)*.5/count
    const box=j===4||j===7||j===9
    const half=width*(box?.323:.294),sill=length*(box?.19:.143),crown=length*.852
    const rad=box?.049:Math.min(half,(crown-sill)*.79)
    const spring=crown-rad
    const outer=new T.Shape()
    const lo=r*Math.tan(PI/count)+.018,hi=r2*Math.tan(PI/count)+.018
    outer.moveTo(-lo,0);outer.lineTo(lo,0);outer.lineTo(hi,length);outer.lineTo(-hi,length);outer.closePath()
    const cut=new T.Shape()
    cut.moveTo(-half,sill);cut.lineTo(-half,spring)
    cut.absellipse(0,spring,half,rad,PI,0,true,0)
    cut.lineTo(half,sill);cut.closePath()
    outer.holes.push(cut)
    const face=new T.ExtrudeGeometry(outer,{depth:.75,bevelSize:.034,bevelThickness:.045,bevelSegments:1,curveSegments:9})
    const lamp=new T.ShapeGeometry(cut,10)
    const pore=lamp.attributes.position,uv=lamp.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,pore.getX(i)/half,(pore.getY(i)-sill)/(crown-sill))
    for(let i=0;i<count;i++){
      const a=i*tau/count
      const matrix=new T.Matrix4().makeRotationY(a).multiply(new T.Matrix4().makeTranslation(0,y,r))
        .multiply(new T.Matrix4().makeRotationX(slope))
      shell.push(face.clone().applyMatrix4(matrix))
      const inner=lamp.clone().translate(0,0,.734).applyMatrix4(matrix)
      recesses.push(inner)
      if(!box){
        const g=new T.SphereGeometry(.068,7,5).translate(0,crown-.19,.49).applyMatrix4(matrix)
        lights.push(g)
      }
    }
    ring(w,bronze,0,y,0,r,.067).castShadow=false
    face.dispose();lamp.dispose()
  }
  const shadeMat=w.mat('#6d6387','plaster',.044)
  shadeMat.side=T.DoubleSide
  const wall=w.mesh(mergeGeometries(shell),shadeMat)
  wall.castShadow=false
  shadeMat.customProgramCacheKey=()=>'cypress-wall'
  const compile=shadeMat.onBeforeCompile
  shadeMat.onBeforeCompile=(s,r)=>{
    compile.call(shadeMat,s,r)
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float lift=1.-smoothstep(10.,23.,surfaceP.y);
      outgoingLight*=.13+.89*lift;
      outgoingLight+=vec3(.017,.026,.004)*(1.-lift);
      outgoingLight+=vec3(.025,.045,.22)*lift;
      outgoingLight*=.87+.13*smoothstep(-.47,.0,sin(surfaceP.y*26.));
      #include <opaque_fragment>`)
  }
  const amber=new T.ShaderMaterial({
    side:T.DoubleSide,
    // Dream Resonance: the lamps answer in a ring that leaves the visitor,
    // crosses the floor and climbs the drum tier by tier.
    uniforms:{tm:w.u.tm,wave:w.resonance.wave},
    vertexShader:`varying vec2 v;varying float height;varying vec3 at;void main(){
      v=uv;height=position.y;at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`uniform float tm;uniform vec4 wave;varying vec2 v;varying float height;varying vec3 at;
    void main(){
      vec2 p=vec2(v.x,v.y-.87);
      float age=tm-wave.w,front=(distance(at,wave.xyz)-13.*age)/5.5;
      float ring=age>0.&&age<7.?exp(-front*front)*(1.-smoothstep(3.5,7.,age)):0.;
      float wash=(exp(-2.2*dot(p,p))+.24*v.y)*(1.+ring);
      float lamp=exp(-63.*dot(p,p))*(1.+2.*ring);
      float tint=(height>16.4&&height<19.)||(height>25.9&&height<28.)||(height>29.3&&height<31.7)?.022:1.;
      gl_FragColor=vec4((vec3(.91,.18,.044)*wash+vec3(3.,1.02,.52)*lamp)*tint+vec3(.006,.003,.011),1.);
    }`
  })
  w.mesh(mergeGeometries(recesses),amber).castShadow=false
  w.mesh(mergeGeometries(lights),w.mat('#ffc391','flat',2.4)).castShadow=false
  w.cyl('#0c0715',0,39.46,0,4.16,4.16,1.04,48).castShadow=false
  for(const g of [...shell,...recesses,...lights])g.dispose()
}

// A deterministic spanning tree carves the cobalt field. The low risers
// remain passable from either side. Keep an uninterrupted central run.
function pavement(w:World){
  const n=15,d=2.96,visited=new Set<number>(),links=new Set<string>()
  const code=(i:number,j:number)=>i+n*j
  const carve=(i:number,j:number)=>{
    const from=code(i,j)
    visited.add(from)
    const directions=[[1,0],[0,1],[-1,0],[0,-1]].map(([x,z])=>({x,z,order:w.rand()})).sort((a,b)=>a.order-b.order)
    for(const {x,z} of directions){
      const a=i+x,b=j+z,to=code(a,b)
      if(a<0||b<0||a>=n||b>=n||visited.has(to))continue
      links.add(Math.min(to,from)+'/'+Math.max(to,from))
      carve(a,b)
    }
  }
  carve(7,7)
  const high=w.mat('#ff824b','terrazzo',.23),blue=w.mat('#697bcd','tile',.18)
  w.cyl(blue,0,-.16,0,24,24,.32,128)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=(i-7)*d,z=(j-7)*d
    if(hypot(x,z)>22.02)continue
    for(const k of [1,n]){
      const cell=code(i,j)
      if(links.has(cell+'/'+(cell+k)))continue
      const dx=k===1?d:0,dz=k===1?0:d
      if(hypot(x+dx,z+dz)>22.1)continue
      w.box(high,x+dx*.5,.062,z+dz*.5,dz+.84,.129,dx+.84)
    }
  }
  w.floorReflection(0)
}

function cypresses(w:World){
  const positions:number[][]=[]
  const greens=w.mat('#214325','grass')
  const trunk=w.mat('#5a4331','wood')
  for(const s of [-1,1])for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    const x=s*(4.44+5.92*j),z=16.28-i*5.92
    if(hypot(x,z)>20.65||j===1&&i%2===0)continue
    const h=7.8+w.rand()*5.74
    positions.push([x,z,h])
    w.round(x,z,1.24,-3,h+.25)
    w.cyl(greens,x,.12,z,1.38,1.58,.27,20)
    shade(w,x,.147,z,2.4,2.27)
    w.cyl(trunk,x,h*.21,z,.09,.19,h*.43,9)
    for(let k=0;k<21;k++){
      const a=k*2.4,r=.51+.76*w.rand()
      const g=new T.IcosahedronGeometry(1,1).scale(.42,.27+w.rand()*.36,.39)
      w.mesh(g,greens,x+cos(a)*r,.24,z+sin(a)*r)
    }
  }
  // Two independent castings, each with a dense core and irregular sprays.
  for(let variant=0;variant<2;variant++){
    const parts:T.BufferGeometry[]=[]
    for(let j=0;j<331;j++){
      const a=j*2.39996,u=j/331
      const r=(.049+Math.pow(1-u,.62)*(.56+.149*sin(u*7.7)))*(.67+w.rand()*.4)
      const g=new T.IcosahedronGeometry(1,0),b=.134+.28*(1-u)
      g.scale(b*.76,b*(1.15+w.rand()),b*.68).rotateZ(.3*sin(a)).translate(cos(a)*r,1.38+u*9.52,sin(a)*r)
      parts.push(g)
    }
    const geo=mergeGeometries(parts)
    parts.forEach(g=>g.dispose())
    const m=new T.MeshStandardMaterial({roughness:.92,color:'#254526'})
    m.onBeforeCompile=s=>{
      s.uniforms.grain={value:pigmentMap}
      s.vertexShader='varying vec3 p;\n'+s.vertexShader.replace('#include <project_vertex>','p=position;\n#include <project_vertex>')
      s.fragmentShader='varying vec3 p; uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        // Fine sprays over a soft clump tone: foliage, not camouflage.
        vec4 leaf=texture2D(grain,vec2(p.x+.7*p.z,p.y)*2.7);
        float clump=texture2D(grain,vec2(p.x-.6*p.z,p.y*.6)*.37).a;
        float tip=smoothstep(.6,.86,leaf.r+.19*(leaf.g-.5));
        outgoingLight=outgoingLight*(.62+.42*leaf.a+.32*clump)+tip*vec3(.04,.056,.01);
        #include <opaque_fragment>`)
    }
    const sites=positions.filter((_,i)=>i%2===variant)
    const nodes=new T.InstancedMesh(geo,m,sites.length)
    for(const [i,[x,z,h]] of sites.entries()){
      const a=w.rand()*tau,b=.87+.24*w.rand()
      nodes.setMatrixAt(i,new T.Matrix4().makeRotationY(a).scale(new T.Vector3(b,h/11,b)).setPosition(x,0,z))
    }
    nodes.castShadow=nodes.receiveShadow=true;w.scene.add(nodes)
  }
}

export function maze(w:World){
  w.light('#e4e6ff','#de6144',.81,'#ffe7c0',1.68,[-9,24,7])
  w.fog('#1b1025',23,72)
  w.bounds=[-22.1,22.1,-22.1,22.1]
  w.ceiling=(x,z)=>{
    const r=hypot(x,z)
    return Math.min(37,16+6*(24-r),22+1.08*(21.6-r),26+.49*(18-r)+Math.max(0,12-r)*1.21)
  }
  w.start=[0,1.67,16.1];w.look=[0,6.51,-9];w.fov=61
  w.path=[w.start,[1.32,1.87,10],[-.7,2.48,4],[0,4,0],[.45,3.54,-4],[-1,1.91,-11],[0,1.67,-17],[0,1.67,-21.21]]
  w.gaze=[w.look,[-5,2.6,5],[0,7,-4],[0,28,-1],[0,14,-12],[4.4,6,-14],[0,3,-22],[0,2.1,-26]]
  galleries(w);pavement(w);cypresses(w)
  for(let i=0;i<96;i++){
    const a=tau*i/96
    w.round(24*cos(a),24*sin(a),.92)
  }
  w.gate(w.prev,0,0,21.26,'#d3a9dc',3.76,5,PI)
  w.gate(w.next,0,0,-21.21,'#fd8d64',3.76,5)
  sage(w,-2.83,0,2.96,.55)
  guide(w,[[.73,3.08,4],[-2,5.6,-7],[.32,10,-10],[2,18,-4],[0,31,0]])
  w.point('#ffc699',-3,4,6,35,11)
  w.point('#fd7d68',1,6,-12,49,14)
  w.sound('hum',0,22,0,.61)
}
