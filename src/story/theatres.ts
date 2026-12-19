import * as T from "three";

export interface TheatrePiece {
  group: T.Group;
  animate: (time: number, progress: number, branch: number) => void;
}

const _m = new T.Matrix4();
const _q = new T.Quaternion();
const _e = new T.Euler();
const _v = new T.Vector3();
const _s = new T.Vector3();
const _c = new T.Color();
const _c2 = new T.Color();
const UP = new T.Vector3(0, 1, 0);

const clamp = (x: number, a = 0, b = 1): number => (x < a ? a : x > b ? b : x);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const ss = (a: number, b: number, x: number): number => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function xf(
  g: T.BufferGeometry,
  x = 0, y = 0, z = 0,
  rx = 0, ry = 0, rz = 0,
  sx = 1, sy = 1, sz = 1
): T.BufferGeometry {
  _e.set(rx, ry, rz);
  _q.setFromEuler(_e);
  _v.set(x, y, z);
  _s.set(sx, sy, sz);
  _m.compose(_v, _q, _s);
  g.applyMatrix4(_m);
  return g;
}

function tint(
  g: T.BufferGeometry,
  fn: (x: number, y: number, z: number, out: T.Color) => void
): T.BufferGeometry {
  const p = g.getAttribute("position");
  const arr = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    fn(p.getX(i), p.getY(i), p.getZ(i), _c);
    arr[i * 3] = _c.r;
    arr[i * 3 + 1] = _c.g;
    arr[i * 3 + 2] = _c.b;
  }
  g.setAttribute("color", new T.Float32BufferAttribute(arr, 3));
  return g;
}

function merge(geos: T.BufferGeometry[], withColor = false): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  let total = 0;
  for (const src of geos) {
    const g = src.index ? src.toNonIndexed() : src;
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    total += g.getAttribute("position").count;
    parts.push(g);
    if (g !== src) src.dispose();
  }
  const pos = new Float32Array(total * 3);
  const nrm = new Float32Array(total * 3);
  const uv = new Float32Array(total * 2);
  const col = withColor ? new Float32Array(total * 3) : null;
  let off = 0;
  for (const g of parts) {
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    const u = g.getAttribute("uv");
    const c = col ? g.getAttribute("color") : null;
    for (let i = 0; i < p.count; i++) {
      const i3 = (off + i) * 3;
      const i2 = (off + i) * 2;
      pos[i3] = p.getX(i); pos[i3 + 1] = p.getY(i); pos[i3 + 2] = p.getZ(i);
      nrm[i3] = n.getX(i); nrm[i3 + 1] = n.getY(i); nrm[i3 + 2] = n.getZ(i);
      if (u) { uv[i2] = u.getX(i); uv[i2 + 1] = u.getY(i); }
      if (col) {
        if (c) { col[i3] = c.getX(i); col[i3 + 1] = c.getY(i); col[i3 + 2] = c.getZ(i); }
        else { col[i3] = 1; col[i3 + 1] = 1; col[i3 + 2] = 1; }
      }
    }
    off += p.count;
    g.dispose();
  }
  const out = new T.BufferGeometry();
  out.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new T.Float32BufferAttribute(nrm, 3));
  out.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  if (col) out.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  return out;
}

const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): T.BufferGeometry =>
  xf(new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
const cyl = (rt: number, rb: number, h: number, seg = 16, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0): T.BufferGeometry =>
  xf(new T.CylinderGeometry(rt, rb, h, seg), x, y, z, rx, ry, rz);
const ext = (sh: T.Shape, depth: number, bv = 0.008, seg = 18): T.BufferGeometry =>
  xf(new T.ExtrudeGeometry(sh, { depth, bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv * 0.85, bevelSegments: 2, curveSegments: seg }), 0, 0, -depth * 0.5);

function mkMesh(g: T.BufferGeometry, m: T.Material): T.Mesh {
  const o = new T.Mesh(g, m);
  if (m instanceof T.MeshStandardMaterial && !m.transparent) {
    o.castShadow = true;
    o.receiveShadow = true;
  }
  return o;
}

function mkMats() {
  return {
    lacquer: new T.MeshStandardMaterial({ color: 0x191522, roughness: 0.22, metalness: 0.28, emissive: 0x141020, emissiveIntensity: 0.26 }),
    lacquerVC: new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.34, metalness: 0.16, emissive: 0x16111e, emissiveIntensity: 0.24 }),
    brass: new T.MeshStandardMaterial({ color: 0xd1a354, roughness: 0.28, metalness: 0.86, emissive: 0x33220b, emissiveIntensity: 0.22 }),
    bronze: new T.MeshStandardMaterial({ color: 0x6b5031, roughness: 0.38, metalness: 0.78, emissive: 0x1d1308, emissiveIntensity: 0.18 }),
    ivory: new T.MeshStandardMaterial({ color: 0xeee2cc, roughness: 0.42, metalness: 0.08, emissive: 0x453826, emissiveIntensity: 0.28 }),
    glass: new T.MeshStandardMaterial({ color: 0x1a2636, roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.76, emissive: 0x141f30, emissiveIntensity: 0.32 }),
    amber: new T.MeshStandardMaterial({ color: 0xffd788, roughness: 0.22, metalness: 0.08, emissive: 0xff9f2e, emissiveIntensity: 1.7, side: T.DoubleSide }),
  };
}

function addPlinth(lac: T.BufferGeometry[], brs: T.BufferGeometry[], w: number, h: number, d: number): void {
  lac.push(box(w, h * 0.56, d, 0, h * 0.28, 0), box(w - 0.08, h * 0.44, d - 0.08, 0, h * 0.78, 0));
  brs.push(box(w - 0.04, 0.014, d - 0.04, 0, h * 0.57, 0), box(w - 0.1, 0.012, d - 0.1, 0, h - 0.004, 0));
}

function archShape(rw: number, sh: number, ah: number, hole = 0): T.Shape {
  const s = new T.Shape();
  s.moveTo(-rw, 0);
  s.lineTo(-rw, sh);
  s.absellipse(0, sh, rw, ah, Math.PI, 0, true, 0);
  s.lineTo(rw, 0);
  s.closePath();
  if (hole > 0) {
    const p = new T.Path();
    const iw = rw - hole;
    const ih = ah - hole;
    p.moveTo(-iw, hole);
    p.lineTo(iw, hole);
    p.lineTo(iw, sh);
    p.absellipse(0, sh, iw, ih, 0, Math.PI, false, 0);
    p.closePath();
    s.holes.push(p);
  }
  return s;
}

