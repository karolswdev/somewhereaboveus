import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js'
import type {Glide} from './glide'
import {Cloth,rig,W as across,rows} from './cloth'
import {prime} from '../prime'

// THE SMALL ONE. Not a resident cut down: a being of its own, the one precious thing in the place. The height of a
// child of seven: an antique lace hood, fine as frost, pale ivory with a little gold in it, whose edge falls into a
// lace shawl that drifts at the shoulders, clasped at the throat by a small star; under it a robe of midnight velvet
// to the floor, embroidered with tiny starlight that glints in the nap. Inside the hood, where a face would be, warm
// light hanging like mist: no face, no eyes, nothing that could be a head. It hangs a hand above the floor and
// breathes, and a few motes of dust drift after it. Modelled in Blender (public/models/cord/small-one.glb, metres),
// dressed here: the cloth is the model's, the light in it is ours. The hood is its own node, so it dips and turns.

const {sin,cos,PI,exp,hypot}=Math,{clamp,smoothstep}=T.MathUtils
/** Its scale (the group is in these units; the model inside is in metres), and how tall it stands, in metres, at rest. */
export const size=.62,crown=1.33
/** Where the hood turns and dips from, in metres above the robe's foot: the model's `hood` node (this until it loads). */
let neck=.98
/** Where its stub starts in the model (its `cord_anchor`, under the back of the hem), in metres; and where shed.ts's stub starts, in its units. */
const anchor=new T.Vector3(.05,.055,-.182),stubFrom=new T.Vector3(.08,.04,-.32)

let model:Promise<GLTF>|undefined
/** Ask for the model once, ahead of the room it first stands in. Story Mode only. */
export function prepare(){
  model??=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('/models/cord/small-one.glb').then(g=>{
    // The model says where its neck and its cord are, so the hood and the stub follow it if it changes.
    const hn=g.scene.getObjectByName('hood'),an=g.scene.getObjectByName('cord_anchor')
    if(hn)neck=hn.position.y
    if(an)anchor.copy(an.position)
    // How freely each part of the cloth moves: nothing at the neck, most at the hem and the shawl's edge. The hood's
    // lace is a veil: its crown and the rim about the face hold; its fall over the shoulders and its point behind
    // are free.
    g.scene.traverse(o=>{
      const m=o as T.Mesh
      if(!m.isMesh||m.geometry.getAttribute('flow'))return
      const pos=m.geometry.getAttribute('position'),flow=new Float32Array(pos.count),name=lineage(m)
      for(let i=0;i<pos.count;i++){
        const y=pos.getY(i),z=pos.getZ(i)
        flow[i]=name==='shawl'?1.3*smoothstep(neck-.06-y,0,.75)**1.6:name==='robe'?smoothstep(neck-.05-y,0,neck-.08)**2:
          name==='hood'?.8*Math.max(smoothstep(.03-y,0,.17),smoothstep(-.1-z,0,.3))**1.4*(1-.9*smoothstep(z,.04,.14)*smoothstep(y,-.09,0)):0
      }
      m.geometry.setAttribute('flow',new T.BufferAttribute(flow,1))
    })
    // And how it moves: a few hundred points standing in for the free cloth (cloth.ts), shared by every small one.
    const cloth:{part:'robe'|'shawl'|'hood'|'',geometry:T.BufferGeometry}[]=[]
    g.scene.traverse(o=>{const m=o as T.Mesh,part=lineage(m);if(m.isMesh)cloth.push({part:part==='robe'||part==='shawl'||part==='hood'?part:'',geometry:m.geometry})})
    g.userData.cloth=rig(cloth,neck)
    return g
  }).catch(e=>{model=undefined;throw e})
  return model
}
/** Which part of it a mesh of the model belongs to: the robe, the shawl, the brooch, or the hood. */
function lineage(o:T.Object3D){
  for(let p:T.Object3D|null=o;p;p=p.parent)if(['robe','shawl','brooch','hood'].includes(p.name))return p.name
  return ''
}

