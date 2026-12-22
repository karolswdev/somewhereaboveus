import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import type {Engine} from '../engine'
import type {World} from '../world'
import {Relief} from './relief'
import {prime} from '../prime'

// What the old tape still holds of a room. A thing handed to Strip.reveal is
// never drawn in the dream. While the older recording is through, the same
// lens takes those things alone, on a stage of their own: real things of our
// world, with their own paint, varnish, glass and cloth. Then they are laid
// into the room's own picture, at the depth they stand at, before the film
// has seen any of it: people, water and mist pass in front of them, and the
// dye, the lines and the grain take them exactly as they take the room.
//
// So that they belong where they stand, the room lights them. It is looked at
// once from where the thing is, all the way round, and that is what they
// reflect; the key comes from where the room's own comes from; and they lie
// heavy on the floor the room really has (relief.ts), touching it.
//
// How it comes (design: analysis/qa/cord/r25/E/design). Like a photograph in
// the tray, and like a deck finding its track: first the floor remembers the
// thing, a shadow where nothing stands; then it is there, its darks before its
// lights and its feet before its head, soft along the line and without colour;
// it draws sharp; last the colour locks. After that nothing moves, and nothing
// shows through it. It goes the other way about: the colour first, then the
// darks, the paper and the china last, and last of all the weight on the floor.
//
// In a room whose floor reflects, the mirror's own lens takes the stage too.
// Nothing is drawn, and nothing costs anything, while nothing is through.

/** Where the light comes from in a room that does not say. */
const overhead=new T.Vector3(.42,.8,.43).normalize()
/** What the room looked like from here: so many dots a side. (The size of the plain room's, so the programs are the same.) */
const wide=256
/** The grid the shadow is laid on, and the plate what presses on the floor is drawn on. */
const cells=44,press=256
/** Linear light past which nothing on the stage goes: a glint may bloom, not burst. */
const most=9
const Y=/* glsl */`const vec3 Y=vec3(.2126,.7152,.0722);`

// On the stage's plate alpha is how much of the room a thing covers, and rgb its own light, by as much. Glass covers
// little; what it reflects it reflects in full.
const solid=/* glsl */`gl_FragColor=vec4(min(outgoingLight,vec3(${most.toFixed(1)})),1.);`
const clear=/* glsl */`
  vec3 body=(totalDiffuse+totalEmissiveRadiance)*diffuseColor.a,shine=max(vec3(0.),outgoingLight-totalDiffuse-totalEmissiveRadiance);
  shine=min(shine,vec3(${most.toFixed(1)}));
  gl_FragColor=vec4(body+shine,clamp(diffuseColor.a+.6*max(shine.r,max(shine.g,shine.b)),0.,1.));`

const veneerFragment=/* glsl */`
uniform sampler2D plate,depth;uniform vec2 px;uniform float on,line,tone,leaving,sharp,colour,time,early;
uniform mat4 back;uniform vec4 parts;uniform vec2 breadth;uniform vec2 stands;uniform vec3 grey;
${Y}
void main(){
  if(on<.5)discard;
  vec2 uv=gl_FragCoord.xy*px;
  vec4 here=textureLod(plate,uv,0.);
  if(here.a<.004)discard;
  // Not pulled sharp yet: spread along the line, inside its own outline.
  vec4 c=here;
  float soft=1.-sharp;
  if(soft>.002){
    float w=soft*line;
    vec4 sum=vec4(0.);float all=0.;
    for(int i=-5;i<=5;i++){
      float f=float(i)*.5,k=exp(-.5*f*f);
      sum+=k*textureLod(plate,uv+vec2(f*w*px.x,0.),min(1.,2.*soft));all+=k;
    }
    c=mix(here,sum/all,smoothstep(0.,.12,soft));
  }
  vec3 col=c.rgb/max(c.a,.004);
  float y=dot(col,Y);
  // The nearest of it round here is where it stands: the edge of a spoke is not at the far end of the room.
  float z=texture2D(depth,uv).r;
  z=min(z,min(texture2D(depth,uv+vec2(px.x,0.)).r,texture2D(depth,uv-vec2(px.x,0.)).r));
  z=min(z,min(texture2D(depth,uv+vec2(0.,px.y)).r,texture2D(depth,uv-vec2(0.,px.y)).r));
  // A sheet of water that falls through it falls round it: it is laid just this side of the sheet, seen from either.
  float front=z;
  if(parts.w!=0.){
    vec4 p0=back*vec4(uv*2.-1.,-1.,1.),p1=back*vec4(uv*2.-1.,1.,1.),pl=parts;
    float eye=dot(pl,p0/p0.w);pl.w-=sign(eye)*min(.4,.6*abs(eye));
    float f0=dot(pl,p0),f1=dot(pl,p1),cut=f0/(f0-f1);
    vec4 on=mix(p0,p1,cut);float x=on.x/on.w;
    if(cut>0.&&cut<z&&x>breadth.x&&x<breadth.y)front=cut;
  }
  float k=1.;
  if(tone<1.){
    // Each part of it in its turn: by how light it is beside the rest of the thing, and by how far it is off the floor.
    vec4 mean=textureLod(plate,vec2(.5),16.),near=textureLod(plate,uv,3.5);
    float m=max(.0002,.55*dot(mean.rgb,Y)/max(mean.a,.0005)),l=dot(near.rgb,Y)/max(near.a,.01);
    float q=mix(.5,smoothstep(-2.2,2.2,log2(max(l,.0002)/m)),smoothstep(.1,.5,near.a));
    vec4 p=back*vec4(vec3(uv,z)*2.-1.,1.);
    float h=clamp((p.y/p.w-stands.x)/stands.y,0.,1.);
    // (Broadly: all of it is on its way at once, or it would come in pieces.)
    float in_=.28*q+.16*h,out_=.38*q+.1*(1.-h);
    k=mix(smoothstep(in_,in_+.56,tone),1.-smoothstep(out_,out_+.52,1.-tone),leaving);
    // (Bright water shows through the least gap in it: that is closed sooner, and opened later.)
    if(parts.w!=0.)k=1.-(1.-k)*(1.-k)*(1.-k);
    // Held back a little until it is all there; and going, what is left of it is warm, as paper is.
    col*=mix(mix(.84,1.,tone),mix(.7,1.,tone),leaving);
    y=dot(col,Y);
    col=mix(col,mix(y*grey,col,.5)*vec3(1.05,1.,.92),leaving*(1.-tone)*(1.-colour));
    y=dot(col,Y);
  }
  col=mix(y*grey,col,colour);
  float a=here.a*k;
  if(a<.002)discard;
  // What blends in the room is drawn after this, and is hidden by it where it is there: half there, it hides it in
  // half the grains.
  vec3 r=fract(vec3(gl_FragCoord.xyx+mod(floor(time*24.),61.)*vec3(37.,17.,37.))*vec3(.1031,.103,.0973));
  r+=dot(r,r.yzx+33.33);
  float g=fract((r.x+r.y)*r.z);
  bool hides=here.a>.5&&k>min(g,.996);
  if(hides!=(early>.5))discard;
  gl_FragDepth=front;
  gl_FragColor=vec4(col*a,a);
}`