function buildLobby(): TheatrePiece {
  const group = new T.Group();
  const M = mkMats();
  const lac: T.BufferGeometry[] = [];
  const brs: T.BufferGeometry[] = [];
  addPlinth(lac, brs, 2.26, 0.14, 0.90);
  const mirrorFloor = mkMesh(box(1.96, 0.008, 0.68, 0, 0.144, 0.02), M.glass);
  group.add(mirrorFloor);

  // Tall arched amber window assembly (right side) & rear wrought balcony + stair truss
  const wx = 0.56, wz = -0.18;
  lac.push(
    xf(ext(archShape(0.49, 1.94, 0.46, 0.08), 0.28, 0.012), wx, 0.14, wz),
    box(1.08, 0.075, 0.58, wx, 1.45, -0.05),
    box(0.08, 1.32, 0.26, 0.11, 0.80, wz),
    box(0.08, 1.32, 0.26, 1.01, 0.80, wz),
    box(0.96, 0.08, 0.24, wx, 0.18, wz)
  );
  brs.push(
    xf(ext(archShape(0.43, 1.93, 0.40, 0.024), 0.30, 0.004), wx, 0.15, wz),
    box(1.10, 0.02, 0.022, wx, 1.49, 0.245),
    box(0.02, 2.24, 0.04, wx, 1.32, wz),
    box(0.016, 2.10, 0.036, wx - 0.19, 1.24, wz),
    box(0.016, 2.10, 0.036, wx + 0.19, 1.24, wz)
  );
  for (const my of [0.62, 1.04, 1.50, 1.88, 2.18]) brs.push(box(0.84, 0.018, 0.04, wx, my, wz));
  // Rear balcony rail & structural diagonal stair carriage
  brs.push(box(0.92, 0.022, 0.022, wx, 1.86, -0.35), box(0.92, 0.018, 0.022, wx, 1.50, -0.35));
  for (let i = 0; i < 7; i++) brs.push(cyl(0.008, 0.008, 0.36, 8, wx - 0.42 + i * 0.14, 1.68, -0.35));
  brs.push(
    box(1.48, 0.045, 0.045, -0.44, 0.80, -0.34, 0, 0, 0.84),
    box(1.48, 0.026, 0.026, -0.44, 0.62, -0.34, 0, 0, 0.84),
    cyl(0.022, 0.028, 1.24, 10, -0.04, 0.76, -0.34),
    cyl(0.018, 0.024, 0.66, 10, -0.58, 0.47, -0.34)
  );

  // Glowing amber window core & soft additive bloom aura
  const paneGeo = xf(ext(archShape(0.41, 1.91, 0.38), 0.018, 0), wx, 0.16, wz);
  const paneMat = M.amber.clone();
  const auraMat = new T.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  group.add(
    mkMesh(paneGeo, paneMat),
    mkMesh(xf(ext(archShape(0.39, 1.89, 0.36), 0.004, 0), wx, 0.17, wz + 0.07), auraMat)
  );

  // Pair of sculpted muddy boots on the glowing sill
  const bootGeos: T.BufferGeometry[] = [];
  const mkBoot = (bx: number, bz: number, ry: number): void => {
    const p: T.BufferGeometry[] = [
      box(0.095, 0.024, 0.25, 0, 0.012, 0.02),
      box(0.086, 0.032, 0.082, 0, 0.016, -0.072),
      xf(new T.SphereGeometry(0.048, 12, 10), 0, 0.052, 0.082, 0, 0, 0, 0.96, 0.72, 1.45),
      box(0.084, 0.064, 0.12, 0, 0.056, 0.01),
      cyl(0.046, 0.050, 0.19, 12, 0, 0.155, -0.032, 0.08),
      xf(new T.TorusGeometry(0.047, 0.011, 8, 16), 0, 0.246, -0.022, Math.PI * 0.5 + 0.08),
      // Mud clumps & spatter along sole, heel, and toe
      xf(new T.DodecahedronGeometry(0.024, 0), 0.038, 0.022, 0.09, 0.4, 0.6, 0, 1.3, 0.55, 1.1),
      xf(new T.DodecahedronGeometry(0.022, 0), -0.04, 0.02, 0.02, 0.2, 1.1, 0, 1.2, 0.5, 1.3),
      xf(new T.DodecahedronGeometry(0.02, 0), 0.025, 0.018, -0.085, 0.7, 0.3, 0, 1.2, 0.48, 1.0),
      cyl(0.044, 0.048, 0.008, 10, 0.05, 0.004, 0.05)
    ];
    for (let k = 0; k < 4; k++) {
      const ey = 0.095 + k * 0.032;
      brs.push(
        xf(cyl(0.006, 0.006, 0.008, 6, 0.024, ey, 0.024, Math.PI * 0.5), bx, 1.49, bz, 0, ry),
        xf(cyl(0.006, 0.006, 0.008, 6, -0.024, ey, 0.024, Math.PI * 0.5), bx, 1.49, bz, 0, ry)
      );
    }
    const g = merge(p);
    tint(g, (_x, y, _z, out) => {
      const m = ss(0.012, 0.095, y);
      out.setRGB(lerp(0.15, 0.30, m), lerp(0.11, 0.19, m), lerp(0.07, 0.13, m));
    });
    bootGeos.push(xf(g, bx, 1.49, bz, 0, ry));
  };
  mkBoot(0.36, 0.04, 0.22);
  mkBoot(0.68, 0.07, -0.26);
  group.add(mkMesh(merge(lac), M.lacquer), mkMesh(merge(brs), M.brass), mkMesh(merge(bootGeos, true), M.lacquerVC));

  // 9 cantilevered dark-glass treads + brass bindings + ivory reflected steps + amber riser strips
  const N = 9;
  const gTread = new T.InstancedMesh(box(0.20, 0.036, 0.42), M.glass, N);
  const bTrim = new T.InstancedMesh(box(0.214, 0.014, 0.432), M.brass, N);
  const iRefl = new T.InstancedMesh(box(0.186, 0.030, 0.38), M.ivory, N);
  const rGlowMat = M.amber.clone();
  const rGlow = new T.InstancedMesh(box(0.17, 0.009, 0.016), rGlowMat, N);
  for (const im of [gTread, bTrim, iRefl, rGlow]) {
    im.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(im);
  }

  return {
    group,
    animate(time, progress, branch) {
      const p = clamp(progress);
      const b1 = branch === 1 ? 1 : 0;
      const pulse = 0.5 + 0.5 * Math.sin(time * 1.4);
      paneMat.emissive.setHex(b1 ? 0xd98468 : 0xff9e2c);
      paneMat.emissiveIntensity = lerp(1.35, 2.35, p) + pulse * 0.18;
      auraMat.color.setHex(b1 ? 0xc278d6 : 0xffb347);
      auraMat.opacity = lerp(0.10, 0.26, p) + pulse * 0.03;
      rGlowMat.emissiveIntensity = lerp(0.55, 1.9, p);

      for (let i = 0; i < N; i++) {
        const t = i / (N - 1);
        const sx = lerp(-0.94, -0.06, t);
        const sy = lerp(0.24, 1.36, t);
        const extAmt = ss(i * 0.068, i * 0.068 + 0.38, p);
        const breath = Math.sin(time * 1.5 - i * 0.55) * 0.012;
        const gz = lerp(-0.22, 0.19, extAmt) + breath;
        const tilt = b1 * extAmt * 0.065 * Math.sin(time * 1.1 + i * 0.5);

        _e.set(0, 0, tilt * 0.3); _q.setFromEuler(_e); _s.set(1, 1, 1);
        _v.set(sx, sy, gz); _m.compose(_v, _q, _s); gTread.setMatrixAt(i, _m);
        _v.set(sx, sy + 0.014, gz); _m.compose(_v, _q, _s); bTrim.setMatrixAt(i, _m);

        const rDrop = lerp(0.044, b1 ? 0.095 : 0.056, extAmt);
        const rz = lerp(-0.22, b1 ? 0.11 : 0.16, extAmt) - breath * 0.7;
        _e.set(b1 * extAmt * 0.08, 0, -tilt); _q.setFromEuler(_e);
        _v.set(sx, sy - rDrop, rz); _m.compose(_v, _q, _s); iRefl.setMatrixAt(i, _m);

        _e.set(0, 0, 0); _q.setFromEuler(_e);
        _v.set(sx, sy - 0.018, gz + 0.205); _m.compose(_v, _q, _s); rGlow.setMatrixAt(i, _m);
      }
      gTread.instanceMatrix.needsUpdate = true;
      bTrim.instanceMatrix.needsUpdate = true;
      iRefl.instanceMatrix.needsUpdate = true;
      rGlow.instanceMatrix.needsUpdate = true;
    },
  };
}

function moonGeo(r: number, phase: number): T.BufferGeometry {
  const s = new T.Shape();
  if (Math.abs(phase) > 0.25) {
    const dir = Math.sign(phase);
    const ox = dir * r * 0.44;
    const ir = r * 0.86;
    const ix = Math.sqrt(Math.max(0.0001, r * r - (r * 0.82) * (r * 0.82)));
    void ix;
    s.absarc(0, 0, r, -Math.PI * 0.42, Math.PI * 0.42, false);
    s.absarc(ox, 0, ir, Math.PI * 0.34, -Math.PI * 0.34, true);
    s.closePath();
    if (dir < 0) return xf(ext(s, 0.022, 0.006, 20), 0, 0, 0, 0, Math.PI, 0);
    return ext(s, 0.022, 0.006, 20);
  }
  s.absarc(0, 0, r, 0, Math.PI * 2, false);
  const g1 = ext(s, 0.024, 0.007, 24);
  const s2 = new T.Shape();
  s2.absarc(0, 0, r * 0.62, 0, Math.PI * 2, false);
  return merge([g1, ext(s2, 0.034, 0.004, 20)]);
}