/** The light in the hood, as a picture: a soft round warmth broken into wisps (value noise, a few octaves), with
 * nothing at its edge, so whichever way it is seen it is light hanging in the air, never a ball. */
function mist(seed:number){
  const n=128,c=document.createElement('canvas');c.width=c.height=n
  const g=c.getContext('2d')!,img=g.createImageData(n,n),grid=16,v=new Float32Array(grid*grid)
  let r=seed*9301+49297;const rand=()=>(r=(r*9301+49297)%233280)/233280
  for(let i=0;i<v.length;i++)v[i]=rand()
  const at=(x:number,y:number)=>{
    const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),k=(a:number,b:number)=>v[((b%grid+grid)%grid)*grid+((a%grid+grid)%grid)]
    return k(i,j)+(k(i+1,j)-k(i,j))*sx+(k(i,j+1)-k(i,j))*sy+(k(i,j)-k(i+1,j)-k(i,j+1)+k(i+1,j+1))*sx*sy
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n*2-1,w=y/n*2-1,d=Math.min(1,hypot(u,w)),fall=Math.pow(1-d,1.5)
    let f=0,a=.5,s=3
    for(let o=0;o<5;o++){f+=a*at(u*s+o*3.1,w*s+o*1.7);a*=.55;s*=2}
    const k=fall*clamp((f-.35)/.45*1.15+.15,0,1.3)
    img.data.set([255*clamp(k,0,1),208*clamp(k,0,1),140*clamp(k,0,1),255],(y*n+x)*4)
  }
  g.putImageData(img,0,0)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
  return t
}
let floor:T.PlaneGeometry|undefined,haze:T.Texture[]|undefined

