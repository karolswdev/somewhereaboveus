import * as T from 'three'
import {FullScreenQuad,Pass} from 'three/addons/postprocessing/Pass.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import type {Engine} from '../engine'
import type {World} from '../world'
import {pigmentMap} from '../materials/pigment'
import {prime} from '../prime'

// What the old tape still holds of a room. A thing handed to Strip.reveal is
// never drawn in the dream. While the older recording is through, the same
// lens photographs those things alone on a stage of their own, as real things
// of our world: their own pictures, colours and roughness, under a plain
// overhead light and the light of an ordinary room, with the shadows they
// threw. That plate is played back as the old tape would play it, and the film
// mixes it under the dream as signal (develop, in postprocessing): where a thing
// stands it holds the dream back and adds its own picture, so it shows as a
// double exposure against a white fall by day as it does in a dark hall. The
// dye, the chroma lag, the lines and the grain then take both recordings alike.
//
// The older recording keeps its own time. Its lines sit a little out against
// the dream's, its frame rides a line up or down, its colour is smeared along
// the line while its detail stays, and its brightness drags off to the right in
// red and leads in cyan, as a bright thing does on worn tape. It comes in
// behind the tear and goes a band of lines at a time.
//
// A light inside a revealed thing, left switched off (`visible` false), is lit
// on the stage only: a lamp left on lights itself and nothing of the dream.
// Things may arrive after they were revealed (a model still loading): whatever
// is under a revealed group when the recording comes through is on the tape.
//
// Where a room's floor already reflects, a second set stands in the room for
// the mirror's lens alone (layer 1), so the floor shows it as it shows
// everything else. No pass runs and nothing is drawn while nothing is through.

/** Where the old light came from, and how much of it there was: a key, the ceiling's own return, and the room's. */
const sun=new T.Vector3(.42,.8,.43).normalize(),keyPower=2,skyPower=.5,roomPower=.55
// A thing as our world's camera took it, as signal: exposed, its highlights rolled off, its colour kept, a little
// warmth from the tape. Its darks hold the dream back less than its lights.
const taken=/* glsl */`
vec4 taken(vec3 lit){
  vec3 c=pow(1.-exp(-max(lit,vec3(0.))*1.6),vec3(1./2.2));
  float y=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(y),c,.94)*vec3(1.05,1.,.9);
  return vec4(c,.6+.26*smoothstep(0.,.8,y));
}`
// How a surface of the stage stands to the room in front of the same lens: behind anything of the dream's it is
// not seen, coming up to a surface it sinks into it, and distance takes it as it takes the room.
const lens=/* glsl */`
uniform sampler2D zScene;uniform vec2 texel,range,haze;
${taken}
float roomDepth(){
  float z=texture2D(zScene,gl_FragCoord.xy*texel).r;
  return range.x*range.y/(range.y-(range.y-range.x)*z);
}
float air(float vz){return 1.-.65*smoothstep(haze.x,haze.y,vz);}
`
// On the plate, alpha is how much of the dream a thing holds back and rgb its own picture, by as much.
const exposed=/* glsl */`
  float vz=vViewPosition.z,seen=clamp((roomDepth()-vz)/(.05+.014*vz)+.3,0.,1.);
  if(seen<=0.)discard;
  vec4 old=taken(outgoingLight);
  gl_FragColor=vec4(old.rgb,1.)*old.a*seen*air(vz);`
// The shadow it threw, on whatever of the room lies where its floor was.
const thrown=/* glsl */`
  float on=1.-smoothstep(.04,.13+.012*vz,abs(roomDepth()-vz));
  vec2 r=vq*2.-1.;
  gl_FragColor=vec4(0.,0.,0.,.26*(1.-getShadowMask())*on*(1.-smoothstep(.5,1.,dot(r,r)))*air(vz));`
