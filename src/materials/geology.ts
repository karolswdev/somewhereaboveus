import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {pigmentMap} from './pigment'
import type {World} from '../world'

const {scene}=await new GLTFLoader().loadAsync('/models/geology.glb')
const assets=new Map<string,T.BufferGeometry>()
for(const child of scene.children){
  if(!(child instanceof T.Mesh))continue
  child.geometry.userData.shared=true
  assets.set(child.name,child.geometry)
}

type Formation='Caprock'|'Cleft'|'Thumb'|'Scree'|'Escarpment'|'Basalt'|'Shingle'|'Parterre'|'Sagebrush'
type Surface='sediment'|'volcanic'|'rift'|'leaf'|'sage'

function mineral(w:World,style:Surface){
  const plant=style==='leaf'||style==='sage'
  const m=new T.MeshStandardMaterial({roughness:plant?.79:.94,vertexColors:true,
    side:style==='sage'?T.DoubleSide:T.FrontSide})
  m.customProgramCacheKey=()=>'geology-'+style
  m.onBeforeCompile=shader=>{
    shader.uniforms.pigment={value:pigmentMap}
    shader.uniforms.seconds=w.u.tm
    const varying='varying vec3 rockPosition,rockNormal;\n'
    shader.vertexShader=varying+'uniform float seconds;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      ${style==='sage'?`
        float a=seconds*1.63+dot(instanceMatrix[3].xz,vec2(.79,.33));
        float bend=max(.0,position.y);
        transformed.xz+=bend*bend*vec2(.081*sin(a)+.045*sin(a*2.39+position.x*5.),.043*cos(a));
      `:''}
      rockPosition=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      rockNormal=inverseTransformDirection(transformedNormal,viewMatrix);
      #include <project_vertex>`)
    shader.fragmentShader=varying+'uniform sampler2D pigment;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=rockPosition;
        vec3 norm=normalize(rockNormal);
        vec3 weights=pow(abs(norm),vec3(5.));weights/=dot(weights,vec3(1.));
        vec3 q=p*${plant?'2.33':'.176'};
        vec4 field=texture2D(pigment,q.xz)*weights.y+texture2D(pigment,q.xy)*weights.z+texture2D(pigment,q.zy)*weights.x;
        vec4 grain=texture2D(pigment,(p.xy+vec2(.63,-.24)*p.z)*1.32);
        float relief=.0016*grain.g;
        ${plant?`
          vec4 leaf=texture2D(pigment,(p.xz+vec2(.73,.65)*p.y)*.884);
          float speck=field.r*.39+leaf.g*.46+leaf.b*.15;
          diffuseColor.rgb*=.53+1.23*speck;
          relief+=.012*speck;
        `:style==='sediment'?`
          // A slight regional dip keeps ironstone beds aligned through
          // detached spurs and scree, with finer laminated clay in between.
          float bed=p.y+p.x*.027-p.z*.011+.15*(field.r-.5);
          vec4 layer=texture2D(pigment,vec2((p.x+p.z)*.013,bed*.146));
          float red=smoothstep(.33,.56,layer.a+.16*layer.g);
          float rust=1.-smoothstep(.028,.099,abs(layer.r-.53));
          float lamina=.5+.5*cos(bed*23.+field.a*2.);
          float edge=pow(lamina,7.)*(1.-smoothstep(.073,.22,fwidth(bed)));
          diffuseColor.rgb*=mix(vec3(1.29,1.42,1.61),vec3(1.01,.81,.65),red);
          diffuseColor.rgb*=.88+.47*field.r+.21*grain.g-.195*rust-.126*edge;
          relief+=.041*field.r-.015*rust-.007*edge;
        `:`
          vec4 seams=texture2D(pigment,vec2((p.x-p.z)*.34,p.y*.084)+field.a*.061);
          float fracture=1.-smoothstep(.027,.109,abs(seams.r-.46));
          float damp=smoothstep(-.17,.48,p.y+.13*grain.r);
          diffuseColor.rgb*=(.73+.36*field.r+.43*grain.g-.231*fracture)*mix(.62,1.,damp);
          relief+=.028*field.r-.023*fracture;
          ${style==='volcanic'?`
            float moss=smoothstep(.68,1.21,max(norm.y,0.)+.53*field.r+.19*grain.g);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.161,.051)*(.39+.76*field.r),moss*.87*damp);
          `:''}
        `}`)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec3 dxG=dFdx(-vViewPosition),dyG=dFdy(-vViewPosition);
        vec3 across=cross(dyG,normal),along=cross(normal,dxG);
        float jac=dot(dxG,across);
        vec3 bump=sign(jac)*(across*dFdx(relief)+along*dFdy(relief))/max(abs(jac),1.e-10);
        normal=normalize(normal-bump/(1.+length(bump)*1.54));`)
      .replace('#include <opaque_fragment>',`
        outgoingLight+=diffuseColor.rgb*${plant?'.13':style==='sediment'?'.045':'.133'};
        #include <opaque_fragment>`)
  }
  return m
}

/** One draw per formation, shared even across differently dyed deposits. */
export class Geology {
  private batches=new Map<Formation,T.InstancedMesh>()
  constructor(private w:World){}
  add(name:Formation,x:number,y:number,z:number,rx:number,height:number,rz:number,yaw=0,tint='#ffffff'){
    let batch=this.batches.get(name)
    if(!batch){
      const shape=assets.get(name)
      if(!shape)throw Error('Missing formation '+name)
      const style=name==='Parterre'?'leaf':name==='Sagebrush'?'sage':
        this.w.id==='desert'?'sediment':this.w.id==='gorge'?'rift':'volcanic'
      batch=new T.InstancedMesh(shape,mineral(this.w,style),name==='Sagebrush'?256:192)
      batch.count=0
      batch.name=name
      batch.castShadow=batch.receiveShadow=true
      this.w.scene.add(batch)
      this.batches.set(name,batch)
    }
    const pose=new T.Matrix4().makeRotationY(yaw).scale(new T.Vector3(rx,height,rz)).setPosition(x,y,z)
    batch.setColorAt(batch.count,new T.Color(tint))
    batch.setMatrixAt(batch.count++,pose)
  }
}

// Perturb the actual lighting normal through the terrain's derivative-based
// bump pass. Filter the grain away before it shimmers at grazing distances.
export function windRipples(dune:T.Mesh){
  const m=dune.material as T.MeshStandardMaterial
  const inherited=m.onBeforeCompile
  m.customProgramCacheKey=()=>'aeolian'
  m.onBeforeCompile=function(shader,renderer){
    inherited.call(this,shader,renderer)
    shader.uniforms.aeolianTime=shader.uniforms.tm
    shader.fragmentShader='uniform float aeolianTime;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float fetch=pos.z+.39*pos.x+.084*sin(pos.x*1.73+.55*pos.z)+.037*field.a;
      float wave=fetch*29.+1.27*sin(pos.x*.86+pos.z*.29)-aeolianTime*.092;
      float resolve=1.-smoothstep(.36,2.38,fwidth(wave));
      float ripple=(sin(wave)+.21*sin(wave*2.+.63))*(.48+.65*field.r)*resolve;
      relief+=.0031*ripple+.00041*grain.a;
      diffuseColor.rgb*=1.+.037*ripple;
      #include <roughnessmap_fragment>`)
  }
}
