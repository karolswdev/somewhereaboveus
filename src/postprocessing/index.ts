import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { FullScreenQuad,Pass } from 'three/addons/postprocessing/Pass.js'
import { Atmosphere, type Banks } from '../materials/fog'
import { pigmentMap } from '../materials/pigment'

export const stocks={
  '1970s Print':{amount:1,worn:0,grain:.32,bloom:.62,halation:.51,chroma:.86,lines:.08},
  'Worn VHS':{amount:1,worn:1,grain:.52,bloom:.69,halation:.72,chroma:1.55,lines:.73},
  'Clean Digital':{amount:0,worn:0,grain:0,bloom:.29,halation:0,chroma:0,lines:0}
}
export type Stock=keyof typeof stocks

const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const sample=/* glsl */`
varying vec2 v;
uniform sampler2D source;
uniform vec2 stepSize;
`
// Dual filter. Bright extraction happens per texel before downsampling so even
// subpixel highlights can expose the negative. Alpha carries red layer exposure.
const down=sample+/* glsl */`
uniform float cutoff;
vec4 tap(vec2 p){
  vec4 c=texture2D(source,p);
  if(cutoff<.5)return c;
  float peak=max(c.r,max(c.g,c.b));
  float hot=smoothstep(.35,1.10,peak);
  float radiance=dot(c.rgb,vec3(.36,.44,.2));
  return vec4(min(vec3(6.),c.rgb)*hot,min(3.,radiance)*smoothstep(.68,1.6,peak));
}
void main(){
  vec2 a=stepSize*.78,b=a*vec2(-1,1);
  gl_FragColor=(4.*tap(v)+tap(v+a)+tap(v-a)+tap(v+b)+tap(v-b))*.125;
}`
const up=sample+/* glsl */`
uniform sampler2D fine;
void main(){
  vec2 x=vec2(stepSize.x,0.),y=vec2(0.,stepSize.y);
  vec4 c=texture2D(source,v+2.*x)+texture2D(source,v-2.*x)+texture2D(source,v+2.*y)+texture2D(source,v-2.*y);
  c+=2.*(texture2D(source,v+x+y)+texture2D(source,v-x+y)+texture2D(source,v+x-y)+texture2D(source,v-x-y));
  gl_FragColor=mix(texture2D(fine,v),c/12.,vec4(.74,.74,.74,.84));
}`

