import * as T from 'three'
import type {World,Pt} from '../world'
import {emergeGeometry} from './emergeAssets'
import {pigmentMap} from './pigment'

export function casting(w:World,name:string,parent:T.Object3D,x=0,y=0,z=0){
  const stone=name.startsWith('Sanctum')
  const template=w.mat('#ffffff',stone?'plaster':'metal')
  const mat=template.clone()
  mat.vertexColors=true
  mat.side=T.DoubleSide
  mat.metalness=stone?0:.19
  mat.roughness=stone?.81:name==='NicheKeeper'?.76:.27
  mat.customProgramCacheKey=()=>name
  mat.onBeforeCompile=(shader,r)=>{
    template.onBeforeCompile(shader,r)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      ${stone?`
        // Vertical rain stains, cooler near the lip than on the ribbing.
        vec2 streak=vec2(dot(surfaceP.xz,vec2(.48,-.41)),surfaceP.y*.037);
        float runoff=texture2D(pigment,streak).r*.68+texture2D(pigment,streak*vec2(4.2,1.3)).a*.32;
        float mark=smoothstep(.41,.72,runoff);
        outgoingLight*=mix(vec3(1.),vec3(.47,.39,.45),mark*(1.-axis.y));
        outgoingLight+=diffuseColor.rgb*vec3(.08,.069,.112);
        float warm=exp(-abs(surfaceP.y-5.8)*.49);
        outgoingLight+=diffuseColor.rgb*vec3(.19,.035,.01)*warm;
      `:`
        vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float cool=pow(max(0.,dot(ray,normalize(vec3(.48,.47,.59)))),82.);
        float blush=pow(max(0.,dot(ray,normalize(vec3(-.69,.13,.43)))),142.);
        outgoingLight+=vec3(.55,.65,1.)*cool+vec3(1.,.51,.19)*blush;
        outgoingLight+=diffuseColor.rgb*.24;
      `}
      #include <opaque_fragment>
    `)
  }
  if(name==='PorticoOpal'){mat.emissive.set('#ff4312');mat.emissiveIntensity=1.48}
  const obj=new T.Mesh(emergeGeometry(name),mat)
  obj.name=name
  obj.position.set(x,y,z)
  obj.castShadow=obj.receiveShadow=true
  parent.add(obj)
  return obj
}

// A shaft's density follows the chord through its tapered cross-section.
// The inside face continues to scatter light as the eye enters the column.
export function shafts(w:World){
  const source:Pt=[5.3,25.6,-24.5]
  const mix={value:.5}
  const count=36
  const cones=new T.InstancedMesh(new T.CylinderGeometry(.022,1,1,24,1,true),new T.ShaderMaterial({
    uniforms:{time:w.u.tm,phase:mix,grain:{value:pigmentMap},summit:{value:new T.Vector3(...source)}},
    blending:T.AdditiveBlending,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
      varying vec3 hit,axis;
      varying float h,index,width;
      void main(){
        hit=(instanceMatrix*vec4(position,1.)).xyz;
        h=uv.y;
        index=float(gl_InstanceID);
        width=length(instanceMatrix[0].xyz);
        axis=normalize(instanceMatrix[1].xyz);
        gl_Position=projectionMatrix*viewMatrix*vec4(hit,1.);
      }
    `,
    fragmentShader:`
      varying vec3 hit,axis;
      varying float h,index,width;
      uniform vec3 summit;
      uniform float time,phase;
      uniform sampler2D grain;
      void main(){
        vec3 rel=hit-summit;
        vec3 view=cameraPosition-hit;
        vec3 across=normalize(view-axis*dot(view,axis));
        float chord=pow(abs(dot(across,normalize(rel-axis*dot(rel,axis)))),1.23);
        float dusk=sin(.49*time+index*.47)*.105+1.;
        float depth=length(view);
        float motes=texture2D(grain,hit.xy*.044+hit.zy*.017+vec2(time*.004,index)).a;
        float fog=smoothstep(.11,.66,h)*(.33+.5*h+.21*motes);
        float strength=(.24+.065*width)*dusk*fog*chord;
        strength*=smoothstep(.2,2.,depth)*(1.-smoothstep(34.,56.,depth));
        vec3 spectrum=mix(vec3(.28,.18,.98),vec3(1.46,.262,.248),phase);
        gl_FragColor=vec4(spectrum,strength*(gl_FrontFacing?.81:.35));
      }
    `
  }),count)
  const origin=new T.Vector3(...source),up=new T.Vector3(0,1,0),pose=new T.Object3D()
  for(let i=0;i<count;i++){
    const a=2*Math.PI*(i+w.rand()*.43)/count,spread=4+w.rand()*10
    const base=origin.clone().add(new T.Vector3(Math.sin(a)*spread,-26,Math.cos(a)*spread))
    const branch=origin.clone().sub(base)
    pose.position.lerpVectors(base,origin,.5)
    pose.scale.set(1,branch.length(),1)
    pose.scale.x=pose.scale.z=.33+w.rand()**2*2.29
    pose.quaternion.setFromUnitVectors(up,branch.normalize())
    pose.updateMatrix()
    cones.setMatrixAt(i,pose.matrix)
  }
  w.scene.add(cones)
  const gem=w.ball(w.mat('#ff2550','flat',16),...source,.41)
  const glow=w.glow('#ff1658',...source,12,1.67)
  const halo=w.glow('#ff1a6c',...source,23,.44)
  const ray=w.beam('#ff0842',source[0],source[1]+13,source[2],.062,.14,26,.76)
  w.tick(t=>{
    mix.value=.74+.25*Math.sin(t*.314)
    const pulse=.98+.12*Math.sin(t*1.17)
    glow.scale.setScalar(pulse);halo.scale.setScalar(pulse*mix.value)
    gem.scale.setScalar(.41*pulse);ray.scale.x=ray.scale.z=pulse*.95
  })
}

