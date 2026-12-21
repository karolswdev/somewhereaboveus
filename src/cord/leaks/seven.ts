import * as T from 'three'
import type {RoomId} from '../script'
import type {World} from '../../world'
import {Kit,type P} from './kit'

// Leaks seen on the way somewhere, or waited for: a bicycle at a weir, the
// steps of a porch, a row of seats on an aeroplane, the place behind a
// steering wheel, a table the evening before a birthday.
const {PI:pi,sin,cos}=Math
/** A section [z,y] cut through something, given `width` across x. */
const cut=(k:Kit,c:string,outline:number[][],width:number,x=0,bevel=0)=>k.slab(c,outline,width,x,0,0,0,-pi/2,0,bevel)

export const seven:Partial<Record<RoomId,(w:World)=>T.Group>>={
  // A weir at dusk. Where the river comes to its near end, two bays of the
  // council's railing on their plinth, and somebody's bicycle leant on the
  // bars, facing the way the path goes. Whoever looks at the falls looks
  // over it.
  citadel(w){
    const k=new Kit(),zinc='#a9aeaf',stone='#aaa89d',red='#b2452f',tyre='#232326',alloy='#c6c9cb',hide='#4d3727'
    k.box(stone,-.1,-.12,0,2.66,.36,.2)
    for(const x of [-1.3,-.1,1.1]){
      k.box(zinc,x,.6,0,.05,1.08,.05)
      k.ball(zinc,x,1.15,0,.034)
    }
    k.box(zinc,-.1,1.09,0,2.4,.035,.055)
    k.box(zinc,-.1,.17,0,2.4,.03,.04)
    for(let i=1;i<20;i++)if(i!==10)k.box(zinc,-1.3+.12*i,.63,0,.014,.9,.014)
    // The bicycle is built along its own z, front first, and tipped over onto the bars: its near grip and
    // its saddle are what touch them.
    const R=.34,rear=-.51,front=.57,bb:P=[0,.28,-.07],seat:P=[0,.8,-.22]
    k.at(.03,0,.44,pi/2,-.16)
    for(const a of [rear,front]){
      k.add(tyre,new T.TorusGeometry(R-.019,.019,6,30),0,R,a,0,pi/2)
      k.add(alloy,new T.TorusGeometry(R-.045,.008,4,30),0,R,a,0,pi/2)
      for(let i=0;i<12;i++){
        const t=i/12*2*pi+.2
        k.rod(alloy,[0,R,a],[0,R+sin(t)*(R-.05),a+cos(t)*(R-.05)],.004,3)
      }
      k.cyl(alloy,0,R,a,.02,.1,8,.02,0,pi/2)
    }
    // The diamond: seat tube, top tube, down tube, head tube; then the stays and the fork.
    k.rod(red,bb,seat,.017);k.rod(red,seat,[0,.86,.33],.016);k.rod(red,[0,.71,.375],bb,.019);k.rod(red,[0,.9,.318],[0,.69,.381],.021)
    for(const s of [-1,1]){
      k.rod(red,[s*.03,.28,-.07],[s*.055,R,rear],.011)
      k.rod(red,[s*.02,.8,-.22],[s*.055,R,rear],.009)
      k.rod(red,[s*.045,.69,.381],[s*.05,R,front],.012,6,.009)
      // A crank each side, one forward and down, and its pedal.
      const ca=s<0?-.55:pi-.55,end:P=[s*.07,.28+.165*sin(ca),-.07+.165*cos(ca)]
      k.rod(alloy,[s*.06,.28,-.07],end,.009,4)
      k.box(tyre,s*.115,end[1],end[2],.085,.02,.06)
      k.rod(alloy,[s*.075,R*2+.085,rear+.14],[s*.058,R,rear],.005,3)
      k.rod(hide,[s*.27,1,.14],[s*.275,.995,.03],.016,6)
    }
    k.box(red,0,.69,.381,.11,.03,.035)
    // Mudguards over both wheels, a carrier over the back one.
    const guard=(a:number,from:number,to:number)=>k.tube(red,Array.from({length:9},(_,i)=>{
      const t=from+(to-from)*i/8
      return [0,R+(R+.028)*sin(t),a+(R+.028)*cos(t)] as P
    }),.016,16,4)
    guard(rear,.3,3.25);guard(front,.85,2.75)
    k.box(alloy,0,R*2+.085,rear-.03,.13,.012,.36)
    // Chainwheel and chain on the side that shows.
    k.cyl(alloy,-.045,.28,-.07,.09,.006,16,.09,0,pi/2)
    k.rod(tyre,[-.045,.368,-.07],[-.045,R+.034,rear],.004,3);k.rod(tyre,[-.045,.192,-.07],[-.045,R-.034,rear],.004,3)
    // Seat pin and saddle; stem, bars swept back, a bell, a lamp.
    k.rod(alloy,seat,[0,.94,-.255],.012);k.ball(hide,0,.957,-.25,.075,.028,.135)
    k.rod(alloy,[0,.86,.33],[0,.99,.3],.013)
    k.tube(alloy,[[-.27,1,.14],[-.24,1.01,.25],[-.1,1,.31],[.1,1,.31],[.24,1.01,.25],[.27,1,.14]],.011,14,5)
    k.ball(alloy,-.13,1.035,.3,.03,.022,.03)
    k.cyl(alloy,0,.72,.435,.036,.05,8,.03,pi/2)
    k.at()
    // Across the head of the river, the plinth on its brink and the wheels on the flags a stride nearer the door.
    return k.bake('bicycle',w,0,13.95,0,w.floor(0,14.4))
  },
  // Mushrooms under a porch. The three steps up to somebody's back door,
  // boxed in and painted, the corner of the deck they climb to and one post
  // of the roof over it: a mat at the top, and a pair of boots kicked off
  // beside it, one still standing.
  spores(w){
    const k=new Kit(),white='#d8d3c4',board='#cfc8b6',dark='#4f473b',coir='#6e5733',rubber='#d2b045'
    for(let i=0;i<7;i++)k.box(i%2?board:'#c2bba9',0,.524,-.068-i*.142,1.7,.032,.132)
    k.box(dark,0,.43,-.02,1.7,.16,.04);k.box(dark,0,.43,-.98,1.7,.16,.04)
    for(const x of [-.79,.79])for(const z of [-.07,-.93])k.box(dark,x,.25,z,.09,.5,.09)
    // Each tread's top is 13.5 cm under the last and comes 28 cm further out. Nothing closes the rise between
    // them: two cut strings carry the treads and the dark under the porch shows through.
    for(const s of [-1,1])cut(k,dark,[[0,.2],[0,.365],[.3,.365],[.3,.23],[.58,.23],[.58,.095],[.86,.095],[.86,0],[.66,0]],.045,s*.58)
    for(let i=0;i<3;i++)k.box(i%2?'#c2bba9':board,0,.385-.135*i,.17+.28*i,1.3,.04,.31)
    // A newel at the foot and one on the deck, and the rail between them.
    k.box(white,.62,.47,.8,.08,.94,.08);k.box(white,.62,1.04,-.05,.08,1,.08)
    for(const [x,y,z] of [[.62,.96,.8],[.62,1.56,-.05]])k.add(white,new T.CylinderGeometry(.02,.062,.04,4).rotateY(pi/4),x,y,z)
    k.rod(white,[.62,.88,.8],[.62,1.46,-.05],.032,4);k.rod(white,[.62,.42,.8],[.62,1,-.05],.022,4)
    // The post that carried the roof, and what is left of the beam it carried.
    k.box(white,-.79,1.6,-.07,.1,2.12,.1)
    k.box(white,-.22,2.74,-.07,1.36,.17,.12)
    k.slab(white,[[0,0],[.3,.3],[.3,.24],[.06,0]],.05,-.74,2.35,-.07)
    // The mat, bound at its two ends.
    k.box(coir,0,.547,-.36,.74,.014,.46)
    for(const s of [-1,1])k.box('#33291b',s*.355,.548,-.36,.03,.015,.46)
    // Boots: a sole, a foot, a leg. One has fallen over against the other.
    const boot=(x:number,z:number,yaw:number,roll=0)=>{
      k.at(x,(roll?.322:.27),z,yaw,roll)
      k.box('#3c3526',0,.009,.042,.104,.018,.295)
      cut(k,rubber,[[-.1,.016],[.17,.016],[.186,.04],[.172,.08],[.07,.105],[.035,.13],[-.1,.13]],.096,0,.02)
      k.cyl(rubber,0,.25,-.038,.05,.25,10,.058)
      k.cyl('#a88b30',0,.378,-.038,.061,.014,10)
    }
    boot(-.44,.42,.3);boot(-.2,.47,1.75,pi/2-.1)
    k.at()
    // On the grass at the left of the road, turned to face whoever comes down it.
    return k.bake('porch steps',w,-2.9,11.6,.6)
  },
  // A skyline from a plane window. One row of three seats on its piece of
  // cabin floor, belts left crossed on the cushions, and the panel of wall
  // that stood beside the window seat, its blind a third of the way down.
  cloud(w){
    const k=new Kit(),cloth='#9aa7c6',shell='#3f4247',cover='#f6f3ea',arm='#17181b',wall='#3b3d45',alloy='#c9ccce'
    k.box('#1d2230',-.04,.012,.08,1.9,.024,1.34)
    for(const x of [-.5,.5]){
      k.box(alloy,x,.027,.08,.04,.008,1.34)
      for(const z of [-.05,.3])k.box(alloy,x,.2,z,.035,.35,.035)
      k.rod(alloy,[x,.05,.3],[x,.36,-.05],.012,4)
    }
    for(const z of [-.05,.3])k.box(alloy,0,.375,z,1.46,.04,.04)
    for(const x of [-.5,0,.5]){
      // Cushion and back, the hard shell behind with its table latched up, the cloth over the head.
      cut(k,cloth,[[-.06,.385],[.4,.4],[.43,.44],[.41,.485],[-.04,.465]],.43,x,.03)
      cut(k,cloth,[[-.03,.44],[.05,.45],[-.07,1.13],[-.15,1.12]],.43,x,.03)
      cut(k,shell,[[-.055,.4],[-.03,.4],[-.15,1.1],[-.175,1.1]],.45,x)
      k.box('#8d8f8f',x,.86,-.145,.36,.24,.016,-.175)
      k.box(arm,x,.6,-.125,.3,.12,.01,-.175)
      k.box(cover,x,1.03,-.044,.3,.19,.014,-.175);k.box(cover,x,1.137,-.11,.3,.014,.1)
      // The belt, as the last passenger left it.
      k.box('#cfcdc3',x-.07,.49,.2,.044,.008,.3,0,.55);k.box('#cfcdc3',x+.08,.49,.19,.044,.008,.3,0,-.4)
      k.box(alloy,x,.497,.22,.062,.014,.05,0,.2)
    }
    for(const x of [-.75,-.25,.25,.75]){
      k.box(arm,x,.635,.1,.05,.04,.36)
      k.box(shell,x,.52,-.02,.035,.2,.1)
    }
    // The wall leans in over the window seat, as the side of a cabin does. In its own plane: x along the aisle, y up.
    const panel=new T.Shape()
    panel.moveTo(-.52,0);panel.lineTo(.62,0);panel.lineTo(.62,1.8);panel.quadraticCurveTo(.62,1.96,.46,1.96)
    panel.lineTo(-.36,1.96);panel.quadraticCurveTo(-.52,1.96,-.52,1.8);panel.lineTo(-.52,0)
    const lights=[-.2,.33],light=(x:number)=>new T.Path().absellipse(x,1.04,.13,.18,0,2*pi,true)
    for(const x of lights)panel.holes.push(light(x))
    k.add(wall,new T.ExtrudeGeometry(panel,{depth:.05,bevelEnabled:false,curveSegments:10}).translate(0,0,-.025),-.9,0,0,-.09,-pi/2)
    lights.forEach((x,i)=>{
      // Each window in its dark surround, and its blind: one a third of the way down, one nearly shut.
      const bezel=new T.Shape().absellipse(x,1.04,.175,.225,0,2*pi,false)
      bezel.holes.push(light(x))
      k.add('#f0ede3',new T.ExtrudeGeometry(bezel,{depth:.03,bevelEnabled:false,curveSegments:10}).translate(0,0,-.055),-.9,0,0,-.09,-pi/2)
      const drop=i?.27:.12
      k.add('#dedacd',new T.BoxGeometry(.27,drop,.01).translate(x,1.22-drop/2,.005),-.9,0,0,-.09,-pi/2)
    })
    // Right of the avenue, turned so that the door sees the three seats from in front and the window beyond them.
    return k.bake('aircraft seats',w,1.9,14.3,-.87)
  },
  // A city through a wet windscreen. The place behind the wheel, cut out of
  // the car and stood where the terrace is come onto, at
  // the height of whoever stands in it: the dashboard and its two dials, the
  // wheel, the screen in its frame with the wipers halfway over.
  spires(w){
    const k=new Kit(),paint='#aab1b6',trim='#1e1f22',dash='#303236',pale='#d8d5c9',tan='#a8916f',grey='#6f7175',c=.46
    // The floor and the tunnel, a post of each door, the sill the wipers sit on. Nothing closes the footwell.
    k.box(trim,c,.03,-.72,1.84,.06,1.3)
    k.box(trim,c,.3,-.8,.22,.5,1.1)
    for(const s of [-1,1])k.box(paint,c+s*.95,.66,-1.33,.06,1.3,.14)
    k.box(paint,c,1.285,-1.5,1.96,.05,.3)
    // The dashboard, the cowl over the instruments, and what is set in its face.
    cut(k,dash,[[-1.36,1.3],[-.9,1.32],[-.8,1.26],[-.76,1],[-.86,.74],[-1.36,.74]],1.84,c,.02)
    cut(k,dash,[[-1.14,1.31],[-.86,1.31],[-.88,1.4],[-1.1,1.41]],.46,0,.03)
    for(const s of [-1,1])k.cyl(pale,s*.095,1.22,-.778,.055,.012,14,.055,pi/2)
    for(const [x,wide] of [[c,.26],[c+.75,.2],[-.36,.12]])k.box(grey,x,1.215,-.782,wide,.07,.02)
    k.box(pale,c,1.08,-.766,.2,.06,.02)
    for(const s of [-1,1])k.cyl(grey,c+s*.13,1.08,-.76,.018,.03,8,.018,pi/2)
    k.box('#3f4146',c+.56,1.03,-.764,.46,.2,.012)
    // Pedals, the lever, the brake.
    for(const [x,y,wide,tall] of [[-.15,.2,.06,.09],[.01,.2,.06,.09],[.17,.17,.045,.15]]){
      k.box('#b5b8ba',x,y,-1.22,wide,tall,.02,-.5)
      k.rod(trim,[x,y,-1.22],[x,.74,-1.3],.008,4)
    }
    k.rod('#b5b8ba',[c,.55,-.6],[c-.03,.83,-.54],.01);k.ball(trim,c-.03,.85,-.54,.03)
    k.rod(trim,[c,.57,-.3],[c,.67,-.1],.014)
    // The wheel on its column, its top leaning away, and the stalk that ticks.
    k.add(tan,new T.TorusGeometry(.2,.018,6,24),0,1.19,-.6,-.4)
    k.box(tan,0,1.19,-.6,.37,.035,.016,-.4)
    k.rod(tan,[0,1.19,-.6],[0,1.015,-.526],.014,4)
    k.cyl(trim,0,1.19,-.6,.055,.03,10,.055,pi/2-.4)
    k.rod(dash,[0,1.19,-.6],[0,1.1,-.84],.03)
    k.rod(trim,[-.04,1.17,-.68],[-.25,1.2,-.66],.008);k.ball(trim,-.25,1.2,-.66,.014)
    // The screen: its sill, its two pillars, the rail over it and the mirror hung from that.
    k.box(trim,c,1.32,-1.345,1.84,.03,.07)
    for(const s of [-1,1])k.rod(paint,[c+s*.93,1.3,-1.36],[c+s*.74,1.86,-.44],.036)
    k.rod(paint,[c-.76,1.865,-.44],[c+.76,1.865,-.44],.036)
    k.rod(trim,[c,1.85,-.45],[c,1.79,-.5],.008)
    k.slab(trim,[[-.12,-.035],[.12,-.035],[.12,.035],[-.12,.035]],.03,c,1.765,-.5,0,0,0,.012)
    // The glass is there from outside only: from the seat it is looked through.
    k.sheet('#4f5d66',[[c+.9,1.31,-1.36],[c-.9,1.31,-1.36],[c-.72,1.85,-.45],[c+.72,1.85,-.45]])
    const up=new T.Vector3(0,.55,.92).normalize(),out=new T.Vector3(0,.92,-.55).normalize().multiplyScalar(.024)
    for(const x of [c-.62,c+.08]){
      const pivot=new T.Vector3(x,1.325,-1.35).add(out),way=up.clone().multiplyScalar(cos(.75)).add(new T.Vector3(sin(.75),0,0))
      const tip=pivot.clone().addScaledVector(way,.5),ends=[-.28,.26].map(d=>tip.clone().addScaledVector(way,d).toArray() as P)
      k.rod(trim,pivot.toArray() as P,tip.toArray() as P,.011,4)
      k.rod(trim,ends[0],ends[1],.017,4)
    }
    // Its seat is the spot a step in from the door, on the middle of the carpet; the slide is what it was driving at.
    return k.bake('dashboard',w,0,18.35)
  },
  // Birthday candles. A kitchen table the evening before: the cake on its
  // plate with the candles in and not yet lit, the matches by it, and two
  // plates out for the first two slices.
  temple(w){
    const k=new Kit(),wood='#a58458',china='#ebe8de',steel='#b5b8ba'
    for(const sx of [-1,1])for(const sz of [-1,1])k.add(wood,new T.CylinderGeometry(.034,.023,.71,4).rotateY(pi/4),sx*.53,.355,sz*.3)
    for(const s of [-1,1]){
      k.box(wood,0,.665,s*.31,1.04,.09,.02)
      k.box(wood,s*.54,.665,0,.02,.09,.6)
    }
    k.box('#ddd7c6',0,.725,0,1.25,.03,.78);k.box('#8f9396',0,.725,0,1.256,.016,.786)
    const dish=(x:number,y:number,z:number,r:number)=>k.turn(china,x,y,z,[[0,0],[r*.45,0],[r*.95,.012],[r,.019],[r*.94,.023],[r*.45,.009],[0,.009]],18)
    // The cake: sponge, and icing that comes a little way down its side.
    const cx=.06,cz=-.03,y=.74
    dish(cx,y,cz,.19)
    k.cyl('#8a5a34',cx,y+.062,cz,.138,.1,22)
    k.cyl('#f4eee1',cx,y+.106,cz,.143,.034,22);k.cyl('#f4eee1',cx,y+.127,cz,.138,.008,22)
    ;['#e58a9c','#86b6e0','#f0d56c','#93d08c','#e58a9c','#f6f3ea'].forEach((c,i)=>{
      const a=i*1.257+.3,r=i<5?.085:0,x=cx+r*sin(a),z=cz+r*cos(a)
      k.cyl(c,x,y+.185,z,.008,.11,6)
      k.cyl('#2b2622',x,y+.247,z,.002,.014,3)
    })
    // The matches, their tray a finger open and one of them on the lid.
    k.at(.4,y,.2,.5)
    k.box('#c5462f',0,.017,0,.118,.034,.066);k.box('#e6e1d2',.066,.017,0,.02,.026,.058);k.box('#5e4630',0,.017,.0335,.118,.03,.001)
    k.rod('#d9c69a',[-.04,.038,-.012],[.035,.038,.016],.0022,4);k.ball('#7a2b23',.038,.038,.017,.0038)
    k.at()
    // Two plates, one on the other, two forks on them and the knife by the cake.
    dish(-.37,y,.12,.118);dish(-.37,y+.011,.12,.118)
    for(const [x,z,turn] of [[-.385,.12,.3],[-.35,.125,.42]]){
      k.at(x,y+.031,z,turn)
      k.box(steel,0,0,-.035,.009,.003,.11);k.box(steel,0,0,.05,.024,.003,.06)
      k.at()
    }
    k.box(steel,.3,y+.003,-.12,.016,.003,.21,0,-.3);k.box('#3b3027',.268,y+.006,-.02,.02,.012,.1,0,-.3)
    // On the lawn at the left of the flags, a few steps short of the stair.
    return k.bake('birthday table',w,-2.3,10.5,.35)
  }
}