// Optical scattering in linear scene light. Feed the transfer stage a
// display-referred image so chroma cannot drag unbounded HDR peaks across edges.
const develop=sample+/* glsl */`
uniform sampler2D halo,wide;
uniform float amount,bloom,halation,crossing,moisture,time,ascent,gild;
uniform sampler2D pigment;
uniform vec3 gain; uniform vec2 curve;
uniform sampler2D reel; uniform float expose,wound;
uniform sampler2D taped; uniform float through;
vec3 shoulder(vec3 x){
  vec3 shoulder=max(x-.42,vec3(0));
  return min(x,vec3(.42))+.58*shoulder/(shoulder+.58);
}
void main(){
  vec2 lens=v;
  float sheen=0.;
  if(moisture>.001){
    vec2 p=v*vec2(1.47,1.)+vec2(.0,time*.19);
    vec2 film=texture2D(pigment,p*.24,1.3).ra-.5;
    vec2 beads=texture2D(pigment,p*vec2(.83,.46)+film*.034,1.9).ra-.5;
    lens+=moisture*(film*.015+beads*.007);
    sheen=moisture*(.004+.024*smoothstep(-.05,.59,film.x+beads.y));
  }
  vec3 incident=max(texture2D(source,lens).rgb,vec3(0));
  vec4 diff=texture2D(halo,v);
  vec4 farfield=texture2D(wide,v);
  vec3 exposed=incident*mix(.78,.69,amount)*gain*gain;
  exposed*=mix(1.,curve.x,amount);
  vec3 scatter=diff.rgb*vec3(.87,.94,1.04)+farfield.rgb*.17;
  // Retain the emitter's hue at the centre, expose the red layer at its rim.
  float core=smoothstep(.56,1.56,max(incident.r,max(incident.g,incident.b)));
  float warm=(diff.a*.72+farfield.a*.48)*(1.-.81*core);
  exposed+=scatter*(bloom+crossing*.97)+warm*vec3(1.15,.42,.25)*halation*amount;
  exposed+=ascent*scatter*vec3(1.7,.94,1.56)+ascent*warm*vec3(.68,.35,.12);
  exposed+=sheen*vec3(.69,.85,1.1)+moisture*(scatter*.65+farfield.rgb*.47+warm*vec3(.6,.28,.19));
  // Silver Cord gilds the print past its stock: the lights warmer, the shadows left cool, more scatter.
  if(gild>0.)exposed=exposed*mix(vec3(1.),vec3(1.14,1.03,.84),gild*smoothstep(.02,.34,dot(exposed,vec3(.3,.5,.2))))+gild*(scatter*vec3(.55,.46,.34)+warm*vec3(1.15,.5,.25)*.7);
  // Silver Cord, rewinding: an earlier room of the night exposed over this one on the same stock. It is added
  // as light, a little gold, and draws away as it passes (wound, 0..1 through its time on the picture); the
  // room under it gives way by as much as the older one comes, so that what passes can be known for what it was.
  if(expose>0.){
    vec3 older=texture2D(reel,.5+(v-.5)*(.84+.12*wound)+vec2(.012*sin(time*.7),.006*cos(time*.5))).rgb;
    exposed=exposed*(1.-.82*expose*expose)+expose*older*vec3(1.13,1.,.83)*mix(.45+.9*dot(older,vec3(.3,.5,.2)),1.25,expose*expose);
  }
  vec3 color=shoulder(exposed);
  vec3 encoded=sRGBTransferOETF(vec4(color,1.)).rgb;
  // Silver Cord: the older recording under this one (cord/ghost.ts) comes through as signal, the way one tape
  // shows under another: where it stands it holds the dream back (alpha) and adds its own picture, the more
  // so where the dream is bright, or by day it would be lost; and the dye and the tape then take both alike.
  if(through>0.){
    vec4 old=texture2D(taped,v);
    float day=smoothstep(.15,.6,dot(encoded,vec3(.299,.587,.114)));
    encoded=encoded*(1.-min(old.a*(1.+.45*day),.92))+old.rgb*(1.+.22*day);
  }
  float y=dot(encoded,vec3(.299,.587,.114));
  vec3 dye=mix(vec3(y),encoded,1.09);
  dye*=mix(vec3(.92,.93,.97),vec3(1.06,1.,.96),smoothstep(.17,.91,y));
  dye+=vec3(.009,.005,.028)*(1.-smoothstep(.0,.38,y));
  dye+=curve.y-.019*(1.-smoothstep(.07,.55,y));
  dye=max(vec3(.016,.012,.036),dye);
  gl_FragColor=vec4(mix(encoded,dye,amount),1.);
}`
const transfer=sample+/* glsl */`
uniform sampler2D previous,pigment;
uniform float time,amount,worn,grain,chroma,lines,crossing,dissolve,ascent,echo,tear,torn,hiss;
uniform vec2 px,logical;
uniform float rewind,spool;
const vec3 Y=vec3(.299,.587,.114);
vec2 iq(vec3 c){
  return vec2(dot(c,vec3(.596,-.274,-.322)),dot(c,vec3(.211,-.523,.312)));
}
vec3 rgb(float y,vec2 c){
  return y+vec3(dot(c,vec2(.956,.621)),dot(c,vec2(-.272,-.647)),dot(c,vec2(-1.106,1.703)));
}
// Two fields of diffraction stars ride the upward light at different
// velocities. Clipping each footprint to its own cell prevents tiling seams.
float motes(vec2 p,float t){
  p.y-=t;
  vec2 id=floor(p);
  vec2 seed=fract(sin(vec2(dot(id,vec2(31.3,17.1)),dot(id,vec2(7.7,47.8))))*3542.);
  vec2 d=abs(fract(p)-.5+(seed-.5)*.51);
  float ray=min(d.x,d.y),dist=length(d);
  float sharp=exp(-19.*dist-193.*ray);
  return (sharp*4.+exp(-dist*36.)*.77)*smoothstep(.48,.97,seed.x)*(.62+.38*sin(t*4.+seed.y*42.));
}
float lineNoise(float row,float phase){
  return texture2D(pigment,vec2(row,phase)).g-.5;
}
// Silver Cord: one fleck of tape snow.
float fleck(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
void main(){
  vec2 p=v-.5;
  float radius=dot(p,p);
  float frame=floor(time*mix(24.,30.,worn));
  float head=worn*(1.-smoothstep(.009,.024,v.y));
  // Registration is fixed on the print. Only the worn tape wanders horizontally.
  // Physical-pixel bound including the head switch, independent of DPR.
  float drift=.218*sin(time*.42)+.132*sin(time*.69+v.y*2.7)+.062*sin(time*.34+v.y*12.);
  vec2 uv=v;
  uv.x+=px.x*(worn*drift+head*.035*sin(v.y*570.+time*.74));
  uv.x+=ascent*ascent*(.006*sin(v.y*19.+time*1.6)+.002*sin(v.y*46.-time*2.1));
  uv.x+=crossing*(.051*lineNoise(1.5*v.y,frame*.04)+.011*sin(v.y*92.+time*14.));
  // Silver Cord: the heads lose the track at one line, and the line climbs the frame once (tear is where it
  // has got to, torn how hard). At the line the picture is dragged sideways; under it, it is still settling.
  float flutter=0.,switching=0.;
  if(torn>0.){
    float d=v.y-tear,coarse=lineNoise(v.y*.55,time*2.3),fine=lineNoise(v.y*9.,time*13.);
    switching=exp(-d*d*1900.);
    float wake=step(d,0.)*exp(d*9.),shear=step(d,0.)*exp(d*34.);
    uv.x+=torn*(shear*(.035+.06*coarse)+switching*(.06*coarse+.02*fine)+wake*(.002+.016*coarse+.004*fine));
    // The level hunts for a moment where the track has just been found again.
    flutter=torn*(wake*(.1*sin(d*40.+time*47.)+.08*fine)-.1*step(0.,d)*exp(-d*26.));
  }
  // Silver Cord: the tape run backward with the picture up. Where the heads cross from one track to the next
  // there is a bar, straight-edged, that travels down the screen; the faster the tape, the more of them. Each
  // band between two bars was read on another pass of the heads, so it sits a little to one side of the next
  // and leans. Nothing else is done to the picture. Past 1 the tape has run out: the bars close over it.
  float bar=0.;
  if(rewind>0.){
    float wind=min(rewind,1.),bands=2.+2.*wind*wind,pass=v.y*bands+spool,lap=fract(pass);
    float wide=(.01+.012*wind)*bands+.5*max(0.,rewind-1.);
    bar=smoothstep(wide,wide*.6,min(lap,1.-lap));
    uv.x+=wind*(.012*(lap-.5)+.0035*sin(floor(pass)*2.4))+bar*wind*(.026+.004*lineNoise(v.y*31.,frame*.37));
    uv.y+=wind*.0014*sin(spool*11.);
  }
  vec3 c=texture2D(source,uv).rgb;
  if(amount>.001){
    vec2 l=logical*vec2(.65+radius*2.7,.49+radius*2.9);
    vec3 a=texture2D(source,uv-l).rgb, b=texture2D(source,uv+l).rgb;
    vec3 soft=.25*(a+b+texture2D(source,uv+l*vec2(-1,1)).rgb+texture2D(source,uv-l*vec2(-1,1)).rgb);
    c=mix(c,soft,.22+radius*.93+.12*worn);
    vec2 edge=p*radius*logical*(13.+worn*6.);
    c.r=mix(c.r,texture2D(source,uv+edge).r,.67);
    c.b=mix(c.b,texture2D(source,uv-edge).b,.67);
    vec2 dx=vec2(logical.x,0.);
    float y=dot(c,Y);
    float surround=dot(texture2D(source,uv-2.8*dx).rgb+texture2D(source,uv+2.8*dx).rgb,Y)*.5;
    y+=(y-surround)*(.103+.136*worn);
    vec2 signal=iq(c);
    // Asymmetric low pass over 10.3 or 18.6 CSS pixels with chroma lag.
    vec2 bleed=vec2(0);
    for(int i=0;i<9;i++){
      float k=float(i)-4.;
      float weight=5.-abs(k);
      vec2 s=iq(texture2D(source,uv-dx*(k*1.5+1.62)*chroma).rgb);
      bleed+=s*weight;
    }
    c=rgb(y,mix(signal,bleed/25.,min(.94,chroma*.73)));
    c*=1.-.38*smoothstep(.066,.55,radius);
    // Reduce virtual tracking frequency on short screens, below Nyquist.
    float rows=min(480.,.414/px.y);
    float phase=v.y*rows*6.2831853;
    c*=1.+lines*.104*(sin(phase)-.26);
    vec2 grainUV=v*vec2(720.*logical.y/logical.x,720.);
    vec2 seed=fract(frame*vec2(.7548777,.5698403));
    vec4 h=texture2D(pigment,mat2(.8,.6,-.6,.8)*grainUV/171.-seed.yx);
    vec4 g=texture2D(pigment,mat2(.91,-.415,.415,.91)*grainUV/90.+seed+.019*h.ra);
    float grit=(g.g-.5)*.76+(g.r-.5)*.4+(h.g-.5)*.39;
    float smoothArea=1.-smoothstep(.004,.04,abs(y-surround));
    float textureGain=1.-.39*(1.-worn)*smoothArea*smoothstep(.22,.62,y);
    c+=grit*grain*textureGain*(.163-.097*smoothstep(.36,1.,y))*mix(vec3(.78,.83,1.24),vec3(1.),smoothstep(.02,.4,y));
    c+=head*(grit*.16+.018+.047*sin(v.y*723.+sin(time*.8)));
    c+=worn*vec3(.86,.64,.59)*lineNoise(v.y*2.41,time*.07)*.018;
  }
  if(torn>0.){
    // The switching point itself: a few lines of the picture dragged out into streaks, drawn afresh each
    // field, some burnt in and some dropped out, in the film's own colour.
    vec2 field=fract(floor(time*30.)*vec2(.7548777,.5698403));
    float streak=texture2D(pigment,vec2(v.x*1.3,v.y*7.5)+field).g+.5*texture2D(pigment,vec2(v.x*4.1,v.y*23.)-field.yx).g-.25;
    c*=1.+flutter;
    c*=1.-torn*switching*.55*(1.-smoothstep(.36,.47,streak));
    c+=torn*switching*(.03+.7*smoothstep(.6,.74,streak))*vec3(1.,.93,.82);
  }
  // Silver Cord: nothing under the tape here. A breath of fine snow over the picture, which stays as it is,
  // let in behind the tear: short dashes drawn afresh each field, thicker in drifting bands.
  if(hiss>0.){
    float rows=min(480.,.414/px.y),field=floor(time*30.);
    vec2 g=vec2(v.x*rows*logical.y/logical.x/2.7,v.y*rows),cell=floor(g)+mod(field,61.)*vec2(37.,17.);
    float h=mix(fleck(cell),fleck(cell+vec2(1.,0.)),smoothstep(.15,.85,fract(g.x)));
    float drift=.55+.9*lineNoise(v.y*1.9,time*.37);
    float breath=hiss*(1.-smoothstep(tear-.06,tear+.015,v.y));
    c+=breath*(.075*h*h+.15*pow(h,6.)*drift+.13*pow(h,30.))*vec3(.96,.95,1.)*(1.-.45*smoothstep(.08,.56,radius));
  }
  if(dissolve>.0)c=mix(c,texture2D(previous,uv).rgb,dissolve);
  if(bar>0.){
    // Inside a bar the picture is still there, slipped sideways and thin, under fine dashes of snow thrown
    // along its lines and drawn afresh each field.
    float row=floor(v.y/logical.y*.5),f=frame*3.;
    float dash=fleck(vec2(floor(v.x*52.+fleck(vec2(row,f))*37.),row+f)),snow=smoothstep(.78,.97,dash);
    c=mix(c,mix(vec3(dot(c,Y)),c,.45)*.74+vec3(.82,.86,1.)*snow*.62,bar*min(1.,rewind*2.2));
  }
  if(rewind>1.)c*=1.-smoothstep(1.,2.,rewind);
  if(echo+ascent>.0001){
    // Re-expose a displaced positive at the edges of the original frame.
    vec2 shift=vec2(.036+.013*sin(.52*time),-.01+.021*cos(.34*time));
    vec3 second=texture2D(source,.5+p*(.93-.16*ascent)+shift).rgb;
    float rim=smoothstep(.026,.32,radius);
    float veil=texture2D(pigment,v*vec2(.41,.14)-vec2(.024,.043)*time).r;
    float strength=echo*.21+ascent*.44;
    c+=strength*rim*(1.-c)*(.36+.92*veil)*(second.bgr+vec3(.11,.047,.18));
    if(ascent>.0001){
      vec2 f=p*vec2(logical.y/logical.x,1.);
      float spark=motes(f*15.,time*1.76)+.78*motes(f*8.6+.38,time*1.47);
      float ribbons=sin(21.*p.x+sin(5.*p.y-time*.55)*1.8+time*.6+veil*3.);
      vec3 violet=vec3(.73,.41,.99),gold=vec3(1.,.79,.42);
      vec3 light=mix(violet,gold,.52+.36*ribbons);
      c+=ascent*(.12+rim)*light*(veil*.28+.16*ribbons+.09);
      c+=ascent*spark*(.12+.85*rim)*vec3(1.,.88,.75);
      float peak=pow(ascent,5.);
      c=mix(c,vec3(1.13,.97,.81),peak*(.23+.46*exp(-radius*9.)));
    }
  }
  gl_FragColor=vec4(mix(c,vec3(.92,.83,1.),crossing*crossing*.58),1.);
}`
const target=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:T.HalfFloatType,samples:0})
class PrintPass extends Pass{
  atmosphere=new Atmosphere()
  banks?:Banks
  constructor(private camera:T.PerspectiveCamera){super();this.preset('Worn VHS')}
  previous=target()
  freeze=false
  layers=[target(),target(),target(),target(),target()]
  returns=[target(),target(),target(),target()]
  developed=target()
  u={gain:{value:new T.Vector3(1,1,1)},curve:{value:new T.Vector2(1,0)},previous:{value:this.previous.texture},
    ascent:{value:0},echo:{value:0},moisture:{value:0},dissolve:{value:0},source:{value:null as T.Texture|null},stepSize:{value:new T.Vector2()},cutoff:{value:0},
    fine:{value:this.layers[0].texture},halo:{value:this.returns[0].texture},wide:{value:this.returns[2].texture},
    pigment:{value:pigmentMap},time:{value:0},amount:{value:1},worn:{value:0},bloom:{value:0},halation:{value:0},
    // Silver Cord's last passage (cord/passage.ts): the tape running back, and an earlier room exposed over this one.
    rewind:{value:0},spool:{value:0},expose:{value:0},wound:{value:0},reel:{value:null as T.Texture|null},
    // Silver Cord's pulse (cord/strip.ts, cord/ghost.ts): the older recording's plate, the tear climbing the frame, the hiss of a blank tape.
    taped:{value:null as T.Texture|null},through:{value:0},
    grain:{value:0},chroma:{value:0},lines:{value:0},crossing:{value:0},tear:{value:2},torn:{value:0},hiss:{value:0},gild:{value:0},px:{value:new T.Vector2()},logical:{value:new T.Vector2()}}
  preset(name:Stock){
    const settings=stocks[name]
    for(const k of Object.keys(settings) as (keyof typeof settings)[])this.u[k].value=settings[k]
  }
  screen(code:string){
    return new FullScreenQuad(new T.ShaderMaterial({vertexShader,fragmentShader:code,uniforms:this.u,depthTest:false,depthWrite:false}))
  }
  reduce=this.screen(down)
  expand=this.screen(up)
  develop=this.screen(develop)
  plate=this.screen(transfer)
  setSize(w:number,h:number){
    this.previous.setSize(w,h)
    this.developed.setSize(w,h)
    this.u.px.value.set(1/w,1/h)
    this.u.logical.value.set(1/innerWidth,1/innerHeight)
    for(const series of [this.layers,this.returns])
      series.forEach((t,i)=>t.setSize(Math.max(1,w>>(i+1)),Math.max(1,h>>(i+1))))
  }
  render(renderer:T.WebGLRenderer,_write:T.WebGLRenderTarget,read:T.WebGLRenderTarget){
    read=this.atmosphere.render(renderer,this.camera,this.banks,read,_write,this.u.time.value)
    let input=read
    const draw=(pass:FullScreenQuad,to:T.WebGLRenderTarget|null)=>{
      this.u.source.value=input.texture
      this.u.stepSize.value.set(1/input.width,1/input.height)
      renderer.setRenderTarget(to)
      pass.render(renderer)
      if(to)input=to
    }
    for(const t of this.layers){
      this.u.cutoff.value=Number(input===read)
      draw(this.reduce,t)
    }
    for(let i=this.returns.length-1;i>=0;i--){
      this.u.fine.value=this.layers[i].texture
      draw(this.expand,this.returns[i])
    }
    input=read
    draw(this.develop,this.developed)
    if(this.freeze){
      // Freeze the exposed image, not the weave, noise or tracking distortion.
      const last=this.previous
      this.previous=this.developed
      this.developed=last
      this.u.previous.value=this.previous.texture
      this.freeze=false
    }
    draw(this.plate,null)
  }
  dispose(){
    this.atmosphere.dispose()
    for(const t of [...this.layers,...this.returns,this.previous,this.developed])t.dispose()
    for(const quad of [this.plate,this.reduce,this.expand,this.develop]){quad.material.dispose();quad.dispose()}
  }
}
export function deck(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera){
  const size=renderer.getDrawingBufferSize(new T.Vector2())
  const rt=new T.WebGLRenderTarget(size.x,size.y,{type:T.HalfFloatType,samples:0,
    depthTexture:new T.DepthTexture(size.x,size.y,T.UnsignedIntType)})
  const composer=new EffectComposer(renderer,rt)
  const base=new RenderPass(new T.Scene(),camera)
  const film=new PrintPass(camera)
  composer.addPass(base);composer.addPass(film)
  return {composer,base,film}
}
