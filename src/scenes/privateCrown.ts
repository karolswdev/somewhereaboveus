import * as T from 'three'
import type {World,Pt} from '../world'
import {emergeGeometry} from '../materials/emergeAssets'
import {vault} from '../materials/surfaces'
import {pigmentMap} from '../materials/pigment'

// Crown-pass materials shared by the Arcade, Rotunda, Solarium and Vestments.
const col=(c:string)=>({value:new T.Color(c)})
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending} as const

/** Leaded dichroic glass over the arcade's barrel vault. One curved sheet:
 * every pane keeps the colour the old tiles had, now lit from behind, with
 * lead cames, seeded glass and a wave of light that answers Dream Resonance. */
export function stainedVault(w:World,palette:string[],point:(u:number)=>[number,number],z0:number,z1:number){
  const around=18,along=Math.round(z0-z1),seg=4
  const pos:number[]=[],pane:number[]=[],index:number[]=[]
  const nu=around*seg,nz=along
  for(let j=0;j<=nz;j++)for(let i=0;i<=nu;i++){
    const [x,y]=point(Math.PI*(i/nu-.5))
    pos.push(x,y,z0-j);pane.push(i/seg,j)
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nu;i++){
    const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1
    index.push(a,c,b,b,c,d)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('pane',new T.Float32BufferAttribute(pane,2))
  g.setIndex(index)
  const m=new T.ShaderMaterial({side:T.DoubleSide,
    uniforms:{tm:w.u.tm,pigment:{value:pigmentMap},wave:w.resonance.wave,bloom:w.resonance.bloom,
      palette:{value:palette.map(c=>new T.Color(c))}},
    vertexShader:`attribute vec2 pane;varying vec2 pc;varying vec3 wp;
      void main(){pc=pane;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec2 pc;varying vec3 wp;
      uniform float tm,bloom;uniform vec4 wave;uniform sampler2D pigment;uniform vec3 palette[8];
      float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){
        vec2 cell=floor(pc),f=fract(pc);
        int k=int(mod(floor(cell.x*.33+cell.y*.144+.64*cos(cell.y*.39)+8.),8.));
        vec3 glass=palette[k];
        float seed=hash(cell);
        // Hand-rolled glass: reamy streaks, a few seeds, a hotter heart.
        float ream=texture2D(pigment,pc*vec2(.21,.07)+seed).r;
        float seeds=texture2D(pigment,pc*.9+seed*3.).b;
        vec2 e=min(f,1.-f);
        float heart=smoothstep(0.,.5,min(e.x,e.y)*2.);
        float sky=.72+.5*texture2D(pigment,vec2(wp.z*.021+tm*.0035,pc.x*.05)).r;
        vec3 c=glass*(.66+.3*seed+.5*ream)*(.7+.42*heart)*sky;
        c+=glass*seeds*.16;
        // Quarter-lights: a diamond of paler glass where four panes meet.
        vec2 q=abs(fract(pc+.5)-.5);
        c=mix(c,mix(glass,vec3(1.,.93,.8),.6)*1.25*sky,1.-smoothstep(.1,.12,q.x+q.y));
        float age=tm-wave.w,front=abs(wp.z-wave.z)-age*7.5;
        float flare=age>0.&&age<6.?exp(-front*front*.12)*(1.-smoothstep(2.5,6.,age)):0.;
        c*=1.+.22*bloom+1.25*flare;
        float lead=smoothstep(.018,.05,min(e.x,e.y))*smoothstep(.085,.115,q.x+q.y+.004*sin(pc.x*40.));
        gl_FragColor=vec4(c*mix(.035,1.,lead)*1.1,1.);
      }`})
  const mesh=w.mesh(g,m)
  mesh.castShadow=mesh.receiveShadow=false;mesh.frustumCulled=false
  mesh.userData.live=true
  return mesh
}

/** Lit alabaster: a warm core that thins to honey at the silhouette. */
export function alabaster(w:World,tint:string,level:{value:number}={value:1}){
  return new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,tint:col(tint),level,bloom:w.resonance.bloom},
    vertexShader:`varying vec3 N,wp;varying float relief;
      void main(){relief=color.r;
        mat4 m=modelMatrix;
        #ifdef USE_INSTANCING
        m=modelMatrix*instanceMatrix;
        #endif
        N=mat3(m)*normal;vec4 p=m*vec4(position,1.);wp=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 N,wp;varying float relief;uniform float tm,level,bloom;uniform vec3 tint;
      void main(){
        float nv=abs(dot(normalize(N),normalize(cameraPosition-wp)));
        vec3 c=mix(tint*vec3(1.,.62,.36),tint*1.9+vec3(.5,.42,.3),pow(nv,1.5));
        c*=(.62+.52*relief)*(1.+.03*sin(tm*1.3+wp.y*2.));
        gl_FragColor=vec4(c*level*(1.+.45*bloom),1.);
      }`})
}

