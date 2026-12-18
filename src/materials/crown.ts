import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { World, Pt } from '../world'
import { pigmentMap } from './pigment'
import { vert } from './surfaces'

const castings = new Map<string, T.BufferGeometry>()
await Promise.all(
  ['skymall_crown', 'crown_interiors', 'crown_exteriors'].map(async (file) => {
    const { scene } = await new GLTFLoader().loadAsync('/models/' + file + '.glb')
    scene.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.geometry.userData.shared = true
        castings.set(m.name, m.geometry)
      }
    })
  }),
)

export function casting(
  w: World,
  name: string,
  m: T.Material | string,
  x: number,
  y: number,
  z: number,
  sx = 1,
  sy = sx,
  sz = sx,
  yaw = 0,
) {
  const g = castings.get(name)
  if (!g) throw Error('Missing casting ' + name)
  const o = w.mesh(g, m, x, y, z)
  o.scale.set(sx, sy, sz)
  o.rotation.y = yaw
  o.name = name
  return o
}

// Repeated stonework uses one indexed mesh per material, including shadow passes.
export function copies(w: World, name: string, m: T.Material, poses: number[][]) {
  if (!poses.length) return
  const mesh = new T.InstancedMesh(castings.get(name)!, m, poses.length)
  mesh.name = name
  poses.forEach(([x, y, z, sx = 1, sy = sx, sz = sx, a = 0], i) => {
    mesh.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationY(a)
        .scale(new T.Vector3(sx, sy, sz))
        .setPosition(x, y, z),
    )
  })
  mesh.receiveShadow = true
  w.scene.add(mesh)
}

export type Level = { value: number }
export function activity(w: World, base: number, peak = base * 2.7) {
  const intensity = { value: base }
  w.tick(() => (intensity.value = base + (peak - base) * w.resonance.pulse.value))
  return intensity
}

// Integrate a tapered column along the eye ray. The front shell bounds
// the work on screen. Inside the volume switch to its exit surface.
export function shaft(w: World, from: Pt, to: Pt, r0: number, r1: number, c: string, power: Level, edge = c) {
  const a = new T.Vector3(...from),
    b = new T.Vector3(...to)
  const axis = b.clone().sub(a),
    len = axis.length()
  axis.normalize()
  const m = new T.ShaderMaterial({
    uniforms: {
      a: { value: a },
      axis: { value: axis },
      len: { value: len },
      radii: { value: new T.Vector2(r0, r1) },
      inner: { value: new T.Color(c) },
      outer: { value: new T.Color(edge) },
      power,
      tm: w.u.tm,
    },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: vert,
    fragmentShader: `
    varying vec3 wp;uniform vec3 a,axis,inner,outer;
    uniform vec2 radii;uniform float len,tm,power;
    void main(){
      vec3 o=cameraPosition-a,d=normalize(wp-cameraPosition);
      float y=dot(o,axis),dy=dot(d,axis);
      vec3 offset=o-y*axis,ray=d-dy*axis;
      bool inside=y>0.&&y<len&&length(offset)<mix(radii.x,radii.y,y/len)*.99;
      if(inside==gl_FrontFacing)discard;
      float mid=clamp((y-dy*dot(offset,ray)/max(.001,dot(ray,ray)))/len,0.,1.);
      float rad=mix(radii.x,radii.y,mid);
      float span=min(2.*rad/max(.02,length(ray)),len/max(.02,abs(dy)));
      float start=inside?0.:distance(wp,cameraPosition);
      vec3 color=vec3(0.);
      for(int i=0;i<7;i++){
        float t=start+span*(float(i)+.5)/7.;
        float f=(y+t*dy)/len;
        vec3 p=(offset+ray*t)/mix(radii.x,radii.y,clamp(f,0.,1.));
        float r=dot(p,p);
        float falloff=max(0.,1.-r);
        float seam=.8+.2*sin(19.*p.x+13.*p.z+.4*tm+sin(p.y*8.+tm*.15));
        color+=mix(inner,outer,min(1.,r*3.))*falloff*falloff*seam*smoothstep(0.,.07,f)*(1.-smoothstep(.72,1.,f));
      }
      gl_FragColor=vec4(color,power*.14*min(2.1,span/rad));
    }`,
  })
  const obj = w.mesh(new T.CylinderGeometry(r1, r0, len, 24), m)
  obj.position.lerpVectors(a, b, 0.5)
  obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis)
  obj.name = 'Light column'
  w.tick(() => (obj.visible = power.value > 0.001))
  return obj
}