// Lacquer on the pilgrims' brows reflects the last light entering the tunnel.
// Preserve the hood's own shader for walk morphs, gaze and velvet occlusion.
export function pilgrimage(w:World){
  const route=new T.CatmullRomCurve3([
    [.77,4.4],[.74,0],[.73,-7],[.76,-12.1],[2.5,-15.08],[3.9,-16.3],[6,-16.6],
    [8.9,-15],[10.8,-9],[11.3,-2],[11.4,3.8],[8.65,5.9],[4.3,6.6],[2.18,6]
  ].map(([x,z])=>new T.Vector3(x,0,z)),true)
  const length=route.getLength(),n=24
  for(let i=0;i<n;i++){
    const figure=w.figure(0,0,0,['#ce445a','#d6534e','#d94f5d'][i%3],0,undefined,.98+.042*Math.sin(i),true)
    const cloth=(figure.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>).material
    const before=cloth.onBeforeCompile,key=cloth.customProgramCacheKey()
    cloth.customProgramCacheKey=()=>key+'-procession'
    cloth.onBeforeCompile=(shader,renderer)=>{
      before(shader,renderer)
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        float gloss=smoothstep(1.54,1.77,yarn.y+.041*cos(19.*yarn.x))*smoothstep(.012,.19,vColor.r);
        vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float hot=pow(max(0.,dot(reflected,normalize(vec3(-.41,.61,-.69)))),56.);
        float shade=smoothstep(0.,3.2,min(3.21-surfaceP.z,7.53+surfaceP.z));
        outgoingLight+=diffuseColor.rgb*.225;
        outgoingLight+=gloss*(vec3(.59,.106,.017)+hot*vec3(1.6,1.77,1.91));
        outgoingLight*=1.-.83*shade*(1.-smoothstep(2.7,4.3,abs(surfaceP.x)));
        #include <opaque_fragment>`)
    }
    const p=new T.Vector3()
    w.tick(t=>{
      const u=(i/n+t*.469/length)%1
      route.getPointAt(u,p)
      figure.position.set(p.x,w.floor(p.x,p.z)+.007,p.z)
      const dir=route.getTangentAt(u,p)
      figure.rotation.y=Math.atan2(dir.x,dir.z)
    })
  }
}
