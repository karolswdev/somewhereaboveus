import * as T from 'three'
import type {RoomId} from '../script'
import type {World} from '../../world'
import {Kit,rounded,type P} from './kit'

// Leaks of the last rooms: a torch by a tent, a kerb and its drain, a packed
// suitcase, a telephone, a table laid for two. Each is modelled in metres
// about its own foot, +z toward whoever finds it, with the kit in kit.ts.
const {PI:pi,sin,cos}=Math
const up=new T.Vector3(0,1,0)

export const three:Partial<Record<RoomId,(w:World)=>T.Group>>={
  // Tents in the dark. A two-man ridge tent pitched across the slope, one
  // side of its door unzipped and tied back, nobody in it, and the torch
  // somebody put down to work the zip, still on.
  pyramids(w){
    const k=new Kit(),nylon='#b4672f',lining='#8a5a34',dark='#1d130c',zip='#cbc7ba',alloy='#8d9195',black='#1c1c1e'
    const L=1.05,W=.7,H=1.05
    for(const s of [-1,1]){
      k.sheet(nylon,[[s*W,0,L],[s*W,0,-L],[0,H,-L],[0,H,L]],s<0)
      k.sheet(dark,[[s*(W-.015),0,L-.01],[s*(W-.015),0,.01-L],[0,H-.02,.01-L],[0,H-.02,L-.01]],s>0)
      // An upright pole at each end, its guy line and the peg that holds it.
      k.rod(alloy,[0,0,s*(L+.025)],[0,H+.06,s*(L+.025)],.011)
      k.rod(zip,[0,H+.04,s*(L+.025)],[0,.02,s*(L+1)],.004,3)
      k.rod(alloy,[0,-.04,s*(L+.97)],[0,.1,s*(L+1.03)],.006,4)
      for(const t of [-1,1])k.rod(alloy,[s*(W+.01),-.03,t*(L-.06)],[s*(W+.09),.06,t*(L-.06)],.005,4)
    }
    k.rod('#8e4f22',[0,H+.003,-L],[0,H+.003,L],.012,4)
    k.sheet(nylon,[[-W,0,-L],[0,H,-L],[W,0,-L]])
    k.sheet(dark,[[.02-W,0,.01-L],[W-.02,0,.01-L],[0,H-.03,.01-L]])
    // A groundsheet, and an airbed that fills it from wall to wall.
    k.sheet('#1f2224',[[-W,.012,L+.04],[W,.012,L+.04],[W,.012,-L],[-W,.012,-L]])
    k.box('#374250',0,.08,-.06,1.16,.13,1.9)
    // The shut half of the door, the zip up its middle and along the sill.
    k.sheet(nylon,[[0,0,L],[W,0,L],[0,H,L]])
    k.box(zip,.012,H/2-.03,L+.003,.02,H-.1,.004)
    k.box(zip,W/2,.02,L+.003,W-.06,.018,.004)
    k.box(alloy,.012,H-.13,L+.008,.016,.03,.008)
    // The open half goes round its own seam and lies back along the wall.
    const seam=new T.Vector3(W,H,0).normalize(),free=new T.Vector3(W,0,0).applyAxisAngle(seam,-4.45)
    const a:P=[-W,0,L],b:P=[0,H,L],c:P=[free.x-W,free.y,free.z+L]
    k.sheet(lining,[a,b,c]);k.sheet(nylon,[a,c,b])
    k.rod(zip,b,c,.006,4);k.rod(zip,a,c,.006,4)
    // The torch lies before the shut half and shines across the doorway.
    const tx=.3,tz=L+.42,aim=-1.13
    k.at(tx,.031,tz,aim)
    k.cyl(black,0,0,.006,.0195,.012,12,.0195,pi/2)
    k.cyl('#c7a326',0,0,.07,.018,.116,12,.018,pi/2)
    k.cyl(black,0,0,.147,.019,.04,12,.03,pi/2)
    k.cyl(black,0,0,.174,.031,.014,12,.031,pi/2)
    k.cyl('#ece7cf',0,0,.182,.026,.003,12,.026,pi/2)
    k.box('#7d2a22',0,.019,.085,.011,.006,.024)
    // Pitched between the prints and the big pine, clear of both.
    const x=3.55,z=12.3
    return k.bake('torch and tent',w,x,z,-.15,w.floor(x,z),true)
  },
  // A street after rain. Five kerbstones and their flags along the foot of
  // a house, the gutter going under, the gully the rain was meant for, the
  // double yellows and somebody's wheelie bin.
  // Modelled with x along the kerb and y from the waterline, which is where
  // the street is: the canal's bed lies 23 cm under it.
  canal(w){
    const k=new Kit(),iron='#3d3129',tar='#3f4144',a=2.2875,b=2.7,near=.0625,lip=.62,far=1.02,top=.012,deep=-.14
    // A half-battered kerb in section: the face leans back to the top edge.
    const kerb=new T.Shape([[near,-.25],[near,.085],[.035,.115],[-near,.115],[-near,-.25]].map(([z,y])=>new T.Vector2(z,y)))
    ;['#b6b3a9','#aca99f','#bdbab0','#b1aea4','#b8b5ab'].forEach((c,i)=>k.add(c,new T.ExtrudeGeometry(kerb,{depth:.89,bevelEnabled:false})
      .translate(0,0,-.445),(i-2)*.915,.003*(i%2),0,0,-pi/2))
    for(let i=0;i<7;i++)k.box(i%2?'#9c9d98':'#939490',(i-3)*.6536,-.045,-.3625,.628,.3,.6)
    k.box('#7f807b',0,-.1,.19,a*2,.232,.255)
    // The road stands a finger above the water at the kerb and slopes away under it.
    k.sheet(tar,[[-a,top,lip],[a,top,lip],[a,top,near],[-a,top,near]])
    k.sheet(tar,[[-b,deep,far],[b,deep,far],[a,top,lip],[-a,top,lip]])
    for(const s of [-1,1])k.sheet(tar,[[s*a,top,near],[s*a,top,lip],[s*b,deep,far],[s*b,deep,near]],s<0)
    // A cast-iron gully grating in its frame, bars square to the kerb.
    const gx=.55,gz=.26
    k.box('#080808',gx,.008,gz,.42,.02,.33)
    for(const s of [-1,1]){
      k.box(iron,gx,.012,gz+s*.17,.45,.026,.03)
      k.box(iron,gx+s*.21,.012,gz,.03,.026,.37)
    }
    for(let i=0;i<6;i++)k.box(iron,gx+(i-2.5)*.062,.012,gz,.024,.026,.31)
    // Double yellow lines, worn, broken where the gully is.
    for(const z of [.13,.23])for(const [from,to] of [[-a,gx-.26],[gx+.26,a]])k.box('#c2a030',(from+to)/2,top+.002,z+.34,to-from,.004,.05)
    // The bin, out for the morning: wheels and handle to the house.
    const bx=-1.25,bz=-.37,by=.105,grey='#a4abad',body=new T.BoxGeometry(.48,.9,.55),at=body.attributes.position
    for(let i=0;i<at.count;i++)if(at.getY(i)<0)at.setXYZ(i,at.getX(i)*.8,at.getY(i),at.getZ(i)*.8+.02)
    k.at(bx,by,bz,.12)
    k.add(grey,body,0,.48,0)
    k.box(grey,0,.925,0,.51,.04,.58)
    k.box('#35557a',0,.962,.012,.52,.035,.62)
    k.box('#35557a',0,.99,.005,.44,.024,.5)
    k.rod(grey,[-.2,.93,-.33],[.2,.93,-.33],.014,6)
    for(const s of [-1,1]){
      k.box(grey,s*.2,.93,-.31,.03,.03,.06)
      k.cyl('#1c1c1e',s*.2,.1,-.24,.1,.045,12,.1,0,pi/2)
    }
    k.box('#dcd8c8',.12,.74,.266,.11,.11,.004,-.045)
    k.at()
    return k.bake('kerb and drain',w,5.5425,8.5,-pi/2,-.06)
  },
  // A house rented one summer. Packed, and stood by the door the night
  // before, with the coat for the journey folded on top of it.
  villa(w){
    const k=new Kit(),shell='#47697a',rib='#557a8b',trim='#1c2023',alloy='#9a9da0',mac='#b89f6e'
    const W=.46,H=.66,D=.27,y0=.05,mid=y0+H/2,top=y0+H,f=D/2
    k.add(shell,new T.ExtrudeGeometry(rounded(W-.05,H-.05,.045),{depth:D-.05,bevelSize:.025,bevelThickness:.025,bevelSegments:3,curveSegments:5})
      .translate(0,0,.025-f),0,mid)
    k.add(trim,new T.ExtrudeGeometry(rounded(W+.005,H+.005,.072),{depth:.012,bevelEnabled:false,curveSegments:5}).translate(0,0,-.006),0,mid)
    for(let i=-2;i<=2;i++)for(const s of [-1,1])k.box(rib,i*.078,mid-.01,s*(f+.001),.03,.5,.008)
    for(const sx of [-1,1])for(const sz of [-1,1]){
      k.box(trim,sx*.17,y0-.004,sz*.085,.044,.03,.05)
      k.cyl(trim,sx*.17,.025,sz*.085,.025,.024,10,.025,0,pi/2)
    }
    k.box(trim,W/2+.007,mid,0,.014,.16,.03)
    // The handle drawn out, and the coat for the journey folded on the lid under it.
    for(const s of [-1,1])k.rod(alloy,[s*.09,top-.02,-.095],[s*.09,top+.39,-.095],.008)
    k.box(trim,0,top+.4,-.095,.22,.03,.036)
    const fold=(wide:number,h:number,d:number,x:number,y:number,z:number,yaw:number)=>k.add(mac,new T.ExtrudeGeometry(rounded(d-.02,h-.02,h/2-.011),
      {depth:wide-.02,bevelSize:.01,bevelThickness:.01,bevelSegments:2,curveSegments:4}).translate(0,0,.01-wide/2),x,y,z,0,yaw-pi/2)
    fold(.42,.06,.25,0,top+.03,.02,0)
    fold(.37,.05,.22,.012,top+.082,.012,.07)
    k.box('#8c7550',-.05,top+.112,.03,.2,.012,.1,0,.25)
    // What hangs over the front: one side of the coat with its buttons, a sleeve, the belt and its buckle.
    k.box(mac,.085,top-.11,f+.024,.2,.3,.022,-.04)
    for(let j=0;j<3;j++)k.cyl('#4b3f31',.15,top-.03-j*.085,f+.04,.011,.005,8,.011,pi/2)
    k.box(mac,-.15,top-.13,f+.03,.095,.34,.034,-.03,0,.05)
    k.box('#96815a',-.158,top-.285,f+.032,.1,.022,.038,-.03,0,.05)
    k.box('#96815a',.2,top-.2,f+.03,.034,.46,.006,0,0,-.03)
    k.box('#5b4a36',.207,top-.44,f+.034,.046,.04,.008,0,0,-.03)
    // The porch slab is drawn 2 cm under the height it is walked at.
    const x=4.32,z=-8.96
    return k.bake('suitcase',w,x,z,-.25,w.floor(x,z)-.02)
  },
  // The people they loved. A telephone table from a hall: the directory on
  // its shelf, a pad for messages, the receiver down, and the line trailing
  // off across the floor to no socket.
  masks(w){
    const k=new Kit(),teak='#6b4a33',umber='#553a28',ivory='#d5cbb1',bone='#c9bfa4',line='#bdb49c'
    k.box(teak,0,.728,0,.8,.026,.36)
    k.box(umber,0,.67,0,.72,.09,.3)
    k.box(teak,0,.67,.152,.36,.066,.006);k.ball('#a48b4e',0,.67,.163,.011)
    for(const sx of [-1,1])for(const sz of [-1,1])k.box(teak,sx*.355,.3575,sz*.14,.034,.715,.034)
    k.box(teak,0,.2,0,.7,.016,.27)
    k.at(.1,.208,0,.14)
    k.box('#e2dfd3',.003,.024,0,.206,.04,.271)
    for(const y of [.002,.046])k.box('#c6ab3c',0,y,0,.21,.004,.275)
    k.box('#c6ab3c',-.103,.024,0,.004,.048,.275)
    // The telephone: a wedge of a body, the keys on its slope, the handset across the cradle.
    k.at(-.13,.741,.01)
    const wedge=new T.Shape([[.1,.008],[.1,.03],[.035,.097],[-.06,.108],[-.1,.08],[-.1,.008]].map(([x,y])=>new T.Vector2(x,y)))
    k.add(ivory,new T.ExtrudeGeometry(wedge,{depth:.19,bevelSize:.006,bevelThickness:.006,bevelSegments:2}).translate(0,0,-.095),0,0,0,0,-pi/2)
    const tilt=.801,ny=cos(tilt),nz=sin(tilt),key=(c:string,dx:number,dv:number,wide:number,deep:number,out:number)=>
      k.box(c,dx,.07+out*ny+dv*nz,.074+out*nz-dv*ny,wide,.004,deep,tilt)
    key('#bfb69d',0,0,.08,.086,.002)
    for(let i=0;i<3;i++)for(let j=0;j<4;j++)key('#3a3832',(i-1)*.021,(j-1.5)*.018,.014,.011,.005)
    k.rod(bone,[-.09,.15,-.012],[.09,.15,-.012],.013,8)
    for(const sx of [-1,1]){
      k.cyl(bone,sx*.085,.127,-.012,.03,.038,12,.027)
      k.box(ivory,sx*.045,.114,-.012,.014,.02,.07)
    }
    // The curled lead from the mouthpiece, looped on the table top.
    const lead=new T.CatmullRomCurve3(([[-.1,.115,-.012],[-.135,.05,0],[-.17,.013,.05],[-.16,.013,.11],[-.125,.013,.09],[-.103,.022,.04]] as P[])
      .map(p=>new T.Vector3(...p))),coil:P[]=[]
    for(let j=0;j<=72;j++){
      const t=j/72,along=lead.getTangent(t),side=new T.Vector3().crossVectors(along,up).normalize(),a=t*56
      coil.push(lead.getPoint(t).addScaledVector(side,.008*cos(a)).addScaledVector(side.cross(along),.008*sin(a)).toArray())
    }
    k.tube(bone,coil,.0022,108,3)
    // The pad, its pencil, and the line: off the end of the table and away over the floor.
    k.at()
    k.box('#dedbd0',.22,.746,.04,.1,.008,.145,0,.15)
    k.rod('#c9a227',[.29,.746,-.03],[.315,.746,.12],.0035)
    k.tube(line,[[-.13,.76,-.1],[-.02,.746,-.14],[.2,.746,-.12],[.385,.748,-.06],[.425,.7,-.03],[.44,.4,0],[.46,.08,.04],[.52,.006,.14],
      [.68,.006,.3],[.74,.006,.52],[.62,.006,.72],[.5,.006,.9],[.56,.006,1.1]],.0035,64)
    k.box('#d8d2c0',.565,.008,1.115,.014,.012,.024,0,.3)
    return k.bake('telephone table',w,2.26,58.1,-pi/2)
  },
  // Breakfast. A kitchen table laid for two: a plate, a boiled egg in its
  // cup, a cup and saucer with the spoon on it, and nobody in either chair.
  terrace(w){
    const k=new Kit(),pine='#caa877',leg='#bb9a6a',china='#e5e2d9',steel='#a3a6a8'
    k.box(pine,0,.727,0,.74,.026,.74)
    for(const s of [-1,1]){
      for(const t of [-1,1])k.box(leg,s*.32,.357,t*.32,.05,.714,.05)
      k.box(leg,0,.67,s*.32,.59,.08,.022);k.box(leg,s*.32,.67,0,.022,.08,.59)
    }
    for(const s of [-1,1]){
      // A chair, facing the table; the far one was left a little out and askew.
      k.at(s*(s>0?.53:.6),0,s>0?0:.04,-s*pi/2+(s>0?0:.14))
      k.box(pine,0,.45,0,.4,.03,.4)
      for(const t of [-1,1]){
        k.box(leg,t*.17,.2175,.17,.035,.435,.035)
        k.box(leg,t*.17,.44,-.18,.035,.88,.035)
      }
      k.box(leg,0,.2,.17,.34,.025,.02)
      k.box(pine,0,.82,-.18,.34,.09,.02);k.box(pine,0,.64,-.18,.34,.045,.018)
      // The place: seen from the chair, the plate before it, egg to the left, cup to the right.
      k.at(0,.74,0,-s*pi/2)
      k.box('#5f7f86',0,.0015,-.2,.4,.003,.29)
      k.turn(china,-.02,.003,-.215,[[0,0],[.066,0],[.108,.013],[.108,.017],[.07,.006],[0,.006]],24)
      k.turn('#4f6f8f',-.15,.003,-.09,[[0,0],[.021,0],[.021,.004],[.009,.012],[.009,.02],[.023,.034],[.025,.05],[.021,.05],[.019,.036],[0,.03]],10)
      k.ball('#d3a77c',-.15,.059,-.09,.02,.027,.02)
      k.turn(china,.14,.003,-.1,[[0,0],[.034,0],[.071,.011],[.071,.014],[.036,.005],[0,.005]],18)
      k.turn(china,.14,.008,-.1,[[0,0],[.023,0],[.027,.008],[.038,.056],[.04,.06],[.036,.058],[.025,.01],[0,.008]],16)
      k.add(china,new T.TorusGeometry(.015,.0045,5,8,pi),.176,.04,-.1,0,0,-pi/2)
      k.box(steel,.145,.019,-.153,.085,.003,.007,0,.2)
      k.ball(steel,.098,.019,-.145,.014,.004,.01,6)
    }
    // The marble is drawn 8 mm under the height it is walked at.
    return k.bake('breakfast table',w,2.1,-5.35,.5,-.008)
  }
}