// What the thing takes from the floor: the room's light from above, where it stands close over it, and the key's.
const groundVertex=/* glsl */`
attribute float held;varying vec3 at;varying vec2 q;varying float keep;
void main(){
  at=(modelMatrix*vec4(position,1.)).xyz;q=uv;keep=held;
  // Brought a hand nearer the eye along its own ray: it lies on whatever the floor is really made of.
  vec4 p=viewMatrix*vec4(at,1.);
  p.xyz*=1.-min(.05/length(p.xyz),.2);
  gl_Position=projectionMatrix*p;
}`
const groundFragment=/* glsl */`
#include <packing>
uniform sampler2D pressed,spread,thrown;uniform mat4 toKey;uniform float contact,threw,on;
varying vec3 at;varying vec2 q;varying float keep;
float blocker(vec2 p){return unpackRGBAToDepth(texture2D(thrown,p));}
void main(){
  if(on<.5)discard;
  float g=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 k=(toKey*vec4(at,1.)).xyz;
  // How far above this spot whatever stands in the light is: the further, the softer its edge.
  float n=0.,d=0.;
  for(int i=0;i<10;i++){
    float a=g+float(i)*2.399963,r=.028*sqrt((float(i)+.5)/10.);
    float b=blocker(k.xy+r*vec2(cos(a),sin(a)));
    if(b<k.z-.0025){n+=1.;d+=k.z-b;}
  }
  float dark=0.;
  if(n>0.){
    float w=clamp(d/n*.1,.0016,.03);
    for(int i=0;i<18;i++){
      float a=g+float(i)*2.399963,r=w*sqrt((float(i)+.5)/18.);
      dark+=step(blocker(k.xy+r*vec2(cos(a),sin(a))),k.z-.0025);
    }
    dark/=18.;
  }
  vec2 e=smoothstep(vec2(0.),vec2(.12),q)*(1.-smoothstep(vec2(.88),vec2(1.),q));
  float tight=texture2D(pressed,q).r,loose=texture2D(spread,q).r;
  float left=(1.-.56*dark*threw)*(1.-.62*tight*contact)*(1.-.5*loose*contact);
  left=mix(1.,left,e.x*e.y*keep);
  // The light it takes is not all of the light: what is left leans to the blue of what comes from everywhere.
  gl_FragColor=vec4(mix(vec3(1.),vec3(.97,.985,1.03),1.-left)*left,1.);
}`
const flat='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'

/** Sets the pictures of `what` compiling now, as they will be drawn: lit as `target` is lit (or as itself) and into
 * `into` (by default the picture the room is drawn into, which is not the screen: the screen's variant would be a
 * different program, and the warm-up wasted). Only while `still()` holds: the room it was asked for is the one
 * standing, and is not being taken down.
 * This is what renderer.compileAsync starts too, without its wait. That one goes on asking every program it began
 * whether it is ready, every 10 ms from a timer, until all of them are. Anything disposed in the meantime (a room
 * torn down, or the old tape's twins rebuilt) is still in its list: a disposed material has no program left, and
 * `isReady` of undefined is thrown from the timer, past any catch. (The `GL_INVALID_VALUE glGetProgramiv` warnings
 * that came with it are most likely the browser's own completion query on the deleted program.) Nothing here ever
 * waited on the answer, so nothing waits now: the driver goes on compiling in parallel regardless. */
