import * as T from 'three'
import type {RoomId} from '../script'
import type {World} from '../../world'
import {Kit,type P} from './kit'

// Leaks from the street outside. Two are a few metres of it cut out whole:
// road, kerb and flags, and whatever the council stood on them. One is the
// front of a car.
const {PI:pi,sin,abs}=Math
const {smoothstep:sm,clamp}=T.MathUtils
const flags=['#b4b2a9','#aba9a0','#bab8af','#afada4'],zinc='#8b9094'

/** A run of kerb along x: `n` half-battered stones of 90 cm, their face to +z and leaning back to the top
 * edge, standing `up` above the road and going `deep` under it. Stone from stone there is a finger of
 * nothing, so that a kerb is still a kerb when only its outline is left. */
function kerb(k:Kit,n:number,deep=.15,up=.11){
  for(let i=0;i<n;i++)k.slab(flags[(i*3+1)%4],[[.125,-deep],[.125,up-.035],[.098,up],[0,up],[0,-deep]],.875,(i-(n-1)/2)*.9,.002*(i%2),0,0,-pi/2)
}
/** The footway behind it: flags `wide` along the kerb by `far`, in `rows`, broken bond, each a slab of its
 * own with an open joint all round. `skip` is one flag in the first row left for the caller. */
function footway(k:Kit,n:number,rows:number,wide=.9,far=.6,skip=-1,up=.11,gap=.028){
  const L=n*.9
  for(let r=0;r<rows;r++){
    const shift=r%2?wide/2:0
    for(let x=-L/2-shift,i=0;x<L/2-.01;x+=wide,i++){
      const a=Math.max(x,-L/2),b=Math.min(x+wide,L/2)
      if(b-a<.05||(!r&&i===skip))continue
      k.box(flags[(i+r*2)%4],(a+b)/2,up-.06,-(r+.5)*far-gap/2,b-a-gap,.12,far-gap)
    }
  }
}

/** A lighting column standing on `y`: the base with its door, the shoulder, the shaft. Returns the height of its top. */
function column(k:Kit,x:number,z:number,height:number,y=.11,c=zinc){
  k.cyl(c,x,y+.01,z,.11,.02,12)
  k.cyl(c,x,y+.57,z,.076,1.1,12)
  k.box('#7d8286',x,y+.62,z+.074,.085,.46,.012)
  k.box('#5e6266',x,y+.62,z+.081,.014,.03,.004)
  k.cyl(c,x,y+1.17,z,.076,.1,12,.045)
  k.cyl(c,x,y+1.22+(height-1.22)/2,z,.045,height-1.22,10,.036)
  return y+height
}

