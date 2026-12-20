import * as T from 'three'
import type {World} from '../world'
import type {Story} from '../story'

// Decimetres on the atrium plan and hundredths of a second since the
// preceding heel strike. Only the opening walk fits on the leader.
export type Print=[number,number,number]
export const limit=40
export const guide:Print[]=[[0,190,0],[-13,184,39],[-26,190,44],[-28,176,112],[-25,161,39],[-20,147,41]]
export function walk(steps:Print[]){return steps.length>=2?steps:guide}
export function beats(steps:Print[]){
  let time=0
  return steps.map(([,,gap],i)=>i?time+=gap/100:0)
}

// Draw the very same pencil line on the ticket, both counters and the insert.
export function sketch(c:CanvasRenderingContext2D,steps:Print[],x:number,y:number,width:number,height:number){
  const marks=walk(steps)
  const xs=marks.map(p=>p[0]),zs=marks.map(p=>p[1])
  const left=Math.min(...xs),top=Math.min(...zs)
  const dx=Math.max(16,Math.max(...xs)-left),dz=Math.max(16,Math.max(...zs)-top)
  const points=marks.map(([a,b])=>[x+width*(a-left)/dx,y+height*(b-top)/dz])
  c.save()
  c.lineCap=c.lineJoin='round'
  c.beginPath()
  for(const [a,b] of points)c.lineTo(a,b)
  c.lineWidth=3;c.stroke()
  for(const [i,[a,b]] of points.entries()){
    c.beginPath();c.arc(a,b,i===points.length-1?7:i?3:5,0,Math.PI*2);c.fill()
  }
  c.restore()
}

// The reflected walk and the two guiding trails share one instanced draw.
export function exposure(w:World,s:Story){
  const mall=w.id==='mall',disc=w.id==='disc'
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const born=new T.InstancedBufferAttribute(new Float32Array(64),1)
  const geom=new T.PlaneGeometry(1,1)
  geom.setAttribute('born',born)
  const clock={value:0},fade={value:0},ink={value:new T.Color('#ffcb72')}
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    uniforms:{clock,fade,ink},
    vertexShader:`
      attribute float born;
      uniform float clock;
      varying vec2 mark;
      varying float age;
      void main(){
        mark=uv*2.-1.;
        age=clock-born;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 mark;
      varying float age;
      uniform vec3 ink;
      uniform float fade;
      void main(){
        vec2 p=mark;
        float toe=length((p-vec2(.02+.034*sin(8.*p.y),.23))*vec2(1.85,1.));
        float heel=length((p+vec2(.02,.34))*vec2(1.45,1.));
        float d=min(toe-.32,heel-.185);
        float halo=exp(-6.*abs(d));
        float sole=(1.-smoothstep(-.02,.02,d))*(.29+.15*sin(p.y*59.));
        float rim=1.-smoothstep(.0,.021+fwidth(d),abs(d));
        float light=smoothstep(.0,.19,age)*(.78+2.*exp(-3.*max(0.,age)));
        gl_FragColor=vec4(ink,(sole+rim+.49*halo)*fade*light);
      }`
  })
  const mesh=new T.InstancedMesh(geom,mat,64)
  mesh.frustumCulled=false;mesh.visible=false
  mesh.name='The empty take'
  w.scene.add(mesh)
  let mode='',age=0,last=-1,delay=0
  let points:T.Vector3[]=[],times:number[]=[]
  const o=new T.Object3D()
  function set(next:string){
    mode=next;age=0;last=-1;fade.value=0
    const marks=walk(s.data.prints)
    const high=mode==='vault',ahead=mode==='ahead',home=mode==='desk'
    const size=high?1.49:mall?1.12:.88
    ink.value.set(high||disc?'#8edbff':ahead?'#ffe9b0':'#ffb84f')
    times=beats(marks)
    const duration=times.at(-1)!
    delay=ahead?.35:home?.18:.12
    if(ahead||home){
      const count=ahead?26:19
      const x=ahead?0:11.2,z=ahead?-32:-12.25
      points=Array.from({length:count},(_,i)=>{
        const u=(i+1)/count
        const bend=home?u*u*(3-2*u):0
        return new T.Vector3(x*bend+(ahead?1.28*Math.sin(u*6):0),.049,18+(z-18)*u)
      })
      times=points.map((_,i)=>i*(ahead?.29:.32))
    }else{
      const stretch=Math.min(1,(high?3.2:6.4)/Math.max(duration,.1))
      times=times.map(t=>t*stretch)
      points=marks.map(([x,z])=>high?new T.Vector3(x*.096,9.86,17+(z-190)*.44):
        new T.Vector3(x*.052,w.floor(x*.052,11+(z-190)*.18)+.115,11+(z-190)*.18))
    }
    mesh.count=points.length
    points.forEach((v,i)=>{
      const a=points[i-1]??points[0],b=points[i+1]??v
      const yaw=Math.atan2(a.x-b.x,a.z-b.z)
      const foot=(i%2?.13:-.13)*size
      o.position.copy(v);o.position.x+=foot*Math.cos(yaw);o.position.z-=foot*Math.sin(yaw)
      o.rotation.set(-Math.PI/2,yaw,0,'YXZ')
      o.scale.set(size*.89,size*1.1,1)
      o.updateMatrix()
      mesh.setMatrixAt(i,o.matrix);born.setX(i,times[i])
    })
    mesh.instanceMatrix.needsUpdate=born.needsUpdate=true
  }
  w.tick((_,dt)=>{
    const active=s.active&&!s.onDuty&&s.data.relay===-1
    const next=!active?'':mall?s.chapter==='cross'?'ahead':s.chapter==='home'?'vault':
      s.index===0&&s.page===0?'desk':'':disc&&s.index===32&&s.page===2?'disc':''
    if(!next){
      fade.value=Math.max(0,fade.value-dt*2)
      if(!fade.value||!active){mesh.visible=false;mode=''}
      return
    }
    if(next!==mode)set(next)
    mesh.visible=true
    age+=dt
    clock.value=reduced?100:age-delay
    fade.value=T.MathUtils.damp(fade.value,next==='ahead'?.64:1,3,dt)
    if(age-delay>=(times[last+1]??Infinity)){
      last++
      if(last<10||last%3===0)w.play('print',points[last],next==='ahead'?.65:.86)
    }
  })
}