function buildCurtain(): TheatrePiece {
  const group = new T.Group();
  const M = mkMats();
  const lac: T.BufferGeometry[] = [];
  const brs: T.BufferGeometry[] = [];
  addPlinth(lac, brs, 2.24, 0.14, 0.84);

  // Twin Art-Deco fluted pilasters, rear counterweight bars & proscenium arch crown
  for (const sx of [-1.02, 1.02]) {
    lac.push(box(0.14, 2.08, 0.24, sx, 1.18, -0.10), box(0.20, 0.14, 0.32, sx, 0.21, -0.10));
    brs.push(
      box(0.024, 2.04, 0.26, sx - Math.sign(sx) * 0.06, 1.18, -0.10),
      box(0.18, 0.04, 0.28, sx, 2.22, -0.10),
      cyl(0.012, 0.012, 2.02, 8, sx * 0.96, 1.16, -0.30),
      cyl(0.036, 0.036, 0.16, 10, sx * 0.96, 0.42, -0.30)
    );
  }
  const archTop = new T.Shape();
  archTop.moveTo(-1.12, 0);
  archTop.absellipse(0, 0, 1.12, 0.42, Math.PI, 0, true, 0);
  archTop.lineTo(0.96, 0);
  archTop.absellipse(0, 0, 0.96, 0.24, 0, Math.PI, false, 0);
  archTop.closePath();
  lac.push(xf(ext(archTop, 0.22, 0.01, 28), 0, 2.16, -0.10));
  brs.push(xf(ext(archTop, 0.04, 0.006, 28), 0, 2.16, 0.03), xf(ext(archTop, 0.04, 0.006, 28), 0, 2.16, -0.23));
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.24;
    brs.push(box(0.018, 0.24, 0.05, Math.sin(a) * 0.36, 2.40 + Math.cos(a) * 0.06, -0.10, 0, 0, -a));
  }

  // Vintage Art-Deco Ribbon Microphone at center front
  const mz = 0.10;
  lac.push(
    cyl(0.15, 0.21, 0.07, 8, 0, 0.175, mz),
    cyl(0.09, 0.13, 0.05, 8, 0, 0.23, mz),
    cyl(0.020, 0.024, 0.70, 12, 0, 0.60, mz),
    cyl(0.072, 0.072, 0.22, 16, 0, 1.16, mz)
  );
  brs.push(
    cyl(0.034, 0.034, 0.06, 12, 0, 0.62, mz),
    cyl(0.028, 0.028, 0.04, 12, 0, 0.96, mz),
    // U-yoke cradle & thumbscrews
    box(0.21, 0.022, 0.026, 0, 0.99, mz),
    box(0.020, 0.22, 0.026, -0.098, 1.10, mz),
    box(0.020, 0.22, 0.026, 0.098, 1.10, mz),
    cyl(0.018, 0.018, 0.032, 10, -0.118, 1.16, mz, 0, 0, Math.PI * 0.5),
    cyl(0.018, 0.018, 0.032, 10, 0.118, 1.16, mz, 0, 0, Math.PI * 0.5),
    // Rear braided mic cable curving to floor jack
    new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(0, 0.95, mz - 0.02), new T.Vector3(0.06, 0.62, -0.06),
      new T.Vector3(-0.08, 0.34, -0.16), new T.Vector3(0.04, 0.15, -0.22),
    ]), 24, 0.008, 8, false),
    cyl(0.024, 0.028, 0.03, 10, 0.04, 0.155, -0.22)
  );
  // Horizontal Art-Deco ribbon mic louver rings & vertical front/rear spines
  for (let i = 0; i < 6; i++) {
    const ry = 1.05 + i * 0.044;
    const rr = 0.076 + Math.sin((i / 5) * Math.PI) * 0.014;
    brs.push(xf(new T.TorusGeometry(rr, 0.007, 8, 20), 0, ry, mz, Math.PI * 0.5));
  }
  brs.push(
    box(0.018, 0.28, 0.185, 0, 1.16, mz),
    cyl(0.056, 0.074, 0.036, 16, 0, 1.30, mz),
    cyl(0.034, 0.044, 0.03, 16, 0, 1.33, mz)
  );

  // Single glowing resonator pipe blooming from the crown of the ribbon mic
  const pipeGlassMat = M.glass.clone();
  pipeGlassMat.opacity = 0.44;
  const pipeCoreMat = new T.MeshStandardMaterial({ color: 0xffe4aa, roughness: 0.2, emissive: 0xffa73b, emissiveIntensity: 0.12 });
  const pipeHaloMat = new T.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const pipeCore = mkMesh(cyl(0.012, 0.015, 0.34, 12, 0, 1.24, mz), pipeCoreMat);
  const pipeHalo = mkMesh(cyl(0.048, 0.032, 0.36, 16, 0, 1.27, mz), pipeHaloMat);
  const pipeRing = mkMesh(xf(new T.TorusGeometry(0.06, 0.006, 8, 24), 0, 1.38, mz, Math.PI * 0.5), pipeHaloMat);
  group.add(mkMesh(cyl(0.025, 0.026, 0.24, 14, 0, 1.38, mz), pipeGlassMat), pipeCore, pipeHalo, pipeRing);

  // The seven working moons have a second company hanging in the wings.
  const extras = new T.InstancedMesh(new T.CircleGeometry(.032, 12), new T.MeshBasicMaterial(), 173);
  const pin = new T.Matrix4(), spark = new T.Color();
  for(let i=0;i<173;i++){
    const col=i%23, row=Math.floor(i/23)
    const x=(col-11)*.158, y=2.74-row*.125+.16*Math.cos(.53*col);
    const length=3.12-y;
    brs.push(cyl(.002,.002,length,5,x,y+length*.5,-.35));
    extras.setMatrixAt(i,pin.makeTranslation(x,y,-.35));
  }
  group.add(extras);
  // 7 Gilded Art-Deco hanging moons on individual brass wires
  const specs: [number, number, number, number, number][] = [
    [-0.78, 1.56, 0.08, 0.13, -0.75], [-0.54, 1.84, -0.14, 0.14, -0.45],
    [-0.28, 1.66, 0.14, 0.135, -0.15], [0.00, 1.98, -0.10, 0.175, 0.00],
    [0.28, 1.66, 0.14, 0.135, 0.15], [0.54, 1.84, -0.14, 0.14, 0.45],
    [0.78, 1.56, 0.08, 0.13, 0.75],
  ];
  const order = [0, 6, 1, 5, 2, 4, 3];
  const moons: { piv: T.Group; mat: T.MeshStandardMaterial; seq: number; phase: number }[] = [];
  for (let i = 0; i < specs.length; i++) {
    const sp = specs[i];
    if (!sp) continue;
    const [mx, my, mz2, r, ph] = sp;
    const topY = 2.16 + Math.sqrt(Math.max(0, 1 - (mx / 0.96) ** 2)) * 0.24;
    brs.push(cyl(0.016, 0.016, 0.024, 10, mx, topY, mz2, Math.PI * 0.5));
    const piv = new T.Group();
    piv.position.set(mx, topY, mz2);
    const len = topY - my;
    const mMat = M.brass.clone();
    mMat.emissive.setHex(0xffb444);
    mMat.emissiveIntensity = 1.45;
    const mg = merge([moonGeo(r, ph), new T.TorusGeometry(r * 1.15, 0.006, 8, 28)]);
    piv.add(
      mkMesh(cyl(0.0038, 0.0038, Math.max(0.05, len - r), 6, 0, -(len - r) * 0.5, 0), M.brass),
      mkMesh(xf(mg, 0, -len, 0), mMat)
    );
    group.add(piv);
    moons.push({ piv, mat: mMat, seq: order.indexOf(i), phase: i * 0.95 });
  }
  group.add(mkMesh(merge(lac), M.lacquer), mkMesh(merge(brs), M.brass));

  return {
    group,
    animate(time, progress, branch) {
      const p = clamp(progress);
      const b1 = branch === 1 ? 1 : 0;
      for(let i=0;i<173;i++){
        const off=ss(i/246,i/246+.17,p);
        extras.setColorAt(i,spark.setRGB(1,.54,.15).multiplyScalar(lerp(2,.035,off)));
      }
      extras.instanceColor!.needsUpdate=true;
      for (const m of moons) {
        const off = ss(m.seq * 0.085, m.seq * 0.085 + 0.16, p);
        m.mat.emissiveIntensity = lerp(1.42 + 0.16 * Math.sin(time * 1.6 + m.phase), 0.05, off);
        const swayAmp = lerp(0.032, b1 ? 0.045 : 0.012, off);
        m.piv.rotation.z = Math.sin(time * 0.85 + m.phase) * swayAmp;
        m.piv.rotation.y = Math.sin(time * 0.55 + m.phase) * (b1 ? 0.36 : 0.18) + off * b1 * time * 0.18;
      }
      const bloom = ss(0.56, 0.98, p);
      const hum = 0.5 + 0.5 * Math.sin(time * (b1 ? 5.2 : 2.6));
      pipeCoreMat.emissive.setHex(b1 ? 0xd278ff : 0xffaa38);
      pipeCoreMat.color.setHex(b1 ? 0xf2d6ff : 0xffe6b3);
      pipeCoreMat.emissiveIntensity = lerp(0.14, 2.9, bloom) + bloom * hum * 0.38;
      pipeHaloMat.color.setHex(b1 ? 0xc268ff : 0xffb84d);
      pipeHaloMat.opacity = bloom * (0.28 + hum * 0.12);
      const hs = lerp(0.4, 1.15 + hum * 0.14, bloom);
      pipeHalo.scale.set(hs, lerp(0.5, 1.08, bloom), hs);
      pipeRing.scale.setScalar(lerp(0.3, 1.1 + hum * 0.25, bloom));
      pipeRing.position.y = lerp(0.0, 0.06 * hum, bloom);
    },
  };
}

function valleyY(x: number, z: number): number {
  const u = clamp(x / 1.12, -1, 1);
  const v = clamp(z / 0.45, -1, 1);
  const plateau = ss(1.0, 0.72, Math.abs(u)) * ss(1.0, 0.66, Math.abs(v));
  const tilt = 0.26 * (1 - v) * 0.5;
  const bowl = 0.22 * u * u;
  const folds = 0.075 * Math.sin(u * 4.3 + v * 2.4) + 0.042 * Math.cos(u * 7.2 - v * 3.6);
  const de = Math.hypot((x - 0.06) / 0.22, (z - 0.12) / 0.15);
  const emptyDip = -0.036 * Math.exp(-de * de * 2.2);
  const topY = 0.94 + tilt + bowl + folds + emptyDip;
  const hemY = 0.22 + 0.038 * Math.sin(u * 13 + v * 9);
  return lerp(hemY, topY, plateau);
}

