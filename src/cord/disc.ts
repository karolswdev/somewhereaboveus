import * as T from 'three'
import type {World,Pt} from '../world'
import {abyss} from './abyss'
import {real,release} from './real'

// THE ROOM BELOW. What is certainly true of the visitor this second, and no
// more: a chair pushed back from a desk, a screen left on with the gold
// picture in it, and a window at the hour it really is. There are no walls.
// The room is where its own light falls and nowhere else.
//
// It is the one place in the dream made of real things: a desk, a chair with
// somebody's cardigan over it, a laptop and a lamp, real boards, all modelled
// for this (public/models/cord, CREDITS.md), lit
// physically by what is in it, with real shadows. Nothing of the dream is
// taken away for it. The disc keeps its sky, its grain and its gold; the room
// is simply down there, a very long way under the horizon, and the dream's
// film takes it like everything else. From the stair it is one warm star where
// no star is. Looked at from the edge it comes up the way a dark room does to
// eyes that wait: the screen, what the screen lights, then the window.
//
// Where it lies. A long way off and under the horizon by a little more than
// thirty degrees, on the bearing of `vantage`: the clear stretch of rim to the
// right of the maze arch. It is built several times life size and leant toward
// the edge, so that it is seen from above; no wing reaches it.
//
// How it is drawn. It takes no light from the disc and gives none: it stands on
// a stage of its own with its own lights, photographed through the same lens
// into a plate, and that plate is laid into the dream at the depth it was taken
// at, so that the disc's near things stand in front of it and its haze and
// glows pass over it as they should.

const {sin,cos,PI}=Math
const {smoothstep,lerp,clamp}=T.MathUtils
const bearing=2.557,slant=125,fall=.57,tip=.4,rim=17.03
/** Times life, on a wide screen. An upright one is narrow, and is given more. */
const size=6.46
/** Once it has come up and is still looked at, it comes this much nearer: enough that the window, each casement, the
 * blind and the door with its light are each forty pixels or more of a 1280x720 frame. Only at the World Disc: from
 * the overlooks it is meant to look smaller. */
const reach=2.5
/** Where the gold leads: the eye of a visitor a few steps short of the edge, on the rise behind it. */
export const vantage:Pt=[sin(bearing)*13.5,2.7,cos(bearing)*13.5]

// Local frame: +x to the visitor's right, +z back toward the disc, floor at 0, in metres of an ordinary room. It is
// the frame room-below.glb was composed in. The far wall is not there, but the window stands in it; the glass is
// left, right, sill, head.
const wall=-2,glass=[-1.9,-.6,.95,2.2]
/** The middle of the laptop's lit screen (it faces +z), and its corner and size in the screen's own frame. */
const screenAt=[1.1,.902,-1.739],screenBox=[-.2,0,.4,.25]
/** Where what it throws comes from: a hand over the lid, so that it clears the edge of the desk and finds the boards. */
const screenLight=[1.1,1.26,-1.7]
/** The lamp in the street as the floor is lit by it; and where in the glass it is found from the end of the gold. */
const lampAt=[-4.5,7.6,-7.5],lampIn=[-1.6,1.9],lampDeep=1.5
/** What is looked at from the edge: the floor between the window and the chair. */
const heart=[-.05,.6,-.6]
/** A door with nobody seen behind it, standing where a wall would be on the left: its face, and the run of the crack under it. */
const door=[-2.7,-.71,.11]
/** It is turned this far toward the edge about its middle, so that from up there its face is seen and not only its edge. */
const doorTurn=-.62
/** The desk lamp, switched off, at the back of the desk. */
const desk={at:[.51,.751,-1.8],yaw:-2.3}

/** What the visitor has said of where they are, as it shows in the room: someone in the next room is a warm crack of
 * light under a closed door; cold is breath on the glass, warm a window left ajar; no window is the blind pulled down. */
export interface Said{door:boolean,mist:boolean,ajar:boolean,blind:boolean}
export const said=(a:Record<string,number>):Said=>({door:a.next===1,mist:a.cold===1,ajar:a.cold===2,blind:a.window===2})
/** Which one thing in the room answers a pulse from the edge, a moment late: the door (the last thing asked), else the
 * blind (it hides the glass behind it), else the open casement or the breath on the glass; with none of them, the
 * window's own light. */
