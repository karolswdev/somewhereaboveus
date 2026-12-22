import * as T from 'three'
import type {Engine} from '../engine'
import type {World,Gate} from '../world'

// The arch, while the room still wants an answer. Nothing else in the night
// holds a door. The cord comes to its end a few steps short of the arch: the
// walk is met by more and more of it and eases to rest, a hard push gains a
// hand's breadth, and let go of, it is given back. The light in the arch has
// sunk by then, as a tape that will not take, the room's sound has drawn back
// to the heart, and the small one has gone round to stand between (scene.ts
// and listeners.ts see to that). Turning away, sideways, back into the room:
// all of it is free. Their own answer is the only thing that lets go: at once,
// and the light in the arch comes up.
const {clamp,damp,smoothstep}=T.MathUtils
/** Metres short of the arch the cord ends (room for the small one to stand before the arch, whole in their picture), and
 * over how many before that it is felt; and how much further a push gains. */
const ends=4.2,felt=1.5,gives=.22
/** Metres short of the arch from which its light begins to sink, and by which it is as low as it goes; and how much of
 * it is left. */
const dims=8,dimmed=4.9,left=.2
/** How far the lens widens (degrees) at the end of the cord, and how much of the room's sound is left there. */
const widens=3.5,quiet=.45
/** Seconds ahead that somebody coming toward the arch is taken to be at it: the small one needs that long to go round. */
const ahead=6
/** Seconds the arch is brighter than itself once it has let go. */
const blooms=1.6