function buildValley(): TheatrePiece {
  const group = new T.Group();
  const M = mkMats();
  const lac: T.BufferGeometry[] = [];
  const brs: T.BufferGeometry[] = [];
  addPlinth(lac, brs, 2.20, 0.14, 0.88);
  for (const sx of [-0.74, 0.74]) {
    for (const sz of [-0.26, 0.26]) {
      brs.push(cyl(0.022, 0.034, 0.78, 10, sx, 0.52, sz, sz * 0.18, 0, -sx * 0.14));
    }
  }

  // Sculpted undulating folded violet-indigo blanket
  const bGeo = xf(new T.PlaneGeometry(2.24, 0.90, 62, 34), 0, 0, 0, -Math.PI * 0.5);
  const bp = bGeo.getAttribute("position");
  for (let i = 0; i < bp.count; i++) {
    const x = bp.getX(i), z = bp.getZ(i);
    bp.setY(i, valleyY(x, z));
  }
  bGeo.computeVertexNormals();
  tint(bGeo, (x, y, z, out) => {
    const fold = clamp((y - 0.35) / 1.15);
    const de = Math.hypot((x - 0.06) / 0.21, (z - 0.12) / 0.14);
    const spot = Math.exp(-de * de * 2.8) * 0.12;
    out.setRGB(lerp(0.14, 0.32, fold) + spot * 0.4, lerp(0.09, 0.21, fold) + spot * 0.25, lerp(0.24, 0.44, fold) + spot * 0.2);
  });
  const blanketMat = new T.MeshStandardMaterial({
    color: 0xffffff, vertexColors: true, roughness: 0.74, metalness: 0.05,
    emissive: 0x221536, emissiveIntensity: 0.34, side: T.DoubleSide,
  });
  group.add(mkMesh(bGeo, blanketMat));

  // Brass stitched hem tracing perimeter
  const hemPts: T.Vector3[] = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    const m = Math.max(Math.abs(ca), Math.abs(sa));
    const hx = (ca / m) * 1.11, hz = (sa / m) * 0.44;
    hemPts.push(new T.Vector3(hx, valleyY(hx, hz), hz));
  }
  brs.push(new T.TubeGeometry(new T.CatmullRomCurve3(hemPts, true), 96, 0.007, 6, true));

  // 17 individual miniature domestic houses across ridges & flanks, leaving (0.06, 0.12) empty
  const houses: [number, number, number, number, number][] = [
    [-0.82, -0.22, 0.25, 0, 1.08], [-0.56, -0.26, -0.18, 1, 1.00], [-0.26, -0.28, 0.12, 2, 1.05],
    [0.08, -0.26, -0.08, 0, 1.12], [0.40, -0.27, 0.22, 1, 0.96], [0.72, -0.23, -0.28, 2, 1.08],
    [-0.78, 0.02, 0.38, 2, 0.96], [-0.50, -0.02, -0.14, 0, 1.02], [-0.24, 0.02, 0.20, 1, 0.92],
    [0.36, -0.02, -0.24, 0, 1.00], [0.64, 0.00, 0.16, 1, 0.96], [0.84, 0.08, -0.35, 2, 0.92],
    [-0.70, 0.22, 0.12, 1, 0.90], [-0.38, 0.24, -0.22, 0, 0.94], [0.42, 0.22, 0.18, 2, 0.92],
    [0.68, 0.23, -0.14, 0, 0.88], [-0.08, -0.10, 0.06, 1, 0.86],
  ];
  const walls: T.BufferGeometry[] = [];
  const roofs: T.BufferGeometry[] = [];
  const winData: { mat: T.Matrix4; dist: number; phase: number }[] = [];

  for (let hi = 0; hi < houses.length; hi++) {
    const h = houses[hi];
    if (!h) continue;
    const [hx, hz, yaw, kind, sc] = h;
    const hy = valleyY(hx, hz) - 0.022;
    const e = 0.03;
    const nx = -(valleyY(hx + e, hz) - valleyY(hx - e, hz)) / (2 * e) * 0.55;
    const nz = -(valleyY(hx, hz + e) - valleyY(hx, hz - e)) / (2 * e) * 0.55;
    _q.setFromUnitVectors(UP, _v.set(nx, 1, nz).normalize());
    const qY = new T.Quaternion().setFromAxisAngle(UP, yaw);
    _q.multiply(qY);
    const hm = new T.Matrix4().compose(new T.Vector3(hx, hy, hz), _q, new T.Vector3(sc, sc, sc));

    const w = kind === 2 ? 0.145 : kind === 1 ? 0.095 : 0.115;
    const bh = kind === 1 ? 0.125 : 0.095;
    const d = kind === 2 ? 0.095 : 0.088;
    const wg: T.BufferGeometry[] = [box(w, bh, d, 0, bh * 0.5, 0)];
    if (kind === 2) wg.push(box(0.052, 0.062, 0.056, w * 0.55, 0.031, 0.008));
    for (const g of wg) { g.applyMatrix4(hm); walls.push(g); }

    const rg: T.BufferGeometry[] = [];
    if (kind === 1) {
      rg.push(cyl(w * 0.44, w * 0.78, 0.062, 4, 0, bh + 0.03, 0, 0, Math.PI * 0.25));
    } else {
      const rs = new T.Shape();
      rs.moveTo(-w * 0.58, 0); rs.lineTo(w * 0.58, 0); rs.lineTo(0, 0.068); rs.closePath();
      rg.push(xf(ext(rs, d + 0.018, 0.003, 4), 0, bh - 0.004, 0));
    }
    rg.push(box(0.018, 0.055, 0.018, w * 0.26, bh + 0.045, -d * 0.18));
    for (const g of rg) { g.applyMatrix4(hm); roofs.push(g); }

    const dist = Math.hypot(hx - 0.06, hz - 0.12);
    for (const side of [1, -1]) {
      for (const wx2 of [-w * 0.24, w * 0.24]) {
        const wm = new T.Matrix4().makeTranslation(wx2, bh * 0.56, side * (d * 0.5 + 0.003));
        wm.premultiply(hm);
        winData.push({ mat: wm, dist, phase: hi * 0.73 + (wx2 > 0 ? 1.1 : 0) });
      }
    }
  }
  const winMat = new T.MeshBasicMaterial({ color: 0xffffff });
  const winInst = new T.InstancedMesh(box(0.022, 0.028, 0.005), winMat, winData.length);
  for (let i = 0; i < winData.length; i++) {
    const wd = winData[i];
    if (!wd) continue;
    winInst.setMatrixAt(i, wd.mat);
    winInst.setColorAt(i, _c.setRGB(1.6, 1.05, 0.4));
  }
  group.add(mkMesh(merge(lac), M.lacquer), mkMesh(merge(brs), M.brass), mkMesh(merge(walls), M.ivory), mkMesh(merge(roofs), M.bronze), winInst);

  // Poignant empty spot footprint + rising luminous dust motes
  const ex = 0.06, ez = 0.12, ey = valleyY(ex, ez) + 0.006;
  const spotMat = new T.MeshBasicMaterial({ color: 0xffb84d, transparent: true, opacity: 0.12, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  const spotMesh = mkMesh(box(0.145, 0.006, 0.105, ex, ey, ez, 0.16, 0.06), spotMat);
  const frameGeos = [
    box(0.155, 0.007, 0.007, 0, 0, 0.054), box(0.155, 0.007, 0.007, 0, 0, -0.054),
    box(0.007, 0.007, 0.114, -0.074, 0, 0), box(0.007, 0.007, 0.114, 0.074, 0, 0),
  ];
  group.add(spotMesh, mkMesh(xf(merge(frameGeos), ex, ey + 0.003, ez, 0.16, 0.06), M.brass));

  const NM = 14;
  const moteMat = new T.MeshBasicMaterial({ color: 0xffcf70, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false });
  const motes = new T.InstancedMesh(new T.OctahedronGeometry(0.009, 0), moteMat, NM);
  motes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.add(motes);

  return {
    group,
    animate(time, progress, branch) {
      const p = clamp(progress);
      const b1 = branch === 1 ? 1 : 0;
      const wake = ss(0.18, 0.92, p);
      for (let i = 0; i < winData.length; i++) {
        const wd = winData[i];
        if (!wd) continue;
        const ripple = Math.exp(-((wd.dist - (1 - p) * 1.15) ** 2) * 14) * p * (1 - p) * 3.2;
        const breathe = 0.88 + 0.16 * Math.sin(time * 1.3 + wd.phase);
        const dim = lerp(1.0, b1 ? 0.58 : 1.18, wake);
        const lum = (1.35 * breathe * dim) + ripple;
        winInst.setColorAt(i, _c.setRGB(lum * 1.32, lum * 0.86, lum * 0.34));
      }
      if (winInst.instanceColor) winInst.instanceColor.needsUpdate = true;

      const spPulse = 0.72 + 0.28 * Math.sin(time * 1.9);
      spotMat.color.setHex(b1 ? 0x9e7bff : 0xffb84d);
      spotMat.opacity = lerp(0.06, 0.52, wake) * spPulse;
      moteMat.color.setHex(b1 ? 0xb591ff : 0xffd275);
      moteMat.opacity = wake * 0.85;

      for (let i = 0; i < NM; i++) {
        const cyc = ((time * 0.28 + i / NM) % 1);
        const ang = i * 2.399 + time * 0.4;
        const rad = 0.025 + (i % 4) * 0.016;
        const sc = Math.sin(cyc * Math.PI) * wake * 1.15;
        _e.set(time + i, time * 0.7, 0); _q.setFromEuler(_e);
        _v.set(ex + Math.cos(ang) * rad, ey + 0.02 + cyc * 0.44, ez + Math.sin(ang) * rad * 0.75);
        _s.setScalar(Math.max(0.001, sc));
        _m.compose(_v, _q, _s);
        motes.setMatrixAt(i, _m);
      }
      motes.instanceMatrix.needsUpdate = true;
    },
  };
}

function buildForest(): TheatrePiece {
  const group = new T.Group();
  const M = mkMats();
  const lac: T.BufferGeometry[] = [];
  const brs: T.BufferGeometry[] = [];
  const dz = -0.06;

  // Grounded freestanding threshold slab & Art Nouveau arched door frame
  lac.push(
    box(1.48, 0.06, 0.92, 0, 0.03, 0.02),
    box(1.38, 0.04, 0.84, 0, 0.08, 0.02),
    box(0.11, 2.08, 0.22, -0.56, 1.14, dz),
    box(0.11, 2.08, 0.22, 0.56, 1.14, dz),
    box(0.18, 0.22, 0.28, -0.58, 0.21, dz),
    box(0.18, 0.22, 0.28, 0.58, 0.21, dz),
    xf(ext(archShape(0.62, 0.06, 0.44, 0.11), 0.22, 0.01, 24), 0, 2.08, dz),
    // Life-size freestanding door leaf
    box(1.00, 2.02, 0.072, 0, 1.11, dz)
  );
  // Subtle patina & vertical wood grain via vertex color on door + frame
  const doorGeo = merge(lac);
  tint(doorGeo, (x, y, z, out) => {
    const wear = Math.exp(-((x - 0.14) ** 2 + (y - 1.04) ** 2) * 3.5) * 0.07;
    const grain = 0.015 * Math.sin(x * 48 + Math.sin(y * 7) * 2);
    const base = y < 0.105 ? 0.11 : 0.13;
    out.setRGB(base + wear + grain, base * 0.82 + wear * 0.7, base * 1.12 + (z > 0 ? 0.02 : 0));
  });

  // Art Nouveau brass whiplash mouldings, transom tendrils, handle, knocker, rear hardware & letterbox chute
  brs.push(
    box(1.16, 0.012, 0.06, 0, 0.105, 0.16),
    xf(ext(archShape(0.52, 0.05, 0.34, 0.022), 0.24, 0.004, 22), 0, 2.08, dz),
    // Whiplash sinuous curves on front & rear panels
    new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(-0.38, 0.26, dz + 0.042), new T.Vector3(-0.40, 1.38, dz + 0.042),
      new T.Vector3(-0.22, 1.92, dz + 0.042), new T.Vector3(0.0, 2.02, dz + 0.042),
      new T.Vector3(0.22, 1.92, dz + 0.042), new T.Vector3(0.40, 1.38, dz + 0.042),
      new T.Vector3(0.38, 0.26, dz + 0.042),
    ]), 42, 0.014, 8, false),
    new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(-0.34, 0.28, dz - 0.042), new T.Vector3(-0.34, 1.88, dz - 0.042),
      new T.Vector3(0.34, 1.88, dz - 0.042), new T.Vector3(0.34, 0.28, dz - 0.042),
    ]), 28, 0.011, 6, false),
    // Transom radial Art Nouveau ribs
    box(0.016, 0.34, 0.04, 0, 2.28, dz),
    box(0.014, 0.32, 0.04, -0.22, 2.24, dz, 0, 0, 0.48),
    box(0.014, 0.32, 0.04, 0.22, 2.24, dz, 0, 0, -0.48),
    // Front Art Nouveau lever handle, escutcheon & brass knocker
    box(0.052, 0.26, 0.012, 0.38, 1.04, dz + 0.042),
    cyl(0.014, 0.014, 0.055, 10, 0.38, 1.08, dz + 0.068, Math.PI * 0.5),
    box(0.13, 0.022, 0.018, 0.33, 1.08, dz + 0.095, 0, 0, -0.06),
    cyl(0.034, 0.034, 0.016, 12, 0, 1.56, dz + 0.044, Math.PI * 0.5),
    xf(new T.TorusGeometry(0.058, 0.012, 8, 20), 0, 1.49, dz + 0.054),
    // Letterbox scalloped brass surround
    box(0.33, 0.022, 0.018, 0, 1.085, dz + 0.042),
    box(0.33, 0.022, 0.018, 0, 0.995, dz + 0.042),
    box(0.038, 0.11, 0.018, -0.146, 1.04, dz + 0.042),
    box(0.038, 0.11, 0.018, 0.146, 1.04, dz + 0.042),
    // Rear mortise lock, security chain, hinges & enclosed letterbox gravity chute
    box(0.11, 0.18, 0.042, 0.36, 1.04, dz - 0.058),
    new T.TubeGeometry(new T.CatmullRomCurve3([
      new T.Vector3(0.49, 1.24, dz - 0.055), new T.Vector3(0.40, 1.15, dz - 0.095), new T.Vector3(0.30, 1.24, dz - 0.055),
    ]), 16, 0.006, 6, false),
    box(0.31, 0.16, 0.24, 0, 1.02, dz - 0.155)
  );
  for (const hy of [0.38, 1.10, 1.84]) brs.push(cyl(0.014, 0.014, 0.11, 10, -0.505, hy, dz + 0.04));

  // Physical lacquer scratches near handle, lock & beneath letterbox
  const scratches: T.BufferGeometry[] = [];
  for (let i = 0; i < 28; i++) {
    const s1 = Math.sin(i * 12.989) * 43758.5453;
    const f1 = s1 - Math.floor(s1);
    const s2 = Math.sin(i * 78.233) * 19341.123;
    const f2 = s2 - Math.floor(s2);
    const sx = i < 16 ? lerp(-0.28, 0.36, f1) : lerp(-0.36, 0.34, f1);
    const sy = i < 16 ? lerp(0.56, 1.18, f2) : lerp(0.28, 1.64, f2);
    const len = 0.06 + (i % 5) * 0.036;
    const ang = (f1 - 0.5) * 1.4 + (i % 2 ? 0.35 : -0.35);
    scratches.push(box(len, 0.0032, 0.003, sx, sy, dz + 0.0375, 0, 0, ang));
  }
  const scratchMat = new T.MeshStandardMaterial({ color: 0xbda68a, roughness: 0.55, emissive: 0x3b2f22, emissiveIntensity: 0.26 });

  // Transom glass & interior letterbox glow slit
  const transMat = M.amber.clone();
  transMat.emissiveIntensity = 1.25;
  const slitMat = M.amber.clone();
  slitMat.emissiveIntensity = 0.25;
  const slitMesh = mkMesh(box(0.25, 0.068, 0.008, 0, 1.04, dz + 0.038), slitMat);
  group.add(
    mkMesh(doorGeo, M.lacquerVC),
    mkMesh(merge(brs), M.brass),
    mkMesh(merge(scratches), scratchMat),
    mkMesh(xf(ext(archShape(0.50, 0.04, 0.32), 0.016, 0, 20), 0, 2.09, dz), transMat),
    slitMesh
  );

  // Articulated brass letterbox flap pivoted at top hinge
  const flapPiv = new T.Group();
  flapPiv.position.set(0, 1.074, dz + 0.048);
  flapPiv.add(mkMesh(merge([box(0.256, 0.070, 0.012, 0, -0.035, 0), box(0.22, 0.012, 0.018, 0, -0.064, 0.006)]), M.brass));
  group.add(flapPiv);

  // Iconic fluted cobalt-blue handled screwdriver
  const screw = new T.Group();
  const hGeos: T.BufferGeometry[] = [
    cyl(0.016, 0.017, 0.092, 12, 0, 0, -0.056, Math.PI * 0.5),
    cyl(0.011, 0.015, 0.022, 12, 0, 0, 0.0, Math.PI * 0.5),
    xf(new T.SphereGeometry(0.0165, 12, 10), 0, 0, -0.102),
  ];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    hGeos.push(cyl(0.0045, 0.0045, 0.088, 6, Math.cos(a) * 0.015, Math.sin(a) * 0.015, -0.056, Math.PI * 0.5));
  }
  const blueMat = new T.MeshStandardMaterial({ color: 0x1e6be6, roughness: 0.18, metalness: 0.14, emissive: 0x1145a8, emissiveIntensity: 0.55 });
  const steelMat = new T.MeshStandardMaterial({ color: 0xd4dbe6, roughness: 0.22, metalness: 0.92, emissive: 0x262d38, emissiveIntensity: 0.22 });
  const shaftGeo = merge([
    cyl(0.010, 0.012, 0.018, 12, 0, 0, 0.016, Math.PI * 0.5),
    cyl(0.0042, 0.0042, 0.118, 10, 0, 0, 0.082, Math.PI * 0.5),
    box(0.011, 0.0026, 0.020, 0, 0, 0.146),
  ]);
  screw.add(mkMesh(merge(hGeos), blueMat), mkMesh(shaftGeo, steelMat));
  group.add(screw);

  return {
    group,
    animate(time, progress, branch) {
      const p = clamp(progress);
      const b1 = branch === 1 ? 1 : 0;
      const rattle = ss(0.02, 0.18, p) * (1 - ss(0.18, 0.26, p)) * Math.abs(Math.sin(p * 42)) * 0.22;
      const open = ss(0.16, 0.30, p) * (1 - ss(0.56, 0.84, p) * 0.88);
      const idleTick = (1 - ss(0, 0.04, p)) * Math.max(0, Math.sin(time * 2.1) - 0.92) * 0.45;
      flapPiv.rotation.x = -(open * 1.24 + rattle + idleTick);

      slitMat.emissive.setHex(b1 ? 0xb474ff : 0xffa63a);
      slitMat.emissiveIntensity = lerp(0.18, 2.4, ss(0.08, 0.28, p)) * lerp(1.0, 0.48, ss(0.60, 0.92, p));
      transMat.emissiveIntensity = 1.15 + 0.15 * Math.sin(time * 1.2) + ss(0.15, 0.65, p) * 0.45;

      const fly = ss(0.20, 0.56, p);
      const bnc = ss(0.56, 0.78, p);
      const bounceH = Math.abs(Math.sin(bnc * Math.PI * 2)) * (1 - bnc) * (b1 ? 0.068 : 0.046);
      const slideZ = lerp(dz - 0.15, 0.33, fly) + bnc * (b1 ? 0.03 : 0.015);
      const landX = lerp(0, b1 ? -0.14 : 0.12, ss(0.22, 0.78, p));
      const arcY = lerp(1.035, 0.119, fly * fly) + Math.sin(fly * Math.PI) * 0.16 + bounceH;
      screw.visible = p > 0.14;
      screw.position.set(landX, arcY, slideZ);
      screw.rotation.set(
        (1 - bnc) * Math.sin(fly * Math.PI) * 1.6,
        lerp(0, b1 ? -1.08 : 0.82, ss(0.22, 0.76, p)),
        fly * Math.PI * 2 + bnc * (b1 ? 1.8 : 0.9)
      );
    },
  };
}

