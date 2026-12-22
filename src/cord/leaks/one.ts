// The ordinary things, rooms 1 to 13. Each is what its room was copied from,
// left standing on the real floor where the path looks. They are modelled
// from primitives at true size in dull colours and baked into one matte
// mesh apiece: the plainer they are, the harder they land.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {World} from '../../world'
import type {RoomId} from '../script'

const pi=Math.PI,sides=[-1,1]
type G=T.BufferGeometry
type Kit=ReturnType<typeof kit>
const box=(w:number,h:number,d:number):G=>new T.BoxGeometry(w,h,d)
const rod=(r:number,h:number,n=8):G=>new T.CylinderGeometry(r,r,h,n)
/** A square post, w by d at the top and `taper` times that at the foot, with hard edges. */
const post=(w:number,d:number,h:number,taper=1)=>{
  const g=new T.CylinderGeometry(Math.SQRT1_2,Math.SQRT1_2*taper,h,4).rotateY(pi/4).scale(w,1,d).toNonIndexed()
  g.computeVertexNormals()
  return g
}
/** Press a round primitive out to a rounded rectangle, w by d at radius 1: a moulded tub, its lip, its floor. */
const squared=(g:G,w:number,d:number)=>{
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z)||1,c=x/r,s=z/r
    p.setX(i,r*w/2*Math.sign(c)*Math.sqrt(Math.abs(c)))
    p.setZ(i,r*d/2*Math.sign(s)*Math.sqrt(Math.abs(s)))
  }
  g.computeVertexNormals()
  return g
}
// Both start their seam on a corner of the rounded rectangle, where it cannot be seen.
const wall=(top:number,foot:number,h:number):G=>new T.CylinderGeometry(top,foot,h,20,1,true).rotateY(pi/4)
const disc=(r:number,hole=0):G=>(hole?new T.RingGeometry(hole,r,20):new T.CircleGeometry(r,20)).rotateX(-pi/2).rotateY(pi/4)

const tint=new T.Color()
/** A primitive in one flat colour, ready to merge. */
function paint(c:string,g:G){
  const part=g.index?g.toNonIndexed():g
  part.deleteAttribute('uv')
  const n=part.attributes.position.count,rgb=new Float32Array(n*3)
  tint.set(c)
  for(let i=0;i<n;i++)tint.toArray(rgb,i*3)
  return part.setAttribute('color',new T.BufferAttribute(rgb,3))
}
/** Strip blends a leak in, which queues it with the room's waters and films
 * of light. Drawn ahead of them it still hides, and is hidden, like a solid. */
function solid(g:G,m:T.Material){
  const o=new T.Mesh(g,m)
  o.castShadow=o.receiveShadow=true
  o.renderOrder=-1
  return o
}
/** One object. Its parts are painted per vertex and merged, so a leak is a
 * single Lambert draw that the room's own batch never touches. */
function kit(){
  const parts:G[]=[],pose=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),unit=new T.Vector3(1,1,1)
  const place=(x:number,y:number,z:number,rx:number,ry:number,rz:number)=>pose.compose(p.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),unit)
  return {
    parts,
    /** Position, then Euler XYZ. */
    add(c:string,g:G,x=0,y=0,z=0,rx=0,ry=0,rz=0){parts.push(paint(c,g).applyMatrix4(place(x,y,z,rx,ry,rz)))},
    /** Carry everything added since `from` to its place as one piece. */
    move(from:number,x:number,y:number,z:number,ry=0){
      place(x,y,z,0,ry,0)
      for(const part of parts.slice(from))part.applyMatrix4(pose)
    },
    mesh:(side:T.Side=T.FrontSide)=>solid(mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true,side}))
  }
}
/** A straight member seen in side elevation, from a to b as [z,y]. */
function bar(k:Kit,c:string,x:number,a:[number,number],b:[number,number],w:number,t:number){
  const dz=b[0]-a[0],dy=b[1]-a[1]
  k.add(c,box(w,Math.hypot(dz,dy),t),x,(a[1]+b[1])/2,(a[0]+b[0])/2,Math.atan2(dz,dy))
}
/** Stand an object on the room's real floor. `lift` clears a carpet or a tile bed the floor function ignores. */
function stand(w:World,name:string,x:number,z:number,yaw:number,lift:number,...parts:T.Object3D[]){
  const g=new T.Group()
  g.name=name
  g.position.set(x,w.floor(x,z)+lift,z)
  g.rotation.y=yaw
  g.add(...parts)
  return g
}

