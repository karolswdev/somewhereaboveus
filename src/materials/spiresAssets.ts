import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

const {scene}=await new GLTFLoader().loadAsync('/models/spires.glb')
const castings=new Map<string,T.BufferGeometry>()
scene.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const g=o.geometry as T.BufferGeometry
  g.userData.shared=true
  castings.set(o.name,g)
})
export function spiresGeometry(name:string){
  const g=castings.get(name)
  if(!g)throw new Error('Missing casting in spires.glb · '+name)
  return g
}

import type {World} from '../world'
export type Spire=[x:number,z:number,base:number,width:number,height:number,form:number,hue:string,yaw?:number]
const lamps=['#ffa94e','#c884fa','#6cd8f7','#ff6284','#a3e673','#ffa452','#e889ef','#ffe18b']
export function skyline(w:World,radius:number,base:number,height:number,count:number,foreground:Spire[]=[]){
  let seed=3391
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const city=foreground.slice()
  for(let i=0;i<count;i++){
    const a=6.2831853*(i+.48*rnd())/count,r=radius+radius*.53*rnd()
    city.push([Math.sin(a)*r,Math.cos(a)*r,base,(.072+.102*rnd())*height,height*(.76+.52*rnd()),
      Math.floor(4*rnd()),lamps[Math.floor(lamps.length*rnd())],Math.round(a*2.7)*.29])
  }
  // Each casting carries a recess mask, baked fluting shadows and a metal
  // trim mask. Address windows in local metres before per-instance scaling.
  const fog=w.scene.fog as T.Fog
  const m=new T.ShaderMaterial({vertexColors:true,uniforms:{haze:{value:fog?.color??new T.Color('#43345d')},
    extent:{value:new T.Vector2(fog?.near??45,fog?.far??180)},bloom:w.resonance.bloom},
    vertexShader:`
      varying vec3 local,inlay,N,ink;varying float range,variant;
      void main(){
        local=position;inlay=color.rgb;ink=instanceColor;
        vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);
        range=length(q.xyz);
        variant=fract(instanceMatrix[3].x*.154+instanceMatrix[3].z*.359);
        N=mat3(instanceMatrix)*normal;
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`
      uniform float bloom; // Dream Resonance: more windows come on while the note sounds
      varying vec3 local,inlay,N,ink;varying float range,variant;
      uniform vec3 haze;uniform vec2 extent;
      void main(){
        vec3 n=normalize(N);
        float face=.51+.33*n.x+.20*n.z+.4*n.y;
        float metal=inlay.b;
        vec3 stone=mix(vec3(.016,.012,.036),vec3(.21,.105,.094),metal);
        vec3 col=stone*(.54+face)*inlay.g+vec3(.032,.016,.051)*pow(max(0.,face),4.);
        vec2 uv=vec2((abs(local.x)>abs(local.z)?local.z:local.x)*1.58,local.y*1.18);
        vec2 cell=floor(uv);
        float lit=fract(sin(dot(cell,vec2(23.432,71.35))+variant*23.4)*5263.);
        vec2 edge=abs(fract(uv)-.5);
        float windows=(1.-smoothstep(.21,.275,edge.x))*(1.-smoothstep(.185,.24,edge.y))*step(.58-.3*bloom,lit);
        float strips=mix(.055,1.,smoothstep(.29,.42,variant));
        col+=mix(vec3(.69,.75,1.),vec3(1.,.61,.24),step(.18,variant))*windows*lit*1.47*(1.13-strips*.93);
        col+=ink*(inlay.r*1.78+.026*inlay.g)*strips*(.79+.44*face);
        col+=metal*ink*.42;
        col+=ink*1.52*smoothstep(58.5,59.,local.y);
        gl_FragColor=vec4(mix(col,haze,smoothstep(extent.x,extent.y,range)),1.);
      }`
  })
  for(let k=0;k<4;k++){
    const group=city.filter(r=>r[5]===k)
    if(!group.length)continue
    const mesh=new T.InstancedMesh(spiresGeometry('Deco'+k),m,group.length)
    mesh.name='Deco skyline '+k
    group.forEach(([x,z,y,width,h,,color,a=0],i)=>{
      mesh.setMatrixAt(i,new T.Matrix4().makeRotationY(a).scale(new T.Vector3(width/8,h/60,width/8)).setPosition(x,y,z))
      mesh.setColorAt(i,new T.Color(color))
    })
    w.scene.add(mesh)
  }
}
