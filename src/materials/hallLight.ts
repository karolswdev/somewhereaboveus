import * as T from 'three'
import type {World,Pt} from '../world'
import {vert,noise,projection} from './surfaces'
import {pigmentMap} from './pigment'

// Polished blue stone with a flush inlay, lit through two different halves
// of one lens. The reflected view is the scene from below the floor.
export function assemblyFloor(w:World,breath:{value:number}){
  w.floorReflection(0)
  const m=new T.ShaderMaterial({
    uniforms:{...w.u,pigment:{value:pigmentMap},breath},
    vertexShader:vert,fragmentShader:`
    varying vec3 wp;
    uniform sampler2D pigment;
    uniform float breath,tm;
    ${projection}
    void main(){
      vec2 p=wp.xz;
      vec3 rd=normalize(cameraPosition-wp);
      vec4 relief=texture2D(pigment,p*.178);
      float r=length(p);
      float aa=max(.002,fwidth(r));
      // Elongated shadows from the radiant floor, in register with each hem.
      float angle=atan(p.x,p.y+1.e-6);
      float side=abs(sin(8.*angle));
      float shade=smoothstep(.73-.32*aa,.9+.32*aa,side)*smoothstep(4.97,5.55,r);
      float grazing=pow(1.-clamp(rd.y,0.,1.),2.);
      vec2 offset=(relief.rg-.5)*vec2(.003,.005);
      vec3 echo=reflectFloor(wp,offset)*.6;
      echo+=.2*reflectFloor(wp,offset+vec2(.001,.002));
      echo+=.2*reflectFloor(wp,offset-vec2(.001,.002));
      vec3 base=vec3(.039,.042,.105)*(.9+.21*relief.a+.07*relief.g);
      float falloff=1.-smoothstep(6.,14.,r);
      base*=.53+.47*falloff;
      base+=vec3(.064,.091,.2)*exp(-.066*dot(p+vec2(4.,4.),p+vec2(4.,4.)));
      base+=vec3(.054,.015,.017)*exp(-.046*dot(p-vec2(5.,3.),p-vec2(5.,3.)));
      vec3 color=mix(base,echo,.192+.355*grazing);
      color*=1.-.84*shade;
      vec3 gold=vec3(.89,.627,.067);
      vec3 garnet=vec3(.76,.114,.036);
      float split=smoothstep(-aa,aa,p.x);
      float disc=1.-smoothstep(2.12-aa,2.12+aa,r);
      float seam=1.-smoothstep(.006,.011+aa,abs(p.x));
      vec3 inlay=mix(garnet,gold,split)*(.787+.12*relief.a+.07*relief.r);
      inlay*=1.-.23*seam;
      color=mix(color,inlay*(1.+breath*.62)+echo*.135,disc);
      float ring=1.-smoothstep(.019,.032+aa,abs(r-2.125));
      color+=vec3(.65,.398,.115)*ring*.88;
      color+=vec3(.91,.411,.13)*exp(-abs(r-2.11)*4.7)*(.055+breath*.16);
      color+=vec3(.83,.64,.21)*breath*exp(-r*r*1.1);
      gl_FragColor=vec4(color,1.);
    }`})
  const floor=w.mesh(new T.PlaneGeometry(24.4,28.2).rotateX(-Math.PI/2),m)
  floor.castShadow=false
  w.pools.push(floor)
}

// The moon and the two slopes occupy different planes outside the glass.
// Both shift gently with head movement, preserving the deep vista.
export function lunette(w:World,high:boolean){
  return new T.ShaderMaterial({
    uniforms:{tm:w.u.tm,upper:{value:high?1:0}},
    vertexShader:vert,fragmentShader:`
    varying vec2 v;varying vec3 wp;
    uniform float tm,upper;
    ${noise}
    float pin(vec2 p,float seed){
      vec2 g=floor(p);
      vec2 q=fract(p)-.2-.6*vec2(hash(g+seed),hash(g+2.7*seed));
      float a=hash(g-seed);
      return exp(-dot(q,q)*172.)*pow(a,9.)*(1.+.23*sin(tm+a*37.));
    }
    void main(){
      vec3 rd=normalize(wp-cameraPosition);
      vec2 p=v+.38*rd.xy;
      vec3 center=mix(vec3(-6.54,2.75,-22.72),vec3(1.36,12.85,-13.96),upper);
      vec3 axis=center-cameraPosition;
      float radius=length(cross(rd,axis))/mix(1.47,1.01,upper);
      vec2 d=(rd*dot(axis,rd)-axis).xy/mix(1.47,1.01,upper);
      if(upper<.5)p+=.5*rd.xy;
      float body=1.-smoothstep(1.-fwidth(radius),1.+fwidth(radius),radius);
      float h=max(0.,radius-1.);
      float sf=pin(p*3.,.81)+.66*pin(p*5.,.226);
      vec3 twilight=mix(vec3(.047,.079,.52),vec3(.016,.017,.089),smoothstep(0.,8.,p.y));
      vec3 sky=mix(twilight,vec3(.001,.002,.013),upper);
      sky+=vec3(.63,.75,1.3)*sf;
      sky+=vec3(.198,.313,.71)*(.16*exp(-h*4.)+.037*exp(-h));
      float crater=clamp(.24+1.31*fb(d*3.6)+.33*fb(d*19.)-.41*fb(d*52.),.15,1.);
      vec3 moon=mix(vec3(.19,.42,1.38),vec3(.095,.198,1.38),upper)*crater;
      moon+=vec3(.82,.93,.97)*pow(clamp((d.y-d.x+.9)*.39,0.,1.),2.)*.35;
      sky=mix(sky,moon,body);
      float ridge=1.36+.61*abs(v.x+.17)+.031*rd.x+.154*fb(v.xx*2.);
      if(upper<.5)sky=mix(vec3(.004,.002,.03)+vec3(.06,.099,.29)*exp(-v.y*3.),sky,smoothstep(ridge-.013,ridge+.013,v.y));
      gl_FragColor=vec4(sky,1.);
    }`
  })
}