// Seed positions are independent of the scene RNG so that adding dust never
// changes a tree, garment, path or scene dressing elsewhere in the room.
export function dust(
  w: World,
  center: Pt,
  size: Pt,
  tint: string,
  n: number,
  speed = 0.18,
  power = activity(w, 0.76),
  spread = 0.45,
  star = false,
) {
  const g = new T.BufferGeometry()
  const points = Float32Array.from({ length: 3 * n }, (_, i) =>
    T.MathUtils.euclideanModulo(Math.sin(i * 37.178 + center[0] + center[2]) * 4573, 1),
  )
  g.setAttribute('position', new T.BufferAttribute(points, 3))
  const m = new T.ShaderMaterial({
    uniforms: {
      tm: w.u.tm,
      size: { value: new T.Vector3(...size) },
      col: { value: new T.Color(tint) },
      speed: { value: speed },
      power,
      spread: { value: spread },
    },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
    uniform vec3 size;uniform float tm,speed,power,spread; varying float alpha,hue;
    void main(){
      hue=position.x;
      float phase=position.z*63.+position.y*22.;
      float y=fract(position.y+tm*speed*(.44+position.x)/size.y);
      vec3 p=(vec3(position.x,y,position.z)-.5)*size;
      p.xz+=spread*vec2(sin(phase+.44*tm),cos(phase*.41+.26*tm));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      float glow=.5+.5*cos(phase+tm*(.85+position.z));
      alpha=power*glow*glow*smoothstep(.0,.21,min(y,1.-y))*smoothstep(.21,1.5,-mv.z);
      gl_PointSize=clamp((18.+59.*glow)/-mv.z,2.,17.);
    }`,
    fragmentShader: `uniform vec3 col;varying float alpha,hue;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);
      float l=exp(-r*22.)+.18*exp(-r*4.);
      ${star ? 'l+=.41*exp(-abs(p.x*p.y)*84.-r*2.8);' : ''}
      gl_FragColor=vec4(mix(col,col.bgr,.37*hue),l*alpha);
    }`,
  })
  const obj = new T.Points(g, m)
  obj.position.set(...center)
  obj.frustumCulled = false
  obj.name = 'Suspended motes'
  w.scene.add(obj)
  w.tick(() => (obj.visible = power.value > 0.001))
  return obj
}

export function damask(
  w: World,
  c: string,
  x: number,
  y: number,
  z: number,
  width: number,
  h: number,
  yaw = 0,
) {
  const m = w.mat(c, 'velvet', 0.074)
  m.side = T.DoubleSide
  const o = casting(w, 'Damask', m, x, y, z, width, h, Math.min(width, 3.8), yaw)
  o.castShadow = false
  return o
}

export function lens(w: World, x: number, y: number, z: number, r: number, c: string, yaw = 0, tilt = 0) {
  const rim = casting(w, 'Reveal', w.mat('#b88663', 'metal', 0.21), x, y, z, r)
  rim.rotation.order = 'YXZ'
  rim.rotation.set(Math.PI / 2 + tilt, yaw, 0)
  const mat = new T.ShaderMaterial({
    uniforms: {
      c: { value: new T.Color(c) },
      tm: w.u.tm,
      grain: { value: pigmentMap },
      pulse: w.resonance.pulse,
    },
    vertexShader: vert,
    fragmentShader: `
      varying vec2 v;uniform vec3 c;uniform float tm,pulse;uniform sampler2D grain;
      void main(){
        vec2 p=2.*v-1.;float r=length(p);
        float cloud=texture2D(grain,p*.52+vec2(tm*.007,.0)).r;
        vec3 col=c*(1.15-.76*r*r+.48*(cloud-.5)+.46*pulse);
        col+=vec3(.39,.28,.21)*(1.-smoothstep(0.,.74,length(p-vec2(-.18,.16))));
        col+=c*.39*exp(-60.*abs(r-.95));
        gl_FragColor=vec4(col,1.);
      }`,
  })
  const o = w.mesh(new T.CircleGeometry(0.91 * r, 64), mat, x, y, z)
  o.rotation.order = 'YXZ'
  o.rotation.set(tilt, yaw, 0)
  o.translateZ(0.019 * r)
  o.castShadow = false
  const axis = new T.Vector3(0, 0, 1).applyQuaternion(o.quaternion)
  w.glow(c, x + axis.x * 0.3 * r, y + axis.y * 0.3 * r, z + axis.z * 0.3 * r, r * 4, 0.28)
}

export function pillar(w: World, x: number, y: number, z: number, r: number, h: number, c = '#ebc8aa') {
  const o = casting(w, 'Reed', w.mat(c, 'plaster', 0.115), x, y, z, r, h, r)
  const gold = w.mat('#c98b4e', 'metal', 0.29)
  for (const f of [0.059, 0.915, 0.96])
    w.cyl(
      gold,
      x,
      y + h * f,
      z,
      r * (f > 0.95 ? 0.98 : 0.8),
      r * (f > 0.95 ? 0.98 : 0.8),
      Math.min(0.082, h * 0.013),
    )
  return o
}

export function lamp(w: World, x: number, y: number, z: number, r: number, c: string, swing = false) {
  const group = new T.Group()
  group.position.set(x, y + 1, z)
  w.scene.add(group)
  const globe = casting(w, 'Sconce', w.mat(c, 'ceramic', 1.33), 0, -1, 0, r)
  const metal = w.mat('#b97e42', 'metal', 0.4)
  group.add(globe)
  for (const s of [-1, 1]) {
    group.add(w.cyl(metal, 0, -1 + s * 0.53 * r, 0, 0.37 * r, 0.37 * r, 0.079 * r))
  }
  group.add(w.cyl(metal, 0, -1, 0, 0.54 * r, 0.54 * r, 0.035 * r))
  group.add(w.cyl(metal, 0, -0.5, 0, 0.018, 0.018, 1))
  group.add(w.glow(c, 0, -1, 0, 4 * r, 0.45))
  if (swing) w.tick((t) => (group.rotation.z = 0.105 * Math.sin(t * 0.68 + z * 0.55)))
  return group
}

export function ripple(w: World, x: number, y: number, z: number, r: number, tint: string) {
  const m = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { age: w.resonance.age, tint: { value: new T.Color(tint) } },
    vertexShader: vert,
    fragmentShader: `varying vec2 v;uniform float age;uniform vec3 tint;
    void main(){
      float r=length(v*2.-1.),d=r-age*.27;
      float l=exp(-abs(d)*38.)+.42*exp(-abs(d+.095)*49.)+.27*exp(-abs(d)*7.);
      gl_FragColor=vec4(tint,l*smoothstep(0.,.4,age)*(1.-smoothstep(.56,1.,r)));
    }`,
  })
  const o = w.mesh(new T.PlaneGeometry(r * 2, r * 2), m, x, y, z)
  o.rotation.x = -Math.PI / 2
  w.tick(() => (o.visible = w.resonance.age.value < 4))
}
