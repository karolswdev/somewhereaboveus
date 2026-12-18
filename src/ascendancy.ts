import {MathUtils as M,Quaternion,Vector3} from 'three'
import type {World} from './world'
import type {Engine} from './engine'

// Wall time drives the nine-second arc. The world clock can slow without
// moving the peak of the exposure or the chord relative to the visitor.
const fade=M.smoothstep
const peak=5.28, duration=9.6
export class Ascendancy {
  attunement=0
  elapsed=0
  active=false
  private arrived=false
  private torrentArmed=true
  private origin=new Vector3()
  private rotation=new Quaternion()
  private bearing=0
  private source=''
  private quiet=0
  private breath=0
  private still=0
  private lastView=new Quaternion()
  private cooldown=0
  private release=0
  private hasSpoken=false
  private phrase=false

  get weight(){
    if(!this.active)return 0
    return fade(this.elapsed,0,4.7)*(1-fade(this.elapsed,6.35,duration))
  }
  get whisper(){
    return this.active&&this.phrase?fade(this.elapsed,.8,2.2)*(1-fade(this.elapsed,2.65,4.25)):0
  }
  get echo(){
    const pulse=.5+.5*Math.cos(this.breath*.71)
    return fade(this.attunement,.4,.92)*fade(this.still,2.4,6.6)*pulse**3
  }
  private offer(n:number){this.attunement=Math.min(1,this.attunement+n)}
  crossed(){this.offer(.033)}
  listen(w:World,dt:number,drift:boolean,flying:boolean,walking:boolean){
    if(w.id!=='ritual'||!flying||Math.hypot(w.camera.position.x,w.camera.position.z)>2.2)this.torrentArmed=true
    this.cooldown=Math.max(0,this.cooldown-dt)
    const settled=!walking&&!drift&&this.lastView.angleTo(w.camera.quaternion)<dt*.084
    this.lastView.copy(w.camera.quaternion)
    this.still=settled?this.still+dt:Math.max(0,this.still-5*dt)
    this.breath+=dt
    this.quiet=M.damp(this.quiet,settled?1:0,1.65,dt)
    this.offer(dt*(.00091+.0034*this.quiet+.00438*Number(drift)+.00294*Number(flying)))
    w.attunement=this.attunement
  }
  invite(e:Engine,action:'resonate'|'levitate'|'torrent'){
    if(this.active||(action==='torrent'&&!this.torrentArmed))return
    if(this.cooldown===0){
      this.offer(action==='resonate'?.016:.011)
      this.cooldown=2.2
    }
    const w=e.world,c=e.camera,p=c.position,r=Math.hypot(p.x,p.z)
    const hall=w.id==='emerge'&&r<2.12&&p.y<12
    const pillar=w.id==='ritual'&&r<1.52&&p.y>=3.48&&e.flight.active
    const heavens=w.id==='disc'&&e.flight.active&&p.y>=12&&action==='resonate'
    const apex=w.id==='apex'&&Math.hypot(p.x,p.z+29.5)<2.36&&p.y<5.4
    if(!hall&&!pillar&&!heavens&&!apex)return
    if(pillar)this.torrentArmed=false
    this.active=true;this.elapsed=0;this.arrived=false;this.release=0
    this.phrase=!this.hasSpoken&&this.attunement>.54
    this.source=w.id
    if(apex)this.bearing=Math.hypot(p.x,p.z+29.5)<.2?c.rotation.y:Math.atan2(p.x,p.z+29.5)
    this.origin.copy(p)
    this.rotation.copy(c.quaternion)
    w.presence.active=false
    e.align()
    document.body.classList.add('ascending')
  }
  private finish(e:Engine){
    const w=e.world
    this.active=false
    this.release=w.ascendancy
    this.arrived=false
    this.still=0
    e.deck.film.freeze=false
    e.align()
    document.body.classList.remove('ascending')
  }
  cancel(e:Engine){
    if(!this.active)return
    const w=e.world,p=e.camera.position
    if(p.y>w.floor(p.x,p.z)+1.78||w.voidAt?.(p.x,p.z)){
      e.flight.hover(w)
    }
    this.finish(e)
  }
  update(e:Engine,dt:number,load:(id:string)=>void){
    const film=e.deck.film,c=e.camera
    if(!this.active){
      if(this.release>0){
        this.release=Math.max(0,this.release-dt*1.57)
        film.u.dissolve.value=Math.max(0,film.u.dissolve.value-dt*2.2)
      }
      e.world.ascendancy=this.release
      return
    }
    this.elapsed+=dt
    const t=this.elapsed
    if(this.whisper>0)this.hasSpoken=true
    if(t<peak){
      const hall=this.source==='emerge',disc=this.source==='disc'
      const apex=this.source==='apex'
      const height=apex?5.18:hall?17.42:disc?Math.min(41,this.origin.y+8):10.43
      const u=fade(t,0,peak+.35)
      c.position.copy(this.origin)
      if(!disc){
        const center=1-fade(t,0,4.4)
        c.position.x*=center
        c.position.z=M.lerp(apex?-29.5:0,this.origin.z,center)
        // Stay on the approach side of the pendant, including when
        // entering from behind. Crossing its axis would flip the view.
        if(apex){
          c.position.x+=Math.sin(this.bearing)*.74*u
          c.position.z+=Math.cos(this.bearing)*.74*u
        }else c.position.z+=u*(hall?1.44:.74)
      }
      c.position.y=M.lerp(this.origin.y,Math.max(this.origin.y,height),u)
      if(apex)c.lookAt(-.08*Math.sin(this.bearing),6.45,-29.5-.08*Math.cos(this.bearing))
      else if(disc)c.lookAt(0,0,0)
      else c.lookAt(0,hall?18.95:11.2,hall?-.82:-.21)
      c.quaternion.slerp(this.rotation,1-fade(t,0,3.55))
      e.world.altitude=Math.max(0,c.position.y-e.world.floor(c.position.x,c.position.z)-1.67)
      // Hold the final exposed sanctuary frame under the incoming world.
      film.freeze=true
    }else{
      if(!this.arrived){
        load('disc')
        this.arrived=true
        this.offer(.083)
        e.world.attunement=this.attunement
      }
      const u=fade(t,peak,duration)
      c.position.set(-11+4*u,19.5+1.6*u,34+5.4*u)
      c.lookAt(0,-1.4,0)
      e.flight.hover(e.world)
      film.u.dissolve.value=1-fade(t,peak,8.94)
    }
    e.world.ascendancy=this.weight
    if(t>=duration)this.finish(e)
  }
}
