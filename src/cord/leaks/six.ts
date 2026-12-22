import * as T from 'three'
import type {RoomId} from '../script'
import type {World} from '../../world'
import {Kit,type P} from './kit'

// Leaks of the first rooms, where people were gathered and have gone: the
// wings of a stage, a garden fence, a hotel lobby, a bed, a pew, a wedding.
// Each stands beside the first stretch of the gold, turned to whoever comes
// in by the door, and is built stout enough to be known by its outline.
const {PI:pi,sin,cos,hypot}=Math

/** A moulded chair on four steel legs, as a hall stacks them. It faces +z of the frame it is given. */
function moulded(k:Kit,paint:string,steel:string){
  // The shell in section along its middle, [z,y], from the lip of the seat to the top of the back.
  const mid=[[.215,.4],[.2,.428],[.12,.44],[0,.432],[-.12,.428],[-.185,.446],[-.222,.5],[-.24,.6],[-.256,.72],[-.268,.8]]
  const cut=(a:number,b:number)=>{
    const s=mid.slice(a,b+1),face:number[][]=[],under:number[][]=[]
    s.forEach(([z,y],i)=>{
      const [pz,py]=s[Math.max(0,i-1)],[qz,qy]=s[Math.min(s.length-1,i+1)],l=hypot(qz-pz,qy-py)/.008
      face.push([z+(qy-py)/l,y-(qz-pz)/l]);under.unshift([z-(qy-py)/l,y+(qz-pz)/l])
    })
    return [...face,...under]
  }
  // Two sides run the whole way; between them the seat and the back, and the slot a hand lifts it by.
  for(const s of [-1,1])k.slab(paint,cut(0,9),.06,s*.175,0,0,0,-pi/2)
  k.slab(paint,cut(0,5),.3,0,0,0,0,-pi/2)
  k.slab(paint,cut(7,9),.3,0,0,0,0,-pi/2)
  for(const s of [-1,1]){
    k.rod(steel,[s*.16,.42,.12],[s*.205,0,.21],.012)
    k.rod(steel,[s*.16,.42,-.13],[s*.205,0,-.255],.012)
    k.rod(steel,[s*.16,.416,.13],[s*.16,.416,-.14],.012)
  }
  for(const z of [.12,-.13])k.rod(steel,[-.16,.416,z],[.16,.416,z],.012)
}

/** A music stand with its desk tipped back and two pages open on it, facing +z. */
function stand(k:Kit){
  const black='#4a4c52',steel='#a3a7aa',a=.36,c=cos(a),s=sin(a)
  // A point of the desk: u across it, v up its face, n out of it.
  const on=(u:number,v:number,n=0):P=>[u,1.2+v*c+n*s,-v*s+n*c]
  k.box(black,...on(0,0),.5,.34,.014,-a)
  k.box(black,...on(0,-.17,.03),.5,.014,.06,-a)
  k.box(black,...on(0,-.03,-.022),.07,.12,.03,-a)
  for(const p of [-1,1]){
    k.box('#efeee6',...on(p*.108,-.012,.01),.21,.297,.004,-a)
    for(let j=0;j<6;j++)k.box('#8d8d88',...on(p*.108,.108-j*.045,.0125),.17,.016,.002,-a)
  }
  k.cyl(steel,0,.56,0,.016,.58,8)
  k.cyl(black,0,.85,0,.02,.045,8)
  k.cyl(black,.034,.85,0,.011,.03,6,.011,0,pi/2)
  k.rod(steel,[0,.85,0],on(0,-.06,-.03),.0095)
  k.cyl(black,0,.27,0,.021,.06,8)
  for(let i=0;i<3;i++){
    const t=pi/6+i*2*pi/3,foot:P=[.34*cos(t),.012,.34*sin(t)]
    k.rod(steel,[0,.27,0],foot,.012)
    k.ball(black,...foot,.016,.012,.016,6)
  }
}

/** A folding chair, the kind hired by the hundred: white, with a dark pad. It faces +z of the frame it is given. */
function folding(k:Kit,c:string,pad:string){
  for(const s of [-1,1]){
    // The front leg runs on up to carry the back; the rear leg crosses it under the seat.
    k.rod(c,[s*.2,0,.2],[s*.2,.89,-.245],.02,4)
    k.rod(c,[s*.165,0,-.25],[s*.165,.42,.14],.02,4)
  }
  k.box(c,0,.44,-.005,.38,.03,.38)
  k.slab(pad,[[-.17,-.17],[.17,-.17],[.17,.17],[-.17,.17]],.036,0,.473,-.005,pi/2,0,0,.012)
  // A broad rail with its shoulders taken off, and a slat under it.
  k.slab(c,[[-.2,-.085],[.2,-.085],[.2,.05],[.16,.085],[-.16,.085],[-.2,.05]],.024,0,.8,-.2,-.46)
  k.box(c,0,.62,-.11,.4,.045,.022,-.46)
  k.rod(c,[-.2,.13,.135],[.2,.13,.135],.014,4)
  k.rod(c,[-.165,.12,-.139],[.165,.12,-.139],.014,4)
}

