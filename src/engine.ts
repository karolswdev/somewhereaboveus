import * as T from 'three'
import {World,zones,type Pt} from './world'
import {Ascendancy} from './ascendancy'
import {Levitation} from './levitation'
import {grade} from './postprocessing/grade'
import {deck} from './postprocessing'
import {primeNext} from './prime'
import {spires} from './scenes/spires'
import {masks} from './scenes/masks'
import {apex} from './scenes/apex'
import {emerge} from './scenes/emerge'
import {sanctum} from './scenes/sanctum'
import {pools} from './scenes/pools'
import {interior} from './scenes/interior'
import {exterior} from './scenes/exterior'

export function build(id:string,camera:T.PerspectiveCamera){
  const w=new World(id,camera)
  const group=zones.find(z=>z.id===id)!.group
  if(id==='spires')spires(w)
  else if(id==='masks')masks(w)
  else if(id==='apex')apex(w)
  else if(id==='emerge')emerge(w)
  else if(id==='sanctum')sanctum(w)
  else if(group==='interior')interior(w)
  else if(group==='exterior')exterior(w)
  else pools(w)
  w.batch()
  return w
}
type Program={program?:unknown,isReady():boolean}
const spline=(pts:Pt[])=>new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
// Joining the drift takes 1.2 s from close by and longer from far off, so
// the glide averages about 5 m/s instead of crossing a hall in a blink.
const driftSpeed=1.38,joinSeconds=1.2,joinPace=5,joinLongest=4.5
export class Engine {
  renderer=new T.WebGLRenderer({powerPreference:'high-performance',antialias:false})
  camera=new T.PerspectiveCamera(60,1,.045,580)
  deck=deck(this.renderer,this.camera)
  world!:World
  track!:T.CatmullRomCurve3
  gaze?:T.CatmullRomCurve3
  yaw=0;pitch=0
  velocity=new T.Vector3()
  arc=new Ascendancy()
  flight=new Levitation()
  step=0
  distance=0
  /** Story Mode: metres per second the cord draws the visitor by. Unset, walking is exactly what it was. */
  pull?:T.Vector3
  private join?:{origin:T.Vector3,elapsed:number,seconds:number}
  private shadowTime=-1
  /** Nothing of this room has been drawn yet. */
  cold=false
  /** The room stands as its first frame will find it (stage), and that frame is still to be drawn. */
  private staged=false
  /** The programs begun for the room that is standing (warm), and not yet known to be finished. */
  private making=new Set<Program>()
  constructor(){
    const r=this.renderer
    r.shadowMap.enabled=true
    r.shadowMap.type=T.PCFSoftShadowMap
    r.shadowMap.autoUpdate=false
    document.body.prepend(r.domElement)
    this.camera.rotation.order='YXZ'
    this.resize()
  }
  resize(scale=1){
    this.camera.aspect=innerWidth/innerHeight
    this.camera.updateProjectionMatrix()
    const ratio=Math.min(devicePixelRatio,1.65,Math.sqrt(1950000/(innerWidth*innerHeight)))*scale
    const width=Math.round(innerWidth*ratio),height=Math.round(innerHeight*ratio)
    this.renderer.setSize(width,height,false)
    this.deck.composer.setSize(width,height)
  }
  private wideLens(w:World){
    // Leave room for both planetary flanks on a portrait screen.
    if(w.id==='disc')return Math.max(w.fov,Math.min(89,2*Math.atan(.413/this.camera.aspect)*180/Math.PI))
    return w.fov
  }
  load(id:string){
    this.making.clear()
    this.world?.dispose()
    const c=this.camera
    c.position.set(0,1.67,14)
    const w=this.world=build(id,c)
    this.flight.reset(w)
    w.attunement=this.arc.attunement
    c.position.set(...w.start)
    c.fov=this.wideLens(w);c.updateProjectionMatrix();c.lookAt(...w.look)
    this.align()
    this.track=spline(w.path)
    this.gaze=w.gaze.length?spline(w.gaze):undefined
    this.distance=0
    this.shadowTime=-1
    this.cold=true;this.staged=false
    this.deck.base.scene=w.scene
    this.deck.film.banks=w.banks
    const [r,g,b,power,toe]=grade[id]
    this.deck.film.u.gain.value.set(r,g,b)
    this.deck.film.u.curve.value.set(power,toe)
    this.renderer.shadowMap.needsUpdate=true
  }
  /** Start every program the room will ask for at once, before its first frame: the driver then links them side by
   * side, instead of one after another as each is first drawn, and nothing that shows itself later (a door's motes,
   * a room's answer to a note) stops the picture to be compiled. The programs are the ones the draw would have made.
   * Done in the room's first draw: it is dressed by then (the lamps standing in it are part of every lit surface's
   * program), and the sound has already been moved into it. */
  private warm(patient:boolean){
    const gl=this.renderer.getContext()
    // Handed over one by one, the display can be drawn between them; in one piece it stands still until all are begun.
    if(patient)gl.linkProgram=p=>{WebGL2RenderingContext.prototype.linkProgram.call(gl,p);gl.flush()}
    const r=this.renderer,w=this.world,{scene,flares}=w,all=scene.children,target=r.getRenderTarget(),lit=flares.map(l=>l.visible)
    try{
      // Whatever is under the dream (cord/ghost.ts) is never drawn in it, and is made ready by its own hands.
      scene.children=all.filter(o=>o.visible||!o.userData.plain)
      r.setRenderTarget(this.deck.composer.readBuffer)
      // A lamp that comes and goes changes how many the lit surfaces count: ready with it, then as the room opens.
      for(const on of flares.length?[true,false]:[false]){
        for(const l of flares)l.visible=on
        // Its own: those begun just now, and whichever of those already there it is to be drawn with.
        const had=new Set<unknown>(r.info.programs)
        this.begun(r.compile(scene,this.camera),had)
      }
    }finally{
      if(patient)delete (gl as Partial<WebGLRenderingContext>).linkProgram
      flares.forEach((l,i)=>l.visible=lit[i])
      scene.children=all
      r.setRenderTarget(target)
    }
  }
  /** What was just set compiling for the room that is standing is waited for with the rest of it. `had`: the programs there were before. */
  begun(what:Iterable<T.Material>,had:Set<unknown>){
    for(const m of what){
      const {programs,currentProgram}=this.renderer.properties.get(m) as {programs?:Map<string,Program>,currentProgram?:Program}
      for(const p of programs?.values()??[])if(p===currentProgram||!had.has(p))this.making.add(p)
    }
  }
  align(){
    this.join=undefined
    this.yaw=this.camera.rotation.y
    this.pitch=this.camera.rotation.x
    this.velocity.setScalar(0)
  }
  joinDrift(){
    const origin=this.camera.position.clone(),w=this.world
    const len=this.track.getLength(),n=Math.ceil(len/.18)
    if(w.blocked(origin.x,origin.y,origin.z))return false
    // Project on short arc-length segments. Prefer the later pass at crossings.
    const candidates=[]
    let a=this.track.getPointAt(0)
    for(let i=0;i<n;i++){
      const b=this.track.getPointAt((i+1)/n),line=new T.Line3(a,b)
      const u=line.closestPointToPointParameter(origin,true)
      const d=(i+u)*len/n
      candidates.push({d,error:line.at(u,new T.Vector3()).distanceToSquared(origin)})
      a=b
    }
    candidates.sort((a,b)=>a.error-b.error||b.d-a.d)
    // Check the actual moving blend, including its forward travel. If a column
    // obscures the closest point, try another visible section before dissolving.
    const p=new T.Vector3()
    for(const {d,error} of candidates){
      const seconds=T.MathUtils.clamp(Math.sqrt(error)/joinPace,joinSeconds,joinLongest)
      const steps=Math.ceil((Math.sqrt(error)+seconds*driftSpeed)/.1)
      let clear=true
      for(let j=1;j<=steps;j++){
        const u=j/steps
        this.track.getPointAt(Math.min(1,(d+u*seconds*driftSpeed)/len),p)
        p.lerp(origin,1-T.MathUtils.smoothstep(u,0,1))
        if(w.blocked(p.x,p.y,p.z)||p.y<w.floor(p.x,p.z)+.22){clear=false;break}
      }
      if(clear){
        this.distance=d
        this.join={origin,elapsed:0,seconds}
        return true
      }
    }
    return false
  }
  fly(dt:number){
    const c=this.camera
    const len=this.track.getLength()
    this.distance+=dt*driftSpeed
    const f=Math.min(1,this.distance/len)
    const t=this.track.getUtoTmapping(f,0)
    c.position.copy(this.track.getPoint(t))
    const target=this.gaze?.getPoint(t)??this.track.getPointAt(Math.min(1,f+3/len))
    let follow=1-Math.exp(-dt*5.2)
    if(this.join){
      const j=this.join
      const old=T.MathUtils.smoothstep(j.elapsed,0,j.seconds)
      j.elapsed+=dt
      const eased=T.MathUtils.smoothstep(j.elapsed,0,j.seconds)
      // Interpolate toward the moving gaze in small arcs, even across +/- pi.
      follow=(eased-old)/Math.max(.000001,1-old)
      if(eased>=1)this.join=undefined
    }
    if(target.distanceTo(c.position)>.02){
      const initial=c.quaternion.clone()
      c.lookAt(target)
      c.quaternion.slerp(initial,1-follow)
    }
    if(this.join)c.position.lerp(this.join.origin,1-T.MathUtils.smoothstep(this.join.elapsed,0,this.join.seconds))
    return !this.join&&f>=.99
  }
  zoom(dt:number,held:boolean){
    const c=this.camera
    const r=this.world.rides
    const boost=r.chute&&r.active?T.MathUtils.smoothstep(r.progress,0,.153)*(1-T.MathUtils.smoothstep(r.progress,.815,.987)):0
    const goal=held&&!r.active?24:this.wideLens(this.world)+boost*22+this.world.lens
    if(c.fov===goal)return
    c.fov=T.MathUtils.damp(c.fov,goal,6.7,dt)
    if(Math.abs(c.fov-goal)<.015)c.fov=goal
    c.updateProjectionMatrix()
  }
  /** Story Mode only (cord/hold.ts): what holds the visitor back has its say in a step before the step counts for anything. */
  tether?:(dt:number)=>void
  walk(dt:number,side:number,forward:number,sprint:boolean,rise=0){
    const c=this.camera,w=this.world,p=c.position
    if(w.rides.advance(dt*w.timeScale,this.velocity)){this.align();return 0}
    c.rotation.set(this.pitch,this.yaw,T.MathUtils.damp(c.rotation.z,0,12,dt))
    const dir=new T.Vector3(side,0,-forward).applyAxisAngle(new T.Vector3(0,1,0),this.yaw)
    if(dir.lengthSq()>1)dir.normalize()
    const floating=this.flight.active||w.altitude>0
    this.velocity.lerp(dir.multiplyScalar(sprint?6.3:3.55),1-Math.exp(-(floating?4.7:11)*dt))
    const ox=p.x,oz=p.z
    const belt=floating?0:w.rides.belt(p)*w.timeScale,pull=this.pull
    for(const axis of ['x','z'] as const){
      const prev=p[axis]
      p[axis]+=(this.velocity[axis]+(axis==='z'?belt:0)+(pull?pull[axis]:0))*dt
      if(w.blocked(p.x,p.y,p.z,floating)||!this.flight.canGlide(w,p.x,p.y,p.z))p[axis]=prev
    }
    this.tether?.(dt)
    const length=Math.hypot(p.x-ox,p.z-oz)
    // Drawn by the cord, the visitor steps only as far as their own push carries them.
    const walking=pull?Math.max(0,((p.x-ox)*this.velocity.x+(p.z-oz)*this.velocity.z)/Math.max(.2,this.velocity.length())):
      Math.hypot(p.x-ox,p.z-oz-belt*dt)
    this.step+=walking*3.5
    this.flight.update(w,dt,rise,forward,this.pitch,this.step)
    w.presence.walk(dt,p.x-ox,p.z-oz,sprint)
    return belt||pull?walking/dt:length/dt
  }
  nearby(range:number){
    const p=this.camera.position
    return this.world.gates.find(g=>{
      const dx=p.x-g.x,dz=p.z-g.z,cos=Math.cos(g.yaw),sin=Math.sin(g.yaw)
      return Math.abs(dx*cos-dz*sin)<g.width*.49&&Math.abs(dx*sin+dz*cos)<range&&p.y>g.y&&p.y<g.y+Math.min(g.height,4.35)
    })
  }
  /** All of a frame but its picture. A room's first is the one that begins its programs; the picture is what has to
   * wait for them, so whoever wants to say so (main.ts) stages the frame first and draws it when that has been said. */
  stage(t:number,dt:number,patient=false){
    const w=this.world
    w.update(t,dt)
    this.staged=true
    if(t-this.shadowTime>1/18 && w.actors.some(actor=>actor.position.distanceToSquared(this.camera.position)<32*32)){
      this.renderer.shadowMap.needsUpdate=true
      this.shadowTime=t
    }
    if(this.cold){this.cold=false;this.warm(patient)}
  }
  /** How many of the programs begun for this room the driver has not finished yet. Only its own are asked about: one that
   * went with an earlier room is not there to answer. Asked without waiting: to draw with one that is not finished stops
   * more than this page, Chrome's whole display waits with it, and anything moving on it (loading.ts). */
  unmade(){
    for(const p of this.making)if(!p.program||p.isReady())this.making.delete(p)
    return this.making.size
  }
  draw(t:number,dt:number,resting=false){
    if(!this.staged)this.stage(t,dt)
    this.staged=false
    const w=this.world
    // The mirror has just stood everything where it is: the picture need not work it all out again.
    const stood=w.render(this.renderer,w.scene,this.camera,resting)
    const u=this.deck.film.u
    u.ascent.value=w.ascendancy
    u.echo.value=Math.max(this.arc.echo,w.recall*1.9,u.crossing.value*T.MathUtils.smoothstep(w.attunement,.39,.87))
    this.deck.film.u.moisture.value=w.rides.moisture
    this.deck.film.u.time.value=t
    w.scene.matrixWorldAutoUpdate=!stood
    try{this.deck.composer.render(dt)}finally{w.scene.matrixWorldAutoUpdate=true}
    primeNext(this.renderer,w.scene,this.camera,w.flares)
  }
}