/** Frosted lens behind a bevelled reveal: soft radial luminance and a rim
 * halo. `delay` staggers how neighbouring lenses answer Dream Resonance. */
export function frostedLens(w:World,tint:string,delay=0,gain=1){
  return new T.ShaderMaterial({
    uniforms:{tm:w.u.tm,pigment:{value:pigmentMap},tint:col(tint),wave:w.resonance.wave,delay:{value:delay},gain:{value:gain}},
    vertexShader:`varying vec2 v;varying vec3 wp;void main(){v=uv*2.-1.;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec2 v;varying vec3 wp;uniform float tm,delay,gain;uniform vec4 wave;uniform vec3 tint;uniform sampler2D pigment;
      void main(){
        float r=length(v);
        float frost=texture2D(pigment,v*1.7+.3).g+.5*texture2D(pigment,v*5.3).r;
        float core=exp(-r*r*2.6);
        float halo=exp(-pow((r-.9)*9.,2.));
        float breath=.94+.06*sin(tm*.5+delay*3.);
        float age=tm-wave.w-.35-delay;
        float ring=age>0.&&age<4.2?sin(3.1416*sqrt(age/4.2)):0.;
        vec3 c=tint*(.4+.7*core+.3*frost*(1.-.5*r))+mix(tint,vec3(1.),.55)*halo*.7;
        c+=mix(tint,vec3(1.,.96,.9),.5)*core*core*.35;
        gl_FragColor=vec4(c*breath*gain*(1.+1.1*ring*ring),1.);
      }`})
}

/** Heavy pleated velvet from the Emergence casting, instanced. The edge of
 * each hanging nearest `sun` turns translucent and takes the light's colour. */
