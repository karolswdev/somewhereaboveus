import * as T from 'three'
import type {World} from '../world'
import {shade} from './interiorForms'

const line=-.147
const {sin,cos,PI}=Math
function soak(robe:T.Mesh){
  const cloth=robe.material as T.MeshStandardMaterial
  const base=cloth.onBeforeCompile
  cloth.customProgramCacheKey=()=>'immersed-robe'
  cloth.onBeforeCompile=(shader,renderer)=>{
    base.call(cloth,shader,renderer)
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        float wetHem=1.-smoothstep(-.16,.19,surfaceP.y+.055*wash+.026*tooth);
        diffuseColor.rgb*=1.-.56*wetHem;
        #include <roughnessmap_fragment>
      `).replace('#include <normal_fragment_begin>',`
        roughnessFactor=mix(roughnessFactor,.18,wetHem);
        #include <normal_fragment_begin>
      `).replace('#include <opaque_fragment>',`
        float sheen=pow(max(0.,dot(reflect(-normalize(vViewPosition),normal),normalize(mat3(viewMatrix)*vec3(.39,.8,-.4)))),14.);
        outgoingLight+=vec3(.34,.45,.86)*wetHem*(.53*sheen+.19*edgeLight+.044*grain.g);
        #include <opaque_fragment>
      `)
  }
}

// A handful of drops strip from the fabric on an upstroke. Stagger the
// ballistic arcs and elongate the tiny beads in the direction of gravity.
function drops(w:World,i:number){
  const seed=new T.BufferGeometry()
  const data=Array.from({length:72*3},(_,j)=>T.MathUtils.euclideanModulo(sin(i+j*75.17)*382.71,1))
  seed.setAttribute('position',new T.Float32BufferAttribute(data,3))
  const level={value:0},radius={value:0}
  const obj=new T.Points(seed,new T.ShaderMaterial({
    uniforms:{tm:w.u.tm,level,radius},transparent:true,depthWrite:false,
    vertexShader:`uniform float tm,level,radius;varying float a;
      void main(){
        float q=fract(position.z+tm*(1.34+.42*position.y));
        float angle=position.x*6.2832;
        float speed=.22+.45*position.y;
        float h=4.*q*(1.-q)*(.036+.216*position.y)*level;
        vec2 p=vec2(cos(angle),sin(angle))*(radius+.014+q*speed*.6)*vec2(1.,.84);
        vec4 mv=modelViewMatrix*vec4(p.x,h,p.y,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((4.2+7.8*position.x)/-mv.z,1.,7.);
        a=level*(1.-q)*smoothstep(.0,.08,q);
      }`,
    fragmentShader:`varying float a;void main(){
      vec2 uv=gl_PointCoord-.5;
      float edge=1.-smoothstep(.07,.53,length(uv*vec2(1.42,1.)));
      gl_FragColor=vec4(.71,1.06,1.47,edge*a*.91);
    }`
  }))
  obj.frustumCulled=false;obj.name='Water beads'
  w.scene.add(obj)
  return {obj,level,radius}
}

export function immersion(w:World){
  const u=w.wakes.immersion!
  for(const [i,[x,z]] of [[-3.44,6.65],[.14,4.09],[-1.42,1.19],[-2.91,-1.47]].entries()){
    const b=w.figure(x,-.97,z,'#121022',PI-.39)
    b.name='Bather '+(i+1)
    soak(b.children[0] as T.Mesh)
    const sh=shade(w,x,-.143,z,.49,1.34,.34)
    const mist=drops(w,i)
    const phase=i*1.83
    let last=-1,lap=-1,cursor=0
    w.tick(t=>{
      const a=t*(.204+.014*i)+phase
      const px=x+.49*cos(a)+.11*sin(1.7*a),pz=z+.67*sin(a)+.21*cos(a*1.5)
      const depth=T.MathUtils.euclideanModulo(t+phase*3.1+1,23+i)-9
      const bend=Math.exp(-.37*depth*depth)
      const buoy=t*.825+phase
      const height=-.94+.107*sin(buoy)+.036*cos(a*2)-1.21*bend
      const vy=.088*cos(buoy)-.015*sin(a*2)+.895*depth*bend
      const strength=Math.min(1,.27+.16*Math.abs(sin(a))+.83*Math.abs(vy))
      const contact=T.MathUtils.smoothstep(height,-2.015,-1.95)
      const r=(.296-.14*T.MathUtils.smoothstep(-height,1.25,1.65))*
        (1-T.MathUtils.smoothstep(-height,1.88,2.035))
      b.position.set(px,height,pz);b.rotation.y=PI-.39+.23*sin(a)
      sh.position.set(px+.31,-.144,pz+.94)
      sh.scale.set(.9*contact,.88*contact,1)
      mist.obj.position.set(px,line,pz)
      mist.level.value=contact*T.MathUtils.smoothstep(vy,.005,.34)
      mist.radius.value=r
      mist.obj.visible=mist.level.value>.025
      u.bodies.value[i].set(px,pz,r,strength*contact)
      if(t>=last){
        if(contact>.2)u.rings.value[4*i+(cursor++%4)].set(px,pz,t,strength*contact)
        last=t+.82+.16*sin(a*2)
      }
      if(lap<0)lap=t+.45+.62*i
      if(t>=lap&&contact>.35){
        w.play('lap',{x:px,y:line,z:pz},strength)
        lap=t+2.56+.64*cos(a*3.2)
      }
    })
  }
}
