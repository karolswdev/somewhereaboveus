import * as T from 'three'
import {pilgrim} from '../materials/drapery'
import type {World} from '../world'

// The prop, action and owner are also the vocabulary of the night register.
// Familiar people keep the same height, cloth and working insignia.
const dress={
  child:['#6d71c1',.73,'patch'],ivo:['#ee9d21',1.06,'keys'],kit:['#37935e',.82,'pencil'],
  clerk:['#a93f50',1,'cap'],queen:['#8e3f83',1,'crown'],worker:['#396ca4',1.03,'dial'],
  older:['#353e88',1.07,'patch'],ada:['#346cb0',1.02,'dial'],keeper:['#83b1c6',1.01,'cap'],
  surveyor:['#bd643e',1.09,'lens'],guest:['#ca8d76',.96,'scarf'],musician:['#704996',.99,'fork']
} as const
function part(name:string,role:keyof typeof dress,item:string,finish:string){
  return {name,role,item,finish}
}
export const cast:Record<string,ReturnType<typeof part>>={
  mall:part('The child','child','claim ticket','stamp the ticket'),
  emerge:part('Ivo','ivo','brass key','unlock the service hatch'),
  sanctum:part('Ivo','ivo','glass sprig','fit the missing red pane'),
  arcade:part('The pear carrier','guest','pear crate','open the Tuesday stall'),
  lobby:part('The attendant','clerk','ivory counters','check in the guests'),
  suite:part('The child','child','cassette','rewind the message'),
  wardrobe:part('The seamstress','worker','patched coat','return the coat'),
  procession:part('Kit','kit','score','finish the bar'),
  curtain:part('The understudy','queen','paper crown','sign off'),
  organ:part('The organist','musician','tuning fork','pass the note on'),
  cathedral:part('Ivo','ivo','red fuse','wire the red line'),
  ritual:part('Your older self','older','locker token','relieve the night shift'),
  pool:part('The child','child','whistle','call the swimmers in'),
  gallery:part('The projectionist','keeper','film strip','thread the projector'),
  valley:part('The last traveller','guest','bundled house','fill the gap in the street'),
  reservoir:part('The rain keeper','keeper','rain jar','send the parcel upstream'),
  citadel:part('The bowl carrier','worker','copper bowl','release the window'),
  bubbles:part('The child','child','kitchen chair','set a place at the table'),
  spores:part('The sorting clerk','clerk','town plan','unfold the streets'),
  desert:part('The surveyor','surveyor','ruler and string','tie off the survey line'),
  park:part('The ticket seller','clerk','railway ticket','punch the return fare'),
  gorge:part('Kit','kit','compass','cut another way out'),
  pyramids:part('The surveyor','surveyor','sight glass','mark the break in the ring'),
  forest:part('Ivo','ivo','blue screwdriver','take the service tool home'),
  temple:part('The electrician','worker','resistor','wire the daylight test'),
  canal:part('The night postman','keeper','paper boat','deliver the letter'),
  villa:part('The child','child','brass number','restore the address'),
  cloud:part('The street cleaner','worker','spring clip','wire the street supply'),
  spires:part('The lift keeper','clerk','five-face ticket','print the fifth face'),
  masks:part('The understudy','queen','singing mask','open the last mouth'),
  apex:part('Ada Vale','ada','other half','join the paper edges'),
  terrace:part('The gardener','guest','work boot','tie the two laces'),
  disc:part('Your older self','older','contact screw','close the circuit'),
  maze:part('The understudy','queen','microphone','make the last announcement')
}