export function velvet(w:World,sun:Pt,sunTint:string,capacity=12){
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,side:T.DoubleSide})
  const light={value:new T.Vector3(...sun)},glow=col(sunTint)
  cloth.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{seconds:w.u.tm,sunAt:light,sunGlow:glow,gust:w.resonance.bloom})
    shader.vertexShader='uniform float seconds,gust;varying float falling,fold;varying vec3 hangP;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      falling=position.y*.1;
      float sway=seconds*.31+instanceMatrix[3].x*.21+instanceMatrix[3].z*.17;
      float loose=pow(max(0.,1.-falling),1.5);
      transformed.z+=(.034+.09*gust)*sin(sway+position.x*1.8+falling*3.)*loose;
      transformed.x+=(.012+.03*gust)*cos(sway*.77+falling*5.)*loose;
      fold=color.r;
      hangP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`)
    shader.fragmentShader='uniform vec3 sunAt,sunGlow;varying float falling,fold;varying vec3 hangP;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float nap=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.5);
      float gradient=.5+.8*smoothstep(0.,.36,falling)-.24*smoothstep(.7,1.,falling);
      outgoingLight=(outgoingLight+diffuseColor.rgb*.09)*gradient;
      outgoingLight+=sqrt(max(diffuseColor.rgb,vec3(0.)))*nap*.2;
      // Light pressing through the thin ridges of the pleats on the lit side.
      vec3 toSun=sunAt-hangP;
      float reach=exp(-dot(toSun.xz,toSun.xz)*.11)*smoothstep(-3.5,1.5,-abs(toSun.y));
      float thin=smoothstep(.55,1.,fold);
      outgoingLight+=sunGlow*mix(diffuseColor.rgb,vec3(1.),.35)*reach*(.22+1.25*thin)*(.6+.9*nap);
      #include <opaque_fragment>`)
  }
  cloth.customProgramCacheKey=()=>'crown-velvet'
  const bolts=new T.InstancedMesh(emergeGeometry('Velour'),cloth,capacity)
  bolts.count=0;bolts.name='Solarium velvet';bolts.frustumCulled=false
  bolts.castShadow=bolts.receiveShadow=true
  w.scene.add(bolts)
  return (x:number,y:number,z:number,width:number,h:number,color:string,yaw=0)=>{
    const i=bolts.count++
    bolts.setMatrixAt(i,new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(width/3,h/10,.9+Math.min(width,4)*.12)).setPosition(x,y,z))
    bolts.setColorAt(i,new T.Color(color))
    bolts.instanceMatrix.needsUpdate=true
    if(bolts.instanceColor)bolts.instanceColor.needsUpdate=true
  }
}

/** Polished herringbone parquet on the shared reflective floor. */
export function parquet(w:World,color:string){
  const base=w.mat(color,'mirror')
  const m=base.clone()
  m.customProgramCacheKey=()=>'crown-parquet'
  m.onBeforeCompile=(shader,renderer)=>{
    base.onBeforeCompile(shader,renderer)
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      if(abs(surfaceN.y)>.8){
        // Blocks 0.6 x 0.15 m laid at right angles, each with its own figure.
        vec2 hb=surfaceP.xz/.15;
        float row=floor(hb.y);
        float turn=mod(floor((hb.x+row)/4.),2.);
        vec2 q=turn<.5?vec2(hb.x+row,hb.y):vec2(hb.y-floor(hb.x),hb.x);
        vec2 id=vec2(floor(q.x/4.),floor(q.y))+turn*17.;
        vec2 f=vec2(fract(q.x/4.)*4.,fract(q.y));
        float tone=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
        vec2 along=turn<.5?surfaceP.xz:surfaceP.zx;
        float figure=texture2D(pigment,vec2(along.x*.35+tone*7.,along.y*3.1)).r;
        float joint=smoothstep(0.,.05,min(min(f.x,4.-f.x)*.25,min(f.y,1.-f.y)));
        diffuseColor.rgb*=(.68+.5*tone+.34*figure)*mix(.45,1.,joint);
        finish+=.1*tone-.04;
      }
      #include <roughnessmap_fragment>`)
  }
  return m
}

