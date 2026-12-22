
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const q=new URLSearchParams(location.search)
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(innerWidth,innerHeight);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=+(q.get('exp')||.95);document.body.append(r.domElement)
const s=new T.Scene();s.background=new T.Color(q.get('bg')||'#b9babc')
const pm=new T.PMREMGenerator(r)
if(q.get('env')==='room')s.environment=pm.fromScene(new RoomEnvironment(),.04).texture
else{const h=await new HDRLoader().loadAsync('sky.hdr');h.mapping=T.EquirectangularReflectionMapping;const d=new T.Scene();d.background=h;d.backgroundRotation.set(0,+(q.get('er')||2.2),0);const f=new T.Mesh(new T.CircleGeometry(60,64).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#4d4c4a'}));f.position.y=-1;const wall=new T.Mesh(new T.CylinderGeometry(14,14,3.2,48,1,true),new T.MeshBasicMaterial({color:'#6b6a68',side:T.BackSide}));d.add(f,wall);s.environment=pm.fromScene(d,0,.1,200).texture;0}
s.environmentIntensity=+(q.get('ei')||.9)
const sun=new T.DirectionalLight('#fff4e4',+(q.get('sun')||1.6));sun.position.set(4,7,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);{const z=+(q.get('sz')||3);Object.assign(sun.shadow.camera,{left:-z,right:z,top:z,bottom:-z,near:1,far:16})};sun.shadow.bias=-.0004;sun.shadow.normalBias=+(q.get('nb')||.01);s.add(sun)
const g=new T.Mesh(new T.PlaneGeometry(40,40).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:q.get('floor')||'#8b8c8d',roughness:.75}));g.receiveShadow=true;g.position.y=+(q.get('fy')||0);s.add(g)
const gl=await new GLTFLoader().loadAsync(q.get('f'));const car=gl.scene;s.add(car)
car.traverse(o=>{if(o.isMesh){const t=o.material.transparent;o.castShadow=!t;o.receiveShadow=true;if(q.get('clay')&&!t)o.material=new T.MeshStandardMaterial({color:'#9aa0a6',roughness:.35,side:o.material.side});if(q.get('wire'))o.material.wireframe=true}})
if(q.get('ghosts'))for(const n of q.get('ghosts').split(',')){const o=car.getObjectByName(n);if(o)o.visible=false}
window.addEventListener('resize',()=>r.setSize(innerWidth,innerHeight));car.traverse(o=>{if(o.isMesh)for(const t of Object.values(o.material))if(t?.isTexture)t.anisotropy=8});if(q.get('lit'))car.traverse(o=>{const m=o.material;if(m?.name.endsWith('_light')){m.emissive.setRGB(1,.86,.6);m.emissiveIntensity=9}if(m?.name.endsWith('_screen')){m.emissive.setRGB(1,.62,.2);m.emissiveIntensity=1}})
const only=q.get('only');if(only)car.traverse(o=>{if(o.isMesh&&!only.split(',').includes(o.material.name))o.visible=false})
const hide=q.get('hide');if(hide)car.traverse(o=>{if(o.isMesh&&hide.split(',').includes(o.material.name))o.visible=false})
window.shot=(e,t,fov=30,ortho=0)=>{const a=innerWidth/innerHeight;let c
 if(ortho)c=new T.OrthographicCamera(-ortho*a,ortho*a,ortho,-ortho,.01,50);else c=new T.PerspectiveCamera(fov,a,.02,60)
 c.position.set(...e);c.lookAt(...t);c.updateMatrixWorld();r.render(s,c);return true}
window.car=car;window.T=T;window.ready=true
