import * as T from 'three'
import {playSample} from './below/samples'
import type {World} from '../world'
import type {Soundtrack} from '../audio'
import type {Story} from './director'
import type {RoomId} from './script'
import {roomBelow,said} from './disc'
import {Prints} from './trail'

// THE OVERLOOKS. Three times before the World Disc there is a high place off
// the gold: on top of the great cap in the Forest Sanctum, over the crag in
// the Valley of Spires, out past the parapet in the Neon Spires. Nothing leads
// there but a chime that grows as it is come near, and one print that has
// stepped off the gold toward it. Whoever stands there and looks straight down
// for a couple of seconds sees the floor thin, in a soft round, onto their own
// room very far below: the room of the World Disc (disc.ts), the chair always
// empty. The first time it is dark and tiny. Then nearer, the window at the
// real hour, and the small one has something to say. The last time their own
// cord can be seen going down through the ceiling to the empty chair.
// Looking away closes it. Nothing of the dream's picture is taken away: the
// room is in the same film, under the same grade and grain.

const {smoothstep,clamp,damp}=T.MathUtils
/** Where the eye is when standing or hovering there, how near counts, the one stray print (x,z) and what it steps toward.
 * `cap`: a top that can be stood on, in Story Mode only: its middle, the height of its rim, how far it can be walked and how
 * far its underside reaches. */
interface Spot{eye:[x:number,y:number,z:number],reach:number,print:[x:number,z:number],cap?:{x:number,z:number,top:number,walk:number,under:number}}
const spots:Partial<Record<RoomId,Spot>>={
  // The far side of the first great cap, the one nearest the door, away from the gold.
  sanctum:{eye:[-9.6,7.59+1.67,23.9],reach:2.3,print:[-2.5,27.6],cap:{x:-6.62,z:23.77,top:7.59,walk:4.25,under:4.71}},
  // Over the crag beside the arch the visitor came in by.
  valley:{eye:[5,15.4,-1.6],reach:3.2,print:[1.7,11.9]},
  // Out past the parapet, over the drop, beside the mouth of the slide.
  spires:{eye:[-5.5,42.2,10.4],reach:3.4,print:[-3.4,16.2]}
}
/** By stage: how far down it lies, how many times life it is, how far it comes up, and how wide the floor thins. */
const stages={1:{deep:66,scale:2.1,most:.42,wide:.3},2:{deep:31,scale:3.1,most:1,wide:.4},3:{deep:31,scale:3.1,most:1,wide:.42}}

// The floor thins: a soft round of dark in the middle of the frame, and inside it the depth of the room is let go so
// that what lies far below can be drawn there. Only for the picture's own lens: a mirror's is left alone.
// Once the room is drawn the round is sealed at the near plane, so that no haze, water or glow of the dream's lies
// between the visitor and what is down there.
const clip=(z:number)=>`uniform float on;void main(){gl_Position=vec4(position.xy*on,${z},1.);}`
const veil=(core:boolean)=>`uniform vec3 iris;
void main(){
  float r=length(gl_FragCoord.xy-iris.xy)/max(iris.z,1.);
  ${core?'if(r>.6)discard;gl_FragColor=vec4(0.);':
  // Thin at the rim, the dark the room hangs in at the middle, and a breath of warmth where the floor gives.
  'float a=1.-smoothstep(.5,1.,r);if(a<=0.)discard;gl_FragColor=vec4(mix(vec3(.012,.01,.024),vec3(.16,.1,.05),smoothstep(.55,.85,r)*(1.-smoothstep(.85,1.,r))),a);'}
}`

/** A small glass chime, as far off as it is: the one thing that calls anyone up there. */
function chime(audio:Soundtrack,gain:number){
  const tape=audio.tape()
  if(!tape||gain<.002)return
  playSample(tape.c,'chime',tape.out,tape.c.currentTime+.02,{gain,fadeIn:.005})
}