/** A sash round the back of that chair, tied behind it in a bow whose two ends hang to the knee. */
function sash(k:Kit,c:string){
  k.box(c,0,.8,-.2,.44,.12,.05,-.46)
  k.ball(c,0,.782,-.24,.045,.05,.04,8)
  for(const t of [-1,1]){
    k.add(c,new T.TorusGeometry(.09,.036,6,12).scale(1.25,.85,.8),t*.125,.795,-.25,-.46,0,t*.3)
    k.box(c,t*.085,.46,-.275,.1,.64,.014,.05,0,t*.12)
  }
}

export const six:Partial<Record<RoomId,(w:World)=>T.Group>>={
  // The wings of a school stage. Two chairs stacked the way the caretaker
  // leaves them, and the music stand nobody took back, a part still open on it.
  emerge(w){
    const k=new Kit(),turn=.75
    for(let i=0;i<2;i++){
      k.at(-.5+.044*i*sin(turn),.098*i,.044*i*cos(turn),turn)
      moulded(k,i?'#ddd6c4':'#b5612e','#93989c')
    }
    k.at(.5,0,.14,-.22)
    stand(k)
    k.at()
    // In the corner left of the door, two strides off the gold as it sets out round the ring.
    return k.bake('stacked chairs',w,-4.1,9.2,1.2)
  },
  // Sun through a fence. Three panels of it, pales with a finger's gap
  // between them, and the mower leant on the end post where whoever was
  // pushing it stopped.
  sanctum(w){
    const k=new Kit(),pale='#bba88a',post='#a38f70',bay=1.83,n=12
    for(let i=0;i<4;i++){
      const x=(i-1.5)*bay
      k.box(post,x,.7,0,.1,1.6,.1)
      k.add(post,new T.ConeGeometry(.085,.075,4).rotateY(pi/4),x,1.537,0)
    }
    for(let b=0;b<3;b++){
      const x0=(b-1.5)*bay+.05,run=bay-.1
      for(const y of [.28,1.06])k.box(post,x0+run/2,y,-.028,run,.075,.038)
      // Each panel dips a little between its posts.
      for(let j=0;j<n;j++){
        const u=(j+.5)/n,top=1.41-.15*sin(pi*u),half=.044
        k.slab(pale,[[-half,.05],[half,.05],[half,top-.05],[0,top],[-half,top-.05]],.018,x0+u*run)
      }
    }
    // A push mower, facing out from the fence: two wheels, the cylinder of blades between them, the grass box in front, a roller
    // behind, and the handle gone back against the post.
    const green='#7da36c',box='#93b584',tyre='#3a3c40',steel='#b3b7b9'
    k.at(2.93,0,.642,.35)
    for(const s of [-1,1]){
      k.cyl(tyre,s*.22,.14,0,.14,.055,18,.14,0,pi/2)
      k.cyl(green,s*.25,.14,0,.08,.012,12,.08,0,pi/2)
      k.box(green,s*.186,.15,-.07,.014,.2,.3)
      k.rod(steel,[s*.186,.2,-.04],[s*.186,1.02,-.6],.016)
    }
    k.cyl(steel,0,.14,0,.012,.37,6,.012,0,pi/2)
    for(let b=0;b<5;b++){
      const turns:P[]=[]
      for(let i=0;i<=6;i++){const t=b*2*pi/5+i*.2;turns.push([-.17+i*.34/6,.14+.08*cos(t),.08*sin(t)])}
      k.tube(steel,turns,.008,6,4)
    }
    k.cyl(tyre,0,.036,-.2,.032,.36,8,.032,0,pi/2)
    k.slab(box,[[.11,.05],[.4,.03],[.45,.2],[.39,.29],[.11,.29]],.36,0,0,0,0,-pi/2,0,.012)
    k.box(green,0,.255,-.05,.38,.014,.17,.45)
    k.rod(steel,[-.186,.6,-.313],[.186,.6,-.313],.012)
    k.rod(steel,[-.186,1.02,-.6],[.186,1.02,-.6],.016)
    k.rod(tyre,[-.16,1.02,-.6],[.16,1.02,-.6],.023,8)
    k.at()
    // Along the left of the first path, nearly with it, so that it is met face on from the door and then walked beside.
    return k.bake('garden fence',w,-3.1,29.9,1.48)
  },
  // A hotel lobby. The porter's trolley with one case on it, and the desk
  // with the bell that brings somebody.
  lobby(w){
    const k=new Kit(),brass='#c9ad62',dark='#303136',hide='#c2a67a',strap='#7b5f40'
    k.at(-.74,0,0,.5)
    k.box(brass,0,.2,0,1.1,.05,.62)
    k.box('#8d3d3d',0,.229,0,1.04,.012,.56)
    for(const sx of [-1,1]){
      for(const sz of [-1,1]){
        k.cyl(dark,sx*.44,.075,sz*.23,.075,.045,14,.075,pi/2)
        k.box(brass,sx*.44,.165,sz*.23,.05,.04,.075)
      }
      // A hoop over each end, and the rail between them that coats hang from.
      const hoop:P[]=[[sx*.5,.22,-.27],[sx*.5,.8,-.27],[sx*.5,1.36,-.27]]
      for(let i=1;i<8;i++)hoop.push([sx*.5,1.42+.27*sin(i*pi/8),-.27*cos(i*pi/8)])
      hoop.push([sx*.5,1.36,.27],[sx*.5,.8,.27],[sx*.5,.22,.27])
      k.tube(brass,hoop,.021,44,8)
      k.ball(brass,sx*.5,1.725,0,.042)
    }
    k.rod(brass,[-.5,1.69,0],[.5,1.69,0],.021,8)
    // The case stands on its long edge, a little toward one end.
    k.slab(hide,[[-.37,0],[.37,0],[.37,.5],[-.37,.5]],.25,.06,.235,.02,0,0,0,.04)
    for(const u of [-.2,.2])k.box(strap,.06+u,.485,.02,.045,.51,.258)
    k.add(dark,new T.TorusGeometry(.065,.012,5,10,pi),.06,.735,.02)
    // The desk: four legs, a dark top, the book left open for a name, and the bell.
    const oak='#b08c60',top='#4c392a'
    k.at(.92,0,.1,-.25)
    k.box(top,0,.755,0,1,.04,.56)
    for(const sx of [-1,1]){
      for(const sz of [-1,1])k.box(oak,sx*.45,.368,sz*.23,.05,.736,.05)
      k.box(oak,sx*.45,.66,0,.022,.14,.42)
    }
    for(const sz of [-1,1])k.box(oak,0,.66,sz*.23,.86,.14,.022)
    k.box(oak,0,.4,-.23,.86,.38,.016)
    k.ball(brass,0,.66,.246,.016)
    for(const sx of [-1,1])k.box('#ece9df',.14+sx*.112,.779,.02,.22,.008,.3,0,0,sx*.03)
    k.cyl(dark,-.28,.782,.1,.066,.014,16)
    k.turn('#dcc377',-.28,.789,.1,[[0,0],[.06,0],[.06,.012],[.053,.038],[.036,.058],[.014,.067],[0,.068]],16)
    k.cyl('#dcc377',-.28,.866,.1,.0055,.022,6)
    k.ball(dark,-.28,.881,.1,.0105)
    k.at()
    // Between the door and the pool, left of the gold as it sets out across the floor.
    return k.bake('luggage trolley',w,-.6,5.2,.39)
  },
  // The gap in bedroom curtains, as it is seen from the pillow. A single
  // bed with the cover turned back, and the lamp by it.
  curtain(w){
    const k=new Kit(),pine='#ece4d0',linen='#f0ede4',cover='#36425c',walnut='#5a4230'
    for(const s of [-1,1]){
      k.box(pine,s*.47,.53,-.97,.055,1.06,.055)
      k.ball(pine,s*.47,1.09,-.97,.042)
      k.box(pine,s*.47,.33,.97,.055,.66,.055)
      k.ball(pine,s*.47,.69,.97,.042)
      k.box(pine,s*.47,.3,0,.028,.14,1.9)
    }
    // The head and the foot are boards with a bowed top.
    k.slab(pine,[[-.45,.38],[.45,.38],[.45,.98],[.3,1.1],[0,1.15],[-.3,1.1],[-.45,.98]],.032,0,0,-.97)
    k.slab(pine,[[-.45,.26],[.45,.26],[.45,.6],[.3,.68],[0,.71],[-.3,.68],[-.45,.6]],.032,0,0,.97)
    k.slab(linen,[[-.45,.36],[.45,.36],[.45,.56],[-.45,.56]],1.88,0,0,0,0,0,0,.04)
    // The cover hangs over both sides, and is turned back a hand's width below the pillow.
    k.slab(cover,[[-.53,.3],[-.52,.5],[-.44,.61],[-.2,.64],[.2,.64],[.44,.61],[.52,.5],[.53,.3]],1.28,0,0,.3,0,0,0,.03)
    k.slab(linen,[[-.537,.42],[-.527,.52],[-.44,.627],[-.2,.657],[.2,.657],[.44,.627],[.527,.52],[.537,.42]],.2,0,0,-.3,0,0,0,.02)
    k.ball('#f3f1ea',0,.64,-.68,.31,.09,.2,12)
    // The table on the far side of it, against the drape, a drawer in it, and the lamp.
    const tx=-.86,tz=-.76
    k.box(walnut,tx,.3,tz,.4,.44,.36)
    for(const sx of [-1,1])for(const sz of [-1,1])k.box(walnut,tx+sx*.17,.04,tz+sz*.15,.04,.08,.04)
    k.box(walnut,tx,.535,tz,.45,.03,.41)
    k.box('#7b5d44',tx,.38,tz+.182,.34,.16,.006)
    k.ball('#d9d3c3',tx,.38,tz+.19,.015)
    k.turn('#cbc6ba',tx,.55,tz,[[0,0],[.08,0],[.08,.016],[.032,.034],[.022,.11],[.04,.18],[.022,.24],[.012,.29],[0,.29]],14)
    k.cyl('#f3ecd8',tx,.955,tz,.19,.25,18,.12)
    // Left of the gold between two drapes, its foot to the door.
    return k.bake('single bed',w,-1.7,8.1,.3)
  },
  // One hymn. A short pew out of the row it stood in, a runner along the
  // seat, and the book left on it with the ribbon still in its place.
  organ(w){
    const k=new Kit(),oak='#b39063',shade='#8f6f49',L=1.7
    // An end, [z,y]: the arm scrolls over at the front, and the back rises into a round head with an eye cut through it.
    const zc=-.25,yc=1.1,head=.17,end=new T.Shape([[.27,0],[.27,.58],[.25,.655],[.19,.69],[.1,.675],[0,.7],[-.08,.8],[-.115,.9]].map(([z,y])=>new T.Vector2(z,y)))
    end.absarc(zc,yc,head,-.9,pi+.75,false)
    end.lineTo(-.33,.9);end.lineTo(-.33,0)
    end.holes.push(new T.Path().absarc(zc,yc,.07,0,2*pi,true))
    for(const s of [-1,1])k.add(oak,new T.ExtrudeGeometry(end,{depth:.045,bevelEnabled:false}).translate(0,0,-.0225),s*(L/2+.0225),0,0,0,-pi/2)
    k.box(oak,0,.44,.03,L,.04,.44)
    k.box(shade,0,.37,.2,L,.1,.025)
    k.box(oak,0,.71,-.225,L,.58,.03,-.175)
    k.box(oak,0,1,-.275,L,.05,.065)
    k.box(shade,0,.25,-.2,L,.34,.025)
    // The shelf on its back, for the books of the row behind.
    k.box(shade,0,.6,-.305,L-.1,.02,.1)
    k.box(shade,0,.64,-.35,L-.1,.08,.012)
    k.slab('#4a1c22',[[-L/2+.03,-.19],[L/2-.03,-.19],[L/2-.03,.19],[-L/2+.03,.19]],.04,0,.48,.04,pi/2,0,0,.014)
    k.at(-.42,.5,.07,.42)
    k.box('#e6dcbb',0,.026,0,.19,.052,.26)
    k.box('#f4f0e2',.007,.026,0,.186,.038,.264)
    k.box('#d9b750',.03,.003,.16,.014,.004,.1)
    k.at()
    // Where the passage from the door opens into the round: ahead of whoever comes in, left of the gold as it sets
    // off about the steps, and turned a little toward the organ so that it is known from the keys by its end.
    return k.bake('pew',w,.6,9.1,-.5)
  },
  // A wedding. Four chairs either side of the carpet, their backs to the
  // door and each row turned a little to the front, a sash on the two that
  // stand on the aisle.
  cathedral(w){
    const k=new Kit(),white='#eeebe2',dark='#4b4a52',satin='#fbf3ee',lean=.2
    for(const s of [-1,1])for(let i=0;i<4;i++){
      k.at(s*(1.08+.56*i*cos(lean)),0,-.56*i*sin(lean)+.03*sin(i*1.7+s*2),pi+s*lean+.06*sin(i*2.3+s))
      folding(k,white,dark)
      if(!i)sash(k,satin)
    }
    k.at()
    // Across the carpet a few strides in, the gold down the middle of the aisle between them.
    return k.bake('wedding chairs',w,-.1,8.4,0)
  }
}
