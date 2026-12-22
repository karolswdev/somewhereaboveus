import * as T from 'three'

// What the cord is drawn with: one silver filament. A ribbon turned to the lens carries it (thread.ts says where the
// cord lies, drape.ts how it hangs); across that ribbon there is one thin core of light, two pixels or less however
// near or far, and around it a breath of its own glow. Nothing is laid on the floor under it, and it is never two.

/** The most points the ribbon is rebuilt from. */
export const most=520

const cordVertex=/* glsl */`
attribute vec3 prev,next,mark,info;
uniform float view,tm,heft;
varying vec3 lay;varying vec2 rec;varying vec2 ndc;
void main(){
  float d=mark.y,hang=mark.z,key=info.x,pin=info.z;
  vec3 p=position,t=next-prev;
  float hl=length(t.xz);
  vec3 n=hl>1e-5?vec3(-t.z,0.,t.x)/hl:vec3(1.,0.,0.);
  // Alive while it lies still: a slow drift keyed to where it lies along the walk, not to where the visitor is, so
  // walking drags no wave along it. A centimetre or two where it hangs, a few millimetres on the floor, none at the
  // hip or where the arch holds it.
  float env=smoothstep(.12,.6,d)*pin;
  float lat=.6*sin(key*1.26-tm*.9)+.4*sin(key*1.9+tm*.7+1.7);
  float amp=mix(.003,.008+.01*(.5+.5*sin(key*.37+tm*.31)),hang);
  p+=n*lat*amp*env;
  p.y+=.007*hang*env*sin(key*.95-tm*1.1+.4);
  vec4 c=modelViewMatrix*vec4(p,1.);
  vec3 side=cross((modelViewMatrix*vec4(t,0.)).xyz,c.xyz);
  float l=length(side);
  // A pixel at this depth, in metres, in whatever picture is being drawn.
  float pixel=max(1e-6,-c.z*2./(projectionMatrix[1][1]*view));
  // The thread itself: 0.6 mm across its half at the hip, a millimetre a step and a half on, under half a millimetre
  // far off. On screen its core is never thinner than 1.4 pixels (thinner crawls on tape) nor wider than 2.2.
  float phys=(d<1.5?mix(.0006,.001,d/1.5):mix(.001,.00045,smoothstep(1.5,12.,d)))*(1.+.3*heft);
  lay=vec3(mark.x,d,clamp(2.*phys/pixel,1.4,2.2));
  rec=info.xy;
  // The ribbon is five pixels across: the core and its halo.
  c.xyz+=(l>1e-7?side/l:vec3(1.,0.,0.))*2.5*pixel*mark.x;
  gl_Position=projectionMatrix*c;
  ndc=gl_Position.xy/max(1e-6,gl_Position.w);
}`
const cordFragment=/* glsl */`
uniform float tm,glow,span,pace,drain,held,wisp,loopEnd;uniform vec2 haze,kick;uniform vec3 hue;
varying vec3 lay;varying vec2 rec;varying vec2 ndc;
// Something comes up the cord from below, slowly, toward whoever it is tied to: a soft front with a long wake,
// every eleven metres.
float bead(float s){float f=fract((s-tm*pace)/11.),f2=f*f;return f2*f2*f*(1.-smoothstep(.94,1.,f));}
float air(){return 1.-.9*smoothstep(haze.x,haze.y,1./gl_FragCoord.w);}
void main(){
  float v=lay.x,d=lay.y,sig=lay.z/(2.355*2.5),key=rec.x,far=span-d;
  float core=exp(-.5*(v/sig)*(v/sig)),halo=(1.-v*v)*(1.-v*v);
  // It comes out of the body over its first 0.6 m, dims along the walk, and is gone by 36 m; it leaves through the
  // arch without its end showing. Let go, the light runs out of it from the body's end toward the arch. Held up in
  // somebody's hands it is lit right up to them (over 4 cm), and the loop hanging from them (0.75 m of the chain, as
  // much of the cord as that is now: loopEnd) is 45% brighter.
  float on=step(0.,drain),rush=on*exp(-max(0.,d-drain)/(1.+.06*span));
  float lit=smoothstep(0.,mix(.6,.04,held),d)*(1.+.45*held*(1.-smoothstep(loopEnd-.05,loopEnd+.05,d)))*exp(-.06*d)*(1.-smoothstep(22.,36.,d))*smoothstep(0.,1.25,far)*mix(1.,smoothstep(drain-.8,drain,d),on);
  // A broad shimmer, barely there, coming in from the far end; the beads; and on the first pulse of the night one
  // bright bead that runs from the body all the way to the arch.
  float sh=1.+.08*sin((key-tm*.65)*1.05),b=bead(key),age=tm-kick.x;
  float q=(d-age*kick.y*.5)/.9,k=kick.x>-1e3&&age>=0.&&age<2.4?exp(-q*q)*(1.-smoothstep(1.9,2.4,age)):0.;
  float fog=air(),seen=lit*rec.y*fog;
  // Swung out from the hip into the edge of the picture: a glimpse there, at about 15% of its light, never a line.
  float edge=smoothstep(.78,.98,max(abs(ndc.x),abs(ndc.y)));
  seen*=mix(1.,.15,wisp*edge*(1.-smoothstep(1.4,1.9,d)));
  float lum=seen*glow*sh*(1.+1.4*b+4.5*k+2.2*rush);
  // Premultiplied: the core covers what is behind it (a bright floor is not bleached by it), the halo only adds.
  vec3 rgb=hue*(core*lum+halo*.06*lum*(1.+3.*b+9.*k));
  gl_FragColor=vec4(rgb,.6*core*min(1.,seen));
}`

