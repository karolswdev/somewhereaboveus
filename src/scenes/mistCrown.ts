import * as T from 'three'
import type {World} from '../world'
import {kit,finish,gilt,motes,brassTone} from '../materials/crown'
import {pigmentMap} from '../materials/pigment'
import {projection,vert} from '../materials/surfaces'
import {shaft} from '../materials/hallLight'
import {apexBeams,cloudRibbons} from './crownMoments'

// The Crown pass for the open-air realms. Each helper adds the sculpted
// castings, the slow light in the air and the realm's own answer to Dream
// Resonance, and leaves routes, gates and colliders to the scene itself.

const pi=Math.PI,{sin,cos}=Math
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending} as const
const col=(c:string)=>({value:new T.Color(c)})
const haze=(w:World)=>({value:(w.scene.fog as T.Fog).color.clone()})
/** The travelling front of the last note, 0..1 as it passes a point. */
const answer=/* glsl */`
uniform vec4 wave;
float answer(vec3 p,float width){
  float age=tm-wave.w;
  if(age<=0.||age>8.)return 0.;
  float front=length(p-wave.xyz)-age*6.5;
  return exp(-front*front*width)*(1.-smoothstep(3.5,8.,age));
}`
const hash=/* glsl */`
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`

/** Lit glass for instanced castings. The baked shade is the lamp behind it. */
function lamp(w:World,level:{value:number}|number=1.5,flare=1.3){
  return new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,wave:w.resonance.wave,bloom:w.resonance.bloom,level:typeof level==='object'?level:{value:level},haze:haze(w)},
    vertexShader:/* glsl */`
      varying vec3 tone,wp;
      void main(){
        vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);wp=p.xyz;
        tone=color.rgb*instanceColor;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:/* glsl */`
      varying vec3 tone,wp;uniform float tm,level,bloom;uniform vec3 haze;
      ${answer}
      void main(){
        float breath=.94+.06*sin(tm*.7+wp.x*.4+wp.z*.3);
        vec3 c=tone*level*breath*(1.+${flare.toFixed(2)}*answer(wp,.05)+.35*bloom);
        gl_FragColor=vec4(mix(c,haze,.8*smoothstep(40.,150.,distance(wp,cameraPosition))),1.);
      }`})
}

type Bulb=[number,number,number,number]
/** Marquee lamps: a chasing glow drawn as points over small solid globes. */
function marquee(w:World,bulbs:Bulb[],tint:string,core:string){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(bulbs.flatMap(b=>b.slice(0,3))),3))
  g.setAttribute('order',new T.BufferAttribute(new Float32Array(bulbs.map(b=>b[3])),1))
  const phase={value:0}
  const m=new T.ShaderMaterial({...additive,
    uniforms:{tm:w.u.tm,phase,wave:w.resonance.wave,bloom:w.resonance.bloom,a:col(tint),b:col(core)},
    vertexShader:/* glsl */`
      attribute float order;uniform float tm,phase,bloom;varying float e,hot;
      ${answer}
      void main(){
        vec4 q=modelViewMatrix*vec4(position,1.);
        float chase=pow(.5+.5*sin(order*6.2832-phase),3.);
        float flare=answer(position,.12);
        hot=chase;
        e=.4+.6*chase+1.6*flare+.7*bloom;
        gl_PointSize=clamp(190.*(.62+.38*chase+.6*flare+.25*bloom)/max(1.,-q.z),2.,24.);
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:/* glsl */`
      uniform vec3 a,b;varying float e,hot;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float core=exp(-r*r*13.),halo=.3*exp(-r*r*2.8);
        gl_FragColor=vec4(mix(a,b,core*(.5+.5*hot)),(core+halo)*e*step(r,1.));
      }`})
  const points=new T.Points(g,m)
  points.frustumCulled=false;points.name='Marquee'
  w.scene.add(points)
  const globes=new T.InstancedMesh(new T.IcosahedronGeometry(.045,1),new T.MeshBasicMaterial({color:core}),bulbs.length)
  const pose=new T.Matrix4()
  bulbs.forEach(([x,y,z],i)=>globes.setMatrixAt(i,pose.makeTranslation(x,y,z)))
  globes.frustumCulled=false
  w.scene.add(globes)
  w.tick((_,dt)=>{phase.value=(phase.value+dt*(2.3+7.5*w.resonance.bloom.value))%(pi*200)})
}

// ---------------------------------------------------------------- Evapopark