function buildVilla(): TheatrePiece {
  const group = new T.Group();
  const M = mkMats();
  const lac: T.BufferGeometry[] = [];
  const brs: T.BufferGeometry[] = [];
  const brz: T.BufferGeometry[] = [];
  addPlinth(lac, brs, 2.24, 0.12, 0.86);

  // Sculpted mastering console base + rear studio ventilation & vacuum bay
  lac.push(box(1.76, 0.64, 0.64, 0, 0.44, -0.02));
  brs.push(
    box(1.80, 0.022, 0.68, 0, 0.77, -0.02),
    box(0.036, 1.38, 0.042, -1.04, 0.81, -0.26),
    box(0.036, 1.38, 0.042, 1.04, 0.81, -0.26),
    box(2.16, 0.036, 0.38, 0, 1.24, -0.20)
  );
  for (const sx of [-0.96, 0.96]) {
    for (const sz of [-0.30, 0.28]) brs.push(cyl(0.022, 0.015, 0.66, 10, sx, 0.44, sz));
  }
  for (let i = 0; i < 6; i++) brs.push(box(0.74, 0.014, 0.018, -0.34, 0.24 + i * 0.068, -0.35));
  brz.push(box(0.24, 0.26, 0.16, 0.42, 0.36, -0.35), box(0.20, 0.22, 0.16, 0.68, 0.34, -0.35));
  const rearTubeMat = M.amber.clone();
  rearTubeMat.emissiveIntensity = 1.6;
  group.add(mkMesh(merge([cyl(0.022, 0.022, 0.11, 10, 0.36, 0.56, -0.35), cyl(0.022, 0.022, 0.11, 10, 0.46, 0.56, -0.35)]), rearTubeMat));

  // Upright tilted twin-reel tape deck
  const deck = new T.Group();
  deck.position.set(0, 0.82, 0.12);
  deck.rotation.x = -0.26;
  group.add(deck);

  const dLac: T.BufferGeometry[] = [box(1.52, 0.78, 0.10, 0, 0.02, -0.05)];
  const dBrs: T.BufferGeometry[] = [
    box(1.56, 0.024, 0.12, 0, 0.42, -0.05), box(1.56, 0.024, 0.12, 0, -0.38, -0.05),
    cyl(0.030, 0.030, 0.06, 14, -0.34, -0.18, 0.03, Math.PI * 0.5),
    cyl(0.030, 0.030, 0.06, 14, 0.34, -0.18, 0.03, Math.PI * 0.5),
    cyl(0.014, 0.014, 0.06, 10, 0.14, -0.22, 0.03, Math.PI * 0.5),
    box(0.16, 0.075, 0.065, 0, -0.18, 0.035),
  ];
  for (let i = 0; i < 5; i++) dBrs.push(cyl(0.008, 0.008, 0.042, 8, -0.62 + i * 0.075, -0.28, 0.02, 0.4));
  deck.add(mkMesh(merge(dLac), M.bronze), mkMesh(merge(dBrs), M.brass));

  // Two backlit VU meters + animated needles
  const vuMat = M.amber.clone();
  vuMat.emissiveIntensity = 1.35;
  deck.add(mkMesh(merge([box(0.16, 0.095, 0.012, 0.36, -0.27, 0.01), box(0.16, 0.095, 0.012, 0.56, -0.27, 0.01)]), vuMat));
  const needleL = mkMesh(box(0.005, 0.072, 0.006, 0, 0.032, 0), M.lacquer);
  const needleR = mkMesh(box(0.005, 0.072, 0.006, 0, 0.032, 0), M.lacquer);
  needleL.position.set(0.36, -0.31, 0.02);
  needleR.position.set(0.56, -0.31, 0.02);
  deck.add(needleL, needleR);

  // Sculpted 3-spoke NAB brass tape reels + magnetic tape packs
  const makeReel = (rx: number): T.Group => {
    const rg = new T.Group();
    rg.position.set(rx, 0.15, 0.045);
    const rs = new T.Shape();
    rs.absarc(0, 0, 0.245, 0, Math.PI * 2, false);
    for (let k = 0; k < 3; k++) {
      const a0 = k * (Math.PI * 2 / 3) + 0.28, a1 = a0 + 1.48;
      const hole = new T.Path();
      hole.absarc(0, 0, 0.21, a0, a1, false);
      hole.absarc(0, 0, 0.095, a1, a0, true);
      hole.closePath();
      rs.holes.push(hole);
    }
    const fl = merge([
      xf(ext(rs, 0.007, 0.002, 24), 0, 0, 0.018),
      xf(ext(rs, 0.007, 0.002, 24), 0, 0, -0.018),
      cyl(0.052, 0.056, 0.056, 16, 0, 0, 0, Math.PI * 0.5),
    ]);
    rg.add(mkMesh(fl, M.brass), mkMesh(cyl(0.185, 0.185, 0.026, 24, 0, 0, 0, Math.PI * 0.5), M.lacquer));
    deck.add(rg);
    return rg;
  };
  const reelL = makeReel(-0.39);
  const reelR = makeReel(0.39);

  // Dynamic magnetic tape ribbon spanning between reels & rollers (lifts toward city skyline)
  const RSEG = 40;
  const ribGeo = new T.BufferGeometry();
  const ribPos = new Float32Array((RSEG + 1) * 2 * 3);
  const ribIdx: number[] = [];
  for (let i = 0; i < RSEG; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    ribIdx.push(a, b, c, b, d, c);
  }
  ribGeo.setAttribute("position", new T.BufferAttribute(ribPos, 3));
  ribGeo.setIndex(ribIdx);
  const ribMat = new T.MeshStandardMaterial({
    color: 0x452d24, roughness: 0.22, metalness: 0.72, emissive: 0x8a4e1e, emissiveIntensity: 0.42, side: T.DoubleSide,
  });
  deck.add(mkMesh(ribGeo, ribMat));

  // Night-time glowing city relief above tape deck (22 stepped towers, front & rear windows)
  const towers: [number, number, number, number, number, boolean][] = [
    [-1.00, 0.52, 0.16, -0.14, 0.11, false], [-0.84, 0.74, 0.17, -0.22, 0.14, true],
    [-0.66, 0.60, 0.15, -0.12, 0.10, false], [-0.50, 0.94, 0.18, -0.24, 0.15, true],
    [-0.32, 0.70, 0.16, -0.14, 0.11, false], [-0.15, 1.08, 0.19, -0.25, 0.15, true],
    [0.02, 1.24, 0.20, -0.18, 0.14, true], [0.20, 0.98, 0.18, -0.26, 0.14, true],
    [0.37, 0.76, 0.16, -0.13, 0.11, false], [0.54, 0.88, 0.17, -0.24, 0.14, true],
    [0.72, 0.64, 0.15, -0.15, 0.11, false], [0.89, 0.78, 0.17, -0.22, 0.13, true],
    [1.02, 0.48, 0.14, -0.14, 0.10, false],
  ];
  const winList: { m: T.Matrix4; x: number; y: number; ph: number; warm: boolean }[] = [];
  const beacons: T.Vector3[] = [];
  for (let ti = 0; ti < towers.length; ti++) {
    const tw = towers[ti];
    if (!tw) continue;
    const [tx, th, twW, tz, td, spire] = tw;
    const baseY = 1.25;
    lac.push(box(twW, th * 0.72, td, tx, baseY + th * 0.36, tz));
    lac.push(box(twW * 0.72, th * 0.28, td * 0.78, tx, baseY + th * 0.86, tz));
    brs.push(box(twW + 0.01, 0.012, td + 0.01, tx, baseY + th * 0.72, tz));
    if (spire) {
      brs.push(cyl(0.004, 0.016, 0.14, 6, tx, baseY + th + 0.07, tz));
      beacons.push(new T.Vector3(tx, baseY + th + 0.14, tz));
    }
    const cols = Math.max(2, Math.floor(twW / 0.055));
    const rows = Math.max(3, Math.floor((th * 0.68) / 0.095));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if ((r * 7 + c * 3 + ti) % 5 === 0) continue;
        const wx = tx + (c - (cols - 1) * 0.5) * 0.044;
        const wy = baseY + 0.07 + r * 0.092;
        for (const side of [1, -1]) {
          winList.push({
            m: new T.Matrix4().makeTranslation(wx, wy, tz + side * (td * 0.5 + 0.003)),
            x: wx, y: wy, ph: ti * 0.9 + r * 0.4 + c * 1.1, warm: (r + c + ti) % 6 !== 0,
          });
        }
      }
    }
  }
  const cityWinMat = new T.MeshBasicMaterial({ color: 0xffffff });
  const cityWins = new T.InstancedMesh(box(0.022, 0.036, 0.005), cityWinMat, winList.length);
  for (let i = 0; i < winList.length; i++) {
    const wl = winList[i];
    if (!wl) continue;
    cityWins.setMatrixAt(i, wl.m);
    cityWins.setColorAt(i, _c.setRGB(1.5, 1.0, 0.4));
  }
  const beacMat = new T.MeshBasicMaterial({ color: 0xff7043 });
  const beacInst = new T.InstancedMesh(new T.SphereGeometry(0.011, 8, 6), beacMat, beacons.length);
  for (let i = 0; i < beacons.length; i++) {
    const bp2 = beacons[i];
    if (!bp2) continue;
    beacInst.setMatrixAt(i, _m.makeTranslation(bp2.x, bp2.y, bp2.z));
  }
  group.add(mkMesh(merge(lac), M.lacquer), mkMesh(merge(brs), M.brass), mkMesh(merge(brz), M.bronze), cityWins, beacInst);

  return {
    group,
    animate(time, progress, branch) {
      const p = clamp(progress);
      const b1 = branch === 1 ? 1 : 0;
      const dir = b1 && p > 0.45 ? -1 : 1;
      const speed = lerp(1.15, 0.55 + 0.45 * Math.sin(time * 1.4), p) * dir;
      reelL.rotation.z = -time * speed;
      reelR.rotation.z = -time * speed * 1.08;
      needleL.rotation.z = -0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 4.2)) * (1 - p * 0.4);
      needleR.rotation.z = -0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 3.7 + 1.1)) * (1 - p * 0.4);

      // Update lifted magnetic tape ribbon vertices
      const lift = ss(0.06, 0.42, p);
      ribMat.emissive.setHex(b1 ? 0x9b5cff : 0xd98324);
      ribMat.emissiveIntensity = lerp(0.32, 1.75, lift);
      const rp = ribGeo.getAttribute("position");
      for (let i = 0; i <= RSEG; i++) {
        const u = i / RSEG;
        let x: number, y: number, z: number;
        if (u < 0.16) {
          const t = u / 0.16;
          x = lerp(-0.56, -0.34, t); y = lerp(0.11, -0.18, t); z = 0.045;
        } else if (u > 0.84) {
          const t = (u - 0.84) / 0.16;
          x = lerp(0.34, 0.56, t); y = lerp(-0.18, 0.11, t); z = 0.045;
        } else {
          const t = (u - 0.16) / 0.68;
          const arch = Math.sin(t * Math.PI);
          const wave = Math.sin(t * Math.PI * 3 - time * 3.2) * 0.048 * lift * arch;
          x = lerp(-0.34, 0.34, t);
          y = -0.18 + arch * lift * 0.62 + wave;
          z = 0.05 + arch * lift * 0.06;
        }
        rp.setXYZ(i * 2, x, y, z - 0.011);
        rp.setXYZ(i * 2 + 1, x, y, z + 0.011);
      }
      rp.needsUpdate = true;
      ribGeo.computeVertexNormals();

      // City skyline blackout sweep then rhythmic luminous waves
      for (let i = 0; i < winList.length; i++) {
        const wl = winList[i];
        if (!wl) continue;
        const nx = (wl.x + 1.1) / 2.2;
        const darkSweep = ss(nx * 0.30 + 0.14, nx * 0.30 + 0.30, p);
        const retGate = ss(0.54, 0.84, p);
        const waveArg = b1 ? (Math.abs(wl.x) * 4.2 - time * 2.8) : (wl.x * 3.1 - time * 2.4);
        const wv = Math.pow(0.5 + 0.5 * Math.sin(waveArg), 2.4);
        const idle = 0.85 + 0.15 * Math.sin(time * 1.1 + wl.ph);
        const bri = lerp(idle, 0.03, darkSweep) * (1 - retGate) + retGate * (0.05 + wv * 1.55);
        if (b1 && retGate > 0.1 && (wl.ph % 2 > 0.9)) {
          _c.setRGB(bri * 1.15, bri * 0.72, bri * 1.75);
        } else if (wl.warm) {
          _c.setRGB(bri * 1.55, bri * 1.02, bri * 0.38);
        } else {
          _c.setRGB(bri * 1.12, bri * 0.96, bri * 1.45);
        }
        cityWins.setColorAt(i, _c);
      }
      if (cityWins.instanceColor) cityWins.instanceColor.needsUpdate = true;
      beacMat.color.setHex(b1 ? 0xc070ff : 0xff7043);
      beacInst.visible = (0.5 + 0.5 * Math.sin(time * 3.2)) > 0.25;
    },
  };
}

