import {pigmentMap} from './pigment'
import {gateCut} from './surfaces'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import type {World} from '../world'

// Model coordinates are in metres, except for unit-height conifers.
const {scene}=await new GLTFLoader().loadAsync('/models/foliage.glb')
const castings=new Map<string,T.BufferGeometry>()
for(const child of scene.children){
  if(!(child instanceof T.Mesh))continue
  child.geometry.userData.shared=true
  castings.set(child.name,child.geometry)
}

const nursery=new WeakMap<World,Map<string,T.InstancedMesh>>()
function cultivated(w:World,indoor:boolean){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:indoor?.42:.86})
  m.customProgramCacheKey=()=>indoor?'conservatory':w.id==='pyramids'?'spruce':'conifers'
  m.onBeforeCompile=shader=>{
    shader.uniforms.windTime=w.u.tm
    shader.uniforms.twigs={value:pigmentMap}
    shader.vertexShader='uniform float windTime;varying vec2 botanicUV;varying vec3 cluster;varying float fringe;\n'+shader.vertexShader
      .replace('#include <project_vertex>',`
        botanicUV=uv;
        cluster=position;
        fringe=uv.x>.35&&(abs(uv.y-.5)>.02||uv.x>.91)?1.:.0;
        ${w.id==='pyramids'?'if(uv.x==0. && position.y<.46)transformed.xz*=.57;':''}
        float phase=dot(instanceMatrix[3].xz,vec2(.39,.17));
        float gust=windTime*.79+phase;
        vec2 axis=normalize(instanceMatrix[0].xz);
        vec2 along=vec2(axis.x,-axis.y);
        ${indoor?`
          float leaf=smoothstep(.88,1.91,position.y);
          transformed.xz+=leaf*.024*along*(sin(gust)+.48*cos(1.71*gust+3.1*position.x));
          transformed.y+=leaf*length(position.xz)*.019*sin(2.31*gust+2.7*position.x);
        `:`
          float flexibility=position.y*position.y;
          float swell=sin(gust)+.42*cos(gust*1.72+3.4*position.y);
          transformed.xz+=flexibility*along*.012*swell;
          transformed.y+=.038*length(position.xz)*sin(2.2*gust+16.*position.y+12.*position.x);
        `}
        #include <project_vertex>`)
    shader.fragmentShader='varying vec2 botanicUV;varying vec3 cluster;varying float fringe;uniform sampler2D twigs;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        ${indoor?`
          float u=abs(botanicUV.x-.5)*2.;
          float v=1.-botanicUV.y;
          float spine=1.-smoothstep(.011,.045,u);
          float lines=pow(max(0.,cos(146.*v-13.*u-2.*u*u)),9.);
          float leaf=smoothstep(.001,.08,v);
          outgoingLight*=1.+leaf*(spine*.49+lines*.15-.083*u);
          outgoingLight+=diffuseColor.rgb*(leaf*.2+.048);
        `:`
          // Shear the texture coordinates along every individual bough.
          // The coarse silhouette is geometry, the finest sprays are
          // notched into its folded surface at close range.
          vec2 b=vec2(botanicUV.x,2.*botanicUV.y-1.);
          vec2 stem=vec2(b.x-.39*abs(b.y),b.y);
          vec4 fleck=texture2D(twigs,stem*vec2(1.45,.64)+cluster.xy*2.37);
          vec4 needles=texture2D(twigs,stem*vec2(3.92,.47)+.074*fleck.ar);
          float detail=smoothstep(.04,.31,b.x);
          float tips=fringe*.89+.12*abs(b.y);
          float spray=.23*fleck.a+.39*fleck.r+.38*needles.g;
          if(tips*detail>.27+1.12*spray)discard;
          outgoingLight*=mix(.84,.24+1.39*spray+.19*needles.a,detail);
          float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
          outgoingLight+=diffuseColor.rgb*(.08+.11*rim)*(.26+1.51*spray);
        `}
        #include <opaque_fragment>`)
  }
  return gateCut(w,m)
}

function place(w:World,name:string,x:number,y:number,z:number,r:number,h:number,yaw:number,indoor=false){
  let grove=nursery.get(w)
  if(!grove){grove=new Map();nursery.set(w,grove)}
  let batch=grove.get(name)
  if(!batch){
    const geometry=castings.get(name)
    if(!geometry)throw Error('Missing casting '+name)
    batch=new T.InstancedMesh(geometry,cultivated(w,indoor),indoor?16:320)
    batch.name=name
    batch.castShadow=batch.receiveShadow=true
    batch.count=0
    grove.set(name,batch)
    w.scene.add(batch)
  }
  const m=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(r,h,r)).setPosition(x,y,z)
  batch.setMatrixAt(batch.count++,m)
}

export function conifer(w:World,x:number,y:number,z:number,h:number,width:number){
  const random=w.rand()
  place(w,['Hemlock','Nordmann','BlueFir'][Math.floor(random*3)],x,y,z,h*width,h,random*Math.PI*6)
}

export function urn(w:World,x:number,y:number,z:number,f:number){
  const phase=x*.37+z*1.13
  place(w,Math.sin(phase)<0?'Canna':'Calathea',x,y,z,f,f,phase,true)
}

export function obsidian(w:World){
  const m=new T.MeshStandardMaterial({color:'#1e1625',metalness:.43,roughness:.22})
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Curved cobalt reflections of the sky and of two amber colonnades.
      vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.3);
      float gold=smoothstep(.65,.94,cos(14.*atan(r.x,r.z)))*exp(-17.*r.y*r.y);
      outgoingLight+=vec3(.071,.098,.26)*smoothstep(.15,.83,r.y)
        +vec3(.4,.13,.062)*gold+vec3(.14,.205,.41)*rim;
      #include <opaque_fragment>`)
  }
  const piece=w.mesh(castings.get('Bather')!,m,-3,0,-1)
  piece.name='Bather'
  piece.rotation.y=.33
  piece.userData.live=true
}
