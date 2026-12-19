import * as T from 'three'
import type {World,Pt} from '../world'
import {crown,gilt,brassTone,cast} from '../materials/crown'
import {gateCut} from '../materials/surfaces'
import {pigmentMap} from '../materials/pigment'

// Crown pieces shared by the four ceremonial rooms: living velvet, veined
// marble, planetary glass, censers, the looping procession and the chapel's
// harmonic rings.
const pi=Math.PI
const col=(c:string)=>({value:new T.Color(c)})
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending} as const

/** Sculpted velvet that breathes. A gust follows each Dream Resonance front. */
export function velvet(w:World,capacity:number,billow=.06){
  const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide})
  cloth.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{seconds:w.u.tm,wave:w.resonance.wave,bloom:w.resonance.bloom})
    shader.vertexShader='uniform float seconds;uniform vec4 wave;varying float falling,gust;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      falling=position.y*.1;
      vec3 home=instanceMatrix[3].xyz;
      float loose=pow(max(0.,1.-falling),1.5);
      float sway=seconds*.42+home.x*.19+home.z*.23;
      float age=seconds-wave.w;
      float front=length(home-wave.xyz)-age*6.5;
      gust=age>0.&&age<8.?exp(-front*front*.07)*(1.-smoothstep(4.,8.,age)):0.;
      float breath=sin(sway+position.x*1.7+falling*3.2)+.5*sin(sway*1.7-position.x*3.1+falling*7.);
      transformed.z+=(${billow.toFixed(3)}*breath+gust*.34*sin(position.x*2.+falling*5.-age*5.))*loose;
      transformed.x+=${(billow*.5).toFixed(3)}*sin(sway*.8+falling*4.)*loose;
      #include <project_vertex>`)
    shader.fragmentShader='uniform float bloom;varying float falling,gust;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.3);
      float gradient=.55+.7*smoothstep(0.,.4,falling)-.14*smoothstep(.75,1.,falling);
      outgoingLight=(outgoingLight+diffuseColor.rgb*.11)*gradient;
      outgoingLight+=(vec3(.13,.09,.17)+diffuseColor.rgb*.6)*edge*(1.+1.6*gust+.5*bloom);
      #include <opaque_fragment>`)
  }
  cloth.customProgramCacheKey=()=>'crown-velvet'+billow
  gateCut(w,cloth)
  const bolts=new T.InstancedMesh(crown('Drape'),cloth,capacity)
  bolts.count=0;bolts.name='Billowing velvet'
  bolts.castShadow=bolts.receiveShadow=true;bolts.frustumCulled=false
  w.scene.add(bolts)
  const m=new T.Matrix4(),s=new T.Vector3(),c=new T.Color()
  /** `y` is the hem; the drape is `h` tall and `width` wide at the hem. */
  return (x:number,y:number,z:number,width:number,h:number,color:string,yaw=0,depth=1)=>{
    const i=bolts.count++
    bolts.setMatrixAt(i,m.makeRotationY(yaw).scale(s.set(width/3,h/10,depth)).setPosition(x,y,z))
    bolts.setColorAt(i,c.set(color))
  }
}

/** Polished marble with pale veins in world space; hue comes per instance. */
export function marble(w:World,vein='#ffd9c4',rough=.3){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:rough,side:T.DoubleSide})
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{pigment:{value:pigmentMap},vein:col(vein),bloom:w.resonance.bloom})
    shader.vertexShader='varying vec3 stone;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 sp=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      sp=instanceMatrix*sp;
      #endif
      stone=(modelMatrix*sp).xyz;
      #include <project_vertex>`)
    shader.fragmentShader='varying vec3 stone;uniform sampler2D pigment;uniform vec3 vein;uniform float bloom;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q=vec2(stone.x+stone.z*.73,stone.y*.4+stone.z*.21)*.09;
      float ma=texture2D(pigment,q+texture2D(pigment,q*.45).ra*.28).r;
      float mb=texture2D(pigment,q*2.1+.37).g;
      float veins=pow(clamp(1.-abs(ma-mb)*4.2,0.,1.),7.);
      diffuseColor.rgb=mix(diffuseColor.rgb*(.66+.6*ma),vein,veins*.5);`)
      .replace('#include <opaque_fragment>',`
      float polish=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.6);
      outgoingLight+=diffuseColor.rgb*(.07+.3*polish)+vec3(1.,.62,.3)*polish*bloom*.5;
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=>'crown-marble'
  return m
}

