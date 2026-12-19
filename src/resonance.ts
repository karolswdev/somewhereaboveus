import * as T from 'three'
import type {World} from './world'

// A second skin follows each sounding surface, including apertures in the
// pyramids. It only enters the draw list while the note is decaying.
export class Resonance {
  origin=new T.Vector3()
  start=-100
  /** Swell of the last note, 0..1: a soft attack, then a long release. */
  readonly bloom={value:0}
  /** Origin and start time of the last note, for fields that answer it. */
  readonly wave={value:new T.Vector4(0,0,0,-100)}
  private ready=0
  private listeners:((origin:T.Vector3)=>void)[]=[]
  /** Lights that glow fuller while the last note sounds, then settle. */
  swell(gain:number,...lights:T.Material[]){
    const glows=(lights as T.MeshStandardMaterial[]).map(m=>({m,rest:m.emissiveIntensity}))
    this.w.tick(()=>{for(const {m,rest} of glows)m.emissiveIntensity=rest*(1+gain*this.bloom.value)})
  }
  /** Every lamp in the realm swells with the note. Call once the scene is built or not: lamps are gathered on the first frame. */
  lamps(gain:number){
    let all:{l:T.PointLight,rest:number}[]|undefined
    this.w.tick(()=>{
      if(!all){all=[];this.w.scene.traverse(o=>{const l=o as T.PointLight;if(l.isPointLight)all!.push({l,rest:l.intensity})})}
      for(const {l,rest} of all)l.intensity=rest*(1+gain*this.bloom.value)
    })
  }
  /** Let a room answer Dream Resonance in its own way. */
  heard(fn:(origin:T.Vector3)=>void){this.listeners.push(fn)}
  update(t:number){
    const age=t-this.start
    this.bloom.value=age<0||age>6.4?0:T.MathUtils.smoothstep(age,0,.7)*(1-T.MathUtils.smoothstep(age,1.5,6.4))
  }
  private voices:{position:T.Vector3,light:{value:number}}[]=[]
  constructor(private w:World){}
  sacred(x:number,y:number,z:number,faces:T.Mesh[]){
    const light={value:0},position=new T.Vector3(x,y,z)
    this.voices.push({position,light})
    const mat=new T.ShaderMaterial({
      uniforms:{light,swelling:{value:0}},transparent:true,depthWrite:false,polygonOffset:true,
      polygonOffsetFactor:-1,polygonOffsetUnits:-2,blending:T.AdditiveBlending,
      vertexShader:`varying vec3 n,v;void main(){
        n=normalMatrix*normal;
        vec4 p=modelViewMatrix*vec4(position,1.);
        v=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader:`uniform float light,swelling;varying vec3 n,v;void main(){
        float rim=1.-abs(dot(normalize(n),normalize(v)));
        gl_FragColor=vec4(vec3(.94,.56,.42)+vec3(.11,.23,.82)*rim,light*swelling*(.117+1.4*rim*rim));
      }`
    })
    for(const face of faces){
      const echo=this.w.mesh(face.geometry,mat)
      echo.position.copy(face.position);echo.quaternion.copy(face.quaternion);echo.scale.copy(face.scale)
      echo.visible=echo.castShadow=echo.receiveShadow=false
      this.w.tick(t=>{
        const u=(t-this.start-.45)/2.36
        echo.visible=light.value>0&&u>0&&u<1
        if(echo.visible)mat.uniforms.swelling.value=Math.sin(Math.PI*Math.sqrt(u))**2
        if(u>=1)light.value=0
      })
    }
  }
  send(){
    const w=this.w,now=performance.now()
    if(now<this.ready)return
    this.ready=now+1600
    this.start=w.u.tm.value
    this.origin.copy(w.camera.position)
    this.wave.value.set(this.origin.x,this.origin.y,this.origin.z,this.start)
    for(const fn of this.listeners)fn(this.origin)
    w.play('resonance',this.origin,1)
    w.wakes.uniforms.song.value.set(this.origin.x,this.origin.z,this.start,w.altitude<2?1:0)
    const voices=this.voices.map(v=>({...v,d:v.position.distanceTo(this.origin)}))
      .filter(v=>v.d<23).sort((a,b)=>a.d-b.d).slice(0,3)
    for(const v of this.voices)v.light.value=0
    for(const v of voices){
      v.light.value=1-.65*T.MathUtils.smoothstep(v.d,8,23)
      w.play('monolith',v.position,v.light.value/Math.sqrt(voices.length))
    }
  }
}
