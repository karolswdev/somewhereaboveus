import * as T from 'three'
import type {RoomId} from '../script'
import type {World} from '../../world'
import {Kit} from './kit'

// Two leaks from indoors, as they are this week in anybody's home: the
// washing-up, and the coats by the door. Each is only the thing itself, with
// none of the room it belongs to, stood where the walk passes it.
const {PI:pi,sin,abs,sign}=Math
const {smoothstep}=T.MathUtils

/** A moulded tub: a lathe profile at radius 1 pressed out to a rounded rectangle, w by d. */
function tub(profile:number[][],w:number,d:number){
  const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),24).rotateY(pi/4),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z)||1,c=x/r,s=z/r
    p.setX(i,r*w/2*sign(c)*abs(c)**.5);p.setZ(i,r*d/2*sign(s)*abs(s)**.5)
  }
  g.computeVertexNormals()
  return g
}

/** A coat hung by its loop: gathered at the hook, the shoulders dropped, the back flat to the wall. */
function coat(k:Kit,c:string,trim:string,x:number,top:number,len:number,wide:number,deep:number,seed:number,sleeve=.6){
  const g=new T.CylinderGeometry(1,1,1,10,6),p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const v=.5-p.getY(i),a=p.getX(i),b=p.getZ(i),set=smoothstep(v,0,.15),low=smoothstep(v,.25,1)
    const half=wide/2*(.14+.86*set)*(1+.1*low)
    const fold=1+.07*sin(a*8+seed)*low+.05*sin(v*10+seed*1.7)
    p.setXYZ(i,x+a*half+.012*sin(v*5+seed)*low,top-len*v-.05*abs(a)*(1-set)+.012*sin(a*5+seed)*smoothstep(v,.9,1),
      .016+(b>0?b*deep*(.5+.5*set)*fold:b*.012))
  }
  g.computeVertexNormals()
  k.add(c,g)
  const out=wide/2*.86,front=.016+deep*.55
  for(const s of [-1,1]){
    // A sleeve hangs from the shoulder seam, a little forward of the body.
    const y=top-len*.15,drop=sleeve*(1+.04*s*sin(seed))
    k.rod(c,[x+s*(out-.015),y,front],[x+s*(out+.012),y-drop,front+.02],.052,6,.044)
  }
  // The collar, turned over the loop it hangs by.
  k.ball(trim,x,top-.035,.06,.075,.04,.05,6)
  k.box(trim,x+.004,top-len*.56,.017+deep*1.04,.014,len*.78,.006)
}

/** Stitched in bands and filled: the same hang, fuller, with a seam every hand's width. */
function puffer(k:Kit,c:string,trim:string,x:number,top:number,len:number,wide:number,deep:number,seed:number){
  coat(k,c,trim,x,top,len,wide,deep,seed,.55)
  for(let i=1;i<7;i++)k.box(trim,x,top-.1-i*.095,.014+deep*1.02,wide*(i>1?.9:.7),.007,.012)
}

/** One canvas shoe, heel at -x and toe at +x of the frame it is given: a rubber sole and toe cap, laces, and the dark it is stepped into. */
function trainer(k:Kit,x:number,z:number,yaw:number,canvas:string){
  const rubber='#e6e3da',g=new T.SphereGeometry(1,10,7),p=g.attributes.position
  // Widest at the ball of the foot, highest at the heel.
  const wide=(u:number)=>.049*(1+.1*u-.22*u*u),high=(u:number)=>.105-.058*smoothstep(u,-.35,.85)
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=p.getY(i)
    p.setXYZ(i,u*.132,v>0?.03+v*(high(u)-.03):.03+v*.012,p.getZ(i)*wide(u))
  }
  g.computeVertexNormals()
  k.at(x,0,z,yaw)
  k.slab(rubber,[-1,-.75,-.4,0,.4,.7,.92,1].flatMap(u=>[[u*.137,wide(u)*(1-Math.abs(u)**6)+.004]])
    .concat([1,.92,.7,.4,0,-.4,-.75,-1].map(u=>[u*.137,-wide(u)*(1-Math.abs(u)**6)-.004])),.03,0,.015,0,pi/2)
  k.add(canvas,g)
  k.ball(rubber,.1,.036,0,.036,.021,.041,8)
  k.box('#17181b',-.062,high(-.47)-.004,0,.088,.008,.05,0,0,-.05)
  for(let i=0;i<4;i++){const u=.08+i*.14;k.box(rubber,u*.132,high(u)+.0005,0,.009,.006,.05,0,0,-.32)}
  k.at()
}