/** A banded glass planet seen through a round window. */
export function planetGlass(w:World,tint:string,deep:string,seed:number){
  return new T.ShaderMaterial({
    uniforms:{tm:w.u.tm,pigment:{value:pigmentMap},a:col(tint),b:col(deep),bloom:w.resonance.bloom,seed:{value:seed}},
    vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float tm,bloom,seed;uniform vec3 a,b;uniform sampler2D pigment;
      void main(){
        float r=length(v);
        float z=sqrt(max(0.,1.-r*r));
        // Wrap the disc onto a sphere so the bands bow toward the limb.
        vec2 globe=vec2(atan(v.x,z)*.32+tm*(.004+.011*bloom)+seed,asin(clamp(v.y,-1.,1.))*.64+seed*.7);
        float warp=texture2D(pigment,globe*vec2(.3,.5)+.3).r-.5;
        float bands=texture2D(pigment,vec2(globe.x*.1+warp*.05,globe.y*.42+warp*.07)).g;
        float storm=texture2D(pigment,globe*.7+warp*.2).r;
        vec3 c=mix(b,a,smoothstep(.25,.75,bands+.16*storm-.06));
        c*=.3+.62*z;                               // limb darkening
        c+=a*pow(1.-z,3.)*.55;                     // light gathered in the glass rim
        vec2 g=v-vec2(-.36,.42);
        c+=vec3(1.,.97,.92)*exp(-dot(g,g)*26.)*.22; // a single soft glint
        gl_FragColor=vec4(c*(.92+.7*bloom),1.);
      }`})
}

/** Slow nebula for a night ceiling or a hanging veil. */
export function nebula(w:World,a:string,b:string,c:string,strength=.5,scale=.05){
  return new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,pigment:{value:pigmentMap},a:col(a),b:col(b),c:col(c),strength:{value:strength},bloom:w.resonance.bloom},
    vertexShader:`varying vec2 v;varying vec3 wp;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec2 v;varying vec3 wp;uniform float tm,strength,bloom;uniform vec3 a,b,c;uniform sampler2D pigment;
      void main(){
        vec2 p=(wp.xz+wp.y*vec2(.3,.6))*${scale.toFixed(4)};
        float t=tm*.0021;
        vec2 warp=texture2D(pigment,p*.7+vec2(t,-t)).ra-.5;
        float cloud=texture2D(pigment,p+warp*.3+vec2(-t*.6,t*.3)).r;
        float lace=texture2D(pigment,p*2.6-warp*.2+t).g;
        float hue=texture2D(pigment,p*.4+.2-t*.4).g;
        float body=smoothstep(.15,1.05,cloud*.85+.3*lace);body*=body;
        vec3 tintc=mix(mix(a,b,smoothstep(.3,.6,hue)),c,smoothstep(.55,.85,hue));
        vec2 e=v*2.-1.;
        float mask=(1.-smoothstep(.6,1.,abs(e.x)))*(1.-smoothstep(.7,1.,abs(e.y)));
        gl_FragColor=vec4(tintc,body*(.6+.5*lace)*mask*strength*(1.+.9*bloom));
      }`})
}

/** Four-pointed stars that twinkle, and flare as a resonance front passes. */
export function fourPointStars(w:World,count:number,centre:Pt,size:Pt,tint='#f2f0ff',tint2='#ffe6b8',pixels=120){
  const pos=new Float32Array(count*3),seed=new Float32Array(count)
  for(let i=0;i<count;i++){
    pos[i*3]=centre[0]+(w.rand()-.5)*size[0];pos[i*3+1]=centre[1]+(w.rand()-.5)*size[1];pos[i*3+2]=centre[2]+(w.rand()-.5)*size[2]
    seed[i]=w.rand()
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('seed',new T.BufferAttribute(seed,1))
  const points=new T.Points(g,new T.ShaderMaterial({...additive,
    uniforms:{tm:w.u.tm,wave:w.resonance.wave,a:col(tint),b:col(tint2),pixels:{value:pixels}},
    vertexShader:`attribute float seed;uniform float tm,pixels;uniform vec4 wave;varying float e,hue;
      void main(){
        vec4 q=modelViewMatrix*vec4(position,1.);
        float age=tm-wave.w;
        float front=length(position-wave.xyz)-age*6.5;
        float flare=age>0.&&age<7.?exp(-front*front*.16)*(1.-smoothstep(3.,7.,age)):0.;
        float twinkle=pow(.5+.5*sin(tm*(.7+2.1*seed)+seed*70.),3.);
        e=(.25+.75*twinkle)*(.4+.6*seed)+1.6*flare;
        hue=fract(seed*7.3);
        gl_PointSize=clamp(pixels*(.35+.9*seed*seed)*(1.+.8*flare)/max(1.,-q.z),2.,26.);
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`uniform vec3 a,b;varying float e,hue;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float r=length(p);
        float rays=exp(-abs(p.x)*22.)*exp(-abs(p.y)*2.6)+exp(-abs(p.y)*22.)*exp(-abs(p.x)*2.6);
        float core=exp(-r*r*34.);
        gl_FragColor=vec4(mix(a,b,hue),e*(rays*.85+core)*(1.-smoothstep(.8,1.,r)));
      }`}))
  points.frustumCulled=false;points.name='Four-point stars'
  w.scene.add(points)
  return points
}