export function crownPark(w:World){
  // Rain has just passed: slate lozenges hold shallow water that carries
  // the marquee, the towers and the coaster lamps.
  w.floorReflection(0)
  const plaza=new T.ShaderMaterial({
    uniforms:{...w.u,grain:{value:pigmentMap},wave:w.resonance.wave,bloom:w.resonance.bloom,haze:haze(w)},
    vertexShader:vert,
    fragmentShader:/* glsl */`
      varying vec3 wp;uniform float tm,bloom;uniform sampler2D grain;uniform vec3 haze;
      ${projection}${hash}${answer}
      void main(){
        vec2 p=wp.xz;
        float dist=distance(cameraPosition,wp);
        vec2 q=vec2(p.x+p.y,p.x-p.y)*.61;
        vec2 id=floor(q),cell=fract(q)-.5;
        float grout=smoothstep(.45,.49,max(abs(cell.x),abs(cell.y)))*smoothstep(64.,16.,dist);
        float tone=hash(id);
        float field=texture2D(grain,p*.027).r*.62+texture2D(grain,p*.083+.3).g*.38;
        float puddle=smoothstep(.36,.56,field+.06*(tone-.5)-.12*grout);
        vec2 rings=vec2(0.);
        for(int k=0;k<2;k++){
          vec2 g=p*(k==0?.83:1.31)+float(k)*7.3,c=floor(g),f=fract(g)-.5;
          float h=hash(c+float(k)*3.7);
          vec2 d=f-(vec2(hash(c+1.7),hash(c+9.2))-.5)*.5;
          float age=fract(tm*(.27+.2*h)+h*9.),r=length(d)-age*.44;
          rings+=normalize(d+1e-4)*sin(r*56.)*exp(-r*r*90.)*(1.-age);
        }
        vec2 micro=(texture2D(grain,p*.9).rg-.5)*.014+(texture2D(grain,p*.21+tm*.004).ba-.5)*.012;
        vec2 slope=rings*.02*puddle*smoothstep(46.,10.,dist)+micro*(1.-.72*puddle)+(tone-.5)*.005*(1.-puddle);
        vec3 N=normalize(vec3(slope.x,1.,slope.y)),V=normalize(cameraPosition-wp);
        float fres=.04+.96*pow(1.-clamp(dot(N,V),0.,1.),4.);
        vec3 image=reflectFloor(vec3(p.x,0.,p.y),slope*vec2(1.5,2.3));
        vec3 stone=mix(vec3(.082,.088,.16),vec3(.125,.1,.18),tone)*(1.-.55*grout)*(.72+.5*texture2D(grain,p*.4).b);
        vec2 u=(p-vec2(0.,13.))*vec2(.1,.07);
        float glowpool=exp(-dot(u,u));
        vec3 lit=stone*(vec3(.8,.86,1.3)+vec3(2.6,1.35,.5)*glowpool);
        float wet=mix(.5,1.,puddle);
        vec3 color=lit*(1.-.5*puddle)*(1.-fres*wet)+image*fres*wet*1.3;
        float flare=answer(wp,.3);
        color+=vec3(1.,.64,.24)*(flare*(.22+.9*puddle)+bloom*.05*puddle);
        gl_FragColor=vec4(mix(color,haze,smoothstep(24.,115.,dist)),1.);
      }`})
  const floor=w.mesh(new T.PlaneGeometry(110,110).rotateX(-pi/2),plaza)
  floor.castShadow=false;floor.name='Wet plaza';w.pools.push(floor)

  const stone=finish(w,'deco',{rough:.84,glow:.07}),brass=gilt(w)
  const hall=kit(w,'Pavilion',stone,2),trim=kit(w,'PavilionBrass',brass,2)
  const pane=kit(w,'PavilionWindow',lamp(w,1.55),24,false),frame=kit(w,'PavilionWindowFrame',brass,24,false)
  const pier=kit(w,'Pilaster',stone,40)
  const bulbs:Bulb[]=[]
  for(const s of [-1,1]){
    hall(s*11,0,13,s<0?'#e2874c':'#dc7b45')
    trim(s*11,0,13,brassTone)
    for(let k=0;k<4;k++){
      const a=k*pi/2,nx=sin(a),nz=cos(a)
      for(let j=-1;j<=1;j++){
        const x=s*11+nx*3.058+nz*j*1.92,z=13+nz*3.058-nx*j*1.92
        pane(x,.74,z,j?'#ffb46c':'#ffc98a',a,[1.3,1.02,1])
        frame(x,.74,z,brassTone,a,[1.3,1.02,1])
      }
      for(const [y,half,n] of [[4.76,3.35,11],[6.155,2.7,9]])for(let j=0;j<n;j++){
        const t=(j+.5)/n*2-1
        bulbs.push([s*11+nx*half+nz*t*half,y,13+nz*half-nx*t*half,(k*n+j)/6])
      }
    }
    // The long garden walls gain a rhythm of fluted piers on both faces.
    for(let i=0;i<9;i++)for(const face of [-1,1]){
      if(face>0&&i>1&&i<5)continue
      pier(s*(7.3+i*2.35),0,10+face*.39,'#e79a62',face>0?0:pi)
    }
    for(let i=0;i<16;i++){
      const a=i*pi/8
      bulbs.push([s*5+sin(a)*2.17,5.2,10+cos(a)*2.17,i/4])
    }
  }
  // The sunburst arch springs from the two towers and frames the name.
  kit(w,'MarqueeArch',brass,1)(0,0,10,brassTone)
  const rail=w.mat('#c08a4d','metal',.1)
  for(const s of [-1,1]){
    w.box(rail,0,4.71+s*.67,10.2,5.96,.05,.08)
    w.box(rail,s*2.96,4.71,10.2,.05,1.39,.08)
  }
  for(const z of [10.22,9.78]){
    for(let i=0;i<47;i++){
      const t=pi*(.035+.93*i/46)
      bulbs.push([5.02*cos(t),6.1+2.62*sin(t),z,i/7])
    }
    if(z<10)continue
    for(let i=0;i<35;i++){
      const t=pi*(.05+.9*i/34)
      bulbs.push([4.56*cos(t),6.1+2.1*sin(t),z-.02,-i/7])
    }
    for(let i=0;i<9;i++){
      const t=pi*(.06+.88*i/8)
      bulbs.push([.62*cos(t),5.36+.62*sin(t),z-.1,i/3])
    }
  }
  for(let i=0;i<24;i++)for(const s of [-1,1])bulbs.push([-2.84+5.68*i/23,4.71+s*.67,10.27,s*i/6])
  for(let i=0;i<5;i++)for(const s of [-1,1])bulbs.push([s*2.96,4.71-.5+i*.25,10.27,(i+s)/6])
  marquee(w,bulbs,'#ff8a2e','#ffe9bd')

  // Dusk lingers low behind the track, so the moving train cuts a silhouette.
  w.glow('#ff6f9c',-25,6.5,-12,52,.36)
  w.glow('#ffa25a',-19,3.2,-2,30,.24)
  w.glow('#c95fd0',24,7,-22,54,.26)
  w.glow('#ff9a52',0,5.4,9,15,.2)
  w.mist('#b0608f',-20,2.6,-9,30,6.5,.3)
  w.mist('#8c5fae',21,2.8,-16,34,7,.24)
  w.mist('#a8688f',0,1.1,-17,26,2.6,.22)
  motes(w,{count:460,centre:[0,4.4,8],size:[36,9,46],tint:'#ffb44d',tint2:'#ffe6a8',rise:.045,sway:.34,pixels:30,answer:1.5})
}