export const four:Partial<Record<RoomId,(w:World)=>T.Group>>={
  // Bath time, as it comes round now: the washing-up. A metre and a bit of
  // kitchen, cut out square and stood on the bank: the bowl in the sink with
  // the water still in it, two plates and a mug in the rack, the bottle by
  // the tap.
  bubbles(w){
    const k=new Kit(),door='#e2dfd6',side='#d3d0c7',oak='#b0946c',steel='#a7abad',chrome='#bcc0c2',wire='#ecebe5',china='#e8e5dc'
    const hx=.14,hz=-.02,a=.2,b=.18,top=.91,plate=.916
    // The unit: a kickboard, two sides, a floor, a hardboard back and a pair of doors.
    k.box('#34363a',0,.075,-.03,1.2,.15,.5)
    for(const s of [-1,1]){
      k.box(side,s*.611,.51,-.02,.018,.72,.56)
      k.box(door,s*.3105,.511,.269,.615,.712,.018)
      k.box(chrome,s*.06,.75,.2935,.012,.14,.012)
      for(const y of [.695,.805])k.box(chrome,s*.06,y,.283,.01,.01,.012)
    }
    k.box(side,0,.159,-.02,1.204,.018,.56)
    k.box('#a18c6c',0,.51,-.297,1.24,.72,.006)
    k.box('#6f6d68',0,.511,.262,.006,.712,.004)
    // The worktop, cut for the sink, and the pressed steel that lies in the cut.
    const cut=(c:string,y:number,h:number,l:number,r:number,back:number,front:number)=>{
      k.box(c,(l+hx-a)/2,y,(back+front)/2,hx-a-l,h,front-back)
      k.box(c,(r+hx+a)/2,y,(back+front)/2,r-hx-a,h,front-back)
      k.box(c,hx,y,(front+hz+b)/2,2*a,h,front-hz-b)
      k.box(c,hx,y,(back+hz-b)/2,2*a,h,hz-b-back)
    }
    cut(oak,top-.02,.04,-.63,.63,-.3,.3)
    cut(steel,top+.003,.006,-.57,.4,-.27,.2)
    for(let i=0;i<6;i++)k.box(chrome,-.32,plate+.002,-.17+i*.06,.42,.004,.016)
    for(const s of [-1,1]){
      k.box('#8b8f91',hx+s*(a-.002),.84,hz,.004,.15,2*b)
      k.box('#8b8f91',hx,.84,hz+s*(b-.002),2*a,.15,.004)
    }
    // The bowl stands a finger proud of the sink, two-thirds full, the suds gone flat at one end.
    const bowl='#b8463d',rim=.775+.166
    k.add(bowl,tub([[0,0],[.84,0],[.87,.008],[1,.156],[1.05,.16],[1.05,.166],[.975,.166],[.955,.154],[.83,.012],[0,.012]],.37,.33),hx,.775,hz)
    k.add('#9db0ae',tub([[.97,0],[0,0]],.36,.32),hx,rim-.04,hz)
    for(const [x,z,r] of [[-.09,-.06,.062],[-.02,-.09,.05],[-.1,.03,.05],[-.03,-.01,.058],[.05,-.07,.04]])
      k.ball('#f1f2ee',hx+x,rim-.038,hz+z,r,r*.34,r,8)
    // A mixer tap behind it, swung a little aside over the bowl, the lever left where a wet hand pushed it.
    k.cyl(chrome,hx,plate+.02,-.235,.027,.04,14)
    k.cyl(chrome,hx,plate+.075,-.235,.019,.07,12)
    k.tube(chrome,[[hx,plate+.1,-.235],[hx,plate+.29,-.235],[hx-.028,plate+.36,-.205],[hx-.088,plate+.355,-.14],[hx-.112,plate+.28,-.113]],.015,14,6)
    k.rod(chrome,[hx+.015,plate+.09,-.235],[hx+.095,plate+.125,-.225],.007,6)
    // The rack on the drainer: two plates leaning back in it and a mug upside down.
    const rx=-.33,rz=-.02
    for(const y of [plate+.012,plate+.07]){
      for(const s of [-1,1]){
        k.rod(wire,[rx-.19,y,rz+s*.15],[rx+.19,y,rz+s*.15],.006,4)
        k.rod(wire,[rx+s*.19,y,rz-.15],[rx+s*.19,y,rz+.15],.006,4)
      }
    }
    for(const sx of [-1,0,1])for(const sz of [-1,1])k.rod(wire,[rx+sx*.19,plate,rz+sz*.15],[rx+sx*.19,plate+.07,rz+sz*.15],.006,4)
    for(let i=0;i<6;i++)for(const z of [rz-.07,rz+.03])k.rod(wire,[rx-.17+i*.044,plate+.012,z],[rx-.17+i*.044,plate+.11,z-.02],.005,3)
    const dish=[[0,0],[.062,0],[.128,.017],[.128,.021],[.066,.006],[0,.006]]
    k.turn(china,rx-.075,plate+.14,rz+.062,dish,20,pi/2-.3)
    k.turn(china,rx-.02,plate+.14,rz-.035,dish,20,pi/2-.26)
    k.cyl('#48707c',rx+.115,plate+.06,rz+.05,.042,.095,12,.039)
    k.add('#48707c',new T.TorusGeometry(.027,.007,5,7,pi),rx+.152,plate+.06,rz+.05,0,.5,-pi/2)
    // The washing-up liquid, a third gone, and the sponge.
    const bottle=new T.LatheGeometry([[0,0],[.036,0],[.039,.012],[.039,.075],[.032,.105],[.035,.145],[.03,.175],[.015,.196],[.013,.21],[0,.21]]
      .map(([r,h])=>new T.Vector2(r,h)),14).scale(1,1,.64)
    bottle.computeVertexNormals()
    k.add('#3f8f52',bottle,.5,top,-.13,0,.35)
    k.cyl('#ecebe5',.5,top+.221,-.13,.013,.024,10)
    k.cyl('#ecebe5',.5,top+.24,-.13,.006,.016,8)
    k.box('#e7e3d2',.5+.0085,top+.058,-.13+.0235,.044,.06,.003,0,.35)
    k.box('#d9bd45',.47,top+.016,.11,.11,.03,.07,0,-.25)
    k.box('#4d7d4c',.47,top+.035,.11,.11,.008,.07,0,-.25)
    // On the verge, a step back from the water. The grass lies 10 cm under the river.
    return k.bake('kitchen sink',w,-4.6,6.3,.93,-.1)
  },
  // A hall of coats. What hangs by anybody's front door: a board of five
  // hooks at head height with a coat on every one but one, and under that
  // one a pair of canvas shoes, heels to the wall that is not there.
  wardrobe(w){
    const k=new Kit(),pine='#b38c5b',iron='#252629',pitch=.48,at=(i:number)=>(i-2)*pitch,y=1.7,empty=3
    k.slab(pine,[[-1.1,-.06],[1.1,-.06],[1.1,.06],[-1.1,.06]],.024,0,y,.012,0,0,0,.006)
    for(let i=0;i<5;i++){
      // A double hook on a back plate: the long arm for a coat, the short one over it for a hat.
      const x=at(i)
      k.box(iron,x,y,.027,.03,.09,.006)
      k.tube(iron,[[x,y-.025,.028],[x,y-.055,.07],[x,y-.04,.11],[x,y+.005,.125]],.0075,6,4)
      k.ball(iron,x,y+.012,.126,.013,.013,.013,6)
      k.rod(iron,[x,y+.02,.028],[x,y+.058,.07],.0075,4);k.ball(iron,x,y+.062,.074,.013,.013,.013,6)
    }
    // A wool overcoat with its scarf, a quilted jacket, a parka with the hood up over its own collar; then the empty hook; then a waterproof.
    const top=y-.03
    coat(k,'#55585e','#484b50',at(0),top,1.06,.36,.12,1.3)
    for(const s of [-1,1])k.box('#b8923f',at(0)+s*.05,top-.36-.04*s,.152,.08,.66+.08*s,.014,0,0,s*.03)
    puffer(k,'#3b4f78','#2a3a5c',at(1),top,.74,.38,.17,2.6)
    coat(k,'#66694a','#57593f',at(2),top,.9,.37,.14,4.1)
    k.ball('#66694a',at(2),top-.13,.14,.135,.11,.05,8)
    coat(k,'#8e3f35','#793329',at(4),top,.8,.36,.11,7.7,.56)
    trainer(k,at(empty)-.075,.2,-pi/2+.07,'#3d4658')
    trainer(k,at(empty)+.07,.215,-pi/2-.1,'#3d4658')
    // Across the end of the west rail, between the last gown and the first standing robe, turned to
    // whoever comes down the aisle. The floor there carries a painted shadow 2 cm proud of it.
    return k.bake('coat hooks',w,-2.6,-2.7,.35,w.floor(-2.6,-2.7)+.022)
  }
}