export function clerestory(){
  return new T.ShaderMaterial({
    vertexShader:vert,fragmentShader:`
    varying vec2 v;
    void main(){
      float y=v.y/5.38;
      vec3 glass=mix(vec3(.324,.147,.366),vec3(.109,.192,.72),smoothstep(0.,.6,y));
      glass+=vec3(.153,.379,.318)*exp(-133.*(y-.474)*(y-.474));
      glass*=1.-.66*smoothstep(.57,1.15,y);
      gl_FragColor=vec4(glass,1.);
    }`
  })
}

// Parallel columns of light filtered through leaded glass. The rays
// encounter the same mullion shadows anywhere along their length. The
// second face keeps the light visible as a visitor enters it.
export function shaft(w:World,source:Pt,end:Pt,width:number,tint:string,energy:number,motion={value:1},upright=false){
  const a=new T.Vector3(...source),b=new T.Vector3(...end)
  const delta=a.clone().sub(b),len=delta.length()
  const geo=new T.CylinderGeometry(width*(upright?.48:.73),width,len,32,1,true)
  const m=new T.ShaderMaterial({
    uniforms:{pigment:{value:pigmentMap},tm:w.u.tm,lit:motion,power:{value:energy},tint:{value:new T.Color(tint)}},
    blending:T.AdditiveBlending,transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`
      varying vec3 wp,N; varying float height;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;
        N=mat3(modelMatrix)*normal;
        height=uv.y;gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:`
    uniform sampler2D pigment;
    uniform float lit,tm,power;
    uniform vec3 tint;
    varying vec3 wp,N;
    varying float height;
    void main(){
      vec3 eye=cameraPosition-wp;
      float angle=abs(dot(normalize(N),normalize(eye)));
      float alpha=smoothstep(.0,.68,angle)*(.34+.63*angle);
      alpha*=smoothstep(.0,.21,height)*(1.-smoothstep(.95,1.,height));
      float p=${upright?'atan(N.x,N.z)*.73':'N.z*.68+N.x*.37'};
      float grain=texture2D(pigment,vec2(p*.643+tm*.003,height*.14-tm*.011)).g;
      float ray=texture2D(pigment,vec2(p*.52+tm*.003,.6)).r;
      alpha*=pow(max(.0,ray+.31),2.)*(.66+.77*grain);
      alpha*=smoothstep(.19,1.77,length(eye));
      gl_FragColor=vec4(tint,alpha*power*lit*(.35+.65*height));
    }`})
  m.forceSinglePass=true
  const mesh=w.mesh(geo,m)
  mesh.position.lerpVectors(a,b,.5)
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
  return mesh
}

export function incandescent(w:World,near:{value:number}){
  return new T.ShaderMaterial({
    vertexShader:`
    varying vec3 wp,N;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      wp=p.xyz;N=mat3(modelMatrix)*normal;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    uniforms:{tm:w.u.tm,nearby:near},fragmentShader:`
    varying vec3 wp,N; uniform float tm,nearby;
    void main(){
      float edge=clamp(dot(normalize(N),normalize(cameraPosition-wp)),0.,1.);
      float f=1.+.035*cos(1.78*tm+wp.x);
      vec3 gold=mix(vec3(1.23,.54,.116),vec3(3.41,2.43,.68),pow(edge,.62));
      gl_FragColor=vec4(f*gold*(.84+.37*nearby*nearby),1.);
    }`
  })
}

export function risingDust(w:World,warmth:{value:number}){
  const pts=[],phases=[]
  for(let i=0;i<366;i++){
    const a=6.283*w.rand(),r=5.1*Math.sqrt(w.rand())
    pts.push(Math.sin(a)*r,w.rand()*18.5,Math.cos(a)*r)
    phases.push(w.rand())
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  geo.setAttribute('phase',new T.Float32BufferAttribute(phases,1))
  const mat=new T.ShaderMaterial({
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    uniforms:{tm:w.u.tm,nearby:warmth},vertexShader:`
    attribute float phase;uniform float tm,nearby;varying float e;
    void main(){
      vec3 p=position;p.y=mod(p.y+tm*(.127+.37*phase),18.5);
      p.x+=.115*sin(tm*.7+phase*18.);
      vec4 q=modelViewMatrix*vec4(p,1.);
      float d=-q.z;
      e=(.027+.77*nearby)*(.72+.28*sin(tm+phase*88.))*smoothstep(.22,2.,d);
      gl_PointSize=clamp((8.+27.*phase)/max(1.,d),1.,12.);
      gl_Position=projectionMatrix*q;
    }`,fragmentShader:`
      varying float e;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(1.,.72,.35,e*(exp(-r*r*9.)+.36*exp(-r*r*3.)));
      }`})
  w.scene.add(new T.Points(geo,mat))
}