// In the floor: the same thing as the mirror's lens finds it, let in by the same tear. No shadows there.
const echoShader=/* glsl */`
uniform mat4 lens;uniform float level,was,front,stay,plane,textured;uniform vec3 tint,sun;uniform sampler2D tex;
varying vec3 wp,wn;varying vec2 vu;
#ifdef USE_COLOR
varying vec3 paint;
#endif
${taken}
void main(){
  vec3 c=tint,n=normalize(gl_FrontFacing?wn:-wn);
  #ifdef USE_COLOR
  c*=paint;
  #endif
  if(textured>.5)c*=texture2D(tex,vu).rgb;
  c*=${(keyPower/Math.PI).toFixed(3)}*max(0.,dot(n,sun))+${((skyPower+roomPower)/Math.PI).toFixed(3)}*(.75+.25*n.y);
  vec4 q=lens*vec4(wp.x,2.*plane-wp.y,wp.z,1.);
  float k=mix(min(was,level),level,smoothstep(-.015,.06,front-(q.y/q.w*.5+.5)))*stay;
  gl_FragColor=vec4(pow(taken(c).rgb,vec3(2.2))*(.5*k),1.);
}`
const echoVertex=/* glsl */`
varying vec3 wp,wn;varying vec2 vu;
#ifdef USE_COLOR
varying vec3 paint;
#endif
void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  wp=p.xyz;wn=mat3(modelMatrix)*normal;vu=uv;
  #ifdef USE_COLOR
  paint=color.rgb;
  #endif
  gl_Position=projectionMatrix*viewMatrix*p;
}`
const printShader=/* glsl */`
varying vec2 v;
uniform sampler2D plate,pigment;
uniform vec2 px,logical;
uniform float time,level,was,front,stay;
const vec3 Y=vec3(.2126,.7152,.0722);
float lineNoise(float row,float phase){return texture2D(pigment,vec2(row,phase)).g-.5;}
void main(){
  // Only what the tear has passed is through, and it comes brightest just under the line.
  float under=front-v.y,k=mix(min(was,level),level,smoothstep(-.015,.06,under));
  float fresh=front<1.5?exp(-max(under,0.)*8.):0.;
  // Going, it drops out a band of lines at a time.
  float band=.6*clamp(.5+1.1*lineNoise(v.y*1.3,time*.045)+.5*lineNoise(v.y*11.,time*.23),0.,1.);
  k*=smoothstep(band,band+.38,stay);
  if(k<.002){gl_FragColor=vec4(0.);return;}
  float loose=max(1.-stay,fresh);
  // The older recording keeps its own time: each line sits a little out, and the frame rides a line or two.
  vec2 uv=v,dx=vec2(logical.x,0.);
  uv.y+=px.y*(1.2*sin(time*1.9)+.9*sin(floor(time*12.5)*4.7));
  uv.x+=logical.x*((1.2+13.*loose)*lineNoise(v.y*2.3,time*.37)+(.4+4.*loose)*lineNoise(v.y*23.,time*1.9));
  // Its detail is kept along the line; its colour is smeared along it and sits a little late, as tape's does.
  vec4 g=.6*texture2D(plate,uv)+.2*(texture2D(plate,uv-.8*dx)+texture2D(plate,uv+.8*dx));
  vec3 hue=.36*texture2D(plate,uv-2.*dx,1.).rgb+.24*(texture2D(plate,uv-5.*dx,1.5).rgb+texture2D(plate,uv+1.*dx,1.5).rgb)+.16*texture2D(plate,uv-9.*dx,2.).rgb;
  float here=dot(g.rgb,Y);
  vec3 pic=max(vec3(0.),here+hue-dot(hue,Y));
  // Its brightness drags off to the right in red, and leads a little in cyan.
  float lag=0.,lead=0.;
  for(int i=1;i<=5;i++){
    float f=float(i);
    lag+=dot(texture2D(plate,uv-dx*(3.+4.2*f),1.).rgb,Y)*exp(-.42*f);
    if(i<=3)lead+=dot(texture2D(plate,uv+dx*(3.+3.4*f),1.).rgb,Y)*exp(-.6*f);
  }
  vec3 light=pic*k*(1.+.6*fresh);
  light+=pow(k,.6)*(.4+.9*loose)*(max(0.,lag/1.68-here)*vec3(.9,.25,.09)+max(0.,lead/1.015-here)*vec3(.05,.33,.42));
  // It glows a little past its own edges, as anything bright does on this stock.
  light+=k*vec3(1.,.86,.6)*(.12*dot(texture2D(plate,uv,3.5).rgb,Y)+.1*dot(texture2D(plate,uv,5.2).rgb,Y));
  // Its own lines: a field of them, half as many as the dream's, drifting.
  light*=1.+.1*sin(v.y*min(240.,.207/px.y)*6.2831853+time*2.2);
  gl_FragColor=vec4(light,g.a*k);
}`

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
  const r=e.renderer,was=r.getRenderTarget()
  r.setRenderTarget(into)
  try{r.compile(what,e.camera,target)}finally{r.setRenderTarget(was)}
}

