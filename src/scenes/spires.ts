import * as T from 'three'
import type {World,Pt} from '../world'
import {skyline,spiresGeometry,type Spire} from '../materials/spiresAssets'
import {pigmentMap} from '../materials/pigment'
import {diamondSky} from '../materials/celestial'
import {SkyChute} from './skyChute'

const {PI,cos,sin,abs}=Math
const TAU=2*PI
const sides=[-1,1]
const edge=14

function facade(w:World,s:number){
  const x=s*10.4,z=-24.25,h=s>0?47:44.5
  const stone=w.mat('#302943','metal',.05),silver=w.mat('#9c8da6','metal',.053)
  const brass=w.mat('#f9ad55','metal',.19),rose=w.mat(s>0?'#ec73b5':'#9584ff','flat',.83)
  w.solid(x,z-3.1,10.36,8.2,-80,h+1)
  w.box(stone,x,h/2-5,z,7.44,h+10,1.27)
  w.box('#110e25',x,h/2-4.9,z+.98,4.23,h+8.32,.19)
  w.arch(stone,x,-8,z+.8,4.12,h+8,1.09,2.4)
  w.arch(silver,x,-8,z+2,4.23,h+8.055,.128,.081)
  w.arch(rose,x,-8,z+2.01,4.53,h+8.205,.044,.08)
  for(const a of sides){
    for(let i=0;i<4;i++){
      const ux=x+a*(3.28+i*.38),uy=h+1.35-i*1.35
      w.box(stone,ux,uy/2-5,z+.13-i*.31,.468,uy+10,3.8)
      w.box(i===2?rose:silver,ux,uy/2-5,z+2.07-i*.31,.089,uy+10,.11)
      // The cap oversails the pier on its ends as it does on its sides.
      w.box(brass,ux,uy+.03,z+.13-i*.31,.47,.12,3.81)
    }
  }
  w.box(brass,x,h-2.95,z+1.07,4.16,.22,1.21)
  // Parabolic lip. u represents time in free fall, stretching the
  // strands of foam and the spaces between them on the way down.
  const g=new T.PlaneGeometry(1,1,84,108)
  const pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const u=g.attributes.uv.getX(i)-.5,t=1-g.attributes.uv.getY(i)
    pos.setXYZ(i,u*(3.89+1.61*t*t),-(h+7)*t*t,3.73*t+.085*sin(78*u+t*4)+.04*sin(113*u-t*5))
  }
  const m=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
    uniforms:{tex:{value:pigmentMap},tm:w.u.tm, tint:{value:new T.Color(s===1?'#e4baff':'#b8bdff')}},
    vertexShader:`varying vec2 v;uniform float tm;
    void main(){v=vec2(uv.x,1.-uv.y);
      vec3 p=position;p.z+=.088*v.y*sin(v.x*33.+v.y*17.-tm*5.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec2 v;uniform sampler2D tex;uniform float tm;uniform vec3 tint;
    void main(){
      vec2 uv=vec2(v.x,v.y-tm*.243);
      vec4 plume=texture2D(tex,uv*vec2(.65,.39));
      uv.x+=.048*v.y*(plume.a-.5);
      vec4 spray=texture2D(tex,uv*vec2(2.6,.59));
      float silk=texture2D(tex,uv*vec2(4.5,.23)).g;
      float edge=min(v.x,1.-v.x);
      float ribbons=smoothstep(.22,.78,silk*.58+spray.g*.42);
      float alpha=smoothstep(.001,.08,edge+.17*(plume.r-.54)*v.y);
      vec3 c=tint*(.16+.63*ribbons+.32*plume.r+.12*exp(-v.y*13.));
      gl_FragColor=vec4(c,alpha*(.69+.29*ribbons));
    }`})
  const stream=w.mesh(g,m,x,h-2.8,z+1.32)
  stream.name='Luminous cascade'
  w.sound('falls',x,25,z+2.8,1)
  for(let i=0;i<6;i++)w.mist('#c8bafa',x,1+i*.36,z+6,10+i,6+i,.92)
  const y=h+5.92
  const sun=w.ball(w.mat('#ff7133','flat',1.64),s*5.73,y,z+1,1.39)
  sun.userData.live=true;sun.castShadow=false
  const halo=w.glow('#ff5921',s*5.73,y,z+1,8.4,.59)
  w.orbits.push(sun)
  w.tick(t=>{sun.position.y=halo.position.y=y+.22*sin(t*.4+s)})
}

