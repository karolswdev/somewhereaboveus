import * as T from 'three'
import {pigmentMap} from './pigment'
import type {World} from '../world'

// Reflections of the two cyan ledges and narrow amber skyscraper windows.
// Unlike a painted highlight they move across the porcelain as it turns.
export function glaze(voice:{value:number},singer=false,crown=false){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:crown?.24:.28})
  m.customProgramCacheKey=()=>crown?'crown':singer?'glaze':'cameo'
  m.onBeforeCompile=shader=>{
    shader.uniforms.voice=voice
    shader.vertexShader='uniform float voice;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      ${singer?`
        float jaw=1.-smoothstep(-.24,-.12,position.y);
        float mask=1.-smoothstep(.107,.223,abs(position.x));
        float skin=smoothstep(.03,.143,position.z);
        transformed.y-=skin*mask*jaw*voice*.069*(1.-smoothstep(.309,.492,-position.y));
      `:''}
      #include <project_vertex>`)
    shader.fragmentShader='uniform float voice;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
      float west=clamp(dot(R,normalize(vec3(-.72,.19,-.61))),0.,1.);
      float cool=clamp(dot(R,normalize(vec3(.71,.55,.42))),0.,1.);
      vec2 uv=vec2(atan(R.x,R.z),R.y);
      float seam=abs(fract(uv.x*3.1)-.5);
      float stripe=1.-smoothstep(.022,.035+fwidth(seam),seam);
      float windows=stripe*smoothstep(-.25,.25,uv.y)*(1.-smoothstep(.38,.93,uv.y));
      outgoingLight+=vec3(.39,.55,1.)*(.23*pow(rim,2.)+1.66*pow(west,86.));
      outgoingLight+=vec3(.65,.86,1.)*(.16*pow(cool,18.)+1.49*pow(cool,176.));
      outgoingLight+=vec3(1.,.51,.22)*windows*.166;
      outgoingLight+=diffuseColor.rgb*(${crown?'.739+voice*1.16':'.083+.102*voice'});
      #include <opaque_fragment>`)
  }
  return m
}

