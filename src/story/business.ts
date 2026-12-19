import * as T from 'three'
import {attach,block,hoop,painted} from './cast'
import {direction,station} from './field'
import type {Engine} from '../engine'
import type {Story} from '../story'

// The small actions along a path use the room's authored walking spline.
// Pitch, pace and looking direction never depend on the frame rate.
const paths:Record<string,[string,string,number[]]>={
  wardrobe:['Read the pencilled names on the cuffs','touch the cuff',[.271,.376,.49]],
  procession:['Step on the white squares in silence','',[.255,.335,.415,.495]],
  desert:['Run the survey string between the pegs','tie the string',[.265,.47,.357,.58]],
  canal:['Find the windows with a place left empty','leave a print',[.291,.403,.542]],
  temple:['Bridge the coloured terminals','set a contact',[.293,.41]],
  terrace:['Trace the letters in the tiled path','write in blue',[.296,.392,.492]],
  maze:['Draw the door on the desk','draw the next stroke',[.8,.8,.8]]
}
export function business(e:Engine,s:Story){
  const w=e.world,id=w.id,c=e.camera
  if(!paths[id])return
  const [instruction,verb,offsets]=paths[id]
  const root=new T.Group()
  w.scene.add(root)
  const desk=id==='maze'
  const finish=station(e,2),action=station(e,1)
  const onFloor=id==='procession'||id==='desert'||id==='terrace'
  const gold=painted('#ffca56',1.31),blue=painted('#6794ff',1.1),green=painted('#47debc',.69)
  const enamel=painted('#fff4ca',.33),wood=painted('#6b3528',.36)
  const corners=[[-.17,.302],[-.17,.611],[.17,.611],[.17,.302]]
  const spots=offsets.map((u,j)=>{
    const g=new T.Group()
    root.add(g)
    const p=e.track.getPointAt(u)
    const t=e.track.getTangentAt(u)
    const side=j%2?1:-1
    const width=id==='canal'?1.25:id==='desert'?1.42:.74
    const x=p.x+t.z*width*side,z=p.z-t.x*width*side
    const h=w.floor(x,z)
    if(!w.blocked(x,h+1.67,z)&&Math.abs(h-w.floor(p.x,p.z))<.43)p.set(x,h,z)
    p.y=w.floor(p.x,p.z)
    g.position.copy(p)
    g.rotation.y=Math.atan2(-t.x,-t.z)
    const y=onFloor?.1:1.24
    const halo=hoop(g,gold,0,y,0,onFloor?.47:.42,.019)
    if(onFloor)halo.rotation.x=Math.PI/2
    if(desk){
      g.position.copy(finish);g.position.y-=1.55
      g.rotation.y=Math.atan2(action.x-finish.x,action.z-finish.z)
      const [x,y]=corners[j],[a,b]=corners[j+1]
      halo.position.set(x,y,.435);halo.scale.setScalar(.129)
      block(g,blue,(x+a)/2,(y+b)/2,.433,Math.abs(a-x)+.017,Math.abs(b-y)+.017,.014)
    }else if(id==='procession'){
      block(g,enamel,0,.045,0,.89,.075,.89)
    }else if(id==='desert'){
      attach(g,new T.CylinderGeometry(.051,.031,.74,8),wood,0,.36,0)
      for(const height of [.54,.6,.66])hoop(g,enamel,0,height,0,.059).rotation.x=Math.PI/2
    }else if(id==='canal'){
      for(const y of [.96,1.52])block(g,wood,0,y,0,.65,.056,.058)
      for(const x of [-.29,0,.29])block(g,wood,x,1.24,0,.045,.58,.055)
      for(const x of [-.147,.147])block(g,enamel,x,1.24,0,.241,.49,.032)
      block(g,wood,0,1.26,.036,.6,.032,.018)
      attach(g,new T.CylinderGeometry(.14,.099,.056,16),enamel,0,1,.142)
    }else if(id==='terrace'){
      for(let k=0;k<2;k++){
        const a=block(g,blue,(k-.5)*.198,.08,0,.047,.045,.564)
        a.rotation.y=k?-.35:.35
      }
      block(g,blue,0,.08,.063,.221,.042,.04)
      g.rotation.y+=j*1.1
    }else if(id==='wardrobe'){
      attach(g,new T.CylinderGeometry(.177,.133,.53,24),blue,0,1.35,0)
      block(g,enamel,0,1.25,.148,.166,.185,.054)
      hoop(g,gold,0,1.09,0,.143,.019).rotation.x=Math.PI/2
    }else{
      attach(g,new T.CylinderGeometry(.122,.194,1.18,12),wood,0,.6,0)
      for(let k=0;k<3;k++)hoop(g,[blue,gold,green][k],0,.88+.104*k,0,.155,.026).rotation.x=Math.PI/2
      attach(g,new T.OctahedronGeometry(.156),gold,0,1.32,0)
    }
    const point=g.position.clone()
    point.y+=1.55
    return {point,g,halo}
  })
  const wires:T.Mesh[]=[]
  if(id==='desert'||id==='temple')for(let j=1;j<spots.length;j++){
    const a=spots[j-1].g.position,b=spots[j].g.position
    const v=b.clone().sub(a)
    const wire=attach(root,new T.CylinderGeometry(.016,.016,v.length(),6),gold,0,0,0)
    wire.position.lerpVectors(a,b,.5);wire.position.y+=id==='desert'?.59:1.1
    wire.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
    wires.push(wire)
  }
  const inScene=()=>s.reading&&s.nextRoom===id&&s.page===(desk?2:1)
  const active=()=>inScene()&&s.data.stroke<spots.length&&!s.data.ready
  const close=()=>active()&&spots[s.data.stroke].point.distanceTo(c.position)<(onFloor?.99:desk?2.54:1.79)
  w.tick(time=>{
    root.visible=inScene()
    if(!root.visible)return
    spots.forEach(({g,halo},i)=>{
      const now=i===s.data.stroke
      g.visible=i<=s.data.stroke
      halo.visible=now||!desk
      halo.material=now?gold:green
      if(desk)g.children[1].visible=i<s.data.stroke
      if(!desk&&!onFloor)halo.rotation.y=time*1.5
    })
    wires.forEach((v,i)=>v.visible=i+1<s.data.stroke)
  })
  function advance(){
    if(!close())return false
    const j=s.data.stroke++
    w.play(id==='wardrobe'?'rustle':'filament',spots[j].point,j*2+1)
    if(s.data.stroke===spots.length&&!desk&&id!=='temple'&&id!=='procession')s.data.ready=true
    s.save()
    return true
  }
  return {active,spots,
    use:()=>!!verb&&advance(),
    instruction(act:string){
      if(!verb&&close())advance()
      if(!active())return ''
      const j=s.data.stroke
      const names=['Ivo','Kit','Ada Vale']
      const line=id==='wardrobe'&&j?'Cuff signed '+names[j-1]:instruction
      return (j+1)+' / '+spots.length+' · '+(close()&&verb?(act==='double-tap'?'Double-tap':'Press '+act)+' to '+verb+'.':line+'. '+direction(e,spots[j].point))
    }
  }
}
