import * as T from 'three'
import type {World} from '../world'
import type {Soundtrack} from '../audio'

// What a resident forgets stops working in their room. Falling water is
// stopped the way water stops: shut off at the lip, the last of it running
// out down the face, the highest fall first and each one under it a moment
// later. Then the froth at its foot settles and the room can be heard.
//
// The falls are found by what their material is made of (weather.ts `stream`),
// and are given a tap only in a room the story stops. Nothing here runs, and
// no shader is touched, in any other room or with Story Mode off.
const main=/void\s+main\s*\(\s*(void)?\s*\)/
const {smoothstep}=T.MathUtils
/** Seconds for one fall to run out, and between one fall and the next below it. */
const run=2.4,lag=1.3

export class Stops{
  private taps:{value:number}[][]=[]
  private foot:{o:T.Object3D,energy?:{value:number},rest:number}[]=[]
  private haze:{bank:{opacity:number},rest:number}[]=[]
  private thinned=1
  private w?:World
  private age=-1
  private told=0
  constructor(private audio:Soundtrack){}
  /** Stopped, or stopping. */
  get stopped(){return this.age>=0}
  /** Every fall in the room has run dry. */
  get dry(){return this.age>this.taps.length*lag+run}
  /** Called when the room is built, before its first frame. `already`: it stopped on an earlier visit. */
  attach(w:World,already:boolean){
    this.w=w;this.taps=[];this.foot=[];this.told=0;this.thinned=1
    const tiers=new Map<number,{value:number}[]>(),veils:T.Object3D[]=[]
    w.scene.traverse(o=>{
      const m=(o as T.Mesh).material as T.ShaderMaterial|undefined,u=m?.uniforms
      if(!m||!u)return
      if(u.speed&&u.width&&u.col&&main.test(m.fragmentShader)){
        // `v.y` runs from the lip (0) to the pool (1); the tap is how far down the water has let go.
        m.fragmentShader=m.fragmentShader.replace(main,'void runMain()')+
          '\nuniform float cordTap;\nvoid main(){runMain();gl_FragColor.a*=smoothstep(cordTap-.16,cordTap,v.y);}'
        const tap=u.cordTap={value:-1},y=Math.round(o.position.y*2)
        m.needsUpdate=true
        tiers.set(y,[...tiers.get(y)??[],tap])
      }else if(u.radius&&u.tm&&((o as T.Points).isPoints||u.energy))this.foot.push({o,energy:u.energy,rest:u.energy?.value??1})
      // The spray standing over each pool (fallsCrown.ts `veil`) is the water's too.
      else if(u.tm&&u.tint&&u.strength&&u.bloom&&!u.openings){this.foot.push({o,energy:u.strength,rest:u.strength.value});veils.push(o)}
    })
    this.taps=[...tiers].sort((a,b)=>b[0]-a[0]).map(([,taps])=>taps)
    // The haze banked over each pool is baked into the room's mist. It is found by where the spray stands, and as wide.
    this.haze=w.banks.layers.filter(l=>veils.some(({position:v,scale})=>Math.hypot(l.center.x-v.x,l.center.z-v.z)<scale.x*.5+1&&Math.abs(l.center.y-v.y)<2))
      .map(bank=>({bank,rest:bank.opacity}))
    this.age=already?1e3:-1
    this.apply()
  }
  detach(){this.w=undefined;this.taps=[];this.foot=[];this.haze=[];this.age=-1}
  /** It stops, while the visitor watches. */
  stop(){if(this.w&&this.age<0)this.age=0}
  update(dt:number){
    if(!this.w||this.age<0)return
    this.age+=dt
    // The room's sound is rebuilt whenever the tape is restarted: say it again now and then.
    if((this.told-=dt)<=0){this.told=1;this.audio.still(0,this.dry?.2:this.taps.length*lag+run)}
    // Said every frame, like the sound: a room arriving shows everything it has.
    this.apply()
  }
  private apply(){
    const w=this.w!,age=this.age
    this.taps.forEach((tier,i)=>{
      const k=age<0?-1:-.2+1.6*smoothstep(age-i*lag,0,run)
      for(const tap of tier)tap.value=k
    })
    const left=age<0?1:1-smoothstep(age,this.taps.length*lag*.6,this.taps.length*lag+run)
    for(const f of this.foot){
      if(f.energy)f.energy.value=f.rest*left
      f.o.visible=left>.02
    }
    // A baked mist cannot thin every frame: it goes in five steps.
    const step=Math.ceil(left*5)/5
    if(this.haze.length&&step!==this.thinned){
      this.thinned=step
      for(const h of this.haze)h.bank.opacity=h.rest*step
      w.banks.rebake()
    }
    // No more rings where the water came down.
    if(age>=0&&left<=.02)w.wakes.uniforms.count.value=0
  }
}
