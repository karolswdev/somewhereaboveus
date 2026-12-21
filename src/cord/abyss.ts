import * as T from 'three'
import type {World} from '../world'
import {pigmentMap} from '../materials/pigment'

// THE DARK UNDER THE DISC. Free Explore's firmament stops at the horizon;
// in the story, at the edge, it has to go on down, because that is where the
// room is. Nothing of the dream's is touched: this only adds.

const {sin,cos,PI}=Math
const {smoothstep,lerp}=T.MathUtils

/** The firmament goes on down. Under the horizon there are stars too, fewer the deeper, and a little dust in the
 * first of the dark; round the room there is nothing at all. Both ride with the eye, like the sky they continue. */
export function abyss(w:World,toward:T.Vector3){
  let n=7919
  const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  const at:number[]=[],mark:number[]=[],d=new T.Vector3()
  while(at.length<3*1500){
    const y=lerp(-1,.14,rand()),a=rand()*PI*2,r=Math.sqrt(1-y*y)
    d.set(cos(a)*r,y,sin(a)*r)
    // Thick under the horizon, thin in the depths, and none within a hand of the room.
    if(rand()>lerp(.14,1,smoothstep(y,-.62,-.12))*smoothstep(d.angleTo(toward),.12,.4))continue
    at.push(d.x*400,d.y*400,d.z*400);mark.push(rand(),rand()**3)
  }
  const fade={value:0},dir={value:toward},height={value:900}
  const dots=new T.BufferGeometry()
  dots.setAttribute('position',new T.Float32BufferAttribute(at,3))
  dots.setAttribute('mark',new T.Float32BufferAttribute(mark,2))
  const stars=new T.Points(dots,new T.ShaderMaterial({
    uniforms:{fade,height,tm:w.u.tm},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute vec2 mark;uniform float height,tm;varying vec3 tone;
void main(){
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  float deep=1.-smoothstep(-.7,.0,position.y/400.),size=(1.7+2.1*mark.y)*height/900.;
  gl_PointSize=max(2.,size);
  // Where the firmament's own stars give out, these take up.
  tone=mix(vec3(.72,.8,1.),vec3(1.,.84,.7),step(.88,mark.x))*(.9+3.2*mark.y)*(1.-.6*deep)*(.76+.24*sin(tm*(1.+mark.x)+mark.x*90.))
    *(1.-smoothstep(0.,.14,position.y/400.))*min(1.,size*size*.25);
}`,
    fragmentShader:`uniform float fade;varying vec3 tone;
void main(){vec2 q=2.*gl_PointCoord-1.;gl_FragColor=vec4(tone*fade*exp(-dot(q,q)*3.2),1.);}`}))
  const dust=new T.Mesh(new T.SphereGeometry(420,32,20),new T.ShaderMaterial({
    uniforms:{fade,dir,grain:{value:pigmentMap},tm:w.u.tm},side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec3 sight;void main(){sight=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 sight;uniform float fade,tm;uniform vec3 dir;uniform sampler2D grain;
void main(){
  vec3 d=normalize(sight);
  // It gathers under the horizon and thins with the fall. Mapped from below, so it has no seam.
  float band=(1.-smoothstep(-.12,.05,d.y))*exp(-max(0.,-d.y-.1)*3.4);
  vec2 q=d.xz/(1.35-d.y);
  float cloud=texture2D(grain,q*.42+vec2(tm*.0011,0.)).r*.68+.32*texture2D(grain,q*1.3-vec2(0.,tm*.0017)).a;
  float thick=smoothstep(.3,.85,cloud);
  vec3 col=vec3(.008,.009,.034)*(.45+.9*thick)+vec3(.014,.003,.014)*thick*thick;
  gl_FragColor=vec4(col*band*fade*(1.-smoothstep(.82,.97,dot(d,dir))),1.);
}`}))
  const size=new T.Vector4()
  stars.onBeforeRender=r=>{height.value=r.getCurrentViewport(size).w}
  dust.renderOrder=-9;stars.renderOrder=-4
  for(const o of [dust,stars]){o.frustumCulled=false;w.scene.add(o)}
  return {set(level:number){
    fade.value=level
    dust.visible=stars.visible=level>0
    dust.position.copy(w.camera.position);stars.position.copy(w.camera.position)
  },dispose(){
    for(const o of [dust,stars]){o.removeFromParent();o.geometry.dispose();(o.material as T.Material).dispose()}
  }}
}
