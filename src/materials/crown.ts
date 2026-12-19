import * as T from 'three'
import {casting} from './castings'
import type {World,Pt} from '../world'
import {pigmentMap} from './pigment'
import {vault,gateCut} from './surfaces'
export {gateCut}

// The Crown kits: Blender castings shared by the original realms. Each
// carries baked relief in its point colours and takes its hue per instance.
const kits=await Promise.all((['skymall_crown','crown_interiors','crown_ceremony','crown_exteriors','crown_gardens','crown_grove'] as const).map(casting))
const castings=new Map<string,T.BufferGeometry>()
for(const {scene} of kits)scene.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const g=o.geometry as T.BufferGeometry
  g.userData.shared=true
  castings.set(o.name,g)
})
export function crown(name:string){
  const g=castings.get(name)
  if(!g)throw new Error('Missing Crown casting · '+name)
  return g
}

type Finish={rough?:number,metal?:number,glow?:number,tint?:string}
const finishes=new WeakMap<World,Map<string,T.MeshStandardMaterial>>()
/** Shared vertex-coloured material for one finish. Hue comes per instance. */
export function finish(w:World,name:string,{rough=.62,metal=0,glow=0,tint='#ffffff'}:Finish={}){
  let cache=finishes.get(w)
  if(!cache)finishes.set(w,cache=new Map())
  const key=name+rough+metal+glow+tint
  let m=cache.get(key)
  if(!m){
    m=new T.MeshStandardMaterial({color:tint,vertexColors:true,roughness:rough,metalness:metal,side:T.DoubleSide})
    if(glow){
      // Self-light in the casting's own hue, so brass never falls to black
      // where no lamp reaches it and velvet keeps a little warmth.
      m.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          float crownRim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.4);
          outgoingLight+=diffuseColor.rgb*(${glow.toFixed(3)}+${(glow*1.7).toFixed(3)}*crownRim);
          #include <opaque_fragment>`)
      }
      m.customProgramCacheKey=()=>'crown-glow'+glow
    }
    cache.set(key,gateCut(w,m))
  }
  return m
}
export const travertine=(w:World)=>finish(w,'travertine',{rough:.7,glow:.035})
export const gilt=(w:World,tint='#ffffff')=>finish(w,'gilt',{rough:.3,metal:.5,glow:.3,tint})
export const brassTone='#e2ad66'

export type Scale=number|Pt
/** One instanced draw for every copy of a casting. Returns a placer. */
export function kit(w:World,name:string,material:T.Material,capacity:number,shadows=true){
  const mesh=new T.InstancedMesh(crown(name),material,capacity)
  mesh.count=0;mesh.name=name
  mesh.castShadow=shadows&&!material.transparent;mesh.receiveShadow=!material.transparent
  mesh.frustumCulled=false
  w.scene.add(mesh)
  const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),c=new T.Color()
  const add=(x:number,y:number,z:number,color:string|T.Color='#ffffff',yaw=0,scale:Scale=1,pitch=0,roll=0)=>{
    if(mesh.count>=capacity)throw new Error('Crown kit '+name+' is full')
    const i=mesh.count++
    if(typeof scale==='number')s.setScalar(scale);else s.set(...scale)
    mesh.setMatrixAt(i,m.compose(p.set(x,y,z),q.setFromEuler(e.set(pitch,yaw,roll,'YXZ')),s))
    mesh.setColorAt(i,c.set(color))
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    return i
  }
  return Object.assign(add,{mesh})
}
/** A single casting as an ordinary mesh, for pieces that move. */
export function cast(w:World,name:string,material:T.Material,x=0,y=0,z=0,scale:Scale=1){
  const mesh=new T.Mesh(crown(name),material)
  mesh.position.set(x,y,z)
  if(typeof scale==='number')mesh.scale.setScalar(scale);else mesh.scale.set(...scale)
  w.scene.add(mesh)
  return mesh
}

const col=(c:string)=>({value:new T.Color(c)})
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending} as const