type Stirs='door'|'blind'|'ajar'|'mist'|'glass'
const stirs=(s:Said):Stirs=>s.door?'door':s.blind?'blind':s.ajar?'ajar':s.mist?'mist':'glass'
/** Somewhere other than off the edge of the disc: straight down from `centre` is the floor between the window and
 * the chair, `scale` times life, tipped back by `tip` and turned to `yaw`. `most`: how far it ever comes up. */
export interface Place{centre:T.Vector3,scale:number,tip:number,yaw:number,most:number}

// hour · glass above, glass below · the light the window lets in · the street lamp
const night=[.012,.02,.06,.022,.03,.075,.03,.045,.11,1]
const hours=[
  [0,...night],[5.3,...night],
  // Grey-blue before the sun: the lamp goes out on it.
  [6.4,.1,.16,.3,.17,.23,.36,.9,1.3,2.3,0],[7.5,.5,.62,.86,.62,.72,.9,3.6,4.3,5.8,0],
  // Day is one white sky from the sill to the head.
  [8.8,2.5,2.7,2.9,2.2,2.36,2.5,9,9.8,10.6,0],[15.8,2.5,2.7,2.9,2.2,2.36,2.5,9,9.8,10.6,0],
  [17.2,.8,.92,1.3,1,.98,1.16,3.6,4.2,5.9,0],
  // Dusk: deep blue over a paler band, and then the lamp.
  [18.5,.09,.15,.46,.3,.3,.56,.8,1.1,2.5,0],[19.4,.035,.06,.2,.09,.11,.25,.24,.36,.9,1],
  [20.7,...night],[24,...night]
]

