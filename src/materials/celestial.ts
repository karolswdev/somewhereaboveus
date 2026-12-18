import * as T from 'three'
import type {World,Pt} from '../world'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const {scene}=await new GLTFLoader().loadAsync('/models/second.glb')
const models=new Map<string,T.BufferGeometry>()
for(const child of scene.children){
  if(!(child instanceof T.Mesh))continue
  child.geometry.userData.shared=true
  models.set(child.name,child.geometry)
}

const {sin,cos,PI}=Math
function seedStream(n:number){
  return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}


// The four rays share a needle of white light. Keep their penumbra even as
// the geometric tips fall below a pixel, on both large and small displays.
function diamonds(w:World,xyzw:number[],size:number,sky=false){
  const g=new T.BufferGeometry(),p=[],s=[]
  for(let i=0;i<xyzw.length;i+=4){p.push(...xyzw.slice(i,i+3));s.push(xyzw[i+3])}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('weight',new T.Float32BufferAttribute(s,1))
  const m=new T.ShaderMaterial({
    uniforms:{tm:w.u.tm,diameter:{value:size},resolution:{value:720}},
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
    attribute float weight;
    varying float energy,sz;
    uniform float tm,diameter,resolution;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*p;
      float angle=float(gl_VertexID)*23.765;
      float pulse=sin(tm*1.78+angle)+sin(tm*2.83-angle*.69);
      float d=resolution*.5*projectionMatrix[1][1]*diameter*weight/max(.001,-p.z);
      sz=max(3.,d*(1.+.15*pulse));
      energy=(.85+.22*pulse)*smoothstep(.0,.7,d);
      gl_PointSize=sz;
    }`,
    fragmentShader:`
    varying float energy,sz;
    void main(){
      vec2 q=abs(2.*gl_PointCoord-1.);
      float r=length(q);
      float crosslight=sqrt(q.x)+sqrt(q.y)+min(q.x,q.y)*2.1;
      float edge=clamp(1.6/sz,.016,.42);
      float star=1.-smoothstep(.84-edge,.84+edge,crosslight);
      float core=exp(-r*r*min(226.,sz*sz*.17));
      float bloom=exp(-r*5.);
      vec3 rgb=vec3(.11,.18,1.)*bloom+vec3(.72,.72,1.)*(star*2.+core*3.);
      gl_FragColor=vec4(rgb*energy,1.-smoothstep(.72,1.,r));
    }`
  })
  const dots=new T.Points(g,m)
  const viewport=new T.Vector4()
  dots.onBeforeRender=r=>{m.uniforms.resolution.value=r.getCurrentViewport(viewport).w}
  dots.frustumCulled=!sky
  return dots
}

export function diamondSky(w:World,radius=170,count=135){
  const seed=seedStream(4720)
  const stars=[]
  for(let i=0;i<count;i++){
    const t=seed()*Math.PI*2,y=seed()*2-1,r=radius*Math.sqrt(1-y*y)
    stars.push(r*Math.cos(t),y*radius,r*Math.sin(t),.13+.87*seed()**3)
  }
  const sky=diamonds(w,stars,radius*.068,true)
  w.scene.add(sky)
  w.tick(()=>sky.position.copy(w.camera.position))
  return sky
}

type Expression={eyes:T.Vector3,shoulders:T.Matrix3}

function sculpt(w:World,root:T.Group,name:string,song?:{value:number},expression?:Expression){
  const geometry=models.get(name)!
  if(name==='Midnight'){
    const disc=new T.Mesh(geometry,new T.MeshBasicMaterial({color:'#040421',side:T.DoubleSide}))
    disc.name=name
    root.add(disc)
    return
  }
  const polished=['Cowl','Mantle','Silver'].includes(name)
  const wing=name==='Wake',portrait=name==='Visage'||name==='Mask'
  const material=new T.MeshStandardMaterial({
    emissive:song?'#f4e3ff':'#000000',emissiveIntensity:portrait?.023:.088,
    side:T.DoubleSide,vertexColors:true,metalness:name==='Clasp'?.51:polished?.13:0,
    roughness:name==='Clasp'?.27:polished?.19:wing?.36:portrait?.76:.84
  })
  // Three elongated sources reflected in the nacre. They belong to the
  // room rather than the observer, sweeping across the flutes in flight.
  material.customProgramCacheKey=()=>name
  material.onBeforeCompile=shader=>{
    shader.uniforms.song=song??{value:0}
    shader.uniforms.tm=w.u.tm
    if(expression){
      shader.uniforms.gaze={value:expression.eyes}
      shader.uniforms.shoulders={value:expression.shoulders}
    }
    shader.vertexShader='varying vec3 localP;uniform float tm;uniform vec3 gaze;uniform mat3 shoulders;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      localP=position;
      ${name==='Cowl'?`
        // Ease the neck rotation out before the hood rests on the cape.
        transformed=mix(shoulders*position,position,smoothstep(-.068,.126,position.y));
      `:''}
      ${['Eyes','Visage','Brows'].includes(name)?`
        vec2 d=vec2(abs(position.x)-.033,position.y-.178-sign(position.x)*.00038);
        float mask=(1.-smoothstep(.017,.022,abs(d.x)))*(1.-smoothstep(.0046,.0072,abs(d.y)));
        float lid=-.0019+.00185*pow(min(1.,abs(d.x)/.017),2.);
        ${name==='Brows'?`
          // Preserve the lash thickness when the two lid margins meet.
          float f=clamp(.5+d.x/.034,0.,1.);
          float upper=-.0002+.0002*f+.004*pow(max(0.,sin(3.14159*f)),.76)*(1.11-.27*f);
          transformed.y+=(lid-upper)*gaze.z*mask;
          transformed.z+=.0022*gaze.z*mask;
        `:`
          transformed.y+=(lid-d.y)*gaze.z*mask;
        `}

      `:''}
      ${wing?`
      float lift=smoothstep(.22,.96,abs(position.x));
      transformed.y+=lift*(.095*sin(tm*1.16+position.x*.72));
      transformed.z+=lift*(.083*cos(tm*.89+position.x*1.2));
      float loose=smoothstep(.35,1.96,-position.y);
      transformed.x+=loose*(.085*sin(tm*1.52+position.y*3.)+.032*cos(tm*2.7+position.z*7.));
      transformed.z+=loose*(.102*sin(tm*2.12+position.y*3.+position.x*4.));
      transformed.y+=loose*.058*sin(tm*2.+position.x*7.+position.z);
      `:''}
      #include <project_vertex>
    `)
    shader.fragmentShader='varying vec3 localP;uniform float song;uniform vec3 gaze;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float rim=1.-clamp(dot(normal,eye),0.,1.);
      outgoingLight+=diffuseColor.rgb*(.133+song*.57+.14*rim*rim);
      ${name==='Mantle'?`
        float fresnel=pow(rim,.82);
        vec3 nacre=vec3(.88,.77,.94)+.21*cos(vec3(.94,2.4,4.2)+fresnel*7.1+r.y*3.);
        outgoingLight*=mix(vec3(.93),nacre,.59);
        float glint=pow(max(0.,dot(r,normalize(vec3(.74,.58,.21)))),116.);
        outgoingLight+=glint*vec3(2.,1.66,2.3);
      `:''}
      ${name==='Eyes'?`
        vec2 p=localP.xy-vec2(sign(localP.x)*.0333,.17894+sign(localP.x)*.00038);
        p=(p-gaze.xy)/.0063;
        float rho=length(p);
        float fibre=sin(atan(p.y,p.x)*47.+.6*cos(rho*22.));
        vec3 iris=mix(vec3(.028,.044,.048),vec3(.115,.145,.12),.54+.15*fibre-.39*p.y);
        iris*=.33+.67*smoothstep(.35,.52,rho)*(1.-smoothstep(.72,.93,rho));
        iris=mix(vec3(.003,.002,.006),iris,smoothstep(.37,.44,rho));
        outgoingLight=mix(iris,outgoingLight,smoothstep(.93,1.04,rho));
        outgoingLight*=.35+.65*(1.-smoothstep(.07,.82,p.y));
        outgoingLight+=vec3(.74,.72,.68)*exp(-dot(p-vec2(-.26,.27),p-vec2(-.26,.27))*76.);
        outgoingLight*=1.-.94*gaze.z;
      `:''}
      ${name==='Visage'?`
        vec2 uv=localP.xy+.43*localP.z;
        float pore=fract(52.982*fract(dot(floor(uv*1321.),vec2(.06711,.00584))));
        float freckles=fract(52.982*fract(dot(floor(uv*487.),vec2(.06711,.00584))));
        float fleck=smoothstep(.94,1.,freckles)*(1.-smoothstep(.001,.002,fwidth(uv.x)));
        float hood=1.-.49*smoothstep(.04,.087,abs(localP.x))-.35*smoothstep(.205,.25,localP.y);
        outgoingLight*=(.94+.12*pore-.17*fleck)*hood;
        outgoingLight+=vec3(.035,.019,.016)*hood;
      `:''}
      ${name==='Beard'?`
        float strokes=atan(localP.x,localP.z-.108)+.044*sin(localP.y*84.+localP.x*45.)+.02*sin(localP.y*132.-localP.x*67.);
        float fibres=.11*sin(strokes*160.)+.12*cos(strokes*311.)+.12*sin(strokes*469.);
        outgoingLight*=1.+fibres*(1.-smoothstep(.004,.023,fwidth(strokes)));
        outgoingLight+=vec3(.11,.094,.084)*pow(max(0.,rim),1.85);
      `:''}
      ${name==='Vestments'?`
        float fibres=sin(2208.*localP.x+sin(28.*localP.y))*sin(1977.*localP.y);
        float focus=1.-smoothstep(.00052,.00173,fwidth(localP.x));
        outgoingLight*=.92+fibres*.079*focus;
        outgoingLight+=vec3(.066,.048,.077)*pow(rim,2.);
      `:''}
      ${polished||wing?`
        float a=dot(r,normalize(vec3(.48,.65,.59)));
        float b=dot(r,normalize(vec3(-.84,.14,.53)));
        float c=dot(r,normalize(vec3(.13,.12,-.98)));
        vec3 film=.5+.5*cos(vec3(2.4,4.2,6.1)+rim*9.+r.y*2.);
        vec3 glow=mix(vec3(.98,.67,.91),vec3(.62,.95,1.),film);
        float glints=pow(max(0.,a),120.)*2.7+pow(max(0.,b),58.)*1.7+pow(max(0.,c),48.)*1.6;
        outgoingLight+=glow*(.21*rim+.46*rim*rim*rim+glints)*${wing?'.48':name==='Cowl'?'.42':'.92'};
      `:''}
      #include <opaque_fragment>
    `)
  }
  const mesh=new T.Mesh(geometry,material)
  mesh.name=name
  mesh.receiveShadow=true
  mesh.castShadow=!song
  root.add(mesh)
}

export function guide(w:World,points:Pt[]){
  const group=new T.Group()
  group.name='Star Mantle'
  const song={value:0}
  for(const name of ['Mantle','Wake','Mask'])sculpt(w,group,name,song)
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const duration=path.getLength()/1.5
  const drift=(t:number)=>{
    const f=T.MathUtils.euclideanModulo(t/duration,2),u=Math.min(f,2-f),blend=.06
    const ease=(v:number)=>v<blend?v*v/(2*blend):v-blend*.5
    return u<.5?ease(u)/(1-blend):1-ease(1-u)/(1-blend)
  }
  const seed=seedStream(630)
  const count=51
  const dust=diamonds(w,new Array(count*4).fill(0),.147)
  const {position,weight}=dust.geometry.attributes
  const motes=Array.from({length:count},()=>({
    phase:seed(),life:1.55+seed()*1.43,dx:seed()*2-1,dy:seed()*1.18,dz:seed()-.5,size:.12+.88*seed()**2
  }))
  dust.frustumCulled=false
  const point=new T.Vector3()
  group.position.copy(path.getPointAt(0))
  group.userData.song=song
  w.scene.add(group,dust)
  w.tick(t=>{
    const f=drift(t)
    path.getPointAt(f,group.position)
    group.position.y+=.072*sin(t*1.52)
    const tangent=path.getTangentAt(f)
    const yaw=Math.atan2(-tangent.x,-tangent.z)
    group.rotation.set(.138+.066*sin(t*1.1),yaw+.21*sin(t*.71),-.13*sin(t*.83),'YXZ')
    const age=t-w.resonance.start
    const distance=w.resonance.origin.distanceTo(group.position)
    song.value=age>0&&age<2.8?(1-T.MathUtils.smoothstep(distance,4,14))*sin(PI*age/2.8)**2:0
    // Each spark samples the optical path at its own birth time. The
    // wake persists across the soft reversals without frame-rate state.
    motes.forEach(({phase,life,dx,dy,dz,size},i)=>{
      const u=T.MathUtils.euclideanModulo(t/life+phase,1)
      path.getPointAt(drift(t-life*u),point)
      position.setXYZ(i,point.x+dx*(.33+.52*u),point.y-dy-.59*u+.136*sin(5*u+i),point.z+dz*u)
      weight.setX(i,size*sin(PI*u)**.7*(1+song.value*.66))
    })
    position.needsUpdate=weight.needsUpdate=true
  })
  return group
}

export function sage(w:World,x:number,y:number,z:number,yaw:number){
  const group=new T.Group(),head=new T.Group()
  group.name='Star-Halo Sage'
  group.position.set(x,y,z)
  group.rotation.y=yaw
  group.add(head)
  head.name='Crown'
  head.position.y=1.485
  sculpt(w,group,'Vestments')
  sculpt(w,group,'Clasp')
  const expression={eyes:new T.Vector3(),shoulders:new T.Matrix3()}
  const frame=new T.Matrix4()
  head.userData.expression=expression
  for(const name of ['Midnight','Silver','Cowl','Lining','Visage','Eyes','Brows','Beard'])sculpt(w,head,name,undefined,expression)
  const stars=[0,.536,-.084,1]
  const seed=seedStream(305)
  for(let i=0;i<122;i++){
    const r=.446*Math.sqrt(seed()),a=seed()*PI*2
    stars.push(r*sin(a),.426+r*cos(a),-.073+.037*(r/.45)**2.4,i<15?.51+seed()*.43:.025+.115*seed())
  }
  head.add(diamonds(w,stars,.159))
  w.scene.add(group)
  w.round(x,z,.35,y,y+2.25)
  w.tick((t,dt)=>{
    const visitor=w.presence
    const dx=visitor.position.x-x,dz=visitor.position.z-z
    const distance=Math.hypot(dx,dz)
    const bearing=Math.atan2(dx,dz)-yaw
    const attention=visitor.active?(1-T.MathUtils.smoothstep(distance,1.5,6))*T.MathUtils.smoothstep(cos(bearing),-.85,.3):0
    const age=t-w.resonance.start-.2
    const bow=age>0&&age<3.86&&w.resonance.origin.distanceTo(group.position)<11?.341*sin(PI*age/3.86)**2:0
    head.rotation.y=T.MathUtils.damp(head.rotation.y,.298*attention*sin(bearing),1.81,dt)
    head.rotation.x=bow-.021+.011*sin(t*1.17)
    expression.shoulders.setFromMatrix4(frame.makeRotationFromEuler(head.rotation)).transpose()
    const gaze=expression.eyes
    const down=Math.atan2(visitor.position.y-y-1.66,Math.max(.5,distance))
    gaze.x=T.MathUtils.damp(gaze.x,.0029*attention*sin(bearing-head.rotation.y),5.5,dt)
    gaze.y=T.MathUtils.damp(gaze.y,.0022*attention*sin(down),5.5,dt)
    const phase=T.MathUtils.euclideanModulo(t+.43*sin(t*.71),7.42)
    gaze.z=Math.max(1-T.MathUtils.smoothstep(Math.abs(phase-4.9),.055,.23),T.MathUtils.smoothstep(bow,.041,.217))
    group.scale.y=1+.0017*sin(t*1.29)
  })
  return group
}
