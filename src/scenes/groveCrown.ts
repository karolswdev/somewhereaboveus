import * as T from 'three'
import type {World,Pt} from '../world'
import {pigmentMap} from '../materials/pigment'

const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending} as const
const col=(c:string)=>({value:new T.Color(c)})

export type Room={
  depth?:number,hue?:string,
  /** Lamp position on the pane in metres from its centre. */
  lamp?:[number,number],
  /** Spacing of silhouetted interior columns; 0 for none. */
  columns?:number,
  /** Width of the gathered curtain at each jamb; 0 for none. */
  curtains?:number,
  seed?:number
}
/** Lit rooms behind glass. Every pane is a flat sheet, but the back wall,
 * a row of columns, the curtains and the lamp halo are traced at their own
 * depths, so the interior slides against the mullions as the visitor moves.
 * Dream Resonance makes every lamp in the realm swell together. */
export function interiors(w:World){
  const fog=w.scene.fog as T.Fog|null
  const m=new T.ShaderMaterial({
    uniforms:{tm:w.u.tm,bloom:w.resonance.bloom,wave:w.resonance.wave,pigment:{value:pigmentMap},
      haze:{value:fog?.color??new T.Color('#354f9f')},extent:{value:new T.Vector2(fog?.near??20,fog?.far??80)}},
    vertexShader:`
      attribute vec4 room,decor;attribute vec3 hue;
      varying vec3 ray,tone,wp;varying vec2 p;varying vec4 cell,trim;varying float range;
      void main(){
        p=position.xy;cell=room;trim=decor;tone=hue;
        vec4 world=modelMatrix*vec4(position,1.);wp=world.xyz;
        vec3 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
        ray=position-eye;
        vec4 q=viewMatrix*world;range=length(q.xyz);
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`
      varying vec3 ray,tone,wp;varying vec2 p;varying vec4 cell,trim;varying float range;
      uniform vec4 wave;uniform float tm,bloom;uniform sampler2D pigment;uniform vec3 haze;uniform vec2 extent;
      void main(){
        vec3 d=normalize(ray);
        d.z=min(d.z,-.06);
        float depth=cell.z,seed=cell.w;
        vec2 half_=cell.xy*.5;
        // Each room's lamps leap as the resonance front reaches its window.
        float age=tm-wave.w,front=distance(wp,wave.xyz)-age*6.5;
        float flare=age>0.&&age<7.?exp(-front*front*.08)*(1.-smoothstep(3.,7.,age)):0.;
        float glow=1.+.55*bloom+1.3*flare+.03*sin(tm*1.7+seed*9.);
        // Back wall, with a dado and the shadowed returns of the side walls.
        vec2 back=p+d.xy*(depth/-d.z);
        vec2 b=back/half_;
        float beyond=max(abs(b.x),abs(b.y));
        float plaster=texture2D(pigment,back*.21+seed).r;
        vec3 c=tone*(.36+.42*exp(-dot(b*vec2(.7,1.),b*vec2(.7,1.)))+.1*plaster);
        c*=1.-.22*smoothstep(-.42,-.5,b.y);
        c=mix(c,tone*vec3(.96,.7,.5)*(.7+.12*plaster),smoothstep(.98,1.3,beyond));
        // The lamp is a point in the room: its halo is the ray's closest approach.
        vec3 o=vec3(p,0.),lamp=vec3(trim.xy,-depth*.52);
        vec3 near=o+d*dot(lamp-o,d)-lamp;
        float away=dot(near,near);
        vec3 fire=mix(tone,vec3(1.,.86,.62),.72);
        c+=fire*(exp(-away*34.)*1.7+exp(-away*3.6/(depth*depth))*.5)*glow;
        c+=tone*.3*exp(-dot(back-trim.xy,back-trim.xy)*.7)*glow;
        // A file of columns part-way back.
        if(trim.z>0.){
          vec2 q=p+d.xy*(depth*.62/-d.z);
          float shaft=abs(fract(q.x/trim.z+.5+seed)-.5)*trim.z;
          float body=(1.-smoothstep(.085,.105,shaft))*step(abs(q.y),half_.y*1.5)*(1.-smoothstep(1.,1.5,abs(q.x)/half_.x));
          float round_=.55+.45*smoothstep(.0,.1,shaft);
          c=mix(c,tone*vec3(.46,.3,.3)*.5*round_,body*.94);
        }
        // Gathered curtains just behind the glass.
        if(trim.w>0.){
          vec2 q=p+d.xy*(depth*.16/-d.z);
          float jamb=half_.x-abs(q.x)+.06*sin(q.y*2.1+seed*5.);
          float hang=1.-smoothstep(trim.w*(.78+.22*smoothstep(-half_.y,half_.y,q.y)),trim.w*1.04,jamb);
          hang*=step(-.05,jamb+.3);
          float pleat=.5+.5*cos(q.x*44.+sin(q.y*1.3+seed)*1.6);
          vec3 cloth=mix(tone*vec3(.74,.36,.3),tone*vec3(1.,.62,.42),pleat*pleat)*(.34+.3*glow*pleat);
          c=mix(c,cloth,hang*.93);
        }
        // Seen along the wall, the glass itself holds the room's light.
        c+=tone*vec3(1.,.8,.56)*.42*pow(1.-abs(normalize(ray).z),2.5)*glow;
        c*=.92+.08*texture2D(pigment,p*.6+seed).g;
        gl_FragColor=vec4(mix(c,haze,smoothstep(extent.x,extent.y,range)*.9),1.);
      }`})
  let made=0
  const dress=(g:T.BufferGeometry,width:number,height:number,{depth=1.6,hue='#ffb04a',lamp=[0,height*.22],columns=0,curtains=0,seed}:Room)=>{
    const n=g.attributes.position.count,tone=new T.Color(hue)
    const room=new Float32Array(n*4),decor=new Float32Array(n*4),tint=new Float32Array(n*3)
    const k=seed??(made*.618+.13)%1
    for(let i=0;i<n;i++){
      room.set([width,height,depth,k],i*4)
      decor.set([lamp[0],lamp[1],columns,curtains],i*4)
      tint.set([tone.r,tone.g,tone.b],i*3)
    }
    g.setAttribute('room',new T.BufferAttribute(room,4))
    g.setAttribute('decor',new T.BufferAttribute(decor,4))
    g.setAttribute('hue',new T.BufferAttribute(tint,3))
    made++
    return g
  }
  /** A rectangular pane centred on (x,y,z), facing +Z before `yaw`. */
  const pane=(x:number,y:number,z:number,width:number,height:number,yaw=0,room:Room={})=>{
    const mesh=w.mesh(dress(new T.PlaneGeometry(width,height),width,height,room),m,x,y,z)
    mesh.rotation.y=yaw;mesh.castShadow=false
    return mesh
  }
  /** Any flat outline (an oval, an arch) drawn in metres about its centre. */
  const shaped=(g:T.BufferGeometry,x:number,y:number,z:number,width:number,height:number,yaw=0,room:Room={})=>{
    const mesh=w.mesh(dress(g,width,height,room),m,x,y,z)
    mesh.rotation.y=yaw;mesh.castShadow=false
    return mesh
  }
  return {pane,shaped,material:m}
}

export type Swarm={count:number,centre:Pt,size:Pt,tint:string,tint2?:string,
  /** Metres per second; the swarm wraps inside its box along this heading. */
  drift?:Pt,pixels?:number,blink?:number,energy?:{value:number}|number,wander?:number}
/** Fireflies: slow travellers that blink, wander and wrap inside a box.
 * They flare as the Dream Resonance front passes through them. */
export function fireflies(w:World,o:Swarm){
  const seeds=new Float32Array(o.count*3),phase=new Float32Array(o.count)
  for(let i=0;i<o.count;i++){
    seeds[i*3]=w.rand();seeds[i*3+1]=w.rand();seeds[i*3+2]=w.rand()
    phase[i]=w.rand()
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(seeds,3))
  g.setAttribute('phase',new T.BufferAttribute(phase,1))
  const energy=typeof o.energy==='object'?o.energy:{value:o.energy??1}
  const points=new T.Points(g,new T.ShaderMaterial({...additive,
    uniforms:{tm:w.u.tm,energy,centre:{value:new T.Vector3(...o.centre)},size:{value:new T.Vector3(...o.size)},
      drift:{value:new T.Vector3(...(o.drift??[0,0,0]))},a:col(o.tint),b:col(o.tint2??o.tint),
      pixels:{value:o.pixels??34},blink:{value:o.blink??.75},wander:{value:o.wander??.5},wave:w.resonance.wave},
    vertexShader:`
      attribute float phase;
      uniform float tm,energy,pixels,blink,wander;uniform vec3 centre,size,drift;uniform vec4 wave;
      varying float e,hue;
      void main(){
        vec3 u=fract(position+drift*tm*(.6+.8*phase)/size);
        vec3 p=centre+(u-.5)*size;
        float a=tm*(.23+.31*phase)+phase*61.;
        p+=wander*vec3(sin(a)+.5*sin(a*2.3+1.),.45*sin(a*1.7+2.),cos(a*.87)+.5*cos(a*1.9));
        vec3 rim=smoothstep(vec3(0.),vec3(.07),u)*(1.-smoothstep(vec3(.93),vec3(1.),u));
        vec4 q=modelViewMatrix*vec4(p,1.);
        float d=-q.z;
        float pulse=pow(.5+.5*sin(tm*(.8+1.5*phase)+phase*37.),mix(1.,7.,blink));
        float age=tm-wave.w,front=length(p-wave.xyz)-age*6.5;
        float flare=age>0.&&age<7.?exp(-front*front*.2)*(1.-smoothstep(3.,7.,age)):0.;
        e=energy*rim.x*rim.y*rim.z*(.1+1.5*pulse+2.6*flare)*smoothstep(.3,1.8,d);
        hue=phase;
        gl_PointSize=clamp(pixels*(.5+.7*phase)*(1.+flare)/max(1.,d),2.4,12.);
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`
      uniform vec3 a,b;varying float e,hue;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(mix(a,b,step(.55,hue)),e*(exp(-r*r*9.)+.26*exp(-r*r*2.4))*step(r,1.));
      }`}))
  points.frustumCulled=false;points.name='Fireflies'
  w.scene.add(points)
  return {points,energy}
}

