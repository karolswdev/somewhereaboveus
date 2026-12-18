import * as T from 'three'
import type {World,Pt} from '../world'

const {smoothstep,clamp}=T.MathUtils
const {sin,cos,PI}=Math
const up=new T.Vector3(0,1,0)
const radius=1.53
const angle=1.41
const orange=/*glsl*/`
varying vec3 P,N;
varying vec2 coord;
uniform float edge;
void main(){
  vec3 n=normalize(N), eye=normalize(cameraPosition-P);
  if(dot(n,eye)<0.)n=-n;
  vec3 r=reflect(-eye,n);
  float rim=pow(1.-max(0.,dot(eye,n)),3.);
  vec3 sun=normalize(vec3(-.57,.82,.16));
  float bend=.5+.5*dot(n,sun);
  vec3 lacquer=mix(vec3(.17,.015,.006),vec3(1.09,.176,.007),bend);
  lacquer=mix(lacquer,vec3(1.34,.64,.04),edge);
  vec3 probe=P+12.*r;
  float neon=sin(probe.x*.53+probe.z*.36)+.18*sin(probe.z*2.);
  float light=pow(abs(neon)*.843,42.)*.52;
  float glint=pow(max(0.,dot(r,sun)),80.);
  vec3 glaze=mix(vec3(.26,.061,.118),vec3(.113,.091,.405),smoothstep(.0,.44,r.y));
  glaze+=vec3(.96,.75,.91)*light+vec3(1.4,.95,.6)*glint;
  float panel=abs(fract(coord.x/4.7)-.5);
  lacquer*=.85+.15*smoothstep(0.,.0028,panel);
  vec3 c=lacquer+glaze*(.17+.86*rim);
  gl_FragColor=vec4(mix(c,vec3(.18,.091,.21),smoothstep(34.,105.,length(cameraPosition-P))),1.);
}`

function enamel(edge:number){
  return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{edge:{value:edge}},fragmentShader:orange,
    vertexShader:`varying vec3 P,N;varying vec2 coord;
    void main(){P=position;N=normal;coord=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`})
}

// Average both sides of each sample so banking stays in sync at any frame
// rate. Reflect around the endpoints to preserve the crest and landing.
function cameraRail(samples:T.Vector3[],sigma:number){
  const n=samples.length-1
  const weights=Array.from({length:Math.ceil(sigma*4)},(_,i)=>Math.exp(-.5*((i+1)/sigma)**2))
  const scale=1/(1+2*weights.reduce((sum,w)=>sum+w,0))
  const points=samples.map((v,i)=>{
    const point=v.clone()
    for(let k=1;k<=weights.length;k++){
      const weight=weights[k-1]
      if(i<k)point.addScaledVector(samples[0],2*weight).addScaledVector(samples[k-i],-weight)
      else point.addScaledVector(samples[i-k],weight)
      if(i+k>n)point.addScaledVector(samples[n],2*weight).addScaledVector(samples[2*n-i-k],-weight)
      else point.addScaledVector(samples[i+k],weight)
    }
    return point.multiplyScalar(scale)
  })
  return new T.CatmullRomCurve3(points,false,'catmullrom')
}

