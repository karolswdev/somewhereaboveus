import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {casting} from '../materials/castings'
import {pilgrim} from '../materials/drapery'
import type {World} from '../world'

const kit=await casting('night')

// The prop, action and owner are also the vocabulary of the night register.
// Familiar people keep the same height, cloth and embroidery.
const dress={
  child:['#617abe',.73],ivo:['#c38144',1.06],kit:['#459389',.82],
  clerk:['#692e4a',1],queen:['#8e3f83',1],worker:['#396ca4',1.03],
  older:['#353e88',1.07],ada:['#346cb0',1.02],keeper:['#83b1c6',1.01],
  surveyor:['#bd643e',1.09],guest:['#ca8d76',.96],musician:['#704996',.99]
} as const
function part(name:string,role:keyof typeof dress,item:string,finish:string){
  return {name,role,item,finish}
}
export const cast:Record<string,ReturnType<typeof part>>={
  mall:part('The child','child','claim ticket','stamp the ticket'),
  emerge:part('The key keeper','ivo','brass key','unlock the service hatch'),
  sanctum:part('The key keeper','ivo','glass sprig','fit the missing red pane'),
  arcade:part('The pear carrier','guest','pear crate','open the last stall'),
  lobby:part('The attendant','clerk','ivory counters','check in the guests'),
  suite:part('The child','child','cassette','rewind the message'),
  wardrobe:part('The seamstress','worker','patched coat','return the coat'),
  procession:part('The draughtsman','kit','score','finish the bar'),
  curtain:part('The understudy','queen','paper crown','sign off'),
  organ:part('The organist','musician','tuning fork','pass the note on'),
  cathedral:part('The key keeper','ivo','red fuse','wire the red line'),
  ritual:part('The figure in indigo','older','locker token','relieve the night shift'),
  pool:part('The child','child','whistle','call the swimmers in'),
  gallery:part('The projectionist','keeper','film strip','thread the projector'),
  valley:part('The last traveller','guest','bundled house','fill the gap in the street'),
  reservoir:part('The rain keeper','keeper','rain jar','send the parcel upstream'),
  citadel:part('The bowl carrier','worker','copper bowl','release the window'),
  bubbles:part('The child','child','kitchen chair','set a place at the table'),
  spores:part('The sorting clerk','clerk','town plan','unfold the streets'),
  desert:part('The surveyor','surveyor','ruler and string','tie off the survey line'),
  park:part('The ticket seller','clerk','railway ticket','punch the return fare'),
  gorge:part('The draughtsman','kit','compass','cut another way out'),
  pyramids:part('The surveyor','surveyor','sight glass','mark the break in the ring'),
  forest:part('The key keeper','ivo','blue screwdriver','take the service tool home'),
  temple:part('The electrician','worker','resistor','wire the daylight test'),
  canal:part('The night postman','keeper','paper boat','deliver the letter'),
  villa:part('The child','child','brass number','restore the address'),
  cloud:part('The street cleaner','worker','spring clip','wire the street supply'),
  spires:part('The lift keeper','clerk','five-face ticket','print the fifth face'),
  masks:part('The understudy','queen','singing mask','open the last mouth'),
  apex:part('The woman behind the glass','ada','other half','join the paper edges'),
  terrace:part('The gardener','guest','work boot','tie the two laces'),
  disc:part('The figure in indigo','older','contact screw','close the circuit'),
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
// The pattern lives in the garment's rest coordinates, so a moving fold
// takes the embroidery with it. No separate rigid pieces over a soft body.
export function performer(w:World,role:keyof typeof dress){
  const [tint,size]=dress[role]
  const child=role==='child'
  const cut=child?'Listener':'Mantle'
  const source=kit.scene.getObjectByName(cut)!
  const actor=pilgrim(w,tint,role.length*.45,false,null,clone(source.parent!))
  const width=child?1.11:role==='queen'?1.09:role==='older'||role==='ada'?.84:.96
  actor.scale.set(size*width,size,size)
  const robe=actor.children[0] as T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>
  robe.geometry.userData.shared=true
  const cloth=robe.material
  const tailor=cloth.onBeforeCompile
  const index=Object.keys(dress).indexOf(role)
  const ink=new T.Color(child?'#dceaff':role==='ada'?'#9ae3e8':role==='queen'?'#ffbaa0':'#fad59e')
  cloth.customProgramCacheKey=()=> 'night-silk'
  cloth.onBeforeCompile=(shader,renderer)=>{
    tailor(shader,renderer)
    Object.assign(shader.uniforms,{silk:{value:ink},weaveId:{value:index}})
    // Cut wider trains for the stage and the glass. Keep the dye in rest space.
    shader.vertexShader='uniform float weaveId;\n'+shader.vertexShader
      .replace('mat2 turn=','yaw+=clothMotion.z*(1.-smoothstep(.07,.82,position.y));mat2 turn=')
      .replace('#include <project_vertex>',`
      float train=(1.-smoothstep(.0,1.08,yarn.y))*step(3.5,weaveId)*step(weaveId,7.5);
      transformed.xz*=1.+.32*train;
      transformed.z-=.14*train;
      #include <project_vertex>
    `)
    shader.fragmentShader='uniform vec3 silk;uniform float weaveId;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float theta=atan(yarn.x,yarn.z+.00001);
      float y=yarn.y;
      float low=1.-smoothstep(.15,1.3,y);
      float hood=smoothstep(1.39,1.82,y);
      float child=1.-step(.5,weaveId);
      float scallop=.06*cos(theta*(4.+mod(weaveId,4.)));
      float border=y-.21-scallop;
      float tape=1.-smoothstep(.004,.012+fwidth(border),min(abs(border),abs(border-.04)));
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.3);
      float path=abs(theta);
      float scallops=mod(weaveId,4.);
      float arch=abs(fract(path*1.59+.5)-.5);
      float window=y-.39-.26*sqrt(max(0.,1.-4.*arch*arch));
      float ribbon=y-1.14-.21*cos(theta*2.)+.025*cos(theta*9.);
      float current=y-.62-.18*sin(3.*theta+weaveId);
      float seam=abs(path-.39-.07*cos(y*6.));
      float fold=scallops<.5?window:scallops<1.5?ribbon:scallops<2.5?current:seam;
      float gold=1.-smoothstep(.002,.006+fwidth(fold),abs(fold));
      float under=1.-smoothstep(.002,.004+fwidth(fold),abs(fold-.038));
      float threadLight=(gold+.66*under)*smoothstep(.12,.28,y)*(1.-smoothstep(1.23,1.45,y));
      float clasp=length(vec2(yarn.x,y-1.29));
      float stitch=1.-smoothstep(.003,.007+fwidth(clasp),abs(clasp-.056));
      float gems=(1.-smoothstep(.01,.05+fwidth(fold),abs(fold-.10)))*pow(max(cos(theta*30.),0.),8.);
      vec2 thread=vec2(theta*9.,y*10.)+weaveId;
      vec2 cell=fract(thread)-.5;
      float salt=fract(sin(dot(floor(thread),vec2(19.31,7.77)))*41723.);
      float stars=(1.-smoothstep(.009,.051+length(fwidth(thread)),length(cell)))*step(.76,salt)*child;
      float face=1.-smoothstep(.09,.16,length(vec2(yarn.x,(y-1.63)*.8)));
      float surface=smoothstep(.04,.26,vColor.r);
      outgoingLight*=vec3(1.-low*.56,1.-low*.48,1.-low*.24);
      outgoingLight+=silk*(edge*(.23+child*.21)+.16*hood+.1*low+tape*.29+stars*1.25+stitch*.44+threadLight*.55+gems*.64)*surface;
      outgoingLight*=1.-.88*face*step(.01,yarn.z);
      #include <opaque_fragment>
    `)
  }
  // The animation is sampled at 30 Hz by Blender. Each visitor owns a
  // skeleton, a clock and a socket at the centre of the moving cuff.
  const mixer=new T.AnimationMixer(actor)
  const clip=kit.animations.find(a=>a.name.startsWith(cut))!
  const animation=mixer.clipAction(clip)
  animation.play()
  const wrist=robe.skeleton.bones.find(b=>b.name.startsWith('Ticket'))!
  const neck=robe.skeleton.bones.find(b=>b.name.startsWith('Hood'))!
  let jewel:T.MeshStandardMaterial|undefined
  if(child||role==='ada'){
    // Both listeners wear the pair from the split disc. Blender exported
    // the hardware in rest space. Bring it into the hood's bone space.
    const phones=new T.Group()
    phones.name='Monitoring phones'
    const bind=robe.skeleton.boneInverses[robe.skeleton.bones.indexOf(neck)]
    const fit=new T.Matrix4().makeScale(child?1:.86,1,1)
    phones.matrix.multiplyMatrices(bind,fit)
    phones.matrixAutoUpdate=false
    const finishes={
      brass:painted('#f0b875',.39,.68),shell:painted('#713332',.14,.42),
      felt:painted('#24111d',.13,.04),ruby:painted('#ff6239',1.8,.24)
    }
    jewel=finishes.ruby
    for(const [part,dye] of Object.entries(finishes)){
      const mesh=kit.scene.getObjectByName('Monitor_'+part) as T.Mesh
      mesh.geometry.userData.shared=true
      attach(phones,mesh.geometry,dye,0,0,0)
    }
    neck.add(phones)
  }
  const q=new T.Quaternion(),tilt=new T.Euler(),authored=neck.quaternion.clone()
  let sampled=-1
  const pose=(frame:number,look=0,pitch=0)=>{
    // The head still follows the visitor when the body has settled.
    if(frame!==sampled){
      sampled=frame
      animation.time=Math.min(clip.duration-.001,Math.max(0,(frame-1)/30))
      neck.quaternion.copy(authored)
      mixer.update(0)
      authored.copy(neck.quaternion)
    }else neck.quaternion.copy(authored)
    neck.quaternion.multiply(q.setFromEuler(tilt.set(pitch,look,0)))
  }
  // The head finds the source first. A weighted train finishes the
  // turn last. Angle wrapping keeps a pass behind the actor continuous.
  const motion=robe.userData.motion as T.Vector3
  let velocity=0
  const face=(angle:number,dt:number)=>{
    const step=Math.min(dt,.06)
    const error=angle-actor.rotation.y
    const target=2.1*Math.tanh(2.2*Math.atan2(Math.sin(error),Math.cos(error)))
    velocity=T.MathUtils.damp(velocity,target,8,step)
    actor.rotation.y+=velocity*step
    motion.z=T.MathUtils.damp(motion.z,-.16*velocity,5,step)
  }
  return Object.assign(actor,{pose,wrist,face,jewel})
}