/** Pierced brass censers that swing from a row of hanging points, each
 * trailing a wisp of incense that remembers where the censer has been. */
export function censers(w:World,hooks:Pt[],scale=1.1){
  const amp={value:.2},rate=.9,drop=.86*scale
  const brass=gilt(w,brassTone)
  const ember=new T.MeshBasicMaterial({color:'#ffb45c'})
  const swing=hooks.map(([x,y,z],i)=>{
    const body=cast(w,'Censer',brass,x,y,z,scale)
    body.castShadow=true
    const coal=new T.Mesh(new T.SphereGeometry(.1,10,8),ember)
    coal.position.y=-.86;body.add(coal)
    w.glow('#ff9a4a',x,y-drop,z,1.5,.3)
    return {body,phase:i*2.17+w.rand()*1.4}
  })
  const each=96,count=hooks.length*each
  const pivot=new Float32Array(count*3),seed=new Float32Array(count*3)
  for(let i=0;i<count;i++){
    const k=Math.floor(i/each)
    pivot.set(hooks[k],i*3)
    seed[i*3]=swing[k].phase;seed[i*3+1]=(i%each)/each+w.rand()*.01;seed[i*3+2]=w.rand()
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pivot,3))
  g.setAttribute('seed',new T.BufferAttribute(seed,3))
  const smoke=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{tm:w.u.tm,amp,tint:col('#d9cde6'),warm:col('#ffc891'),bloom:w.resonance.bloom},
    vertexShader:`attribute vec3 seed;uniform float tm,amp;varying float a,heat;
      void main(){
        float life=9.;
        float age=fract(seed.y+tm/life)*life;
        // Where the censer hung when this breath of smoke left it.
        float th=amp*sin(${rate.toFixed(2)}*(tm-age)+seed.x);
        vec3 p=position+${drop.toFixed(3)}*vec3(sin(th),-cos(th),0.);
        float curl=age*(.5+seed.z);
        // A draught toward the apse draws each wisp out along the nave.
        p.y+=age*(.07+.05*seed.z)+.012*age*age+.1;
        p.x+=.035*age*sin(curl*1.3+seed.z*20.)+.012*age*age*sin(seed.x+age*.4);
        p.z+=.03*age*cos(curl*1.1+seed.z*33.)-.2*age-.008*age*age;
        vec4 q=modelViewMatrix*vec4(p,1.);
        a=smoothstep(0.,.5,age)*pow(1.-age/life,1.6);
        heat=1.-smoothstep(0.,1.4,age);
        gl_PointSize=clamp((34.+46.*age)/max(1.,-q.z),1.,60.);
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`uniform vec3 tint,warm;uniform float bloom;varying float a,heat;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(mix(tint,warm,heat*(.5+.5*bloom)),a*exp(-r*r*3.2)*(.3+.16*bloom)*step(r,1.));
      }`}))
  smoke.frustumCulled=false;smoke.name='Incense'
  w.scene.add(smoke)
  let stirred=0
  w.tick((t,dt)=>{
    // A sounded note sets every censer swinging wider, then lets it settle.
    stirred=T.MathUtils.damp(stirred,w.resonance.bloom.value,w.resonance.bloom.value>stirred?2.4:.35,Math.min(dt,.1))
    amp.value=.2+.34*stirred
    ember.color.setRGB(1+1.6*stirred,.7+.5*stirred,.36+.2*stirred)
    for(const {body,phase} of swing)body.rotation.z=amp.value*Math.sin(rate*t+phase)
  })
}

/** Cloaked figures gliding in an endless file from `from` to `to` along z,
 * dissolving into the mist at both thresholds. */
export function processional(w:World,tints:string[],count:number,from:number,to:number,offset:number,speed=.5){
  const length=from-to
  const walkers=Array.from({length:count},(_,k)=>{
    const group=w.figure(k%2?offset:-offset,0,from,tints[k%tints.length],pi)
    const robe=group.children[0] as T.Mesh
    const cloth=robe.material as T.MeshStandardMaterial
    cloth.transparent=true
    return {group,cloth,lead:2.4+k*length/count,extras:group.children.slice(1)}
  })
  w.tick(t=>{
    for(const {group,cloth,lead,extras} of walkers){
      const z=from-(t*speed+lead)%length
      group.position.z=z
      const seen=T.MathUtils.smoothstep(from-z,0,3.2)*T.MathUtils.smoothstep(z-to,0,4.6)
      cloth.opacity=seen
      group.visible=seen>.004
      for(const part of extras)part.visible=seen>.6
    }
  })
}

/** Light that runs down a row of floor discs: a slow guiding pulse toward the
 * far end, and a bright ring on each disc as a resonance front crosses it. */
export function discRunway(w:World,x:number,z0:number,z1:number,pitch:number,radius:number,tint:string){
  const m=new T.ShaderMaterial({...additive,
    uniforms:{tm:w.u.tm,wave:w.resonance.wave,tint:col(tint)},
    vertexShader:`varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp;uniform float tm;uniform vec4 wave;uniform vec3 tint;
      void main(){
        float cell=floor((wp.z-(${z1.toFixed(2)}))/${pitch.toFixed(2)}+.5);
        float cz=cell*${pitch.toFixed(2)}+(${z1.toFixed(2)});
        float d=length(vec2(wp.x-(${x.toFixed(2)}),wp.z-cz))/${radius.toFixed(3)};
        float disc=1.-smoothstep(.9,1.,d);
        float rim=exp(-(d-.93)*(d-.93)*160.);
        float guide=pow(.5+.5*sin(cz*.42+tm*.9),6.);
        float age=tm-wave.w;
        float front=abs(cz-wave.z)-age*7.;
        float lit=age>0.&&age<9.?exp(-front*front*.09)*(1.-smoothstep(5.,9.,age)):0.;
        gl_FragColor=vec4(tint,disc*(.1*guide+.5*lit)*(1.-.5*d)+rim*(.16*guide+.9*lit));
      }`})
  const mesh=w.mesh(new T.PlaneGeometry(radius*2.3,Math.abs(z0-z1)+radius*2.4),m,x,.046,(z0+z1)/2)
  mesh.rotation.x=-pi/2;mesh.castShadow=false;mesh.userData.live=true
  return mesh
}

type Strike={time:number,note:number,amp:number}
/** The Prism Chapel's halo: rings that orbit the spire, swell outward in
 * harmonic waves when a register sounds, and set the dome arches shimmering
 * at that register's pitch. Returns `strike(note, amp)`. */
export function prismHalo(w:World,ramp:string[],arches:{mesh:T.Mesh,angle:number}[]){
  const tones=ramp.map(c=>new T.Color(c))
  const spec=[[7.1,3.5,.16,.21],[9.,3.05,-.22,-.17],[10.9,2.6,.27,.26],[12.7,2.15,-.2,-.31],[14.3,1.7,.31,.38]]
  const ringShader=(level:{value:number},tone:{value:T.Color},k:number)=>new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms:{tm:w.u.tm,level,tone,ramp:{value:tones}},
    vertexShader:`varying vec2 v;varying vec3 n,e;void main(){v=uv;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);e=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 v;varying vec3 n,e;uniform float tm,level;uniform vec3 tone;uniform vec3 ramp[9];
      void main(){
        float p=fract(v.x*2.+tm*.03+${(k*.17).toFixed(2)})*8.;
        int i=int(floor(p));
        vec3 prism=mix(ramp[i],ramp[i+1],fract(p));
        float facing=abs(dot(normalize(n),normalize(e)));
        float beads=.7+.3*sin(v.x*377.+tm*2.);
        vec3 c=mix(prism,tone,clamp(level*.55,0.,.7));
        gl_FragColor=vec4(c,(.34+.5*facing)*beads*(.5+1.5*level));
      }`})
  const rings=spec.map(([y,r,tilt,spin],k)=>{
    const level={value:0},tone={value:new T.Color('#ffffff')}
    const pivot=new T.Group()
    pivot.position.set(0,y,0)
    const ring=new T.Mesh(new T.TorusGeometry(r,.05,10,160),ringShader(level,tone,k))
    ring.rotation.x=pi/2+tilt
    const inner=new T.Mesh(new T.TorusGeometry(r*.93,.016,6,160),ring.material)
    inner.rotation.x=pi/2+tilt
    pivot.add(ring,inner)
    w.scene.add(pivot)
    return {pivot,level,tone,spin,swell:0,speed:0}
  })
  // Rings of light that leave the spire and cross the floor of the chapel.
  const waveGeometry=new T.RingGeometry(.86,1,128,1)
  const waves=Array.from({length:10},()=>{
    const fade={value:0},tone={value:new T.Color()}
    const mesh=new T.Mesh(waveGeometry,new T.ShaderMaterial({...additive,side:T.DoubleSide,uniforms:{fade,tone},
      vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;uniform float fade;uniform vec3 tone;
        void main(){float r=(length(v-.5)*2.-.86)/.14;gl_FragColor=vec4(tone,fade*pow(sin(${pi.toFixed(5)}*clamp(r,0.,1.)),2.));}`}))
    mesh.rotation.x=-pi/2;mesh.visible=false;mesh.frustumCulled=false
    w.scene.add(mesh)
    return {mesh,fade,tone,born:-100,y:0,r0:1,amp:0}
  })
  // Each arch keeps its own shimmer: how bright, and how fast it ripples.
  const shimmer=arches.map(({mesh,angle})=>{
    const level={value:0},pitch={value:0},tone={value:new T.Color()}
    const glass=new T.Mesh(mesh.geometry,new T.ShaderMaterial({...additive,side:T.DoubleSide,
      uniforms:{tm:w.u.tm,pigment:{value:pigmentMap},level,pitch,tone},
      vertexShader:`varying vec3 wp;varying vec2 v;void main(){v=position.xy;vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:`varying vec3 wp;varying vec2 v;uniform float tm,level,pitch;uniform vec3 tone;uniform sampler2D pigment;
        void main(){
          // Higher registers ripple in tighter, quicker bands.
          float bands=.5+.5*sin(v.y*(1.1+.62*pitch)-tm*(2.6+1.3*pitch));
          float glitter=texture2D(pigment,vec2(v.x*.21+wp.x*.03,v.y*.09-tm*.05)).r;
          float edge=smoothstep(.55,1.26,abs(v.x));
          float a=level*(.1+.5*bands*bands*(.4+.9*glitter)+.55*edge);
          gl_FragColor=vec4(mix(tone,vec3(1.),.25*bands),a);
        }`}))
    glass.position.copy(mesh.position).multiplyScalar(.994);glass.position.y=mesh.position.y
    glass.rotation.copy(mesh.rotation);glass.visible=false
    w.scene.add(glass)
    return {glass,level,pitch,tone,angle}
  })
  const strikes:Strike[]=[]
  let cursor=0
  const strike=(note:number,amp=1)=>{
    const time=w.u.tm.value
    strikes.push({time,note,amp})
    if(strikes.length>12)strikes.shift()
    const k=note%rings.length
    const wave=waves[cursor];cursor=(cursor+1)%waves.length
    wave.born=time;wave.y=spec[k][0];wave.r0=spec[k][1];wave.amp=amp
    wave.tone.value.copy(tones[note])
    rings[k].tone.value.copy(tones[note])
  }
  w.tick((t,dt)=>{
    const h=Math.min(dt,.05)
    for(const ring of rings)ring.level.value=0
    for(const s of shimmer)s.level.value=0
    for(const {time,note,amp} of strikes){
      const age=t-time
      if(age<0||age>6)continue
      const k=note%rings.length
      for(const [j,ring] of rings.entries()){
        // The struck ring answers at once; its neighbours follow a beat apart.
        const late=age-.16*Math.abs(j-k)
        if(late<0)continue
        const share=amp*(j===k?1:.5/(Math.abs(j-k)))
        const beat=.5+.5*Math.cos(2*pi*late*(1.1+.28*note))
        ring.level.value+=share*Math.exp(-late*1.05)*(.55+.45*beat)
      }
      for(const s of shimmer){
        // A standing wave around the drum with one more node per register.
        const node=.5+.5*Math.cos(s.angle*(note+1)-age*(1.4+.5*note))
        const level=amp*Math.exp(-age*.95)*T.MathUtils.smoothstep(age,0,.18)*(.25+.75*node)
        if(level>s.level.value*.6){s.pitch.value=note;s.tone.value.lerp(tones[note],.25)}
        s.level.value+=level
      }
    }
    for(const [j,ring] of rings.entries()){
      // A sprung radius, so each wave overshoots and rings down.
      const target=Math.min(1.1,ring.level.value)*.42
      ring.speed+=((target-ring.swell)*46-ring.speed*5.2)*h
      ring.swell+=ring.speed*h
      const breathe=1+.018*Math.sin(t*.6+j*1.9)
      ring.pivot.scale.setScalar(breathe+ring.swell)
      ring.pivot.rotation.y=t*ring.spin*(1+.0)+j*1.3
      ring.pivot.rotation.z=.07*Math.sin(t*.23+j*2.4)
      ring.level.value=Math.min(1.6,ring.level.value)
    }
    for(const s of shimmer){
      s.level.value=Math.min(1.25,s.level.value)
      s.glass.visible=s.level.value>.004
    }
    for(const wave of waves){
      const age=t-wave.born,life=3.4
      wave.mesh.visible=age>=0&&age<life
      if(!wave.mesh.visible)continue
      const u=age/life
      const r=wave.r0+(13.2-wave.r0)*(1-(1-u)**2.2)
      wave.mesh.scale.setScalar(r)
      wave.mesh.position.set(0,wave.y*(1-u)**1.7+.12,0)
      wave.fade.value=wave.amp*.85*T.MathUtils.smoothstep(u,0,.08)*(1-u)**1.5
    }
  })
  return strike
}
