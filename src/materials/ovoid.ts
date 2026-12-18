import * as T from 'three'
import {pigmentMap} from './pigment'
import {vert} from './surfaces'
import {footwaves} from './weather'
import type {World} from '../world'

// Follow the long side of the reveals without stretching the little white
// grout joints. Both ends of the loop land on the same tile boundary.
export function ovalCasting(){
  const corners=[[-.34,1.76,Math.PI], [.34,1.76,Math.PI*1.5],[.34,4.76,0],[-.34,4.76,Math.PI*.5]]
  const path:number[][]=[]
  for(const [x,y,a] of corners){
    for(let i=0;i<=24;i++){
      const b=a+Math.PI*.5*i/24
      path.push([x,y,Math.cos(b),Math.sin(b)])
    }
  }
  path.push(path[0])
  const profile=[
    [1.761,.352,0],[1.764,.384,.074],[1.782,.403,.141],[1.807,.409,.192],
    [2.245,.409,1.808],[2.27,.403,1.86],[2.288,.384,1.926],[2.29,.352,2],
    [2.29,-.352,5],[2.288,-.384,5.074],[2.27,-.403,5.14],[2.245,-.409,5.192],
    [1.807,-.409,6.808],[1.782,-.403,6.859],[1.764,-.384,6.926],[1.761,-.352,7],[1.761,.352,10]]
  const coords:number[]=[],uv:number[]=[],index:number[]=[]
  const n=profile.length
  let along=0
  for(const [i,[ox,oy,nx,ny]] of path.entries()){
    if(i>0){
      const [x,y,a,b]=path[i-1]
      along+=Math.hypot(ox-x+2*(nx-a),oy-y+2*(ny-b))
    }
    for(const [j,[radius,z,across]] of profile.entries()){
      coords.push(ox+nx*(radius-.19),oy+ny*(radius-.19)+ny*.075,z)
      uv.push(along,across)
      const k=i*n+j
      if(i*j>0)index.push(k-n-1,k-n,k,k-n-1,k,k-1)
    }
  }
  for(let i=0;i<uv.length;i+=2)uv[i]*=78/along
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(index);g.computeVertexNormals()
  return g
}

export function faience(oval:boolean){
  const m=new T.MeshStandardMaterial({color:oval?'#dd9cac':'#c48f94',roughness:.37,emissive:'#d79daf',emissiveIntensity:.029})
  m.customProgramCacheKey=()=>oval?'rose-oval':'rose-coping'
  m.onBeforeCompile=shader=>{
    shader.uniforms.grain={value:pigmentMap}
    shader.vertexShader='varying vec3 P,N;varying vec2 tile;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      P=(modelMatrix*vec4(transformed,1.)).xyz;
      N=normal;
      tile=uv;
      #include <project_vertex>`)
    shader.fragmentShader='varying vec3 P,N;varying vec2 tile;uniform sampler2D grain;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 side=abs(N);
        vec2 st=${oval?'tile':'(side.y>.72?P.xz:(side.x>side.z?P.zy:P.xy))/.239'};
        vec2 fw=max(fwidth(st),vec2(.0001));
        vec2 edge=.5-abs(fract(st)-.5);
        vec2 line=1.-smoothstep(.013-.52*fw,.021+.52*fw,edge);
        float mortar=max(line.x,line.y)*(1.-smoothstep(.31,.91,max(fw.x,fw.y)));
        float relief=.0011*texture2D(grain,st*.047).r-.0037*mortar;
        float variation=textureLod(grain,floor(st)*.119,2.).a;
        diffuseColor.rgb=mix(diffuseColor.rgb*(.902+.19*variation),vec3(.95,.764,.72),mortar);
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor+=.39*mortar;
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 a=cross(dy,normal),b=cross(normal,dx);
        float det=dot(dx,a);
        vec3 tilt=sign(det)*(dFdx(relief)*a+dFdy(relief)*b)/max(abs(det),1.e-9);
        normal=normalize(normal-tilt/(1.+length(tilt)));
      `).replace('#include <opaque_fragment>',`
        outgoingLight+=vec3(.28,.164,.25)*mortar;
        float glaze=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight+=vec3(.22,.14,.21)*glaze;
        #include <opaque_fragment>`)
  }
  return m
}

// The ripple normal bends the view through shallow cobalt water onto
// the gridded bed. A broken blue reflection catches the skylights.
export function canalSurface(w:World){
  return new T.ShaderMaterial({
    vertexShader:vert,uniforms:{tm:w.u.tm,grain:{value:pigmentMap},...w.wakes.uniforms},
    fragmentShader:`
    varying vec3 wp;uniform float tm;uniform sampler2D grain;
    ${footwaves}
    void main(){
      vec2 p=wp.xz;
      vec3 wake=footWake(p);
      vec2 surface=texture2D(grain,p*vec2(.35,.76)+vec2(.035,.06)*tm).rg-.5;
      vec2 slope=.054*surface+wake.xy*.13;
      vec3 V=normalize(cameraPosition-wp),N=normalize(vec3(slope.x,1.,slope.y));
      vec2 bed=p+refract(-V,N,.75).xz*.26+slope*.18;
      vec2 st=bed*vec2(4.44,4.)+vec2(.5,.0);
      vec2 aa=fwidth(st);
      vec2 line=1.-smoothstep(.019-.48*aa,.026+.48*aa,.5-abs(fract(st)-.5));
      float grout=max(line.x,line.y)*(1.-smoothstep(.31,.96,max(aa.x,aa.y)));
      float fleck=textureLod(grain,floor(st)*.15,2.).a;
      vec3 tile=mix(vec3(.014,.036,.184)*(.79+.6*fleck),vec3(.28,.4,.66),grout);
      float dark=smoothstep(.64,.921,abs(p.x));
      float reflection=pow(1.-clamp(dot(V,N),0.,1.),3.);
      vec3 R=reflect(-V,N);
      float beam=pow(max(0.,dot(R,normalize(vec3(.23,.89,-.42)))),26.);
      vec3 col=tile*(1.-.49*dark)+vec3(.048,.067,.24)*reflection;
      col+=vec3(.157,.24,.63)*(beam+.36*smoothstep(.22,.37,surface.y));
      col+=vec3(.36,.57,1.37)*wake.z;
      gl_FragColor=vec4(col,1.);
    }`
  })
}
