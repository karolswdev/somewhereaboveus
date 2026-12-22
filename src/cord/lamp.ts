import * as T from 'three'
import type {World} from '../world'
import type {Story} from './director'
import {real,release} from './real'

// THE LAMP. A jointed desk lamp, the one on the visitor's own desk below: the
// same real one (lamp-desk.glb, Poly Haven's desk_lamp_arm_01). The tall one
// ignores every ghost all night; this is the one it answers to. In the
// observatory a pulse given beside it lets this lamp through at its feet,
// switched on, and it lifts its head once, slowly, and lowers it.

/** In the model's own metres about its foot: the bulb, in the mouth of the shade, and where the shade looks. */
const bulb=new T.Vector3(-.0045,.6955,-.1765),beam=new T.Vector3(-.0045,0,-.32)

/** The tall one's lamp: the real lamp, switched on, lit on the old tape by its own bulb; and a warm light in the dream
 * where its bulb is, as strong as the ghost is through. */
export function lampGhost(w:World,x:number,z:number,yaw:number){
  const group=new T.Group()
  group.name='The lamp left on'
  // A little larger than life, as a thing remembered is: beside a robe that tall it would otherwise be lost.
  group.position.set(x,w.floor(x,z),z);group.rotation.y=yaw;group.scale.setScalar(1.4)
  // Its bulb lights the lamp on the stage of the old recording, and nothing of the dream (ghost.ts): left switched off here.
  const lit=new T.SpotLight('#ffd8a0',5,0,1.05,.85,2)
  lit.position.copy(bulb);lit.target.position.copy(beam);lit.castShadow=true;lit.visible=false
  group.add(lit,lit.target)
  let model:T.Group|undefined,gone=false
  void real('lamp-desk').then(m=>{
    if(gone){release(m);return}
    m.traverse(o=>{
      const k=(o as T.Mesh).material as T.MeshStandardMaterial|undefined
      // The bulb is on.
      if(k?.name.endsWith('_light')){k.emissive.setRGB(1,.86,.6);k.emissiveIntensity=9}
    })
    model=m;group.add(m)
  }).catch(()=>{})
  // What it throws, seen in the dream: a warm point at the bulb and the round of floor under the shade.
  const glow=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{level:{value:0}},vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);
      c.xy+=position.xy*.9;gl_Position=projectionMatrix*c;}`,
    fragmentShader:`uniform float level;varying vec2 q;void main(){float r=dot(q,q);
      gl_FragColor=vec4(vec3(1.,.66,.3)*(1.6*exp(-r*40.)+.35*exp(-r*7.))*level*(1.-smoothstep(.7,1.,r)),1.);}`}))
  const pool=new T.Mesh(new T.CircleGeometry(.5,32).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{level:glow.material.uniforms.level},vertexShader:`varying vec2 q;void main(){q=position.xz/.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float level;varying vec2 q;void main(){gl_FragColor=vec4(vec3(1.,.62,.28)*.3*level*(1.-smoothstep(.15,1.,length(q))),1.);}`}))
  glow.position.copy(bulb);pool.position.set(bulb.x,.012,bulb.z-.1)
  for(const o of [glow,pool]){o.frustumCulled=false;o.renderOrder=2}
  // The glow is the dream's: it is not handed to the ghost pass, and goes with the room.
  const light=new T.Group().add(glow,pool)
  light.position.copy(group.position);light.rotation.y=yaw;light.scale.copy(group.scale)
  w.scene.add(group,light)
  return {group,light,
    /** The real lamp has arrived. */
    get ready(){return !!model},
    /** 0 nothing of it, 1 as plainly as the older recording ever comes through. */
    set level(v:number){glow.material.uniforms.level.value=v;light.visible=v>.002},
    dispose(){
      gone=true
      light.removeFromParent();group.removeFromParent()
      for(const o of [glow,pool]){o.geometry.dispose();o.material.dispose()}
      if(model)release(model)
      lit.dispose()
    }}
}

/** The tall one, in the observatory, given the one ghost it answers to: a pulse beside it lets its lamp through at its
 * feet. It lifts its head once, slowly, and lowers it to look; then the small one says the line. After that a pulse
 * beside it gets the tear and nothing else. `stand` is where it stands: x, z, the way it faces, how far its head is back. */
export class Elder{
  /** The small one has something to say. */
  calling=false
  readonly group:T.Group
  private ghost:ReturnType<typeof lampGhost>
  private t=-1;private said=false;private shown=false
  /** The lamp went out again before the small one could be seen saying it: nothing is said, and another pulse brings it back. */
  private lapsed=false
  constructor(private s:Story,private line:string,private stand:[x:number,z:number,yaw:number,up:number]){
    const [x,z,yaw]=stand
    // At its feet, just clear of its hem on the right as it is come up to from the room, the shade turned back toward the room.
    const sx=Math.cos(yaw),sz=-Math.sin(yaw),fx=Math.sin(yaw),fz=Math.cos(yaw)
    // (The real lamp's shade looks along its -z.)
    this.ghost=lampGhost(s.w!,x-sx*1.05-fx*.3,z-sz*1.05-fz*.3,yaw-.7)
    this.ghost.level=0
    this.group=this.ghost.group
  }
  private get near(){
    const t=this.s.listeners.tall,p=this.s.e.camera.position
    return !!t&&Math.hypot(p.x-t.position.x,p.z-t.position.z)<4.2
  }
  /** A pulse given anywhere: true if it was given beside the tall one, and has been answered here. */
  pulse(){
    const s=this.s,d=s.data
    if(!this.near)return false
    if(this.t>=0||d.known.includes('lamp')){
      // Once is all. Beside it now the tracking tears and nothing comes through, not even the hiss.
      if(this.t<0||this.said&&this.t>8)s.strip.rip()
      return true
    }
    this.t=0
    // Through long enough that the lamp is still there, lit, when the small one says what it says of it (from 7.2 s).
    s.strip.pulse(12,1)
    // Its sound is the visitor's own: the room the night began in.
    s.below.leak('room',12.5,.8,.3)
    return true
  }
  update(dt:number){
    const s=this.s
    // Once the real lamp has arrived it is handed to the old tape again, so that it is made ready before the pulse.
    if(!this.shown&&this.ghost.ready&&this.group.parent){this.shown=true;s.strip.reveal(this.group)}
    this.ghost.level=this.t>=0?s.strip.level:0
    if(this.t<0)return
    const t=this.t+=dt,[x,z,yaw,up]=this.stand,ease=(a:number,b:number)=>smooth(t,a,b)
    // Up a little further, slowly; then all the way down to what is at its feet; then, a long while after, back to the sky.
    const head=up+.38*ease(1,3.4)-1.1*ease(3.8,6.6)+.72*ease(10,15)
    s.listeners.stand(x,z,yaw,head)
    if(t>7.2&&!this.said&&!this.lapsed){
      this.calling=true
      if(!s.slate.busy&&s.listeners.speakable()){
        void s.slate.say(this.line);this.said=true;this.calling=false
        s.data.known.push('lamp');s.save()
      }else if(t>12.5){this.calling=false;this.lapsed=true}
    }
    if(t>15){this.t=-1;this.lapsed=false;s.listeners.stand(x,z,yaw,up)}
  }
  dispose(){this.ghost.dispose()}
}
const smooth=(t:number,a:number,b:number)=>T.MathUtils.smoothstep(t,a,b)