// ---------------------------------------------------------- Sea of Pyramids

type Tower=readonly [number,number,number,number,number,string]
export function crownPyramids(w:World,towers:readonly Tower[],ground:(x:number,z:number)=>number){
  const base=-5.22,rite={value:0}
  apexBeams(w,towers.map(([x,z,,h])=>[x,base+h+.5,z]),rite)
  // Three veils turn slowly about the heart of the group and pool in the basin.
  const mist=(lift:number,layer:number,opacity:number)=>{
    const g=new T.PlaneGeometry(70,60,70,60).rotateX(-pi/2).translate(0,0,-14)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,Math.max(ground(p.getX(i),p.getZ(i)),-4.7)+lift)
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,
      uniforms:{tm:w.u.tm,grain:{value:pigmentMap},wave:w.resonance.wave,bloom:w.resonance.bloom,layer:{value:layer},opacity:{value:opacity},lift:{value:lift},rite},
      vertexShader:vert,
      fragmentShader:/* glsl */`
        varying vec3 wp;varying vec2 v;uniform float tm,layer,opacity,lift,bloom,rite;uniform sampler2D grain;
        ${answer}
        vec2 turn(vec2 d,float a){return mat2(cos(a),-sin(a),sin(a),cos(a))*d;}
        void main(){
          vec2 d=wp.xz-vec2(1.,-20.);
          float r=length(d);
          vec2 a=turn(d,tm*.05/(1.+r*.07)+layer),b=turn(d,-tm*.031/(1.+r*.045)-layer*2.);
          float n=texture2D(grain,a*.019+layer*.37).r*.6+texture2D(grain,b*.043+layer*.11).g*.4;
          float wisp=texture2D(grain,b*.1-tm*.004).b;
          float body=smoothstep(.36,.7,n+.22*(wisp-.5));
          float edge=smoothstep(0.,.14,v.x)*smoothstep(1.,.86,v.x)*smoothstep(0.,.1,v.y)*smoothstep(1.,.8,v.y);
          float low=smoothstep(.2,-3.4,wp.y-lift);
          float dist=distance(wp,cameraPosition);
          float flare=answer(wp,.07);
          vec3 c=mix(vec3(.2,.26,.56),vec3(.74,.84,1.18),body*(.45+.55*wisp));
          c+=mix(vec3(1.,.7,.3),vec3(.62,.36,1.),.5+.5*sin(r*.5-tm))*(flare*1.1+bloom*.1);
          // While the beams stand, the veils take a slow rose shimmer.
          c=mix(c,vec3(1.,.6,.74)*(.8+.5*wisp),rite*.6*(.55+.45*sin(r*.55-tm*1.3+layer)));
          gl_FragColor=vec4(c,body*edge*low*opacity*smoothstep(1.2,6.5,dist)*(1.+1.1*flare+.3*rite));
        }`})
    const sheet=w.mesh(g,m)
    sheet.castShadow=false;sheet.name='Ground mist';sheet.renderOrder=2
  }
  mist(.22,0,.42);mist(.62,1.7,.33);mist(1.25,3.1,.25)

  // Gilded finials, their moonlit highlight, and the light kept inside.
  const apex=kit(w,'ApexFinial',finish(w,'apex',{rough:.14,metal:.62,glow:.24}),4)
  const glints=new Float32Array(12)
  const sparkle=new T.BufferGeometry()
  sparkle.setAttribute('position',new T.BufferAttribute(glints,3))
  const star=new T.Points(sparkle,new T.ShaderMaterial({...additive,
    uniforms:{tm:w.u.tm,bloom:w.resonance.bloom},
    vertexShader:/* glsl */`
      uniform float tm,bloom;varying float e;
      void main(){
        vec4 q=modelViewMatrix*vec4(position,1.);
        e=(.66+.34*sin(tm*1.7+position.x*3.))*(1.+1.6*bloom);
        gl_PointSize=clamp(760.*(1.+.5*bloom)/max(1.,-q.z),7.,46.);
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:/* glsl */`
      varying float e;
      void main(){
        vec2 q=gl_PointCoord-.5;float r=length(q)*2.;
        float cross=exp(-abs(q.x)*64.)*exp(-q.y*q.y*26.)+exp(-abs(q.y)*64.)*exp(-q.x*q.x*26.);
        float a=(exp(-r*r*60.)+.6*cross+.12*exp(-r*r*7.))*step(r,1.);
        gl_FragColor=vec4(mix(vec3(1.,.86,.52),vec3(.86,.93,1.),.5),a*e);
      }`}))
  star.frustumCulled=false;star.name='Apex glints'
  w.scene.add(star)
  const moon=new T.Vector3(-22,10,8).normalize(),view=new T.Vector3()
  const glowing:{near:{value:number},x:number,z:number}[]=[]
  towers.forEach(([x,z,r,h,yaw],k)=>{
    apex(x,base+h+.02,z,'#f6d98f',yaw)
    const length=Math.hypot(r,h),windowY=length*.61
    const near={value:0}
    glowing.push({near,x,z})
    const m=new T.ShaderMaterial({...additive,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
      uniforms:{tm:w.u.tm,grain:{value:pigmentMap},near,rite,wave:w.resonance.wave,seed:{value:k*1.9}},
      vertexShader:vert,
      fragmentShader:/* glsl */`
        varying vec3 wp;varying vec2 v;uniform float tm,near,seed,rite;uniform sampler2D grain;
        ${answer}
        void main(){
          vec2 p=(v-.5)*2.8;
          float d=max(p.y-.32,.857*abs(p.x)-.516*(p.y+.41));
          float inside=smoothstep(.03,-.04,d);
          float depth=smoothstep(-.34,0.,d);
          float swirl=texture2D(grain,p*.21+vec2(seed,tm*.013)).r;
          float pulse=.5+.5*sin(tm*.83+seed);
          float level=.2+.16*pulse+1.5*near+2.6*answer(wp,.02)+rite*(1.1+.8*sin(tm*1.25+seed));
          vec3 gold=vec3(1.,.7,.3),violet=vec3(.6,.34,1.);
          vec3 c=mix(gold,violet,clamp(.5+.6*sin(tm*.41+seed*2.+p.y*2.6)+.5*(swirl-.5),0.,1.));
          c=mix(c,vec3(1.,.93,.78),inside*(1.-depth)*.6);
          float a=inside*(.5+.5*swirl)*(1.-.55*depth)+.3*exp(-max(d,0.)*3.6)*(1.-inside);
          gl_FragColor=vec4(c,a*level);
        }`})
    const group=new T.Matrix4().makeRotationY(yaw).setPosition(x,base,z)
    for(let i=0;i<4;i++){
      const face=group.clone().multiply(new T.Matrix4().makeRotationY(i*pi*.5))
        .multiply(new T.Matrix4().makeTranslation(0,0,r)).multiply(new T.Matrix4().makeRotationX(-Math.atan2(r,h)))
      const pane=w.mesh(new T.PlaneGeometry(2.8,2.8).translate(0,windowY-.05,.012).applyMatrix4(face),m)
      pane.castShadow=false;pane.name='Aperture light'
    }
  })
  w.tick(()=>{
    const eye=w.camera.position
    towers.forEach(([x,z,,h],i)=>{
      const y=base+h+.54
      view.set(eye.x-x,eye.y-y,eye.z-z).normalize().add(moon).normalize()
      glints[i*3]=x+view.x*.3;glints[i*3+1]=y+view.y*.3;glints[i*3+2]=z+view.z*.3
      const d=Math.hypot(eye.x-x,eye.z-z)
      const goal=1-T.MathUtils.smoothstep(d,8,30)
      glowing[i].near.value+=(goal-glowing[i].near.value)*.06
    })
    sparkle.attributes.position.needsUpdate=true
  })

  // Dew on the meadow: each bead answers only a narrow angle, so the lawn
  // glitters as the visitor moves through it.
  const beads=2200,spots=new Float32Array(beads*3),phase=new Float32Array(beads)
  for(let i=0;i<beads;i++){
    const x=(w.rand()-.5)*24,z=-15+w.rand()*42
    spots[i*3]=x;spots[i*3+1]=ground(x,z)+.05+w.rand()*.08;spots[i*3+2]=z
    phase[i]=w.rand()
  }
  const dew=new T.BufferGeometry()
  dew.setAttribute('position',new T.BufferAttribute(spots,3))
  dew.setAttribute('phase',new T.BufferAttribute(phase,1))
  const lawn=new T.Points(dew,new T.ShaderMaterial({...additive,
    uniforms:{tm:w.u.tm,wave:w.resonance.wave},
    vertexShader:/* glsl */`
      attribute float phase;uniform float tm;varying float e;
      ${answer}
      void main(){
        vec4 q=modelViewMatrix*vec4(position,1.);
        float d=-q.z;
        float angle=dot(cameraPosition.xz,vec2(2.7,1.9))*(.6+phase)+phase*80.+tm*.5;
        e=(pow(max(0.,sin(angle)),38.)+1.1*answer(position,.25))*smoothstep(30.,6.,d)*smoothstep(.4,1.6,d);
        gl_PointSize=clamp(62./max(1.,d),1.,5.);
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:/* glsl */`
      varying float e;
      void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.78,.9,1.,exp(-r*r*5.)*e*step(r,1.));}`}))
  lawn.frustumCulled=false;lawn.name='Dew'
  w.scene.add(lawn)
  motes(w,{count:560,centre:[0,-.6,0],size:[44,9,56],tint:'#bcd2ff',tint2:'#fff0c4',rise:.028,sway:.3,pixels:28,answer:1.6})
}

