import * as T from 'three'

// What the cord is drawn with: a ribbon turned to the lens along the string
// (see thread.ts for where the string lies), and under it a second ribbon laid
// flat on the floor, which is the light the cord throws down.

/** The most points either ribbon is rebuilt from. */
export const most=520

const cordVertex=/* glsl */`
attribute vec3 prev,next,mark;
uniform float girth,view,hum;
varying vec4 lay;varying vec2 ply;
void main(){
  vec4 c=modelViewMatrix*vec4(position,1.);
  vec3 side=cross((modelViewMatrix*vec4(next-prev,0.)).xyz,c.xyz);
  float l=length(side);
  // Drawn tight it hums between the places it is held: still at each node, and
  // between them moving too fast to be seen as anything but the two ends of its swing.
  float swing=hum*mark.z*sin(mark.y*1.9)*(1.-.45*cos(mark.y*.53));
  // Close to the eye its glow draws in, and far off it never falls under five
  // pixels across: a thread thinner than that crawls on tape.
  float pixel=-c.z*2./(projectionMatrix[1][1]*view),w=max(min(girth,-c.z*.015),2.5*pixel)+abs(swing);
  lay=vec4(mark.x,mark.y,w,w/pixel);
  ply=vec2(swing/w,mark.z);
  c.xyz+=(l>1e-7?side/l:vec3(1.,0.,0.))*w*mark.x;
  gl_Position=projectionMatrix*c;
}`
// Shared by both ribbons: s is metres from the far end, d metres from the body.
const light=/* glsl */`
uniform float tm,glow,span,pace,drain;uniform vec2 haze;
// Something comes up the cord from below, slowly, toward whoever it is tied to:
// a soft front with a long wake, every eleven metres.
float bead(float s){float f=fract((s-tm*pace)/11.);return pow(f,5.)*smoothstep(1.,.94,f);}
// It leaves through the arch, and leaves the body, without either end showing.
// Let go, the light runs out of it from the body's end toward the arch.
float lit(float s,out float rush){
  float d=span-s,on=step(0.,drain);
  rush=on*exp(-max(0.,d-drain)/(1.+.06*span));
  return smoothstep(0.,1.25,s)*smoothstep(0.,.16,d)*mix(1.,smoothstep(drain-.8,drain,d),on)*glow;
}
float air(){return 1.-.9*smoothstep(haze.x,haze.y,1./gl_FragCoord.w);}`
const cordFragment=/* glsl */`
uniform float girth,strand;uniform vec3 hue;
varying vec4 lay;varying vec2 ply;
${light}
void main(){
  float v=lay.x,s=lay.y,px=1./lay.w,fine=strand/lay.z,rush,on=lit(s,rush);
  // One bright strand, never under a pixel wide, in a soft sleeve of its own light.
  // Thinner than a pixel it dims; held close to the eye it is a thing with a surface, not a glare.
  float wide=max(fine,.8*px),dim=mix(1.,fine/wide,.68)*pow(min(1.,1.5*px/fine),.8);
  // From a hand's breadth away it is two strands laid round one another.
  float reach=abs(ply.x),now=ply.x*sin(tm*69.);
  float turn=s*44.,open=smoothstep(1.6,3.4,fine*lay.w)*(1.-smoothstep(.5,1.5,fwidth(turn)));
  float off=1.3*fine*sin(turn)*open,a1=(v-now-off)/wide,a2=(v-now+off)/wide,e1=(v-reach)/wide,e2=(v+reach)/wide;
  float core=.5*(exp(-.5*a1*a1)+exp(-.5*a2*a2))*dim;
  // Humming, it leaves the two ends of its swing faintly in the air, and a little of itself between.
  float ghost=(.1*(exp(-.5*e1*e1)+exp(-.5*e2*e2))+.03*smoothstep(reach,reach-wide,abs(v)))*smoothstep(0.,2.*wide,reach)*dim;
  float halo=exp(-v*v*3.4)*(1.-v*v);
  float grain=.5+.5*sin(s*9.1-tm*2.3)*sin(s*3.7+tm*.9),b=bead(s);
  float a=((core+ghost)*(.32+.14*grain+1.5*b+2.2*rush)+halo*(.035+.32*b+.5*rush))*on;
  gl_FragColor=vec4(hue,a*air());
}`
const poolVertex=/* glsl */`
attribute vec3 mark;
varying vec3 lay;
void main(){lay=mark;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const poolFragment=/* glsl */`
uniform vec3 hue;uniform float shine;
varying vec3 lay;
${light}
void main(){
  float v=lay.x,rush,on=lit(lay.y,rush);
  float a=exp(-v*v*3.8)*(1.-v*v)*lay.z*(.55+.8*bead(lay.y)+.7*rush)*on*shine;
  gl_FragColor=vec4(hue*vec3(.78,.9,1.),a*air());
}`

/** The two ribbons and what they are lit by. Thread fills the arrays and calls `show`. */
export class Strand{
  readonly cord:T.Mesh
  readonly pool:T.Mesh
  /** Each point twice, once per edge; one point extra at either end for the way the ribbon leaves. */
  readonly line=new Float32Array((most+2)*6)
  /** Per edge: side, metres from the far end, and how far off the floor it is (0..1). */
  readonly mark=new Float32Array(most*6)
  /** The light on the floor: its two edges, and per edge side, metres from the far end, brightness. */
  readonly bed=new Float32Array(most*6)
  readonly cast=new Float32Array(most*6)
  readonly u={tm:{value:0},view:{value:720},girth:{value:.03},strand:{value:.003},glow:{value:1},span:{value:1},pace:{value:1},
    drain:{value:-1},hum:{value:0},shine:{value:.4},haze:{value:new T.Vector2(60,300)},hue:{value:new T.Color(1.5,1.66,2)}}
  constructor(){
    const index=[]
    for(let i=0;i<most;i++){
      this.mark[i*6]=this.cast[i*6]=-1;this.mark[i*6+3]=this.cast[i*6+3]=1
    }
    for(let i=0;i<most-1;i++)index.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2)
    const g=new T.BufferGeometry(),b=new T.BufferGeometry()
    g.setAttribute('prev',new T.BufferAttribute(this.line.subarray(0,most*6),3))
    g.setAttribute('position',new T.BufferAttribute(this.line.subarray(6,most*6+6),3))
    g.setAttribute('next',new T.BufferAttribute(this.line.subarray(12),3))
    g.setAttribute('mark',new T.BufferAttribute(this.mark,3))
    b.setAttribute('position',new T.BufferAttribute(this.bed,3))
    b.setAttribute('mark',new T.BufferAttribute(this.cast,3))
    for(const geometry of [g,b]){
      for(const a of Object.values(geometry.attributes))(a as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
      geometry.setIndex(index)
      // One cord for the whole night: a room being torn down must not take it along.
      geometry.userData.shared=true
    }
    const base={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,polygonOffset:true,uniforms:this.u}
    this.cord=new T.Mesh(g,new T.ShaderMaterial({...base,polygonOffsetFactor:-2,polygonOffsetUnits:-2,vertexShader:cordVertex,fragmentShader:cordFragment}))
    this.pool=new T.Mesh(b,new T.ShaderMaterial({...base,polygonOffsetFactor:-3,polygonOffsetUnits:-3,vertexShader:poolVertex,fragmentShader:poolFragment}))
    this.cord.name='Cord';this.pool.name='Cord light'
    this.cord.renderOrder=2;this.pool.renderOrder=1
    for(const m of [this.cord,this.pool]){
      m.frustumCulled=false;m.visible=false
      // It is tied to below: whatever is laid over the room leaves it as it is (the mark relief.ts looks for).
      m.userData.plain=true
    }
    // The mirror floors draw it too, into a smaller picture.
    this.cord.onBeforeRender=r=>{this.u.view.value=r.getRenderTarget()?.height??r.domElement.height}
  }
  /** `count` points have been written. */
  show(count:number){
    for(const m of [this.cord,this.pool]){
      const g=m.geometry
      for(const attribute of Object.values(g.attributes))attribute.needsUpdate=true
      g.setDrawRange(0,Math.max(0,count-1)*6)
    }
  }
}
