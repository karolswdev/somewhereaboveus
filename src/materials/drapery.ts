import * as T from 'three'
import {casting} from './castings'
import {vert} from './surfaces'
import type {World} from '../world'

// One local wardrobe for the entire tour. Reconstruct the shape-key normals
// once so the download only carries position deltas for the six poses.
const {scene}=await casting('vestments')
const styles=new Map<string,T.BufferGeometry>()
for(const child of scene.children){
  if(!(child instanceof T.Mesh))continue
  const g:T.BufferGeometry=child.geometry
  const {position,normal}=g.attributes
  if(g.morphAttributes.position){
    g.morphAttributes.normal=g.morphAttributes.position.map(delta=>{
      const pose=new T.BufferGeometry().setIndex(g.index)
      const p=position.clone()
      for(let i=0;i<p.count;i++)p.setXYZ(i,position.getX(i)+delta.getX(i),position.getY(i)+delta.getY(i),position.getZ(i)+delta.getZ(i))
      pose.setAttribute('position',p)
      pose.computeVertexNormals()
      const n=pose.attributes.normal
      for(let i=0;i<n.count;i++)n.setXYZ(i,n.getX(i)-normal.getX(i),n.getY(i)-normal.getY(i),n.getZ(i)-normal.getZ(i))
      return n
    })
  }
  g.userData.morphNames=child.morphTargetDictionary
  g.name=child.name
  g.userData.shared=true
  styles.set(child.name,g)
}

export function vestment(w:World,style:string,tint:string,skin?:T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>){
  const hanging=style.startsWith('Gown')
  const template=w.mat(tint,hanging?'gown':'robe')
  // Each object has independent damping but shares the same compiled program.
  const cloth=template.clone()
  const motion=new T.Vector3(),visitor=w.presence
  cloth.customProgramCacheKey=template.customProgramCacheKey
  cloth.onBeforeCompile=(shader,renderer)=>{
    template.onBeforeCompile(shader,renderer)
    Object.assign(shader.uniforms,{
      clothMotion:{value:motion},playerPos:{value:visitor.position},playerVel:{value:visitor.velocity}
    })
  }
  cloth.vertexColors=true
  cloth.side=T.DoubleSide
  const geometry=skin?.geometry??styles.get(style)
  if(!geometry)throw new Error('Missing vestment '+style)
  const robe=skin??new T.Mesh(geometry,cloth)
  robe.material=cloth
  robe.userData.motion=motion
  if(geometry.userData.morphNames)robe.morphTargetDictionary={...geometry.userData.morphNames}
  if(hanging){
    let vx=0,vz=0
    w.tick((t,dt)=>{
      const x=robe.position.x-visitor.position.x,z=robe.position.z-visitor.position.z
      const contact=visitor.active?1-T.MathUtils.smoothstep(Math.hypot(x,z),.75,1.85):0
      const force=contact*(.42+.58*Math.min(1,visitor.speed*.45))
      const dx=robe.position.x-w.resonance.origin.x,dz=robe.position.z-w.resonance.origin.z
      const r=Math.hypot(dx,dz),age=t-w.resonance.start-r*.142
      if(age>=0&&age<.76&&r<9){
        const impulse=Math.sin(age*Math.PI/.76)*dt*6.4*(1-r/10)/Math.max(.4,r)
        vx+=dx*impulse;vz+=dz*impulse
      }
      const h=Math.min(.06,dt)
      vx+=((.235*x*force-motion.x)*36-5.3*vx)*h
      vz+=((.31*z*force-motion.z)*36-5.3*vz)*h
      motion.x+=vx*h;motion.z+=vz*h
    })
  }
  robe.castShadow=robe.receiveShadow=true
  return robe
}

const {sin,PI}=Math
// Stable roll independent of scene construction randomness. Returning to the
// same realm preserves the encounter even after the renderer unloads it.
function wakes(id:string,index:number){
  let h=16
  for(const c of id+'#'+index)h=Math.imul(h^c.charCodeAt(0),16777619)
  return (Math.imul(h^(h>>>16),0x7feb352d)>>>0)/4294967296<.05
}

function hoodEyes(w:World,actor:T.Group,m:T.MeshStandardMaterial,phase:number){
  const before=m.onBeforeCompile
  const iris=new T.Vector4()
  const color=new T.Color(['#b2f6ff','#d7bdff','#ffd394'][Math.floor(phase*3/6.29)])
  const period=8.9+2.49*sin(phase*4)
  const offset=.4+phase*.41
  actor.userData.eyes={period,offset,iris}
  // The lens is inscribed on the back of the cavity in rest coordinates.
  // Stride keys, bows, head tracking and actual rim occlusion all agree.
  m.customProgramCacheKey=()=>'robe-eyes'
  m.onBeforeCompile=(shader,r)=>{
    before(shader,r)
    Object.assign(shader.uniforms,{iris:{value:iris},spectral:{value:color}})
    shader.fragmentShader='uniform vec4 iris; uniform vec3 spectral;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 eye=vec2(abs(yarn.x-iris.x)-.0345,yarn.y-1.627-iris.y);
      eye.y-=eye.x*.125;
      float aa=max(.00013,length(fwidth(yarn.xy))*.5);
      if(yarn.z>.025&&yarn.z<.196&&yarn.y>1.49&&yarn.y<1.78&&iris.z>.001){
        float width=eye.x/.0135;
        float lid=.0067*iris.z*pow(max(1.-width*width,0.),.72);
        float core=(1.-smoothstep(lid-aa,lid+aa,abs(eye.y)))*min(1.,lid/aa);
        float bubble=exp(-dot(eye,eye)*2350.)*.12+exp(-dot(eye,eye)*492.)*.029;
        float spill=iris.z*bubble*exp(-abs(yarn.z-.076)*27.);
        outgoingLight+=spectral*iris.w*(core*(1.-smoothstep(.078,.084,yarn.z))+spill);
      }
      #include <opaque_fragment>`)
  }
  w.gaits.push(t=>{
    const blink=Math.abs(((t+offset)%period)-period*.5)
    const p=actor.position,visitor=w.presence
    const dx=visitor.position.x-p.x,dz=visitor.position.z-p.z,dy=visitor.position.y-p.y-1.63*actor.scale.x
    const near=visitor.active?1-T.MathUtils.smoothstep(Math.hypot(dx,dz,dy),.55,3.8):0
    const age=t-w.resonance.start-.08
    const echo=age>0&&age<1.8&&w.resonance.origin.distanceTo(p)<9?sin(PI*age/1.8)**2:0
    const look=Math.atan2(dx,dz)-actor.rotation.y
    iris.set(.0065*near*sin(look),.004*near*Math.tanh(dy*2),T.MathUtils.smoothstep(blink,.04,.235),4.6+.64*near+.92*echo)
  })
}