// ------------------------------------------------------- City Above Clouds

/** Stepped garden terraces on both flanks between two stations of the avenue. */
function garden(w:World){
  const stone=finish(w,'rosestone',{rough:.8,glow:.06}),leaf=finish(w,'leaf',{rough:.9,glow:.1})
  const reg=w as World&{crownGarden?:Record<string,ReturnType<typeof kit>>}
  return reg.crownGarden??={
    wall:kit(w,'TerraceWall',stone,160),hedge:kit(w,'Hedge',leaf,90),ball:kit(w,'TopiaryBall',leaf,140),
    tiers:kit(w,'TopiaryTiers',leaf,40),spiral:kit(w,'TopiarySpiral',leaf,40),cypress:kit(w,'Cypress',leaf,60),
    urn:kit(w,'Urn',stone,32),rail:kit(w,'Balustrade',stone,70)}
}
function terraces(w:World,za:number,zb:number){
  const lawn=w.mat('#5f7c3c','grass'),k=garden(w)
  const len=zb-za,mid=(za+zb)/2,back=6.6,rise=.42
  const blooms=['#f3a6b8','#f7dcc0','#c9a2e4','#ffb98f']
  for(const s of [-1,1]){
    const inward=s>0?pi:0
    for(let t=0;t<3;t++){
      const x0=3.35+t*1.05,top=rise*(t+1)
      w.box(lawn,s*(x0+back)/2,top-rise/2,mid,back-x0,rise,len)
      const n=Math.max(1,Math.round(len/2.2)),seg=len/n
      for(let i=0;i<n;i++)k.wall(s*x0,top-rise,za+(i+.5)*seg,t===1?'#f1c2b6':'#eab1ac',inward,[1,rise+.05,seg/2])
      for(const [z,yaw] of [[za,pi/2],[zb,-pi/2]])k.wall(s*(x0+back)/2,top-rise,z,'#e6aaa6',yaw,[1,rise+.05,(back-x0)/2])
    }
    // Low tier: a clipped border and mounded blossom.
    const hedges=Math.round(len/2)
    for(let i=0;i<hedges;i++)k.hedge(s*3.68,rise,za+(i+.5)*len/hedges,i%2?'#567f3a':'#4d7436',0,[.8,.78,len/hedges/2])
    const mounds=Math.floor(len/1.15)
    for(let i=0;i<mounds;i++){
      const z=za+(i+.5)*len/mounds,r=.78+.3*w.rand()
      k.ball(s*(4.1+.07*sin(i*2.1)),rise-.1,z,i%4===3?'#7aa350':blooms[i%4],w.rand()*6,[r*.86,r*(.92+.2*w.rand()),r])
    }
    // Middle tier: tiered and spiralled topiary in alternation.
    const forms=Math.max(2,Math.round(len/2.7))
    for(let i=0;i<forms;i++){
      const z=za+(i+.5)*len/forms,h=.71+.16*w.rand()
      ;(i%2?k.spiral:k.tiers)(s*4.93,rise*2,z,i%2?'#4f8242':'#5b8a3d',w.rand()*6,h)
      k.ball(s*4.93,rise*2-.08,z+len/forms/2,'#7aa350',w.rand()*6,[.44,.36,.44])
    }
    // High tier: cypress in file before a balustrade.
    const trees=Math.max(2,Math.round(len/2.5))
    for(let i=0;i<trees;i++){
      const z=za+(i+.5)*len/trees,h=.84+.34*w.rand()
      k.cypress(s*6.02,rise*3-.05,z,i%2?'#3d6a3f':'#356238',w.rand()*6,[h*.9,h*.81,h*.9])
    }
    const rails=Math.round(len/2)
    for(let i=0;i<rails;i++)k.rail(s*(back-.12),rise*3,za+(i+.5)*len/rails,'#efb9b0',0,[1,1,len/rails/2])
    for(const z of [za+.36,zb-.36]){
      k.urn(s*3.72,rise,z,'#f0c0b4',0,.62)
      k.ball(s*3.72,rise+.86,z,'#f3a6b8',w.rand()*6,[.42,.42,.42])
    }
    w.solid(s*(3.35+back)/2,mid,back-3.35,len)
  }
}

