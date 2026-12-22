import * as T from 'three'
import type {World} from '../world'

// A room is walked on a smooth line (`World.floor`), but it is built of treads,
// kerbs and plinths that stand a little proud of that line. A cord laid on the
// walking line cuts through every stair. So the room is looked at once from
// straight above, and what is kept is the top of whatever is built within a
// step's height of the walking line: the floor as a thing lying on it finds it.
const step=.45,below=.3
const vertexShader=/* glsl */`
varying vec3 at;
void main(){
  vec4 p=vec4(position,1.);
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;
  #endif
  p=modelMatrix*p;
  at=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const fragmentShader=/* glsl */`
uniform sampler2D walked;uniform vec4 box;uniform vec2 span;
varying vec3 at;
void main(){
  float y=texture2D(walked,(at.xz-box.xy)/box.zw).r;
  if(at.y>y+${step}||at.y<y-${below})discard;
  float v=clamp((at.y-span.x)/span.y,0.,1.)*65535.,hi=floor(v/256.);
  gl_FragColor=vec4(hi/255.,(v-hi*256.)/255.,0.,1.);
}`

const read=new WeakMap<World,Relief>()
/** The built floor of one room, read once when the cord is tied in it. */
export class Relief{
  /** The reading already made of this room, if one has been. */
  static of(w:World){return read.get(w)}
  // One reading for each storey: some rooms keep a gallery over the floor, and walk whichever the visitor is level with.
  private tops:Uint16Array[]=[]
  private lo=0;private unit=1
  /** The walking line here depends on how high the visitor is: there is a gallery over some of the floor. */
  storeyed=false
  private n=0
  private x0=0;private z0=0;private dx=1;private dz=1
  constructor(r:T.WebGLRenderer,w:World){
    read.set(w,this)
    const [l,right,b,f]=w.bounds,wide=right-l,deep=f-b,eye=w.camera.position
    if(!(wide>0&&deep>0))return
    // The walking line itself, coarsely: it only decides what is kept.
    const t0=performance.now()
    for(let i=0;i<400;i++)w.floor(l+wide*((i*37)%400)/400,b+deep*i/400)
    const each=(performance.now()-t0)/400,m=Math.round(T.MathUtils.clamp(Math.sqrt(8/Math.max(each,1e-5)),96,320))
    const pace=()=>{
      const walked=new Float32Array(m*m)
      for(let j=0;j<m;j++)for(let i=0;i<m;i++)walked[j*m+i]=w.floor(l+wide*(i+.5)/m,b+deep*(j+.5)/m)
      return walked
    }
    const height=eye.y
    eye.y=-1e4
    const storeys=[pace()]
    eye.y=1e4
    const upper=pace()
    eye.y=height
    if(upper.some((y,i)=>y!==storeys[0][i])){storeys.push(upper);this.storeyed=true}
    let lo=Infinity,hi=-Infinity
    for(const walked of storeys)for(const y of walked){if(y<lo)lo=y;if(y>hi)hi=y}
    if(!isFinite(lo)||!isFinite(hi))return
    lo-=1;hi+=1
    const n=this.n=Math.round(T.MathUtils.clamp(Math.max(wide,deep)/.04,512,1536))
    const target=new T.WebGLRenderTarget(n,n,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false})
    const map=new T.DataTexture(storeys[0],m,m,T.RedFormat,T.FloatType)
    const material=new T.ShaderMaterial({side:T.DoubleSide,vertexShader,fragmentShader,
      uniforms:{walked:{value:map},box:{value:new T.Vector4(l,b,wide,deep)},span:{value:new T.Vector2(lo,hi-lo)}}})
    const lens=new T.OrthographicCamera(-wide/2,wide/2,deep/2,-deep/2,.5,hi-lo+2)
    lens.up.set(0,0,-1);lens.position.set(l+wide/2,hi+1,b+deep/2);lens.lookAt(l+wide/2,lo,b+deep/2)
    lens.updateMatrixWorld()
    // Only what is solid and stays where it is: no water, light, dust or people, and nothing of the story's.
    const hidden:T.Object3D[]=[]
    const skip=(o:T.Object3D)=>{
      if(!o.visible)return
      const mesh=o as T.Mesh
      if(o.userData.plain||(o as T.Points).isPoints||(o as T.Line).isLine||(o as T.Sprite).isSprite||(o as T.SkinnedMesh).isSkinnedMesh||
        mesh.isMesh&&[mesh.material].flat().some(k=>k.transparent||!k.depthWrite)){hidden.push(o);return}
      for(const child of o.children)skip(child)
    }
    for(const child of w.scene.children)if(w.actors.includes(child as T.Group)){if(child.visible)hidden.push(child)}else skip(child)
    for(const o of hidden)o.visible=false
    const scene=w.scene,keep={target:r.getRenderTarget(),over:scene.overrideMaterial,back:scene.background,before:scene.onBeforeRender,
      shadows:r.shadowMap.needsUpdate,tint:r.getClearColor(new T.Color()),alpha:r.getClearAlpha()}
    const bytes=new Uint8Array(n*n*4)
    try{
      scene.overrideMaterial=material;scene.background=null;scene.onBeforeRender=()=>{}
      r.shadowMap.needsUpdate=false
      r.setRenderTarget(target);r.setClearColor(0,0)
      for(const walked of storeys){
        map.image.data=walked;map.needsUpdate=true
        r.clear();r.render(scene,lens)
        r.readRenderTargetPixels(target,0,0,n,n,bytes)
        // Rows come back from the foot of the picture up, and its foot is the near side of the room. 0: nothing built there.
        const top=new Uint16Array(n*n)
        for(let j=0;j<n;j++)for(let i=0;i<n;i++){
          const k=((n-1-j)*n+i)*4
          if(bytes[k+3])top[j*n+i]=Math.max(1,bytes[k]*256+bytes[k+1])
        }
        this.tops.push(top)
      }
    }finally{
      scene.overrideMaterial=keep.over;scene.background=keep.back;scene.onBeforeRender=keep.before
      r.shadowMap.needsUpdate=keep.shadows
      r.setRenderTarget(keep.target);r.setClearColor(keep.tint,keep.alpha)
      for(const o of hidden)o.visible=true
      target.dispose();material.dispose();map.dispose()
    }
    this.x0=l;this.z0=b;this.dx=wide/n;this.dz=deep/n;this.lo=lo;this.unit=(hi-lo)/65535
  }
  /** The top of whatever is built at this place within a step above `y`, the walking line there; `y` if nothing is. */
  over(x:number,z:number,y:number){
    const n=this.n
    if(!n)return y
    const u=(x-this.x0)/this.dx-.5,v=(z-this.z0)/this.dz-.5,i=Math.floor(u),j=Math.floor(v)
    if(i<0||j<0||i>=n-1||j>=n-1)return y
    // The highest of the four round it: a nosing is never cut by falling between two readings.
    const floor=(y-this.lo)/this.unit,most=floor+step/this.unit
    let best=floor
    for(const top of this.tops)for(let k=0;k<4;k++){
      const h=top[(j+(k>>1))*n+i+(k&1)]
      if(h>best&&h<=most)best=h
    }
    if(best===floor)return y
    return this.lo+best*this.unit
  }
}