const glsl=(a:number[])=>`vec${a.length}(${a.map(x=>x.toFixed(4)).join(',')})`
// The view out of the glass: the sky at the hour and, after dark, one lamp down in the street, seen from above.
const paneVertex=/* glsl */`
uniform mat4 local;varying vec3 p;
void main(){vec4 w=modelMatrix*vec4(position,1.);p=(local*w).xyz;gl_Position=projectionMatrix*viewMatrix*w;}`
const paneFragment=/* glsl */`
uniform vec3 above,under,lamp,eye,street;uniform vec4 said;uniform float then;varying vec3 p;
const vec4 glass=${glsl(glass)};
void main(){
  vec3 d=p-eye;vec2 q=(eye+d*(street.z-eye.z)/d.z-street).xy,pool=(q+vec2(0.,.96))*vec2(2.5,7.4);
  vec3 out_=mix(under,above,smoothstep(glass.z,glass.w,p.y))+lamp*(30.*exp(-dot(q,q)*520.)+.3*exp(-dot(q,q)*60.)+.3*exp(-dot(pool,pool)));
  if(said.y>.5){
    // It is cold where they are: their breath is on the glass, thickest low down, and runs in beads.
    vec2 b=vec2(p.x*38.,p.y*30.);float bead=step(.93,fract(sin(dot(floor(b),vec2(12.99,78.23)))*43758.5));
    float breath=.75*(1.-smoothstep(glass.z,glass.w,p.y))+.25;
    out_=mix(out_,vec3(dot(out_,vec3(.3,.5,.2)))*.55+vec3(.05,.055,.07),breath*.85)+bead*breath*.06;
    // A pulse reaches it: a breath blooms on the glass from inside, low in the middle, and fades back into the rest.
    vec2 m=(p.xy-vec2(-1.25,1.4))*vec2(.9,1.1);float puff=said.z*exp(-dot(m,m)*3.5);
    out_=mix(out_,vec3(.34,.33,.33),puff);
  }
  gl_FragColor=vec4(out_*then,1.);
}`
// The picture on the laptop, as it was first seen, and one line of the tape climbing it. `box`: the screen's corner and size.
const screenVertex=/* glsl */`
uniform vec4 box;varying vec2 v;
void main(){v=(position.xy-box.xy)/box.zw;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const screenFragment=/* glsl */`
uniform sampler2D picture;uniform vec4 crop;uniform float tm,glow;varying vec2 v;
void main(){
  vec3 shot=texture2D(picture,v*crop.xy+crop.zw).rgb;
  shot=max(vec3(0.),mix(vec3(dot(shot,vec3(.3,.5,.2))),shot,1.2))*vec3(1.1,1.,.84);
  float line=exp(-pow((fract(v.y-tm*.06)-.5)*8.,2.));
  gl_FragColor=vec4((shot*2.4+vec3(.2,.13,.05))*glow*(1.+.2*line),1.);
}`
// The stage's plate, laid into the dream at the depth it was taken at. Seen through a floor that has thinned, it is
// there only inside the round of it; and only where its own light falls.
const plateFragment=/* glsl */`
uniform sampler2D picture,depth;uniform vec2 texel;uniform vec4 iris;uniform float on;
void main(){
  if(on<.5)discard;
  vec2 q=gl_FragCoord.xy*texel;vec4 c=texture2D(picture,q);
  float m=iris.z>0.?1.-smoothstep(iris.z*.62,iris.z,length(gl_FragCoord.xy-iris.xy)):1.;
  float a=c.a*m*smoothstep(.0008,.012,dot(c.rgb,vec3(.3,.5,.2)));
  if(a<.004)discard;
  gl_FragDepth=texture2D(depth,q).r;
  gl_FragColor=vec4(c.rgb,a);
}`

/** A spot light of the stage, by where it is and what it looks at, in the room's own metres. */
function spot(stage:T.Object3D,at:number[],to:number[],angle:number,penumbra:number,shadow:boolean){
  const l=new T.SpotLight(0xffffff,0,0,angle,penumbra,2)
  l.position.set(at[0],at[1],at[2]);l.target.position.set(to[0],to[1],to[2])
  if(shadow){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0004}
  stage.add(l,l.target)
  return l
}

/** `still`: the visitor's own first sight of the Skymall, if it was kept. Without one, the picture everyone is shown.
 * `keys` is kept for the callers: the laptop has its own keyboard. */
export function roomBelow(w:World,still?:string,_keys=true,s:Said=said({}),place?:Place){
  const colour=()=>({value:new T.Color(0,0,0)})
  const blank=new T.DataTexture(new Uint8Array([255,176,84,255]),1,1)
  blank.colorSpace=T.SRGBColorSpace;blank.needsUpdate=true
  const star={value:1},span={value:1},beat={value:0}
  const u={above:colour(),under:colour(),lamp:colour(),eye:{value:new T.Vector3()},street:{value:new T.Vector3()},
    said:{value:new T.Vector4(+s.door,+s.mist)},then:{value:0},local:{value:new T.Matrix4()}}
  const v={picture:{value:blank as T.Texture},crop:{value:new T.Vector4(1,1,0,0)},box:{value:new T.Vector4(...screenBox)},tm:w.u.tm,glow:{value:0}}
  const shot=new T.TextureLoader().load(still||'/share.jpg',t=>{
    // Cut to the shape of the screen, from the middle.
    const {width,height}=t.image as HTMLImageElement,wide=width/height/(screenBox[2]/screenBox[3])
    v.crop.value.set(Math.min(1,1/wide),Math.min(1,wide),.5-.5*Math.min(1,1/wide),.5-.5*Math.min(1,wide))
    v.picture.value=t
  })
  shot.colorSpace=T.SRGBColorSpace;shot.anisotropy=4
  const pane=new T.ShaderMaterial({uniforms:u,vertexShader:paneVertex,fragmentShader:paneFragment})
  const screen=new T.ShaderMaterial({uniforms:v,vertexShader:screenVertex,fragmentShader:screenFragment})
  // The crack under the door: somebody has a light on in there. When they come to the door their feet break it.
  const crackPaint=new T.ShaderMaterial({uniforms:{col:{value:new T.Color(0,0,0)},feet:{value:0}},
    vertexShader:'varying float v;void main(){v=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec3 col;uniform float feet;varying float v;void main(){gl_FragColor=vec4(col*(1.-feet*(2.-smoothstep(0.,.1,abs(v-.38))-smoothstep(0.,.1,abs(v-.6)))),1.);}'})
  const crack=new T.Mesh(new T.PlaneGeometry(door[2]-door[1],.012).rotateY(PI/2),crackPaint)
  // The door's own frame: at the middle of its foot, turned with it.
  const jamb=new T.Group();jamb.position.set(door[0],0,(door[1]+door[2])/2);jamb.rotation.y=doorTurn;jamb.visible=s.door
  crack.position.set(.003,.007,0);jamb.add(crack)

  // THE STAGE: the real things and their own light. `room` carries the room's frame in the world, copied each frame.
  const stage=new T.Scene(),room=new T.Group()
  room.matrixAutoUpdate=false
  stage.add(room);room.add(jamb)
  const lights={
    // The screen is the warm practical: everything else in the room is found by it.
    screen:spot(room,screenLight,[.8,0,-.077],1.3,1,true),
    // The window: the hour's light, coming in at the size of the glass. Its bars lie on the boards.
    sky:spot(room,[-1.25,3.4,-5.6],[-.9,0,-.4],.75,.6,true),
    // One street lamp after dark: its bar on the boards.
    street:spot(room,lampAt,[-.38,0,-.53],.2,.35,true),
    // What comes under the door lies on the boards in a fan.
    door:spot(jamb,[.02,.06,0],[1.5,0,0],1.3,1,false),
    // And what the fan sends back up finds the face of the door, warm at its foot and gone by the handle.
    bounce:new T.PointLight(0xffffff,0,0,2)
  }
  lights.bounce.position.set(.42,.08,0);jamb.add(lights.bounce)
  lights.screen.color.setRGB(1,.66,.34);lights.street.color.setRGB(.5,.74,1.15);lights.door.color.setRGB(1,.6,.24);lights.bounce.color.setRGB(1,.62,.3)
  // What the lit boards send back up: almost nothing, the only fill there is. It finds the legs and the undersides.
  const fill=new T.HemisphereLight(0x9a8a78,0x4a3828,0);room.add(fill)
  // The wall the window stands in is not there, but it keeps the light to the window: it throws shadows and is never seen.
  const unseen=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})
  const [x0,x1,sill,head]=glass
  for(const [a,b,c,d] of [[-9,x0-.07,-1,9],[x1+.07,9,-1,9],[x0-.07,x1+.07,-1,sill-.105],[x0-.07,x1+.07,head+.07,9]]){
    const m=new T.Mesh(new T.BoxGeometry(b-a,d-c,.05),unseen)
    m.position.set((a+b)/2,(c+d)/2,wall-.13);m.castShadow=true
    room.add(m)
  }

  let gone=false,model:T.Group|undefined,lamp:T.Group|undefined,cloth:T.MeshStandardMaterial|undefined
  let sash:T.Object3D|undefined,blindBar:T.Object3D|undefined,blindCloth:T.Object3D|undefined
  const floorAt=new T.Vector3()
  void Promise.all([real('room-below'),real('lamp-desk')]).then(([m,l])=>{
    if(gone){release(m);release(l);return}
    model=m;lamp=l
    m.traverse(o=>{
      const mesh=o as T.Mesh
      if(!mesh.isMesh)return
      const name=(mesh.material as T.Material).name
      // The glass and the blind's cloth let the window's light through; the floor has nothing under it to shade.
      mesh.castShadow=name!=='glass'&&name!=='floor'&&name!=='blind';mesh.receiveShadow=true
      if(name==='glass')mesh.material=pane
      if(name==='classic_laptop_screen')mesh.material=screen
      if(name==='floor'){
        // The floor is there only where light falls on it, and not past the wall the window would be in.
        floorAt.copy(mesh.position)
        const f=mesh.material as T.MeshStandardMaterial
        f.onBeforeCompile=sh=>{
          sh.uniforms.at={value:floorAt}
          sh.vertexShader='uniform vec3 at;varying vec3 rp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrp=transformed+at;')
          sh.fragmentShader='varying vec3 rp;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>
  float off=dot(rp.xz-vec2(-.1,-.6),rp.xz-vec2(-.1,-.6));
  gl_FragColor.a*=(1.-smoothstep(4.,13.,off))*smoothstep(${(wall-.3).toFixed(2)},${(wall+.05).toFixed(2)},rp.z);`)
        }
      }
    })
    // Warm where they are: the right-hand casement stands open a hand's width into the room (not behind a blind
    // pulled down, which it would come through).
    sash=m.getObjectByName('sash');if(sash&&s.ajar&&!s.blind)sash.rotation.y=.28
    // No window near them: the blind is down, and only the day that gets through the cloth comes in.
    const blind=m.getObjectByName('blind');if(blind)blind.visible=s.blind
    blindBar=m.getObjectByName('blind_bar');blindCloth=m.getObjectByName('blind_cloth')
    cloth=(m.getObjectByName('blind_cloth') as T.Mesh|undefined)?.material as T.MeshStandardMaterial|undefined
    // Someone is in the next room. There is no wall, only their door, shut, and the light under it.
    const shut=m.getObjectByName('door')
    if(shut){
      shut.visible=s.door;shut.rotation.y=doorTurn
      const mid=new T.Vector3(door[0],0,(door[1]+door[2])/2)
      shut.position.copy(mid).sub(mid.clone().applyAxisAngle(new T.Vector3(0,1,0),doorTurn))
    }
    // A lamp, switched off. The same one stands somewhere else, left on.
    l.position.set(desk.at[0],desk.at[1],desk.at[2]);l.rotation.y=desk.yaw
    l.traverse(o=>{
      const mesh=o as T.Mesh
      if(!mesh.isMesh)return
      mesh.castShadow=mesh.receiveShadow=true
      const k=mesh.material as T.MeshStandardMaterial
      if(k.name.endsWith('_light'))k.emissiveIntensity=0
    })
    room.add(m,l)
  }).catch(()=>{})

  const group=new T.Group()
  group.name='Room below'
  // Its own light and nobody else's: the story's other hands leave it alone.
  group.userData.plain=true
  // Leant toward the edge it is seen from, so the floor is looked down on.
  group.rotation.set(place?.tip??tip,place?.yaw??bearing+PI,0,'YXZ')
  const down=new T.Vector3(sin(bearing)*cos(fall),-sin(fall),cos(bearing)*cos(fall))
  const centre=place?place.centre:new T.Vector3(...vantage).addScaledVector(down,slant),from=place?centre.clone().setY(centre.y+60):new T.Vector3(...vantage)
  // The plate of the stage, laid in before anything of the disc's that blends: the room is one solid thing, nothing of
  // its far side showing through the near, and the dream's haze and glows pass in front of it as they should.
  let plate:T.WebGLRenderTarget|undefined
  const p={picture:{value:null as T.Texture|null},depth:{value:null as T.Texture|null},texel:{value:new T.Vector2()},iris:{value:new T.Vector4()},on:{value:0}}
  const veneer=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:p,transparent:true,depthWrite:true,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:plateFragment}))
  const clear=new T.Color()
  veneer.onBeforeRender=(r,_s,camera)=>{
    // Only the picture's own lens: a mirror's is left alone.
    const target=r.getRenderTarget()
    p.on.value=camera===w.camera&&target?1:0
    if(!p.on.value||!target)return
    const {width,height}=target
    if(!plate)plate=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,samples:0,depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType)})
    else if(plate.width!==width||plate.height!==height)plate.setSize(width,height)
    p.picture.value=plate.texture;p.depth.value=plate.depthTexture;p.texel.value.set(1/width,1/height)
    const alpha=r.getClearAlpha(),auto=r.autoClear
    r.getClearColor(clear)
    r.setClearColor(0,0);r.autoClear=true
    r.shadowMap.needsUpdate=true
    r.setRenderTarget(plate);r.render(stage,camera)
    r.setRenderTarget(target)
    r.autoClear=auto;r.setClearColor(clear,alpha)
  }
  // Until it is looked at there is one light under the horizon, where no star is: the screen, from all that way up.
  const lure=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{star,span,beat},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`uniform float star,span;varying vec2 q;
void main(){
  q=position.xy;vec4 at=modelViewMatrix*vec4(${glsl(screenAt)},1.);at.z+=.3*span;gl_Position=projectionMatrix*at;
  // A star is a few dots of the tube whatever the lens; a glow is as wide as the desk.
  gl_Position.xy+=q*mix(span*vec2(projectionMatrix[0][0],projectionMatrix[1][1]),.02*gl_Position.w*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.),star);
}`,
    fragmentShader:`uniform float star,beat;varying vec2 q;
void main(){float r=dot(q,q);gl_FragColor=vec4(vec3(1.,.6,.2)*mix((.028+.3*beat)*exp(-r*5.),5.*exp(-r*26.)+.5*exp(-r*5.),star)*(1.-smoothstep(.6,1.,r)),1.);}`}))
  veneer.renderOrder=-5.9;lure.renderOrder=-5.8
  for(const o of [veneer,lure])o.frustumCulled=false
  group.add(veneer,lure)
  w.scene.add(group)
  // Off the disc there is no horizon to open under, and nothing lights the way to it: it is found, not shown.
  const deep=place?undefined:abyss(w,down)
  lure.visible=!place

  const now=new Array<number>(hours[0].length).fill(0),aim=new T.Vector3(),at=new T.Vector3(),win=new T.Color()
  let shown=0,pulse=-1,close=0,stir=9
  const tied=stirs(s),barAt=.955,clothTop=2.22
  return {group,
    /** The stage the room is lit and photographed on (the checks measure what is in it). */
    stage,
    /** Where the floor has thinned, in the frame's pixels: x, y, radius. A radius of 0 shows all of it. */
    iris:p.iris.value,
    get aim(){return aim.copy(centre)},
    /** How far it has come up out of the dark, 0..1. */
    get shown(){return shown},
    /** How far it has come nearer since it came up, 0..1. */
    get near(){return close},
    /** What answers a pulse from the edge here. */
    tied,
    /** From here, is the way down to it clear of the disc? `up`: with the eye raised by this much. */
    seen(p:T.Vector3,up=0){
      const c=centre,dx=c.x-p.x,dz=c.z-p.z,a=dx*dx+dz*dz,b=p.x*dx+p.z*dz,inside=rim*rim-p.x*p.x-p.z*p.z
      // Where the line leaves the disc's own column it must be over the turf, by enough to show the near side of the floor.
      return inside<=0?p.y+up>0:p.y+up+(c.y-p.y-up)*(-b+Math.sqrt(b*b+a*inside))/a>.3
    },
    /** A pulse given at the edge goes down to it. */
    pulse(){
      if(shown<=.6)return
      pulse=0
      // Another pulse while it is still stirring holds it at its height a little longer; it is never set back.
      stir=stir<0?stir:stir<5.6?Math.min(stir,.45):-1
    },
    /** `looked`: it has been found, and whoever found it is still at the edge. */
    update(dt:number,looked:boolean,hour:number){
      // It comes up slowly, the way a dark room does, and stays for as long as anyone is looking.
      shown=clamp(shown+dt/(looked?5.2:-3),0,place?.most??1)
      // Come all the way up and still looked at, it is let come nearer, slowly, until what is in it can be made out;
      // looked away from, it goes back to its depth before it sinks.
      if(!place)close=clamp(close+dt*(looked&&shown>.97?1/4.2:-1/2.2),0,1)
      // A narrow screen is given more from the start, and has no room to the side for it to come much nearer.
      const eye=w.camera.position,wide=smoothstep(w.camera.aspect,.7,1.3)
      const scale=place?.scale??size*lerp(lerp(1.6,1,wide),lerp(1.6,reach,wide),smoothstep(close,0,1))
      // The dark under the horizon opens as the edge is come to.
      deep?.set(Math.max(smoothstep(shown,0,.5),1-smoothstep(Math.hypot(eye.x-vantage[0],eye.z-vantage[2]),9,24)))
      // Off the disc it is wherever it is looked for, so it is set down again each time.
      if(place||group.scale.x!==scale){
        group.rotation.y=place?.yaw??group.rotation.y
        group.scale.setScalar(scale)
        // Set down so that what is looked at lies where the look goes.
        group.position.set(0,0,0)
        group.localToWorld(at.set(heart[0],heart[1],heart[2]))
        group.position.copy(centre).sub(at);group.updateMatrixWorld()
        // The lamp is as far past the glass as puts it in the upper left pane from where the gold ends.
        group.worldToLocal(u.street.value.copy(from)).lerp(at.set(lampIn[0],lampIn[1],wall),lampDeep)
        room.matrix.copy(group.matrixWorld);room.matrixWorldNeedsUpdate=true
        u.local.value.copy(group.matrixWorld).invert()
        // Shadows are taken at the size the room is.
        for(const l of [lights.screen,lights.sky,lights.street]){
          const c=l.shadow.camera;c.near=.05*scale;c.far=24*scale;c.updateProjectionMatrix();l.shadow.normalBias=.012*scale
        }
      }
      veneer.visible=shown>.002
      // The light that was a star is the screen: one goes as the other comes.
      star.value=1-smoothstep(shown,.02,.4)
      span.value=1.3*scale
      if(pulse>=0){
        // It is a long way down: the heart is heard there a moment late, and the screen answers.
        pulse+=dt
        beat.value=.75*Math.exp(-(((pulse-1.15)/.42)**2))
        if(pulse>3)pulse=-1
      }else beat.value=0
      // The one thing tied to an answer stirs as the beat arrives, and settles over a few seconds.
      if(stir<6)stir+=dt
      const k=stir<0?0:smoothstep(stir,0,.45)*(1-smoothstep(stir,2.6,5.6))
      // Behind the blind: a draught lifts its foot a long way and lets it fall, and the window's light gets under it.
      const lift=tied==='blind'?k*(1+.1*sin(stir*5.1)):0
      if(!veneer.visible)return
      group.worldToLocal(u.eye.value.copy(eye))
      const h=(hour%24+24)%24||0
      let i=0
      while(hours[i+1][0]<=h)i++
      const a=hours[i],b=hours[i+1],t=smoothstep(h,a[0],b[0])
      for(let j=1;j<a.length;j++)now[j]=lerp(a[j],b[j],t)
      // Eyes that wait in the dark are given the screen first; then what it lights; then the window and its floor.
      // A screen left on is never quite still, and a pulse from above reaches it, late.
      const tm=w.u.tm.value as number,first=smoothstep(shown,0,.45),then=smoothstep(shown,.3,1),s2=scale*scale
      const live=1+.03*sin(tm*5.1)+.018*sin(tm*13.7+1)+beat.value
      u.then.value=then;v.glow.value=first*live
      u.above.value.setRGB(now[1],now[2],now[3]);u.under.value.setRGB(now[4],now[5],now[6])
      // A street lamp is on or it is off, and it is a cold one: nothing down there is warm but the screen.
      u.lamp.value.setRGB(.5,.74,1.15).multiplyScalar(now[10]>.5?s.blind?.08:1:0)
      lights.screen.intensity=2.4*first*live*s2
      // Behind a blind the window gives the room a fifth of its light, and the street lamp none of its bar, until a
      // draught lifts it.
      win.setRGB(now[7],now[8],now[9]).multiplyScalar(s.blind?.22+.5*lift:1)
      const sky=(win.r+win.g+win.b)/3
      lights.sky.color.copy(win).multiplyScalar(1/Math.max(sky,1e-4));lights.sky.intensity=9*sky*then*s2
      // (Never quite out while the lamp is lit, so the lights the room is drawn with stay the same through a pulse.)
      lights.street.intensity=now[10]>.5?285*then*s2*(s.blind?.002+.7*lift:1):0
      // Someone in the next room: for a while the light under the door is broken, a shadow standing on the other side
      // of it, then it comes back. (The two steps of the shadow are the two feet.)
      const feet=tied==='door'?k*(.55+.45*smoothstep(stir,.35,.8)):0
      lights.door.intensity=s.door?1.3*first*s2*(1-.82*feet):0
      lights.bounce.intensity=s.door?.1*first*s2*(1-.82*feet):0
      // No answer in the room but the window: the street lamp outside stutters and goes out for a moment (by day the
      // window's light dips), as if something passed close by the glass.
      const pass=tied==='glass'?k*(1-.4*Math.max(0,sin(stir*11.))*(1-smoothstep(stir,.5,1.2))):0
      lights.sky.intensity*=1-.7*pass;lights.street.intensity*=1-.99*pass;u.lamp.value.multiplyScalar(1-pass)
      for(const l of Object.values(lights))l.visible=l.intensity>0
      crackPaint.uniforms.col.value.setRGB(1,.6,.24).multiplyScalar(1.6*first*(1-.3*feet));crackPaint.uniforms.feet.value=feet
      // Warm where they are: a draught takes the open casement a little further, and lets it drift back.
      if(sash&&tied==='ajar')sash.rotation.y=.28+.34*k*(1+.12*sin(stir*4.3))
      if(blindBar&&blindCloth&&s.blind){
        const f=1-.34*lift
        blindBar.position.y=clothTop-(clothTop-barAt)*f;blindCloth.scale.y=f;blindCloth.position.y=clothTop*(1-f)
      }
      // Cold where they are: a breath blooms on the glass.
      u.said.value.z=tied==='mist'?k:0
      fill.intensity=.07*first
      // The blind is lit from behind by the day that gets through the cloth.
      cloth?.emissive.copy(u.under.value).lerp(u.above.value,.6).multiplyScalar(.5*then)
    },
    /** Leaving Story Mode in this room: the disc as it was built. */
    dispose(){
      gone=true
      deep?.dispose();group.removeFromParent()
      if(model)release(model)
      if(lamp)release(lamp)
      for(const l of Object.values(lights))l.dispose()
      room.traverse(o=>{if((o as T.Mesh).isMesh)(o as T.Mesh).geometry.dispose()})
      plate?.dispose();shot.dispose();blank.dispose()
      for(const m of [pane,screen,crackPaint,unseen,veneer.material,lure.material])m.dispose()
      veneer.geometry.dispose();lure.geometry.dispose()
    }}
}