export class SkyChute {
  private eye:T.CatmullRomCurve3
  private attitude:T.CatmullRomCurve3
  private angles=new T.Vector3()
  readonly line:T.CatmullRomCurve3
  readonly length:number
  private facing=new T.Quaternion()
  private from=new T.Vector3()
  private entrySpeed=0
  private at=0
  private clock=0
  speed=0
  distance=0
  constructor(private w:World){
    const points:Pt[]=[[0,40,14],[0,39.87,11.86],[0,38.82,10.06],[.09,36.63,8.81],[.56,31,7.23],
      [.64,25,5.67],[.08,19.5,3.54],[-.44,16.9,1.22]]
    for(let i=0;i<=28;i++){
      const a=i/28*2*PI
      points.push([8.5-9*cos(a),15.1-10.12*i/28,-2-9*sin(a)])
    }
    points.push([-1.61,4.14,-5.22],[-4.31,2.77,-9.63],[-4.6,1.43,-12.1],[-3.73,.54,-14.26],
      [-1.51,.138,-16.15],[0,.065,-18],[0,.056,-19.35])
    this.line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    this.line.arcLengthDivisions=1600
    this.length=this.line.getLength()
    const {eye,attitude}=this.cast()
    this.eye=eye
    this.attitude=attitude
  }
  // The same frame sweeps the shell, sets the bank and positions both lips.
  private frame(u:number){
    const line=this.line,p=line.getPointAt(u),d=line.getTangentAt(u)
    const a=line.getTangentAt(Math.max(0,u-.022)),b=line.getTangentAt(Math.min(1,u+.022))
    const turn=a.cross(b).y
    const bank=clamp(turn*.81,-.42,.42)*smoothstep(u,.025,.13)*(1-smoothstep(u,.89,.99))
    const right=d.clone().cross(up).normalize().applyAxisAngle(d,-bank)
    const normal=right.clone().cross(d)
    return {p,d,right,normal,bank}
  }
  private cast(){
    const coords=[],uv=[],faces=[],left=[],rightLip=[]
    const n=530,k=40
    const frames=Array.from({length:n+1},(_,i)=>this.frame(i/n))
    for(let i=0;i<=n;i++){
      const u=i/n,{p,right,normal}=frames[i]
      for(let j=0;j<=k;j++){
        const a=angle*(2*j/k-1)
        const q=p.clone().addScaledVector(right,radius*sin(a)).addScaledVector(normal,radius*(1-cos(a)))
        coords.push(...q.toArray());uv.push(u*this.length,a)
        if(j===0)left.push(q)
        if(j===k)rightLip.push(q)
        if(i*j){
          const h=i*(k+1)+j
          faces.push(h-k-2,h-k-1,h,h-k-2,h,h-1)
        }
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(faces);g.computeVertexNormals()
    const shell=this.w.mesh(g,enamel(0))
    shell.name='Vertigo enamel'
    const gilding=enamel(1)
    for(const rim of [left,rightLip]){
      const arc=new T.CatmullRomCurve3(rim)
      arc.arcLengthDivisions=1200
      this.w.mesh(new T.TubeGeometry(arc,n,.091,10),gilding)
    }

    // A tangent change at a spline join is magnified by the eye offset,
    // especially on the steep face. Filter the eye and gaze independently.
    const perMetre=n/this.length
    const eyes:T.Vector3[]=[],angles:T.Vector3[]=[]
    let yaw=0
    for(let i=0;i<=n;i++){
      const u=i/n,{p,normal,bank}=frames[i]
      const h=1.69+.66*smoothstep(u,.019,.106)*(1-smoothstep(u,.32,.54))-.076*smoothstep(u,.982,1)
      const eye=p.clone().addScaledVector(normal,h)
      eyes.push(eye)
      const ahead=frames[Math.min(n,i+Math.round(4.83*perMetre))]
      const d=ahead.p.clone().addScaledVector(ahead.normal,1.91).sub(eye).normalize()
      const end=smoothstep(u,.929,.995)
      const heading=Math.atan2(-d.x,-d.z)*(1-end)
      // Keep yaw continuous through the full turn, including the ±π seam.
      yaw=heading+2*PI*Math.round((yaw-heading)/(2*PI))
      const pitch=T.MathUtils.lerp(clamp(Math.asin(d.y)+.015,-1.34,.46),-.04,end)
      angles.push(new T.Vector3(pitch,yaw,bank*.91))
    }
    return {eye:cameraRail(eyes,1.05*perMetre),attitude:cameraRail(angles,1.95*perMetre)}
  }
  get crest(){
    const p=this.w.camera.position
    return this.w.altitude<.15&&Math.abs(p.y-41.67)<.33&&Math.abs(p.x)<1.33&&p.z>=13.86&&p.z<17.8
  }
  get mouth(){
    return this.crest&&this.w.camera.position.z<14.77&&Math.abs(this.w.camera.position.x)<1.14
  }
  get padDistance(){
    const p=this.w.camera.position
    return p.y<2.1?Math.hypot(p.x,p.z+23.2):Infinity
  }
  start(velocity?:T.Vector3){
    const r=this.w.rides
    r.active=true;r.progress=0
    this.from.copy(this.w.camera.position)
    this.entrySpeed=Math.max(0,-(velocity?.z??0))
    this.facing.copy(this.w.camera.quaternion)
    this.speed=this.distance=this.at=this.clock=0
  }
  advance(dt:number){
    const w=this.w,r=w.rides,c=w.camera
    this.clock+=dt
    r.progress=Math.min(1,this.clock/18)
    const t=r.progress
    // Integrate a smooth launch, accelerating on the face and shedding
    // velocity along the final return. The integral is 1 at the runout.
    const ramp=(x:number)=>x<=0?0:x>=1?x-.5:x*x*x*(1-.5*x)
    const u=clamp((.47*ramp(t/.47)-.27*ramp((t-.73)/.27))/.63,0,1)
    this.distance=u*this.length
    this.speed=(this.distance-this.at)/Math.max(dt,.00001)
    this.at=this.distance
    const seat=T.MathUtils.smootherstep(this.clock,0,1.95)
    const rise=smoothstep(t,.94,1)
    this.eye.getPoint(u,c.position)
    c.position.lerp(this.from,1-seat)
    // Carry forward momentum across the walk-on trigger without overshooting.
    if(seat<1&&this.entrySpeed>0){
      const gap=Math.max(.01,this.from.z-this.eye.points[0].z)
      c.position.z-=gap*(1-Math.exp(-this.entrySpeed*this.clock/gap))*(1-seat)
    }
    const a=this.attitude.getPoint(u,this.angles)
    c.rotation.set(a.x,a.y,a.z,'YXZ')
    c.quaternion.slerp(this.facing,1-seat)
    r.wind=clamp(this.speed/10,0,1)
    r.moisture=.31*smoothstep(u,.83,.94)*(1-rise)
    if(r.progress>=1){
      r.active=false;r.moisture=r.wind=0
    }
  }
}