/** A cone of lamplight under every lantern in a list, with its pool on the
 * ground. One instanced draw for the cones and one for the pools. */
export function lampCones(w:World,lamps:Pt[],ground:number,tint:string,spread=1.05,strength=.5,inset=0){
  const power={value:strength}
  const uniforms={tm:w.u.tm,tint:col(tint),power,bloom:w.resonance.bloom,pigment:{value:pigmentMap}}
  const cone=new T.InstancedMesh(new T.CylinderGeometry(.11,spread,1,28,1,true),new T.ShaderMaterial({...additive,side:T.DoubleSide,
    uniforms,vertexShader:`varying vec3 wp,N;varying vec2 v;
      void main(){v=uv;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);wp=p.xyz;
        N=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp,N;varying vec2 v;uniform float tm,power,bloom;uniform vec3 tint;uniform sampler2D pigment;
      void main(){
        vec3 eye=cameraPosition-wp;
        float facing=pow(abs(dot(normalize(N),normalize(eye))),2.4);
        float dust=texture2D(pigment,vec2(atan(N.x,N.z)*.3+wp.z*.07,v.y*.5+tm*.017)).g;
        float a=facing*(.35+.65*v.y)*smoothstep(0.,.5,v.y)*(.7+.7*dust);
        gl_FragColor=vec4(tint,a*power*(1.+1.5*bloom)*smoothstep(.25,1.6,length(eye)));
      }`}),lamps.length)
  const pool=new T.InstancedMesh(new T.PlaneGeometry(spread*3.1,spread*3.1).rotateX(-Math.PI/2),new T.ShaderMaterial({...additive,
    uniforms,vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform float power,bloom;uniform vec3 tint;
      void main(){float r=dot(v,v);gl_FragColor=vec4(tint,(exp(-r*5.)*.7+exp(-r*1.6)*.3)*(1.-smoothstep(.8,1.,r))*power*.8*(1.+1.5*bloom));}`}),lamps.length)
  const m=new T.Matrix4()
  lamps.forEach(([x,y,z],i)=>{
    const h=y-ground
    cone.setMatrixAt(i,m.makeScale(1,h,1).setPosition(x,ground+h/2,z))
    pool.setMatrixAt(i,m.makeTranslation(x-Math.sign(x)*inset,ground+.03,z))
  })
  for(const mesh of [cone,pool]){mesh.frustumCulled=false;mesh.renderOrder=2;w.scene.add(mesh)}
  cone.name='Lamp cones';pool.name='Lamp pools'
  return power
}