export class Overlook{
  /** 0 the floor as it is, 1 thinned as far as it goes. */
  open=0
  /** Up there, and held: the cord's weight does not sink anyone who is looking down. */
  near=false
  /** The small one has something to say about it. */
  calling=false
  private gaze=0;private found=false;private ring=1.5;private waited=0;private toned=false
  private under:ReturnType<typeof roomBelow>
  private veils:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>[]
  private cord?:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>
  private prints:Prints;private print:number
  private place:{centre:T.Vector3,scale:number,tip:number,yaw:number,most:number}
  private undo?:()=>void
  private look=new T.Vector3();private up=new T.Vector3();private size=new T.Vector2()
  static at(id:string){return id in spots}
  constructor(private s:Story,private w:World,private stage:1|2|3,private line:string|undefined,private audio:Soundtrack){
    const spot=this.spot,k=stages[stage],d=s.data
    // The small one goes up there with whoever goes up.
    s.listeners.aloft=new T.Vector3(...spot.eye)
    this.place={centre:new T.Vector3(),scale:k.scale,tip:-.6,yaw:0,most:k.most}
    // On the screen down there: the Skymall as this visitor first saw it. In the room: what they have said of theirs.
    this.under=roomBelow(w,s.album.still('mall'),s.device()==='keys',said(d.answers),this.place)
    const iris={value:new T.Vector3()},on={value:0}
    this.veils=([[-7.1,false,.999999],[-7,true,.999999],[-5.5,true,-.999999]] as const).map(([order,core,z])=>{
      const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{iris,on},vertexShader:clip(z),fragmentShader:veil(core),
        transparent:true,depthTest:true,depthFunc:T.AlwaysDepth,depthWrite:core,colorWrite:!core}))
      m.frustumCulled=false;m.renderOrder=order;m.userData.plain=true
      m.onBeforeRender=(_r,_s,camera)=>{on.value=camera===w.camera&&this.open>.001?1:0}
      w.scene.add(m)
      return m
    })
    // The last time, their own cord goes down through the ceiling to the empty chair.
    if(stage===3){
      const g=new T.PlaneGeometry(1,1,1,24)
      this.cord=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{shown:{value:0},tm:w.u.tm,iris:{value:this.under.iris}},
        vertexShader:`varying vec2 q;void main(){q=position.xy+.5;
          vec3 a=(modelViewMatrix*vec4(.62,.47,-.45,1.)).xyz,b=(modelViewMatrix*vec4(.62,6.,-.45,1.)).xyz,p=mix(a,b,q.y);
          vec3 side=normalize(cross(b-a,p));gl_Position=projectionMatrix*vec4(p+side*position.x*.5*length(modelViewMatrix[0].xyz),1.);}`,
        fragmentShader:`uniform float shown,tm;uniform vec4 iris;varying vec2 q;void main(){float x=(q.x-.5)*2.,y=q.y*5.53+.47;
          float m=1.-smoothstep(iris.z*.62,iris.z,length(gl_FragCoord.xy-iris.xy));
          float core=exp(-x*x*90.)+.3*exp(-x*x*9.),through=exp(-(y-2.55)*(y-2.55)*18.)*exp(-x*x*2.)*.8;
          float fade=(1.-smoothstep(3.4,6.,y))*smoothstep(.47,.6,y)*(.9+.1*sin(tm*3.1-y*2.));
          gl_FragColor=vec4(vec3(1.5,1.66,2.)*(core*fade+through)*shown*.9*m,1.);}`}))
      this.cord.frustumCulled=false;this.cord.renderOrder=-5.85
      this.under.group.add(this.cord)
    }
    // One print has stepped off the gold toward it.
    const [px,pz]=spot.print,[ex,,ez]=spot.eye
    this.prints=new Prints(w,'#ffb85a',1)
    this.print=this.prints.stray(px,w.floor(px,pz),pz,Math.atan2(px-ex,pz-ez))
    if(spot.cap)this.undo=stand(w,spot.cap)
  }
  private get spot(){return spots[this.w.id as RoomId]!}
  update(dt:number,p:T.Vector3){
    // The checks set __cordHour to see the window at another time of day.
    const now=new Date(),set=(globalThis as {__cordHour?:unknown}).__cordHour,hour=typeof set==='number'?set:now.getHours()+now.getMinutes()/60
    const spot=this.spot,[ex,ey,ez]=spot.eye,c=this.w.camera,k=stages[this.stage]
    const far=Math.hypot(p.x-ex,p.y-ey,p.z-ez),there=Math.hypot(p.x-ex,p.z-ez)<spot.reach&&p.y>ey-1.6
    this.near=there
    // It calls, faintly, and more as it is come near; once it has been seen it has no more need to.
    if(!this.found&&(this.ring-=dt)<=0){this.ring=3.6;chime(this.audio,.012+.1*(1-smoothstep(far,3,36))**1.6)}
    this.prints.light(this.print,this.found?.35:1);this.prints.update(dt)
    c.getWorldDirection(this.look)
    const down=there&&this.look.y<-.93
    // Straight down for two seconds and the floor thins; looking away closes it.
    if(down){
      if(this.gaze===0){
        // Laid out the way the frame is turned, so the window is the far side of it.
        this.up.set(0,1,0).applyQuaternion(c.quaternion)
        this.place.yaw=Math.atan2(-this.up.x,-this.up.z)
      }
      this.gaze+=dt
    }else this.gaze=Math.max(0,this.gaze-3*dt)
    const want=this.gaze>2||this.open>.2&&down?1:0
    this.open=damp(this.open,want,want?1.8:5,dt)
    if(this.open<.003&&!want)this.open=0
    this.place.centre.set(p.x,p.y-k.deep,p.z)
    this.under.update(dt,this.open>.5,hour)
    // Its own sound, for as long as it is looked at: the room the night opened on.
    const below=this.s.below
    if(this.open>.5&&!this.toned){this.toned=true;this.found=true;below.leak('room',40,.55,.3)}
    else if(this.open<.2&&this.toned){this.toned=false;below.hush()}
    const r=this.s.e.renderer.getDrawingBufferSize(this.size),R=this.open*k.wide*Math.min(r.x,r.y)*1.25
    const iris=this.veils[0].material.uniforms.iris.value as T.Vector3
    iris.set(r.x/2,r.y/2,R)
    this.under.iris.set(r.x/2,r.y/2,R*.6,0)
    if(this.cord)this.cord.material.uniforms.shown.value=smoothstep(this.under.shown,.55,.95)
    this.speak(dt)
  }
  // The second time, when it has come up, the small one says what it has to say. It has come up with them (listeners.ts,
  // `aloft`), and is beside them.
  private speak(dt:number){
    const s=this.s,d=s.data
    if(!this.line||this.stage!==2||d.known.includes('below')){this.calling=false;return}
    this.calling=this.under.shown>.7
    if(!this.calling||!s.slate.ready)return
    // Not before it has come up beside them: it is not left saying it from somewhere below.
    if(!s.listeners.perched)return
    this.waited+=dt
    if(!s.listeners.faced&&this.waited<2.2)return
    void s.slate.say(this.line)
    d.known.push('below');s.save()
    this.calling=false
  }
  dispose(){
    if(this.toned)this.s.below.hush()
    if(this.s.listeners.aloft)this.s.listeners.aloft=undefined
    this.undo?.()
    this.under.dispose()
    for(const m of this.veils){m.removeFromParent();m.geometry.dispose();m.material.dispose()}
    if(this.cord){this.cord.geometry.dispose();this.cord.material.dispose()}
    const {mesh}=this.prints
    mesh.removeFromParent();mesh.geometry.dispose();(mesh.material as T.Material).dispose()
  }
}

/** A top that can be stood on while the story is on: to whoever is above it, its rim is the floor and its underside no
 * longer a roof. Returns what gives the room its own floor back. */
function stand(w:World,cap:NonNullable<Spot['cap']>){
  const floor=w.floor,ceiling=w.ceiling,eye=w.camera.position
  const over=(x:number,z:number,r:number)=>Math.hypot(x-cap.x,z-cap.z)<r&&eye.y>cap.top+.9
  w.floor=(x,z)=>{
    if(!over(x,z,cap.walk))return floor(x,z)
    // The knob in its middle rises a little.
    return cap.top+clamp(2-Math.hypot(x-cap.x,z-cap.z),0,2)*1.1
  }
  w.ceiling=(x,z)=>over(x,z,cap.under)?Infinity:ceiling?.(x,z)??Infinity
  return ()=>{w.floor=floor;w.ceiling=ceiling}
}