/** Additive wash whose strength follows a uniform: spots, halos, pools. */
export function wash(w:World,tint:string,power:{value:number},shape:'disc'|'spot'='disc'){
  return new T.ShaderMaterial({...additive,side:T.DoubleSide,uniforms:{tint:col(tint),power,tm:w.u.tm},
    vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform vec3 tint;uniform float power,tm;
      void main(){
        ${shape==='disc'?'float r=dot(v,v);float a=(exp(-r*4.)*.65+exp(-r*16.)*.35)*(1.-smoothstep(.8,1.,r));':
          'float r=length(v*vec2(1.,.78)+vec2(0.,.12));float a=(1.-smoothstep(.35,1.,r))*(.75+.25*v.y);'}
        gl_FragColor=vec4(tint,a*power);
      }`})
}

/** Rainbow caustics thrown by dichroic glass. The hue is a property of
 * place, so walking the nave moves you through the spectrum. */
export function spectralCaustic(w:World,strength=.5,scale=.3,masked=true,tint?:string){
  return new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,pigment:{value:pigmentMap},strength:{value:strength},bloom:w.resonance.bloom,wave:w.resonance.wave,openings:w.openings,axes:w.axes},
    vertexShader:`varying vec3 wp;varying vec2 v;varying vec3 N;
      void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;N=abs(normalize(mat3(modelMatrix)*normal));
        gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp,N;varying vec2 v;
      uniform float tm,strength,bloom;uniform vec4 wave;uniform sampler2D pigment;
      ${vault}
      void main(){
        if(inVault(wp))discard;
        vec2 p=(N.y>.7?wp.xz:vec2(wp.z+wp.x,wp.y))*${scale.toFixed(3)};
        float t=tm*.017;
        vec2 warp=texture2D(pigment,p*.6+vec2(t,-t*.7)).ra-.5;
        float a=texture2D(pigment,p+warp*.21+vec2(t*.9,t*.4)).r;
        float b=texture2D(pigment,p*1.37-warp*.17+vec2(-t*.6,t*1.1)).g;
        float web=pow(clamp(1.-abs(a-b)*3.6,0.,1.),3.);
        float fine=.4*pow(clamp(1.-abs(texture2D(pigment,p*1.9+warp*.3-t).r-a)*3.,0.,1.),4.);
        // Slow bands of the spectrum sliding down the nave.
        float hue=wp.z*.085+wp.x*.05+warp.x*.9+tm*.021+wp.y*.07;
        vec3 c=.56+.44*cos(6.2832*(hue+vec3(0.,.33,.67)));
        c=mix(c,vec3(1.,.9,.8),.18);
        ${tint?`c=vec3(${new T.Color(tint).toArray().map(v=>v.toFixed(3)).join(',')})*(.8+.4*a);`:''}
        ${masked?`vec2 q=v*2.-1.;
        float mask=(1.-smoothstep(.6,1.,abs(q.x)))*(1.-smoothstep(.6,1.,abs(q.y)));`:
        'float mask=smoothstep(0.,.12,v.y)*(1.-smoothstep(.8,1.,v.y));'}
        float age=tm-wave.w,front=abs(wp.z-wave.z)-age*7.5;
        float flare=age>0.&&age<6.?exp(-front*front*.1)*(1.-smoothstep(2.5,6.,age)):0.;
        float drift=smoothstep(.3,.72,texture2D(pigment,p*.13+vec2(-t*.3,t*.2)).g);
        gl_FragColor=vec4(c,(web+.5*fine)*mask*(.2+.8*drift)*strength*(1.+1.6*bloom+2.2*flare));
      }`})
}

/** Grazing light up (or down) a surface from a hidden strip. */
export function graze(w:World,tint:string,power:{value:number}|number=1,falloff=2.2){
  const strength=typeof power==='object'?power:{value:power}
  return new T.ShaderMaterial({...additive,side:T.DoubleSide,uniforms:{tint:col(tint),power:strength,bloom:w.resonance.bloom},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform vec3 tint;uniform float power,bloom;
      void main(){
        float a=pow(1.-v.y,${falloff.toFixed(2)})*smoothstep(0.,.03,v.x)*(1.-smoothstep(.97,1.,v.x));
        gl_FragColor=vec4(tint,a*power*(1.+.6*bloom));
      }`})
}
/** A vertical plane lit by `graze`; v=0 is the bright edge at height `y`. */
export function grazePlane(w:World,m:T.Material,x:number,y:number,z:number,length:number,height:number,yaw=0,down=false){
  const g=new T.PlaneGeometry(length,height)
  g.translate(0,height/2,0)
  if(down)g.rotateZ(Math.PI)
  const mesh=w.mesh(g,m,x,y,z)
  mesh.rotation.y=yaw;mesh.castShadow=false
  return mesh
}
