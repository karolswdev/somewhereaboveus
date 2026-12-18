import * as T from 'three'
import {noise} from './surfaces'
import type {World,Gate} from '../world'

// All doors to the same realm share one decoded plate across visits.
const plates=new Map<string,T.Texture>()
const loader=new T.TextureLoader()
function plate(id:string){
  let map=plates.get(id)
  if(!map){
    map=loader.load('/atlas/'+id+'.webp')
    map.colorSpace=T.SRGBColorSpace
    plates.set(id,map)
  }
  return map
}

/** A sparse drift of motes that curl out of the room and into the arch. */
function threshold(w:World,g:Gate,tone:T.Color,pull:{value:number}){
  const count=44,seeds=new Float32Array(count*3)
  let s=977+Math.round(g.x*31+g.z*17+g.y*7)
  for(let i=0;i<seeds.length;i++)seeds[i]=((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(seeds,3))
  const motes=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{tm:w.u.tm,pull,tone:{value:tone},size:{value:new T.Vector2(g.width,g.height)}},
    vertexShader:`uniform float tm,pull;uniform vec2 size;varying float e;
      void main(){
        float life=fract(position.z+tm*(.085+.06*position.x));
        float turn=position.x*6.2832+life*3.4+tm*.17;
        // Wide and slow in the room, drawn to a narrow thread inside the arch.
        float reach=(.2+.8*position.y)*size.x*mix(.78,.16,life*life);
        vec3 p=vec3(cos(turn)*reach,max(.12,size.y*.44+sin(turn)*reach*.8),mix(2.7,-1.5,life));
        vec4 q=modelViewMatrix*vec4(p,1.);
        e=pull*sin(3.14159*life)*(.5+.5*sin(tm*(1.3+2.*position.y)+position.x*40.));
        gl_PointSize=clamp(34./max(.5,-q.z),1.,4.5);
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`uniform vec3 tone;varying float e;
      void main(){float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(mix(tone,vec3(1.),.35),exp(-r*r*5.)*e*.8*step(r,1.));}`}))
  motes.position.set(g.x,g.y,g.z);motes.rotation.y=g.yaw
  motes.frustumCulled=false;motes.visible=false;motes.name='Threshold motes'
  w.scene.add(motes)
  return motes
}

// The visible passage is real geometry. The rear veil extends that depth
// optically by sampling several layers along the local camera ray.
export function passage(w:World,g:Gate,tint:string,index:number){
  const {x,y,z,yaw,width,height}=g
  const r=width*.5,h=height-r
  const sin=Math.sin(yaw),cos=Math.cos(yaw)
  const quiet=['valley','pyramids','desert','citadel','cloud'].includes(w.id)
  w.openings.value[index].set(x,y,z,r+.016)
  w.axes.value[index].set(sin,cos,h,0)
  const tone=new T.Color(tint)
  const masonry=w.mat(tint,'plaster',quiet?.07:.14)
  w.arch(masonry,x,y,z,width,height,width*.142,.68,yaw)
  const inlay=w.mat(tint,quiet?'metal':'flat',quiet?.18:1.55)
  w.arch(inlay,x+.08*sin,y,z+.08*cos,width+.09,height+.045,.032,.57,yaw)
  const local=(offset:number)=>[x+sin*offset,y,z+cos*offset] as const
  const exposure={value:0},pull={value:0},image=plate(g.target)
  const drift=threshold(w,g,tone,pull)
  let called=false
  w.tick((_,dt)=>{
    const p=w.camera.position
    const d=Math.hypot(p.x-x,p.y-y-1.67,p.z-z)
    exposure.value=image.image?1-T.MathUtils.smoothstep(d,.8,4.5):0
    // Within a few steps the doorway begins to draw the air toward it.
    const near=1-T.MathUtils.smoothstep(d,1.1,2.8)
    pull.value=T.MathUtils.damp(pull.value,near,near>pull.value?2.6:1.4,dt)
    drift.visible=pull.value>.01
    if(pull.value>.55&&!called)w.play('threshold',{x,y:y+1.6,z},(index%3)/2)
    called=pull.value>.3
  })
  const uniforms={exposure,pull,plate:{value:image},tm:w.u.tm,tone:{value:tone},light:{value:quiet?.42:1},
    origin:{value:new T.Vector3(x,y,z)},size:{value:new T.Vector2(width,height)}}
  // Project each fragment back onto the same plane, so floor, lining and
  // rear wall share one continuous moving field even at oblique angles.
  const vertexShader=`uniform vec3 origin;varying vec3 q,ray;varying vec2 v;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      ray=(p.xyz-cameraPosition)*mat3(modelMatrix);
      q=(p.xyz-origin)*mat3(modelMatrix);
      v=uv;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`
  const field=`varying vec3 q,ray;varying vec2 v;
    uniform sampler2D plate;uniform float exposure,pull;
    uniform vec3 tone;uniform float tm,light;uniform vec2 size;
    ${noise}
    vec3 mist(){
        vec2 slope=ray.xy/max(.35,abs(ray.z));
        vec2 plane=q.xy+slope*(q.z+2.51);
        vec2 p=plane/size;
        float a=0.;
        for(int i=0;i<4;i++){
          float d=float(i)*.78+.22;
          vec2 uv=(plane+slope*d)/size;
          uv+=vec2(tm*.018,-tm*.026)*(.62+d*.32);
          float cloud=fb(uv*vec2(2.4,3.6)+d*4.12);
          float filament=exp(-14.*abs(cloud-.54+sin(d+tm*.29)*.053));
          a+=(.2*cloud+.11*filament)*exp(-d*.26);
        }
        float e=clamp(1.-length(vec2(1.61*p.x,(p.y-.34)*1.31)),0.,1.);
        float dust=exp(-4.2*max(-.035,p.y))*(.24+a);
        vec3 col=vec3(.0018,.001,.005)+mix(tone,vec3(.55,.41,.92),.29)*light*
          (dust+.26*a*e*e+.038*pow(a,3.))*(1.+.7*pull);
        // Close to, the mirage quickens: slow bright filaments cross the opening.
        col+=mix(tone,vec3(1.,.94,.9),.35)*pull*(.3+.7*light)*.2*pow(a,2.)*(.55+.45*sin(tm*1.6+p.y*8.+a*5.))*e;
        if(exposure>0.){
          // A pair of slightly displaced images, seen through the same
          // eddies as the vestibule fog, at different virtual depths.
          vec2 pos=(plane-vec2(0.,min(size.y*.44,2.04)))/size.x;
          vec2 uv=.5+(pos+slope*.093)*vec2(.88,1.46);
          vec2 swim=vec2(sin(tm*.62+6.*p.y),cos(tm*.41+4.*p.x))*.008+(a-.49)*.043;
          uv+=swim;
          float edge=1.-smoothstep(.21,.56,length((uv-.5)*vec2(1.13,1.)));
          vec3 memory=texture2D(plate,uv).rgb;
          vec3 echo=texture2D(plate,uv*.942+.029+slope*.038+swim*.54,1.).rgb;
          vec3 tint=texture2D(plate,uv+vec2(.009,0.),2.3).rgb;
          vec3 print=memory*.74+echo*.31+vec3(.42,.12,.064)*tint;
          col+=print*edge*exposure*(.61+.28*a)*(1.+.3*pull);
        }
        return col;
    }
    vec3 dissolve(vec3 shade){
      if(q.z>=-1.61)return shade;
      return mix(shade,mist(),smoothstep(1.61,2.51,-q.z));
    }`
  const material=(shader:string)=>new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader,
    fragmentShader:field+shader})
  const wall=material(`
    void main(){
      float t=clamp((.344-q.z)/2.9,0.,1.);
      float stripe=sin(t*22.);
      float patina=fb(vec2(q.x+q.y,q.z)*2.);
      float foot=exp(-max(q.y,0.)*2.8);
      vec3 shade=vec3(.003,.002,.009)+tone*(.112*exp(-5.*t)+.018*patina+.009*stripe);
      shade+=tone*light*(.27*foot*smoothstep(.22,1.,t)+.026*smoothstep(.90,1.,t));
      gl_FragColor=vec4(dissolve(shade),1.);
    }`)
  const lining=w.arch(wall,...local(-1.106),width-.016,height-.008,.17,2.85,yaw)
  lining.castShadow=false
  const floor=material(`
    void main(){
      vec3 shade=vec3(.011,.009,.021)+tone*(.031+.24*light*pow(v.y,3.))*(.44+sin(v.x*3.14159)*.56);
      gl_FragColor=vec4(dissolve(shade),1.);
    }`)
  const paving=new T.PlaneGeometry(width,2.87,1,18).rotateX(-Math.PI/2)
  if(w.id==='bubbles'){
    const points=paving.attributes.position
    for(let i=0;i<points.count;i++)points.setY(i,-.08*T.MathUtils.smoothstep(points.getZ(i),.94,1.435))
  }
  const step=w.mesh(paving,floor,x-1.11*sin,y+.038,z-1.11*cos)
  step.rotation.y=yaw;step.castShadow=false
  if(['bubbles','valley','pyramids','canal','gorge'].includes(w.id)){
    // The top of the plinth tucks under the inner floor. Its bevel and
    // deep toe continue below the sloping bank at both spring points.
    const half=width*.681,outline=new T.Shape()
    outline.moveTo(-half,-1.21);outline.lineTo(half,-1.21)
    outline.lineTo(half,-.094);outline.lineTo(half-.11,.006)
    outline.lineTo(-half+.11,.006);outline.lineTo(-half,-.094);outline.closePath()
    const apron=new T.ExtrudeGeometry(outline,{depth:3.05,bevelSize:.028,bevelThickness:.062,bevelSegments:3})
    apron.translate(0,0,-2.61)
    if(w.id==='bubbles'){
      const points=apron.attributes.position
      for(let i=0;i<points.count;i++){
        const d=points.getZ(i)
        points.setY(i,points.getY(i)-.23*T.MathUtils.smoothstep(d,.24,.52))
      }
      apron.computeVertexNormals()
    }
    const stone=new T.MeshStandardMaterial({color:tone.clone().multiplyScalar(.31),roughness:.65,
      emissive:tone,emissiveIntensity:.065})
    const foot=w.mesh(apron,stone,x,y,z)
    foot.rotation.y=yaw
    foot.castShadow=false
  }
  const shape=new T.Shape()
  shape.moveTo(-r,0);shape.lineTo(-r,h);shape.absarc(0,h,r,Math.PI,0,true);shape.lineTo(r,0)
  const veil=material(`void main(){gl_FragColor=vec4(mist(),1.);}`)
  const end=w.mesh(new T.ShapeGeometry(shape,40),veil,...local(-2.51))
  end.name='Mirage · '+g.target
  end.rotation.y=yaw;end.castShadow=false
  w.glow(tint,x+.23*sin,y+.22,z+.23*cos,width*1.16,quiet?.097:.26)
}