export type Motes={
  count:number,centre:Pt,size:Pt,tint:string,tint2?:string,
  /** Metres per second upward; negative values fall. */
  rise?:number,sway?:number,pixels?:number,energy?:{value:number}|number,
  /** Light cone [x,z,topY,topRadius,bottomRadius]: motes inside it catch the beam. */
  cone?:[number,number,number,number,number],
  /** How strongly Dream Resonance flares the field. */
  answer?:number
}
/** Slow luminous dust on the GPU. Dream Resonance sends a spherical front
 * through the field: each mote flares as the front passes it. */
export function motes(w:World,o:Motes){
  const seeds=new Float32Array(o.count*3),phase=new Float32Array(o.count)
  for(let i=0;i<o.count;i++){
    seeds[i*3]=w.rand();seeds[i*3+1]=w.rand();seeds[i*3+2]=w.rand()
    phase[i]=w.rand()
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(seeds,3))
  g.setAttribute('phase',new T.BufferAttribute(phase,1))
  const energy=typeof o.energy==='object'?o.energy:{value:o.energy??1}
  const [cx,cz,top,r0,r1]=o.cone??[0,0,0,0,0]
  const m=new T.ShaderMaterial({...additive,
    uniforms:{tm:w.u.tm,energy,centre:{value:new T.Vector3(...o.centre)},size:{value:new T.Vector3(...o.size)},
      a:col(o.tint),b:col(o.tint2??o.tint),rise:{value:o.rise??.05},sway:{value:o.sway??.2},pixels:{value:o.pixels??26},
      cone:{value:new T.Vector4(cx,cz,r0,r1)},coneTop:{value:o.cone?top:-1e4},
      wave:w.resonance.wave,answer:{value:o.answer??1}},
    vertexShader:`
      attribute float phase;
      uniform float tm,energy,rise,sway,pixels,coneTop,answer;
      uniform vec3 centre,size;uniform vec4 cone,wave;
      varying float e,hue;
      void main(){
        vec3 p=position;
        p.y=fract(p.y+tm*rise*(.45+.9*phase)/size.y);
        p=centre+(p-.5)*size;
        float drift=tm*(.11+.19*phase)+phase*40.;
        p.x+=sway*sin(drift+p.y*.7);
        p.z+=sway*cos(drift*.83+p.x*.4);
        vec4 q=modelViewMatrix*vec4(p,1.);
        float d=-q.z;
        float edge=smoothstep(0.,.08,fract(position.y+tm*rise*(.45+.9*phase)/size.y));
        edge*=1.-smoothstep(.9,1.,fract(position.y+tm*rise*(.45+.9*phase)/size.y));
        float lit=.42+.58*sin(tm*(.6+phase)+phase*90.);
        float beam=0.;
        if(coneTop>-1e3){
          float h=clamp((coneTop-p.y)/coneTop,0.,1.);
          float r=length(p.xz-cone.xy)/mix(cone.z,cone.w,h);
          beam=(1.-smoothstep(.55,1.05,r))*step(p.y,coneTop);
        }
        float age=tm-wave.w;
        float front=length(p-wave.xyz)-age*6.5;
        float flare=age>0.&&age<7.?exp(-front*front*.22)*(1.-smoothstep(3.,7.,age)):0.;
        e=energy*edge*(.34+.66*lit)*(1.+2.6*beam+answer*2.4*flare)*smoothstep(.25,1.6,d);
        hue=clamp(phase*1.3-.15+.5*beam,0.,1.);
        gl_PointSize=clamp(pixels*(.45+phase)*(1.+.7*beam+answer*.9*flare)/max(1.,d),1.,13.);
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`
      uniform vec3 a,b;varying float e,hue;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(mix(a,b,hue),e*(exp(-r*r*8.)+.3*exp(-r*r*2.6))*step(r,1.));
      }`})
  const points=new T.Points(g,m)
  points.frustumCulled=false;points.name='Motes'
  w.scene.add(points)
  return {points,energy}
}

/** A descending cone of light with dust travelling down it. `unfurl` draws
 * it from the source toward the floor; `power` is its overall strength. */
export function lightCone(w:World,x:number,z:number,top:number,bottom:number,rTop:number,rBottom:number,
  high:string,low:string,power:{value:number}|number,unfurl:{value:number}={value:1},rising=false){
  const h=top-bottom
  const strength=typeof power==='object'?power:{value:power}
  const m=new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,pigment:{value:pigmentMap},high:col(high),low:col(low),power:strength,unfurl},
    vertexShader:`varying vec3 wp,N;varying vec2 v;
      void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;N=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp,N;varying vec2 v;
      uniform float tm,power,unfurl;uniform vec3 high,low;uniform sampler2D pigment;
      void main(){
        vec3 eye=cameraPosition-wp;
        float facing=abs(dot(normalize(N),normalize(eye)));
        float a=pow(facing,1.7)*(.3+.7*facing);
        float turn=atan(N.x,N.z)*.159;
        float rays=texture2D(pigment,vec2(turn*2.3+tm*.004,.37)).r+.5*texture2D(pigment,vec2(turn*5.1-tm*.006,.71)).g;
        float dust=texture2D(pigment,vec2(turn*1.4,v.y*.6${rising?'-':'+'}tm*.021)).g;
        a*=pow(max(0.,rays+.22),1.7)*(.72+.6*dust);
        float reach=${rising?'v.y':'1.-v.y'};
        a*=1.-smoothstep(unfurl*1.2-.2,unfurl*1.2,reach);
        a*=smoothstep(0.,.07,v.y)*(.42+.58*v.y)*(1.-smoothstep(.97,1.,v.y));
        a*=smoothstep(.3,2.2,length(eye));
        gl_FragColor=vec4(mix(low,high,smoothstep(.02,.5,v.y)),a*power);
      }`})
  m.forceSinglePass=true
  const mesh=w.mesh(new T.CylinderGeometry(rTop,rBottom,h,56,1,true),m,x,bottom+h/2,z)
  mesh.userData.live=true
  return {mesh,power:strength,unfurl}
}

/** Travelling caustic light for walls, soffits and piers beside water.
 * Lay the returned material on any plane; the pattern lives in world space. */
export function caustic(w:World,tint:string,strength=.5,scale=.34,speed=1){
  return new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,pigment:{value:pigmentMap},tint:col(tint),strength:{value:strength},bloom:w.resonance.bloom,openings:w.openings,axes:w.axes},
    vertexShader:`varying vec3 wp;varying vec2 v;varying vec3 N;
      void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;N=abs(normalize(mat3(modelMatrix)*normal));
        gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp,N;varying vec2 v;
      uniform float tm,strength,bloom;uniform vec3 tint;uniform sampler2D pigment;
      ${vault}
      void main(){
        if(inVault(wp))discard;
        vec2 p=(N.y>.7?wp.xz:N.x>.7?wp.zy:wp.xy)*${scale.toFixed(3)};
        float t=tm*${(speed*.021).toFixed(4)};
        vec2 warp=texture2D(pigment,p*.6+vec2(t,-t*.7)).ra-.5;
        float a=texture2D(pigment,p+warp*.21+vec2(t*.9,t*.4)).r;
        float b=texture2D(pigment,p*1.37-warp*.17+vec2(-t*.6,t*1.1)).g;
        float web=pow(clamp(1.-abs(a-b)*5.2,0.,1.),5.);
        float fine=pow(clamp(1.-abs(texture2D(pigment,p*2.9+warp*.3-t).r-a)*4.,0.,1.),7.);
        vec2 q=v*2.-1.;
        float mask=(1.-smoothstep(.55,1.,abs(q.x)))*(1.-smoothstep(.5,1.,abs(q.y)));
        gl_FragColor=vec4(tint,(web+.5*fine)*mask*strength*(1.+1.4*bloom));
      }`})
}
export function causticPanel(w:World,m:T.Material,x:number,y:number,z:number,width:number,height:number,yaw=0,pitch=0){
  const mesh=w.mesh(new T.PlaneGeometry(width,height),m,x,y,z)
  mesh.rotation.order='YXZ';mesh.rotation.set(pitch,yaw,0)
  mesh.castShadow=false
  return mesh
}

/** Soft upright curtain of light between two points on the floor plan. */
export function lightCurtain(w:World,a:Pt,b:Pt,height:number,tint:string,tint2:string,strength:{value:number}|number,flow=1){
  const power=typeof strength==='object'?strength:{value:strength}
  const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz)
  const m=new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,pigment:{value:pigmentMap},a:col(tint),b:col(tint2),power,bloom:w.resonance.bloom},
    vertexShader:`varying vec2 v;varying vec3 wp;uniform float tm;
      void main(){v=uv;vec3 p=position;
        p.z+=.22*sin(p.x*.9+tm*.31*${flow.toFixed(2)}+p.y*.35)*uv.y;
        vec4 q=modelMatrix*vec4(p,1.);wp=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:`varying vec2 v;varying vec3 wp;
      uniform float tm,power,bloom;uniform vec3 a,b;uniform sampler2D pigment;
      void main(){
        float t=tm*.011*${flow.toFixed(2)};
        float folds=texture2D(pigment,vec2(v.x*${(len*.09).toFixed(3)}+t,.3+v.y*.05)).r;
        float fine=texture2D(pigment,vec2(v.x*${(len*.31).toFixed(3)}-t*1.7,v.y*.22+t)).g;
        float band=pow(max(0.,folds+.25),2.2)*(.55+.9*fine);
        float fade=smoothstep(0.,.1,v.y)*pow(1.-v.y,1.35)*smoothstep(0.,.08,v.x)*(1.-smoothstep(.92,1.,v.x));
        float alpha=band*fade*power*(1.+1.6*bloom)*smoothstep(.4,2.6,distance(wp,cameraPosition));
        gl_FragColor=vec4(mix(a,b,v.y+.25*fine),alpha);
      }`})
  const mesh=w.mesh(new T.PlaneGeometry(len,height,48,1),m,(a[0]+b[0])/2,a[1]+height/2,(a[2]+b[2])/2)
  mesh.rotation.y=-Math.atan2(dz,dx)
  mesh.userData.live=true;mesh.castShadow=false
  return {mesh,power}
}