type Spout={x:number,z:number,r:number,h:number,phase:number}
export function fountain(w:World,sites:{x:number,z:number,jet:number,level:number}[]){
  const jets:Spout[]=[]
  
  for(const [i,p] of sites.entries()){
    jets.push({x:p.x,z:p.z,r:.088,h:1,phase:i})
    for(let j=0;j<7;j++){
      const a=6.283*j/7+i,d=.223+.14*w.rand()
      jets.push({x:p.x+Math.cos(a)*d,z:p.z+Math.sin(a)*d,r:.027+w.rand()*.022,
        h:.271+.526*w.rand(),phase:2.73*j+i})
    }
  }
  for(let j=0;j<38;j++){
    const a=6.283*j/38
    jets.push({x:4.87*Math.cos(a),z:3.72*Math.sin(a),r:.042+.024*w.rand(),h:.568+.494*w.rand(),phase:a*5})
  }
  const geo=new T.CylinderGeometry(1,1,1,11,34,false).translate(0,.5,0)
  const m=new T.ShaderMaterial({
    uniforms:{tm:w.u.tm,grain:{value:pigmentMap}},transparent:true,side:T.FrontSide,depthWrite:false,
    vertexShader:`
      uniform float tm;
      varying vec3 wp,N;
      varying vec2 v;
      varying float phase;
      void main(){
        float t=position.y;
        phase=instanceMatrix[3].x*6.66+instanceMatrix[3].z*2.7;
        vec3 p=position;
        float scatter=.74+.21*cos(t*36.-tm*17.+phase)+.086*sin(t*49.-tm*24.);
        float bulb=smoothstep(.38,.84,t);
        p.xz*=scatter*(1.+.45*bulb)*(1.-.65*smoothstep(.935,1.,t));
        p.xz+=t*t*vec2(sin(t*11.-tm*5.31+phase),cos(t*6.-tm*4.+phase))*(.24+.27*bulb);
        N=normal;
        v=uv;
        wp=(instanceMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      uniform float tm;uniform sampler2D grain;
      varying vec3 wp,N; varying vec2 v;varying float phase;
      void main(){
        vec2 st=vec2(v.x*.37+phase,v.y*.36-tm*.47);
        vec4 a=texture2D(grain,st);
        vec4 b=texture2D(grain,st*3.7);
        float edge=pow(1.-clamp(dot(normalize(N),normalize(cameraPosition-wp)),0.,1.),1.81);
        float glint=smoothstep(.18,.86,b.r*.73+a.g*.62);
        float foam=(.36+.71*v.y)*glint+.66*edge;
        float pulse=.26+.36*a.a+.33*b.r+.221*foam;
        vec3 liquid=mix(vec3(.196,.245,.512),vec3(.73,.928,1.51),foam);
        liquid+=vec3(.56,.64,.94)*pow(max(0.,glint-.28),5.);
        gl_FragColor=vec4(liquid,clamp(pulse,.24,1.));
      }`})
  const stems=new T.InstancedMesh(geo,m,jets.length)
  stems.name='Singing jets'
  stems.frustumCulled=false
  w.scene.add(stems)
  // At the jet's apex surface tension breaks the outer column into
  // beads. Give each returning droplet a ballistic arc, then a short
  // second hop at the waterline. The whole spray is a single draw.
  const source={value:sites.map(p=>new T.Vector3(p.x,p.jet,p.z))}
  const seed=[]
  for(let i=0;i<sites.length*146;i++)seed.push(w.rand(),w.rand(),w.rand())
  const droplets=new T.BufferGeometry()
  droplets.setAttribute('position',new T.Float32BufferAttribute(seed,3))
  const beads=new T.ShaderMaterial({
    uniforms:{tm:w.u.tm,source},blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
      uniform vec3 source[5];uniform float tm;
      varying float glint;
      void main(){
        vec3 p=source[gl_VertexID%5];
        float f=fract(position.x+tm*(.79+.41*position.z));
        float a=position.y*6.283;
        float hit=smoothstep(.72,.76,f);
        float flight=min(1.,f/.76);
        p.y*=1.-flight*flight;
        p.y+=.072+.096*hit*sin(13.09*(f-.76));
        p.xz+=vec2(sin(a),cos(a))*(.063+(.04+.25*position.z)*f);
        vec4 q=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*q;
        gl_PointSize=clamp((8.+19.*position.z)/-q.z,1.,6.);
        glint=(.12+.32*position.z)*(.67+.33*sin(tm*6.7+position.z*29.));
      }`,
    fragmentShader:`
      varying float glint;
      void main(){
        float r=2.*length(gl_PointCoord-.5);
        gl_FragColor=vec4(.76,1.,1.62,glint*(1.-smoothstep(.17,1.,r)));
      }`})
  const spray=new T.Points(droplets,beads)
  spray.frustumCulled=false
  w.scene.add(spray)
  const mat=new T.Matrix4(),scale=new T.Vector3()
  return (time:number,beat:number)=>{
    for(let i=0;i<sites.length;i++)source.value[i].y=sites[i].jet
    for(let j=0;j<jets.length;j++){
      const p=jets[j],i=Math.floor(j/8)
      let h
      if(i<sites.length){
        const {jet,level}=sites[i]
        h=j%8===0?jet:jet*p.h*(.845+.139*Math.sin(time*3.13+p.phase))*(1.+level*.39)
      }else h=p.h*(1.24+beat*(.37+.65*Math.sin(time*3.99+p.phase)))
      const r=p.r*(.81+.273*beat)
      stems.setMatrixAt(j,mat.identity().scale(scale.set(r,h,r)).setPosition(p.x,.057,p.z))
    }
    stems.instanceMatrix.needsUpdate=true
  }
}

// A train of droplets travels with each footfall. A delayed second fan
// hangs behind the heel before falling back into the reflected skyline.
export function footSpray(w:World){
  const points=[]
  for(let i=0;i<196;i++)points.push(w.rand(),w.rand(),w.rand())
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  const strength={value:1}
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{tm:w.u.tm,power:strength},
    vertexShader:`
      uniform float tm,power;
      varying float intensity;
      void main(){
        float phase=position.x*6.283;
        float t=fract(position.z+tm*(1.5+position.y*1.28));
        vec3 p=vec3(cos(phase)*t*.4,t*(1.-t)*(.38+position.y*1.77),sin(phase)*t*.47-t*1.11);
        vec4 q=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*q;
        gl_PointSize=clamp(34.*(.62+position.z)/-q.z,1.,9.);
        intensity=power*(1.-t)*.91;
      }`,
    fragmentShader:`
      varying float intensity;
      void main(){
        float radius=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(.47,.68,1.26,intensity*(1.-smoothstep(.33,1.,radius)));
      }`})
  const spray=new T.Points(geo,mat)
  spray.frustumCulled=false
  w.scene.add(spray)
  return (x:number,z:number,yaw:number,energy:number)=>{
    strength.value=energy
    spray.position.set(x,.104,z)
    spray.rotation.y=yaw
  }
}
