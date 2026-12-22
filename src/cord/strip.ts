import * as T from 'three'
import type {Engine} from '../engine'
import type {World} from '../world'
import {Ghosts} from './ghost'

// The picture under the picture. The dream is a recording made over an older
// one, and a pulse lets the heads find the older track where it is still good:
// whatever the old tape holds of this room comes up through the dream, there
// and nowhere else, as real as the dream or more, stands, and goes under again
// (ghost.ts). Nothing is ever taken from the dream's look, and nothing happens
// to the rest of the picture.
//
// Where the tape is blank there is only a breath of snow. No pass runs and
// nothing is drawn while nothing is through and there is no hiss: the frame is
// then the one Free Explore draws.

const {clamp,smoothstep}=T.MathUtils
/** Seconds a pulse is counted from before the time it was given begins (it is coming up meanwhile), and what it stands for after. */
const rise=.52,linger=.25
/** Each part of how it comes and goes, in seconds from when it is let through and from when it is let go: from, to. */
const cues={
  contact:[0,.2,.8,1.2],
  cast:[.06,.36,.52,1],
  tone:[.12,.68,.2,.98],
  sharp:[.28,.64,.12,.6],
  colour:[.5,.84,0,.36]
}
type Cue=keyof typeof cues
const names=Object.keys(cues) as Cue[]
const approach=(x:number,goal:number,rate:number,dt:number)=>Math.abs(goal-x)<.001?goal:T.MathUtils.damp(x,goal,rate,dt)

export class Strip{
  /** How much of a room was never taped over. 1 at the Evapopark: a pulse there brings nothing. */
  keep=0
  private goal=0
  /** Somebody is sitting at it. */
  private kept=false
  private gilt=0;private warm=0
  /** A pulse: seconds of it still to come. */
  private beat=0
  /** Let through, or let go; and since when. */
  private open=false;private since=9
  private at:Record<Cue,number>={contact:0,cast:0,tone:0,sharp:0,colour:0}
  /** A blank tape: seconds of it left, how much snow that is, and how much is on the picture. */
  private dark=0;private snow=0;private hiss=0
  private ghosts:Ghosts
  constructor(private e:Engine){this.ghosts=new Ghosts(e)}
  /** 0 the dream alone (not so much as a shadow of anything on its floor), 1 the thing itself. */
  get level(){return Math.max(this.at.contact,this.at.tone)}
  /** How much of the thing itself is there: what it lights is lit by as much. */
  get lit(){return smoothstep(this.at.tone,.2,1)}
  /** Called when a room is built, and again when whoever stands in it has been stood. Reveal after each. */
  attach(w:World){this.ghosts.attach(w)}
  /** The older recording is through for `seconds` once it has come up. (A tenth of it is not a thing: it comes, or it does not.) */
  pulse(seconds:number,_depth=1){
    if(this.keep>=1)return
    // Nowhere to be seen, it would be a pulse that did nothing: then the picture itself catches its breath, barely.
    if(!this.ghosts.inPicture()&&!this.level)this.breathe(.16,.3)
    this.beat=Math.max(this.beat,rise+seconds+linger)
  }
  /** Nothing comes through: under this room the tape is blank. A breath of snow, and the dream as it was. */
  dead(seconds:number){this.breathe(Math.min(seconds,1.1),.75)}
  /** What was under this room has been forgotten: the heads look for the track, and find the dream again. */
  rip(){this.breathe(.2,.4)}
  /** Hold it through (beside the one who turns, a slowed hour, a chair at the table). It may be set once or every frame. */
  hold(amount:number){this.goal=clamp(amount,0,1)}
  /** It stays for as long as somebody is at it (a chair at the table), whatever else is held or let go meanwhile. */
  stay(on:boolean){this.kept=on}
  /** Warmer than the default grade: the last passage. 0..1 */
  gild(amount:number){this.gilt=clamp(amount,0,1)}
  /** A thing of the older recording. It stands in the room, and is seen only while that recording is through. */
  reveal(group:T.Object3D){
    group.userData.plain=true
    group.visible=false
    this.ghosts.add(group)
  }
  /** The room is going, and what was through its picture goes with it: nothing is carried through an arch into the next
   * room. The gilding is the night's, and stays. */
  drop(){
    this.goal=this.beat=this.dark=this.hiss=0
    this.kept=this.open=false;this.since=9
    for(const k of names)this.at[k]=0
    this.ghosts.show(false);this.ghosts.leave()
  }
  /** Back to the dream at once: leaving Story Mode, or a new ticket. */
  clear(){
    this.drop()
    this.gilt=this.warm=this.keep=0
    this.ghosts.attach()
    this.update(0)
  }
  private breathe(seconds:number,snow:number){this.dark=Math.max(this.dark,seconds);this.snow=snow}
  update(dt:number){
    const u=this.e.deck.film.u,g=this.ghosts.u,{at}=this
    this.warm=approach(this.warm,this.gilt,2.4,dt)
    this.beat=Math.max(0,this.beat-dt)
    const open=(this.kept||this.goal>0||this.beat>0)&&this.keep<1
    // Turned about on the way, each part goes back from where it has got to.
    if(open!==this.open){this.open=open;this.since=0}
    this.since+=dt
    for(const k of names){
      const [a,b,c,d]=cues[k],from=open?a:c,to=open?b:d,goal=open?1:0
      // (One that never got away from where it is going has nothing to wait for.)
      const run=Math.min(dt,this.since-from)
      if(at[k]!==goal&&run>0)at[k]=clamp(at[k]+(open?1:-1)*run/(to-from),0,1)
    }
    if(this.dark>0||this.hiss){
      this.dark-=dt
      this.hiss=approach(this.hiss,this.dark>0?this.snow:0,this.dark>0?14:4,dt)
    }
    // (No line climbs the frame: `tear` stays where it lets the snow in everywhere.)
    u.hiss.value=this.hiss;u.gild.value=this.warm
    for(const k of ['contact','cast','sharp','colour'] as const)g[k].value=smoothstep(at[k],0,1)
    g.tone.value=at.tone
    // Which of its parts come first is only asked again when it is all there, or not there at all.
    // Turned about half way, the one order goes over into the other.
    const leaving=+!open,l=g.leaving
    l.value=at.tone>=1||at.tone<=0?leaving:clamp(l.value+Math.sign(leaving-l.value)*Math.min(dt/.25,Math.abs(leaving-l.value)),0,1)
    this.ghosts.show(this.level>0||at.cast>0)
  }
}