export function pilgrim(w:World,tint:string,phase:number,walking:boolean,eyes:boolean|null=false,rig?:T.Object3D){
  const group=new T.Group()
  const train=['gallery','curtain','valley','emerge'].includes(w.id)
  const skin=rig?.getObjectByProperty('isSkinnedMesh',true) as T.SkinnedMesh<T.BufferGeometry,T.MeshStandardMaterial>|undefined
  const robe=vestment(w,train?'Train':walking?'Stride':'Vigil',tint,skin)
  group.add(robe)
  if(rig)group.add(...rig.children)
  if(eyes||eyes!==null&&wakes(w.id,w.actors.length))hoodEyes(w,group,robe.material,phase)
  const contact=new T.Mesh(new T.PlaneGeometry(1.43,train?2.36:1.56),new T.ShaderMaterial({
    vertexShader:vert,transparent:true,depthWrite:false,
    fragmentShader:`varying vec2 v;void main(){float a=1.-smoothstep(.10,.48,length(v-.5));gl_FragColor=vec4(.002,.001,.005,a*.69);}`}))
  contact.rotation.x=-PI/2;contact.position.set(0,.044,train?-.26:-.1)
  group.add(contact)

  let prev=-1,x=0,z=0,cycle=phase,strength=0,welcome=0
  // Sample after every route (including the hillside) has positioned its actor.
  w.gaits.push(t=>{
    if(prev===t)return
    const dt=t-prev
    if(walking&&prev>=0&&dt>0&&dt<.25){
      // A figure carried by an escalator stands still on its step.
      const metres=group.userData.glide?0:Math.hypot(group.position.x-x,group.position.z-z)/group.scale.x
      cycle+=metres*(2*PI/1.12)
      strength=T.MathUtils.damp(strength,T.MathUtils.smoothstep(metres/dt,.025,.43),12,dt)
      const weights=robe.morphTargetInfluences!
      const k=cycle*3/PI,i=Math.floor(k),f=k-i
      // Uniform periodic cubic B-spline, continuous through the loop seam.
      weights.fill(0)
      weights[(i+5)%6]=strength*(1-f)**3/6
      weights[i%6]=strength*(4-6*f*f+3*f**3)/6
      weights[(i+1)%6]=strength*(1+3*f+3*f*f-3*f**3)/6
      weights[(i+2)%6]=strength*f**3/6
    }
    if(!walking){
      const visitor=w.presence,p=group.position
      const dx=visitor.position.x-p.x,dz=visitor.position.z-p.z
      const distance=Math.hypot(dx,dz,visitor.position.y-p.y-1.54)
      const direction=Math.atan2(dx,dz)-group.rotation.y
      // A glance over the shoulder fades out in the blind spot directly behind.
      const attention=visitor.active?(1-T.MathUtils.smoothstep(distance,.9,3.8))*(1-T.MathUtils.smoothstep(visitor.speed,3.6,5.8)):0
      const limit=w.id==='ritual'?.15:.345
      // A witness also turns toward whatever the room has just revealed.
      const called=group.userData.witness as {x:number,z:number,amount:number}|undefined
      const summons=called?called.amount*.5*Math.tanh(2.2*sin(Math.atan2(called.x-p.x,called.z-p.z)-group.rotation.y)):0
      const turn=attention*limit*Math.tanh(2.6*sin(direction))*(1-(called?.amount??0))+summons
      const motion=robe.userData.motion as T.Vector3
      const source=w.resonance.origin
      const r=Math.hypot(source.x-p.x,source.z-p.z,source.y-p.y-1.6)
      const age=t-w.resonance.start-.046*r
      const ease=T.MathUtils.clamp(dt,0,.06)
      welcome=T.MathUtils.damp(welcome,attention*w.attunement*(.115+.018*sin(.71*t+phase)),1.18,ease)
      motion.x=welcome+(r<9&&age>0&&age<1.46?.236*sin(PI*age/1.46)**2:0)
      motion.y=T.MathUtils.damp(motion.y,turn,1.4-.62*w.attunement,ease)
    }
    prev=t;x=group.position.x;z=group.position.z
    const breath=sin(t*1.57+phase)
    robe.rotation.set(.004*breath+.008*strength*sin(2*cycle),0,.006*breath)
    robe.scale.y=1+.0028*breath
  })
  return group
}