export function warm(e:Engine,what:T.Object3D,target:T.Scene|null,still:()=>boolean,into:T.WebGLRenderTarget|null=e.deck.composer.readBuffer){
  if(!still())return
  let any=false
  what.traverse(o=>{const m=o as T.Mesh;if(!any&&m.material&&m.geometry?.attributes.position)any=true})
  if(!any)return
  const r=e.renderer,was=r.getRenderTarget(),had=new Set<unknown>(r.info.programs)
  r.setRenderTarget(into)
  try{e.begun(r.compile(what,e.camera,target),had)}finally{r.setRenderTarget(was)}
}

const none=new T.Vector4(0,0,0,0),nowhere=new T.Vector2()
/** Whatever a thing was painted with: a real model's own material, or the flat paint of one made here. */
type Paint=T.MeshPhysicalMaterial&T.MeshLambertMaterial
type Lamp=T.PointLight|T.SpotLight
type Pair={from:T.Mesh,twin:T.Mesh}
/** The room being looked at: the side it has come to, what has been read of it (its light, how much was read, and which way
 * most of it lies), and what is still on its way back. */
type Look={cube:T.WebGLCubeRenderTarget,lens:T.CubeCamera,face:number,sum:number[],
  sent:{gl:WebGL2RenderingContext,sent:WebGLBuffer,lens:T.PerspectiveCamera,by:WebGLSync}[]}

