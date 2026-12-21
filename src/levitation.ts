import {MathUtils,Vector3} from 'three'
import type {World} from './world'

// Underside of the roof, before the headroom allowance. Open-air sets
// instead use the local terrain as their altitude datum.
const ceilings:Record<string,number>={
  mall:12.4,ritual:11.4,organ:18.42,cathedral:18,pool:11.93,gallery:5.96,
  arcade:12.5,lobby:9.5,suite:6.3,wardrobe:4.65,procession:9,curtain:8.5
}
const {clamp,damp,smoothstep}=MathUtils
function roof(w:World,x:number,y:number,z:number){
  if(w.id==='mall'&&y<4.5&&(Math.abs(x)>8.62||Math.abs(z)>26.65))return 4.1
  if(w.id==='pool'&&Math.abs(x)>4.47)return 8.55
  if(w.id==='lobby'&&y<4&&z< -8&&Math.abs(x-3.65)<2.5)return 3.9
  return w.ceiling?.(x,z)??ceilings[w.id]??Infinity
}
export class Levitation {
  active=false
  /** Story Mode: the cord's weight. `sink` is a steady fall in m/s; `low` (0..1) brings the ceiling down to a metre over the floor. */
  sink=0;low=0
  /** Story Mode: metres the eye is lowered by on foot (sitting down). 0 outside the story. */
  seat=0
  private vertical=0
  private lift=0
  private phase=0
  private returnAngle=0
  private safeX=0
  private safeZ=0
  private escape=false
  private bearing=0
  private offset=new Vector3()
  private clearPlanets(w:World){
    const p=w.camera.position
    for(const orb of w.orbits){
      const offset=this.offset.subVectors(p,orb.position)
      const r=orb.scale.x+.54
      if(offset.lengthSq()>=r*r)continue
      // Slide over the sphere on the way home too. Steer obliquely
      // on a vertical approach so an overhead planet can't pin us.
      if(!this.active&&Math.abs(offset.y)>.92*r)offset.x+=.035
      offset.setLength(r)
      const limit=w.underpass-orb.position.y
      if(p.y<=w.underpass&&!w.voidAt?.(p.x,p.z)&&offset.y>limit){
        offset.y=0
        if(!offset.lengthSq())offset.x=1
        offset.setLength(Math.sqrt(Math.max(0,r*r-limit*limit)))
        offset.y=limit
      }
      p.copy(orb.position).add(offset)
    }
  }
  private landing(w:World,x:number,y:number,z:number){
    const eye=w.floor(x,z)+1.67
    if(y<=w.underpass||w.voidAt?.(x,z)||w.blocked(x,eye,z))return false
    return !w.orbits.some(orb=>orb.position.y>eye&&orb.position.y<y&&
      Math.hypot(orb.position.x-x,orb.position.z-z)<orb.scale.x+.65)
  }
  reset(w:World){
    this.active=false
    this.safeX=w.start[0];this.safeZ=w.start[2]
    this.escape=false
    this.vertical=this.lift=w.altitude=0
  }
  hover(w:World){
    const p=w.camera.position
    this.active=true;this.lift=this.vertical=0
    w.altitude=w.voidAt?.(p.x,p.z)?Math.max(3,Math.abs(p.y)):Math.max(0,p.y-w.floor(p.x,p.z)-1.67)
  }
  toggle(w:World){
    if(w.rides.active)return
    const p=w.camera.position
    if(w.voidAt&&this.landing(w,p.x,p.y,p.z)){this.safeX=p.x;this.safeZ=p.z}
    this.active=!this.active
    this.escape=!this.active&&p.y<=w.underpass&&Math.hypot(p.x,p.z)<21.9
    this.bearing=Math.atan2(p.x,p.z)
    if(Math.abs(this.bearing)<.28)this.bearing=this.bearing<0?-.28:.28
    this.lift=this.active?Math.max(0,1.55-w.altitude):0
  }
  canGlide(w:World,x:number,y:number,z:number){
    if(w.id==='spires'){
      const deck=w.floor(x,z)
      if(!this.active&&w.altitude===0&&Math.abs(y-1.67-deck)>.5)return false
      if(y<deck+1.52)return false
    }
    if(!this.active&&w.altitude===0)return true
    if(roof(w,x,y,z)<y+.2)return false
    if(w.voidAt){
      if(!this.active)return false
      if(y<=w.underpass)return true
      if(!w.voidAt(x,z)&&y<w.floor(x,z)+.42)return false
      if(w.voidAt(x,z)&&!w.altitude)return false
    }
    // Do not slip under an upper gallery or into a portal lintel.
    if(w.id==='mall'&&y>3.9&&y<5.55&&(Math.abs(x)>8.7||Math.abs(z)>26.65))return false
    return !w.gates.some(g=>{
      const dx=x-g.x,dz=z-g.z,c=Math.cos(g.yaw),s=Math.sin(g.yaw)
      return Math.abs(dx*c-dz*s)<g.width*.66&&Math.abs(dx*s+dz*c)<.56&&
        y>g.y+Math.min(4.28,g.height-.46)&&y<g.y+g.height+1
    })
  }
  update(w:World,dt:number,rise:number,forward:number,pitch:number,step:number){
    const p=w.camera.position
    if(!this.active&&w.altitude===0){
      const invitation=w.id==='emerge'?1-smoothstep(Math.hypot(p.x,p.z),.38,2.12):0
      const ease=invitation*(.108+.042*Math.sin(w.u.tm.value*1.21))
      p.y=damp(p.y,w.floor(p.x,p.z)+1.67-this.seat+ease+Math.sin(step)*.023*(1-invitation),18-15*invitation,dt)
      return
    }
    if(w.voidAt){
      if(this.landing(w,p.x,p.y,p.z)){
        this.safeX=p.x;this.safeZ=p.z
      }else if(!this.active){
        // Reverse the last departure above the rim before settling onto
        // the causeway or the island. Never let the visitor walk on space.
        // Surface outside the equatorial orbits. The gap between
        // the two lower tiers stays clear as the planets revolve.
        if(this.escape){
          const dx=22*Math.sin(this.bearing)-p.x,dz=22*Math.cos(this.bearing)-p.z
          const d=Math.hypot(dx,dz)
          const f=Math.min(1,dt*6.3/Math.max(.01,d))
          p.y+=clamp(-15.7-p.y,-4.4*dt,4.4*dt)
          p.x+=dx*f;p.z+=dz*f
          this.clearPlanets(w)
          this.escape=d>.12
          return
        }
        // An orbit can move over the last safe spot while we're away.
        // Fall back to the lookout if the vertical approach has closed.
        if(!this.landing(w,this.safeX,21,this.safeZ)){
          this.safeX=w.start[0];this.safeZ=w.start[2]
        }
        const h=Math.hypot(p.x,p.z)<21.9?17.6:Math.max(9,w.floor(this.safeX,this.safeZ)+2.45)
        const dx=this.safeX-p.x,dz=this.safeZ-p.z,d=Math.hypot(dx,dz)
        const f=Math.min(1,dt*6.3/Math.max(.01,d))
        if(p.y>h-.17){p.x+=dx*f;p.z+=dz*f}
        p.y+=clamp((h-p.y)*3,-3.65,4.4)*dt
        this.vertical=0
        this.clearPlanets(w)
        return
      }
    }
    const descend=smoothstep(-pitch,.36,1.13)*clamp(forward,0,1)
    if(rise||descend)this.lift=0
    const lift=Math.min(1,this.lift*1.6)
    this.lift=Math.max(0,this.lift-dt*lift*2.4)
    const target=this.active?(w.id==='spires'&&rise?5.8:2.4)*(rise||lift-descend):-Math.min(3.35,w.altitude*3.1)
    this.vertical=damp(this.vertical,target,4.6,dt)
    this.phase+=dt*1.24
    // The circle is open overhead. When coming down over its centre,
    // drift back out to the clear aisle before lowering through the robes.
    const aboveCircle=w.id==='ritual'&&p.y>=3.45
    if(aboveCircle){
      const r=Math.hypot(p.x,p.z)
      if(r>=3.55)this.returnAngle=Math.atan2(p.x,p.z)
      else if(this.vertical<0&&p.y<5.4){
        const a=r>.27?Math.atan2(p.x,p.z):this.returnAngle
        const d=Math.min(3.65-r,2.52*dt)
        p.x+=d*Math.sin(a);p.z+=d*Math.cos(a)
      }
    }
    const floor=w.floor(p.x,p.z)+1.67
    const below=p.y<=w.underpass&&!w.voidAt?.(p.x,p.z)
    const space=below||w.voidAt?.(p.x,p.z)
    let minY=space?-23:aboveCircle&&Math.hypot(p.x,p.z)<3.55?3.53:floor
    if(w.voidAt&&!space){
      for(const [x,z,r,,lo,hi,round] of w.walls){
        if(round&&p.y>lo&&p.y>hi&&Math.hypot(p.x-x,p.z-z)<r+.25)minY=Math.max(minY,hi+.09)
      }
    }
    const top=w.id==='spires'?55:below?w.underpass:w.voidAt?41:Math.max(floor,Math.min(floor+26,roof(w,p.x,p.y,p.z)-1.1))
    // Weighed down, the visitor sinks, is drawn back under a lowered ceiling
    // rather than stopped at it, and is set on the floor when it is reached.
    if(this.sink&&this.active&&!space){
      const cap=floor+1+Math.max(0,top-floor-1)*(1-this.low)
      this.vertical-=(this.sink+clamp((p.y-cap)*6,0,3.35))*(1-Math.exp(-4.6*dt))
      if(!rise&&this.vertical<0&&p.y-floor<.016)this.active=false
    }
    const bob=this.active?.045*Math.cos(this.phase)*smoothstep(w.altitude,0,.8):0
    const y=p.y+dt*(this.vertical+bob)
    const goal=clamp(y,minY,top)
    p.y=below?goal:goal===y?y:damp(y,goal,19,dt)
    if(y<minY||y>top)this.vertical=damp(this.vertical,0,18,dt)
    this.clearPlanets(w)
    w.altitude=space?Math.max(3,Math.abs(p.y)):Math.max(0,p.y-floor)
    if(!this.active&&w.altitude<.016){
      this.reset(w)
      p.y=floor
    }
  }
}
