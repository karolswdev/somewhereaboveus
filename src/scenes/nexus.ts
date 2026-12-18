import { glaze } from '../materials/masks'
import * as T from 'three'
import { casting, copies, dust, shaft } from '../materials/crown'
import { vestment } from '../materials/drapery'
import { spiresGeometry } from '../materials/spiresAssets'
import { beltSpeed } from '../rides'
import type { World } from '../world'
import { flat, pi, pool, ring, sides } from './interiorForms'

const { damp, smoothstep } = T.MathUtils
const { sin, cos } = Math
const shop = ['pyramids', 'wardrobe', 'organ', 'masks', 'villa', 'gallery', 'spires', 'sanctum']
const hues = ['#ff98af', '#ab96ff', '#6be8fa', '#ffb573', '#ff8339', '#89caff', '#ffd49d', '#ff485e']

function miniature(w: World, i: number) {
  const piece = new T.Group()
  const gold = w.mat('#e6ab5c', 'metal', 0.56)
  const lit = flat(w, hues[i], 1.58)
  if (i === 0) {
    for (let k = 0; k < 4; k++) {
      const x = (k - 1.5) * 0.59,
        y = (k % 2) * 0.25
      const stone = w.cyl(
        w.mat(k % 2 ? '#dc7e92' : '#c26793', 'ceramic', 0.23),
        x,
        y * 0.5,
        0,
        0,
        0.61,
        1 + y,
        4,
      )
      stone.rotation.y = 0.27 * k + 0.34
      piece.add(stone, w.ball(gold, x, 0.56 + y, 0, 0.069))
    }
  } else if (i === 1) {
    const robe = vestment(w, 'Vigil', '#6750bd')
    robe.material.emissiveIntensity = 0.33
    robe.position.y = -0.83
    piece.add(robe)
  } else if (i === 2) {
    for (let k = 0; k < 5; k++) {
      const arc = ring(w, k % 2 ? gold : flat(w, hues[k], 1.4), 0, 0, 0, 0.55 + k * 0.103, 0.018)
      arc.rotation.set(0.32 * k, 0.55 * k, 0.74 * k)
      piece.add(arc)
    }
    const shard = w.mesh(new T.OctahedronGeometry(0.27), lit)
    shard.scale.y = 2.84
    piece.add(shard)
  } else if (i === 3) {
    const mask = w.mesh(spiresGeometry('AlabasterVeil'), glaze(w.resonance.pulse))
    mask.scale.setScalar(1.8)
    piece.add(mask)
    const nimbus = ring(w, gold, 0, 0.15, -0.38, 0.79, 0.016)
    nimbus.rotation.x = 0
    piece.add(nimbus)
  } else if (i === 4) {
    piece.add(w.ball(lit, 0, 0, 0, 0.49))
    const crescent = new T.Shape()
    crescent.absarc(0, 0, 0.31, pi / 2, 1.5 * pi, false)
    crescent.quadraticCurveTo(-0.34, 0, 0, 0.31)
    piece.add(
      w.mesh(
        new T.ExtrudeGeometry(crescent, { depth: 0.025, bevelSize: 0.014, bevelThickness: 0.012 }),
        flat(w, '#deefff', 1.64),
        0.91,
        0.36,
        0,
      ),
    )
    const orbit = ring(w, gold, 0, 0, 0, 1.12, 0.014)
    orbit.rotation.y = 0.27
    orbit.rotation.z = 0.51
    piece.add(orbit)
  } else if (i === 5) {
    const veil = new T.ShaderMaterial({
      uniforms: { tm: w.u.tm },
      transparent: true,
      side: T.DoubleSide,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float tm;varying vec2 v;void main(){
        float line=sin(v.x*79.+sin(v.y*2.+4.*tm+v.x*19.));
        float a=.44+.24*line+.15*sin(v.x*122.+v.y*6.+tm*5.);
        gl_FragColor=vec4(.54,.84,1.45,a*smoothstep(.0,.13,min(v.x,1.-v.x)));}`,
    })
    piece.add(w.mesh(new T.PlaneGeometry(1.7, 1.61), veil), ring(w, lit, 0, -0.8, 0, 0.83, 0.051))
  } else if (i === 6) {
    for (let j = 0; j < 9; j++) {
      const h = 1.05 + 0.81 * sin(j * 2.35) ** 2
      piece.add(
        casting(
          w,
          'Lance',
          w.mat(j % 2 ? '#dab2a7' : '#cebbc8', 'ceramic', 0.33),
          sin(j * 3.48) * 0.82,
          -0.79,
          0.32 * cos(j * 3.48),
          0.17,
          h,
          0.17,
        ),
      )
    }
  } else {
    piece.add(w.box(w.mat('#230f31', 'metal'), 0, 0, 0, 0.43, 1.58, 0.46))
    for (const s of sides)
      piece.add(w.box(s === 1 ? lit : flat(w, '#a552ff', 2), 0, s * 0.14, 0.25, 2.77, 0.028, 0.03))
  }
  return piece
}

export function cabinet(w: World, s: number, z: number, index: number, upper: boolean) {
  const i = upper ? (index + 4) % 8 : index
  const y = upper ? 5.2 : 0,
    x = 15.45 * s,
    c = hues[i],
    gold = w.mat('#bd834b', 'metal', 0.37)
  const top = y + 3.99
  const lining = w.box(w.mat('#341e36', 'cloth', 0.15), s * 16.36, y + 2, z, 0.2, 4, 4.4)
  lining.receiveShadow = false
  w.box('#89645b', x, y + 0.27, z, 1.89, 0.54, 4.35)
  w.box(gold, x, y + 0.51, z, 1.94, 0.09, 4.38)
  w.box(gold, x, top, z, 1.87, 0.15, 4.32)
  for (const a of sides) {
    w.box('#633840', x, y + 2, z + 2.1 * a, 1.8, 3.98, 0.17)
    w.cyl(gold, x - s * 0.89, y + 2.21, z + 2.08 * a, 0.058, 0.058, 3.45, 12)
  }
  const illumination = { value: 0.22 }
  const pane = new T.ShaderMaterial({
    uniforms: { hue: { value: new T.Color(c) }, illumination, tm: w.u.tm },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `varying vec3 n,v;varying vec2 q;
      void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 n,v;varying vec2 q;uniform vec3 hue;uniform float illumination,tm;
      void main(){
        vec2 st=abs(2.*q-1.);
        float rim=pow(max(st.x,st.y),21.);
        float glint=pow(1.-abs(dot(normalize(n),normalize(v))),4.);
        float silk=sin(q.x*20.+q.y*2.+.26*tm);
        vec3 col=hue*(rim*.45+.03*silk*silk)*illumination+vec3(.17,.18,.27)*glint;
        gl_FragColor=vec4(col,1.);
      }`,
  })
  casting(w, 'Boutique', pane, x - s * 0.94, y + 0.63, z, 1, 1, 1, s === 1 ? 0 : pi)
  casting(
    w,
    'Reliquary',
    w.mat(i === 4 ? '#161c39' : '#856158', 'ceramic', 0.18),
    x,
    y + 0.55,
    z,
    1.12,
    0.65,
    1.12,
  )
  ring(w, flat(w, c, 1.29), x, y + 1.063, z, 0.68, 0.022)
  w.box(flat(w, c, 1.24), x, top - 0.12, z, 0.15, 0.058, 3.84)
  const piece = miniature(w, i)
  if (i === 1 || i === 3 || i === 6)
    piece.traverse((child) => {
      if (child instanceof T.Mesh) child.castShadow = false
    })
  if (i === 0) {
    w.mist('#eb88b9', x, y + 1.53, z, 2.1, 1.08, 0.41)
    dust(w, [x, y + 1.49, z], [0.86, 0.97, 2.95], '#ffa890', 71, 0.17, illumination, 0.16)
  }
  if (i === 2) dust(w, [x, y + 2.01, z], [1.06, 2.27, 2.42], '#aafeff', 55, 0.24, illumination, 0.17, true)
  if (i === 4 || i === 5) {
    const basin = w.cyl(
      w.mat(i === 4 ? '#120f25' : '#6157ea', 'metal', 0.62),
      x,
      y + 1.093,
      z,
      0.83,
      0.68,
      0.054,
      48,
    )
    basin.castShadow = false
  }
  piece.name = 'Cabinet ' + shop[i]
  w.scene.add(piece)
  const halo = w.glow(c, x + s * 0.72, y + 2.12, z, 4.6, 0.41)
  // Keep the backlight parallel to the lining even when viewed obliquely.
  w.tick(() => halo.rotation.set(0, (-s * pi) / 2, 0))
  const u = (halo.material as T.ShaderMaterial).uniforms
  const haze = shaft(w, [x, top - 0.13, z], [x, y + 0.62, z], 0.41, 1.31, c, illumination)
  pool(w, c, x - s * 0.93, y + 0.034, z, 2.98, 3.4, 0.33)
  w.solid(s * 15.65, z, 2.62, 4.49, y - 0.1, y + 4.32)
  let phase = 0,
    near = 0,
    heard = false
  w.tick((t, dt) => {
    const p = w.camera.position
    const d = Math.hypot(p.x - (x - 1.07 * s), p.z - z, p.y - y - 1.72)
    const memory = w.visited.has(shop[i])
    near = damp(near, 1 - smoothstep(d, 0.86, 2.65), 3, dt)
    if (d < 2.6 && !heard) {
      w.play('glass', { x, y: y + 2.1, z }, 0.64)
      heard = true
    }
    if (d > 3.36) heard = false
    const light = (illumination.value =
      0.145 + 0.32 * near + 0.16 * w.resonance.pulse.value + (memory ? 0.19 : 0))
    piece.userData.near = near
    piece.userData.remembered = memory
    if (memory) {
      u.col.value.set('#ff9b67')
      pane.uniforms.hue.value.set('#ffad75')
    }
    u.strength.value = light * 1.82
    phase += dt * (1 - 0.64 * near)
    const a = phase + i
    piece.position.set(x, y + 2.1 + (0.078 + 0.062 * near) * sin(a * 0.88), z)
    piece.rotation.y = (-s * pi) / 2 + (i === 2 || i === 6 ? a * 0.28 : 0.26 * sin(a * 0.63))
    if (i === 4) piece.rotation.z = a * 0.25
    if (i === 5) piece.position.y = y + 1.94 + 0.021 * sin(a)
    if (i === 7) {
      piece.children[1].position.y = 0.12 + 0.094 * sin(a * 0.65)
      piece.children[2].position.y = -0.12 - 0.094 * sin(a * 0.65)
    }
    if (i === 2) piece.rotation.x = 0.39 * cos(a * 0.46)
    if (i === 0)
      for (let k = 1; k < 8; k += 2)
        piece.children[k].position.y = 0.61 + (((k - 1) / 2) % 2) * 0.25 + 0.09 * sin(a + k)
    const hidden = d > 34 || (p.y > 5.2 !== upper && Math.abs(p.x) > 9)
    piece.visible = !hidden
    halo.visible = !hidden
    haze.visible = !hidden
  })
}

export function balcony(w: World, s: number) {
  const metal = w.mat('#c98b57', 'metal', 0.39),
    stone = w.mat('#e1cbb4', 'plaster', 0.19)
  const piers = Array.from({ length: 10 }, (_, i) => [9 * s, 0, -27 + i * 6])
  copies(
    w,
    'Pier',
    stone,
    piers.map(([x, , z]) => [x, 0.35, z]),
  )
  copies(w, 'Shoe', stone, piers)
  copies(
    w,
    'Fan',
    metal,
    piers.map(([x, , z]) => [x, 3.66, z]),
  )
  const glow = flat(w, '#ffb96c', 1.54)
  for (const [x, , z] of piers) {
    w.cyl(glow, x, 0.41, z, 0.39, 0.39, 0.06, 24)
    pool(w, '#ffad6e', x, 0.04, z, 1.9, 1.85, 0.48)
    shaft(w, [x - s * 0.38, 0.41, z], [x - s * 0.39, 3.34, z], 0.24, 0.58, '#ffb876', { value: 0.17 })
  }
  const glass = new T.MeshPhongMaterial({
    color: '#664057',
    specular: '#ffb282',
    transparent: true,
    opacity: 0.43,
    side: T.DoubleSide,
    depthWrite: false,
  })
  for (let i = 0; i < 9; i++) {
    const z = (i - 4) * 6
    // Keep the grazing ribbon independent of shadows projected through the opposite arcade.
    const band = casting(
      w,
      'Cornice',
      w.mat('#ce5824', 'plaster', 0.47),
      s * 9,
      4.02,
      z,
      1,
      1,
      1,
      s < 0 ? pi : 0,
    )
    band.receiveShadow = false
    casting(w, 'Smoke', glass, s * 9, 5.25, z, 1, 1, 1, s < 0 ? pi : 0)
    for (const [h, r, offset] of [
      [4.25, 0.04, 0.405],
      [5.16, 0.047, 0.494],
      [6.08, 0.054, 0.16],
      [5.36, 0.026, 0.16],
    ]) {
      const path = Array.from({ length: 9 }, (_, k): [number, number, number] => [
        s * (9 - offset - (h > 5.2 ? 0.15 : 0.105) * sin((pi * k) / 8) ** 2),
        h,
        z - 3 + k * 0.75,
      ])
      w.tube(h === 4.25 ? glow : metal, path, r, 10).castShadow = false
    }
    for (let j = -2; j <= 2; j++)
      w.cyl(metal, s * (8.84 - 0.15 * cos((pi * j) / 6) ** 2), 5.64, z + j, 0.026, 0.035, 0.92, 8)
  }
}

export function witnesses(w: World, s: number) {
  const rider = w.figure(s * 6.37, 0, -14, s > 0 ? '#ea8952' : '#ba94f3', 0)
  rider.name = s > 0 ? 'Ascending' : 'Descending'
  const watcher = w.figure(s * 9.52, 5.2, s * 5.8, s < 0 ? '#ffc886' : '#c495ff', -s * 1.29)
  const walker = w.figure(s * 5, 0, 10 * s, s < 0 ? '#b883fc' : '#ffb75a', pi, undefined, 1, true)
  let clock = 0
  w.tick((t, dt) => {
    const witness = w.witness.value
    clock += dt * (1 - witness)
    const a = 0.132 * clock + s * 0.86
    walker.position.z = s * (6 + 4 * cos(a))
    const yaw = pi * (0.5 + 0.5 * Math.tanh(s * sin(a) * 7))
    walker.rotation.y = yaw + witness * Math.atan2(sin((-s * pi) / 2 - yaw), cos((-s * pi) / 2 - yaw)) * 0.69
    watcher.rotation.y = -s * (1.3 + 0.36 * witness)
    watcher.rotation.x = 0.19 + 0.12 * witness
    // Follow one tread through the incline, then glide along each landing.
    const pitch = 13 / 36
    const run =
      T.MathUtils.euclideanModulo(t * beltSpeed + (s === 1 ? 17 : 31) * pitch, 66 * pitch) - 14 * pitch
    const along = s === 1 ? run : 13 - run
    const level = T.MathUtils.clamp(along, 0, 13)
    rider.position.set(s * 6.37, 0.022 + 0.4 * level, -14 - along)
    const robe = rider.children[0] as T.Mesh
    robe.position.y = 0.052 * smoothstep(level, 0, 0.31) * (1 - smoothstep(level, 12.69, 13))
    rider.rotation.y = s === 1 ? pi : 0
    const fade = smoothstep(run, -5, -3) * (1 - smoothstep(run, 16, 19))
    const cloth = robe.material as T.Material
    cloth.transparent = true
    cloth.opacity = fade
    rider.visible = fade > 0.005
    rider.children[1].visible = fade > 0.5
  })
}

export function awakening(w: World, x: number, z: number) {
  const light = { value: 0 },
    spark = { value: 0 }
  const target: [number, number, number] = [0, 11.9, -1.6]
  shaft(w, [x, 0.04, z], target, 2.3, 0.86, '#ffbd5b', light, '#ab7aff')
  dust(w, [x, 3.15, z], [4.3, 6.3, 4.3], '#ffe5a8', 384, 0.83, spark)
  let held = 0,
    until = -1,
    previous = -100
  const last = new T.Vector3()
  w.tick((t, dt) => {
    const p = w.camera.position
    const on = Math.hypot(p.x - x, p.z - z) < 2.53 && p.y < 2.3
    const resting = p.distanceToSquared(last) < (0.33 * dt) ** 2
    held = on && resting ? held + dt : 0
    last.copy(p)
    if (on && (held >= 1.5 || previous !== w.resonance.start)) {
      if (until < t) w.play('witness', { x, y: 1, z }, 1)
      until = t + 3.9
    }
    previous = w.resonance.start
    const v = (spark.value = damp(spark.value, until > t ? 1 : 0, 2.2, dt))
    light.value = 0.58 * v
    w.witness.value = Math.max(w.witness.value, v)
  })
}
