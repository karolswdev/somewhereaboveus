import * as T from 'three'
import { vert,projection,type Surfaces } from './surfaces'
import { pigmentMap } from './pigment'

const color=(c:string)=>({value:new T.Color(c)})
const transparent={transparent:true,side:T.DoubleSide,depthWrite:false}
export function lightSheet(s:Surfaces,tint:string,opacity:number,mode:'glow'|'beam'){
  return new T.ShaderMaterial({...transparent,side:mode==='beam'?T.FrontSide:T.DoubleSide,
    uniforms:{tm:s.u.tm,col:color(tint),strength:{value:opacity},pigment:{value:pigmentMap}},
    blending:T.AdditiveBlending,vertexShader:`varying vec3 wp,N; varying vec2 v;
      void main(){
        v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;
        N=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`varying vec2 v;varying vec3 wp,N;uniform float tm,strength;uniform vec3 col;uniform sampler2D pigment;
    void main(){
      ${mode==='glow'?`
        vec2 p=v*2.-1.;float r=dot(p,p);
        float a=(exp(-r*6.)*.53+exp(-r*28.)*.47)*(1.-smoothstep(.76,1.,r));`:`
        float fresnel=pow(abs(dot(normalize(N),normalize(cameraPosition-wp))),2.5);
        float dust=texture2D(pigment,vec2(wp.x+wp.z,wp.y)*vec2(.13,.016)+tm*.009).r;
        float a=fresnel*smoothstep(0.,.17,v.y)*(.24+.87*v.y)*(.98+.25*dust);
        `}
      gl_FragColor=vec4(col,a*strength*smoothstep(.08,1.3,distance(wp,cameraPosition)));
    }`})
}

export type Flow='natural'|'sluice'|'pipe'|'slide'|'silver'|'weir'

/** Impact segments are shared by all surfaces on the same level. Coordinates
 * are world-space so caustics continue across adjoining water meshes. */
export const footwaves=/* glsl */`
  uniform vec4 footsteps[10];
  uniform float lastStep;
  uniform vec4 song;
  vec3 footWake(vec2 p){
    vec3 outflow=vec3(0.);
    float elapsed=tm-song.z;
    if(song.w>0.&&elapsed>=0.&&elapsed<5.){
      vec2 d=p-song.xy;
      float r=length(d),a=r-.23-2.37*elapsed;
      float fade=1.-smoothstep(.85,5.,elapsed);
      float crest=exp(-19.*a*a)+.34*exp(-44.*(a+.48)*(a+.48));
      outflow.z+=crest*fade*.53;
      outflow.xy+=d/max(.01,r)*crest*fade*sin(a*13.)*.6;
    }
    if(tm-lastStep>3.1)return outflow;
    for(int i=0;i<10;i++){
      vec4 f=footsteps[i];
      float age=tm-f.z;
      if(age<0.||age>3.1||f.w==0.)continue;
      vec2 dp=p-f.xy;
      float r=length(dp);
      float a=r-.09-age*(1.45+.23*f.w);
      if(a>.24||a< -1.35)continue;
      float fade=f.w*(1.-smoothstep(.15,3.1,age))*smoothstep(-1.35,-.32,a)*(1.-smoothstep(.0,.24,a));
      float current=sin(p.x*4.3+p.y*2.7+tm*1.6)+.48*cos(p.y*8.-tm*2.4);
      float phase=a*19.+.38*current;
      fade*=.75+.17*current;
      float crest=cos(phase);
      outflow.xy+=dp/max(.05,r)*sin(phase)*fade*.46;
      outflow.z+=fade*(.013+pow(max(0.,crest),4.)*.155);
    }
    return outflow;
  }`
export class Wakes {
  immersion?:{bodies:{value:T.Vector4[]},rings:{value:T.Vector4[]}}
  immerse(){
    const buffer=(n:number)=>({value:Array.from({length:n},()=>new T.Vector4(0,0,-10,0))})
    this.immersion={bodies:buffer(4),rings:buffer(16)}
  }
  private cursor=0
  step(x:number,z:number,t:number,strength:number){
    this.uniforms.footsteps.value[this.cursor].set(x,z,t,strength)
    this.cursor=(this.cursor+1)%10
    this.uniforms.lastStep.value=t
  }
  uniforms={
    song:{value:new T.Vector4(0,0,-10,0)},lastStep:{value:-10},footsteps:{value:Array.from({length:10},()=>new T.Vector4())},
    count:{value:0},
    sources:{value:Array.from({length:12},()=>new T.Vector4())},
    tangents:{value:Array.from({length:12},()=>new T.Vector3())}
  }
  add(x:number,y:number,z:number,radius:number,span:number,yaw:number,energy:number){
    const u=this.uniforms,i=u.count.value
    if(i===u.sources.value.length)throw Error('Water impact budget exceeded')
    u.sources.value[i].set(x,z,y,radius)
    u.tangents.value[i].set(span*Math.cos(yaw),-span*Math.sin(yaw),energy)
    u.count.value++
  }
}

export function water(s:Surfaces,tint:string,wakes:Wakes){
  return new T.ShaderMaterial({uniforms:{...s.u,...wakes.uniforms,...wakes.immersion,col:color(tint),pigment:{value:pigmentMap}},
    side:T.DoubleSide,vertexShader:vert,
    fragmentShader:`varying vec3 wp;uniform vec3 col;uniform float tm;uniform sampler2D pigment;
    ${wakes.immersion?'uniform vec4 bodies[4],rings[16];':''}
    uniform int count;
    uniform vec4 sources[12];
    uniform vec3 tangents[12];
    ${footwaves}
    ${projection}
    void main(){
      vec2 p=wp.xz*vec2(1.7,3.8);
      float t=tm*.48;
      vec4 flow=texture2D(pigment,(p+vec2(t,-t))*.095);
      vec4 crossFlow=texture2D(pigment,(p.yx*1.73-t)*.093+flow.r*.019);
      vec2 wave=(flow.ra-.5)*1.16+.48*(crossFlow.rg-.5);
      vec3 foot=footWake(wp.xz);
      wave+=foot.xy;
      ${wakes.immersion?`
      float collar=0.;
      if(abs(wp.y+.147)<.01){
        for(int i=0;i<4;i++){
          vec4 b=bodies[i];
          vec2 offset=wp.xz-b.xy;
          if(dot(offset,offset)>25.)continue;
          float d=length(offset*vec2(1.,1.16));
          float edge=d-b.z-.027-.055*b.w+.067*(flow.g-.5)+.043*(crossFlow.r-.5);
          float froth=1.-smoothstep(.004,.069+.045*b.w,abs(edge));
          float lace=.49+.94*flow.g+.53*(crossFlow.a-.5);
          collar+=b.w*lace*(froth+.24*exp(-abs(edge)*7.));
          for(int k=0;k<4;k++){
            vec4 source=rings[i*4+k];
            float age=tm-source.z;
            if(age<0.||age>3.1||source.w<.01)continue;
            vec2 v=wp.xz-source.xy;
            float radius=length(v);
            float front=radius-.21-age*1.16+.084*(crossFlow.r-.5);
            if(front>.26||front<-.61)continue;
            float falloff=source.w*(1.-smoothstep(.0,3.1,age))*smoothstep(-.61,-.04,front)*(1.-smoothstep(.02,.26,front));
            wave+=v/max(radius,.01)*.64*sin(front*21.)*falloff;
            foot.z+=.44*pow(max(0.,cos(front*21.)),4.)*falloff;
          }
        }
      }`:''}
      float sr=0.,breaking=0.,droplets=0.;
      for(int i=0;i<12;i++){
        if(i>=count)break;
        vec4 src=sources[i];
        if(abs(wp.y-src.z)>.19)continue;
        vec3 line=tangents[i];
        vec2 delta=wp.xz-src.xy;
        delta-=line.xy*clamp(dot(delta,line.xy)/max(dot(line.xy,line.xy),.0001),-1.,1.);
        float d=length(delta);
        if(d>src.w*4.)continue;
        vec2 radial=delta/(d+.001);
        float u=d/src.w;
        float phase=d*mix(19.,12.,smoothstep(.48,.83,src.w))-tm*6.9+flow.r*1.62+.9*cos(u*3.1-tm*1.4);
        // Interrupt otherwise straight fronts along broad weirs.
        phase+=sin(dot(wp.xz,vec2(4.3,3.8))+1.2*tm)*.57;
        float disturbance=line.z*(1.-smoothstep(.15,4.,u));
        float surge=sin(phase)+.42*cos(phase*1.61+crossFlow.r);
        wave+=radial*surge*disturbance*.33;
        sr=max(sr,disturbance*pow(max(0.,cos(phase)),5.)*.39);
        float churn=flow.a*.66+crossFlow.g*.76+.22*surge;
        breaking=max(breaking,(1.-smoothstep(.24,1.54,u-churn*.23))*line.z);
        droplets=max(droplets,disturbance*smoothstep(.84,1.19,churn));
      }
      float fres=pow(max(0.,1.-abs(normalize(wp-cameraPosition).y)),3.);
      float caustic=pow(1.-abs(sin(p.x*.9+wave.x*2.+t)+sin(p.y*.8+wave.y*2.-t))*.49,9.);
      vec3 refl=reflecting>.5?reflectFloor(wp,wave*vec2(.012,.035)):vec3(.28,.35,.68)*(.72+wave.y*.5);
      vec3 pool=col*(.52+.39*wave.y+.6*caustic);
      float glint=pow(smoothstep(.32,.68,wave.x+wave.y*.34),4.);
      vec3 c=mix(pool,refl,.31+.53*fres)+vec3(1.,1.43,2.1)*glint*(1.-.84*breaking);
      vec3 air=vec3(.72,.86,1.07);
      c+=air*(sr+droplets*.21+foot.z);
      c=mix(c,air*(flow.g*.51+.48),clamp(breaking*(.5+crossFlow.r*.45),0.,1.));
      ${wakes.immersion?'c=mix(c,vec3(.81,1.,1.37),min(.74,collar*.83));':''}
      gl_FragColor=vec4(c,1.);
    }`})
}

// The incoming tongue and falling ribbon share vertices at the crest.
// Distances along the vertical axis grow quadratically with flight time.
export function cascade(width:number,height:number,style:Flow,veil:boolean){
  const silver=style==='silver',pipe=style==='pipe',natural=style==='natural'
  const reach=pipe?1.87:silver?.11:style==='slide'?.59:Math.min(height*(natural?.33:.31),1.58)
  const upstream=pipe?.33:silver?.042:style==='slide'?.16:Math.min(.83,width*.31)
  const segments=Math.max(52,Math.ceil(width*16))
  const g=new T.PlaneGeometry(1,1,segments,44)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const u=g.attributes.uv.getX(i)-.5
    const f=1-g.attributes.uv.getY(i)
    const t=(f-.125)*1.32
    const fall=Math.max(0,t),phase=width*u
    const vein=Math.sin(phase*5.91+t*2)+.55*Math.cos(phase*11.74+t*4)+.32*Math.sin(phase*24.6-t*5)
    const root=Math.sin(phase*2.91)+.54*Math.sin(phase*4.77)
    const profile=natural?.094:silver?.009:.032
    const offset=profile*(.73*root+.43*vein)+Number(veil)*(.034+fall*(.11+.027*vein))
    let x=u*width*(1-(silver?.003:.079)*fall+.12*fall*fall)
    const crown=profile*(.24*vein+.26*root)
    const blend=Math.max(0,-t/.165)
    const weight=Math.max(0,1-1.42*blend)
    let y=-height*fall*fall+crown*weight*weight+.039*blend
    let z=reach*t-blend*blend*upstream+offset
    if(pipe){
      // A contracting, almost circular jet whose normal follows the trajectory.
      const a=u*Math.PI*2
      const pitch=Math.atan2(2*height*fall,reach)
      const r=width*.5*(1-.28*fall+.037*Math.sin(7*a+3*t)+.02*Math.sin(13*a-t))+(veil?.044:0)
      x=r*Math.sin(a)
      y=-height*fall*fall+Math.cos(a)*r*Math.cos(pitch)*.76
      z=t*reach-blend*blend*1.44+Math.cos(a)*r*Math.sin(pitch)*.76
    }
    const depth=(silver?.03:.084)*Math.sin(phase*8.46)*Math.max(0,(fall-.74)*4.)
    p.setXYZ(i,x,y+depth,z)
    g.attributes.uv.setY(i,t)
  }
  g.computeVertexNormals()
  return {g,reach}
}

export function stream(s:Surfaces,tint:string,style:Flow,width:number,height:number,veil:boolean){
  const silver=style==='silver', pipe=style==='pipe'
  return new T.ShaderMaterial({...transparent,forceSinglePass:true,
    uniforms:{tm:s.u.tm,col:color(tint),pigment:{value:pigmentMap},width:{value:width},
      speed:{value:Math.min(2.6,Math.sqrt(4.905/height))*(veil?1.19:.95)}},
    vertexShader:`
    varying vec3 wp,N; varying vec2 v;varying float seed;uniform float tm;
    void main(){
      v=uv;
      seed=dot(modelMatrix[3].xz,vec2(.132,.073));
      vec3 q=position;
      float flutter=smoothstep(.02,1.1,v.y)*${silver?'.009':veil?'.068':'.032'};
      q.z+=flutter*(sin(4.9*tm+v.x*31.-v.y*8.)+.68*cos(7.*tm+v.x*77.-v.y*12.));
      N=mat3(modelMatrix)*normal;
      wp=(modelMatrix*vec4(q,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
    fragmentShader:`
    varying vec3 wp,N;varying vec2 v;varying float seed;
    uniform vec3 col;uniform float tm,width,speed;uniform sampler2D pigment;
    void main(){
      float t=v.y;
      float travel=t-speed*tm;
      float along=travel+.029*sin(travel*9.+v.x*16.);
      vec2 warp=vec2(v.x*width+seed,along);
      vec4 fold=texture2D(pigment,warp*vec2(.18,.16));
      vec4 fiber=texture2D(pigment,warp*vec2(.74,.37)+fold.ra*.066);
      vec4 froth=texture2D(pigment,warp*vec2(.62,1.72)+fiber.ag*.067);
      vec4 plume=texture2D(pigment,vec2(${style==='weir'?'warp.x':'wp.x+wp.z'},wp.y)*vec2(.71,.34)+vec2(.012,tm*.42));
      float streak=fold.g*.33+fiber.g*.45+fiber.r*.22;
      float lace=smoothstep(.48,.75,streak);
      float impact=smoothstep(.61,1.,t);
      float edge=min(v.x,1.-v.x);
      float margin=clamp(.24/width,.032,.18);
      float mask=${pipe?'1.':'smoothstep(.0,margin,edge-margin*(froth.r-.42))'};
      float uneven=.094*(fold.a-.5)+.18*(plume.r-.5)+.13*(froth.g-.5);
      ${style==='weir'?`
        float tuft=.5+.5*sin(warp.x*3.4+tm*1.6+plume.a*1.6);
        float windswept=.095*tuft+.16*(froth.g-.5)+.19*(plume.r-.5);
        mask*=1.-smoothstep(.85,1.19,t+uneven+windswept);
      `:'mask*=1.-smoothstep(.86,1.066,t+uneven);'}
      mask*=smoothstep(-.165,-.026,t);
      vec3 n=normalize(N+vec3(fiber.g-.5,.32*(froth.a-.5),fiber.r-.5)*.81);
      vec3 view=normalize(cameraPosition-wp);
      float fres=pow(1.-clamp(abs(dot(n,view)),0.,1.),2.);
      float glint=pow(max(0.,dot(reflect(-view,n),normalize(vec3(-.46,.8,.68)))),17.);
      float bubbles=smoothstep(.34,.79,froth.r+impact*.22)*(.17+impact*.86);
      float lip=exp(-abs(t)*13.)*(.46+.47*streak);
      ${silver?`
        float spec=pow(smoothstep(.37,.73,.55*fold.g+.45*fiber.g),3.);
        vec3 liquid=col*(.08+.5*streak+2.42*spec+lip+bubbles*.45)+glint*.56;
        float alpha=mask*(.53+.47*streak);
      `:veil?`
        vec3 liquid=col*(.48+.65*froth.g)+vec3(.14,.21,.31)*bubbles+glint;
        float alpha=mask*smoothstep(.035,.22,t)*(.4+.37*impact)*smoothstep(.48,.76,lace*.48+froth.r*.52);
      `:`
        float threads=.49*streak+.68*lace+.18*fold.r;
        vec3 liquid=col*(.092+.78*threads+.31*bubbles+.7*lip+.24*fres)+vec3(.11,.21,.34)*bubbles+1.5*glint;
        float alpha=mask*min(.89,.39+.45*threads+bubbles*.25);
      `}
      ${style==='weir'?`
        // White, aerated strands overlap the raised lobes on wide falls.
        float toss=smoothstep(.798,1.02,t+.091*tuft+.145*(froth.r-.5));
        liquid=mix(liquid,vec3(.69,.85,1.03)*(.39+plume.g),toss);
        alpha=max(alpha,.49*toss*mask);
      `:''}
      gl_FragColor=vec4(liquid,alpha);
    }`})
}

/** A rounded apron with a raised, scalloped ridge and a translucent, torn
 * perimeter. The footprint matches the capsule injected into the pool. */
export function apron(s:Surfaces,radius:number,span:number,energy:number){
  const g=new T.PlaneGeometry(1,1,Math.max(52,Math.ceil(span*25)),26)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)*2*(span+radius*1.56)
    const z=p.getY(i)*radius*3.12
    const swell=Math.sin(x*3.1+span)+.71*Math.sin(x*7.9+span)
    const eddy=radius*.22*swell
    const distance=Math.hypot(Math.max(0,Math.abs(x)-span),z-eddy)/radius
    const lobe=.77+.24*swell+.17*Math.cos(9*x+2*z)+.09*Math.sin(x*17+z*13)
    const surge=span>3?.96+.36*Math.sin(3.21*x+1.1)+.26*Math.sin(9.43*x+2.6):1
    p.setXYZ(i,x,radius*energy*Math.max(0,1-distance)*lobe*.43*surge,z)
    g.attributes.uv.setXY(i,distance,lobe)
  }
  const m=new T.ShaderMaterial({...transparent,forceSinglePass:true,
    uniforms:{tm:s.u.tm,pigment:{value:pigmentMap},radius:{value:radius},energy:{value:energy}},
    vertexShader:`uniform float tm,radius,energy;varying vec3 wp;varying float d;
    void main(){
      d=uv.x;
      vec3 q=position;
      float a=sin(dot(q.xz,vec2(10.,7.))+tm*4.)*.52+cos(dot(q.xz,vec2(-7.,14.))-tm*5.)*.48;
      float crest=sin(q.x*4.+tm*3.2)*.037+.096*a;
      q.y+=radius*energy*(.097+crest)*max(0.,1.-d*.82)+.016;
      wp=(modelMatrix*vec4(q,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
    fragmentShader:`uniform float tm,energy;uniform sampler2D pigment;varying vec3 wp;varying float d;
    void main(){
      vec4 mass=texture2D(pigment,wp.xz*.56-vec2(tm*.09,d*.18-tm*.18));
      vec4 trail=texture2D(pigment,wp.zx*1.8+vec2(d*.11-tm*.25,tm*.14)+mass.rg*.18);
      vec4 foam=texture2D(pigment,wp.xz*3.8+trail.ag*.12+tm*.13);
      float churn=.42*mass.r+.35*trail.a+.23*foam.r;
      float bubbles=1.-smoothstep(.34,.62,foam.b);
      float alpha=(1.-smoothstep(.46,1.23,d+.59*(.5-churn)))*smoothstep(.18,.51,churn+.11*bubbles);
      ${span>3?'alpha*=smoothstep(.27,.53,churn+.13*bubbles)*.87;':''}
      vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
      float shading=.59+.53*max(0.,dot(n,normalize(vec3(-.57,.82,.16))));
      vec3 light=mix(vec3(.075,.16,.31),vec3(.74,.87,1.07),smoothstep(.32,.68,churn));
      light=shading*light+.095*bubbles+.11*foam.g;
      gl_FragColor=vec4(light,alpha*min(1.,energy+.26));
    }`})
  return {g,m}
}

/** On indoor weirs, let fine atomized water linger and curl up in
 * patches. Billows fade as they drift away from the contact line. */
export function atomized(s:Surfaces,span:number){
  const g=new T.PlaneGeometry(1,1,112,9)
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i)+.5,x=u*span*2.33
    const gust=.12*Math.sin(x*2.1)+.043*Math.sin(x*8.6)
    p.setXYZ(i,x,.01+v*(.94+gust),.23+v*.26+.074*Math.sin(x*3.9))
  }
  const m=new T.ShaderMaterial({...transparent,forceSinglePass:true,
    uniforms:{tm:s.u.tm,pigment:{value:pigmentMap}},vertexShader:vert,
    fragmentShader:`
    varying vec3 wp;varying vec2 v;uniform float tm;uniform sampler2D pigment;
    void main(){
      vec2 q=vec2(wp.x-wp.z,wp.y);
      vec4 mass=texture2D(pigment,q*vec2(.24,.42)-vec2(tm*.043,tm*.19));
      vec4 lace=texture2D(pigment,q*vec2(.67,1.)-vec2(tm*.15,tm*.4)+mass.aa*.32);
      float billow=.62*mass.r+.38*lace.a;
      float alpha=smoothstep(.0,.11,v.y)*smoothstep(0.,.11,min(v.x,1.-v.x))
                  *(1.-smoothstep(.13,.96,v.y+.69*(.5-billow)));
      gl_FragColor=vec4(vec3(.77,.91,1.15),alpha*billow*.79);
    }`})
  return {g,m}
}
