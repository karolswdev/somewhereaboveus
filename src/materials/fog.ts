import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import {pigmentMap} from './pigment'

type Stratum={center:T.Vector3,span:T.Vector3,color:T.Color,opacity:number}
const X=64,Y=28,Z=64

// Rasterize overlapping horizontal fog banks into one world-space density field.
// A single integration pass avoids per-card sorting, popping and view-facing edges.
export class Banks {
  layers:Stratum[]=[]
  extent=new T.Box3()
  density?:T.Data3DTexture
  peak=0
  add(tint:string,x:number,y:number,z:number,width:number,height:number,opacity:number){
    const center=new T.Vector3(x,y,z),span=new T.Vector3(width,height,Math.min(width,height*3.1))
    this.extent.union(new T.Box3().setFromCenterAndSize(center,span))
    this.layers.push({center,span,color:new T.Color(tint),opacity})
  }
  bake(){
    if(!this.layers.length)return
    this.extent.expandByScalar(.35)
    const {min}=this.extent
    const size=this.extent.getSize(new T.Vector3())
    const step=size.divide(new T.Vector3(X,Y,Z))
    const data=new Float32Array(4*X*Y*Z)
    for(const {center,span,color,opacity} of this.layers){
      const o=center.clone().sub(min).divide(step)
      const r=span.clone().divide(step).multiplyScalar(.5)
      const strength=opacity*3.6/Math.max(1,span.z)
      for(let z=Math.max(0,Math.floor(o.z-r.z));z<Math.min(Z,o.z+r.z);z++)
        for(let y=Math.max(0,Math.floor(o.y-r.y));y<Math.min(Y,o.y+r.y);y++){
          const dy=(y+.5-o.y)/r.y,dz=(z+.5-o.z)/r.z
          const strat=Math.exp(-2.8*dy*dy)
          for(let x=Math.max(0,Math.floor(o.x-r.x));x<Math.min(X,o.x+r.x);x++){
            const dx=(x+.5-o.x)/r.x
            const a=Math.max(0,1.-dx*dx-dz*dz-dy*dy)*strat*strength
            const i=4*(x+X*(y+Y*z))
            data[i]+=color.r*a;data[i+1]+=color.g*a;data[i+2]+=color.b*a;data[i+3]+=a
            this.peak=Math.max(this.peak,data[i+3])
          }
        }
    }
    // Color is premultiplied by density. A common scale preserves that
    // ratio across trilinear interpolation, including dense overlaps.
    const packed=new Uint8Array(data.length)
    const scale=255/Math.max(this.peak,1e-8)
    for(let i=0;i<data.length;i++)packed[i]=data[i]*scale+.5
    const field=this.density=new T.Data3DTexture(packed,X,Y,Z)
    field.type=T.UnsignedByteType
    field.format=T.RGBAFormat
    field.minFilter=field.magFilter=T.LinearFilter
    field.needsUpdate=true
  }
  /** A bank has thinned since the room was built (Silver Cord: falls that stop take their haze with them). */
  rebake(){
    if(!this.density)return
    this.extent.expandByScalar(-.35);this.peak=0
    this.density.dispose()
    this.bake()
  }
  dispose(){this.density?.dispose()}
}

const volume=/* glsl */`
varying vec2 v;
uniform sampler2D zScene,pigment;
uniform highp sampler3D field;
uniform mat4 unproject;
uniform vec3 eye,lo,hi;
uniform float time,densityScale;
void main(){
  float depth=texture2D(zScene,v).r;
  vec4 hit=unproject*vec4(v*2.-1.,depth*2.-1.,1.);
  vec3 ray=hit.xyz/hit.w-eye;
  vec3 dir=normalize(ray);
  vec3 inv=sign(dir)/max(abs(dir),vec3(.000001));
  vec3 a=(lo-eye)*inv,b=(hi-eye)*inv;
  vec3 nearHit=min(a,b),farHit=max(a,b);
  float start=max(0.,max(nearHit.x,max(nearHit.y,nearHit.z)));
  float end=min(length(ray),min(farHit.x,min(farHit.y,farHit.z)));
  vec4 sum=vec4(0);
  if(end>start){
    float stride=(end-start)/18.;
    for(int i=0;i<18;i++){
      vec3 p=eye+dir*(start+(float(i)+.5)*stride);
      vec2 uv=p.xz*.043+vec2(-time*.006,time*.003)+p.y*.056;
      vec4 flow=texture2D(pigment,uv);
      vec4 billow=texture2D(pigment,uv*2.39+flow.ra*.12+vec2(.014,time*-.016));
      float vapor=clamp(.19+flow.r*1.25+billow.r*.62,.08,2.);
      p.y+=(flow.a-.5)*.98+(billow.r-.5)*.56;
      vec4 s=texture(field,(p-lo)/(hi-lo))*densityScale;
      // Resolve the near field inside dense banks so a visitor can still
      // distinguish the sill, close cloth and the destination behind it.
      float nearEye=smoothstep(.22,5.25,start+(float(i)+.5)*stride);
      float attenuation=1.-exp(-s.a*stride*vapor*vapor*nearEye);
      sum+=vec4(s.rgb/max(.0001,s.a),1.)*(1.-sum.a)*attenuation;
    }
  }
  gl_FragColor=sum;
}`
const quad=(fragmentShader:string,uniforms:Record<string,T.IUniform>)=>new FullScreenQuad(new T.ShaderMaterial({
  uniforms,depthWrite:false,depthTest:false,fragmentShader,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
}))
export class Atmosphere {
  buffer=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.HalfFloatType})
  u={zScene:{value:null as T.DepthTexture|null},image:{value:null as T.Texture|null},veil:{value:this.buffer.texture},
    field:{value:null as T.Data3DTexture|null},pigment:{value:pigmentMap},time:{value:0},densityScale:{value:1},
    lo:{value:new T.Vector3()},hi:{value:new T.Vector3()},eye:{value:new T.Vector3()},unproject:{value:new T.Matrix4()}}
  integrate=quad(volume,this.u)
  blend=quad(`uniform sampler2D image,veil;varying vec2 v;
    void main(){vec4 f=texture2D(veil,v);gl_FragColor=vec4(texture2D(image,v).rgb*(1.-f.a)+f.rgb,1.);}`,this.u)
  render(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,banks:Banks|undefined,input:T.WebGLRenderTarget,output:T.WebGLRenderTarget,t:number){
    if(!banks?.density)return input
    this.buffer.setSize(Math.ceil(input.width/2),Math.ceil(input.height/2))
    this.u.lo.value.copy(banks.extent.min);this.u.hi.value.copy(banks.extent.max)
    this.u.time.value=t;this.u.field.value=banks.density
    this.u.densityScale.value=banks.peak
    this.u.eye.value.copy(camera.position)
    this.u.unproject.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
    this.u.zScene.value=input.depthTexture;this.u.image.value=input.texture
    renderer.setRenderTarget(this.buffer);this.integrate.render(renderer)
    renderer.setRenderTarget(output);this.blend.render(renderer)
    return output
  }
  dispose(){
    this.buffer.dispose()
    for(const pass of [this.integrate,this.blend]){pass.material.dispose();pass.dispose()}
  }
}
