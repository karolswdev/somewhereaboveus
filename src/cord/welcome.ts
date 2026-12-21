import * as T from 'three'
import type {Engine} from '../engine'
import type {World,Gate} from '../world'
import type {Strip} from './strip'

// Staying. Whoever let go comes out into the Skymall looking back the way
// they came, and the arch they came through is full of soft gold light. It
// draws in from the surround toward the middle and dims, and where it goes
// the opening is the hall's own wall. Then they are turned to the hall, warm,
// with the tall one standing in it, and left to it. Nothing is said.
const {clamp,lerp,smoothstep}=T.MathUtils
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
/** Seconds: the light holds, then is plaster by `set`; they are turned to the hall from `turn` to `free`. */
const holds=1.5,set=8.2,turn=7.4,free=10.2
/** The gilding the light leaves behind it (a ticket that stayed keeps a little, director.ts). */
const peak=1

export class Welcome{
  private t=-1
  private w?:World
  private sheet?:T.Mesh
  private lamp?:T.PointLight
  private u={k:{value:1},tm:{value:0},size:{value:new T.Vector2()}}
  private look=new T.Vector2()
  private hall=new T.Vector3()
  private rest=0
  constructor(private e:Engine,private strip:Strip){}
  /** The visitor is being shown the arch, and turned from it: their own steps wait. */
  get guiding(){return this.t>=0&&this.t<free}
  /** Called while the room is built (so the light is there before its first frame, and nothing is compiled twice).
   * `g` is the arch they came through, already filled; `hall` is where they are turned to look; `rest` is the gilding
   * the room keeps once the light has gone. */
  begin(w:World,g:Gate,hall:T.Vector3,rest:number){
    this.dispose(true)
    this.w=w;this.t=0;this.rest=rest;this.hall.copy(hall)
    const r=g.width/2,sin=Math.sin(g.yaw),cos=Math.cos(g.yaw),shape=new T.Shape()
    shape.moveTo(-r,0);shape.lineTo(-r,g.height-r);shape.absarc(0,g.height-r,r,Math.PI,0,true);shape.lineTo(r,0);shape.closePath()
    this.u.size.value.set(g.width,g.height);this.u.k.value=1
    const m=new T.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
      vertexShader:`varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float k,tm;uniform vec2 size;varying vec2 q;
        void main(){
          vec2 p=vec2(q.x/(size.x*.5),(q.y-size.y*.46)/(size.y*.56));
          float r=length(p);
          // The light draws in from the surround as the plaster comes: last of all at the heart of it.
          float reach=mix(-.25,1.5,k);
          float a=smoothstep(reach,reach-.7,r);
          float air=.86+.14*sin(tm*.7+p.y*4.3+sin(p.x*5.1-tm*.45)*1.3);
          vec3 gold=mix(vec3(1.,.58,.22),vec3(1.,.88,.62),smoothstep(1.,.05,r));
          gl_FragColor=vec4(gold*a*air*(.28+.8*k),1.);
        }`})
    // Just proud of the fill, on the hall's side.
    const sheet=this.sheet=new T.Mesh(new T.ShapeGeometry(shape,32),m)
    sheet.position.set(g.x+sin*.15,g.y,g.z+cos*.15);sheet.rotation.y=g.yaw
    sheet.renderOrder=2;sheet.frustumCulled=false;sheet.castShadow=sheet.receiveShadow=false
    sheet.userData.plain=true
    w.scene.add(sheet)
    // And the light it throws into the hall: on the floor, the surround, the visitor.
    const lamp=this.lamp=new T.PointLight('#ffbf78',60,15,1.65)
    lamp.position.set(g.x+sin*1.1,g.y+2.1,g.z+cos*1.1)
    w.scene.add(lamp)
    const c=this.e.camera
    this.look.set(this.e.yaw,this.e.pitch)
    c.rotation.set(this.e.pitch,this.e.yaw,0)
    this.strip.gild(peak)
  }
  /** Every frame, with the frame's own seconds. */
  update(dt:number){
    if(this.t<0)return
    const e=this.e,w=this.w
    if(!w||e.world!==w){this.dispose(true);return}
    const t=this.t+=dt
    // Gold, held a breath; then drawn in and dimmed until it is the wall.
    const k=1-smoothstep(t,holds,set)
    this.u.k.value=k;this.u.tm.value+=dt
    if(this.lamp)this.lamp.intensity=60*k*k
    if(this.sheet)this.sheet.visible=k>.002
    this.strip.gild(lerp(this.rest,peak,smoothstep(k,0,.85)))
    if(t<free){
      // Then round, unhurried, to the hall they have come into.
      const c=e.camera,p=c.position,h=this.hall,s=smoothstep(t,turn,free)
      const yaw=Math.atan2(p.x-h.x,p.z-h.z),pitch=clamp(Math.atan2(h.y-p.y,Math.hypot(h.x-p.x,h.z-p.z)),-.3,.3)
      e.yaw=this.look.x+wrap(yaw-this.look.x)*s
      e.pitch=lerp(this.look.y,pitch,s)
      c.rotation.set(e.pitch,e.yaw,0)
      e.velocity.setScalar(0)
    }
    if(k<=0&&t>=free)this.dispose()
  }
  /** The light is gone: nothing of it is left standing. `gone`: so is the room, or Story Mode. */
  dispose(gone=false){
    const w=this.w,here=!!w&&this.e.world===w
    if(this.sheet){this.sheet.removeFromParent();this.sheet.geometry.dispose();(this.sheet.material as T.Material).dispose()}
    if(this.t>=0&&here)this.strip.gild(this.rest)
    this.sheet=undefined;this.t=-1
    // The light stays in the hall at nothing until the hall goes, so that its materials are not compiled again.
    if(this.lamp)this.lamp.intensity=0
    if(gone){this.lamp?.removeFromParent();this.lamp=this.w=undefined}
  }
}
