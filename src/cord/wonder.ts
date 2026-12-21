import * as T from 'three'
import type {World} from '../world'
import type {Strip} from './strip'
import type {Below} from './below'

// Act II's wonder rooms, where nobody grieves. Nothing comes through a pulse
// here and nobody turns to it: the dream bends to the visitor instead. A soft
// gold goes out through the room's own lights, nearest first, as a pulse goes
// through a room, and the room's sound holds its breath for a moment.
const {smoothstep}=T.MathUtils
const gold=new T.Color('#ffc271')
/** How long it takes to go out and come back, and how fast it crosses the room (seconds a metre). */
const life=5.2,pace=.035

export class Wonder{
  private lights:{l:T.Light,i:number,c:T.Color,r:number}[]=[]
  private age=-1;private base=0
  // Where most of the room is lit by its own colours and not by its lamps (the Spore Metropolis), the bend is given
  // more: a fuller gilding, the lamps further, and one gold light of its own that goes out from the visitor.
  private boost=0;private lamp?:T.PointLight
  private at=new T.Vector3();private p=new T.Vector3()
  constructor(private strip:Strip,private below:Below){}
  /** A wonder room has been built. `base` is the gilding the night already has; `boost` 0..1, how much more it is given. */
  attach(w:World,base:number,boost=0){
    this.detach()
    this.base=base;this.boost=boost
    w.scene.traverse(o=>{if(o instanceof T.Light&&!(o instanceof T.AmbientLight))this.lights.push({l:o,i:o.intensity,c:o.color.clone(),r:0})})
    // Stood in the room now, at nothing, so that nothing is compiled again when it comes up.
    if(boost){this.lamp=new T.PointLight(gold,0,42,1.2);w.scene.add(this.lamp)}
  }
  /** A pulse at p. The room's own lamps and glows swell as they do for a note (resonance.ts), with no note. */
  bend(w:World,p:T.Vector3){
    this.age=0;this.at.copy(p)
    const r=w.resonance
    r.start=w.u.tm.value;r.origin.copy(p);r.wave.value.set(p.x,p.y,p.z,r.start)
    for(const x of this.lights)x.r=x.l instanceof T.PointLight||x.l instanceof T.SpotLight?x.l.getWorldPosition(this.p).distanceTo(p):0
    this.lamp?.position.set(p.x,p.y+2.4,p.z)
    this.below.quiet(.2,2.2)
  }
  update(dt:number){
    if(this.age<0)return
    this.age+=dt
    const swell=(u:number)=>u<0?0:smoothstep(u,0,.7)*(1-smoothstep(u,1.5,life-.4))
    const b=this.boost
    for(const {l,i,c,r} of this.lights){
      const k=swell(this.age-pace*r)
      l.intensity=i*(1+(.9+.8*b)*k)
      l.color.copy(c).lerp(gold,(.62+.2*b)*k)
    }
    const k=swell(this.age)
    if(this.lamp){this.lamp.intensity=150*b*k;this.lamp.distance=14+30*smoothstep(this.age,0,2.2)}
    this.strip.gild(this.base+(.62+.38*b)*k)
    if(this.age>life+1)this.settle()
  }
  private settle(){
    for(const {l,i,c} of this.lights){l.intensity=i;l.color.copy(c)}
    if(this.lamp)this.lamp.intensity=0
    if(this.age>=0)this.strip.gild(this.base)
    this.age=-1
  }
  /** The room is going: its lights are its own again. */
  detach(){
    this.settle()
    this.lights=[]
    this.lamp?.removeFromParent();this.lamp=undefined;this.boost=0
  }
}