function craft(w:World){
  const g=spiresGeometry('CloudPilot')
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.24,side:T.DoubleSide})
  const saucer=w.mesh(g,m)
  saucer.name='Cloud rider'
  saucer.userData.live=true;saucer.castShadow=false
  const light=w.glow('#ff6d41',0,0,0,2.54,.56)
  w.tick(t=>{
    const a=t*.105-.55
    saucer.position.set(6.37*sin(a),37.87+1.44*cos(2*a),-14+3.46*sin(2*a))
    saucer.rotation.set(.041*sin(2*a),Math.atan2(6.37*cos(a),6.92*cos(2*a)),.103*sin(a))
    light.position.copy(saucer.position);light.position.y-=.46
  })
}

function cloudOcean(w:World){
  const pink='#f78ba6',blue='#918bda',mauve='#b88cbb'
  w.mist('#c7a4e7',0,-2.62,0,141,7.7,12)
  for(let i=0;i<94;i++){
    const a=w.rand()*TAU,r=5+51*w.rand()
    const x=r*sin(a),z=r*cos(a)
    w.mist([pink,blue,mauve,'#e7b5ee'][i%4],x,-1.56+2.03*w.rand(),z,13+w.rand()*18,2.4+w.rand()*3.32,.48+w.rand()*.69)
  }
  // Patchy layers to fly through. Leave the space between the waterfalls open.
  for(const [x,y,z,span,h] of [[-8,33,7,17,5],[13,30,7,19,8],[7,19,-3,14,6],
    [13,13,6,19,7],[-22,16,-13,15,6],[26,37,-12,32,14],[-27,34,9,38,16],
    [0,31,-43,32,18],[0,21,30,36,13],[25,15,-18,25,11]]){
    for(let j=0;j<7;j++){
      w.mist([blue,mauve,pink,'#cfb8ea'][j%4],x+(w.rand()-.5)*span,y+w.rand()*h*.58,z+(w.rand()-.5)*span,span*.68,h*.81,.27+w.rand()*.42)
    }
  }
  w.mist('#ffb9cf',.18,.18,-20,15,2.36,1.27)
  w.mist('#fe99bc',-12,-.32,-5,18,2.5,1.23)
  const m=new T.ShaderMaterial({uniforms:{tex:{value:pigmentMap},tm:w.u.tm},
    vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float tm;uniform sampler2D tex;varying vec3 p;
      void main(){
        vec2 uv=p.xz*.011;
        vec4 n=texture2D(tex,uv+vec2(tm*.002,0.));
        vec4 f=texture2D(tex,uv*3.1+n.ra*.16-vec2(0.,tm*.006));
        float a=smoothstep(.22,.8,n.r*.68+.32*f.a);
        vec3 c=mix(vec3(.147,.073,.255),vec3(.69,.34,.52),a);
        gl_FragColor=vec4(mix(c,vec3(.01033,.00972,.08022),smoothstep(52.,144.,length(p.xz))),1.);
      }`})
  const ground=w.mesh(new T.PlaneGeometry(370,370),m,0,-.02,0)
  ground.rotation.x=-PI/2;ground.castShadow=false
}

function overlook(w:World){
  const wall=w.mat('#2f243c','metal'),gleam=w.mat('#ffb163','flat',.5)
  const rose=w.mat('#d66d6e','ceramic',.12)
  w.box(wall,0,14,21,20,51.57,14)
  w.box(w.mat('#714259','terrazzo'),0,39.86,21,20,.279,14)
  w.solid(0,21,19.5,13.5,-100,39.98)
  for(const a of sides){
    for(let i=0;i<3;i++){
      const d=a*(1.97+.29*i)
      w.cyl(wall,d,40.18,14.55,.19,.19,.39,24)
      w.cyl(gleam,d,40.46-i*.053,14.55,.092,.116,.34-i*.054,24)
    }
    w.box(rose,a*5.79,40.31,14.18,8.43,.62,.374)
    w.box(gleam,a*5.79,40.632,14.18,8.46,.047,.384)
    w.box(gleam,a*1.45,40.012,19,.064,.023,10.12)
    w.box(gleam,a*9.88,40.018,21,.092,.055,14)
    for(let i=0;i<8;i++){
      const x=a*(2.08+i*1.07)
      w.box(rose,x,15,13.97,.41,49.94,.39)
      w.box(i%3===0?gleam:wall,x,14,13.72,.122,49,.16)
    }
  }
  w.box(w.mat('#ce5024','carpet',.12),0,40.004,19,2.79,.01,9.96)
  w.gate('cloud',0,40,26.67,'#ffa760',3.24,4.95,PI)
  w.gate('mall',-8.73,40,20.86,'#fc7f78',3.21,4.53,PI/2)
  w.gate('masks',8.73,40,20.86,'#e699ed',3.21,4.53,-PI/2)
}

function promenade(w:World){
  const trim=w.mat('#ffb561','flat',1.1)
  // Dream Resonance: the twin suns and the city's warm trim glow fuller.
  w.resonance.swell(.9,trim,w.mat('#ff7133','flat',1.64),w.mat('#ffb163','flat',.5))
  w.cyl(w.mat('#784d74','metal',.2),0,.017,-23.2,1.68,1.7,.095,60)
  for(const r of [1.32,1.7]){
    const tor=w.mesh(new T.TorusGeometry(r,.052,12,72),trim,0,.102,-23.2)
    tor.rotation.x=PI/2
  }
  w.beam('#ffa879',0,3.23,-23.2,.81,1.29,6.37,.19)
  w.glow('#ffc698',0,.19,-23.2,4,.65)
  for(let i=0;i<12;i++){
    const x=-8.5-2.51*(i%4),z=-16.6+Math.floor(i/4)*8.5+(i%2)*2.71
    w.figure(x,0,z,'#171221',1.11,[x+.41,0,z+6.78],1.46+.33*w.rand())
  }
  for(const s of sides)w.figure(s*3.41,0,-22.45,'#1c1028',-s*1.24,undefined,1.56)
  w.sound('wind',0,37,8,.77)
}

export function spires(w:World){
  w.light('#e3d6fd','#ffaf9e',1.09,'#ffded1',1.99,[-12,36,-4])
  w.sky('#020115','#1a1950',null,true)
  diamondSky(w,167,174)
  w.fog('#534574',39,129)
  w.bounds=[-32,32,-35,31]
  w.floor=(x,z)=>abs(x)<=10&&z>=edge&&z<=28?40:0
  const towers:Spire[]=[
    [-10.4,-28,-12,10.1,69,2,'#ee4179'],[10.4,-28,-11,10.1,71,0,'#ff9943'],
    [8.5,-2,-10,6.92,44,1,'#adf76b'],[-7.7,2.6,-7,5.06,36,3,'#9b69f7'],
    [15,11,-14,5.07,57,0,'#ffbb52'],[-15,15,-10,6.5,68,1,'#fc6580'],
    [-23,-8,-14,6.85,66,2,'#faca56'],[25,-3,-9,6.38,57,3,'#fb769a'],
    [20,-16,-11,5.94,58,1,'#86cef8'],[-22,25,-10,7,61,3,'#b375fc'],
    [21,25,-8,7.36,72,2,'#fb78d5'],[1,-34,-10,5.34,25,0,'#4276ba']
  ]
  skyline(w,43,-17,62,54,towers)
  for(const [x,z,base,width,height] of towers)w.solid(x,z,width,width,base,base+height*.94)
  for(const s of sides)facade(w,s)
  cloudOcean(w);craft(w);overlook(w);promenade(w)
  w.rides.chute=new SkyChute(w)
  w.start=[0,41.67,19.35];w.look=[0,36.64,-12];w.fov=61
  w.path=[w.start,[0,41.88,15.46],[.7,41.6,10.05],[-1.2,38.2,4.65],[-2.81,31.9,-4.94],
    [-1.46,30.56,-13.6],[.51,37.33,-18.31],[3.16,46.6,-17.07],[.83,48,-10.71],
    [-3,44.1,3.72],[.32,42.57,13.4],[2.5,41.72,19.8],[8.73,41.67,20.86]]
  w.gaze=[w.look,[0,35,3],[0,23,0],[4,18,-6],[8,25,-18],[-10,40,-23],
    [-10,46,-22],[5,52,-23],[10,49,-26],[11,35,-8],[13,39,14],[10,42,21],[14,42,21]]
}
