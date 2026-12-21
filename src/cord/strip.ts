import * as T from 'three'
import type {Engine} from '../engine'
import type {World} from '../world'
import {Ghosts} from './ghost'

// The picture under the picture. The dream is a recording made over an older
// one, and a pulse makes the heads lose the new track for a moment: a tear
// climbs the frame once, and behind it whatever the old tape still holds of
// this room ghosts through the dream as a second exposure (ghost.ts), in the
// same film, until the dream closes over it. Nothing is ever taken from the
// dream's look: this is more of it, and then it is gone.
//
// No pass runs and nothing is drawn while the level, the tear and the hiss
// are zero: the frame is then the one Free Explore draws.

const {clamp,smoothstep}=T.MathUtils
/** Seconds: the tear climbing the frame, and what came through sinking back. */
const roll=.52,release=1.15
const approach=(x:number,goal:number,rate:number,dt:number)=>Math.abs(goal-x)<.001?goal:T.MathUtils.damp(x,goal,rate,dt)

export class Strip{
  /** How much of a room was never taped over. 1 at the Evapopark: a pulse there tears nothing and brings nothing. */
  keep=0
  private goal=0;private held=0;private shot=0
  private gilt=0;private warm=0
  private beat?:{age:number,from:number,seconds:number,depth:number}
  /** The tear: seconds since it set off (under 0: none), how hard, and what was already through when it did. */
  private torn=-1;private force=0;private was=0
  /** The most that has been through since nothing was: what it goes from. */
  private crest=0
  /** A dead channel: seconds of it left, and how much hiss is on the picture. */
  private dark=0;private hiss=0
  private ghosts:Ghosts
  constructor(private e:Engine){this.ghosts=new Ghosts(e)}
  /** 0 the dream alone, 1 the older recording as far through it as it comes. */
  get level(){return Math.max(this.held,this.shot)}
  /** Called when a room is built, and again when whoever stands in it has been stood. Reveal after each. */
  attach(w:World){this.ghosts.attach(w)}
  /** The tracking tears, and the older recording is through for `seconds` after the tear has crossed the frame. */
  pulse(seconds:number,depth=1){
    this.beat={age:0,from:this.shot,seconds,depth:clamp(depth,0,1)}
    this.tear(depth)
  }
  /** The tear comes and nothing comes through: under this room the tape is blank. A breath of snow, and the dream as it was. */
  dead(seconds:number){
    this.dark=roll*.4+Math.min(seconds,1.1);this.hiss=1
    this.tear(1)
  }
  /** Only the tear. What was under this room has been forgotten: the heads lose the track and find the dream again. */
  rip(){this.tear(1)}
  /** Hold it through (beside the one who turns, a slowed hour, the World Disc). Eased, so it may be set once or every frame. */
  hold(amount:number){
    amount=clamp(amount,0,1)
    if(amount&&!this.goal&&this.level<.05)this.tear(amount)
    this.goal=amount
  }
  /** Warmer than the default grade: the last passage. 0..1 */
  gild(amount:number){this.gilt=clamp(amount,0,1)}
  /** A thing of the older recording. It stands in the room, and is seen only while that recording is through. */
  reveal(group:T.Object3D){
    group.userData.plain=true
    group.visible=false
    this.ghosts.add(group)
  }
  /** The room is going, and what was through its picture goes with it: no tear, no ghost and no hiss is carried
   * through an arch into the next room. The gilding is the night's, and stays. */
  drop(){
    this.goal=this.held=this.shot=this.crest=this.was=this.dark=this.hiss=0
    this.beat=undefined;this.torn=-1
  }
  /** Back to the dream at once: leaving Story Mode, or a new ticket. */
  clear(){
    this.goal=this.held=this.shot=this.gilt=this.warm=this.keep=this.crest=this.was=this.dark=this.hiss=0
    this.beat=undefined;this.torn=-1
    this.ghosts.attach()
    this.update(0)
  }
  private tear(force:number){
    this.torn=0;this.force=clamp(force,0,1);this.was=this.level
  }
  update(dt:number){
    const u=this.e.deck.film.u,g=this.ghosts.u,open=1-this.keep
    this.held=approach(this.held,this.goal,this.goal>this.held?5:2.2,dt)
    this.warm=approach(this.warm,this.gilt,2.4,dt)
    const b=this.beat
    if(b){
      b.age+=dt
      const out=b.age-roll-b.seconds
      this.shot=out<0?b.from+(b.depth-b.from)*smoothstep(b.age,0,roll*.4):b.depth*(1-smoothstep(out,0,release))
      if(out>=release){this.beat=undefined;this.shot=0}
    }
    // The line climbs from under the frame to over it, once.
    let front=2
    if(this.torn>=0){
      if((this.torn+=dt)<roll)front=-.09+1.2*this.torn/roll
      else this.torn=-1
    }
    if(this.dark>0||this.hiss){
      this.dark-=dt
      this.hiss=approach(this.hiss,this.dark>0?1:0,this.dark>0?30:3.5,dt)
    }
    const level=this.level*open
    this.crest=level?Math.max(level,this.crest-.2*dt):0
    u.tear.value=front;u.torn.value=front<2?this.force*open:0;u.hiss.value=this.hiss;u.gild.value=this.warm
    g.level.value=this.crest;g.stay.value=this.crest?level/this.crest:1;g.was.value=this.was*open;g.front.value=front
    this.ghosts.show(level>0)
  }
}