export class Hold{
  /** 0..1: how far the cord is drawn. */
  strain=0
  /** Metres from the end of the cord to the visitor, while the arch is held and they are before it; else Infinity. */
  left=Infinity
  private w?:World
  private gate?:Gate
  private light?:{value:number};private lit=1
  private low=0;private bloom=0;private wide=0
  private was=Infinity;private give=0
  private closing=0;private behind=false
  private sees=false;private looked=0
  private out=new T.Vector2()
  constructor(private e:Engine,private hush:(level:number,seconds:number)=>void,private wanted:()=>boolean){}
  /** Coming up to the arch, or at it: what the room wants is asked now or not at all. */
  get near(){return this.left<Math.max(2.4,this.closing*ahead)}
  /** Coming to it, or at it: the nearest of the opening, and the way straight off from that to them. Who stands between
   * stands on that line (listeners.ts). */
  get line(){return this.left<6?this.between:undefined}
  private between?:{x:number,z:number,ox:number,oz:number,gate:Gate}
  /** They have come to the end of the cord. */
  get taut(){return this.left<.5}
  attach(w:World,gate?:Gate){
    this.detach()
    this.w=w;this.gate=gate;this.looked=-1e9
    if(!gate)return
    this.e.tether=dt=>this.frame(dt,this.e.camera.position,this.wanted())
    // The arch's own light: one number, shared by the mist at its end, its lining and its floor (materials/portal.ts).
    for(const o of w.scene.children)if(o.name==='Mirage · '+gate.target&&Math.hypot(o.position.x-gate.x,o.position.z-gate.z)<2.6)
      this.light=((o as T.Mesh).material as T.ShaderMaterial).uniforms?.light as {value:number}|undefined
    if(this.light)this.lit=this.light.value
  }
  /** Everything as the room has it. */
  detach(){
    if(this.light)this.light.value=this.lit
    this.e.tether=undefined
    if(this.w&&this.wide)this.w.lens=0
    this.w=this.gate=this.light=this.between=undefined
    this.strain=this.low=this.bloom=this.wide=this.give=this.closing=0;this.left=this.was=Infinity;this.sees=false
  }
  /** The arch does not take them: it is this room's way on, and it is held. */
  bars(target:string,wanted:boolean){return wanted&&!!this.gate&&target===this.gate.target}
  /** Answered: the cord gives, and the arch takes. */
  release(){if(this.low>.05)this.bloom=blooms}
  /** Every frame, in the visitor's own step (Engine.tether), before it is counted: no footfall is heard for going nowhere. */
  frame(dt:number,p:T.Vector3,wanted:boolean){
    const w=this.w,g=this.gate
    if(!w||!g||dt<=0)return
    const d=wanted?this.off(p):Infinity,on=d<Infinity
    // How fast they are coming to it.
    this.closing=damp(this.closing,on&&this.was<Infinity?clamp((this.was-d)/dt,0,7):0,8,dt)
    this.left=on?d-ends:Infinity
    let at=d
    if(on&&!w.rides.active){
      const v=this.e.velocity,{x:ox,y:oz}=this.out,into=-(v.x*ox+v.z*oz),pushing=into>.12&&d<ends+.6
      this.give=damp(this.give,pushing?gives:0,pushing?1.1:2.4,dt)
      const end=ends-this.give
      if(!this.behind&&d<this.was&&this.was-d<1.2){
        // Less of each step, the nearer the end.
        const k=clamp((d-end)/felt,0,1)**.75
        at=this.was-(this.was-d)*k
        if(into>0){v.x+=ox*into*(1-k);v.z+=oz*into*(1-k)}
      }
      // Past it (a push let go of; set down here; come from the air): drawn back to it, no quicker than a slow walk.
      if(at<end)at=Math.min(end,at+clamp((end-at)*1.6,.05,1.3)*dt)
      const x=p.x+ox*(at-d),z=p.z+oz*(at-d)
      if(at!==d&&!w.blocked(x,p.y,z,this.e.flight.active||w.altitude>0)){p.x=x;p.z=z}else at=d
    }else this.give=0
    this.was=on?at:Infinity
    if(on){const l=this.between??={x:0,z:0,ox:0,oz:0,gate:g};l.ox=this.out.x;l.oz=this.out.y;l.x=p.x-l.ox*at;l.z=p.z-l.oz*at}
    // (Behind the opening they are brought back through it, and the way from it is not the way they were moved.)
    if(on&&this.behind)this.was=this.off(p)
    this.strain=damp(this.strain,on?1-clamp((at-ends)/felt,0,1):0,on?5:3.2,dt)
    if(this.strain<.002)this.strain=0
    // What is seen of it, looking ahead: the arch does not take.
    this.low=damp(this.low,on?1-smoothstep(at,dimmed,dims):0,on?3.4:5,dt)
    this.bloom=Math.max(0,this.bloom-dt)
    const u=1-this.bloom/blooms,up=this.bloom?1.5*smoothstep(u,0,.22)*(1-smoothstep(u,.3,1)):0
    if(this.light)this.light.value=this.lit*(1-(1-left)*this.low+up)
    // (The lens is the room's own again once it is back.)
    if(this.strain||this.wide){this.wide=widens*smoothstep(this.strain,.1,1);w.lens=this.wide}
    if(this.strain>.35)this.hush(quiet,.5)
  }
  // Metres from the opening of the arch, for somebody before it on its own floor or in the air over that, with nothing
  // built between; else Infinity. `out`: the way straight off from it.
  private off(p:T.Vector3){
    const g=this.gate!,w=this.w!,sin=Math.sin(g.yaw),cos=Math.cos(g.yaw),dx=p.x-g.x,dz=p.z-g.z
    const along=dx*sin+dz*cos,aside=dx*cos-dz*sin,wide=Math.max(0,g.width/2-1.2),past=Math.sign(aside)*Math.max(0,Math.abs(aside)-wide)
    const d=Math.hypot(along,past)
    this.behind=along<0
    // (In its mouth, or through it from behind, they are at it whichever way they came.)
    if(d>32||along<-2.6||along<-.4&&Math.abs(aside)>g.width/2||Math.abs(p.y-1.67-g.y)>7)return Infinity
    if(d>1e-3)this.out.set((sin*Math.max(along,0)+cos*past)/d,(cos*Math.max(along,0)-sin*past)/d)
    if(along<=.05||this.out.lengthSq()<.2)this.out.set(sin,cos)
    this.out.normalize()
    // Seen from where they are. Asked a few times a second, and at once where they are first near.
    if(d>1.5&&performance.now()-this.looked>200){this.looked=performance.now();this.sees=this.open(p,g.x+sin*.5+cos*(aside-past),g.y+1.6,g.z+cos*.5-sin*(aside-past))}
    return d<=1.5||this.sees?d:Infinity
  }
  private open(p:T.Vector3,x:number,y:number,z:number){
    const n=Math.ceil(Math.hypot(x-p.x,y-p.y,z-p.z)/.2),walls=this.w!.walls
    for(const [a,c,ww,dd,lo,hi,round] of walls)for(let i=1;i<n;i++){
      const u=i/n,qx=p.x+(x-p.x)*u,qy=p.y+(y-p.y)*u,qz=p.z+(z-p.z)*u
      if(qy>=lo&&qy<=hi&&(round?Math.hypot(qx-a,qz-c)<ww:Math.abs(qx-a)<ww&&Math.abs(qz-c)<dd))return false
    }
    return true
  }
}