export function painted(color:string,shine=.16,metalness=.28){
  return new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:shine,metalness,roughness:.43})
}
export function attach(parent:T.Object3D,geometry:T.BufferGeometry,material:T.Material,x:number,y:number,z:number){
  const piece=new T.Mesh(geometry,material)
  piece.position.set(x,y,z);parent.add(piece)
  return piece
}
export function block(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,a:number,b:number,c:number){
  return attach(parent,new T.BoxGeometry(a,b,c),m,x,y,z)
}
export function hoop(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number,t=.009){
  return attach(parent,new T.TorusGeometry(r,t,6,40),m,x,y,z)
}
export function performer(w:World,role:keyof typeof dress){
  const [tint,size,badge]=dress[role]
  const actor=pilgrim(w,tint,2.1,false,true)
  actor.scale.setScalar(size)
  const gold=painted('#f6b85f',.42,.65),paper=painted('#ffedbf',.4,.02)
  const trim=painted('#41243e',.2,.06)
  // Soft shoulders and the throat of the cowl are part of the cast garment.
  // Keep the collar below the morph range of the face.
  const insignia=new T.Group()
  actor.add(insignia)
  const collar=hoop(insignia,gold,0,1.37,.015,.227,.012)
  collar.scale.y=1.12;collar.rotation.x=1.36
  const chain=hoop(insignia,gold,0,1.37,.174,.205,.007)
  chain.scale.x=.73;chain.rotation.x=-.44
  if(badge==='crown'){
    const points:number[][]=[]
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12
      points.push([Math.cos(a),Math.sin(a)])
    }
    const verts:number[]=[]
    for(let i=0;i<24;i++){
      const at=(k:number,top:boolean)=>{
        const [x,z]=points[k%24],r=top?.242:.203
        return [r*x,top?1.982-.112*(k%2):1.763,r*z-.018]
      }
      verts.push(...at(i,false),...at(i+1,false),...at(i,true),...at(i,true),...at(i+1,false),...at(i+1,true))
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.computeVertexNormals()
    paper.side=T.DoubleSide;attach(actor,g,paper,0,0,0)
    hoop(actor,gold,0,1.78,-.018,.212).rotation.x=Math.PI/2
  }else if(badge==='patch'){
    const yellow=painted('#ffbc22',.48,.01)
    for(const side of [-1,1]){
      const patch=block(actor,yellow,side*.318,.998,.07,.155,.16,.135)
      patch.rotation.z=side*.16
      block(patch,trim,0,.052,.069,.112,.006,.003)
    }
  }else if(badge==='keys'){
    hoop(insignia,gold,0,1.108,.286,.087)
    for(const s of [-1,0,1]){
      const key=new T.Group()
      insignia.add(key);key.position.set(s*.05,1.066,.3);key.rotation.z=.24*s
      hoop(key,gold,0,0,0,.033)
      block(key,gold,0,-.106,0,.018,.16,.016)
      for(const h of [-.176,-.146])block(key,gold,.024,h,0,.042,.016,.018)
    }
  }else if(badge==='cap'){
    attach(actor,new T.CylinderGeometry(.207,.197,.134,24),trim,0,1.816,-.014)
    hoop(actor,gold,0,1.78,-.014,.201,.015).rotation.x=Math.PI/2
    block(actor,trim,0,1.77,.16,.29,.027,.169)
  }else if(badge==='scarf'){
    const fabric=painted('#7196ac',.22,.04)
    hoop(actor,fabric,0,1.356,0,.237,.065).rotation.x=1.43
    block(actor,fabric,.17,1.076,.233,.123,.57,.047).rotation.z=.15
  }else if(badge==='pencil'){
    const pencil=block(actor,gold,0,1.097,.272,.037,.39,.042)
    pencil.rotation.z=-.66
    attach(pencil,new T.ConeGeometry(.029,.083,6),paper,0,.227,0)
  }else if(badge==='fork'){
    for(const side of [-1,1])block(insignia,gold,.045*side,1.11,.282,.015,.17,.017)
    block(insignia,gold,0,1.03,.282,.103,.015,.019)
    block(insignia,gold,0,.97,.282,.016,.123,.017)
  }else{
    hoop(insignia,gold,0,1.068,.3,.088,.017)
    attach(insignia,new T.CircleGeometry(.078,24),paper,0,1.068,.302)
    block(insignia,trim,0,1.09,.309,.012,.082,.011).rotation.z=-.69
    if(badge==='lens')hoop(insignia,gold,0,1.068,.3,.121,.005)
  }
  if(role==='ada'){
    for(const s of [-1,1]){
      const sleeve=attach(actor,new T.CylinderGeometry(.095,.12,.44,16),paper,s*.321,1.08,.046)
      sleeve.rotation.z=s*.235
      hoop(sleeve,gold,0,-.18,0,.124).rotation.x=Math.PI/2
    }
  }
  return actor
}