/** Night glass: a sliver of the firmament seen through the ceiling. */
export function starGlass(w:World,tint='#141a44',facing:'up'|'x'|'z'='up'){
  // A pane in a wall looks out, not up: the stars lie behind it along the
  // wall's own axis, and the sky pales a little toward the sill.
  const sky=facing==='up'?'wp.xz+rd.xz/max(.2,rd.y)*9.':facing==='z'?'wp.xy+rd.xy/max(.2,abs(rd.z))*9.':'wp.zy+rd.zy/max(.2,abs(rd.x))*9.'
  const dusk=facing==='up'?'':'c+=vec3(.05,.035,.11)*exp(-max(0.,p.y-4.)*.45);'
  return new T.ShaderMaterial({uniforms:{tm:w.u.tm,tint:col(tint)},
    vertexShader:`varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp;uniform float tm;uniform vec3 tint;
      float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){
        // Parallax: the stars sit far behind the pane.
        vec3 rd=normalize(wp-cameraPosition);
        vec2 p=${sky};
        vec3 c=tint*(.55+.45*sin(p.x*.21+p.y*.17));
        ${dusk}
        for(int k=0;k<2;k++){
          vec2 g=p*(k==0?2.3:5.1),cell=floor(g),f=fract(g)-.5;
          float h=hash(cell+float(k)*17.);
          vec2 o=vec2(hash(cell+3.1),hash(cell+7.7))-.5;
          float star=exp(-dot(f-o*.7,f-o*.7)*(k==0?150.:330.))*step(.74,h);
          c+=mix(vec3(.7,.8,1.4),vec3(1.4,1.1,.8),hash(cell+1.3))*star*(1.1+.9*sin(tm*(.7+2.*h)+h*40.));
        }
        gl_FragColor=vec4(c,1.);
      }`})
}