export function crownCloud(w:World){
  cloudRibbons(w)
  const sun=new T.Vector3(-5,37,-88).normalize()
  const far={value:new T.Color('#8a5c8c')}
  // The sea below: an unbroken floor of cloud under two broken decks that
  // slide across it at their own pace.
  const sea=(y:number,cover:number,scale:number,drift:[number,number])=>{
    const m=new T.ShaderMaterial({transparent:cover>0,depthWrite:cover<=0,
      uniforms:{tm:w.u.tm,grain:{value:pigmentMap},bloom:w.resonance.bloom,sun:{value:sun},far,
        cover:{value:cover},scale:{value:scale},drift:{value:new T.Vector2(...drift)}},
      vertexShader:vert,
      fragmentShader:/* glsl */`
        varying vec3 wp;uniform float tm,bloom,cover,scale;uniform vec2 drift;uniform sampler2D grain;uniform vec3 sun,far;
        float field(vec2 p){return texture2D(grain,p).r*.55+texture2D(grain,p*2.3+.31).g*.3+texture2D(grain,p*5.9+.67).b*.15;}
        void main(){
          vec2 p=wp.xz*scale+drift*tm;
          float h=field(p);
          vec2 g=vec2(field(p+vec2(.014,0.))-h,field(p+vec2(0.,.014))-h)/.014;
          vec3 N=normalize(vec3(-g.x*.3,1.,-g.y*.3));
          vec3 ray=normalize(wp-cameraPosition);
          float sunlit=clamp(dot(N,sun)*1.1+.2,0.,1.);
          float through=pow(clamp(dot(ray,sun),0.,1.),5.);
          vec3 c=mix(vec3(.11,.085,.3),vec3(.4,.25,.55),smoothstep(.2,.75,h));
          c+=vec3(1.,.46,.47)*sunlit*smoothstep(.36,.8,h)*.36;
          c+=vec3(1.,.33,.1)*through*smoothstep(.34,.72,h)*.8;
          c*=1.+.55*bloom;
          float dist=distance(wp,cameraPosition);
          c=mix(c,far,smoothstep(110.,540.,dist));
          float a=cover>0.?smoothstep(cover,cover+.17,h)*(1.-smoothstep(380.,560.,dist)):1.;
          gl_FragColor=vec4(c,a);
        }`})
    const deck=w.mesh(new T.PlaneGeometry(1150,1150).rotateX(-pi/2),m,0,y,0)
    deck.castShadow=false;deck.name='Cloud sea'
  }
  sea(-13,0,.0052,[.0011,.0004])
  sea(-7.5,.47,.0075,[.0024,-.0009])
  sea(-3.4,.55,.011,[.0046,.0017])

  // Cumulus heads stand out of the sea around the island and far beyond it.
  const billow=new T.ShaderMaterial({vertexColors:true,
    uniforms:{tm:w.u.tm,grain:{value:pigmentMap},bloom:w.resonance.bloom,sun:{value:sun},far},
    vertexShader:/* glsl */`
      uniform float tm;varying vec3 wp,N,tone;varying float shade;
      void main(){
        float ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.07;
        vec3 q=position*(1.+.03*sin(tm*.23+ph+position.y*3.+position.x*2.));
        vec4 p=modelMatrix*instanceMatrix*vec4(q,1.);
        p.x+=5.*sin(tm*.017+ph);p.y+=.6*sin(tm*.05+ph*2.);
        wp=p.xyz;N=normalize(mat3(instanceMatrix)*normal);shade=color.r;tone=instanceColor;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:/* glsl */`
      varying vec3 wp,N,tone;varying float shade;uniform float bloom;uniform sampler2D grain;uniform vec3 sun,far;
      void main(){
        vec3 n=normalize(N),V=normalize(cameraPosition-wp);
        if(!gl_FrontFacing)n=-n;
        float fluff=texture2D(grain,wp.xz*.017+wp.y*.023).r,puff=texture2D(grain,wp.xy*.06+wp.z*.041).g;
        float lit=clamp(dot(n,sun)*.62+.42,0.,1.);
        float rim=pow(1.-abs(dot(n,V)),2.1);
        float toward=pow(clamp(dot(-V,sun),0.,1.),3.);
        float up=smoothstep(-.5,.9,n.y)*shade;
        vec3 c=mix(vec3(.1,.07,.27),vec3(.5,.29,.56),up)*(.62+.5*fluff+.34*(puff-.5))*tone;
        c+=vec3(1.,.48,.42)*lit*up*.3+vec3(1.,.34,.12)*rim*(.12+1.7*toward)+vec3(.95,.3,.16)*toward*shade*.42;
        c*=1.+.5*bloom;
        // Each head frays into the air at its silhouette instead of ending in a line.
        float edge=smoothstep(.03,.5,abs(dot(n,V))+(fluff-.5)*.34+(puff-.5)*.2);
        gl_FragColor=vec4(mix(c,far,.72*smoothstep(80.,520.,distance(wp,cameraPosition))),edge);
      }`})
  billow.side=T.DoubleSide;billow.transparent=true
  const heads=[kit(w,'CumulusA',billow,60,false),kit(w,'CumulusB',billow,60,false)]
  for(const head of heads)head.mesh.renderOrder=-3
  for(let i=0;i<104;i++){
    const ring=i<26?0:i<62?1:2
    const a=w.rand()*pi*2,r=[26,60,140][ring]+w.rand()*[22,60,190][ring]
    const x=sin(a)*r*(ring?1:.86),z=cos(a)*r*1.25-(ring?10:0)
    if(Math.abs(x)<21&&Math.abs(z)<42)continue
    const size=[5,11,26][ring]*(.7+w.rand()*.9)
    heads[i%2](x,[-4.2,-7,-17][ring]+w.rand()*2,z,ring>1?['#b494c8','#a482bd','#c09ac4'][i%3]:['#ffffff','#f2d8f0','#e4c0e2'][i%3],w.rand()*6,[size*(1+.6*w.rand()),size*(.62+.5*w.rand()),size])
  }
  // A few low heads stand far out, and behind them the horizon closes in
  // three soft banks of cloud ocean, each billowing at its own pace.
  for(let i=0;i<9;i++){
    const x=-150+i*37+w.rand()*14,size=22+w.rand()*26
    heads[i%2](x,-17-w.rand()*5,-170-w.rand()*70-Math.abs(x)*.2,['#b98cc4','#a67bbd','#c79ac0'][i%3],w.rand()*6,[size*1.5,size*(.34+.6*w.rand()),size])
  }
  const bank=(radius:number,top:number,tone:string,crest:string,scale:number,pace:number,strength:number)=>{
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.BackSide,
      uniforms:{tm:w.u.tm,grain:{value:pigmentMap},bloom:w.resonance.bloom,tone:col(tone),crest:col(crest)},
      vertexShader:/* glsl */`varying vec2 v;varying vec3 wp;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:/* glsl */`
        varying vec2 v;varying vec3 wp;uniform float tm,bloom;uniform sampler2D grain;uniform vec3 tone,crest;
        void main(){
          float u=v.x*${scale.toFixed(2)}+tm*${pace.toFixed(4)};
          float big=texture2D(grain,vec2(u,.31)).r,mid=texture2D(grain,vec2(u*2.+.4,v.y*.3+.11)).g,fine=texture2D(grain,vec2(u*5.,v.y*.8+tm*.002)).b;
          // The crest rolls: broad swells carry smaller heads and a frayed edge.
          float top=.56+.3*big+.13*mid+.05*fine;
          float body=1.-smoothstep(top-.24,top+.05,v.y);
          float lip=exp(-pow((v.y-top+.1)*9.,2.));
          vec3 c=mix(tone,crest,lip*(.45+.5*mid))*(.82+.3*fine);
          // Toward the low sun the banks take its ember.
          float sunward=pow(clamp(dot(normalize(wp.xz),normalize(vec2(-5.,-88.))),0.,1.),10.);
          c+=vec3(1.,.36,.16)*sunward*(.2+.5*lip);
          c*=1.+.4*bloom;
          gl_FragColor=vec4(c,body*${strength.toFixed(2)}*smoothstep(0.,.1,v.y));
        }`})
    const wall=new T.Mesh(new T.CylinderGeometry(radius,radius,top+30,96,1,true),m)
    wall.position.set(0,(top-30)/2,0);wall.name='Cloud bank';wall.renderOrder=-4;wall.frustumCulled=false
    w.scene.add(wall)
  }
  bank(470,74,'#5b3f8f','#d99ab8',2,.0007,.7)
  bank(330,54,'#74559f','#efb0bf',3,-.0012,.78)
  bank(215,36,'#8c68ac','#ffc6c4',4,.0019,.85)

  // Rays wheel slowly out of the sun and long shafts cross the avenue.
  const power={value:.5}
  const rays=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({...additive,
    uniforms:{tm:w.u.tm,power,bloom:w.resonance.bloom},vertexShader:vert,
    fragmentShader:/* glsl */`
      varying vec2 v;uniform float tm,power,bloom;
      void main(){
        vec2 q=v*2.-1.;
        float r=length(q),a=atan(q.y,q.x),t=tm*.021;
        float fan=.36*sin(a*5.+t)+.28*sin(a*9.-t*1.6+1.3)+.2*sin(a*14.+t*2.3+4.)+.16*sin(a*23.-t*.7+2.);
        fan=pow(clamp(.5+.62*fan,0.,1.),2.4);
        float wide=pow(clamp(.5+.5*sin(a*3.-t*.5+.8),0.,1.),2.);
        float reach=smoothstep(.085,.16,r)*exp(-r*(2.9-1.1*bloom))*(1.-smoothstep(.8,1.,r));
        vec3 c=mix(vec3(1.,.44,.1),vec3(.88,.1,.14),smoothstep(.14,.62,r));
        gl_FragColor=vec4(c,(fan*.85+wide*.3)*reach*power*(1.+1.5*bloom));
      }`}))
  rays.frustumCulled=false;rays.name='Sun rays';rays.renderOrder=-5
  rays.scale.setScalar(620)
  w.scene.add(rays)
  w.tick(()=>{
    rays.position.copy(w.camera.position).addScaledVector(sun,440)
    rays.quaternion.copy(w.camera.quaternion)
  })
  const beams={value:1}
  for(const [x,z,width,energy] of [[-2.6,-6,3.4,.2],[2.4,7,2.8,.15],[-6.5,14,3.8,.13],[6.8,-12,3.6,.14]]){
    const beam=shaft(w,[x-5*.36,37*.36,z-88*.36],[x+.9,.2,z+15],width,'#ff6a2e',energy,beams)
    beam.castShadow=false;beam.userData.live=true
  }
  w.tick(()=>{beams.value=1+1.8*w.resonance.bloom.value;power.value=.5})

  // The flanking rotundas: columns before recessed, lit glass.
  const stone=finish(w,'rosestone',{rough:.8,glow:.06}),brass=gilt(w)
  const drum=kit(w,'Rotunda',stone,6),trim=kit(w,'RotundaBrass',brass,6)
  const glass=kit(w,'RotundaGlass',lamp(w,1.35,1.5),6,false),lantern=kit(w,'RotundaLantern',lamp(w,2.1,2.2),6,false)
  for(const s of [-1,1])for(let j=0;j<3;j++){
    const x=s*(10+j),z=12-j*13,k=(5.8+j*1.7)/5.86
    drum(x,0,z,['#f4bfb6','#efb3b4','#eaa9b4'][j],j*.2,[1,k,1])
    trim(x,0,z,brassTone,j*.2,[1,k,1])
    glass(x,0,z,['#ffab5e','#ff9d5a','#ffa468'][j],j*.2,[1,k,1])
    lantern(x,0,z,'#ffc37a',0,[1,k,1])
    w.glow('#ff9a57',x-s*1.2,8.6*k,z,5.2,.3)
  }
  terraces(w,6.4,27.2)
  terraces(w,-17.2,-10.5)
  terraces(w,-4.5,-.7)
  // Between the far drums the gardens part for a belvedere over the sea.
  const k=garden(w),paving=w.mat('#a57fa6','plaster'),rock=w.mat('#4a2f4c','rock')
  for(const s of [-1,1]){
    w.box(paving,s*8.3,-.03,-7.5,9.9,.11,6)
    w.box(w.mat('#f4bcae','plaster',.17),s*8.3,-.02,-7.5,9.9,.1,.16)
    for(let i=0;i<3;i++)k.rail(s*10.95,.02,-9.45+i*1.95,'#efb9b0',0,[1,1.08,.975])
    for(const z of [-10.5,-4.5]){
      k.urn(s*10.9,.02,z,'#f0c0b4',0,.7)
      k.ball(s*10.9,1.0,z,'#f3a6b8',z,[.5,.5,.5])
    }
    // Each rotunda stands on its own bastion, rooted somewhere under the cloud.
    for(let j=0;j<3;j++)w.cyl(rock,s*(10+j),-9.05,12-j*13,4.5,3.3,18,40)
  }
  w.mist('#d9b9e2',-5,.3,3,13,1.5,.2);w.mist('#e2bfd6',6,.25,-7.5,12,1.4,.18)
  w.point('#ffb070',0,3.2,12,26,17)
  motes(w,{count:520,centre:[0,4.6,2],size:[30,10,52],tint:'#ffb38a',tint2:'#ffe3c2',rise:.04,sway:.32,pixels:28,answer:1.5})
}