const white=new T.Color(1,1,1)
/** Whatever a thing was painted with: a real model's standard material, or the flat paint of one made here. */
type Paint=T.MeshStandardMaterial&T.MeshLambertMaterial
type Lamp=T.PointLight|T.SpotLight

export class Ghosts extends Pass{
  /** level: how much is through. was: what showed before the tear set off. front: where the tear has got to
   * (2: not in the frame). stay: 1 while it holds, falling to 0 as it goes. */
  readonly u={level:{value:0},was:{value:0},front:{value:2},stay:{value:1},time:{value:0},
    plate:{value:null as T.Texture|null},pigment:{value:pigmentMap},px:{value:new T.Vector2()},logical:{value:new T.Vector2()},
    zScene:{value:null as T.Texture|null},texel:{value:new T.Vector2()},range:{value:new T.Vector2()},haze:{value:new T.Vector2(60,300)},
    lens:{value:new T.Matrix4()},plane:{value:0},sun:{value:sun}}
  private stage=new T.Scene()
  private key=new T.DirectionalLight('#fff6ea',keyPower)
  private floor:T.Mesh
  /** The light of an ordinary room, for what is shiny or rough to show it. Made when a story room is, and let go after. */
  private room?:T.WebGLRenderTarget
  /** The stage as the lens saw it, and the same played back off the old tape. */
  private plate=new T.WebGLRenderTarget(1,1,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  private played=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  private print:FullScreenQuad
  private things:T.Object3D[]=[]
  private pairs:{from:T.Mesh,twin:T.Mesh,echo?:T.Mesh}[]=[]
  private lamps:{from:Lamp,twin:Lamp}[]=[]
  private known=new Set<T.Object3D>()
  private w?:World
  /** Something new is on the stage that has never been drawn. */
  private fresh=false
  private tone=new T.Color()
  private inverse=new T.Matrix4()
  private box=new T.Box3();private part=new T.Box3();private size=new T.Vector3();private mid=new T.Vector3()
  constructor(private e:Engine){
    super()
    this.enabled=false;this.needsSwap=false
    this.u.plate.value=this.plate.texture
    this.print=new FullScreenQuad(new T.ShaderMaterial({uniforms:this.u,fragmentShader:printShader,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',depthTest:false,depthWrite:false}))
    const key=this.key
    key.castShadow=true
    key.shadow.mapSize.set(512,512);key.shadow.bias=-.0005
    // The floor the thing stood on is not on the tape. Its shadow is.
    const ground=new T.ShadowMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneFactor,
      blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor})
    ground.onBeforeCompile=s=>{
      Object.assign(s.uniforms,this.u)
      s.vertexShader='varying float vz;varying vec2 vq;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvz=-mvPosition.z;vq=uv;')
      s.fragmentShader='varying float vz;varying vec2 vq;\n'+lens+s.fragmentShader.replace(/gl_FragColor\s*=[^;]*;/,thrown)
    }
    this.floor=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),ground)
    this.floor.receiveShadow=true
    this.stage.add(new T.HemisphereLight('#ffffff','#807a70',skyPower),key,key.target,this.floor)
    this.stage.environmentIntensity=roomPower
    // Between the room as the lens saw it and the film that develops it.
    e.deck.composer.insertPass(this,1)
  }
  override setSize(w:number,h:number){
    this.plate.setSize(w,h);this.played.setSize(w,h)
    this.u.px.value.set(1/w,1/h);this.u.texel.value.set(1/w,1/h)
    this.u.logical.value.set(1/innerWidth,1/innerHeight)
  }
  /** A room has been built: whatever stood in the last one is let go. */
  attach(w?:World){
    for(const {twin,echo} of this.pairs){
      twin.removeFromParent();(twin.material as T.Material).dispose()
      echo?.removeFromParent();(echo?.material as T.Material|undefined)?.dispose()
    }
    for(const {twin} of this.lamps){twin.removeFromParent();twin.dispose()}
    this.pairs=[];this.lamps=[];this.things=[];this.known.clear();this.w=w;this.fresh=false
    this.show(false)
    if(!w){
      // Story Mode is over: Free Explore keeps none of the old tape's plates. They are made again when one is next wanted.
      this.plate.dispose();this.played.dispose();this.key.shadow.dispose()
      this.room?.dispose();this.room=undefined;this.stage.environment=null
      return
    }
    if(!this.room){
      const make=new T.PMREMGenerator(this.e.renderer),inside=new RoomEnvironment()
      this.room=make.fromScene(inside,.04)
      inside.dispose();make.dispose()
      this.stage.environment=this.room.texture
    }
    const fog=w.scene.fog
    if(fog instanceof T.Fog)this.u.haze.value.set(fog.near,fog.far)
    else this.u.haze.value.set(60,300)
    if(w.mirror){
      w.mirror.camera.layers.enable(1)
      this.u.plane.value=w.mirror.position.y
    }
  }
  /** A thing of the older recording, standing in the room and not drawn there. Given again once more of it has arrived
   * (a model loaded), what is new is put on the stage then rather than at the next pulse. */
  add(group:T.Object3D){
    if(!this.w)return
    if(!this.things.includes(group))this.things.push(group)
    const had=this.pairs.length
    this.scan()
    // Its pictures are made ready now, while the room is being built, not when the pulse comes.
    const w=this.w
    if(this.pairs.length>had){
      warm(this.e,this.stage,null,()=>this.w===w&&this.e.world===w,this.plate);this.fresh=true
      for(let i=had;i<this.pairs.length;i++)if(this.pairs[i].echo)prime(this.pairs[i].echo!)
    }
  }
  // Everything under a revealed thing gets its twin on the stage, including what arrived after it was revealed.
  private scan(){
    const w=this.w
    if(!w)return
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
      // A shadow or a pool laid on the floor is not part of the thing: the stage throws its own.
      if(m.transparent&&!m.depthWrite)return
      const painted=m.vertexColors&&!!from.geometry.attributes.color
      const film=new T.MeshStandardMaterial({color:m.color??white,vertexColors:painted,side:m.side,fog:false,
        map:m.map??null,normalMap:m.normalMap??null,roughnessMap:m.roughnessMap??null,metalnessMap:m.metalnessMap??null,
        aoMap:m.aoMap??null,alphaMap:m.alphaMap??null,alphaTest:m.alphaTest,emissiveMap:m.emissiveMap??null,
        emissive:m.emissive??new T.Color(0),emissiveIntensity:m.emissiveIntensity??1,
        roughness:m.isMeshStandardMaterial?m.roughness:.85,metalness:m.isMeshStandardMaterial?m.metalness:0})
      if(m.normalMap)film.normalScale.copy(m.normalScale)
      film.onBeforeCompile=s=>{
        Object.assign(s.uniforms,this.u)
        s.fragmentShader=lens+s.fragmentShader.replace('#include <opaque_fragment>',exposed)
      }
      film.customProgramCacheKey=()=>'cord-ghost'
      const twin=new T.Mesh(from.geometry,film)
      twin.matrixAutoUpdate=false
      twin.castShadow=twin.receiveShadow=true
      this.stage.add(twin)
      let echo:T.Mesh|undefined
      if(w.mirror){
        echo=new T.Mesh(from.geometry,new T.ShaderMaterial({vertexShader:echoVertex,fragmentShader:echoShader,
          uniforms:{...this.u,tint:{value:m.color??white},tex:{value:m.map??null},textured:{value:m.map?1:0}},
          vertexColors:painted,side:m.side,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
        echo.matrixAutoUpdate=false;echo.visible=this.enabled
        echo.layers.set(1);echo.userData.plain=true
        // Where the picture's own lens is this frame: the mirror's is drawn first.
        echo.onBeforeRender=()=>{this.u.lens.value.multiplyMatrices(this.e.camera.projectionMatrix,this.inverse.copy(this.e.camera.matrixWorld).invert())}
        w.scene.add(echo)
      }
      this.pairs.push({from,twin,echo})
    })
  }
  /** Each frame, before the room is drawn: is anything through, and where does each thing stand now. */
  show(on:boolean){
    if(on)this.scan()
    on&&=this.pairs.length>0
    if(on){this.follow();this.fresh=false}else if(this.fresh)this.rehearse()
    if(on===this.enabled)return
    this.enabled=on
    // The film mixes the played plate under the dream only while there is one.
    const film=this.e.deck.film.u
    film.taped.value=on?this.played.texture:null;film.through.value=+on
    for(const {echo} of this.pairs)if(echo)echo.visible=on
  }
  // A program is only finished, and a picture only sent up, on the frame it is first really drawn, and that was the frame
  // of the pulse. So the stage is drawn once, onto its own plate, with nothing through: nobody sees it.
  private rehearse(){
    this.fresh=false
    if(!this.pairs.length||this.e.world!==this.w)return
    const r=this.e.renderer,target=r.getRenderTarget(),shadows=r.shadowMap.needsUpdate
    this.follow()
    // All of it, wherever it stands: what is out of the picture now may be in it at the pulse.
    const culled:T.Object3D[]=[]
    this.stage.traverse(o=>{if(o.frustumCulled){culled.push(o);o.frustumCulled=false}})
    this.render(r,this.plate,this.e.deck.composer.readBuffer)
    for(const o of culled)o.frustumCulled=true
    r.setRenderTarget(target);r.shadowMap.needsUpdate=shadows
  }
  // A thing may be moved, or stood at the size of the room: the stage, its light and its floor go with it.
  private follow(){
    const {box,part,size,mid,key,floor}=this
    box.makeEmpty()
    for(const {from,twin,echo} of this.pairs){
      from.updateWorldMatrix(true,false)
      for(const o of [twin,echo])if(o){o.matrix.copy(from.matrixWorld);o.matrixWorldNeedsUpdate=true}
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
    box.getSize(size);box.getCenter(mid)
    const reach=.5*size.length()+size.y,side=2*(.5*Math.max(size.x,size.z)+size.y),c=key.shadow.camera
    floor.position.set(mid.x,box.min.y+.004*reach,mid.z);floor.scale.set(side,1,side)
    key.target.position.copy(mid);key.position.copy(mid).addScaledVector(sun,2.2*reach)
    c.left=c.bottom=-reach;c.right=c.top=reach;c.near=.2*reach;c.far=4.4*reach
    c.updateProjectionMatrix()
    key.shadow.normalBias=.012*reach
  }
  override render(renderer:T.WebGLRenderer,_write:T.WebGLRenderTarget,read:T.WebGLRenderTarget){
    const u=this.u,c=this.e.camera,alpha=renderer.getClearAlpha(),auto=renderer.autoClear
    renderer.getClearColor(this.tone)
    u.zScene.value=read.depthTexture;u.range.value.set(c.near,c.far)
    u.time.value=this.e.deck.film.u.time.value
    // The older recording, through the same lens, on a plate of its own. The room's shadows were drawn before this.
    renderer.shadowMap.needsUpdate=true
    renderer.setClearColor(0,0);renderer.autoClear=true
    renderer.setRenderTarget(this.plate);renderer.render(this.stage,c)
    // And played back, for the film to mix under the room.
    renderer.setRenderTarget(this.played);this.print.render(renderer)
    renderer.autoClear=auto;renderer.setClearColor(this.tone,alpha)
  }
  override dispose(){
    this.attach()
    this.key.shadow.dispose();this.floor.geometry.dispose();(this.floor.material as T.Material).dispose()
    this.plate.dispose();this.played.dispose();this.print.material.dispose();this.print.dispose()
  }
}
