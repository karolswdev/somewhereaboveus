import * as T from 'three'
import {attach,block,hoop,painted} from './cast'
import {sign} from './desk'
import type {World} from '../world'

// The dreams leak back out of the fittings. Each operates on its own
// mechanical clock, starting on approach and settling into its returned pose.
export function answer(w:World,stand:T.Group){
  const id=w.id
  const glow=painted('#ffca70',1.18),blue=painted('#74c7ff',.85)
  const ink=painted('#223563',.41),brass=painted('#df973e',.58,.65)
  const red=painted('#ed4739',.84),mint=painted('#61bdae',.57)
  const bone=painted('#ffe6c1',.48),copper=painted('#ae473c',.48,.57)
  const {sin,cos,PI}=Math
  const {smoothstep:ss}=T.MathUtils
  const group=new T.Group()
  group.position.set(0,1.08,-.32)
  stand.add(group)
  type Motion=(t:number,p:number)=>void
  const moves:Motion[]=[]
  const rig=(x:number,y:number,z=0,parent=group)=>{
    const g=new T.Group()
    parent.add(g);g.position.set(x,y,z)
    return g
  }
  const rod=(g:T.Group,m:T.Material,a:number[],b:number[],thick=.018)=>{
    const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v)
    const post=attach(g,new T.CylinderGeometry(thick,thick,d.length(),8),m,0,0,0)
    post.position.copy(v).addScaledVector(d,.5)
    post.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())
    return post
  }
  const bead=(g:T.Group,m:T.Material,x:number,y:number,z:number,r=.06)=>attach(g,new T.SphereGeometry(r,12,8),m,x,y,z)
  function pane(g:T.Group,x:number,y:number,n=1,m=glow){
    const sash=rig(x,y,0,g)
    sash.scale.setScalar(n)
    block(sash,brass,0,0,0,.49,.59,.056)
    block(sash,m,0,0,.034,.435,.53,.02)
    block(sash,ink,0,.057,.06,.435,.026,.015)
    block(sash,ink,0,0,.06,.023,.55,.013)
    block(sash,bone,0,-.303,.035,.555,.04,.16)
    return sash
  }
  function words(text:string,y:number,g=group,width=1.44){
    return attach(g,new T.PlaneGeometry(width,width*.155),sign(text),0,y,.07)
  }
  const sides=[-1,1]
  function street(){
    for(let i=-3;i<=3;i++){
      const high=.62+.18*sin(14*i)
      const house=rig(i*.34,.93,-.072)
      block(house,i%2?ink:copper,0,high*.5,0,.318,high,.26)
      attach(house,new T.ConeGeometry(.255,.275,4),brass,0,high+.11,0).rotation.y=PI/4
      pane(house,0,high-.236,.44,i===0?ink:glow).position.z=.14
      moves.push((t,p)=>{house.scale.y=.015+ss(p,Math.abs(i)*.12,.5+Math.abs(i)*.15)})
    }
  }
  if(id==='mall'){
    const shell=rig(0,1.36)
    for(const s of sides){
      for(let j=0;j<4;j++)block(shell,brass,s*(.42+.103*j),0,j*.06,.047,.89,.06)
      hoop(shell,glow,0,0,0,.37,.017).scale.x=.96
    }
    const message=words('F I N D   H E R   H A L F',.47,shell,1.75)
    moves.push((t,p)=>{message.scale.x=.01+.99*ss(p,.36,.95);shell.position.y=.87+.41*p})
  }else if(id==='emerge'||id==='canal'){
    street()
    if(id==='emerge'){
      const disk=rig(0,2.1)
      for(const s of sides){
        const half=attach(disk,new T.CylinderGeometry(.8,.8,.075,36,1,false,0,PI),brass,0,0,0)
        half.rotation.y=s<0?PI:0
        moves.push((t,p)=>{half.position.x=s*p*.26;half.position.y=s*.13*p})
      }
    }else words('34 NIGHTS   /   ONE NAME',1.98)
  }else if(id==='sanctum'){
    for(const s of sides){
      const tree=rig(s*.68,.03)
      for(let j=0;j<4;j++)attach(tree,new T.ConeGeometry(.31-j*.05,.66,6),j===2?red:mint,0,.52+.29*j,0)
    }
    const bird=rig(-.7,1.5)
    bead(bird,bone,0,0,0,.064)
    for(const s of sides){
      const wing=block(bird,bone,s*.086,0,0,.14,.026,.075)
      moves.push(t=>{wing.rotation.z=s*.62*sin(t*12)})
    }
    moves.push((t,p)=>{bird.position.set(-.7+1.42*p,1.54+.35*sin(p*PI),.05)})
  }else if(id==='arcade'||id==='procession'){
    const queue=rig(0,1)
    for(let i=-3;i<=3;i++){
      block(queue,id==='arcade'?red:i%2?ink:bone,i*.33,0,0,.315,.049,.52)
      const traveller=rig(i*.31,.03,0,queue)
      attach(traveller,new T.CylinderGeometry(.052,.126,.34,9),i%2?brass:mint,0,.17,0)
      bead(traveller,ink,0,.382,.03,.085)
      if(id==='arcade')block(traveller,bone,.061,.215,.11,.13,.11,.015)
      moves.push((t,p)=>{
        const step=ss(p,(i+3)*.094,(i+3)*.094+.4)
        traveller.position.x=i*.31-.17+.31*step
        traveller.position.y=.03+sin(step*PI)*.104
      })
    }
    if(id==='arcade'){
      for(let i=-4;i<=4;i++)block(queue,i%2?bone:red,i*.25,.73,0,.25,.084,.625).rotation.x=.31
      const pear=bead(group,glow,-.67,1,.28,.092)
      moves.push((t,p)=>{pear.position.y=.25+.86*(1-p)+.22*Math.abs(sin(p*PI*3))})
    }
  }else if(id==='suite'||id==='ritual'||id==='wardrobe'){
    for(const s of sides){
      const wire=rod(group,id==='ritual'?red:brass,[s*.76,1.66,0],[0,.58,.23])
      if(id==='ritual')wire.scale.x=1.6
      if(id==='suite'){
        const spool=rig(s*.59,1.23)
        hoop(spool,brass,0,0,0,.34,.042)
        for(let i=0;i<3;i++)block(spool,bone,0,0,0,.65,.025,.02).rotation.z=i*PI/3
        moves.push((t,p)=>{spool.rotation.z=t*.17+p*6.28})
      }else{
        const sleeve=rig(.59*s,1.6)
        attach(sleeve,new T.CylinderGeometry(.106,.152,.8,16),ink,0,-.39,0)
        block(sleeve,glow,0,-.51,.13,.153,.151,.02)
        const cuff=hoop(sleeve,brass,0,-.8,0,.15)
        cuff.rotation.x=PI/2
        if(id==='ritual'&&s===1)hoop(sleeve,ink,-.113,-.75,.112,.053,.019)
        moves.push((t,p)=>{sleeve.rotation.z=s*(.11+.18*sin(t*2)*(1-p*.78))})
      }
    }
    words(id==='suite'?'06    /    REWIND':id==='ritual'?'NEXT ON DUTY':'I V O     ·     K I T',1.81)
  }else if(id==='organ'||id==='cathedral'||id==='pool'||id==='gallery'){
    for(let i=-4;i<=4;i++){
      const col=rig(i*.24,.86)
      const m=id==='cathedral'?red:i%2?blue:glow
      if(id==='gallery'){
        const frame=rig(0,.35,0,col)
        block(frame,ink,0,0,0,.221,.38,.04)
        block(frame,m,0,0,.027,.194,.23,.015)
        for(const y of [-.154,.154])block(frame,bone,0,y,.023,.086,.023,.012)
        moves.push((t,p)=>{frame.position.y=.44+.175*sin(t*1.6+i*.76);frame.rotation.y=p*PI*2})
      }else{
        const h=.55+.47*cos(i*.595)
        rod(col,m,[0,0,0],[0,h,0],id==='organ'?.05:.016)
        bead(col,m,0,h,0)
        moves.push((t,p)=>{col.scale.y=.09+ss(p,.065*(i+4),.45+.065*(i+4))*(.84+.13*sin(t*2+i))})
      }
    }
  }else if(id==='reservoir'||id==='citadel'||id==='bubbles'){
    if(id==='citadel'){
      const kitchen=pane(group,0,1,1.58)
      for(let j=-2;j<=2;j++)attach(kitchen,new T.CylinderGeometry(.041,.032,.077,8),copper,.097*j,-.235,.11)
      moves.push((t,p)=>{kitchen.position.y=.28+1.28*(Math.floor(p*6)+ss(p*6%1,0,.67))/6})
    }else{
      for(let i=0;i<15;i++){
        const drop=hoop(group,i%2?blue:bone,Math.cos(i*13)*.94,1,.1,id==='bubbles'?.07+.043*(i%4):.045,.009)
        if(id==='reservoir')drop.scale.y=1.82
        moves.push((t,p)=>{
          drop.position.y=id==='bubbles'?.2+((t*.3+i*.641)%1.56):1.63-(1-p)*((t*.267+i*.52)%1.3)
          drop.position.x=cos(i*13)*.94*(1-p)+(i-7)*.14*p
        })
      }
      if(id==='reservoir')words('O R C H A R D   C L O S E',1.24)
      else{
        const table=rig(0,.09)
        block(table,brass,0,0,0,1.24,.063,.76)
        for(const s of sides)attach(table,new T.CylinderGeometry(.16,.11,.04,20),bone,s*.4,.057,0)
      }
    }
  }else if(id==='spores'||id==='desert'||id==='gorge'||id==='pyramids'){
    const wheel=rig(0,1.22)
    const r=.575
    hoop(wheel,id==='gorge'?mint:brass,0,0,0,r,.028)
    for(let i=0;i<12;i++){
      const a=i*PI/6,x=r*sin(a),y=r*cos(a)
      bead(wheel,i===2?red:glow,x,y,0,.036)
      if(i%3===0)rod(wheel,id==='pyramids'?blue:brass,[x,y,0],[0,0,0])
    }
    const path=rig(.48,.298,0,wheel)
    for(let j=0;j<6;j++)bead(path,glow,j*.093,j*.048,0,.028)
    const card=words(id==='spores'?'17   /   A.V.':id==='desert'?'N O R T H':'',.12,wheel,.81)
    card.visible=id==='spores'||id==='desert'
    if(id==='gorge'){
      const door=rig(-.16,-.31,.06,wheel)
      block(door,ink,.16,.32,0,.32,.64,.04)
      bead(door,brass,.25,.32,.05,.024)
      moves.push((t,p)=>{door.rotation.y=-p*1.52})
    }
    moves.push((t,p)=>{wheel.rotation.z=(1-p)*2.1;path.scale.setScalar(.04+p);card.position.y=.05+.27*(1-p)})
  }else if(id==='park'){
    const plan=rig(0,1.18)
    block(plan,copper,0,0,0,.92,.6,.11)
    for(let j=-2;j<3;j++){
      const fold=rig(j*.18,.28,0,plan),h=.67-.077*j*j
      block(fold,bone,0,h/2,0,.17,h,.074)
      block(fold,brass,0,h/2,.045,.02,h,.018)
      moves.push((t,p)=>{fold.rotation.x=ss(p,(j+2)*.13,.45+(j+2)*.13)*2.32})
    }
  }else if(id==='temple'||id==='cloud'){
    for(const s of sides){
      const mast=rig(s*.7,0)
      for(let j=0;j<7;j++)attach(mast,new T.CylinderGeometry(.09,.11,.202,16),[ink,red,brass,mint,bone,copper,glow][j],0,.1+j*.2,0)
      const arm=rig(0,1.39,0,mast)
      block(arm,glow,-s*.35,0,0,.715,.055,.06)
      moves.push((t,p)=>{arm.rotation.z=-s*1.19*(1-p)})
    }
    const sun=bead(group,glow,0,1.37,0,.21)
    moves.push((t,p)=>{sun.scale.setScalar(.03+p)})
  }else if(id==='spires'||id==='masks'){
    for(let i=-2;i<=2;i++){
      const mask=rig(i*.46,1.38-.061*i*i)
      bead(mask,bone,0,0,0,.2).scale.y=1.21
      for(const s of sides)bead(mask,ink,s*.073,.06,.186,.027)
      const mouth=bead(mask,i===2?red:ink,0,-.074,.179,.063)
      moves.push((t,p)=>{
        mask.scale.setScalar(.01+ss(p,.163*(i+2),.163*(i+2)+.32))
        mouth.scale.y=.12+Math.max(0,sin(t*(i===2?6:3)-i*1.21))
      })
    }
    if(id==='masks')words('FOUND AT    △',1.82)
  }else if(id==='terrace'){
    const signature=words('A D A    V A L E',.92)
    for(const s of sides){
      const knot=hoop(group,blue,s*.322,1.37,0,.26,.025)
      moves.push((t,p)=>{knot.rotation.y=(1-p)*PI;knot.scale.y=.17+.47*p;knot.position.x=s*(.77-.51*p)})
    }
    moves.push((t,p)=>{signature.position.y=.09+1.75*p+.051*sin(t*2)})
  }else if(id==='disc'){
    for(let i=-5;i<=5;i++){
      const tree=rig(i*.21,.95)
      attach(tree,new T.ConeGeometry(.114,.82,12),mint,0,.42,0)
      bead(tree,glow,0,.83,0,.032)
      moves.push((t,p)=>{tree.scale.y=.008+ss(p,(i+5)*.069,.3+(i+5)*.069)})
    }
    words('I V O   ·   K I T   ·   A D A',2)
  }
  let elapsed=0
  return (time:number,dt:number,near:boolean,done:boolean)=>{
    if(done)elapsed=3
    else if(near)elapsed=Math.min(3,elapsed+dt)
    const p=ss(elapsed,0,3)
    for(const animate of moves)animate(time,p)
  }
}