export class Small{
  readonly group=new T.Group()
  readonly robe:T.Mesh
  /** The warmth in its hood, on the room's light list: stood in the scene beside the group (not in it), so it is
   * counted from the first frame and hiding the small one never changes how many lights the room's materials expect. */
  readonly light=new T.PointLight('#ffd49a',0,1.1,2)
  private head=new T.Group();private lamp=new T.Object3D()
  private cloth=new Cloth()
  private u={time:{value:0},drift:{value:new T.Vector3()},stir:{value:0},warm:{value:0},folds:{value:this.cloth.texture}}
  private velvet:T.MeshPhysicalMaterial;private lace:T.MeshPhysicalMaterial;private edge:T.MeshPhysicalMaterial;private veil:T.MeshPhysicalMaterial
  private lining:T.MeshStandardMaterial;private brooch:T.MeshStandardMaterial
  /** Each lace's drawn layer (`weave`): the lace materials above only stand its threads in depth. Its back, then its
   * front: one two-sided blended material is drawn as the same two, but has its program looked up again for each, every frame. */
  private sheer=new Map<T.Material,T.MeshPhysicalMaterial[]>()
  private wisps:T.Sprite[]=[];private shade:T.ShaderMaterial
  private stub?:T.Object3D;private from=new T.Vector3();private dressed=false;private gone=false
  private motes:{at:T.Vector3,home:T.Vector3,k:number,phase:number}[]=[];private dust:T.Points
  // Its head and body, eased again on top of the room's own easing: a nod has weight, and settles.
  private nod=0;private nodding=0;private warm=0;private turn=0;private turning=0;private lean=0;private t=0;private placed=false
  /** `ready`: called once it is dressed, so its cloth can be made ready before it is seen. */
  constructor(ready?:()=>void){
    const u=this.u
    // Its cloth moves where it is free to: it breathes at the edges; going, it trails behind and lifts; a rush of
    // air stirs it. In metres, as the model is.
    const sway=(m:T.Material,key:string,more='')=>{
      m.customProgramCacheKey=()=>'small-one-'+key
      m.onBeforeCompile=s=>{
        Object.assign(s.uniforms,{tm:u.time,drift:u.drift,stir:u.stir,warm:u.warm,folds:u.folds})
        s.vertexShader=`attribute float flow;attribute vec4 clothIdx,clothW;uniform float tm,stir;uniform vec3 drift;uniform highp sampler2D folds;
          vec3 fold(float i){int k=int(i+.5);return texelFetch(folds,ivec2(k%${across},k/${across}),0).xyz;}
          vec4 bend(float i){int k=int(i+.5);return texelFetch(folds,ivec2(k%${across},k/${across}+${rows}),0);}\n`+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
          // Its surface turns as the cloth does, so a blown shawl catches the light.
          vec4 qn=clothW.x*bend(clothIdx.x)+clothW.y*bend(clothIdx.y)+clothW.z*bend(clothIdx.z)+clothW.w*bend(clothIdx.w);
          qn.w+=1.-dot(clothW,vec4(1.));qn=normalize(qn);
          objectNormal+=2.*cross(qn.xyz,cross(qn.xyz,objectNormal)+qn.w*objectNormal);`).replace('#include <begin_vertex>',`#include <begin_vertex>
          float fl=flow;
          transformed+=clothW.x*fold(clothIdx.x)+clothW.y*fold(clothIdx.y)+clothW.z*fold(clothIdx.z)+clothW.w*fold(clothIdx.w);
          transformed.x+=fl*(.01*sin(tm*1.3+position.y*10.+position.z*6.)+.006*sin(tm*2.1+position.x*14.));
          transformed.z+=fl*(.009*cos(tm*1.1+position.x*11.)+.005*sin(tm*1.7+position.y*8.));
          transformed.x+=fl*stir*.03*sin(tm*7.3+position.z*14.+position.y*6.);transformed.z+=fl*stir*.028*cos(tm*6.1+position.x*13.);`)
        if(more)s.fragmentShader='uniform float tm,warm;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+more)
      }
    }
    // Midnight velvet: indigo-violet, near black in the valleys, violet-pink in the nap where the light slides off a
    // fold (sheen); gold-thread constellations stitched over it, their star cores (the emissive map) coming and going a
    // little as it moves, as embroidery catches the light.
    this.velvet=new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.82,sheen:1,sheenColor:new T.Color('#d2a2ff'),sheenRoughness:.5,specularIntensity:.1,
      emissive:'#ffd9a0',emissiveIntensity:1.8,normalScale:new T.Vector2(.4,.4),side:T.DoubleSide})
    sway(this.velvet,'velvet',`
      #ifdef USE_EMISSIVEMAP
      totalEmissiveRadiance*=.55+.75*pow(.5+.5*sin(tm*1.3+vEmissiveMapUv.x*23.+vEmissiveMapUv.y*31.),5.);
      #endif
      totalEmissiveRadiance+=vec3(.004,.005,.016);`)
    // Lace: pale cream with gold only on its thicker threads (the model's pictures; the hood's light is painted from the
    // reference views), the
    // holes cut by its own alpha, both sides (the shawl keeps its faint gauze; how the holes are drawn is `weave`, below). Light passes through it: a warm gold, most where the thread is thinnest (the net, where
    // the alpha is neither 0 nor 1), more while it speaks; a few sparkles in it (the model's glint map) come and go.
    // The hood's lace also takes a little of the glow inside it. The shawl's is the lightest of all. And it is backlit:
    // thin cloth seen edge-on glows at its rims, as lace does against a low sun.
    const lace=(through:number,bleed:number,opacity:number,rim=1)=>{
      const m=new T.MeshPhysicalMaterial({color:new T.Color(1,.97,.92),roughness:.66,sheen:.25,sheenColor:new T.Color('#ffe7bf'),sheenRoughness:.5,
        emissive:'#fff6e8',emissiveIntensity:1.1,alphaTest:.5,opacity,transparent:false,side:T.DoubleSide})
      return {m,more:`
        float la=clamp(diffuseColor.a/${opacity.toFixed(2)},0.,1.);
        #ifdef USE_EMISSIVEMAP
        totalEmissiveRadiance*=.4+.9*pow(.5+.5*sin(tm*1.7+vEmissiveMapUv.x*41.+vEmissiveMapUv.y*29.),4.);
        #endif
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.92,.78)*(${through.toFixed(2)}*(la+3.6*la*(1.-la))+${bleed.toFixed(2)}*(1.+warm)+.05*warm);
        float edgeOn=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.94,.84)*(.2+.9*edgeOn*edgeOn)*(.6+.4*la)*${rim.toFixed(2)};
        // Cream, not gold: the warm lamps of the rooms would otherwise gild it twice.
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*vec3(1.,.96,.88),.55);`}
    }
    // The shawl's rims glow less: where its layers cross, edge-on, they would pile up into white.
    const shawl=lace(.16,0,.72,.4),border=lace(.32,0,1),hood=lace(.26,.1,1)
    this.lace=shawl.m;this.edge=border.m;this.veil=hood.m
    // Its threads are finer than a pixel from a few steps off, so lace is drawn twice, never stippled (a hashed or hard
    // cut breaks a fine thread into grains). First, unseen, where a thread is solid and near: only its depth, so the
    // lace layers stand in the right order. Then all of it blended, the thread's edge as soft as the pixel it falls
    // across (the alpha sharpened over its own footprint), and, as the threads grow thinner than a pixel, its pattern
    // giving way to its average (the picture's own mip levels): far off it is a sheer gauze of the same tint, not speckle.
    const weave=(m:T.MeshPhysicalMaterial,core:boolean)=>{
      const was=m.onBeforeCompile
      m.onBeforeCompile=(s,r)=>{
        was.call(m,s,r)
        s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',`
          float lcA=clamp(diffuseColor.a/max(opacity,1e-3),0.,1.),lcMask=step(.5,lcA),lcFar=0.,lcCover=lcA;
          #ifdef USE_MAP
          vec2 lcSt=vMapUv*vec2(textureSize(map,0));
          float lcLod=.5*log2(max(max(dot(dFdx(lcSt),dFdx(lcSt)),dot(dFdy(lcSt),dFdy(lcSt))),1e-8));
          lcFar=smoothstep(2.,3.5,lcLod);
          lcMask=clamp((lcA-.5)/max(fwidth(lcA),1e-3)+.5,0.,1.);
          lcCover=mix(mix(min(lcA,.3),max(lcA,.5),lcMask),lcA,lcFar);
          #endif
          ${core?'if(lcMask<.5||lcFar>.5)discard;':'if(lcCover*opacity<.004)discard;'}`)
        if(!core)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a=lcCover*opacity;\n#include <opaque_fragment>')
      }
    }
    for(const [{m,more},key] of [[shawl,'lace'],[border,'edge'],[hood,'veil']] as const){
      const sheers=[T.BackSide,T.FrontSide].map(side=>{
        const sheer=m.clone()
        Object.assign(sheer,{transparent:true,depthWrite:false,alphaTest:0,polygonOffset:true,polygonOffsetUnits:-2,side})
        sway(sheer,key+'-sheer',more);weave(sheer,false)
        return sheer
      })
      sway(m,key,more);weave(m,true);m.colorWrite=false
      this.sheer.set(m,sheers)
    }
    // The hood's lining: outside, dark cloth seen through the lace; inside, a warm dusk with wisps in it (the model's
    // vertex colours, brightest low and deep, sharpened so it fades to warm dark under the brow), in the lace's shadow
    // at the rim, so the light in the hood never shades like a head.
    this.lining=new T.MeshStandardMaterial({color:'#ffffff',roughness:.9,vertexColors:true,side:T.DoubleSide})
    sway(this.lining,'lining',`
      if(gl_FrontFacing){diffuseColor.rgb=vec3(.3,.21,.13);totalEmissiveRadiance+=vec3(.07,.045,.025)+pow(vColor.rgb,vec3(1.5))*vec3(1.,.85,.6)*(.35+.1*warm);}
      // Inside, all its own light (the lamp in the hood is for the lace, not this): amber low and deep, warm shadow under the brow.
      else{float g=dot(vColor.rgb,vec3(.5,.4,.1));totalEmissiveRadiance+=mix(vec3(1.,.6,.3),vec3(1.,.88,.66),smoothstep(.1,.65,g))*(.35+7.5*g)*(1.+.35*warm);diffuseColor.rgb=vec3(0.);}`)
    this.brooch=new T.MeshStandardMaterial({color:'#e0b46a',metalness:1,roughness:.32,emissive:'#ffcf8a',emissiveIntensity:.18})
    const robe=this.robe=new T.Mesh(new T.BufferGeometry(),this.velvet)
    robe.userData.motion=new T.Vector3()
    robe.visible=false
    // The neck is where the hood turns and nods from.
    this.head.position.set(0,neck,0);this.head.rotation.order='YXZ'
    // Where a face would be: light hanging in the hood like mist, two veils of it turning slowly against each other.
    // Additive, so it brightens whatever is behind it, and seen through the lace's holes from the side as well.
    haze??=[mist(1),mist(2)]
    for(const [i,[scale,z]] of [[.24,-.01],[.17,.03]].entries()){
      const w=new T.Sprite(new T.SpriteMaterial({map:haze[i],blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.95}))
      w.scale.setScalar(scale);w.position.set(0,.075,z);this.wisps.push(w);this.head.add(w)
    }
    this.lamp.position.set(0,.15,-.02);this.head.add(this.lamp)
    this.light.castShadow=false
    robe.add(this.head)
    robe.scale.setScalar(1/size)
    // What it does not touch it barely shades.
    this.shade=new T.ShaderMaterial({uniforms:{o:{value:.5}},transparent:true,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float o;varying vec2 v;void main(){float a=1.-smoothstep(.08,.5,length(v-.5));gl_FragColor=vec4(.002,.001,.005,a*o);}'})
    floor??=new T.PlaneGeometry(1.7,1.85).rotateX(-PI/2)
    const contact=new T.Mesh(floor,this.shade);contact.position.y=.03
    // A few motes of dust that keep it company and catch the light.
    const n=16,g=new T.BufferGeometry(),seed=new Float32Array(n)
    g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(n*3),3))
    for(let i=0;i<n;i++){
      seed[i]=i/n
      const a=i*2.4,r=.42+.34*((i*.618)%1)
      this.motes.push({at:new T.Vector3(),home:new T.Vector3(sin(a)*r,.3+1.05*((i*.382)%1),cos(a)*r),k:.6+((i*.73)%1),phase:i*1.7})
    }
    g.setAttribute('seed',new T.Float32BufferAttribute(seed,1))
    this.dust=new T.Points(g,new T.ShaderMaterial({uniforms:{tm:u.time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:'attribute float seed;uniform float tm;varying float b;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;'+
        'b=.45+.55*pow(.5+.5*sin(tm*(.9+seed*1.3)+seed*40.),3.);gl_PointSize=clamp(9./-p.z,1.4,4.)*(.7+.6*fract(seed*7.31));}',
      fragmentShader:'varying float b;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vec3(1.,.9,.72)*b*.75*(1.-smoothstep(.15,.5,d)),1.);}'}))
    this.dust.frustumCulled=false
    this.group.add(robe,contact,this.dust)
    this.group.scale.setScalar(size)
    void prepare().then(gltf=>{if(!this.gone){this.dress(gltf);ready?.();prime(this.group)}}).catch(()=>{})
  }
  /** The model's cloth on its own frame: the robe's shape is the robe, the shawl and the star ride on it, and the
   * hood's three layers (lace, lining, border) ride on the head. Geometry and pictures are shared, never freed. */
  private dress(gltf:GLTF){
    const by:Record<string,T.Material>={velvet:this.velvet,lace:this.lace,lace_edge:this.edge,lace_hood:this.veil,lining:this.lining,brooch:this.brooch}
    const meshes:T.Mesh[]=[];gltf.scene.traverse(o=>{if((o as T.Mesh).isMesh)meshes.push(o as T.Mesh)})
    for(const m of meshes){
      const from=m.material as T.MeshStandardMaterial,to=by[from.name] as T.MeshStandardMaterial|undefined
      if(!to)continue
      // The pictures come with the model; how they are lit is ours.
      if(from.map&&!to.map)to.map=from.map
      if(from.emissiveMap&&!to.emissiveMap)to.emissiveMap=from.emissiveMap
      // Gold thread is metal and smoother than the cloth around it (the model's metal/rough map), and stands up
      // from it (its normal map); the full strength of both comes from the maps.
      if(from.normalMap&&!to.normalMap)to.normalMap=from.normalMap
      if(from.metalnessMap&&!to.metalnessMap){to.metalnessMap=from.metalnessMap;to.metalness=1}
      if(from.roughnessMap&&!to.roughnessMap){to.roughnessMap=from.roughnessMap;to.roughness=1}
      for(const t of [to.map,to.normalMap,to.emissiveMap,to.metalnessMap])if(t)t.anisotropy=4
      to.needsUpdate=true
      const part=lineage(m)
      if(part==='robe'&&to===this.velvet){this.robe.geometry=m.geometry;continue}
      const mesh=new T.Mesh(m.geometry,to)
      mesh.castShadow=to!==this.lining
      ;(part==='hood'?this.head:this.robe).add(mesh)
      const sheer=this.sheer.get(to)
      if(sheer){
        // (The groups are read only by a mesh with more than one material: this one.)
        if(!m.geometry.groups.length)sheer.forEach((_,i)=>m.geometry.addGroup(0,Infinity,i))
        ;(part==='hood'?this.head:this.robe).add(new T.Mesh(m.geometry,sheer))
      }
    }
    // The drawn lace wears the same pictures; its threads are sampled at a slant too, so they stay whole.
    for(const [from,pair] of this.sheer)for(const to of pair){
      const f=from as T.MeshPhysicalMaterial
      Object.assign(to,{map:f.map,emissiveMap:f.emissiveMap,normalMap:f.normalMap,metalnessMap:f.metalnessMap,roughnessMap:f.roughnessMap,metalness:f.metalness,roughness:f.roughness})
      if(f.map)f.map.anisotropy=8
      to.needsUpdate=true
    }
    this.robe.castShadow=true
    if(gltf.userData.cloth)this.cloth.bind(gltf.userData.cloth)
    this.robe.visible=this.dressed=true
    this.head.position.y=neck
  }
  /** Every frame, after it has been moved: how its head is held (bow, + down; yaw), how its cloth is stirred, how it is
   * going, and whether it has something to say (the warmth in its hood comes up a little while it has). */
  pose(dt:number,bow:number,yaw:number,stir:number,g:Glide,says=0){
    const t=this.t+=dt,u=this.u,{robe,head,group}=this
    u.time.value=t;u.stir.value=stir
    // Springs, not snaps: a nod gathers and settles.
    if(dt>0&&dt<.25){
      this.nodding+=((bow-this.nod)*6.5*6.5-2*.88*6.5*this.nodding)*dt;this.nod+=this.nodding*dt
      this.turning+=((yaw-this.turn)*4.5*4.5-2*.88*4.5*this.turning)*dt;this.turn+=this.turning*dt
    }
    else{this.nod=bow;this.turn=yaw;this.nodding=this.turning=0}
    // Its own way across the floor, in its own frame (m/s): the cloth trails it and it leans a little into the going.
    const c=cos(-g.yaw),s=sin(-g.yaw),lx=g.vx*c+g.vz*s,lz=-g.vx*s+g.vz*c,d=u.drift.value
    d.set(d.x+(lx-d.x)*(1-exp(-dt*2.6)),0,d.z+(lz-d.z)*(1-exp(-dt*2.6)))
    this.lean+=(clamp(.03*lz,-.05,.1)-this.lean)*(1-exp(-dt*2))
    // A slow breath, a hand above the floor; a sway.
    const breath=sin(t*1.05),high=g.lift+.016*breath+.006*sin(t*.37)
    robe.position.y=high/size
    robe.rotation.set(this.lean+.16*this.nod,.3*this.turn+.035*sin(t*.31),.022*sin(t*.55+.8),'YXZ')
    robe.scale.set((1+.006*breath)/size,(1+.004*sin(t*1.05+.5))/size,(1+.006*breath)/size)
    // The hood goes first: toward where it is about to turn, then its own nod and turn.
    head.rotation.set(.84*this.nod,g.ahead+.7*this.turn,0)
    // Its cloth, carried by all of that: the body's going and turning in the room, the hood's on the neck.
    if(group.visible){robe.updateWorldMatrix(true,false);head.updateMatrix();this.cloth.step(dt,robe.matrixWorld,head.matrix,stir,t)}
    else this.cloth.reset()
    // Its warmth breathes with it, and comes up a little while it has something to say.
    this.warm+=(says-this.warm)*(1-exp(-dt*1.6));u.warm.value=this.warm
    for(let i=0;i<this.wisps.length;i++){
      const m=this.wisps[i].material;m.rotation=(i?-.11:.07)*t+i*2
      m.opacity=(i?.4:.55)*(.9+.08*sin(t*1.05+1.2+i)+.3*this.warm)
    }
    this.shade.uniforms.o.value=.5*clamp(1-(high-.08)*2.6,.15,1)
    // The warmth lights the inside of its hood and the lace about it, and a little of whatever is very near.
    this.lamp.getWorldPosition(this.light.position)
    this.light.intensity=group.visible&&this.dressed?(.2+.03*sin(t*1.05+1.2)+.1*this.warm)*(group.parent?1:0):0
    // Its stub comes from under the back of its hem and lies off behind it: one strand.
    if(!this.stub)this.stub=group.getObjectByName('Its stub')
    if(this.stub){
      const o=this.from.copy(anchor).divideScalar(size).sub(stubFrom),h=.07+high/size-o.y,a=Math.asin(clamp((.04-h)/.93,-.6,0))
      this.stub.rotation.x=a;this.stub.position.set(o.x,o.y+.04-.04*cos(a)-1.25*sin(a),o.z)
    }
    this.drift(dt)
  }
  // The motes keep their places about it in the room, not on it: they lag when it goes and catch up after.
  private drift(dt:number){
    const {group:{position:o,rotation:{y}},motes}=this,c=cos(y),s=sin(y),t=this.t,attr=this.dust.geometry.attributes.position as T.BufferAttribute
    for(let i=0;i<motes.length;i++){
      const m=motes[i],a=t*.11*(m.k-.3)+m.phase,h=m.home,r=hypot(h.x,h.z)
      const hx=sin(a)*r+.05*sin(t*.5+m.phase),hz=cos(a)*r,hy=h.y+.08*sin(t*.4+m.phase*3)
      const wx=o.x+(hx*c+hz*s)*size,wy=o.y+hy*size,wz=o.z+(-hx*s+hz*c)*size
      if(!this.placed||dt>.25||hypot(m.at.x-wx,m.at.z-wz)>3)m.at.set(wx,wy,wz)
      else{const k=1-exp(-dt*m.k);m.at.x+=(wx-m.at.x)*k;m.at.y+=(wy-m.at.y)*k;m.at.z+=(wz-m.at.z)*k}
      const dx=(m.at.x-o.x)/size,dy=(m.at.y-o.y)/size,dz=(m.at.z-o.z)/size
      attr.setXYZ(i,dx*c-dz*s,dy,dx*s+dz*c)
    }
    this.placed=true
    attr.needsUpdate=true
  }
  dispose(){
    this.gone=true
    this.light.removeFromParent();this.light.dispose()
    for(const m of [this.velvet,this.lace,this.edge,this.veil,this.lining,this.brooch,this.shade,...[...this.sheer.values()].flat(),...this.wisps.map(w=>w.material)])m.dispose()
    this.cloth.texture.dispose()
    this.dust.geometry.dispose();(this.dust.material as T.Material).dispose()
  }
}
