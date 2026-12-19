import * as T from 'three'
import type {World} from './world'

// Only manual movement disturbs the room. Keep one short-lived trace of
// the visitor per World so arriving at another threshold leaves nothing behind.
export class Presence {
  active=false
  sprint=false
  wet=false
  speed=0
  private stride=0
  private foot=1
  private print=0
  private brushAt=0
  private rustleAt=0
  readonly position=new T.Vector3(0,-100,0)
  readonly velocity=new T.Vector3()
  constructor(private w:World){}

  private submerged(x:number,z:number){
    const w=this.w
    switch(w.id){
      case 'masks':return Math.hypot(x,z)<6.38||(Math.abs(x)<15&&z< -7.4&&z> -13.2)
      case 'terrace':return Math.abs(x)<=.8&&z>=-57.5&&z<=-8&&w.floor(x,z)<-.08
      case 'bubbles':return Math.abs(x)<4
      case 'canal':return w.floor(x,z)<-.06
      case 'reservoir':return w.floor(x,z)<-.08&&Math.abs(x)<9&&Math.abs(z+1.5)<13.5
      case 'gallery':{
        if(x>3.3&&x<6.3&&z> -10.3&&z< -6.69)return true
        const a=Math.abs(x)
        if(((a-5.36)/1.76)**2+((z+15.34)/1.63)**2<1)return true
        if(((a-10.69)/1.49)**2+(Math.min(Math.abs(z+3),Math.abs(z-9))/2.225)**2<1)return true
        return w.floor(x,z)<-.147
      }
      case 'pool':{
        // The trough under the lower weir lies across the floor at an angle.
        const dx=x+6.44,dz=z+3.74
        if(Math.abs(dx*.6137-dz*.7895)<6.81&&Math.abs(dx*.7895+dz*.6137)<1.24)return true
        return w.floor(x,z)<-.147
      }
      // Three open-air waters a walker can enter: the Valley's pond, the
      // Citadel's pool, and the Rift's river, which is walked on like the
      // Causeway's.
      case 'valley':return w.floor(x,z)<-1.36&&((x+8.3)/10)**2+((z+5.04)/7.5)**2<1
      case 'citadel':return w.floor(x,z)<-.19&&x> -6.65&&x<2.65&&z> -8&&z<16
      case 'gorge':{
        const shelf=x<0?2.54+.117*Math.sin(z*1.3):3.16+.423*Math.cos(z*.76)+.19*Math.sin(z*1.71)
        return Math.abs(x)<shelf+.12&&z<20.32&&z> -12.43
      }
      default:return false
    }
  }
  walk(dt:number,dx:number,dz:number,sprint:boolean){
    const w=this.w,p=w.camera.position,t=w.u.tm.value
    const dist=Math.hypot(dx,dz)
    this.speed=dist/dt
    this.sprint=sprint&&this.speed>3.75
    if(!this.active||this.position.distanceToSquared(p)>4){
      this.position.copy(p)
      this.velocity.setScalar(0)
    }
    this.active=true
    this.position.lerp(p,1-Math.exp(-dt*17))
    this.velocity.x=T.MathUtils.damp(this.velocity.x,dx/dt,11,dt)
    this.velocity.z=T.MathUtils.damp(this.velocity.z,dz/dt,11,dt)
    const grounded=w.altitude<.15
    this.wet=grounded&&this.submerged(p.x,p.z)
    const trace=grounded&&!this.sprint&&['mall','procession','curtain','cathedral','lobby'].includes(w.id)
    if(!this.wet&&!trace)this.stride=0
    else if(this.speed>.09){
      this.stride-=dist
      if(this.stride<=0){
        this.stride=.81+.055*this.speed
        this.foot*=-1
        const x=p.x+this.foot*.119*dz/dist,z=p.z-this.foot*.119*dx/dist
        const strength=Math.min(1,.22+this.speed*.135)
        if(this.wet){
          w.wake(x,z,strength)
          w.bud?.(x,z,strength)
          w.play('wade',{x,y:w.floor(x,z)+.26,z},strength)
        }else{
          const u=w.u
          u.traces.value[this.print].set(x,z,t,Math.atan2(dx,dz))
          u.printY.value[this.print]=w.floor(x,z)
          u.lastPrint.value=t
          this.print=(this.print+1)%10
        }
      }
    }
    if(this.speed<.18)return
    if(w.id==='wardrobe'&&Math.abs(p.x)>1.65&&p.z>=-2&&p.z<14&&t>=this.brushAt){
      const x=Math.sign(p.x)*2.6
      w.play('brush',{x,y:1.2,z:p.z},Math.min(1,(Math.abs(p.x)-1.65)*1.25)*Math.min(1,this.speed*.43))
      this.brushAt=t+.58
    }
    if(t>=this.rustleAt)for(const actor of w.actors){
      if(!actor.userData.walking)continue
      const a=actor.position,d=Math.hypot(a.x-p.x,a.y+1.2-p.y,a.z-p.z)
      if(d<2.8){
        w.play('rustle',{x:a.x,y:a.y+1.2,z:a.z},1-T.MathUtils.smoothstep(d,.32,2.8))
        this.rustleAt=t+.95
        break
      }
    }
  }
}