export class Ghosts{
  /** Each 0..1, set by Strip every frame. contact, cast: the weight on the floor, and the shadow the key throws. tone: how
   * much of it is there; leaving: 1 on the way out. sharp, colour: drawn sharp, its colour locked. */
  readonly u={contact:{value:0},cast:{value:0},tone:{value:0},leaving:{value:0},sharp:{value:0},colour:{value:0},time:{value:0},
    plate:{value:null as T.Texture|null},depth:{value:null as T.Texture|null},px:{value:new T.Vector2()},line:{value:3},on:{value:0},
    back:{value:new T.Matrix4()},stands:{value:new T.Vector2(0,1)},
    /** A plane of the room's (a sheet of falling water) that the thing stands through and is not hidden by. w 0: none. */
    parts:{value:new T.Vector4(0,0,0,0)},breadth:{value:new T.Vector2()},
    /** What the film of this room will develop as a plain warm grey. */
    grey:{value:new T.Vector3(1,1,1)}}
  private g={contact:this.u.contact,threw:this.u.cast,on:{value:0},pressed:{value:null as T.Texture|null},spread:{value:null as T.Texture|null},
    thrown:{value:null as T.Texture|null},toKey:{value:new T.Matrix4()}}
  private stage=new T.Scene()
  private key=new T.DirectionalLight('#fff6ea',2.4)
  private sky=new T.HemisphereLight('#ffffff','#8a8276',.5)
  private from=overhead.clone()
  /** The plain room lent to a thing until the one it stands in has been looked at; and that one. */
  private lent?:T.WebGLRenderTarget;private room?:T.WebGLRenderTarget
  private make?:T.PMREMGenerator
  private look?:Look
  /** The stage as the picture's lens has it, and as the floor's does. */
  private plate?:T.WebGLRenderTarget;private under?:T.WebGLRenderTarget
  private floor:T.WebGLRenderTarget[]=[]
  private quad=new FullScreenQuad()
  private smear=new T.ShaderMaterial({uniforms:{map:{value:null as T.Texture|null},by:{value:new T.Vector2()}},vertexShader:flat,depthTest:false,depthWrite:false,
    fragmentShader:'varying vec2 v;uniform sampler2D map;uniform vec2 by;void main(){vec4 c=vec4(0.);float n=0.;for(int i=-6;i<=6;i++){float f=float(i)/3.,k=exp(-.5*f*f);c+=k*texture2D(map,v+f*by);n+=k;}gl_FragColor=c/n;}'})
  // Seen from under the floor: how close over it each part is.
  private sole=new T.ShaderMaterial({uniforms:{foot:{value:0},high:{value:1}},side:T.DoubleSide,
    vertexShader:'varying float y;void main(){vec4 p=modelMatrix*vec4(position,1.);y=p.y;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:'varying float y;uniform float foot,high;void main(){float h=clamp((y-foot)/high,0.,1.);gl_FragColor=vec4(exp(-h*14.),pow(1.-h,1.6),0.,1.);}'})
  private ground:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
  private veneers:T.Mesh[]
  private things:T.Object3D[]=[]
  private pairs:Pair[]=[]
  private lamps:{from:Lamp,twin:Lamp}[]=[]
  private known=new Set<T.Object3D>()
  private w?:World
  private on=false
  /** Something has come, or been moved: its shadows are to be drawn again, and the floor under it found. */
  private moved=true;private laid=false
  /** Drawn once unseen, so that nothing is made ready on the frame of the pulse. */
  private fresh=false
  private frames=0;private blind=false
  private tint=new T.Color()
  private box=new T.Box3();private part=new T.Box3();private size=new T.Vector3();private mid=new T.Vector3();private v=new T.Vector3()
  private eye=new T.Matrix4();private frustum=new T.Frustum()
  constructor(private e:Engine){
    const {key,u}=this
    key.castShadow=true
    key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0004
    this.stage.add(this.sky,key,key.target)
    const geo=new T.PlaneGeometry(2,2),shared={...u,time:e.deck.film.u.time}
    // The part that is there hides what blends behind it; the part on its way is only laid over it.
    this.veneers=[1,0].map((early,i)=>{
      const m=new T.Mesh(geo,new T.ShaderMaterial({uniforms:{...shared,early:{value:early}},fragmentShader:veneerFragment,
        vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',transparent:true,depthWrite:!!early,
        blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}))
      m.renderOrder=-2+.1*i
      return m
    })
    this.ground=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({uniforms:this.g,vertexShader:groundVertex,fragmentShader:groundFragment,
      transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}))
    this.ground.renderOrder=-2.1
    // First of the three to be drawn: the stage is taken here, through whichever lens is looking.
    this.ground.onBeforeRender=(r,_s,camera)=>this.take(r,camera as T.PerspectiveCamera)
    for(const o of [this.ground,...this.veneers]){o.frustumCulled=false;o.visible=false;o.userData.plain=true}
  }
  /** A room has been built: whatever stood in the last one is let go. */
  attach(w?:World){
    for(const {twin} of this.pairs){twin.removeFromParent();(twin.material as T.Material).dispose()}
    for(const {twin} of this.lamps){(twin as T.SpotLight).target?.removeFromParent();twin.removeFromParent();twin.dispose()}
    this.pairs=[];this.lamps=[];this.things=[];this.known.clear();this.fresh=this.laid=false;this.moved=true
    this.show(false)
    for(const o of [this.ground,...this.veneers])o.removeFromParent()
    if(this.w!==w){this.unlook();this.room?.dispose();this.room=undefined;this.frames=0;this.blind=false}
    this.w=w
    if(!w){
      // Story Mode is over: Free Explore keeps none of this. It is made again when it is next wanted.
      for(const t of [this.plate,this.under,...this.floor,this.lent])t?.dispose()
      this.plate=this.under=this.lent=undefined;this.floor=[]
      // (A picture let go but still held by whatever drew it would be made again for nothing.)
      for(const v of [this.u.plate,this.u.depth,this.g.pressed,this.g.spread,this.g.thrown,this.smear.uniforms.map])v.value=null
      this.key.shadow.dispose();this.make?.dispose();this.make=undefined;this.stage.environment=null
      return
    }
    // (Drawn by whichever scene is standing: three is told nothing of the room but these.)
    w.scene.add(this.ground,...this.veneers)
    this.stage.fog=w.scene.fog
    if(!this.lent){
      const inside=new RoomEnvironment()
      this.lent=(this.make??=new T.PMREMGenerator(this.e.renderer)).fromScene(inside,.04)
      inside.dispose()
    }
    if(!this.room)this.lit()
  }
  /** The room is going: what is laid into its picture is not let go with it. */
  leave(){for(const o of [this.ground,...this.veneers])o.removeFromParent()}
  /** A thing of the older recording, standing in the room and not drawn there. Given again once more of it has arrived
   * (a model loaded), what is new is put on the stage then rather than at the next pulse. */
  add(group:T.Object3D){
    if(!this.w)return
    if(!this.things.includes(group))this.things.push(group)
    this.u.parts.value.copy(group.userData.parts??none);this.u.breadth.value.copy(group.userData.breadth??nowhere)
    const had=this.pairs.length
    this.scan()
    // Its pictures are made ready now, while the room is being built, not when the pulse comes.
    const w=this.w
    if(this.pairs.length>had){
      warm(this.e,this.stage,null,()=>this.w===w&&this.e.world===w,this.sized(this.e.deck.composer.readBuffer,false))
      this.fresh=true
      prime(this.ground);for(const o of this.veneers)prime(o)
    }
  }
  /** Is any of it in the picture (as far as its box goes)? */
  inPicture(){
    const c=this.e.camera
    if(!this.pairs.length)return false
    this.follow()
    c.updateMatrixWorld()
    return this.frustum.setFromProjectionMatrix(this.eye.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)).intersectsBox(this.box)
  }
  // Everything under a revealed thing gets its twin on the stage, including what arrived after it was revealed.
  private scan(){
    if(!this.w)return
    for(const group of this.things)group.traverse(o=>{
      if(this.known.has(o))return
      if((o as Lamp).isLight&&((o as T.SpotLight).isSpotLight||(o as T.PointLight).isPointLight)){
        this.known.add(o)
        const from=o as Lamp,twin=(from as T.SpotLight).isSpotLight?new T.SpotLight():new T.PointLight()
        twin.matrixAutoUpdate=false;twin.castShadow=from.castShadow;twin.shadow.mapSize.set(512,512);twin.shadow.bias=-.0005
        this.stage.add(twin)
        if((twin as T.SpotLight).isSpotLight){const t=(twin as T.SpotLight).target;t.matrixAutoUpdate=false;this.stage.add(t)}
        this.lamps.push({from,twin})
        return
      }
      const from=o as T.Mesh,m=[from.material].flat()[0] as Paint|undefined
      if(!from.isMesh||!m)return
      this.known.add(o)
      // A shadow or a pool laid on the floor under something made here is not part of the thing: it throws its own.
      if(m.transparent&&!m.depthWrite&&!m.isMeshStandardMaterial)return
      const [film,glass]=this.film(m,from),twin=new T.Mesh(from.geometry,film)
      twin.matrixAutoUpdate=false
      twin.castShadow=!glass;twin.receiveShadow=true
      twin.renderOrder=+glass
      this.stage.add(twin)
      this.pairs.push({from,twin});this.moved=true;this.laid=false
    })
  }
  // The thing's own surface, whole: clearcoat, sheen, everything it was given. Only glass is done otherwise. Three looks
  // through glass by drawing what is behind it again, and on this stage there is nothing behind it: here it covers as much
  // as its own colour does, and what it reflects lies on top, so that it is the room that is seen through it.
  private film(m:Paint,from:T.Mesh):[T.MeshStandardMaterial,boolean]{
    const real=m.isMeshStandardMaterial,through=real&&(m.transmission??0)>0,glass=through||!!m.transparent&&m.opacity<1||real&&m.transparent
    const film=real?m.clone() as T.MeshPhysicalMaterial:new T.MeshStandardMaterial({color:m.color??new T.Color(1,1,1),map:m.map??null,side:m.side,
      vertexColors:m.vertexColors&&!!from.geometry.attributes.color,roughness:.85,metalness:0,alphaMap:m.alphaMap??null,alphaTest:m.alphaTest,emissive:m.emissive??new T.Color(0),emissiveIntensity:m.emissiveIntensity??1})
    // (What a clone carries of the first one's own hands on it is not wanted.)
    film.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',glass?clear:solid)}
    film.customProgramCacheKey=()=>'cord-ghost'+(glass?'-glass':'')
    film.envMapIntensity=real?m.envMapIntensity:1
    if(through){
      const p=film as T.MeshPhysicalMaterial,c=p.color
      // As thick a tint as it has colour, and no more.
      p.opacity=Math.min(p.opacity<1?p.opacity:1,T.MathUtils.clamp(.05+.6*(1-Math.max(c.r,c.g,c.b)),.05,.6))
      p.transmission=0;p.thickness=0
    }
    film.transparent=glass
    if(glass){
      film.fog=false
      // It says where it stands, or a pane with nothing but the room behind it would be taken to be behind the room.
      film.depthWrite=true
      film.blending=T.CustomBlending;film.blendSrc=film.blendSrcAlpha=T.OneFactor;film.blendDst=film.blendDstAlpha=T.OneMinusSrcAlphaFactor
      film.premultipliedAlpha=false
    }
    return [film,glass]
  }
  /** Each frame, before the room is drawn: is anything through, and where does each thing stand now. */
  show(on:boolean){
    const w=this.w,ready=!!w&&this.e.world===w&&!this.e.cold
    if(on)this.scan()
    on&&=this.pairs.length>0
    // Once the room has settled it is looked at from where the thing stands, a side a frame, and the thing drawn once unseen.
    if(ready&&this.pairs.length){
      this.frames++
      if(!on&&!this.room&&!this.blind&&this.frames>24)this.regard()
      if(!on&&this.fresh&&this.frames>6&&!this.e.unmade()){this.fresh=false;this.rehearse()}
    }
    if(on){this.follow();this.lay();this.fresh=false}
    if(on===this.on)return
    this.on=on
    for(const o of [this.ground,...this.veneers])o.visible=on
    this.falls(on)
  }
  /** While a thing stands in a sheet of falling water, that sheet is drawn just before it, so that it comes and goes over
   * the water evenly: hidden by it in grains, bright water is sparks. The rest of the time the room draws as it always has. */
  private sheets:[o:T.Object3D,order:number][]=[]
  private falls(on:boolean){
    for(const [o,order] of this.sheets)o.renderOrder=order
    this.sheets=[]
    const {x,y,z,w}=this.u.parts.value,b=this.u.breadth.value
    if(!on||!w||!this.w)return
    this.w.scene.traverse(o=>{
      const m=(o as T.Mesh).material as T.Material|undefined,at=this.v
      if(!m||Array.isArray(m)||!m.transparent||m.depthWrite||o.userData.plain)return
      at.setFromMatrixPosition(o.matrixWorld)
      if(Math.abs(at.x*x+at.y*y+at.z*z+w)<.25&&at.x>b.x&&at.x<b.y){this.sheets.push([o,o.renderOrder]);o.renderOrder=-2.05}
    })
  }
  private rehearse(){
    const r=this.e.renderer,target=r.getRenderTarget(),c=this.e.camera
    this.follow();this.lay()
    // All of it, wherever it stands: what is out of the picture now may be in it at the pulse.
    const culled=this.pairs.map(p=>p.twin)
    for(const o of culled)o.frustumCulled=false
    this.shoot(r,c,this.sized(this.e.deck.composer.readBuffer,false))
    for(const o of culled)o.frustumCulled=true
    r.setRenderTarget(target)
  }
  // The room all the way round, from where the thing stands: what its paint and its glass will show, how light it is
  // there, and where most of the light comes from.
  private regard(){
    const {e}=this,w=this.w!,r=e.renderer
    if(!this.look){
      this.follow()
      const cube=new T.WebGLCubeRenderTarget(wide,{type:T.HalfFloatType,generateMipmaps:false}),lens=new T.CubeCamera(.08,400,cube)
      lens.position.set(this.mid.x,this.box.min.y+Math.min(1,.62*this.size.y+.15),this.mid.z)
      lens.coordinateSystem=r.coordinateSystem;lens.updateCoordinateSystem()
      lens.updateMatrixWorld(true)
      this.look={cube,lens,face:0,sum:[0,0,0,0,0,0,0],sent:[]}
    }
    const look=this.look
    if(look.face<6){
      const target=r.getRenderTarget(),shadows=r.shadowMap.needsUpdate,face=look.face++,lens=look.lens.children[face] as T.PerspectiveCamera
      const reflecting=w.u.reflecting?.value
      r.shadowMap.needsUpdate=false
      // (A floor's mirror is only right for the eye.)
      if(w.u.reflecting)w.u.reflecting.value=0
      r.setRenderTarget(look.cube,face);r.render(w.scene,lens)
      if(w.u.reflecting)w.u.reflecting.value=reflecting
      // Asked for now, and read when it has been drawn: nothing waits for it.
      const gl=r.getContext() as WebGL2RenderingContext,sent=gl.createBuffer()!
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,sent)
      gl.bufferData(gl.PIXEL_PACK_BUFFER,wide*wide*16,gl.STREAM_READ)
      gl.readPixels(0,0,wide,wide,gl.RGBA,gl.FLOAT,0)
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
      look.sent.push({gl,sent,lens,by:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)!})
      r.setRenderTarget(target);r.shadowMap.needsUpdate=shadows
      return
    }
    const next=look.sent[0]
    if(next){
      const {gl}=next,done=gl.clientWaitSync(next.by,0,0)
      if(done===gl.TIMEOUT_EXPIRED)return
      this.weigh(look,next)
      return
    }
    // (Nothing read, or nothing but black: it goes on being lit as an ordinary room.)
    if(look.sum[0]+look.sum[1]+look.sum[2]>0){
      const target=r.getRenderTarget()
      this.room=(this.make??=new T.PMREMGenerator(r)).fromCubemap(look.cube.texture)
      r.setRenderTarget(target)
      this.lit(look.sum)
      this.moved=true
    }else this.blind=true
    this.unlook()
  }
  // One side of it, read: how light, of what colour, and to which side.
  private weigh(look:Look,{gl,sent,lens,by}:Look['sent'][0]){
    const read=new Float32Array(wide*wide*4),{v}=this,s=look.sum
    look.sent.shift()
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER,sent);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,read);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null)
    gl.deleteBuffer(sent);gl.deleteSync(by)
    for(let j=4;j<wide;j+=8)for(let i=4;i<wide;i+=8){
      const k=(j*wide+i)*4,x=(i+.5)/wide*2-1,y=(j+.5)/wide*2-1,each=(1+x*x+y*y)**-1.5
      const R=Math.min(read[k],1.5),G=Math.min(read[k+1],1.5),B=Math.min(read[k+2],1.5),l=.2126*R+.7152*G+.0722*B
      if(!Number.isFinite(l))continue
      v.set(x,y,.5).unproject(lens).sub(look.lens.position).normalize()
      const p=each*l*l
      s[0]+=R*each;s[1]+=G*each;s[2]+=B*each;s[3]+=each;s[4]+=v.x*p;s[5]+=v.y*p;s[6]+=v.z*p
    }
  }
  private unlook(){
    for(const {gl,sent,by} of this.look?.sent??[]){gl.deleteBuffer(sent);gl.deleteSync(by)}
    this.look?.cube.dispose();this.look=undefined
  }
  // How the stage is lit: by the room once it has been looked at, and before that as an ordinary one is.
  private lit(sum?:number[]){
    const {stage,key,sky}=this,tone=new T.Color(1,1,1)
    // Its shadow falls another way now, and may need more floor.
    this.moved=true;this.laid=false
    // What has no colour yet is a plain warm grey as this room's print develops one (each is balanced its own way), a
    // little toward the room's own light: beside a violet hall a true grey is green.
    const grey=()=>{
      const {x,y,z}=this.e.deck.film.u.gain.value,c=[1.05*tone.r/x**2,tone.g/y**2,.96*tone.b/z**2],l=.2126*c[0]+.7152*c[1]+.0722*c[2]
      this.u.grey.value.set(c[0]/l,c[1]/l,c[2]/l)
    }
    stage.environment=(sum?this.room:this.lent)!.texture
    if(!sum){
      stage.environmentIntensity=.5;sky.intensity=.5;sky.color.set('#ffffff');key.intensity=2.2;key.color.set('#fff6ea');this.from.copy(overhead);grey()
      return
    }
    const [r,g,b,n]=sum,light=Math.max(.2126*r+.7152*g+.0722*b,1e-4*n)/n
    tone.setRGB(r/n/light,g/n/light,b/n/light).lerp(new T.Color(1,1,1),.6);grey()
    // It is lit as the room is, but never lost in it: in a dark hall there is still enough to know a thing by.
    const want=T.MathUtils.clamp(.9*light+.07,.25,.5)
    stage.environmentIntensity=.8*want/light
    // The rest is plain: a thing of our world keeps its own colour under a violet sky.
    this.tint.setRGB(r/n/light,g/n/light,b/n/light).lerp(new T.Color(1,1,1),.65)
    sky.color.copy(this.tint);sky.intensity=.62*want*Math.PI
    // The key is the room's own sun, if it has one, and otherwise wherever most of the light is.
    let sun:T.DirectionalLight|undefined
    this.w!.scene.traverse(o=>{const l=o as T.DirectionalLight;if(l.isDirectionalLight&&l.visible&&l.castShadow&&l.intensity>(sun?.intensity??0))sun=l})
    if(sun){
      sun.updateWorldMatrix(true,false);sun.target.updateWorldMatrix(true,false)
      this.from.setFromMatrixPosition(sun.matrixWorld).sub(this.v.setFromMatrixPosition(sun.target.matrixWorld)).normalize()
      key.color.copy(sun.color)
    }else{
      this.from.set(sum[4],sum[5],sum[6]).normalize()
      key.color.setRGB(r/n/light,g/n/light,b/n/light)
    }
    // Never so low that the shadow runs off across the room.
    this.from.y=Math.max(this.from.y,.62);this.from.normalize()
    key.color.lerp(new T.Color('#fff1dd'),.6)
    key.intensity=T.MathUtils.clamp(.9+5.5*want,1.8,3.4)
  }
  // A thing may be moved, or stood at the size of the room: the stage, its light and its floor go with it.
  private follow(){
    const {box,part,size,mid,key}=this
    box.makeEmpty()
    for(const {from,twin} of this.pairs){
      from.updateWorldMatrix(true,false)
      if(!twin.matrix.equals(from.matrixWorld)){twin.matrix.copy(from.matrixWorld);twin.matrixWorldNeedsUpdate=true;this.moved=true}
      if(!from.geometry.boundingBox)from.geometry.computeBoundingBox()
      box.union(part.copy(from.geometry.boundingBox!).applyMatrix4(from.matrixWorld))
    }
    // A lamp inside a thing is lit here, as it is set there.
    for(const {from,twin} of this.lamps){
      from.updateWorldMatrix(true,false)
      twin.matrix.copy(from.matrixWorld);twin.matrixWorldNeedsUpdate=true
      twin.color.copy(from.color);twin.intensity=from.intensity;twin.distance=from.distance;twin.decay=from.decay
      if((twin as T.SpotLight).isSpotLight){
        const a=from as T.SpotLight,b=twin as T.SpotLight
        b.angle=a.angle;b.penumbra=a.penumbra
        a.target.updateWorldMatrix(true,false);b.target.matrix.copy(a.target.matrixWorld);b.target.matrixWorldNeedsUpdate=true
      }
    }
    const was=this.v.copy(size),x=mid.x,z=mid.z
    box.getSize(size);box.getCenter(mid)
    if(!was.equals(size)||x!==mid.x||z!==mid.z)this.laid=false
    if(!this.moved)return
    const reach=.5*size.length()+.6*size.y+.1,c=key.shadow.camera
    key.target.position.copy(mid);key.position.copy(mid).addScaledVector(this.from,2.4*reach)
    c.left=c.bottom=-reach;c.right=c.top=reach;c.near=.1*reach;c.far=4.7*reach
    c.updateProjectionMatrix()
    key.shadow.normalBias=.004*reach
  }
  // The floor under it as the room really has it, and what of the thing presses close on it.
  private lay(){
    if(this.laid)return
    const r=this.e.renderer,target=r.getRenderTarget(),alpha=r.getClearAlpha(),auto=r.autoClear,shadows=r.shadowMap.needsUpdate
    r.getClearColor(this.tint)
    const w=this.w!,{box,size,mid}=this,relief=Relief.of(w),foot=this.things.reduce((y,o)=>Math.min(y,o.getWorldPosition(this.v).y),Infinity)
    this.laid=true
    const lean=Math.hypot(this.from.x,this.from.z)/this.from.y,side=Math.max(size.x,size.z)+2*Math.min(size.y*lean,2.2*Math.max(size.x,size.z)+1)+.8
    const n=cells+1,at=new Float32Array(n*n*3),uv=new Float32Array(n*n*2),held=new Float32Array(n*n),index:number[]=[]
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const k=j*n+i,x=mid.x+(i/cells-.5)*side,z=mid.z+(j/cells-.5)*side,f=w.floor(x,z),y=relief?.over(x,z,f)??f
      // Off a ledge, or up a wall, there is nothing for it to lie on.
      const off=Math.abs(y-foot)
      at.set([x,Number.isFinite(y)?y:foot,z],k*3);uv.set([i/cells,1-j/cells],k*2)
      held[k]=Number.isFinite(y)?1-T.MathUtils.smoothstep(off,.35,.7):0
      if(i<cells&&j<cells)index.push(k,k+n,k+1,k+1,k+n,k+n+1)
    }
    this.ground.geometry.dispose()
    const g=this.ground.geometry=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(at,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('held',new T.BufferAttribute(held,1))
    g.setIndex(index)
    // From underneath, looking up (and turned about, so that east stays east).
    if(!this.floor.length)this.floor=[0,1,2].map(()=>new T.WebGLRenderTarget(press,press,{type:T.HalfFloatType,depthBuffer:true}))
    const [a,b,c]=this.floor,high=Math.min(.9,.2+.5*size.y),lens=new T.OrthographicCamera(side/2,-side/2,side/2,-side/2,.01,box.max.y-box.min.y+2)
    lens.up.set(0,0,-1);lens.position.set(mid.x,box.min.y-.5,mid.z);lens.lookAt(mid.x,box.min.y+1,mid.z);lens.updateMatrixWorld()
    this.sole.uniforms.foot.value=foot;this.sole.uniforms.high.value=high
        r.setClearColor(0,0);r.autoClear=true;r.shadowMap.needsUpdate=false
    this.stage.overrideMaterial=this.sole
    r.setRenderTarget(a);r.render(this.stage,lens)
    this.stage.overrideMaterial=null
    this.quad.material=this.smear
    const blur=(from:T.WebGLRenderTarget,to:T.WebGLRenderTarget,by:number)=>{
      for(const [f,t,x,y] of [[from,b,by,0],[b,to,0,by]] as const){
        this.smear.uniforms.map.value=f.texture;this.smear.uniforms.by.value.set(x/side,y/side)
        r.setRenderTarget(t);this.quad.render(r)
      }
    }
    // Close under it, hard on the floor; and all round it, the light it keeps off.
    const under=Math.min(.16*Math.sqrt(Math.max(size.x,size.z,.3)),.5)
    blur(a,c,.35*under);blur(c,c,under);blur(a,a,.022)
    this.g.pressed.value=a.texture;this.g.spread.value=c.texture
    r.setRenderTarget(target);r.autoClear=auto;r.setClearColor(this.tint,alpha);r.shadowMap.needsUpdate=shadows
  }
  // The stage through a lens, onto a plate of its own. Its shadows are drawn again only when something has moved.
  private shoot(r:T.WebGLRenderer,camera:T.PerspectiveCamera,to:T.WebGLRenderTarget){
    const alpha=r.getClearAlpha(),auto=r.autoClear,shadows=r.shadowMap.needsUpdate
    r.getClearColor(this.tint)
    r.setClearColor(0,0);r.autoClear=true
    r.shadowMap.needsUpdate=this.moved
    r.setRenderTarget(to);r.render(this.stage,camera)
    this.moved=false
    r.autoClear=auto;r.setClearColor(this.tint,alpha);r.shadowMap.needsUpdate=shadows
  }
  private sized(like:{width:number,height:number},mirror:boolean){
    const {width,height}=like
    let t=mirror?this.under:this.plate
    if(!t){
      t=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,samples:mirror?0:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,
        depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType)})
      if(mirror)this.under=t
      else this.plate=t
    }else if(t.width!==width||t.height!==height)t.setSize(width,height)
    return t
  }
  /** Which plate this lens has: 0 none. */
  private whose(camera:T.Camera){return camera===this.e.camera?1:camera===this.w?.mirror?.camera?2:0}
  private take(r:T.WebGLRenderer,camera:T.PerspectiveCamera){
    const who=this.whose(camera),target=r.getRenderTarget(),{u,g}=this
    // (A room drawn a few dots across, to have its programs made, asks for no plate.)
    u.on.value=g.on.value=0
    if(!who||!target||target.width<16||!this.on)return
    const plate=this.sized(target,who===2)
    this.shoot(r,camera,plate)
    r.setRenderTarget(target)
    u.on.value=1;g.on.value=who===1?1:0
    g.thrown.value=this.key.shadow.map?.texture??null;g.toKey.value.copy(this.key.shadow.matrix)
    u.plate.value=plate.texture;u.depth.value=plate.depthTexture;u.px.value.set(1/target.width,1/target.height)
    u.line.value=target.height/1080*7
    u.back.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).invert()
    u.stands.value.set(this.box.min.y,Math.max(.05,this.size.y))
  }
}
