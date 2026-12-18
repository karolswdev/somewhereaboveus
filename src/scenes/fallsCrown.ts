import * as T from 'three'
import type {World} from '../world'
import {pigmentMap} from '../materials/pigment'
import {kit,gateCut} from '../materials/crown'
import {vault} from '../materials/surfaces'

// Light, vapour and stone shared by the Crown pass over the bathhouses
// and the three waterfall landscapes. Every piece listens for Dream
// Resonance through the world's own `bloom` and `wave`.
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending} as const
const col=(c:string)=>({value:new T.Color(c)})

export type Stone={
  rough?:number,metal?:number,
  /** Self light in the casting's own hue, and how much more at grazing angles. */
  glow?:number,rim?:number,
  /** Hue of the answer to Dream Resonance. */
  flare?:string,gain?:number,
  /** `wave`: a front crosses the stone from where the note was sung.
   *  `rise`: the note climbs each casting from foot to finial. */
  mode?:'wave'|'rise',speed?:number
}
const stones=new WeakMap<World,Map<string,T.MeshStandardMaterial>>()
/** Vertex-coloured stone for the kit castings; hue per instance. */
export function masonry(w:World,o:Stone={}){
  const key=JSON.stringify(o)
  let cache=stones.get(w)
  if(!cache)stones.set(w,cache=new Map())
  let m=cache.get(key)
  if(m)return m
  const {glow=.1,rim=.2,gain=1,mode='wave',speed=8}=o
  m=new T.MeshStandardMaterial({vertexColors:true,roughness:o.rough??.74,metalness:o.metal??0,side:T.DoubleSide})
  const flare=col(o.flare??'#ffd9a8')
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{crownTm:w.u.tm,crownBloom:w.resonance.bloom,crownWave:w.resonance.wave,crownFlare:flare})
    shader.vertexShader='varying vec3 crownP;varying float crownH;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 crownW=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        crownW=instanceMatrix*crownW;
      #endif
      crownP=(modelMatrix*crownW).xyz;crownH=position.y;`)
    shader.fragmentShader='uniform float crownTm,crownBloom;uniform vec4 crownWave;uniform vec3 crownFlare;varying vec3 crownP;varying float crownH;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
      float crownRim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.4);
      outgoingLight+=diffuseColor.rgb*(${glow.toFixed(3)}+${rim.toFixed(3)}*crownRim);
      ${mode==='rise'?`
      float crownChime=crownBloom*smoothstep(.12,1.,crownH)*(.55+.45*sin(crownTm*4.2-crownP.x*.8-crownH*8.));
      outgoingLight+=crownFlare*crownChime*${gain.toFixed(3)};`:`
      float crownAge=crownTm-crownWave.w;
      float crownFront=length(crownP-crownWave.xyz)-crownAge*${speed.toFixed(2)};
      float crownHit=crownAge>0.&&crownAge<8.?exp(-crownFront*crownFront*.14)*(1.-smoothstep(4.,8.,crownAge)):0.;
      outgoingLight+=(crownFlare*.55+diffuseColor.rgb*.9)*(crownHit+.22*crownBloom)*${gain.toFixed(3)};`}
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=>'crown-stone'+key
  cache.set(key,gateCut(w,m))
  return m
}

/** Lit panes for the window castings: a warm flicker that flares with the note. */
export function lamp(w:World,tint:string,base=1.2,flare=2.2){
  return new T.ShaderMaterial({side:T.DoubleSide,
    uniforms:{tm:w.u.tm,bloom:w.resonance.bloom,tint:col(tint),base:{value:base},flare:{value:flare}},
    vertexShader:`varying vec2 v;varying float seed;
      void main(){v=uv;vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        vec4 q=modelMatrix*p;seed=fract(dot(floor(q.xyz*1.7),vec3(.37,.61,.23)));
        gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader:`varying vec2 v;varying float seed;uniform float tm,bloom,base,flare;uniform vec3 tint;
      void main(){
        float flick=.84+.16*sin(tm*(1.1+seed*2.3)+seed*40.);
        gl_FragColor=vec4(tint*(base+flare*bloom)*flick*(.62+.38*sin(3.14159*v.y)),1.);
      }`})
}