function palmGeo(mirror: number): T.BufferGeometry {
  const parts: T.BufferGeometry[] = [];
  const oval = (cx: number, cy: number, rx: number, ry: number, rot = 0): void => {
    const s = new T.Shape();
    s.absellipse(mirror * cx, cy, rx, ry, 0, Math.PI * 2, false, mirror * rot);
    parts.push(ext(s, 0.008, 0.003, 14));
  };
  oval(0.00, -0.022, 0.052, 0.062, -0.05);
  oval(-0.024, -0.048, 0.030, 0.038, 0.22);
  oval(0.024, -0.050, 0.024, 0.034, -0.15);
  // 5 individually proportioned articulated fingers
  oval(-0.072, -0.008, 0.013, 0.042, 0.62);
  oval(-0.036, 0.088, 0.012, 0.050, 0.14);
  oval(-0.004, 0.104, 0.0125, 0.056, 0.02);
  oval(0.028, 0.094, 0.012, 0.052, -0.10);
  oval(0.054, 0.066, 0.0105, 0.040, -0.24);
  return merge(parts);
}

function ticketHalfGeo(side: -1 | 1): T.BufferGeometry {
  const s = new T.Shape();
  const w = 0.22, h = 0.074;
  if (side < 0) {
    s.moveTo(-w, -h); s.lineTo(0, -h);
    s.lineTo(-0.014, -h * 0.45); s.lineTo(0.012, 0); s.lineTo(-0.012, h * 0.48); s.lineTo(0, h);
    s.lineTo(-w, h); s.lineTo(-w, 0.026);
    s.absarc(-w, 0, 0.026, Math.PI * 0.5, -Math.PI * 0.5, true);
    s.closePath();
  } else {
    s.moveTo(0, -h); s.lineTo(w, -h); s.lineTo(w, -0.026);
    s.absarc(w, 0, 0.026, -Math.PI * 0.5, Math.PI * 0.5, true);
    s.lineTo(w, h); s.lineTo(0, h);
    s.lineTo(-0.012, h * 0.48); s.lineTo(0.012, 0); s.lineTo(-0.014, -h * 0.45);
    s.closePath();
  }
  return ext(s, 0.020, 0.003, 12);
}

