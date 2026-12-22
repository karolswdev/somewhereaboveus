import * as T from 'three'
import type {World} from '../world'
import {pigmentMap} from '../materials/pigment'

// Four rooms answer the visitor with light alone: the Arcade's choir sweep,
// the Chapel's starlight filaments, the Pyramids' converging beams and the
// rose-gold ribbons along the Cloud causeway.
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending} as const
const {PI:pi,sin,hypot}=Math
const world=/* glsl */`varying vec3 wp;varying vec2 v;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`

/** A wave of prismatic light that crosses the Arcade one bay at a time. */
export function choirSweep(w:World,point:(u:number)=>[number,number]){
  const front={value:-3},power={value:0}
  const uniforms={tm:w.u.tm,front,power,grain:{value:pigmentMap}}
  const bay=/* glsl */`
    uniform float tm,front,power;uniform sampler2D grain;
    vec3 spectrum(float h){return .56+.44*cos(6.2832*(h+vec3(0.,.33,.67)));}
    // Each four-metre bay lights as one, with a soft lead into the next.
    float lit(float z){
      float b=(13.-z)/4.,cell=mix(floor(b)+.5,b,.3);
      return exp(-pow(cell-front,2.)*1.5);
    }`
  const around=28,along=26,pos:number[]=[],index:number[]=[]
  for(let j=0;j<=along;j++)for(let i=0;i<=around;i++){
    const [x,y]=point(pi*(i/around-.5))
    pos.push(x*.972,6.55+(y-6.55)*.972,13-j)
  }
  for(let j=0;j<along;j++)for(let i=0;i<around;i++){
    const a=j*(around+1)+i,c=a+around+1
    index.push(a,c,a+1,a+1,c,c+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setIndex(index)
  const shell=new T.Mesh(g,new T.ShaderMaterial({...additive,side:T.DoubleSide,uniforms,
    vertexShader:`varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp;${bay}
      void main(){
        float u=atan(wp.x,wp.y-6.55)/3.1416;
        float ray=texture2D(grain,vec2(u*1.7,wp.z*.03-tm*.02)).r;
        float glow=lit(wp.z);
        gl_FragColor=vec4(spectrum(u*.9+front*.11),glow*power*(.3+.5*ray));
      }`}))
  shell.name='Choir sweep';shell.frustumCulled=false
  w.scene.add(shell)
  const floor=w.mesh(new T.PlaneGeometry(11.6,24).rotateX(-pi/2),new T.ShaderMaterial({...additive,uniforms,
    vertexShader:world,
    fragmentShader:`varying vec3 wp;varying vec2 v;${bay}
      void main(){
        float glow=lit(wp.z);
        float net=texture2D(grain,wp.xz*.09+vec2(tm*.012,-tm*.02)).g;
        float edge=smoothstep(0.,.08,v.x)*smoothstep(1.,.92,v.x);
        gl_FragColor=vec4(spectrum(wp.x*.075+.5+front*.11),glow*power*edge*(.16+.36*net));
      }`}),0,.05,1)
  floor.castShadow=false;floor.userData.live=true;floor.name='Choir sweep floor'
  // One travelling lamp carries the colour onto columns, stairs and apse.
  const lamp=new T.PointLight('#ffffff',0,15,1.7)
  w.scene.add(lamp);w.flares.push(lamp)
  const tone=new T.Color()
  let born=-100,surge=0,next=9,above=false
  const run=(t:number,strong:boolean)=>{
    if(strong&&t-born<7)return
    born=t;surge=strong?1:.5
    if(strong)w.play('shimmer',{x:0,y:4,z:10},.8)
  }
  w.resonance.heard(()=>run(w.u.tm.value,true))
  w.tick((t,dt)=>{
    const eye=w.camera.position
    // Setting foot on the rear staircase calls the wave up after the visitor.
    const climbing=eye.z<-12.2&&eye.y>2.1
    if(climbing&&!above&&w.presence.active)run(t,true)
    above=climbing
    if(t>next){next=t+24+6*sin(t);if(t-born>12)run(t,false)}
    const age=t-born,span=surge>.9?5.2:8
    const k=age/span
    front.value=-1+11.5*k
    power.value=k<1.15?T.MathUtils.damp(power.value,surge,5,dt):T.MathUtils.damp(power.value,0,1.6,dt)
    shell.visible=floor.visible=power.value>.004
    lamp.visible=shell.visible
    if(!lamp.visible)return
    const z=13-4*front.value
    lamp.position.set(0,Math.max(4.2,3.6+w.floor(0,z)),z)
    lamp.color.copy(tone.setHSL((.62+front.value*.11)%1,.8,.62))
    lamp.intensity=power.value*30
  })
}

/** Threads of starlight that climb from the organ pipes when a register sounds. */
export function starlightFilaments(w:World,ramp:string[],pipes:[number,number,number][]){
  const reach=10.5
  const base:number[]=[],corner:number[]=[],note:number[]=[],seed:number[]=[],index:number[]=[]
  pipes.forEach(([x,y,z],i)=>{
    const k=Math.min(7,Math.floor(i/pipes.length*8))
    for(const [u,vv] of [[-1,0],[1,0],[1,1],[-1,1]]){base.push(x,y,z);corner.push(u,vv);note.push(k);seed.push((i*.618)%1)}
    index.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(base,3))
  g.setAttribute('corner',new T.Float32BufferAttribute(corner,2))
  g.setAttribute('note',new T.Float32BufferAttribute(note,1))
  g.setAttribute('seed',new T.Float32BufferAttribute(seed,1))
  g.setIndex(index)
  const hits={value:new Array(8).fill(-100)}
  const threads=new T.Mesh(g,new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,hits,ramp:{value:ramp.slice(0,8).map(c=>new T.Color(c))}},
    vertexShader:/* glsl */`
      attribute vec2 corner;attribute float note,seed;
      uniform float tm,hits[8];uniform vec3 ramp[8];
      varying vec2 v;varying float age,s;varying vec3 tone;
      void main(){
        int k=int(note);
        age=tm-hits[k];tone=ramp[k];v=corner;s=seed;
        vec3 side=normalize(cross(vec3(0.,1.,0.),cameraPosition-position));
        // The thread leans and wavers a little as it climbs.
        float h=corner.y*${reach.toFixed(1)};
        vec3 p=position+vec3(0.,h,0.)+side*corner.x*.2
          +vec3(sin(h*.9+seed*30.+tm*.7),0.,cos(h*.7+seed*17.+tm*.5))*.05*h*.3;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:/* glsl */`
      varying vec2 v;varying float age,s;varying vec3 tone;uniform float tm;
      void main(){
        if(age<0.||age>5.5)discard;
        float h=v.y*${reach.toFixed(1)};
        float head=h-age*(3.6+1.6*s);
        // A bright head climbs; a hair of light lingers along its path.
        float spark=exp(-head*head*1.4);
        float trail=smoothstep(.3,-.4,head)*exp(-max(-head,0.)*.24)*(1.-smoothstep(3.,5.5,age));
        float core=exp(-v.x*v.x*26.),halo=exp(-v.x*v.x*3.5);
        float bead=.7+.3*sin(h*9.-tm*5.+s*20.);
        float a=(spark*(core+.6*halo)*1.9+trail*(core+.12*halo)*.95*bead)*(1.-smoothstep(.82,1.,v.y))*smoothstep(0.,.03,v.y);
        gl_FragColor=vec4(mix(tone,vec3(1.),.4*core+.3*spark),a);
      }`}))
  threads.frustumCulled=false;threads.name='Starlight filaments'
  w.scene.add(threads)
  return (i:number)=>{if(i>=0&&i<8)hits.value[i]=w.u.tm.value}
}

/** Four beams leave the pyramid apexes and meet in a star above the basin. */
export function apexBeams(w:World,apexes:[number,number,number][],rite:{value:number}){
  const focus=new T.Vector3()
  for(const [x,,z] of apexes){focus.x+=x/apexes.length;focus.z+=z/apexes.length}
  focus.y=Math.max(...apexes.map(a=>a[1]))+11
  const m=new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,rite},
    vertexShader:`varying vec2 v;varying vec3 n,e;void main(){v=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader:/* glsl */`
      varying vec2 v;varying vec3 n,e;uniform float tm,rite;
      void main(){
        float facing=abs(dot(normalize(n),normalize(e)));
        // The light climbs out of each finial before the four meet.
        float reach=smoothstep(0.,.3,rite*1.35-v.y);
        float run=.72+.28*sin(v.y*26.-tm*3.2);
        vec3 c=mix(vec3(1.,.78,.42),vec3(1.,.62,.8),v.y);
        gl_FragColor=vec4(c,pow(facing,2.4)*reach*run*.62*rite);
      }`})
  const up=new T.Vector3(0,1,0),from=new T.Vector3(),dir=new T.Vector3()
  const group=new T.Group()
  for(const [x,y,z] of apexes){
    from.set(x,y,z);dir.subVectors(focus,from)
    const length=dir.length()
    for(const [r0,r1] of [[.05,.11],[.2,.42]]){
      const beam=new T.Mesh(new T.CylinderGeometry(r0,r1,length,14,1,true),m)
      beam.position.copy(from).addScaledVector(dir,.5)
      beam.quaternion.setFromUnitVectors(up,dir.clone().normalize())
      group.add(beam)
    }
  }
  const star=new T.Sprite(new T.SpriteMaterial({...additive,color:'#ffd9c4',opacity:0,
    map:(()=>{
      const c=document.createElement('canvas');c.width=c.height=128
      const x=c.getContext('2d')!,glow=x.createRadialGradient(64,64,0,64,64,64)
      glow.addColorStop(0,'rgba(255,255,255,1)');glow.addColorStop(.14,'rgba(255,224,190,.6)')
      glow.addColorStop(.5,'rgba(255,150,190,.12)');glow.addColorStop(1,'rgba(255,150,190,0)')
      x.fillStyle=glow;x.fillRect(0,0,128,128)
      return new T.CanvasTexture(c)
    })()}))
  star.position.copy(focus);star.scale.setScalar(13)
  group.add(star);group.name='Apex convergence';group.visible=false
  w.scene.add(group)
  const last=new T.Vector3(1e3,0,0)
  let still=0,until=-100,rested=false
  w.resonance.heard(()=>{until=w.u.tm.value+9})
  w.tick((t,dt)=>{
    const eye=w.camera.position
    const moved=hypot(eye.x-last.x,eye.y-last.y,eye.z-last.z)
    last.copy(eye)
    // Eight seconds of stillness is its own invitation.
    still=moved>.012?0:still+dt
    if(still<1)rested=false
    if(still>8&&!rested){rested=true;until=t+10;w.play('swell',{x:focus.x,y:6,z:focus.z},.6)}
    const on=t<until
    rite.value=T.MathUtils.damp(rite.value,on?1:0,on?.75:.45,dt)
    group.visible=rite.value>.004
    star.material.opacity=rite.value*rite.value*(.8+.2*sin(t*2.3))
    star.scale.setScalar(9+5*rite.value)
  })
}

/** Low rolls of rose-gold cloud that run beside the causeway at the ankle. */
export function cloudRibbons(w:World){
  const m=(layer:number,pace:number,strength:number)=>new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{tm:w.u.tm,grain:{value:pigmentMap},bloom:w.resonance.bloom,layer:{value:layer},pace:{value:pace},strength:{value:strength}},
    vertexShader:/* glsl */`
      varying vec3 wp,n;uniform float tm,layer,pace;uniform sampler2D grain;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        n=normalize(mat3(modelMatrix)*normal);
        // The roll swells and thins along its length as it drifts.
        float puff=texture2D(grain,vec2(layer,p.z*.035+tm*pace)).r;
        p.xyz+=n*(puff-.45)*.2;
        p.y=max(p.y,.02);
        wp=p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:/* glsl */`
      varying vec3 wp,n;uniform float tm,bloom,layer,pace,strength;uniform sampler2D grain;
      void main(){
        vec3 view=normalize(cameraPosition-wp);
        // Soft at the silhouette, so each roll has body and no edge.
        float body=pow(clamp(abs(dot(normalize(n),view)),0.,1.),1.7);
        float a=texture2D(grain,vec2(wp.x*.3+layer,wp.z*.11+tm*pace)).r;
        float b=texture2D(grain,vec2(wp.y*.9-layer,wp.z*.27-tm*pace*.6)).g;
        float wisp=smoothstep(.08,.6,a*.6+b*.4);
        float ends=smoothstep(-20.,-17.,wp.z)*smoothstep(28.,25.,wp.z);
        float crossing=smoothstep(2.7,4.8,abs(wp.z-3.));
        float close=smoothstep(.6,2.4,distance(wp,cameraPosition));
        float lift=smoothstep(0.,.5,wp.y);
        // Rose in the shadowed foot, gold where the low sun catches the crest.
        vec3 c=mix(vec3(.95,.5,.6),vec3(1.,.8,.55),lift*(.55+.45*b))*(1.08+.3*bloom);
        gl_FragColor=vec4(c,body*wisp*ends*crossing*close*strength*(1.+.4*bloom));
      }`})
  const roll=(x:number,y:number,radius:number,layer:number,pace:number,strength:number)=>{
    const g=new T.CylinderGeometry(radius,radius,48,14,96,true).rotateX(pi/2).scale(1.5,.8,1)
    const ribbon=w.mesh(g,m(layer,pace,strength),x,y,4)
    ribbon.castShadow=false;ribbon.name='Cloud ribbon';ribbon.renderOrder=2
  }
  for(const side of [-1,1]){
    roll(side*2.72,.2,.36,.13+side*.2,.009*side,1.)
    roll(side*3.25,.15,.27,.61+side*.2,-.006*side,.85)
    roll(side*2.25,.11,.18,.87+side*.2,.013*side,.7)
  }
}
