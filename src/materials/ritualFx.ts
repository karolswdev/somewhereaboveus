import * as T from 'three'
import type {World} from '../world'
import {projection,vert} from './surfaces'
import {pigmentMap} from './pigment'

// Geometry shared by the stream, its veils of spray and the curling pressure
// front. The angular texture coordinate wraps exactly once around each shell.
const polar=/* glsl */`
uniform float tm, layer;
uniform sampler2D grain;
varying vec2 v;
varying vec3 wp;
const float tau=6.2831853;
vec2 rotate2(vec2 p,float a){return mat2(cos(a),-sin(a),sin(a),cos(a))*p;}
`

function veil(w:World,layer:number,slices:number,vertical:number,body:string,shade:string){
  const material=new T.ShaderMaterial({
    uniforms:{tm:w.u.tm,grain:{value:pigmentMap},layer:{value:layer}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
    vertexShader:polar+`void main(){
      v=uv;
      float a=tau*v.x,h=v.y;
      vec2 dir=vec2(cos(a),sin(a));
      float r,y;
      ${body}
      wp=vec3(dir.x*r,.202+y,dir.y*r);
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
    fragmentShader:polar+`void main(){
      float a=tau*v.x,h=v.y;
      ${shade}
    }`
  })
  // Vertices no longer occupy the unit square used to parameterise the mesh.
  const mesh=w.mesh(new T.PlaneGeometry(1,1,slices,vertical),material)
  mesh.frustumCulled=false
}

function torrent(w:World){
  for(const layer of [0,1,2])veil(w,layer,92,88,/* glsl */`
    y=h*11.3;
    float flow=y+tm*3.;
    float spin=layer==1.?1.:-1.;
    float wave=.083*sin(3.*a+spin*y*2.+tm)+.047*cos(a*7.-flow*2.);
    float corrugation=texture2D(grain,vec2(v.x,flow*.079)+.21*layer).r-.5;
    float radius=layer==0.?.103:(layer==1.?.51:.79);
    r=radius*(.89+.21*h+.25*exp(-y*2.)+wave+corrugation*.31);
    dir+=.055*vec2(sin(flow*1.6),cos(flow*1.3));
  `,/* glsl */`
    vec3 V=normalize(cameraPosition-wp),N=normalize(vec3(wp.x,0.,wp.z));
    float edge=pow(abs(dot(N,V)),1.8);
    float y=wp.y,spin=layer==1.?1.:-1.;
    vec2 uv0=vec2(v.x+spin*(.044*y+.063*tm),.092*(y+tm*(3.25+.46*layer)));
    float eddy=texture2D(grain,uv0).r-.5;
    vec2 flow=vec2(uv0.x+.06*eddy,uv0.y);
    vec2 sheet=texture2D(grain,flow*vec2(3.,.84)).rg;
    float thread=pow(.5+.5*cos(flow.x*tau*9.+sheet.r*6.),10.);
    float braid=pow(.5+.5*cos(uv0.x*tau*3.+eddy*2.),3.);
    float flake=smoothstep(.49,.81,sheet.y);
    vec3 col;
    if(layer==0.)col=vec3(4.2,3.25,5.6)*(gl_FrontFacing?.18:1.)*(.74+.54*sheet.r+thread);
    else{
      float ribbon=(.06+braid*.54+thread*.75+flake*.54)*(.34+sheet.r+eddy*.5);
      col=layer==1.?vec3(.52,.092,1.51)*ribbon:vec3(.24,.041,.88)*ribbon;
      col+=vec3(.53,.21,.9)*thread*sheet.r;
    }
    gl_FragColor=vec4(col,edge);
  `)
}

function basin(w:World){
  w.cyl(w.mat('#433060','ceramic'),0,.085,0,2.34,2.42,.17,96)
  for(const [r,h,t] of [[2.28,.194,.069],[2.375,.1,.026],[2.205,.18,.018]]){
    const rim=new T.TorusGeometry(r,t,12,128).rotateX(-Math.PI/2)
    w.mesh(rim,w.mat('#c098b7','metal'),0,h,0)
  }
  const water=new T.ShaderMaterial({
    uniforms:{...w.u,grain:{value:pigmentMap}},vertexShader:vert,
    fragmentShader:polar+projection+/* glsl */`
    void main(){
      vec2 p=wp.xz;
      float r=max(length(p),.001);
      vec2 d=p/r;
      vec2 whorl=rotate2(p,-.62*tm+.75*r);
      vec2 drift=texture2D(grain,whorl*.29).rg-.5;
      float phase=r*15.-tm*6.+drift.x*.78;
      float crest=pow(.5+.5*cos(phase),8.);
      float overtone=sin(phase*1.61+drift.x*1.54);
      vec2 slope=d*(sin(phase)*.127+overtone*.054)+drift*.29;
      vec3 N=normalize(vec3(slope.x,1.,slope.y));
      vec3 V=normalize(cameraPosition-wp);
      vec3 R=reflect(-V,N);
      float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
      vec3 reflection=reflectFloor(vec3(p.x,0.,p.y),slope*.082);
      float alignment=dot(normalize(R.xz+.0001),-d);
      float gleam=pow(max(0.,alignment),32.)*smoothstep(.0,.21,R.y);
      float silk=texture2D(grain,whorl*.6+drift*.23).r;
      float caustic=exp(-abs(silk-.56)*18.);
      vec3 col=vec3(.03,.005,.12)+reflection*(.19+.46*fresnel);
      col+=vec3(.55,.21,1.46)*crest*(.37+silk);
      col+=vec3(.84,.59,1.36)*(gleam*.95+caustic*.29*exp(-.51*r));
      col+=vec3(4.7,3.7,6.)*exp(-r*r*13.)*(1.+caustic);
      gl_FragColor=vec4(col,1.);
    }`
  })
  const surface=w.mesh(new T.CircleGeometry(2.27,128).rotateX(-Math.PI/2),water,0,.202)
  surface.castShadow=false
  w.pools.push(surface)
}

function crown(w:World){
  for(const layer of [0,1])veil(w,layer,288,24,/* glsl */`
    float fold=texture2D(grain,vec2(v.x,.1*tm+layer*.4)).r;
    float petal=pow(.5+.5*cos(a*(11.+4.*layer)+sin(5.*a+tm*2.7)*1.6),2.);
    float tip=.16+fold*.54+petal*.81;
    r=.12+h*(1.09+.18*layer+.29*tip)+.07*sin(8.*a)*h;
    y=h*(.41+tip+.24*layer)-h*h*(.53+.66*layer);
    y+=.043*sin(25.*a+h*8.-tm*6.)*h;
  `,/* glsl */`
    vec2 uv0=vec2(v.x*2.+.012*sin(h*9.-tm*4.),h*.38-tm*.61);
    vec2 stream=texture2D(grain,uv0+layer*.34).rg;
    float rib=pow(.5+.5*cos(29.*a+stream.r*6.),4.);
    float lacy=smoothstep(.43,.69,stream.r+.12*stream.g+.17*rib);
    float heat=exp(-h*6.);
    vec3 col=mix(vec3(.29,.067,1.09),vec3(3.2,2.1,4.6),heat);
    col+=vec3(.72,.54,1.3)*rib*stream.g;
    float edge=1.-smoothstep(.77,1.,h-.17*(stream.r-.5));
    float lip=exp(-abs(h-.82+.13*(stream.r-.5))*38.);
    col+=vec3(.67,.62,1.9)*lip;
    gl_FragColor=vec4(col,edge*(heat+.027+.32*lacy));
  `)
  // A low annular wave of steam rides over the rim and settles on the tile.
  for(const layer of [0,1])veil(w,layer,104,22,/* glsl */`
    r=.37+h*(3.8+.43*layer);
    float curl=texture2D(grain,rotate2(dir*r*.18,tm*.19)+layer*.37).r;
    y=(.10+.35*curl+.16*layer)*sin(h*3.14159)-.167*smoothstep(2.24,2.94,r);
  `,/* glsl */`
    vec2 p=rotate2(wp.xz*.19,.22*tm+layer*.33-h);
    float fog=texture2D(grain,p-tm*.027).r;
    float curl=texture2D(grain,p*2.+fog*.33+tm*.042).r;
    float alpha=smoothstep(.19,.81,fog*.65+curl*.55)*(1.-smoothstep(.29,1.,h));
    gl_FragColor=vec4(.47,.27,.87,alpha*.27);
  `)
  w.mist('#c795ff',0,.52,0,7.8,1.31,.27)
}

// Two draws for the entire constellation. Each instance has an independent
// clock and trajectory. Streak endpoints follow the projected velocity,
// including the depth component of sparks flying towards the lens.
function constellation(w:World,rising:boolean){
  const plane=new T.PlaneGeometry(1,1)
  const g=new T.InstancedBufferGeometry()
  g.index=plane.index;g.setAttribute('position',plane.attributes.position)
  g.instanceCount=rising?292:428
  const seeds=Float32Array.from({length:4*g.instanceCount},w.rand)
  g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
  const material=new T.ShaderMaterial({
    uniforms:{tm:w.u.tm},defines:{RISING:Number(rising)},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:/* glsl */`
      attribute vec4 seed;
      uniform float tm;
      varying vec2 q;
      varying vec3 light;
      void main(){
        q=position.xy*2.;
        float a=seed.x*6.2831853;
        float flicker=.5+.5*cos(seed.z*49.+tm*(4.+4.7*seed.x));
        vec3 p;
        #if RISING
          float t=fract(seed.y+tm*(.064+.082*seed.z));
          a+=t*(1.9+seed.w*2.)+.13*cos(t*12.);
          float r=.48+t*(1.4+3.99*seed.w)+.18*sin(14.*t);
          p=vec3(cos(a)*r,.47+t*(3.3+6.*seed.z),sin(a)*r);
          light=mix(vec3(.74,.39,1.54),vec3(2.5,1.76,1.3),seed.x);
          light*=(.15+1.35*flicker*flicker)*smoothstep(0.,.16,t)*(1.-smoothstep(.63,1.,t));
          vec4 view=viewMatrix*vec4(p,1.);
          float blur=smoothstep(5.,12.,abs(view.z+6.));
          float size=(.022+.055*seed.w*seed.w+.012*flicker)*(1.+blur);
          view.xy+=size*q;
          light*=smoothstep(.18,1.,-view.z);
        #else
          float t=fract(seed.y+tm*(.72+.85*seed.z));
          float reach=.83+1.65*seed.w;
          float height=.36+1.83*seed.z*seed.z;
          vec3 d=vec3(cos(a),0.,sin(a));
          p=d*(.22+t*reach);
          p.y=.31+4.*height*t*(1.-t);
          vec3 velocity=d*reach+vec3(0.,4.*height*(1.-2.*t),0.);
          vec4 view=viewMatrix*vec4(p,1.);
          vec3 vel=mat3(viewMatrix)*velocity;
          vec2 tangent=vel.xy+view.xy*vel.z/max(-view.z,.1);
          float span=length(tangent);
          tangent/=max(span,.0001);
          float size=.009+.014*seed.w;
          view.xy+=tangent*q.y*(size+.022*span)+vec2(tangent.y,-tangent.x)*q.x*size;
          light=mix(vec3(5.,4.7,6.),vec3(.87,.285,5.),smoothstep(.08,.53,t));
          light=mix(light,vec3(3.55,.97,.56),smoothstep(.49,.81,t));
          light*=(.36+1.5*pow(flicker,9.))*(1.-smoothstep(.77,1.,t))*smoothstep(.0,.14,t);
        #endif
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:/* glsl */`
      varying vec2 q;varying vec3 light;
      void main(){
        float d=dot(q,q);
        #if RISING
          float alpha=.33*(1.-smoothstep(.11,.96,d))+.82*exp(-7.*d);
        #else
          float alpha=(1.-smoothstep(.0,1.,d))*(.5+.5*exp(-9.*q.x*q.x));
        #endif
        gl_FragColor=vec4(light,alpha);
      }`
  })
  w.mesh(g,material).frustumCulled=false
}

export function anoint(w:World){
  basin(w);torrent(w);crown(w)
  constellation(w,false);constellation(w,true)
  const shaft=w.point('#9869ff',0,3.45,0,76,15)
  const splash=w.point('#e695ff',0,.74,0,24,8)
  w.tick(t=>{
    const pulse=.115*Math.sin(2.05*t)+.06*Math.sin(5.41*t+1.2)+.04*Math.sin(12.2*t)
    shaft.intensity=76*(1+pulse)
    splash.intensity=24*(1+pulse*1.8+.08*Math.sin(8.76*t))
    splash.position.set(.13*Math.sin(4.1*t),.72+.1*Math.cos(3.7*t),.16*Math.sin(3.05*t))
  })
}