function buildApex(): TheatrePiece {
  const group = new T.Group();
  const M = mkMats();
  const lac: T.BufferGeometry[] = [];
  const brs: T.BufferGeometry[] = [];
  addPlinth(lac, brs, 2.12, 0.18, 0.82);

  // Monumental arched brass-ribbed cathedral frame & front/rear buttresses
  lac.push(xf(ext(archShape(0.95, 1.38, 1.02, 0.12), 0.20, 0.012, 32), 0, 0.18, 0));
  brs.push(
    xf(ext(archShape(0.97, 1.38, 1.04, 0.055), 0.24, 0.008, 32), 0, 0.18, 0),
    xf(ext(archShape(0.84, 1.38, 0.91, 0.032), 0.22, 0.006, 32), 0, 0.18, 0),
    box(0.045, 0.045, 0.26, 0, 2.55, 0)
  );
  for (const sx of [-0.94, 0.94]) {
    for (const sz of [-0.24, 0.24]) brs.push(box(0.07, 0.42, 0.22, sx, 0.39, sz, sz * 0.7, 0, 0));
  }
  // Double-sided sculpted brass ribs fanning across the misted glass
  for (const rz of [-0.042, 0.042]) {
    for (let k = -2; k <= 2; k++) {
      const ang = k * 0.44;
      brs.push(box(0.020, 0.86, 0.024, Math.sin(ang) * 0.43, 1.56 + Math.cos(ang) * 0.43, rz, 0, 0, -ang));
    }
    brs.push(
      box(0.022, 1.32, 0.024, -0.56, 0.90, rz),
      box(0.022, 1.32, 0.024, 0.56, 0.90, rz),
      box(1.64, 0.024, 0.024, 0, 1.18, rz),
      cyl(0.068, 0.068, 0.032, 16, 0, 1.56, rz, Math.PI * 0.5)
    );
  }
  // Arch rivets
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    brs.push(cyl(0.013, 0.013, 0.26, 8, Math.cos(a) * 0.91, 1.56 + Math.sin(a) * 0.97, 0, Math.PI * 0.5));
  }

  // Misted frosted glass pane + warm condensation halo
  const mistMat = new T.MeshStandardMaterial({
    color: 0xcad2de, roughness: 0.34, metalness: 0.06, transparent: true, opacity: 0.46,
    emissive: 0x3a324c, emissiveIntensity: 0.36, side: T.DoubleSide,
  });
  const haloMat = new T.MeshBasicMaterial({ color: 0xffcb80, transparent: true, opacity: 0.14, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
  group.add(
    mkMesh(xf(ext(archShape(0.82, 1.37, 0.89), 0.014, 0, 28), 0, 0.19, 0), mistMat),
    mkMesh(xf(new T.CircleGeometry(0.48, 24), 0, 1.54, 0.012), haloMat)
  );

  // Two opposing luminous palm prints (front-left at +Z, opposing back-right at -Z)
  const palmFMat = new T.MeshStandardMaterial({ color: 0xffe4b0, roughness: 0.25, emissive: 0xffa638, emissiveIntensity: 0.55 });
  const palmBMat = new T.MeshStandardMaterial({ color: 0xffe4b0, roughness: 0.25, emissive: 0xffa638, emissiveIntensity: 0.55 });
  group.add(
    mkMesh(xf(palmGeo(1), -0.34, 1.56, 0.024, 0, 0, -0.18), palmFMat),
    mkMesh(xf(palmGeo(-1), 0.34, 1.56, -0.024, 0, 0, 0.18), palmBMat)
  );

  // Etched under-circuit + luminous tracing circuit segments joining palms to ticket halves
  const segs: [number, number, number, number, number][] = [
    [-0.34, 1.48, -0.34, 1.30, 0], [-0.34, 1.30, -0.44, 1.20, 1], [-0.44, 1.20, -0.44, 0.92, 2],
    [-0.44, 0.92, -0.30, 0.78, 3], [-0.30, 0.78, -0.18, 0.78, 4], [-0.34, 1.30, -0.16, 1.18, 2],
    [-0.16, 1.18, 0.0, 1.18, 3], [0.0, 1.18, 0.0, 0.86, 4],
    [0.34, 1.48, 0.34, 1.30, 0], [0.34, 1.30, 0.44, 1.20, 1], [0.44, 1.20, 0.44, 0.92, 2],
    [0.44, 0.92, 0.30, 0.78, 3], [0.30, 0.78, 0.18, 0.78, 4], [0.34, 1.30, 0.16, 1.18, 2],
    [0.16, 1.18, 0.0, 1.18, 3],
  ];
  const traceMats: { m: T.Matrix4; ord: number; side: number }[] = [];
  for (const sg of segs) {
    const [x1, y1, x2, y2, ord] = sg;
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    brs.push(box(len + 0.012, 0.014, 0.018, (x1 + x2) * 0.5, (y1 + y2) * 0.5, 0, 0, 0, ang));
    for (let k = 0; k < 3; k++) {
      const t = (k + 0.5) / 3;
      _e.set(0, 0, ang); _q.setFromEuler(_e);
      _v.set(lerp(x1, x2, t), lerp(y1, y2, t), 0);
      _s.set(len / 3 + 0.008, 0.012, 0.024);
      const tm = new T.Matrix4().compose(_v, _q, _s);
      traceMats.push({ m: tm, ord: ord + k * 0.33, side: x1 + x2 < -0.01 ? -1 : x1 + x2 > 0.01 ? 1 : 0 });
    }
  }
  const circMat = new T.MeshBasicMaterial({ color: 0xffffff });
  const circInst = new T.InstancedMesh(box(1, 1, 1), circMat, traceMats.length);
  for (let i = 0; i < traceMats.length; i++) {
    const tm = traceMats[i];
    if (!tm) continue;
    circInst.setMatrixAt(i, tm.m);
    circInst.setColorAt(i, _c.setRGB(0.25, 0.18, 0.12));
  }

  // Two interlocking torn ticket halves + glowing central weld seam
  const mkTicket = (side: -1 | 1): T.Group => {
    const tg = new T.Group();
    const ox = side * 0.11;
    tg.add(
      mkMesh(ticketHalfGeo(side), M.ivory),
      mkMesh(merge([box(0.14, 0.012, 0.025, ox, 0.044, 0), box(0.14, 0.012, 0.025, ox, -0.044, 0), cyl(0.010, 0.010, 0.028, 10, side * 0.16, 0, 0, Math.PI * 0.5)]), M.brass)
    );
    group.add(tg);
    return tg;
  };
  const tickL = mkTicket(-1);
  const tickR = mkTicket(1);
  const seamMat = new T.MeshBasicMaterial({ color: 0xffd57a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
  const seam = mkMesh(box(0.026, 0.17, 0.036, 0, 0.78, 0), seamMat);

  group.add(mkMesh(merge(lac), M.lacquer), mkMesh(merge(brs), M.brass), circInst, seam);

  return {
    group,
    animate(time, progress, branch) {
      const p = clamp(progress);
      const b1 = branch === 1 ? 1 : 0;
      const palmIgnite = ss(0.0, 0.28, p);
      const hum = 0.5 + 0.5 * Math.sin(time * 2.2);
      palmFMat.emissive.setHex(0xffa93d);
      palmFMat.emissiveIntensity = lerp(0.45, 2.35, palmIgnite) + hum * 0.22;
      palmBMat.emissive.setHex(b1 ? 0xb47aff : 0xffa93d);
      palmBMat.emissiveIntensity = lerp(0.42, 2.35, palmIgnite) + (1 - hum) * 0.22;
      haloMat.color.setHex(b1 ? 0xc098ff : 0xffcb80);
      haloMat.opacity = lerp(0.08, 0.24, palmIgnite) + hum * 0.04;

      // Sequential glowing circuit trace from both opposing palms into ticket halves
      for (let i = 0; i < traceMats.length; i++) {
        const tm = traceMats[i];
        if (!tm) continue;
        const norm = tm.ord / 5.0;
        const lit = ss(0.14 + norm * 0.52, 0.24 + norm * 0.52, p);
        const surge = 0.72 + 0.42 * Math.sin(time * 4.2 - tm.ord * 1.15);
        const idleSpark = (1 - lit) * Math.max(0, Math.sin(time * 2.0 - tm.ord * 1.4) - 0.85) * 2.8;
        const lvl = lit * (1.25 + surge * 0.65) + idleSpark + 0.14;
        if (b1 && tm.side >= 0) {
          _c2.setRGB(lvl * 1.05, lvl * 0.68, lvl * 1.75);
        } else {
          _c2.setRGB(lvl * 1.65, lvl * 1.06, lvl * 0.36);
        }
        circInst.setColorAt(i, _c2);
      }
      if (circInst.instanceColor) circInst.instanceColor.needsUpdate = true;

      // Two ticket halves glide together and join
      const join = ss(0.50, 0.96, p);
      const gap = lerp(0.085, b1 ? 0.016 : 0.002, join);
      const cant = lerp(0.095, 0, join) + Math.sin(time * 1.5) * 0.012 * (1 - join);
      tickL.position.set(-gap, 0.78, 0);
      tickR.position.set(gap, 0.78, 0);
      tickL.rotation.z = cant;
      tickR.rotation.z = -cant;

      const weld = ss(0.76, 1.0, p);
      seamMat.color.setHex(b1 ? 0xc994ff : 0xffd778);
      seamMat.opacity = weld * (0.65 + 0.35 * Math.sin(time * (b1 ? 7.5 : 2.8)));
      seam.scale.set(b1 ? 1.3 : 0.85, 0.8 + weld * 0.4, 1);
    },
  };
}

export function theatre(
  id: string
): { group: T.Group; animate: (time: number, progress: number, branch: number) => void } | undefined {
  switch (id) {
    case "lobby": return buildLobby();
    case "curtain": return buildCurtain();
    case "valley": return buildValley();
    case "forest": return buildForest();
    case "villa": return buildVilla();
    case "apex": return buildApex();
    default: return undefined;
  }
}