// ----------------------------------------------------- The four wild realms

export function crownBubbles(w:World){
  motes(w,{count:420,centre:[0,4.5,-1],size:[20,10,38],tint:'#ffd0f2',tint2:'#c8e4ff',rise:.06,sway:.4,pixels:26,answer:1.4})
}

export function crownSpores(w:World){
  motes(w,{count:560,centre:[0,4.4,-3],size:[22,10,44],tint:'#ff9a78',tint2:'#f1b0ff',rise:.075,sway:.46,pixels:27,answer:1.7})
}

/** Heat rises off the dunes as a sheet of gold that swells out from the note. */
export function crownDesert(w:World,dunes:(x:number,z:number)=>number){
  for(const [lift,streak,gain] of [[.12,1,1],[1.5,4.5,.6]]){
    const g=new T.PlaneGeometry(64,60,64,60).rotateX(-pi/2).translate(0,0,-4)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,dunes(p.getX(i),p.getZ(i))+lift)
    const m=new T.ShaderMaterial({...additive,
      uniforms:{tm:w.u.tm,grain:{value:pigmentMap},wave:w.resonance.wave,bloom:w.resonance.bloom},
      vertexShader:vert,
      fragmentShader:/* glsl */`
        varying vec3 wp;varying vec2 v;uniform float tm,bloom;uniform sampler2D grain;
        ${answer}
        void main(){
          vec2 p=wp.xz;
          float heat=texture2D(grain,p*vec2(.05,${(.05*streak).toFixed(3)})+vec2(tm*.011,-tm*.05)).r;
          float fine=texture2D(grain,p*vec2(.17,${(.17*streak).toFixed(3)})-vec2(0.,tm*.09)).g;
          float shimmer=pow(clamp(heat*.7+fine*.5,0.,1.),2.2);
          float ring=answer(wp,.035),crest=answer(wp,.5);
          float edge=smoothstep(0.,.12,v.x)*smoothstep(1.,.88,v.x)*smoothstep(0.,.12,v.y)*smoothstep(1.,.88,v.y);
          float a=(ring*(.16+.62*shimmer)+crest*.34+bloom*.3*shimmer)*edge*smoothstep(.8,4.,distance(wp,cameraPosition));
          gl_FragColor=vec4(mix(vec3(1.,.56,.16),vec3(1.,.86,.46),shimmer+crest),a*${gain.toFixed(2)});
        }`})
    const sheet=w.mesh(g,m)
    sheet.castShadow=false;sheet.name='Mirage'
  }
  // Behind the crest a mirage sun breaks: a gold star whose rays wheel
  // once across the dunes before it sinks back into the haze.
  const power={value:0}
  const burst=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({...additive,
    uniforms:{tm:w.u.tm,power},vertexShader:vert,
    fragmentShader:/* glsl */`
      varying vec2 v;uniform float tm,power;
      void main(){
        vec2 q=v*2.-1.;
        float r=length(q),a=atan(q.y,q.x),t=tm*.16;
        float fan=.4*sin(a*6.+t)+.3*sin(a*11.-t*1.7+1.3)+.2*sin(a*17.+t*2.1+4.)+.1*sin(a*29.-t+2.);
        fan=pow(clamp(.5+.6*fan,0.,1.),2.6);
        float reach=exp(-r*(5.2-2.6*power))*(1.-smoothstep(.75,1.,r));
        float core=exp(-r*r*150.)*2.4+exp(-r*r*18.)*.8;
        float lens=exp(-pow((r-.34)*14.,2.))*.12;
        vec3 c=mix(vec3(1.,.9,.6),vec3(1.,.5,.14),smoothstep(0.,.5,r));
        gl_FragColor=vec4(c,(core+fan*reach*1.7+lens)*power);
      }`}))
  burst.position.set(1.5,9.3,-27);burst.scale.setScalar(36);burst.frustumCulled=false;burst.name='Mirage sun'
  w.scene.add(burst)
  w.tick((_,dt)=>{
    const goal=w.resonance.bloom.value
    power.value+=(goal-power.value)*Math.min(1,dt*(goal>power.value?2.6:.55))
    burst.visible=power.value>.004
    burst.quaternion.copy(w.camera.quaternion)
  })
  motes(w,{count:420,centre:[0,5,-2],size:[34,9,46],tint:'#ffd29a',tint2:'#f4a9c6',rise:.022,sway:.6,pixels:25,answer:1.6})
}

