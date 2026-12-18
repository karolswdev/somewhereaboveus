import * as T from 'three'
import type {World} from '../world'

// Branch, crown and leaf are modelled in one casting per cultivar. Each
// planted instance has its own girth, tilt, pigmentation and phase of wind.
const {sin,cos,PI}=Math
const TAU=2*PI
const V=T.Vector3
function cultivar(kind:number){
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[],sways:number[]=[]
  let seed=2147*kind+129
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function vertex(p:T.Vector3,c:T.Color,strength:number,flex=0){
    colors.push(c.r*strength,c.g*strength,c.b*strength)
    vertices.push(p.x,p.y,p.z);sways.push(flex)
    return sways.length-1
  }
  const bark=new T.Color(kind===0?'#512f37':'#714541')
  function stem(points:T.Vector3[],r0:number,r1:number,segments:number){
    const c=new T.CatmullRomCurve3(points)
    const {normals,binormals}=c.computeFrenetFrames(segments,false)
    const first=sways.length
    for(let i=0;i<=segments;i++){
      const radius=T.MathUtils.lerp(r0,r1,i/segments)*(i===0?1.26:1)
      const p=c.getPoint(i/segments)
      for(let j=0;j<7;j++){
        const a=j*TAU/7
        const local=p.clone().addScaledVector(normals[i],radius*cos(a)).addScaledVector(binormals[i],radius*sin(a))
        vertex(local,bark,.72+.24*rand()+.17*sin(a),.04)
        if(i>0){
          const k=first+i*7+j,q=first+i*7+(j+1)%7
          indices.push(k-7,q-7,k,q-7,q,k)
        }
      }
    }
  }
  const leaf=new T.Color()
  function blade(base:T.Vector3,angle:number,span:number,wide:number,lift:number,strength:number,fern=false){
    const along=new V(cos(angle),0,sin(angle))
    const offset=new V(-along.z,.49*rand(),along.x).multiplyScalar(wide)
    const mid=base.clone().addScaledVector(along,.53*span)
    mid.y+=lift*.62+.4*wide
    const tip=base.clone().addScaledVector(along,span);tip.y+=lift
    leaf.setHSL(.289+rand()*.097,.27+rand()*.24,.226+rand()*.168,T.SRGBColorSpace)
    const a=vertex(base,leaf,strength*.46,.14)
    const b=vertex(mid.clone().sub(offset),leaf,strength,.74)
    const c=vertex(tip,leaf,strength*1.52,1)
    const d=vertex(mid.clone().add(offset),leaf,strength*1.19,.76)
    if(fern){
      mid.y+=wide*.87
      const k=vertex(mid,leaf,strength*1.6,.7)
      indices.push(a,b,k,k,b,c,c,d,k,d,a,k)
    }else indices.push(a,b,c,c,d,a)
  }
  function crown(origin:T.Vector3,r:number,height:number,count:number){
    for(let j=0;j<count;j++){
      const a=j*2.399963,reach=r*Math.sqrt(rand())
      const y=height*(rand()-.21)*Math.sqrt(1-(reach/r)**2)
      const p=origin.clone().add(new V(cos(a)*reach,y,sin(a)*reach))
      const size=r*(.32+.41*rand())
      blade(p,a+.95*(rand()-.5),size,size*(.28+.29*rand()),size*(.84*rand()-.53),
        (.57+rand()*.46)*(.92+y/height*.73))
    }
  }
  if(kind===5){
    for(let j=0;j<21;j++){
      const a=j*2.399963,r=Math.sqrt(rand())*.77
      const p=new V(cos(a)*r,0,sin(a)*r)
      for(let i=0;i<15;i++){
        const s=.15+rand()*.19
        blade(p,TAU*i/15,s,.047+rand()*.041,s*(.42+.59*rand()),.51+rand()*.7,true)
      }
    }
  }else{
    const slender=kind<=1,cloud=kind>=3
    const bend=(slender?.014:.06)*(kind%2?-1:1)
    const trunk=(u:number)=>new V(bend*(sin(8*u)+1.2*u),u,bend*.77*sin(u*6))
    stem([trunk(0),trunk(.22),trunk(.43),trunk(.58),trunk(.73),trunk(.96)],.013,.003,16)
    const n=slender?16:10
    for(let j=0;j<n;j++){
      const a=j*2.393+rand()*.41
      const u=(slender?.12:.29)+(j/n)*(slender?.78:.6)
      const root=trunk(u)
      const reach=(slender?.079:cloud?.229:.174)*(.83+rand()*.61)*(1-u*.58)
      const end=root.clone().add(new V(cos(a)*reach,.056+.073*rand(),sin(a)*reach))
      const elbow=root.clone().lerp(end,.58);elbow.y-=.036;elbow.z+=.029
      stem([root,elbow,end],.009,.002,4)
      const r=slender?.066:cloud?.119:.095
      crown(end,r*(.82+.42*rand()),cloud?.086:.118,slender?66:109)
      if(!slender){
        const twig=elbow.clone().add(new V(.084*cos(a+1.4),.072,.084*sin(a+1.4)))
        stem([elbow,twig],.005,.002,2)
        crown(twig,.067,.088,44)
      }
    }
    crown(trunk(.95),slender?.062:.102,.097,106)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('sway',new T.Float32BufferAttribute(sways,1))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}
export function courtyardNursery(w:World){
  const batches=new Map<number,T.InstancedMesh>()
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.36})
  material.onBeforeCompile=shader=>{
    shader.uniforms.breeze=w.u.tm
    shader.vertexShader='attribute float sway;uniform float breeze;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      // Prune the inner bonsai crowns along the guide's flight path.
      vec3 anchor=instanceMatrix[3].xyz;
      if(anchor.z < -8. && abs(anchor.x)<3.){
        float reach=abs(anchor.x)-1.25+.13*sin(position.y*46.+position.x*27.);
        vec3 dir=vec3(instanceMatrix[0].x,0.,instanceMatrix[2].x);
        float depth=-sign(anchor.x)*dot(dir,position);
        if(depth>reach*.72){
          float feather=reach*.28;
          float excess=depth-reach*.72;
          float dx=excess*(1.-feather/(feather+excess));
          transformed+=sign(anchor.x)*dx*dir/dot(dir,dir);
        }
      }
      float gust=breeze*.7+instanceMatrix[3].x*.62+instanceMatrix[3].z*.18;
      transformed.x+=.006*position.y*sin(gust+position.y*1.9);
      transformed.y+=.003*sway*sin(gust*2.1+position.z*9.);
      #include <project_vertex>`)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*.19;
      #include <opaque_fragment>`)
  }
  return (kind:number,x:number,y:number,z:number,r:number,h:number,angle=w.rand()*TAU)=>{
    let group=batches.get(kind)
    if(!group){
      group=new T.InstancedMesh(cultivar(kind),material,224)
      group.name=kind===5?'Maidenhair fern':'Courtyard tree '+kind
      group.count=0;group.castShadow=kind!==5;group.receiveShadow=true
      batches.set(kind,group)
      w.scene.add(group)
    }
    const i=group.count++
    group.setMatrixAt(i,new T.Matrix4().makeRotationY(angle).scale(new V(r,h,r)).setPosition(x,y,z))
    group.setColorAt(i,new T.Color().setRGB(.81+w.rand()*.29,.83+w.rand()*.27,.7+w.rand()*.43))
  }
}