const sheet=new T.PlaneGeometry(1,1,1,6)
/** A rising veil of steam or sunlit spray. It turns to face the visitor
 * about the vertical, so one sheet reads as a volume. `y` is its foot. */
export function veil(w:World,x:number,y:number,z:number,width:number,height:number,tint='#ffe9d6',strength=.3,rise=1,answer=1){
  const m=new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,pigment:{value:pigmentMap},tint:col(tint),strength:{value:strength},bloom:w.resonance.bloom},
    vertexShader:`uniform float tm;varying vec2 v;varying vec3 wp;varying float seed;
      void main(){v=uv;
        vec3 c=modelMatrix[3].xyz;
        vec2 to=normalize(cameraPosition.xz-c.xz+1e-4);
        vec3 right=vec3(to.y,0.,-to.x);
        float sx=length(modelMatrix[0].xyz),sy=length(modelMatrix[1].xyz);
        seed=fract(c.x*.37+c.z*.71);
        float sway=.07*sin(tm*.23+seed*20.+uv.y*2.4)*uv.y;
        wp=c+right*(position.x+sway)*sx+vec3(0.,position.y*sy,0.);
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader:`varying vec2 v;varying vec3 wp;varying float seed;
      uniform float tm,strength,bloom;uniform vec3 tint;uniform sampler2D pigment;
      void main(){
        float t=tm*${(.03*rise).toFixed(4)};
        float n=texture2D(pigment,vec2(v.x*.42+seed,v.y*.3-t+seed*3.)).r;
        float m=texture2D(pigment,vec2(v.x*.9-n*.35+seed*5.,v.y*.7-t*1.9)).g;
        float body=smoothstep(.36,.8,n*.62+m*.5);
        float side=1.-pow(abs(v.x*2.-1.),2.2);
        float fade=smoothstep(0.,.16,v.y)*pow(1.-v.y,1.25)*side;
        float a=body*fade*strength*(1.+${answer.toFixed(2)}*bloom)*smoothstep(.6,3.4,distance(wp,cameraPosition));
        gl_FragColor=vec4(tint,a);
      }`})
  const mesh=w.mesh(sheet,m,x,y+height/2,z)
  mesh.scale.set(width,height,1)
  mesh.userData.live=true;mesh.frustumCulled=false;mesh.castShadow=false
  return mesh
}

/** Turquoise filigree and widening rings on a water surface. A sung note
 * sends its own bright ring out across the pool from where it was sung. */
export function ripples(w:World,x:number,y:number,z:number,width:number,depth:number,tint:string,strength:number,
  sources:[number,number,number?][]=[],song=1.6){
  const src=[0,1,2].map(i=>new T.Vector3(sources[i]?.[0]??0,sources[i]?.[1]??0,sources[i]?(sources[i][2]??1):0))
  const m=new T.ShaderMaterial({...additive,
    uniforms:{tm:w.u.tm,pigment:{value:pigmentMap},tint:col(tint),strength:{value:strength},wave:w.resonance.wave,src:{value:src}},
    vertexShader:`varying vec2 v;varying vec3 wp;
      void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec2 v;varying vec3 wp;
      uniform float tm,strength;uniform vec3 tint;uniform vec4 wave;uniform vec3 src[3];uniform sampler2D pigment;
      void main(){
        vec2 p=wp.xz;float t=tm*.02;
        float a=texture2D(pigment,p*.11+vec2(t,t*.6)).r,b=texture2D(pigment,p*.17-vec2(t*.8,-t*.5)).g;
        float web=pow(clamp(1.-abs(a-b)*5.,0.,1.),4.);
        float glint=pow(clamp(1.-abs(texture2D(pigment,p*.5+vec2(-t*2.,t)).r-b)*6.,0.,1.),9.);
        float rings=0.;
        for(int i=0;i<3;i++){float d=length(p-src[i].xy);rings+=src[i].z*pow(.5+.5*sin(d*5.5-tm*2.6),3.)*exp(-d*.36);}
        float age=tm-wave.w,d=length(p-wave.xz)-age*4.2;
        float sung=age>0.&&age<7.?(exp(-d*d*1.6)+.6*exp(-(d+1.3)*(d+1.3)*2.2)+.35*exp(-(d+2.5)*(d+2.5)*2.6))*(1.-smoothstep(3.5,7.,age)):0.;
        vec2 q=v*2.-1.;
        float mask=(1.-smoothstep(.78,1.,abs(q.x)))*(1.-smoothstep(.78,1.,abs(q.y)));
        vec3 c=tint*(web*.55+glint*.8+rings*.6)+vec3(1.,.93,.8)*sung*${song.toFixed(2)};
        gl_FragColor=vec4(c,mask*strength);
      }`})
  const mesh=w.mesh(new T.PlaneGeometry(width,depth).rotateX(-Math.PI/2),m,x,y,z)
  mesh.userData.live=true;mesh.castShadow=false
  return mesh
}

/** Bright wandering nets of light thrown up from moving water. Lay it on
 * any plane or sleeve; the net lives in world space and swells with a note. */
export function waterLight(w:World,tint:string,strength=.4,scale=.5,speed=1){
  return new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,tint:col(tint),strength:{value:strength},bloom:w.resonance.bloom,openings:w.openings,axes:w.axes},
    vertexShader:`varying vec3 wp;varying vec2 v;varying vec3 N;
      void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;N=abs(normalize(mat3(modelMatrix)*normal));
        gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp,N;varying vec2 v;uniform float tm,strength,bloom;uniform vec3 tint;
      ${vault}
      float net(vec2 uv,float time){
        vec2 p=mod(uv*6.2831853,6.2831853)-250.,i=p;
        float c=1.;
        for(int n=0;n<4;n++){
          float t=time*(1.-3.5/float(n+1));
          i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));
          c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005)));
        }
        c=1.17-pow(c/4.,1.4);
        return pow(abs(c),8.);
      }
      void main(){
        if(inVault(wp))discard;
        vec2 p=(N.y>.7?wp.xz:N.x>.7?wp.zy:wp.xy)*${scale.toFixed(3)};
        float t=tm*${(speed*.42).toFixed(3)};
        float a=net(p*.21,t)+.45*net(p*.37+3.1,t*1.3+2.);
        vec2 q=v*2.-1.;
        float mask=(1.-smoothstep(.5,1.,abs(q.x)))*(1.-smoothstep(.45,1.,abs(q.y)));
        float fade=smoothstep(.5,2.5,distance(wp,cameraPosition));
        gl_FragColor=vec4(tint,min(a,1.6)*mask*fade*strength*(1.+1.5*bloom));
      }`})
}

/** Cloud sky seen far up a skylight well: cyan overhead, rose toward the rim. */
export function skyWell(w:World){
  return new T.ShaderMaterial({uniforms:{tm:w.u.tm,pigment:{value:pigmentMap},bloom:w.resonance.bloom},side:T.DoubleSide,
    vertexShader:`varying vec3 wp;varying vec2 v;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp;varying vec2 v;uniform float tm,bloom;uniform sampler2D pigment;
      void main(){
        // The clouds sit far above the pane and slide against its rim.
        vec3 rd=normalize(wp-cameraPosition);
        vec2 p=wp.xz+rd.xz/max(.3,rd.y)*11.;
        float t=tm*.004;
        float a=texture2D(pigment,p*.021+vec2(t,t*.3)).r;
        float b=texture2D(pigment,p*.047+vec2(-t*.6,t)+a*.2).g;
        float cloud=smoothstep(.46,.7,a*.65+b*.45);
        float rim=length(v-.5)*2.;
        vec3 sky=mix(vec3(.08,.62,1.),vec3(1.,.42,.66),smoothstep(.1,1.05,rim*.85+.6*(b-.5)+.5*length(rd.xz)));
        vec3 c=mix(sky,vec3(1.,.93,.9),cloud*.7);
        c=mix(c,vec3(1.,.74,.6),bloom*.5)*(1.1+.55*bloom);
        gl_FragColor=vec4(c*(1.-.3*smoothstep(.82,1.,rim)),1.);
      }`})
}

/** Concentric radiance spreading across a polished floor from a point. */
export function floorPulse(w:World,y:number,size:number,petals:number,halo=0){
  const u={tm:w.u.tm,born:{value:-100},centre:{value:new T.Vector2()},power:{value:0},bloom:w.resonance.bloom}
  const m=new T.ShaderMaterial({...additive,uniforms:u,
    vertexShader:`varying vec3 wp;varying vec2 v;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp;varying vec2 v;uniform float tm,born,power,bloom;uniform vec2 centre;
      void main(){
        vec2 p=wp.xz-centre;
        float d=length(p),age=tm-born;
        if(age<0.||age>9.){discard;}
        float front=age*2.7;
        float ring=0.;
        for(int i=0;i<4;i++){float k=d-front+float(i)*1.25;ring+=exp(-k*k*(5.-float(i)))*(1.-float(i)*.22);}
        float spokes=.62+.38*cos(atan(p.x,p.y)*${petals.toFixed(1)});
        float hush=exp(-d*d*.09)*bloom;
        // A standing ring of gold holds at the given radius while the note lasts.
        float crown=${halo>0?`bloom*(exp(-pow(d-${halo.toFixed(2)},2.)*1.5)*1.1+exp(-pow(d-${halo.toFixed(2)},2.)*.3)*.32)*step(${(halo-.9).toFixed(2)},d)`:'0.'};
        float life=(1.-smoothstep(4.5,9.,age))*smoothstep(0.,.5,age);
        float reach=1.-smoothstep(.55,1.,length(v-.5)*2.);
        vec3 c=mix(vec3(1.,.74,.3),vec3(.82,.56,1.),smoothstep(2.,10.,d));
        gl_FragColor=vec4(mix(c,vec3(1.,.8,.42),min(1.,crown)),(ring*spokes*life+.42*hush*spokes+crown*(.8+.2*spokes))*power*reach);
      }`})
  const mesh=w.mesh(new T.PlaneGeometry(size,size).rotateX(-Math.PI/2),m,0,y,0)
  mesh.userData.live=true;mesh.castShadow=false
  return u
}

/** A turfed barrow rises behind a rear arch that would otherwise stand
 *  alone on open ground, with splintered crags for its jambs, so the way
 *  back reads as a door cut into the land. The arch faces -z. */
export function barrow(w:World,x:number,z:number,turf:T.Material,tone:string,o:Stone|null={},height=6.3){
  const g=new T.SphereGeometry(1,48,18,0,Math.PI*2,0,Math.PI/2),p=g.attributes.position
  const base=w.floor(x,Math.min(z,w.bounds[3]))-.4
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i),l=p.getZ(i)
    // Steep where the door is cut, long and low where it runs back into the hill.
    const swell=1+.07*Math.sin(5.3*u+2.1*l)+.05*Math.sin(9.1*l-3.3*u)
    p.setXYZ(i,9.2*u*swell,height*Math.pow(v,.82)*(1+.06*Math.sin(4.2*u+1.3)),(l<0?2.3:7.5)*l*swell)
  }
  g.computeVertexNormals()
  const mound=w.mesh(g,turf,x,base,z+2.72)
  mound.castShadow=false
  if(o){
    const m=masonry(w,{rough:.92,glow:.07,rim:.3,gain:.12,...o})
    const tall=kit(w,'CragTall',m,2),broad=kit(w,'CragBroad',m,3)
    const y=(dx:number,dz:number)=>w.floor(x+dx,Math.min(z+dz,w.bounds[3]))-.35
    tall(x-3.5,y(-3.5,.75),z+.75,tone,.5,[1.05,1.08,1.5])
    tall(x+3.6,y(3.6,.8),z+.8,tone,3.4,[1.15,.94,1.6])
    broad(x-5.6,y(-5.6,.5),z+.5,tone,2.2,[1.7,.9,1.5])
    broad(x+6.1,y(6.1,.7),z+.7,tone,4.6,[1.9,.75,1.6])
    broad(x+.6,base+height*.93,z+3.2,tone,1.1,[1.5,.6,1.3])
  }
  // Nobody walks into the hill: the turf begins just behind the frame.
  w.solid(x,z+1.25,19,1.1)
  w.round(x-3.5,z+.6,1.2);w.round(x+3.6,z+.6,1.25)
}