export const one:Partial<Record<RoomId,(w:World)=>T.Group>>={
  // A shopping centre, late opening. Left of the way in, short of the first
  // floor discs: the cleaner's bucket, and the sign that goes with it.
  mall:w=>{
    const k=kit(),yellow='#c1971d',grey='#6c7073',steel='#96979a',cotton='#a8a394'
    // A 24-litre bucket two-thirds full of grey water, on four castors that
    // have each swivelled their own way.
    const tub=(g:G)=>squared(g,.56,.4)
    k.add(yellow,tub(wall(1,.84,.4)),0,.29)
    k.add(yellow,tub(disc(.84)),0,.092)
    k.add('#55574f',tub(disc(.95)),0,.37)
    k.add(yellow,tub(disc(1.08,.98)),0,.49)
    k.add(yellow,tub(wall(1.08,1.08,.03)),0,.475)
    ;[.4,-1.1,2.3,.2].forEach((swivel,i)=>{
      const x=(i&1?1:-1)*.19,z=(i&2?1:-1)*.115
      k.add('#2d2d2f',rod(.037,.026,10),x,.037,z,0,swivel,pi/2)
      k.add(steel,box(.036,.05,.052),x,.068,z,0,swivel)
    })
    // The down-press wringer hangs on one end, its lever standing.
    const wx=-.165,tilt=.2
    k.add(grey,squared(wall(1,.8,.25),.25,.35),wx,.5)
    k.add(grey,squared(disc(1.1,.96),.25,.35),wx,.625)
    for(const s of sides){
      k.add(grey,box(.07,.16,.02),wx,.56,s*.185)
      k.add(steel,rod(.011,.44,6),wx-.22*Math.sin(tilt),.6+.22*Math.cos(tilt),s*.185,0,0,tilt)
    }
    k.add('#262628',rod(.016,.41),wx-.44*Math.sin(tilt),.6+.44*Math.cos(tilt),0,pi/2)
    // The mop stands in the wringer and its cotton spills over the lip.
    k.add('#ad9267',rod(.014,1.25),wx+.087,.54+.618,-.031,-.05,0,-.14)
    k.add('#4f5d69',box(.045,.05,.15),wx,.585,0,-.05,0,-.14)
    k.add(cotton,new T.SphereGeometry(1,8,5).scale(.105,.05,.155),wx,.615)
    for(let i=0;i<31;i++){
      // A fringe of yarn over three lips of the wringer, no two strands the
      // same length; the fourth lip faces the water.
      const end=i>21,t=end?(i-26)/4.6:(Math.floor(i/2)-5)/5.5,s=i%2?1:-1,cut=Math.sin(i*12.9898)*43758.5453
      const drop=.06+.14*(cut-Math.floor(cut))
      const yarn=([[-.035,.628],[.013,.645],[.03,.6],[.03,.63-drop]] as const)
        .map(([d,y])=>end?new T.Vector3(wx-.125-d,y,.135*t):new T.Vector3(wx+.105*t,y,s*(.175+d)))
      k.add(cotton,new T.TubeGeometry(new T.CatmullRomCurve3(yarn),5,.0105,4))
    }
    // The sign: two leaves hinged at the handle, and nothing on either face.
    const sign=k.parts.length,lean=.23,height=.64*Math.cos(lean),leaf=new T.Shape(),slot=new T.Path()
    leaf.moveTo(-.15,0);leaf.lineTo(.15,0);leaf.lineTo(.118,.64);leaf.lineTo(-.118,.64);leaf.closePath()
    slot.moveTo(-.045,.572);slot.lineTo(-.045,.602);slot.lineTo(.045,.602);slot.lineTo(.045,.572);slot.closePath()
    leaf.holes.push(slot)
    for(const s of sides){
      k.add('#d2ad24',new T.ExtrudeGeometry(leaf,{depth:.016,bevelEnabled:false}).translate(0,-.64,-.008),0,height,0,s*lean)
      k.add('#4c4e50',box(.01,.012,2*(height-.26)*Math.tan(lean)),s*.13,.26)
    }
    k.add('#d2ad24',box(.24,.022,.04),0,height+.003)
    k.move(sign,.5,0,1.25,-.7)
    return stand(w,'mop and bucket',-1.5,12.9,.45,0,k.mesh(T.DoubleSide))
  },
  // A station roof. The bench faces the mirrored strip as it would the track.
  arcade:w=>{
    const k=kit(),iron='#2b3430',wood=['#a4764e','#99704b','#ad8058']
    // Three flat-bar frames: front leg, back leg, seat bearer, back.
    for(const x of [-1.03,0,1.03]){
      bar(k,iron,x,[.21,0],[.2,.42],.05,.035)
      bar(k,iron,x,[-.3,0],[-.22,.41],.05,.035)
      bar(k,iron,x,[.24,.425],[-.24,.395],.05,.035)
      bar(k,iron,x,[-.215,.39],[-.35,.87],.05,.035)
      // Arms on the end frames only.
      if(x){
        bar(k,iron,x,[.2,.42],[.215,.64],.05,.03)
        bar(k,iron,x,[.25,.645],[-.29,.645],.055,.03)
      }
    }
    k.add(iron,rod(.014,2.06,6),0,.2,-.02,0,0,pi/2)
    for(let j=0;j<5;j++){
      const z=.2-j*.098
      k.add(wood[j%3],box(2.2,.025,.078),0,.44+z*.0625,z,-.0625)
    }
    for(let j=0;j<4;j++){
      const d=.14+j*.105
      k.add(wood[(j+1)%3],box(2.2,.078,.025),0,.398+.9627*d,-.186-.2707*d,-.274)
    }
    return stand(w,'platform bench',-3.7,-1,pi/2,.012,k.mesh())
  },
  // A grandmother's sun room, where the afternoon never ends. Beside the
  // window, over the lamp, the one thing in it that keeps the real time.
  suite:w=>{
    const k=kit(),ink='#232326'
    const rim=[[.175,0],[.186,.013],[.186,.036],[.177,.048],[.165,.05],[.158,.038]].map(([r,z])=>new T.Vector2(r,z))
    k.add('#c9c2ae',new T.LatheGeometry(rim,36).rotateX(pi/2))
    k.add('#f1efe6',new T.CircleGeometry(.159,36),0,0,.037)
    for(let i=0;i<12;i++){
      const a=i/6*pi,long=i%3===0
      k.add(ink,box(long?.012:.007,long?.034:.022,.002),.134*Math.sin(a),.134*Math.cos(a),.038,0,0,-a)
    }
    k.add(ink,rod(.01,.014,10),0,0,.045,pi/2)
    const face=k.mesh()
    const hand=(c:string,width:number,length:number,tail:number,z:number)=>
      solid(paint(c,box(width,length,.003).translate(0,length/2-tail,z)),face.material)
    const hour=hand(ink,.013,.095,.016,.041),minute=hand(ink,.009,.143,.02,.045),second=hand('#9f2a22',.0035,.162,.038,.049)
    // Slowing the hour slows everything in this room except this.
    let shown=-1
    const tell=()=>{
      const tick=Math.floor(Date.now()/1000)
      if(tick===shown)return
      shown=tick
      const now=new Date(),s=now.getSeconds(),m=now.getMinutes()+s/60,h=now.getHours()+m/60
      second.rotation.z=-s/30*pi;minute.rotation.z=-m/30*pi;hour.rotation.z=-h/6*pi
    }
    tell();w.tick(tell)
    // Twice what it measures: as it hung over whoever lay watching it, and so that its hands are read from the
    // way through, five metres off. Its parts are grown, not the clock: how big the whole thing stands is the story's.
    const clock=stand(w,'wall clock',3.72,-9,0,2.2,face,hour,minute,second)
    for(const part of clock.children)part.scale.setScalar(2.1)
    return clock
  },
  // A kitchen floor, crawled across. The table it was crawled under and the
  // one chair pulled out from it, the size they are now, in a bay of the
  // north aisle: across the runner from the standing figures and clear of
  // the walking file. A mug, a phone face down, the post, a tea towel.
  procession:w=>{
    const k=kit(),pine='#c89a62',rail='#bd9059',raw=['#a88d66','#9f855f','#ae946d'],beech='#8f6238'
    for(const sx of sides)for(const sz of sides){
      k.add(pine,post(.06,.06,.712,.75),sx*.31,.356,sz*.535)
      k.add(raw[1],box(.13,.07,.02),sx*.262,.672,sz*.487,0,sx*sz*pi/4)
    }
    for(const s of sides){
      k.add(rail,box(.02,.09,1.01),s*.325,.667)
      k.add(rail,box(.56,.09,.02),0,.667,s*.55)
    }
    // A laminate top with a pale edge; under it, bare boards and one cross rail.
    k.add('#d8d2c0',box(.75,.028,1.2),0,.726)
    for(let i=0;i<5;i++)k.add(raw[i%3],box(.147,.004,1.192),(i-2)*.1484,.7105)
    k.add(rail,box(.63,.06,.02),0,.682)
    k.add('#49707c',rod(.041,.094,14),.14,.787,-.22)
    k.add('#49707c',new T.TorusGeometry(.027,.007,5,8,pi),.178,.787,-.22,0,.6,-pi/2)
    k.add('#1d1e21',box(.073,.008,.15),-.16,.744,-.34,0,.35)
    k.add('#e6e1d2',box(.22,.003,.11),.03,.7415,.28,0,-.2)
    k.add('#c8b88d',box(.229,.004,.162),.09,.745,.31,0,.18)
    const chair=k.parts.length
    for(const s of sides){
      k.add(beech,post(.04,.04,.43,.8),s*.225,.215,.185)
      k.add(beech,box(.04,.45,.04),s*.225,.225,-.185)
      bar(k,beech,s*.225,[-.185,.44],[-.245,.86],.04,.035)
      k.add(beech,box(.41,.05,.02),0,.405,s*.185)
      k.add(beech,box(.02,.05,.33),s*.225,.405)
      k.add(beech,box(.018,.028,.33),s*.225,.17)
    }
    k.add(beech,box(.49,.022,.42),0,.441)
    k.add(beech,box(.45,.075,.018),0,.815,-.2386,-.142)
    k.add(beech,box(.45,.04,.018),0,.64,-.2136,-.142)
    // The tea towel, folded once over the back of the chair.
    k.add('#c4cfd1',box(.3,.3,.008),.03,.74,-.257,-.142)
    k.add('#c4cfd1',box(.3,.02,.05),.03,.893,-.247,-.142)
    k.add('#c4cfd1',box(.3,.22,.008),.03,.78,-.222,-.142)
    for(const y of [.68,.7])k.add('#5b7f93',box(.302,.008,.01),.03,y,-.2665,-.142)
    k.move(chair,.04,0,-1.02,.2)
    return stand(w,'table and chair',2.75,10.5,pi/2,0,k.mesh())
  },
  // Public baths on a Saturday. A lane rope hauled out along the west
  // coping, its last two metres left to float.
  pool:w=>{
    // Laid out from a point on the west deck. A float lies on the tile, or
    // rides a centimetre proud of the basin's water at -.147 (pools.ts).
    const k=kit(),r=.058,x=-4.82,z=5.3,deck=.008+r,water=-.147-w.floor(x,z)+.012
    const line=new T.CatmullRomCurve3(([[-.06,.014,2.94],[-.02,deck,2.6],[.03,deck,1.3],[-.03,deck,0],[.02,deck,-1.1],[.1,deck,-1.8],[.27,deck+.012,-2.22],[.42,deck+.012,-2.42],
      [.53,water+.11,-2.55],[.62,water+.01,-2.67],[.87,water,-3],[1.42,water,-3.1],[1.82,water,-2.7],[1.87,water,-2.1],[1.57,water,-1.65]] as const)
      .map(p=>new T.Vector3(...p)),false,'centripetal')
    const length=line.getLength(),pitch=.118,up=new T.Vector3(0,1,0),q=new T.Quaternion()
    k.add('#6b6e70',new T.TubeGeometry(line,90,.007,3))
    for(let i=0;(i+.5)*pitch<length-.3;i++){
      // The first 30 cm are bare cable and its ring; then floats in threes.
      const u=(.3+(i+.5)*pitch)/length,p=line.getPointAt(u)
      k.add(i%6<3?'#a5362d':'#d6d3c8',rod(r,.1).applyQuaternion(q.setFromUnitVectors(up,line.getTangentAt(u))),p.x,p.y,p.z)
    }
    k.add('#8c8e90',new T.TorusGeometry(.03,.006,4,8).rotateX(pi/2),-.064,.014,2.972)
    return stand(w,'lane rope',x,z,0,0,k.mesh())
  }
}