/** A moonbow stands in the spray of the falls and wakes with the note. */
export function crownGorge(w:World){
  const power={value:.1}
  const m=new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,grain:{value:pigmentMap},power},vertexShader:vert,
    fragmentShader:/* glsl */`
      varying vec3 wp;varying vec2 v;uniform float tm,power;uniform sampler2D grain;
      vec3 spectrum(float t){
        return clamp(vec3(1.5-abs(t-.82)*3.6,1.4-abs(t-.5)*3.4,1.5-abs(t-.2)*3.6),0.,1.);
      }
      void main(){
        vec2 q=v*2.-1.;
        float r=length(q),a=atan(q.y,abs(q.x));
        float band=(r-.74)/.2;
        float arc=smoothstep(0.,.2,band)*smoothstep(1.,.72,band);
        float inner=smoothstep(.42,.74,r)*(1.-smoothstep(.74,.78,r));
        float spray=texture2D(grain,wp.zy*.09+vec2(tm*.006,-tm*.021)).r;
        float foot=smoothstep(-.02,.42,a);
        vec3 c=mix(spectrum(clamp(band,0.,1.)),vec3(.82,.86,1.),.42)*arc+vec3(.5,.56,.9)*inner*.12;
        float second=(r-.955)/.045;
        c+=mix(spectrum(1.-clamp(second,0.,1.)),vec3(.8,.84,1.),.6)*smoothstep(0.,.3,second)*smoothstep(1.,.7,second)*.3;
        gl_FragColor=vec4(c,(.5+.8*spray)*foot*power*step(0.,q.y));
      }`})
  const bow=w.mesh(new T.PlaneGeometry(8.2,8.2),m,3.3,.9,-4)
  bow.castShadow=false;bow.userData.live=true;bow.name='Moonbow'
  // The arc lingers long after the note has gone.
  w.tick((_,dt)=>{
    const goal=.1+.9*w.resonance.bloom.value
    power.value+=(goal-power.value)*Math.min(1,dt*(goal>power.value?3.2:.3))
    bow.rotation.y=Math.atan2(w.camera.position.x-3.3,w.camera.position.z+4)
  })
  // A second, wider arc spans the rift itself, from the pilgrims' bank
  // to the falls, standing in the mist over the violet water.
  const span=w.mesh(new T.PlaneGeometry(17,17),m,.3,.2,-8.6)
  span.castShadow=false;span.userData.live=true;span.name='Rift bow'
  w.glow('#cdbcff',3.4,2.4,-4,6.5,.16)
  motes(w,{count:420,centre:[.6,3.4,2],size:[11,7.5,34],tint:'#cbbcff',tint2:'#f4ecff',rise:.05,sway:.24,pixels:24,answer:1.6})
  motes(w,{count:160,centre:[3.1,2.2,-4],size:[3,4.6,5],tint:'#dcd4ff',tint2:'#ffffff',rise:.16,sway:.2,pixels:20,answer:2})
}
