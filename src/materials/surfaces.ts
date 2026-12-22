import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

import { gradients,pigmentMap } from './pigment'
export const noise=gradients

const apertureCount=10
/** The negative volume of every recessed gate: `inVault(worldPosition)`.
 * Bind `openings` and `axes` from the World. */
export const vault=/* glsl */`
uniform vec4 openings[${apertureCount}],axes[${apertureCount}];
bool inVault(vec3 p){
  for(int i=0;i<${apertureCount};i++){
    vec4 gate=openings[i],basis=axes[i];
    if(gate.w<=0.)break;
    vec3 d=p-gate.xyz;
    float z=dot(d.xz,basis.xy);
    if(z< -2.57 || z>.26 || d.y<.012)continue;
    float u=dot(d.xz,vec2(basis.y,-basis.x));
    float h=max(0.,d.y-basis.z);
    if(u*u+h*h<gate.w*gate.w)return true;
  }
  return false;
}
`
/** Let the gates' passages cut through a lit material, as they cut the
 * walls: nothing placed across a doorway shows inside it. */
export function gateCut<M extends T.Material>(w:{openings:{value:T.Vector4[]},axes:{value:T.Vector4[]}},m:M){
  const before=m.onBeforeCompile,key=m.customProgramCacheKey
  m.onBeforeCompile=(shader,renderer)=>{
    before.call(m,shader,renderer)
    Object.assign(shader.uniforms,{openings:w.openings,axes:w.axes})
    shader.vertexShader='varying vec3 gateP;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 gateW=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        gateW=instanceMatrix*gateW;
      #endif
      gateP=(modelMatrix*gateW).xyz;`)
    shader.fragmentShader='varying vec3 gateP;\n'+vault+shader.fragmentShader.replace('#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\n  if(inVault(gateP))discard;')
  }
  m.customProgramCacheKey=()=>key.call(m)+'|gate'
  return m
}

const pattern=/* glsl */`
varying vec3 surfaceP,surfaceN;
uniform sampler2D pigment;
${vault}
vec4 triplanar(vec3 p,vec3 weights){
  return weights.x*texture2D(pigment,p.zy)+weights.y*texture2D(pigment,p.xz)+weights.z*texture2D(pigment,p.xy);
}
vec3 tileSurface(vec2 q){
  vec2 aa=clamp(fwidth(q),.0004,.5);
  vec2 dist=.5-abs(fract(q)-.5);
  vec2 bevel=smoothstep(.003-aa*.5,.014+aa*.5,dist);
  float mask=1.-smoothstep(.08,.38,max(aa.x,aa.y));
  float grout=(1.-min(bevel.x,bevel.y))*mask;
  vec2 tileCenter=floor(q)+.5;
  float tint=textureLod(pigment,tileCenter*.157,2.).r-.5;
  vec2 border=smoothstep(-aa*.5,aa*.5,dist);
  float parity=mod(dot(floor(q),vec2(1)),2.);
  return vec3(grout,tint*mask,mix(.5,parity,(border.x*2.-1.)*(border.y*2.-1.)*mask));
}
`
export const vert=/* glsl */`
varying vec3 wp;varying vec2 v;
void main(){
 v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;
}`
export const projection=/* glsl */`
uniform mat4 mirrorMatrix;
uniform sampler2D reflected;
uniform float reflecting;
vec3 reflectFloor(vec3 pos,vec2 offset){
 vec4 p=mirrorMatrix*vec4(pos,1.);
 return texture2D(reflected,clamp(p.xy/max(.001,p.w)+offset,.001,.999)).rgb;
}`

// A single reflected view feeds every glazed surface in the room.
export class Surfaces {
  mats=new Map<string,T.MeshStandardMaterial>()
  pools:T.Mesh[]=[]
  mirror?:Reflector
  u={tm:{value:0},traces:{value:Array.from({length:10},()=>new T.Vector4(0,0,-10,0))},
    printY:{value:new Float32Array(10)},lastPrint:{value:-10},mirrorMatrix:{value:new T.Matrix4()},reflected:{value:null as T.Texture|null},reflecting:{value:0}}
  private reflectedAt=-Infinity
  private readonly origin=new T.Vector3()
  private readonly angle=new T.Quaternion()
  private readonly inversePlane=new T.Matrix4()
  private reflectedLens=0
  private aspect=0
  plane(y:number){
    this.reflectedAt=-Infinity
    this.mirror?.dispose()
    const m=this.mirror=new Reflector(new T.PlaneGeometry(1,1),{textureWidth:640,textureHeight:384,multisample:0,clipBias:.001})
    m.rotation.x=-Math.PI/2
    m.position.y=y
    m.updateMatrixWorld()
  }
  /** True if the mirror's view was drawn, and with it every matrix in the scene brought up to date. */
  render(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,resting=false){
    const m=this.mirror
    if(!m)return false
    // Hold the existing film reflection for at most two frames at 60 Hz
    // while listening. Any pan, step, resize or lens movement redraws it.
    const now=performance.now()
    if(resting&&now-this.reflectedAt<40&&this.aspect===camera.aspect&&this.reflectedLens===camera.fov&&
      this.origin.distanceToSquared(camera.position)<.0001&&Math.abs(this.angle.dot(camera.quaternion))>.9999999)return false
    this.reflectedAt=now
    this.angle.copy(camera.quaternion)
    this.origin.copy(camera.position)
    this.reflectedLens=camera.fov
    this.aspect=camera.aspect
    this.u.reflected.value=null
    this.u.reflecting.value=0
    camera.updateMatrixWorld()
    for(const pool of this.pools) pool.visible=false
    const drawn=renderer.info.render.frame
    m.onBeforeRender(renderer,scene,camera,m.geometry,m.material as T.Material,null!)
    for(const pool of this.pools) pool.visible=true
    this.u.mirrorMatrix.value.copy((m.material as T.ShaderMaterial).uniforms.textureMatrix.value).multiply(this.inversePlane.copy(m.matrixWorld).invert())
    this.u.reflected.value=m.getRenderTarget().texture
    this.u.reflecting.value=1
    return renderer.info.render.frame!==drawn
  }
  // Negative volumes for recessed gates. The same apertures cut each host
  // wall, even when the wall was merged with other masonry in the batch.
  openings={value:Array.from({length:apertureCount},()=>new T.Vector4(0,0,0,0))}
  axes={value:Array.from({length:apertureCount},()=>new T.Vector4(0,0,0,0))}
  mat(color:string,kind='plaster',glow=0){
    const key=color+':'+kind+':'+glow
    let m=this.mats.get(key)
    if(m)return m
    const glaze=['check','terrazzo','tile','mirror'].includes(kind)
    const rough=glaze||kind==='ceramic'?.32:kind==='metal'?.27:.88
    const flat=kind==='flat'
    const textile=['cloth','carpet','robe','gown'].includes(kind)
    const trace=glaze||kind==='carpet'
    const weave=textile?'varying vec3 yarn;':''
    const tile=kind==='tile'||kind==='check'
    m=new T.MeshStandardMaterial({color:flat?0:color,roughness:rough,metalness:kind==='metal'?.42:0,
      emissive:color,emissiveIntensity:flat?1+glow:glow})
    m.customProgramCacheKey=()=>kind
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,this.u,{pigment:{value:pigmentMap},openings:this.openings,axes:this.axes})
      const response=kind==='gown'||kind==='robe'?'uniform vec3 clothMotion,playerPos,playerVel;':''
      shader.vertexShader=response+weave+'uniform float tm; varying vec3 surfaceP; varying vec3 surfaceN;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        ${textile?'yarn=position;':''}
        ${kind==='gown'?`
          float drop=1.-smoothstep(.0,2.38,position.y);
          vec2 offset=modelMatrix[3].xz-playerPos.xz;
          float gust=tm*.88+modelMatrix[3].z*1.26+modelMatrix[3].x;
          float pressure=(1.-smoothstep(.74,1.66,length(offset)))*min(1.,length(playerVel.xz)*.4);
          vec3 push=vec3(clothMotion.x,0.,clothMotion.z)+playerVel*.012*pressure;
          vec3 local=vec3(dot(push,normalize(modelMatrix[0].xyz)),0.,dot(push,normalize(modelMatrix[2].xyz)));
          transformed+=local*drop*(1.+.21*sin(position.y*3.+position.x*5.+gust));
          transformed.y+=drop*dot(local,local)*.24;
          transformed.x+=drop*(.053*sin(gust)+.014*sin(gust*1.67+position.y*4.4));
          transformed.z+=drop*(.032*cos(gust*.84)+.015*cos(gust*1.48+position.x*9.));
        `:kind==='robe'?`
          transformed.yz=nod*(transformed.yz-vec2(1.33,0.))+vec2(1.33,0.);
          transformed.xz=turn*transformed.xz;
          float breeze=tm*1.16+modelMatrix[3].x+modelMatrix[3].z*.71;
          float edge=1.-smoothstep(.0,1.33,position.y);
          transformed.x+=sin(breeze+position.z*7.)*.019*edge;
          transformed.z+=cos(breeze*.81+position.x*6.)*.017*edge;
          // Silver Cord: a rush of air through the room stirs the hem (0 everywhere else).
          float stir=clothMotion.z*edge*edge;
          transformed.x+=stir*(.05*sin(tm*7.3+position.z*9.+position.y*4.)+.03*sin(tm*11.1+position.x*13.));
          transformed.z+=stir*(.045*cos(tm*6.1+position.x*8.)+.025*cos(tm*12.7+position.y*7.+position.z*5.));
          transformed.z+=.011*smoothstep(1.34,1.82,position.y)*sin(breeze+tm*.52);
        `:kind==='cloth'?`
          float hem=1.-smoothstep(.0,1.48,position.y);
          transformed.x+=sin(tm*1.41+position.z*7.+modelMatrix[3].x)*.021*hem;
          transformed.z+=cos(tm*1.08+position.x*5.+modelMatrix[3].z)*.017*hem;
        `:''}
        surfaceP=(modelMatrix*vec4(transformed,1.)).xyz;
        surfaceN=inverseTransformDirection(transformedNormal,viewMatrix);
        #include <project_vertex>`)
      if(kind==='robe')shader.vertexShader=shader.vertexShader.replace('#include <defaultnormal_vertex>',`
        float yaw=clothMotion.y*smoothstep(1.15,1.58,position.y);
        mat2 turn=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw));
        float bow=clothMotion.x*smoothstep(1.2,1.56,position.y);
        mat2 nod=mat2(cos(bow),sin(bow),-sin(bow),cos(bow));
        objectNormal.yz=nod*objectNormal.yz;
        objectNormal.xz=turn*objectNormal.xz;
        #include <defaultnormal_vertex>`)
      shader.fragmentShader=weave+pattern+(glaze?projection:'')+(trace?'uniform vec4 traces[10];uniform float printY[10],lastPrint,tm;':'')+'\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 axis=abs(normalize(surfaceN));
        vec3 blend=pow(axis,vec3(6.)); blend/=dot(blend,vec3(1));
        vec3 pos=${textile?'yarn':'surfaceP'};
        float relief=.0;
        float finish=.0;
        vec2 wet=vec2(0);
        ${flat?'':`
        vec4 field=triplanar(pos*.32,blend);
        vec4 grain=triplanar(pos*2.7,blend);
        float wash=field.r-.5;
        float tooth=grain.g-.5;
        diffuseColor.rgb*=1.+wash*.16+tooth*.049;
        finish=clamp(wash*.21+tooth*.08,-.06,.06);
        relief=wash*.0029+tooth*.00032;
        wet=vec2(grain.r-.5,wash);
        ${textile?`
          vec2 loom=vec2(pos.x+.73*pos.z,pos.y+.21*pos.z)*195.;
          float threads=1.-smoothstep(.14,.56,max(fwidth(loom.x),fwidth(loom.y)));
          float twill=sin(6.283*(loom.x+loom.y*.52))*cos(6.283*loom.y)*threads;
          diffuseColor.rgb*=1.+tooth*.16+twill*.064;
          ${kind==='gown'?'if(!gl_FrontFacing)diffuseColor.rgb*=.39;':''}
          relief=relief*.42+.00016*twill;
        `:''}
        ${tile?`
          vec3 q=pos/${kind==='tile'?'.65':'1.'};
          vec3 mosaic=tileSurface(q.zy)*blend.x+tileSurface(q.xz)*blend.y+tileSurface(q.xy)*blend.z;
          ${kind==='check'?'diffuseColor.rgb=mix(vec3(.035,.019,.052),diffuseColor.rgb,mosaic.z);':''}
          diffuseColor.rgb*=mix(1.+mosaic.y*.145,.29,mosaic.x);
          relief=-.0038*mosaic.x+relief*.14;
          finish=clamp(-.054+.11*mosaic.y+.105*mosaic.x+tooth*.023,-.14,.06);
        `:''}
        ${kind==='grass'?`
          vec4 strokes=triplanar(pos*vec3(3.1,.42,.71)+field.a*.043,blend);
          diffuseColor.rgb*=vec3(1.+wash*.55,1.+wash*.42,1.+wash*.4)+.32*(strokes.r-.5);
          relief+=.007*(strokes.r-.5);
        `:''}
        ${kind==='rock'?`
          vec3 beds=pos*vec3(.11,.83,.135)+vec3(0.,field.r*.17,0.);
          vec4 strata=triplanar(beds,blend);
          float seam=1.-smoothstep(.0,.075,abs(strata.r-.57));
          diffuseColor.rgb*=.84+.5*wash+.47*(strata.a-.5)-.28*seam;
          relief+=.035*strata.r-.010*seam+.006*grain.r;
        `:''}
        ${kind==='wood'?'diffuseColor.rgb*=.72+.43*triplanar(pos*vec3(1.7,.08,.08),blend).r;':''}
        ${kind==='terrazzo'?`
          float flint=triplanar(pos*1.27,blend).b;
          diffuseColor.rgb*=.98+flint*(field.a-.43)*1.32+(grain.b-.1)*.19;
          relief=relief*.3+flint*.00027;
          finish+=.049*flint;
        `:''}
        ${kind==='mirror'||kind==='ceramic'||kind==='metal'?'relief*=.13;':''}
        `}`)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor+finish,.16,.96);
      `).replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        ${flat?'':`
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 a=cross(dy,normal),b=cross(normal,dx);
        float det=dot(dx,a);
        vec3 slope=sign(det)*(dFdx(relief)*a+dFdy(relief)*b)/max(abs(det),1e-10);
        normal=normalize(normal-slope/(1.+length(slope)*1.8));
        `}
      `).replace('#include <opaque_fragment>',`
        if(inVault(surfaceP))discard;
        float edgeLight=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        ${flat?'outgoingLight=totalEmissiveRadiance;':`
        outgoingLight+=diffuseColor.rgb*(vec3(.026,.024,.044)+edgeLight*vec3(.085,.074,.13));
        `}
        ${textile?`
          // A broad grazing lobe from the raised nap, dyed by the cloth.
          float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          float nap=pow(max(0.,1.-nv*nv),2.6);
          vec3 fibre=sqrt(max(diffuseColor.rgb,vec3(0.)))*vec3(1.,.865,.76);
          outgoingLight+=fibre*(.026+.24*nap)*(.34+min(1.,length(outgoingLight)*1.6));
        `:''}
        ${glaze?`if(axis.y>.76 && reflecting>.5){
          vec3 echo=reflectFloor(surfaceP,wet*.003);
          outgoingLight=mix(outgoingLight,echo,smoothstep(.76,.975,axis.y)*(${kind==='mirror'?'.32':kind==='terrazzo'?'.13':'.155'}+edgeLight*.30));
        }`:''}
        ${trace?`if(tm-lastPrint<3.2&&surfaceN.y>.85){
            for(int i=0;i<10;i++){
              vec4 f=traces[i];
              vec2 d=surfaceP.xz-f.xy;
              float age=tm-f.z;
              if(age<0.||age>3.2||dot(d,d)>.32||abs(surfaceP.y-printY[i])>.15)continue;
              vec2 local=mat2(cos(f.w),sin(f.w),-sin(f.w),cos(f.w))*d;
              vec2 q=local*vec2(9.,5.3);
              float sole=exp(-dot(q,q)*1.3);
              float aura=exp(-dot(q,q)*.37);
              vec3 tint=mix(vec3(1.,.51,.19),vec3(.62,.44,1.),smoothstep(.2,2.1,age));
              outgoingLight+=tint*(sole*.57+aura*.14)*(1.-smoothstep(.05,3.2,age));
            }
        }`:''}
        #include <opaque_fragment>
      `)
    }
    this.mats.set(key,m)
    return m
  }
  dispose(){
    this.mirror?.geometry.dispose()
    this.mirror?.dispose()
    this.mats.forEach(m=>m.dispose())
  }
}