/** The ribbon and what it is lit by. Thread fills the arrays and calls `show`. */
export class Strand{
  readonly cord:T.Mesh
  /** Each point twice, once per edge; one point extra at either end for the way the ribbon leaves. */
  readonly line=new Float32Array((most+2)*6)
  /** Per edge: side, metres along the cord from the body, and how far off the floor it hangs (0..1). */
  readonly mark=new Float32Array(most*6)
  /** Per edge: where along the walk it lies (metres from the tail, never changing), how much of it is still lit
   * (a loop being let go fades), and 0 where it is pinned (in the arch) or 1. */
  readonly info=new Float32Array(most*6)
  readonly u={tm:{value:0},view:{value:720},heft:{value:0},glow:{value:1},span:{value:1},pace:{value:1},drain:{value:-1},held:{value:0},wisp:{value:0},loopEnd:{value:.75},
    haze:{value:new T.Vector2(60,300)},kick:{value:new T.Vector2(-1e4,1)},hue:{value:new T.Color(1.15,1.24,1.38)}}
  constructor(){
    const index=[]
    for(let i=0;i<most;i++){this.mark[i*6]=-1;this.mark[i*6+3]=1}
    for(let i=0;i<most-1;i++)index.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2)
    const g=new T.BufferGeometry()
    g.setAttribute('prev',new T.BufferAttribute(this.line.subarray(0,most*6),3))
    g.setAttribute('position',new T.BufferAttribute(this.line.subarray(6,most*6+6),3))
    g.setAttribute('next',new T.BufferAttribute(this.line.subarray(12),3))
    g.setAttribute('mark',new T.BufferAttribute(this.mark,3))
    g.setAttribute('info',new T.BufferAttribute(this.info,3))
    for(const a of Object.values(g.attributes))(a as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
    g.setIndex(index)
    // One cord for the whole night: a room being torn down must not take it along.
    g.userData.shared=true
    this.cord=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
      blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:this.u,vertexShader:cordVertex,fragmentShader:cordFragment}))
    this.cord.name='Cord'
    this.cord.renderOrder=2
    this.cord.frustumCulled=false;this.cord.visible=false
    // It is tied to below: whatever is laid over the room leaves it as it is (the mark relief.ts looks for).
    this.cord.userData.plain=true
    // Drawn only by the visitor's own eye (thread.ts turns that layer on): the mirror floors and the water see the
    // room without it.
    this.cord.layers.set(2)
    this.cord.onBeforeRender=r=>{this.u.view.value=r.getRenderTarget()?.height??r.domElement.height}
  }
  /** `count` points have been written. */
  show(count:number){
    const g=this.cord.geometry
    for(const attribute of Object.values(g.attributes))attribute.needsUpdate=true
    g.setDrawRange(0,Math.max(0,count-1)*6)
  }
}