export const five:Partial<Record<RoomId,(w:World)=>T.Group>>={
  // A crack in the pavement, jumped. Five kerbstones of somebody's street
  // run out from the east bank with the river for their road: one flag
  // broken across and never mended, an old lamp post at the back of the
  // footway, and a glove that somebody will have missed by now.
  gorge(w){
    const k=new Kit(),up=.11,iron='#56675f'
    kerb(k,5);footway(k,5,2,.9,.6,2)
    // The middle flag of the front row, in two pieces, and the break between them open right through.
    const crack=[[.07,-.014],[.01,-.13],[.11,-.25],[-.05,-.39],[.06,-.5],[0,-.586]],g=.028
    const left=[[-.436,-.014],...crack.map(([x,z])=>[x-g,z]),[-.436,-.586]],right=[...crack.map(([x,z])=>[x+g,z]),[.436,-.586],[.436,-.014]]
    // Both have sunk toward the break, one a little further than the other.
    k.at(0,up-.06-.02,0,0,-.045);k.slab(flags[1],left,.12,0,0,0,pi/2)
    k.at(0,up-.06-.027,0,0,.06);k.slab(flags[3],right,.12,0,0,0,pi/2)
    k.at()
    // What grows in it.
    for(const [x,z,lean] of [[.03,-.2,.3],[.07,-.47,-.25],[-.47,-.02,.2]])
      for(let i=0;i<3;i++)k.add('#5c7746',new T.ConeGeometry(.009,.05+.025*i,3),x+.012*i,up+.012+.01*i,z+.01*(i-1),lean*(i-1),0,lean+.3*(i-1))
    // The lamp post, a cast one: a plinth, a pedestal with its door, a tapering shaft, the bar a
    // ladder leant on, and a lantern straight on top of it.
    const px=-1.62,pz=-.92
    k.cyl(iron,px,up+.06,pz,.2,.12,8)
    k.cyl(iron,px,up+.46,pz,.145,.68,8,.135)
    k.box('#46554e',px,up+.45,pz+.128,.13,.4,.012)
    k.cyl(iron,px,up+.825,pz,.17,.05,8)
    k.cyl(iron,px,up+1.1,pz,.12,.5,10,.06)
    k.cyl(iron,px,up+1.37,pz,.078,.04,10)
    k.cyl(iron,px,up+2.27,pz,.075,1.8,10,.056)
    k.rod(iron,[px-.27,up+2.86,pz],[px+.27,up+2.86,pz],.016,6)
    for(const s of [-1,1])k.ball(iron,px+s*.27,up+2.86,pz,.03)
    k.cyl(iron,px,up+3.18,pz,.13,.04,4)
    k.cyl('#d5d3c8',px,up+3.415,pz,.115,.43,4,.196)
    k.cyl(iron,px,up+3.645,pz,.222,.03,4)
    k.cyl(iron,px,up+3.725,pz,.21,.14,4,.055)
    k.cyl(iron,px,up+3.87,pz,.045,.16,8,.02);k.ball(iron,px,up+3.972,pz,.032)
    // The glove, a red woollen one, palm down, a pace back from the kerb.
    const wool='#b0402f'
    k.at(1.15,up,-.3,.9)
    k.ball(wool,0,.012,0,.047,.013,.052,8)
    k.box('#86302a',0,.012,-.07,.08,.022,.05)
    ;[[-.035,.056,-.2],[-.012,.074,-.05],[.012,.07,.09],[.035,.054,.26]].forEach(([x,len,splay])=>
      k.rod(wool,[x,.012,.035],[x+len*sin(splay),.011,.035+len*Math.cos(splay)],.011,5,.0095))
    k.rod(wool,[.036,.012,-.025],[.088,.011,.02],.0125,5,.01)
    k.at()
    // Its back edge meets the first stones of the bank; its kerb stands a hand above the river, which is
    // its road, a long stride off the prints.
    return k.bake('pavement',w,1.55,5,-pi/2,w.floor(1.55,5)+.012)
  },
  // A car wash, from the back seat. The front of an ordinary hatchback,
  // nose out through the silver curtain into the footbath, the wipers
  // going. It is cut off behind the front seats and has no roof: step
  // through the water and that is where the back seat was. It stands as
  // big as it was to whoever sat there, so that somebody standing where
  // they sat looks out between the two headrests, under the rail of the
  // screen, through the wipers and the wash coming down on the glass.
  gallery(w){
    const k=new Kit(),paint='#7b8388',trim='#151619',dash='#1d1e21',cloth='#2b2d32',lamp='#eceee9',glass='#4f5d66'
    // The body is lofted, not boxed. a runs across it, -1 to 1; b up it from sill to shoulder; z from the cut to the nose.
    const rear=-1.62,ground=.2
    const reach=(a:number,b:number)=>1.13-.17*abs(a)**2.5-.12*sm(b,.6,1)-.04*(1-sm(b,0,.25))
    const high=(a:number,z:number)=>{const s=clamp(z/1.13,0,1);return 1-.11*s-.13*s**4-.04*a*a}
    const wide=(b:number,z:number)=>.86*(1-.06*b**2.5)*(1-.14*sm(z/1.13,.55,1)**2)
    const body=(a:number,b:number,z:number):P=>[a*wide(b,z),ground+b*(high(a,z)-ground),z]
    for(const s of [-1,1])k.skin(paint,(u,v)=>body(s,v,rear+(s>0?1-u:u)*(reach(1,v)-rear)),14,5)
    k.skin(paint,(u,v)=>{const a=2*u-1;return body(a,1,(1-v)*reach(a,1))},8,6)
    const nose=(a:number,b:number,out=0):P=>{const p=body(a,b,reach(a,b));p[2]+=out;return p}
    k.skin(paint,(u,v)=>nose(2*u-1,v),12,6)
    // What is let into the nose: lamps that turn the corner, a grille between them, the intake, a blank plate.
    const let_=(c:string,a0:number,a1:number,b0:number,b1:number,n=4)=>k.skin(c,(u,v)=>nose(a0+(a1-a0)*u,b0+(b1-b0)*v,.006),n,2)
    for(const s of [-1,1])let_(lamp,s>0?.46:-.95,s>0?.95:-.46,.68,.9)
    let_(trim,-.4,.4,.72,.86);let_(trim,-.62,.62,.08,.27,6);let_('#e6e4da',-.31,.31,.37,.56)
    for(const s of [-1,1]){
      // A wheel in its arch.
      k.add(trim,new T.CylinderGeometry(.375,.375,.012,16,1,false,0,pi),s*.862,.31,.52,0,0,pi/2)
      k.cyl(trim,s*.765,.31,.52,.31,.22,18,.31,0,pi/2)
      k.cyl('#9b9ea1',s*.877,.31,.52,.19,.012,12,.19,0,pi/2)
      // The door as it is from inside, the pillar, and the mirror on its stalk.
      k.box(dash,s*.775,.62,-.81,.05,.7,1.62)
      k.rod(paint,[s*.79,.97,.01],[s*.61,1.43,-.72],.034,6)
      k.box(trim,s*.87,1.03,-.08,.1,.03,.05)
      k.slab(paint,[[-.1,-.065],[.1,-.065],[.1,.045],[.06,.065],[-.1,.065]],.09,s*.99,1.08,-.08,0,s>0?0:pi,0,.02)
    }
    // The glass is there from outside only: from the seat it is looked through.
    k.sheet(glass,[[-.775,1,0],[.775,1,0],[.6,1.42,-.71],[-.6,1.42,-.71]])
    k.rod(paint,[-.63,1.43,-.72],[.63,1.43,-.72],.034,6)
    k.box(trim,0,.985,-.005,1.6,.03,.07)
    // Two wipers halfway across it.
    const up=new T.Vector3(0,.42,-.71).normalize(),out=new T.Vector3(0,.71,.42).normalize().multiplyScalar(.022)
    for(const x of [-.4,.24]){
      const pivot=new T.Vector3(x,1.005,-.01).add(out),way=up.clone().multiplyScalar(Math.cos(.62)).add(new T.Vector3(sin(.62),0,0))
      const tip=pivot.clone().addScaledVector(way,.46),ends=[-.3,.28].map(d=>tip.clone().addScaledVector(way,d).toArray() as P)
      k.rod(trim,pivot.toArray() as P,tip.toArray() as P,.012,4)
      k.rod(trim,ends[0],ends[1],.018,4)
    }
    // Inside: the floor, the dashboard and its binnacle, the wheel on its column, the mirror.
    k.box(trim,0,.24,-.81,1.52,.08,1.62)
    k.slab(dash,[[0,.5],[0,.985],[-.36,.95],[-.47,.87],[-.47,.64],[-.3,.5]],1.52,0,0,0,0,-pi/2,0,.02)
    k.slab(dash,[[-.17,0],[.17,0],[.15,.07],[-.15,.07]],.2,-.37,.94,-.3,0,0,0,.02)
    k.add('#a8916f',new T.TorusGeometry(.18,.017,6,18),-.37,.95,-.6,-.42)
    k.rod(trim,[-.37,.9,-.36],[-.37,.95,-.6],.025,6)
    k.box('#a8916f',-.37,.95,-.597,.31,.04,.02,-.42)
    k.slab(trim,[[-.11,-.03],[.11,-.03],[.11,.03],[-.11,.03]],.03,0,1.355,-.66,0,0,0,.012);k.rod(trim,[0,1.42,-.71],[0,1.375,-.66],.007,4)
    // A road map folded on the dashboard in front of the other seat, and a pair of gloves on it.
    k.box('#e6e1d0',.36,.972,-.2,.2,.014,.27,.1,.25);k.box('#d7d1bd',.36,.981,-.2,.006,.006,.27,.1,.25)
    k.box('#c8a875',.33,.99,-.2,.09,.022,.17,.1,-.5);k.box('#c8a875',.39,.992,-.19,.09,.022,.17,.1,-.2)
    for(const x of [-.37,.37]){
      // A front seat: the cushion, the back, and the headrest on its two pins.
      k.slab(cloth,[[-.27,.3],[.25,.34],[.25,.47],[-.27,.43]],.5,x,0,-1,0,-pi/2,0,.04)
      k.slab(cloth,[[-.07,0],[.06,0],[.05,.68],[-.06,.68]],.48,x,.42,-1.3,0,-pi/2,.3,.04)
      for(const s of [-1,1])k.rod('#9b9ea1',[x+s*.06,1.05,-1.5],[x+s*.06,1.1,-1.515],.006,4)
      k.slab(cloth,[[-.05,0],[.05,0],[.05,.17],[-.05,.17]],.25,x,1.075,-1.51,0,-pi/2,.2,.04)
    }
    // The tiles lie 6 cm under the footbath. Its wheels stand just inside the sill, the curtain comes down across the
    // glass, and the alcove behind the water is as wide as its cabin: the walls there are its doors.
    const car=k.bake('car',w,4.6,-7.55,0,.062)
    car.children[0].scale.setScalar(1.22)
    // The curtain (z -7.91, from x 3.2 to 7.78) falls through it, not over it: from either side the car stands in front of the water.
    car.userData.parts=new T.Vector4(0,0,1,7.91);car.userData.breadth=new T.Vector2(3.2,7.78)
    return car
  },
  // Street lamps through trees. Under the globes of the bridge, what they
  // were: three kerbstones of a street and their flags, and on them a lighting column
  // with its lantern out over the road, a litter bin, and what missed it.
  forest(w){
    const k=new Kit(),drum='#56605b'
    kerb(k,3,0);footway(k,3,1,.9,.78)
    // A lantern on a short bracket, out over the road.
    const top=column(k,.75,-.5,4.5)
    k.rod(zinc,[.75,top-.04,-.5],[.75,top+.1,.02],.03,6,.026)
    k.box('#70757a',.75,top+.115,.32,.24,.07,.62)
    k.box('#d9d8ce',.75,top+.078,.34,.18,.006,.44)
    // The bin: a drum, a hooded top with its openings, a band that once said what it was for.
    const bx=-.55,bz=-.48
    k.cyl('#201f21',bx,.16,bz,.218,.1,14)
    k.cyl(drum,bx,.61,bz,.24,.8,14)
    k.cyl('#a38e42',bx,.782,bz,.243,.03,14)
    k.ball(drum,bx,1.01,bz,.242,.088,.242,10)
    for(const a of [0,pi/2,pi,-pi/2])k.box('#191b1a',bx+.236*sin(a),.904,bz+.236*Math.cos(a),.2,.114,.012,0,a)
    // A paper cup on its side, a step short.
    k.at(-.02,.151,-.2,.7)
    k.cyl('#e7e3d7',0,0,0,.031,.11,10,.041,pi/2)
    k.cyl('#8a6a4a',0,0,.005,.035,.05,10,.039,pi/2)
    k.cyl('#1f1f21',0,0,.058,.043,.012,10,.043,pi/2)
    k.at()
    // Along the west side of the bridge, between two of its lamps and a stride in from its rail, the road side to the walk.
    return k.bake('street lamp',w,-1.2,5,pi/2,w.floor(-1.2,5)+.004)
  }
}
