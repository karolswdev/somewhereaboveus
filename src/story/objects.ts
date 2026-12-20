import * as T from "three";
import {sketch,type Print} from "./prints";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type V3 = readonly [number, number, number];
type Rnd = () => number;
type C2 = CanvasRenderingContext2D;
type Draw = (c: C2, w: number, h: number, r: Rnd) => void;
type Pal = readonly [color: number, rough: number, metal: number, glow: number, opacity?: number];

const PI = Math.PI, TAU = PI * 2, HP = PI / 2, MAX = 0.46;
const O: V3 = [0, 0, 0], UP = new T.Vector3(0, 1, 0), FWD = new T.Vector3(0, 0, 1), ONE = new T.Vector3(1, 1, 1);
const PAL: Record<string, Pal> = {
  brass: [0xb98a3c, .36, .7, .2], brassD: [0x6b4a1c, .55, .65, .12], steel: [0xa3a8ad, .3, .75, .1], iron: [0x241f1c, .6, .5, .04],
  ivory: [0xefe3c6, .4, 0, .16], paper: [0xdccb9f, .9, 0, .13], tan: [0xc79e63, .5, 0, .15], red: [0xb3221c, .28, .05, .24],
  blue: [0x1f56b0, .3, .05, .22], navy: [0x18305f, .85, 0, .16], coat: [0x27539f, .9, 0, .18], violet: [0x6a3fa3, .3, .05, .28],
  yellow: [0xe2a61f, .6, 0, .24], wood: [0x8d5c2f, .7, 0, .12], woodD: [0x4d2e17, .75, 0, .1], leather: [0x8a5526, .65, 0, .13],
  leatherD: [0x4a2b14, .6, 0, .1], black: [0x17130f, .35, .1, .03], cord: [0xa01c1c, .9, 0, .22], twine: [0xcbb588, .95, 0, .13],
  pear: [0xbdb23a, .5, 0, .17], leaf: [0x3f6d2c, .6, 0, .14], water: [0x2f72b8, .12, 0, .4], glow: [0xffb24a, .4, 0, 1.7],
  glowR: [0xff3d24, .2, 0, 1.5], glass: [0xcfe8e6, .05, 0, .1, .26],
};
const DEF: Pal = [0xefe3c6, .5, 0, .15];

const rng = (seed: number): Rnd => { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const vec = (p: V3): T.Vector3 => new T.Vector3(p[0], p[1], p[2]);

// ---------- geometry subparts ----------
const box = (w: number, h: number, d: number) => new T.BoxGeometry(w, h, d);
const cyl = (rTop: number, rBot: number, h: number, n = 20, open = false) => new T.CylinderGeometry(rTop, rBot, h, n, 1, open);
const zc = (r: number, d: number, n = 20) => cyl(r, r, d, n).rotateX(HP);
const sph = (r: number, n = 16) => new T.SphereGeometry(r, n, Math.max(6, Math.round(n * .7)));
const tor = (R: number, r: number, arc = TAU, n = 28, m = 8) => new T.TorusGeometry(R, r, m, n, arc);
const lathe = (p: readonly number[], n = 28) => { const v: T.Vector2[] = []; for (let i = 0; i + 1 < p.length; i += 2) v.push(new T.Vector2(p[i] ?? 0, p[i + 1] ?? 0)); return new T.LatheGeometry(v, n); };
const tube = (p: readonly V3[], r: number, seg = 40, closed = false, rs = 7) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map(vec), closed), seg, r, rs, closed);
const poly = (p: readonly number[]): T.Shape => { const s = new T.Shape(); for (let i = 0; i + 1 < p.length; i += 2) { if (i) s.lineTo(p[i] ?? 0, p[i + 1] ?? 0); else s.moveTo(p[i] ?? 0, p[i + 1] ?? 0); } s.closePath(); return s; };
const circ = (r: number): T.Shape => { const s = new T.Shape(); s.absarc(0, 0, r, 0, TAU, false); return s; };
const hole = (s: T.Shape, x: number, y: number, r: number): T.Shape => { const p = new T.Path(); p.absarc(x, y, r, 0, TAU, true); s.holes.push(p); return s; };
const rrect = (w: number, h: number, r: number): T.Shape => {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -HP, 0, false); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, HP, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, HP, PI, false); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, PI, PI * 1.5, false); return s;
};
const ext = (s: T.Shape, d: number, bevel = 0, cs = 10) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: cs }).translate(0, 0, -d / 2);
const rbox = (w: number, h: number, d: number, r = .03, b = .01) => ext(rrect(w - 2 * b, h - 2 * b, Math.max(1e-3, Math.min(r, Math.min(w, h) / 2 - b - 1e-3))), d - 2 * b, b);
const tris = (p: readonly number[]): T.BufferGeometry => {
  const g = new T.BufferGeometry(), uv: number[] = []; g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  for (let i = 0; i + 2 < p.length; i += 3) uv.push((p[i] ?? 0) * .42 + .5, (p[i + 1] ?? 0) * .9 + .12);
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
};
function warp<G extends T.BufferGeometry>(g: G, fn: (v: T.Vector3) => void): G {
  const p = g.getAttribute("position"), v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
  p.needsUpdate = true; g.computeVertexNormals(); return g;
}
function uvFit<G extends T.BufferGeometry>(g: G): G {
  g.computeBoundingBox(); const b = g.boundingBox, p = g.getAttribute("position"), uv = g.getAttribute("uv");
  if (b) { const sx = b.max.x - b.min.x || 1, sy = b.max.y - b.min.y || 1; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / sx, (p.getY(i) - b.min.y) / sy); }
  return g;
}
/** Bend an XY sheet along X toward +Z with curvature kf(t); the sheet's middle stays flat at the origin. */
function curl<G extends T.BufferGeometry>(g: G, kf: (t: number) => number): G {
  g.computeBoundingBox(); const x0 = g.boundingBox?.min.x ?? 0, L = (g.boundingBox?.max.x ?? 1) - x0, N = 120, ds = L / N, xs = [0], zs = [0], th = [0];
  for (let i = 1, x = 0, z = 0, a = 0; i <= N; i++) { a += kf((i - .5) / N) * ds; x += Math.cos(a) * ds; z += Math.sin(a) * ds; xs.push(x); zs.push(z); th.push(a); }
  const am = th[N / 2] ?? 0, mx = xs[N / 2] ?? 0, mz = zs[N / 2] ?? 0, ca = Math.cos(am), sa = Math.sin(am);
  return warp(g, (v) => {
    const f = Math.min(N - 1e-4, Math.max(0, ((v.x - x0) / L) * N)), i = Math.floor(f), u = f - i;
    const dx = (xs[i] ?? 0) * (1 - u) + (xs[i + 1] ?? 0) * u - mx, dz = (zs[i] ?? 0) * (1 - u) + (zs[i + 1] ?? 0) * u - mz;
    v.x = dx * ca + dz * sa; v.z = -dx * sa + dz * ca;
  });
}
const pillow = (w: number, h: number, d: number, puff = .5) => warp(new T.BoxGeometry(w, h, d, 10, 3, 10), (v) => { v.y *= 1 - puff * Math.max(Math.abs(v.x / (w / 2)), Math.abs(v.z / (d / 2))) ** 4; });

// ---------- hand-drawn canvas helpers ----------
function sheet(c: C2, w: number, h: number, col: string, r: Rnd, n = 800): void {
  c.fillStyle = col; c.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${r() < .6 ? "70,40,12" : "255,244,210"},${(r() * .1).toFixed(3)})`; c.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 2); }
  const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .25, w / 2, h / 2, Math.max(w, h) * .7);
  g.addColorStop(0, "rgba(80,40,5,0)"); g.addColorStop(1, "rgba(80,40,5,.38)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
}
function hand(c: C2, s: string, x: number, y: number, px: number, col: string, r: Rnd): void {
  c.save(); c.fillStyle = col; c.font = `italic 700 ${px}px Georgia, "Times New Roman", serif`; c.textBaseline = "middle"; c.textAlign = "center";
  let cx = x - c.measureText(s).width / 2;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charAt(i), w = c.measureText(ch).width; c.save(); c.translate(cx + w / 2, y + (r() - .5) * px * .1); c.rotate((r() - .5) * .14);
    c.globalAlpha = .82 + r() * .18; c.fillText(ch, 0, 0); c.restore(); cx += w;
  }
  c.restore();
}
function ink(c: C2, col: string, lw: number): void { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = "round"; c.lineJoin = "round"; }
function wob(c: C2, p: readonly number[], r: Rnd, close = false, j = 1.6): void {
  c.beginPath();
  for (let i = 0; i + 1 < p.length; i += 2) { const x = (p[i] ?? 0) + (r() - .5) * j * 2, y = (p[i + 1] ?? 0) + (r() - .5) * j * 2; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  if (close) c.closePath(); c.stroke();
}
function ring(c: C2, x: number, y: number, R: number, r: Rnd): void { const p: number[] = []; for (let i = 0; i < 30; i++) p.push(x + Math.cos((i * TAU) / 30) * R, y + Math.sin((i * TAU) / 30) * R); wob(c, p, r, true, R * .02 + .6); }

// ---------- per-call kit: every geometry is merged per material, nothing is shared between calls ----------
class Kit {
  readonly r: Rnd;
  private mats = new Map<string, T.MeshStandardMaterial>();
  private bins = new Map<string, T.BufferGeometry[]>();
  private stack: T.Matrix4[] = [new T.Matrix4()];
  constructor(seed: number, readonly prints:Print[]) { this.r = rng(seed); }
  private top(): T.Matrix4 { return this.stack[this.stack.length - 1] ?? new T.Matrix4(); }
  private mat(key: string): void {
    if (this.mats.has(key)) return;
    const d = PAL[key] ?? DEF, m = new T.MeshStandardMaterial({ color: d[0], roughness: d[1], metalness: d[2], emissive: d[0], emissiveIntensity: d[3], side: T.DoubleSide });
    if (d[4] !== undefined) { m.transparent = true; m.opacity = d[4]; m.depthWrite = false; }
    this.mats.set(key, m);
  }
  tex(key: string, w: number, h: number, draw: Draw, alpha = false): string {
    if (this.mats.has(key)) return key;
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const c = cv.getContext("2d"); if (c) draw(c, w, h, this.r);
    const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
    this.mats.set(key, new T.MeshStandardMaterial({ map, roughness: .82, metalness: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .22, side: T.DoubleSide, alphaTest: alpha ? .5 : 0 }));
    return key;
  }
  private add(key: string, g: T.BufferGeometry, m: T.Matrix4): void {
    let n: T.BufferGeometry = g; if (g.index) { n = g.toNonIndexed(); g.dispose(); }
    for (const a of Object.keys(n.attributes)) if (a !== "position" && a !== "normal" && a !== "uv") n.deleteAttribute(a);
    if (!n.hasAttribute("normal")) n.computeVertexNormals();
    if (!n.hasAttribute("uv")) n.setAttribute("uv", new T.BufferAttribute(new Float32Array(n.getAttribute("position").count * 2), 2));
    n.applyMatrix4(new T.Matrix4().multiplyMatrices(this.top(), m)); this.mat(key);
    const b = this.bins.get(key); if (b) b.push(n); else this.bins.set(key, [n]);
  }
  private trs(p: V3, r: V3, s: number | V3): T.Matrix4 {
    return new T.Matrix4().compose(vec(p), new T.Quaternion().setFromEuler(new T.Euler(r[0], r[1], r[2])), typeof s === "number" ? new T.Vector3(s, s, s) : vec(s));
  }
  a(key: string, g: T.BufferGeometry, p: V3 = O, r: V3 = O, s: number | V3 = 1): void { this.add(key, g, this.trs(p, r, s)); }
  aim(key: string, g: T.BufferGeometry, p: V3, dir: V3): void { this.add(key, g, new T.Matrix4().compose(vec(p), new T.Quaternion().setFromUnitVectors(UP, vec(dir).normalize()), ONE)); }
  rod(key: string, a: V3, b: V3, r1: number, r2 = r1, n = 8): void {
    const d = vec(b).sub(vec(a)); this.aim(key, cyl(r2, r1, d.length(), n), [a[0] + d.x / 2, a[1] + d.y / 2, a[2] + d.z / 2], [d.x, d.y, d.z]);
  }
  g(p: V3, r: V3, fn: () => void, s: number | V3 = 1): void { this.stack.push(new T.Matrix4().multiplyMatrices(this.top(), this.trs(p, r, s))); fn(); this.stack.pop(); }
  build(): T.Group {
    const grp = new T.Group(), bb = new T.Box3(), made: T.BufferGeometry[] = [];
    for (const [key, list] of this.bins) {
      const geo = mergeGeometries(list, false), mat = this.mats.get(key); for (const l of list) l.dispose();
      if (!geo || !mat) continue;
      geo.computeBoundingBox(); if (geo.boundingBox) bb.union(geo.boundingBox);
      const mesh = new T.Mesh(geo, mat); mesh.name = key; if (mat.transparent) mesh.renderOrder = 2; made.push(geo); grp.add(mesh);
    }
    const c = bb.getCenter(new T.Vector3()), sz = bb.getSize(new T.Vector3()), s = MAX / Math.max(sz.x, sz.y, sz.z, 1e-6);
    for (const geo of made) { geo.translate(-c.x, -c.y, -c.z).scale(s, s, s); geo.computeBoundingBox(); geo.computeBoundingSphere(); }
    return grp;
  }
}

// ---------- reusable prop parts ----------
function skeleton(k: Kit, m: string): void {
  k.a(m, tor(.3, .055, TAU, 36), [0, .72, 0]);
  for (let i = 0; i < 3; i++) { const a = HP + (i * TAU) / 3; k.a(m, tor(.105, .032, TAU, 20), [Math.cos(a) * .15, .72 + Math.sin(a) * .15, 0]); }
  k.a("violet", sph(.07, 12), [0, .72, 0], O, [1, 1, .6]); k.a(m, sph(.06, 10), [0, 1.07, 0]);
  k.a(m, lathe([0, .42, .05, .42, .11, .39, .12, .34, .07, .3, .1, .26, .06, .22, .055, -.86, .075, -.88, .075, -.92, .04, -.95, .035, -1.02, 0, -1.04], 16));
  for (const y of [-.08, -.3]) k.a(m, tor(.065, .018, TAU, 16, 6), [0, y, 0], [HP, 0, 0]);
  k.a(m, ext(poly([0, 0, .36, 0, .36, .1, .27, .1, .27, .16, .36, .16, .36, .34, .22, .34, .22, .26, .13, .26, .13, .34, 0, .34]), .07, .008), [.05, -.84, 0]);
}
function screw(k: Kit, m: string, p: V3, r = .03, a = 0): void { k.a(m, zc(r, r * .6, 12), p); k.a("iron", box(r * 1.7, r * .28, r * .3), [p[0], p[1], p[2] + r * .25], [0, 0, a]); }
function knurl(k: Kit, m: string, R: number, h: number, n = 20): void { for (let i = 0; i < n; i++) { const a = (i * TAU) / n; k.a(m, box(R * .22, h, R * .16), [Math.sin(a) * R, 0, Math.cos(a) * R], [0, a, 0]); } }
function torn(w: number, h: number, side: number, r: Rnd): T.Shape {
  const p: number[] = [(-side * w) / 2, -h / 2];
  for (let i = 0; i <= 14; i++) p.push(side * (w / 2 - r() * .06 - (i % 2) * .04), -h / 2 + (h * i) / 14);
  p.push((-side * w) / 2, h / 2); return poly(p);
}
function ticket(k: Kit, key: string, sh: T.Shape, aspect: number, draw: Draw, th = .02): void {
  k.a("paper", ext(sh, th));
  k.a(k.tex(key, 640, Math.round(640 / aspect), draw), uvFit(new T.ShapeGeometry(sh, 10)).translate(0, 0, th / 2 + .002));
}

// ---------- the 34 offered objects ----------
const PROPS: Record<string, (k: Kit) => void> = {
  mall: (k) => k.g(O, [0, 0, .05], () => {
    ticket(k, "mallT", hole(torn(2, 1.1, 1, k.r), -.8, .34, .06), 2 / 1.1, (c, w, h, r) => {
      sheet(c, w, h, "#d5b986", r); ink(c, "#590f1d", 9); c.strokeRect(14, 14, w - 70, h - 28); c.lineWidth = 2; c.strokeRect(24, 24, w - 90, h - 48);
      hand(c, "CLAIM CHECK", w * .42, h * .19, 30, "#8e1d16", r); c.fillStyle="#130c28"; c.font="bold 80px Georgia"; c.textAlign="center"; c.fillText("TAKE 115",w*.373,h*.572,w*.542);
      ink(c, "#1d1436", 2); wob(c, [w * .12, h * .65, w * .36, h * .66, w * .6, h * .65], r);
      hand(c, "Sound Dept.  ·  Room tone", w * .37, h * .8, 21, "#3a2a18", r);
      ink(c, "#8e1d16", 6); ring(c, w * .77, h * .5, h * .3, r); c.fillStyle=c.strokeStyle="#671126"; sketch(c,k.prints,w*.691,h*.302,w*.153,h*.393);
    });
    k.a("brass", tor(.075, .022, TAU, 20), [-.8, .34, .014]);
    k.a("twine", tube([[-.8, .34, .05], [-.98, .52, .06], [-1.16, .8, 0], [-1, .92, -.04], [-.86, .6, -.06], [-.8, .34, -.05]], .014, 40, true));
    k.a("twine", sph(.035, 8), [-1.14, .82, 0]);
  }),
  emerge: (k) => k.g(O, [0, 0, -.14], () => { skeleton(k, "brass"); k.a("brassD", box(.2, .03, .09), [.2, -.71, 0]); k.a("glow", sph(.012, 6), [.24, .9, .05]); }),
  sanctum: (k) => {
    const branch = (pts: readonly V3[], n: number, len: number): void => {
      const cv = new T.CatmullRomCurve3(pts.map(vec)); k.a("red", new T.TubeGeometry(cv, 24, .024, 6));
      for (let i = 1; i <= n; i++) {
        const t = i / n, p = cv.getPoint(t), tg = cv.getTangent(t), sd = new T.Vector3().crossVectors(tg, FWD).normalize(), up = new T.Vector3().crossVectors(tg, sd);
        for (let j = 0; j < 5; j++) {
          const a = (j * TAU) / 5 + i * .9, L = len * (1 - t * .4) * (.8 + k.r() * .4);
          const d = tg.clone().multiplyScalar(.8).addScaledVector(sd, Math.cos(a) * .7).addScaledVector(up, Math.sin(a) * .7).normalize();
          k.aim("glowR", new T.ConeGeometry(.018, L, 5), [p.x + (d.x * L) / 2, p.y + (d.y * L) / 2, p.z + (d.z * L) / 2], [d.x, d.y, d.z]);
        }
      }
      const e = cv.getPoint(1); k.a("glow", sph(.03, 8), [e.x, e.y, e.z]);
    };
    branch([[0, -.9, 0], [.05, -.4, .03], [-.04, .3, 0], [.06, 1, 0]], 12, .34);
    branch([[.03, -.45, .02], [.3, -.2, .08], [.55, .2, .1]], 6, .26); branch([[-.02, -.1, 0], [-.3, .15, -.06], [-.5, .55, -.08]], 6, .26);
    k.a("brass", lathe([0, -1.12, .05, -1.12, .06, -1.05, .045, -.98, .05, -.9, .03, -.86], 14)); k.a("brass", tor(.05, .012, TAU, 14, 5), [0, -1.17, 0]);
  },
  arcade: (k) => {
    const W = 1.6, H = .8, D = 1.1;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.a("woodD", box(.09, H + .06, .09), [sx * (W / 2 - .045), 0, sz * (D / 2 - .045)]);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
      const y = -H / 2 + .14 + i * .27;
      k.a("wood", box(W, .2, .035), [0, y, (s * D) / 2], [0, 0, (k.r() - .5) * .03]); k.a("wood", box(.035, .2, D), [(s * W) / 2, y, 0], [(k.r() - .5) * .03, 0, 0]);
      for (const sx of [-1, 1]) k.a("iron", sph(.018, 6), [sx * (W / 2 - .05), y + .04, s * (D / 2 + .02)]);
    }
    for (let i = 0; i < 5; i++) k.a("wood", box(.26, .03, D), [-W / 2 + .17 + i * .315, -H / 2 + .015, 0]);
    k.a(k.tex("crate", 256, 64, (c, w, h, r) => { sheet(c, w, h, "#9a6a3a", r, 200); hand(c, "PEARS · 9", w / 2, h / 2, 40, "#2a140a", r); }), new T.PlaneGeometry(.8, .19), [0, .01, D / 2 + .02]);
    const spots: V3[] = [[-.5, .28, .2], [-.1, .32, -.2], [.3, .3, .22], [.55, .26, -.2], [-.45, .25, -.25], [.05, .52, .05], [-.2, .02, .1], [.3, 0, -.1]];
    for (const p of spots) k.g(p, [(k.r() - .5) * 1.1, k.r() * 6, (k.r() - .5) * 1.1], () => {
      k.a("pear", lathe([0, -.2, .1, -.19, .165, -.1, .17, 0, .12, .12, .07, .2, .045, .26, 0, .27], 18)); k.a("red", sph(1, 8), [.13, -.04, .06], O, [.05, .09, .07]);
      k.rod("woodD", [0, .26, 0], [.02, .36, .01], .012, .008, 6); k.a("leaf", sph(.07, 8), [.07, .34, 0], [0, 0, .6], [1, .12, .5]);
    }, 1.25);
  },
  lobby: (k) => {
    k.g([0, -.24, 0], [-HP, 0, .55], () => skeleton(k, "brass"));
    for (let i = 0; i < 3; i++) k.g([(k.r() - .5) * .07, -.17 + i * .115, (k.r() - .5) * .07], [0, k.r() * 3, 0], () => {
      k.a("ivory", lathe([0, 0, .4, 0, .42, .02, .42, .09, .4, .11, .33, .11, .31, .095, .15, .095, .13, .11, 0, .11], 36));
      k.a("brassD", tor(.23, .008, TAU, 32, 5), [0, .097, 0], [HP, 0, 0]); k.a(i === 2 ? "violet" : "red", sph(.05, 10), [0, .1, 0], O, [1, .3, 1]);
    });
  },
  suite: (k) => {
    k.a("black", rbox(2, 1.26, .2, .07, .02));
    k.a(k.tex("cas", 512, 230, (c, w, h, r) => {
      sheet(c, w, h, "#eadfc2", r, 500); c.fillStyle = "#b3221c"; c.fillRect(0, 0, w, 20); c.fillStyle = "#5a2f7a"; c.fillRect(0, 22, w, 7);
      ink(c, "#8a7a5a", 1.5); for (let i = 0; i < 2; i++) wob(c, [w * .3, 68 + i * 24, w * .95, 68 + i * 24], r, false, .6);
      hand(c, "06", w * .14, 68, 74, "#1d1436", r); hand(c, "side A — last call", w * .62, 52, 24, "#3a2a18", r);
      c.fillStyle = "#17130f"; c.fillRect(w * .2, h * .46, w * .6, h * .46);
    }), new T.PlaneGeometry(1.76, .8), [0, .14, .102]);
    k.a("iron", rbox(1, .34, .02, .05, .005), [0, -.01, .108]);
    for (const s of [-1, 1]) k.g([s * .3, -.01, .12], [0, 0, k.r()], () => {
      k.a("woodD", zc(s < 0 ? .16 : .11, .02, 28)); k.a("ivory", tor(.062, .014, TAU, 20, 6), [0, 0, .012]);
      for (let i = 0; i < 6; i++) k.a("ivory", box(.02, .03, .02), [Math.cos((i * TAU) / 6) * .04, Math.sin((i * TAU) / 6) * .04, .012], [0, 0, (i * TAU) / 6 + HP]);
    });
    k.a("glass", rbox(.96, .3, .012, .04, .004), [0, -.01, .142]); k.a("black", ext(poly([-.72, 0, .72, 0, .6, .3, -.6, .3]), .03, .008), [0, -.63, .1]);
    for (const x of [-.42, -.16, .16, .42]) k.a("iron", zc(Math.abs(x) > .3 ? .05 : .03, .01, 14), [x, -.5, .125]);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(k, "steel", [sx * .9, sy * .53, .1], .035, k.r() * 3);
    screw(k, "steel", [0, -.4, .125], .03, .6); k.a("brass", box(.14, .03, .02), [0, -.61, .125]);
  },
  wardrobe: (k) => {
    k.a("navy", pillow(1.74, .26, 1.3), [0, -.2, 0]); k.a("coat", pillow(1.66, .26, 1.22), [0, .02, .01]); k.a("coat", pillow(1.56, .2, 1.1), [0, .2, .03]);
    k.a("navy", pillow(1, .14, .34), [0, .32, -.4], [.3, 0, 0]); k.a("ivory", box(.2, .01, .1), [0, .4, -.36], [.3, 0, 0]);
    for (let i = 0; i < 3; i++) k.a("brass", cyl(.04, .04, .02, 14), [-.5 + i * .5, .28, .5]);
    for (const s of [-1, 1]) {
      k.a("navy", ext(poly([0, 0, s * .4, .1, s * .08, .55]), .03, .01), [s * .06, .31, -.42], [HP, 0, 0]);
      k.g([s * .34, .36 + (s > 0 ? .05 : 0), .16], [0, s * .5, s * .04], () => {
        k.a("coat", pillow(1.2, .15, .38, .45)); k.a("navy", pillow(.16, .17, .4, .3), [-s * .54, 0, 0]); k.a("brass", cyl(.035, .035, .02, 12), [-s * .54, .09, .1]);
        k.a("yellow", sph(1, 16), [s * .12, .07, 0], O, [.2, .025, .14]);
        for (let i = 0; i < 14; i++) { const a = (i * TAU) / 14; k.a("twine", box(.035, .008, .01), [s * .12 + Math.cos(a) * .17, .085, Math.sin(a) * .115], [0, HP - a, 0]); }
      });
    }
  },
  procession: (k) => {
    const m = k.tex("score", 1024, 236, (c, w, h, r) => {
      c.beginPath(); c.moveTo(18, 0); for (let i = 0; i <= 12; i++) c.lineTo(w - 10 - r() * 22, (h * i) / 12); for (let i = 12; i >= 0; i--) c.lineTo(8 + r() * 20, (h * i) / 12); c.closePath(); c.clip();
      sheet(c, w, h, "#ead9ae", r, 900); ink(c, "#2a1a10", 2);
      for (let s = 0; s < 5; s++) wob(c, [20, 70 + s * 20, w / 2, 70 + s * 20, w - 20, 70 + s * 20], r, false, .7);
      for (let b = 1; b < 5; b++) wob(c, [(b * w) / 5 + 40, 70, (b * w) / 5 + 40, 150], r, false, .8);
      ink(c, "#2a1a10", 5); c.beginPath(); c.moveTo(70, 176); c.bezierCurveTo(30, 150, 110, 20, 78, 34); c.bezierCurveTo(40, 60, 120, 110, 84, 132); c.bezierCurveTo(50, 140, 52, 100, 78, 104); c.stroke();
      c.fillStyle = "#2a1a10";
      for (let i = 0, p = 4, ly = 120; i < 17; i++) {
        p = Math.max(0, Math.min(9, p + Math.round((r() - .5) * 5))); const x = 150 + i * 50, y = 160 - p * 10;
        c.save(); c.translate(x, y); c.rotate(-.4); c.beginPath(); c.ellipse(0, 0, 11, 7.5, 0, 0, TAU); c.fill(); c.restore();
        ink(c, "#2a1a10", 3); wob(c, [x + 10, y, x + 10, y - 58], r, false, .5); if (i % 2) { c.lineWidth = 7; wob(c, [x - 40, ly - 58, x + 10, y - 58], r, false, .5); } ly = y;
      }
      hand(c, "Processional — slowly, as if leaving", w * .36, 26, 24, "#5a2f7a", r); hand(c, "last call ... last call ...", w * .6, 208, 24, "#8e1d16", r);
    }, true);
    k.a(m, curl(new T.PlaneGeometry(2.7, .62, 72, 1), (t) => 1.5 * Math.sin(t * 7) + (t > .86 ? 8 : 0)), O, [0, 0, .05]);
    k.a("brass", rbox(.2, .14, .07, .02, .008), [0, .31, 0]); k.a("steel", tor(.05, .012, PI, 12, 5), [0, .38, 0]);
  },
  curtain: (k) => {
    const w = .5, h = .62, a = .62; let x = 0, z = 0;
    for (let i = 0; i < 6; i++) {
      const yaw = i % 2 ? a : -a;
      k.g([x, 0, z], [0, yaw, 0], () => {
        k.a("ivory", ext(poly([0, 0, w, 0, w, h * .55, w * .75, h, w * .5, h * .55, w * .25, h, 0, h * .55]), .012));
        k.a("brass", box(w, .07, .018), [w / 2, .06, 0]); k.a("glow", box(w, .008, .02), [w / 2, .1, 0]);
        k.a(i % 2 ? "violet" : "red", sph(.032, 8), [w * .25, h * .62, .01], O, [1, 1, .35]); k.a(i % 2 ? "red" : "violet", sph(.032, 8), [w * .75, h * .62, .01], O, [1, 1, .35]);
        k.a("brassD", sph(.014, 6), [w * .5, .06, .012]);
      });
      x += Math.cos(yaw) * w; z -= Math.sin(yaw) * w;
    }
    k.a("ivory", box(.1, .12, .012), [x + .04, .2, z]);
  },
  organ: (k) => {
    for (const s of [-1, 1]) { k.a("steel", rbox(.11, 1.2, .11, .02, .012), [s * .17, .6, 0]); k.a("glow", box(.112, .014, .112), [s * .17, 1.12, 0]); }
    k.a("steel", tor(.17, .056, PI, 20, 8), O, [0, 0, PI]);
    k.a("steel", lathe([.05, -.2, .045, -.24, .045, -.72, .075, -.74, .075, -.78, .04, -.8, .085, -.88, .09, -.94, .06, -1, 0, -1.02], 18));
    k.a("brass", tor(.05, .018, TAU, 16, 6), [0, -.42, 0], [HP, 0, 0]); k.a("twine", tube([[.05, -.42, .03], [.22, -.56, .08], [.3, -.77, .06]], .009, 12));
    k.g([.42, -.74, .06], [0, -.2, .3], () => {
      k.a("paper", ext(hole(rrect(.36, .2, .03), -.13, 0, .02), .012));
      k.a(k.tex("a440", 256, 140, (c, w, h, r) => { sheet(c, w, h, "#e6d5a6", r, 150); hand(c, "A 440", w * .5, h / 2, 62, "#1d1436", r); }), new T.PlaneGeometry(.24, .16), [.04, 0, .008]);
    });
  },
  cathedral: (k) => {
    k.g(O, [0, 0, HP], () => {
      k.a("red", lathe([.2, -.56, .215, -.3, .215, .3, .2, .56], 28));
      k.a(k.tex("fuse", 256, 256, (c, w, h, r) => {
        sheet(c, w, h, "#eadfc0", r, 300); c.fillStyle = "#8e1d16"; c.fillRect(0, 0, w, 16); c.fillRect(0, h - 16, w, 16);
        c.translate(w / 2, h / 2); c.rotate(HP); c.scale(1, .34); hand(c, "13A", 0, 0, 104, "#1d1436", r);
      }), cyl(.218, .218, .46, 28, true), O, [0, PI, 0]);
      for (const s of [0, PI]) k.g(O, [s, 0, 0], () => {
        k.a("brass", lathe([0, .84, .08, .84, .22, .8, .24, .76, .24, .52, .255, .5, .255, .47, .22, .47], 28));
        k.a("glow", tor(.245, .01, TAU, 28, 5), [0, .5, 0], [HP, 0, 0]); k.a("brassD", tor(.242, .008, TAU, 28, 5), [0, .68, 0], [HP, 0, 0]); k.a("steel", sph(.06, 10), [0, .85, 0]);
      });
    });
    k.a("steel", tube([[.84, 0, 0], [1.12, 0, 0], [1.3, -.03, 0], [1.37, -.2, 0], [1.37, -.55, .04]], .028, 24));
    k.a("steel", tube([[-.84, 0, 0], [-1.08, 0, 0], [-1.24, .06, 0], [-1.33, .26, 0], [-1.45, .3, 0], [-1.52, .2, 0], [-1.45, .1, 0]], .028, 30));
  },
  ritual: (k) => {
    k.a("brass", ext(hole(circ(.5), 0, .34, .07), .06, .012, 28));
    for (const s of [-1, 1]) k.a("brass", tor(.47, .028, TAU, 40, 6), [0, 0, s * .03]);
    k.a("violet", zc(.27, .012, 28), [0, -.08, .04]); k.a("brass", zc(.07, .02, 16), [0, -.02, .05]); k.a("brass", ext(poly([-.03, 0, .03, 0, .06, -.2, -.06, -.2]), .02), [0, -.04, .05]);
    for (let i = 0; i < 9; i++) { const a = HP + .6 + (i * (TAU - 1.2)) / 8; k.a("brassD", sph(.02, 6), [Math.cos(a) * .39, Math.sin(a) * .39, .04]); }
    k.a("cord", tube([[0, .34, .07], [-.1, .56, .05], [-.3, 1.1, 0], [-.12, 1.55, 0], [.2, 1.5, 0], [.3, 1.05, 0], [.1, .56, -.05], [0, .34, -.07]], .032, 60, true));
    k.a("cord", sph(.07, 10), [.04, 1.58, 0], O, [1.2, .8, 1]); k.rod("cord", [.04, 1.6, 0], [-.08, 1.8, .03], .02, .012); k.rod("cord", [.04, 1.6, 0], [.16, 1.78, -.03], .02, .012);
  },
  pool: (k) => {
    k.a("brass", zc(.4, .44, 36)); k.a("brass", ext(poly([0, .4, 1.04, .4, 1.04, .27, .3, .1, 0, .1]), .42, .01));
    for (const s of [-1, 1]) { k.a("brassD", tor(.3, .018, TAU, 32, 5), [0, 0, s * .222]); k.a("brass", zc(.13, .02, 20), [0, 0, s * .225]); }
    k.a("iron", box(.17, .02, .3), [.34, .412, 0]); k.a("brassD", box(.1, .02, .3), [.46, .405, 0], [0, 0, .25]); k.a("wood", sph(.085, 10), [.33, .37, .02]);
    k.a("iron", box(.012, .055, .32), [1.05, .335, 0]); k.a("red", rbox(.12, .2, .46, .02, .01), [.88, .33, 0]);
    k.a("brass", box(.08, .08, .05), [-.42, 0, 0]); k.a("steel", tor(.13, .02, TAU, 24, 6), [-.57, -.02, 0]);
    k.a("cord", tube([[-.66, -.1, 0], [-.8, -.4, .08], [-.5, -.68, .14], [0, -.7, .08], [.45, -.6, -.04], [.7, -.72, 0]], .035, 40)); k.a("cord", sph(.06, 8), [.7, -.72, 0]);
  },
  gallery: (k) => {
    const m = k.tex("film", 1024, 300, (c, w, h, r) => {
      c.fillStyle = "#1a110c"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 24; i++) for (const y of [12, h - 38]) c.clearRect(14 + i * 42.6, y, 22, 26);
      for (let f = 0; f < 3; f++) {
        const x = 26 + f * 330, g = c.createLinearGradient(x, 52, x, h - 52); g.addColorStop(0, "#f6b85c"); g.addColorStop(1, "#7a3a8c"); c.fillStyle = g; c.fillRect(x, 52, 312, h - 104);
        c.fillStyle = "#fff0c0"; c.fillRect(x + 200, 84, 76, 108); ink(c, "#1b0f14", 4); c.strokeRect(x + 200, 84, 76, 108); wob(c, [x + 238, 84, x + 238, 192], r); wob(c, [x + 200, 138, x + 276, 138], r);
        const px = x + 50 + f * 62, s = 1 + f * .22; c.fillStyle = "#1b0f14"; c.beginPath(); c.arc(px, 150 - 16 * s, 15 * s, 0, TAU); c.fill();
        c.beginPath(); c.moveTo(px - 20 * s, 248); c.lineTo(px - 13 * s, 150); c.lineTo(px + 13 * s, 150); c.lineTo(px + 20 * s, 248); c.fill();
        hand(c, `${17 + f}A`, x + 286, 45, 13, "#f6b85c", r);
      }
    }, true);
    k.a(m, curl(new T.PlaneGeometry(2.7, .79, 80, 1), (t) => (t < .16 ? -4 : t > .58 ? 2 + 15 * (t - .58) : .5)), O, [0, -.35, .06]);
  },
  valley: (k) => {
    const pl = k.tex("plaid", 256, 256, (c, w, h, r) => {
      c.fillStyle = "#5b2f7c"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? "rgba(232,156,44,.6)" : "rgba(28,14,48,.55)"; c.fillRect(i * 32 + 6, 0, 9, h); c.fillRect(0, i * 32 + 6, w, 9); }
      ink(c, "rgba(255,230,180,.12)", 1); for (let i = 0; i < 90; i++) { const y = r() * h; wob(c, [0, y, w, y + 3], r); }
    });
    k.a(pl, pillow(1.9, .3, 1.5, .6), [0, -.45, 0]);
    for (const s of [-1, 1]) k.a(pl, pillow(1, .2, 1.36), [s * .74, -.1, 0], [0, 0, s * 1.02]);
    k.a(pl, pillow(1.4, .18, .7), [0, -.36, .62], [-.4, 0, 0]); k.a(pl, pillow(1.5, .2, .9), [0, -.02, -.62], [1, 0, 0]);
    k.a("ivory", box(.6, .46, .5), [0, -.06, 0]); k.a("red", ext(poly([-.4, 0, .4, 0, 0, .34]), .62, .01), [0, .17, 0]); k.a("woodD", box(.1, .22, .1), [.18, .4, -.1]); k.a("brass", box(.13, .03, .13), [.18, .52, -.1]);
    for (const s of [-1, 1]) { k.a("glow", box(.13, .15, .012), [s * .18, -.02, .252]); k.a("woodD", box(.15, .015, .016), [s * .18, -.02, .256]); k.a("woodD", box(.015, .17, .016), [s * .18, -.02, .256]); }
    k.a("wood", box(.12, .24, .014), [0, -.17, .252]); k.a("brass", sph(.014, 6), [.035, -.17, .262]); k.a("glow", zc(.05, .012, 12), [0, .28, .318]);
    for (let i = 0; i < 15; i++) { const x = -.84 + i * .12; k.rod("twine", [x, -.47, .73], [x + (k.r() - .5) * .05, -.55, .86], .012); }
  },
  reservoir: (k) => {
    k.a("water", lathe([0, -.78, .43, -.78, .47, -.72, .47, .04, 0, .04], 32));
    k.a("ivory", tor(.2, .006, TAU, 24, 4), [.08, .045, .05], [HP, 0, 0]); k.a("ivory", tor(.09, .005, TAU, 16, 4), [-.15, .045, -.1], [HP, 0, 0]);
    k.a("glass", lathe([0, -.85, .47, -.85, .53, -.77, .53, .42, .45, .56, .37, .62, .37, .8, .4, .82], 36));
    for (let i = 0; i < 14; i++) k.a("water", sph(.022, 6), [(k.r() - .5) * .6, .1 + k.r() * .42, (k.r() - .5) * .6], [0, 0, .12], [.6, 2.4, .6]);
    for (let i = 0; i < 5; i++) k.a("ivory", sph(.09 + k.r() * .04, 10), [-.16 + i * .08, .6 + (i % 2) * .04, (k.r() - .5) * .1]);
    k.a("brass", lathe([0, .99, .36, .99, .43, .96, .43, .78, .45, .76, .45, .72, .41, .72], 36)); k.g([0, .87, 0], O, () => knurl(k, "brassD", .43, .14, 28));
    k.a(k.tex("rain", 512, 280, (c, w, h, r) => {
      sheet(c, w, h, "#e9dab0", r, 500); ink(c, "#5a2f7a", 4); c.strokeRect(12, 12, w - 24, h - 24); c.lineWidth = 1.5; c.strokeRect(22, 22, w - 44, h - 44);
      hand(c, "RAIN", w / 2, h * .44, 118, "#1d4f9c", r); hand(c, "caught on the roof, thursday", w / 2, h * .8, 25, "#3a2a18", r);
      ink(c, "#1d4f9c", 3); for (const x of [.12, .88]) wob(c, [w * x, h * .3, w * x - 12, h * .5, w * x, h * .58, w * x + 12, h * .5], r, true, 1);
    }), new T.CylinderGeometry(.536, .536, .52, 24, 1, true, -.85, 1.7), [0, -.3, 0]);
    k.a("twine", tor(.385, .022, TAU, 28, 6), [0, .68, 0], [HP, 0, 0]);
    for (const s of [-1, 1]) { k.a("twine", tor(.07, .016, TAU, 14, 5), [s * .09, .66, .42], [0, 0, s * .5], [1.3, .7, 1]); k.rod("twine", [0, .67, .4], [s * .12, .42, .52], .016); }
  },
  citadel: (k) => {
    k.a("brass", lathe([0, -.52, .3, -.52, .34, -.48, .27, -.42, .3, -.38, .62, -.2, .84, .05, .9, .3, .93, .33, .9, .36, .86, .32, .8, .07, .58, -.15, 0, -.3], 44));
    for (const [r, y] of [[.63, -.19], [.85, .06]] as const) k.a("brassD", tor(r, .012, TAU, 44, 5), [0, y, 0], [HP, 0, 0]);
    for (let i = 0; i < 3; i++) k.a("brass", sph(.06, 10), [Math.sin((i * TAU) / 3) * .26, -.55, Math.cos((i * TAU) / 3) * .26]);
    k.a("glow", cyl(.42, .42, .01, 28), [0, -.19, 0]);
    const arch = (w: number, h: number): T.Shape => { const s = new T.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.absarc(0, h, w, 0, PI, false); s.lineTo(-w, 0); return s; };
    k.g([0, -.24, -.05], [-.1, .28, 0], () => {
      const f = arch(.3, .6);
      for (const s of [-1, 1]) {
        const lo = new T.Path(); lo.moveTo(s * .04, .07); lo.lineTo(s * .25, .07); lo.lineTo(s * .25, .56); lo.lineTo(s * .04, .56); lo.closePath(); f.holes.push(lo);
        const hi = new T.Path(); hi.moveTo(s * .04, .64); hi.lineTo(s * .25, .64); hi.absarc(0, .64, .25, s > 0 ? 0 : PI, s > 0 ? HP - .16 : HP + .16, s < 0); hi.closePath(); f.holes.push(hi);
      }
      k.a("woodD", ext(f, .07, .008)); k.a("glow", ext(arch(.27, .6), .012)); k.a("woodD", box(.74, .05, .14), [0, -.01, .02]);
      k.a("violet", box(.2, .2, .01), [-.145, .46, .012]); k.a("brass", sph(.016, 6), [.02, .3, .05]);
    });
  },
  bubbles: (k) => {
    const bz = (y: number): number => -.36 - .15 * y;
    k.a("wood", rbox(.92, .88, .07, .12, .02), O, [HP, 0, 0]);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) { k.rod("wood", [sx * .36, -.03, sz * .34], [sx * .43, -.92, sz * .41], .05, .032, 10); k.a("woodD", sph(.022, 6), [sx * .36, .037, sz * .34]); }
      k.rod("wood", [sx * .4, -.6, -.38], [sx * .4, -.6, .38], .022); k.rod("wood", [sx * .37, .03, bz(0)], [sx * .41, 1.08, bz(1.08)], .045, .034, 10); k.a("wood", sph(.045, 10), [sx * .41, 1.1, bz(1.1)]);
    }
    k.rod("wood", [-.4, -.5, .375], [.4, -.5, .375], .022); k.rod("wood", [-.4, -.68, -.385], [.4, -.68, -.385], .022);
    for (let i = 0; i < 3; i++) {
      const y = .42 + i * .26; k.a("wood", rbox(.8, i === 2 ? .2 : .12, .035, .03, .008), [0, y, bz(y)], [-.15, 0, 0]);
      for (const sx of [-1, 1]) k.a("woodD", sph(.016, 6), [sx * .36, y, bz(y) + .03]);
    }
    for (const x of [-.3, 0, .3]) k.a("brass", sph(.014, 6), [x, .01, .44]);
  },
  spores: (k) => {
    const m = k.tex("map", 1024, 724, (c, w, h, r) => {
      sheet(c, w, h, "#e5d4a4", r, 1600); ink(c, "rgba(90,60,20,.28)", 2); for (const f of [1 / 3, 2 / 3]) wob(c, [w * f, 0, w * f, h], r); wob(c, [0, h / 2, w, h / 2], r);
      const X = w / 2, Y = h * .52; ink(c, "#1d4f9c", 4); for (const R of [58, 118, 182, 250]) ring(c, X, Y, R, r);
      for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12 + .13, R0 = i % 3 ? 118 : 58, R1 = i % 4 ? 250 : 296; wob(c, [X + Math.cos(a) * R0, Y + Math.sin(a) * R0, X + Math.cos(a) * R1, Y + Math.sin(a) * R1], r); }
      c.lineWidth = 2; for (let i = 0; i < 40; i++) { const a = r() * TAU, R = 64 + r() * 180; wob(c, [X + Math.cos(a) * R, Y + Math.sin(a) * R, X + Math.cos(a + .12) * R, Y + Math.sin(a + .12) * R], r, false, 1); }
      ink(c, "#3f86d8", 10); wob(c, [0, h * .78, w * .22, h * .7, X - 40, Y + 30, X + 60, Y - 50, w * .8, h * .22, w, h * .16], r, false, 4);
      c.fillStyle = "#1d4f9c"; c.beginPath(); c.arc(X, Y, 20, 0, TAU); c.fill();
      hand(c, "THE ROUND CITY", X, 44, 44, "#1d4f9c", r); hand(c, "you are not here", w * .76, h * .92, 24, "#8e1d16", r);
      ink(c, "#8e1d16", 3); wob(c, [w * .2, 80, w * .2, 160], r); wob(c, [w * .2 - 30, 120, w * .2 + 30, 120], r); hand(c, "N", w * .2, 60, 26, "#8e1d16", r);
    });
    k.a(m, curl(new T.PlaneGeometry(2.5, 1.77, 90, 1), (t) => (t < .13 ? 11 : t > .88 ? 12 : .22)), O, [-.12, 0, 0]);
    k.a("red", zc(.09, .03, 14), [.62, -.6, .06]); k.a("brassD", zc(.04, .034, 8), [.62, -.6, .062]);
  },
  desert: (k) => {
    k.a("wood", rbox(2.4, .26, .06, .01, .008));
    k.a(k.tex("rule", 1024, 110, (c, w, h, r) => {
      sheet(c, w, h, "#c99a58", r, 500); ink(c, "#2a160a", 2);
      for (let i = 0; i <= 96; i++) { const x = 20 + i * 10.25; wob(c, [x, 0, x, i % 8 === 0 ? 46 : i % 4 === 0 ? 32 : 18], r, false, .4); if (i % 8 === 0 && i > 0 && i < 96) hand(c, String(i / 8), x, 76, 30, "#2a160a", r); }
    }), new T.PlaneGeometry(2.38, .24), [0, 0, .032]);
    for (const s of [-1, 1]) { k.a("brass", box(.08, .27, .07), [s * 1.17, 0, 0]); k.a("brassD", sph(.02, 6), [s * 1.17, 0, .036]); }
    const w: V3[] = [];
    for (let i = 0; i <= 78; i++) { const a = (i * TAU) / 13, cs = Math.cos(a), sn = Math.sin(a); w.push([-.62 + i * .0065, Math.sign(cs) * Math.abs(cs) ** .35 * .15, Math.sign(sn) * Math.abs(sn) ** .35 * .05]); }
    w.push([-.08, -.32, .06], [.02, -.62, .04], [.04, -.95, .03]); k.a("twine", tube(w, .013, 260, false, 5));
    k.a("brass", lathe([0, .12, .03, .12, .05, .08, .11, .05, .12, -.03, .02, -.26, 0, -.3], 16), [.04, -1.07, .03]); k.a("steel", sph(.02, 6), [.04, -1.37, .03]);
    k.a("twine", tube([[-.62, .15, 0], [-.8, .24, .05], [-.95, .2, .08], [-.9, .08, .1], [-.78, .16, .1]], .013, 20, false, 5));
  },
  park: (k) => ticket(k, "rail", hole(hole(poly([-1, -.53, .32, -.53, .43, -.34, .54, -.53, 1, -.53, 1, .53, -1, .53]), -.62, -.3, .06), .78, .3, .045), 2 / 1.06, (c, w, h, r) => {
    sheet(c, w, h, "#d8be86", r); c.fillStyle = "rgba(90,47,122,.5)"; c.fillRect(w * .73, 0, w * .06, h); ink(c, "#2a1a10", 3); c.strokeRect(12, 12, w - 24, h - 24);
    hand(c, "SKYMALL & VALLEY Rly.", w * .37, h * .14, 24, "#2a1a10", r); hand(c, "PARK HALT", w * .4, h * .38, 52, "#1d1436", r);
    hand(c, "to  GORGE VIEW", w * .42, h * .6, 34, "#1d1436", r); hand(c, "third class · single", w * .44, h * .86, 20, "#3a2a18", r);
    hand(c, "1d", w * .89, h * .62, 92, "#8e1d16", r); hand(c, "0417", w * .89, h * .9, 22, "#3a2a18", r);
  }, .04),
  gorge: (k) => {
    const A = .3;
    k.a("brass", zc(.13, .11, 24), [0, .75, 0]); screw(k, "steel", [0, .75, .06], .05, .5);
    k.a("brass", cyl(.035, .035, .34, 12), [0, 1.02, 0]); k.g([0, 1.08, 0], O, () => { k.a("brass", cyl(.05, .05, .2, 14)); knurl(k, "brassD", .05, .2, 14); }); k.a("brass", sph(.05, 10), [0, 1.2, 0]);
    k.g([0, .75, 0], [0, 0, A], () => {
      k.a("brass", rbox(.1, 1.25, .05, .02, .008), [0, -.66, 0]); k.a("brassD", box(.03, .85, .056), [0, -.62, 0]); k.a("steel", cyl(.032, .032, .12, 10), [0, -1.33, 0]);
      k.a("steel", new T.ConeGeometry(.02, .3, 8), [0, -1.53, 0], [PI, 0, 0]); screw(k, "brass", [0, -1.3, .03], .03, 1);
    });
    k.g([0, .75, 0], [0, 0, -A], () => {
      k.a("brass", rbox(.1, .98, .05, .02, .008), [0, -.52, 0]); k.a("brassD", box(.03, .6, .056), [0, -.5, 0]); k.a("brass", zc(.075, .08, 16), [0, -1.02, 0]); screw(k, "steel", [0, -1.02, .04], .03, 2);
      k.a("brass", cyl(.06, .06, .14, 12), [0, -1.14, 0]); k.a("yellow", cyl(.042, .042, .42, 6), [0, -1.28, 0]);
      k.a("wood", new T.ConeGeometry(.042, .14, 6), [0, -1.56, 0], [PI, 0, 0]); k.a("iron", new T.ConeGeometry(.016, .055, 6), [0, -1.61, 0], [PI, 0, 0]);
    });
    k.a("steel", tor(.55, .016, 2 * A + .3, 20, 6), [0, .75, -.04], [0, 0, -HP - A - .15]);
    k.g([Math.sin(A) * .55, .75 - Math.cos(A) * .55, .045], [HP, 0, 0], () => { k.a("brass", cyl(.06, .06, .04, 14)); knurl(k, "brassD", .06, .04, 12); });
  },
  pyramids: (k) => {
    k.a("brass", cyl(.5, .54, .07, 3), [0, -.86, 0]); k.a("brass", cyl(.42, .42, .06, 3), [0, -.62, 0]);
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3, b = a + PI / 3;
      k.g([Math.sin(a) * .36, -.74, Math.cos(a) * .36], O, () => { k.a("steel", cyl(.03, .03, .22, 8)); k.a("brass", cyl(.1, .1, .05, 16)); knurl(k, "brassD", .1, .05, 14); });
      k.rod("wood", [Math.sin(b) * .16, -.9, Math.cos(b) * .16], [Math.sin(b) * .56, -1.5, Math.cos(b) * .56], .07, .05, 8); k.a("brass", sph(.06, 8), [Math.sin(b) * .57, -1.52, Math.cos(b) * .57]);
    }
    k.a("brass", cyl(.46, .46, .07, 40), [0, -.54, 0]); k.a("ivory", cyl(.445, .445, .01, 40), [0, -.5, 0]); k.a("brass", cyl(.36, .38, .05, 40), [0, -.48, 0]);
    for (let i = 0; i < 36; i++) { const a = (i * TAU) / 36; k.a("iron", box(.008, .004, i % 3 ? .03 : .06), [Math.sin(a) * .41, -.493, Math.cos(a) * .41], [0, a, 0]); }
    k.g([0, -.46, 0], [0, -.9, 0], () => {
      for (const s of [-1, 1]) {
        const st = poly([-.2, 0, .2, 0, .07, .64, -.07, .64]), h = new T.Path(); h.moveTo(-.1, .08); h.lineTo(.1, .08); h.lineTo(.03, .42); h.lineTo(-.03, .42); h.closePath(); st.holes.push(h);
        k.a("brass", ext(st, .05, .008), [s * .32, 0, 0], [0, HP, 0]);
        k.g([s * .37, .58, 0], [0, 0, HP], () => { k.a("brass", cyl(.06, .06, .06, 14)); knurl(k, "brassD", .06, .06, 12); });
      }
      k.rod("steel", [-.36, .58, 0], [.36, .58, 0], .03);
      k.g([-.26, .58, 0], [0, 0, HP], () => { k.a("brass", cyl(.24, .24, .03, 32)); k.a("ivory", cyl(.225, .225, .034, 32)); k.a("brass", cyl(.17, .17, .04, 32)); });
      k.g([0, .58, 0], [HP - .3, 0, 0], () => {
        k.a("brass", lathe([.045, -.7, .062, -.68, .062, -.54, .05, -.52, .05, -.22, .08, -.2, .08, .42, .1, .46, .105, .64, .09, .64], 24));
        k.a("violet", cyl(.09, .09, .01, 20), [0, .62, 0]); k.a("iron", cyl(.04, .04, .01, 12), [0, -.7, 0]);
        k.a("glow", cyl(.028, .028, .3, 10), [0, .1, -.125]); for (const e of [-.06, .26]) k.a("brass", cyl(.036, .036, .04, 10), [0, e, -.125]);
        k.g([.1, -.1, 0], [0, 0, HP], () => { k.a("brass", cyl(.05, .05, .05, 12)); knurl(k, "brassD", .05, .05, 10); });
      });
    });
  },
  forest: (k) => {
    k.a("blue", lathe([0, 1.02, .1, 1.01, .17, .95, .19, .82, .17, .64, .19, .46, .2, .3, .15, .15, .1, .1, 0, .1], 28));
    for (let i = 0; i < 6; i++) { const a = (i * TAU) / 6; k.a("navy", sph(1, 8), [Math.sin(a) * .165, .62, Math.cos(a) * .165], [0, a, 0], [.035, .24, .03]); }
    k.a("yellow", tor(.2, .014, TAU, 28, 5), [0, .3, 0], [HP, 0, 0]); k.a("ivory", cyl(.07, .07, .012, 16), [0, 1.022, 0]); k.a("red", sph(.03, 8), [0, 1.03, 0], O, [1, .4, 1]);
    k.a("brass", lathe([.105, .1, .09, .06, .09, -.02, .06, -.05, 0, -.05], 18)); k.a("steel", cyl(.04, .04, .95, 12), [0, -.5, 0]);
    k.a("steel", warp(cyl(.04, .04, .24, 12), (v) => { const t = .5 - v.y / .24; v.x *= 1 + t * .7; v.z *= 1 - t * .85; }), [0, -1.09, 0]);
    k.a("glow", box(.13, .006, .014), [0, -1.212, 0]);
  },
  temple: (k) => {
    k.g(O, [0, 0, HP], () => {
      k.a("tan", lathe([0, -.76, .2, -.75, .27, -.69, .28, -.5, .23, -.4, .22, .4, .28, .5, .27, .69, .2, .75, 0, .76], 30));
      for (const [m, y, r, w] of [["red", .6, .284, .12], ["violet", .27, .226, .11], ["yellow", .07, .225, .11], ["black", -.13, .225, .11], ["brass", -.6, .284, .12]] as const) k.a(m, cyl(r, r, w, 30, true), [0, y, 0]);
    });
    k.a("steel", tube([[-.75, 0, 0], [-1.2, 0, 0], [-1.5, .02, 0], [-1.72, -.02, .02]], .03, 20));
    k.a("steel", tube([[.75, 0, 0], [1.2, 0, 0], [1.42, .04, 0], [1.56, .2, 0], [1.5, .36, 0], [1.36, .3, 0], [1.4, .14, .03]], .03, 30));
    for (const s of [-1, 1]) k.a("steel", sph(.07, 10), [s * .76, 0, 0], O, [1.2, 1, 1]);
  },
  canal: (k) => {
    const B: V3 = [-1.15, .42, 0], S: V3 = [1.15, .42, 0], Lp: V3 = [-.55, 0, .08], Lm: V3 = [-.55, 0, -.08], Rp: V3 = [.55, 0, .08], Rm: V3 = [.55, 0, -.08], Mp: V3 = [0, .36, .36], Mm: V3 = [0, .36, -.36];
    const A: V3 = [0, .98, 0], sL: V3 = [-.44, .1, 0], sR: V3 = [.44, .1, 0], sF: V3 = [0, .1, .15], sB: V3 = [0, .1, -.15];
    const f = (...v: V3[]): number[] => { const q: number[] = []; for (const p of v) q.push(p[0], p[1], p[2]); return q; };
    const page = k.tex("boat", 512, 512, (c, w, h, r) => {
      sheet(c, w, h, "#efe6cc", r, 500); ink(c, "rgba(31,86,176,.35)", 1.5); for (let i = 1; i < 14; i++) wob(c, [0, i * 36, w, i * 36], r, false, .5);
      for (let i = 0; i < 6; i++) hand(c, ["the water is rising,", "come anyway —", "bring the house", "and the boat", "I will wait at the lock", "until last call"][i] ?? "", w / 2, 150 + i * 36, 26, "#1d1436", r);
    });
    k.a(page, tris(f(B, Lp, Mp, Lp, Rp, Mp, Rp, S, Mp, B, Mm, Lm, Lm, Mm, Rm, Rm, Mm, S, Lp, Lm, Rm, Lp, Rm, Rp, B, Lm, Lp, S, Rp, Rm)));
    k.a("ivory", tris(f(A, sL, sF, A, sF, sR, A, sB, sL, A, sR, sB)));
    for (const s of [-1, 1]) { const P1: V3 = [-.86, .22, s * .07], P2: V3 = [.86, .22, s * .07], Q: V3 = [0, .2, s * .27], Mo: V3 = [0, .375, s * .39]; k.a("paper", tris(f(B, P1, Mo, P1, Q, Mo, Mo, Q, P2, Mo, P2, S))); }
  },
  villa: (k) => {
    k.a("brass", ext(rrect(1.7, 1.5, .3), .05, .02)); k.a("navy", ext(rrect(1.5, 1.3, .22), .05, .01), [0, 0, .03]);
    const pin = rrect(1.36, 1.16, .18); pin.holes.push(new T.Path(rrect(1.32, 1.12, .16).getPoints(8))); k.a("ivory", new T.ShapeGeometry(pin, 8), [0, 0, .067]);
    k.a("brass", ext(poly([-.18, -.5, .18, -.5, .18, -.42, .07, -.4, .07, .5, -.02, .5, -.2, .36, -.16, .29, -.07, .35, -.07, -.4, -.18, -.42]), .1, .025), [-.33, 0, .12]);
    k.a("brass", ext(poly([-.26, .5, .28, .5, .28, .4, 0, -.5, -.14, -.5, .12, .37, -.17, .37, -.19, .27, -.26, .27]), .1, .025), [.3, 0, .12]);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) screw(k, "brass", [sx * .62, sy * .52, .075], .045, k.r() * 3);
    k.a("glow", sph(.014, 6), [-.3, .46, .2]);
  },
  cloud: (k) => {
    k.a("steel", ext(poly([-1, -.16, .2, -.2, .9, -.12, 1, -.02, .93, .04, .86, -.02, .79, .04, .72, -.02, .65, .04, .58, -.02, .51, .04, .45, -.03, .1, -.06, -1, -.04]), .22, .01));
    k.g([.05, .02, 0], [0, 0, .18], () => {
      k.a("steel", ext(poly([-.62, .3, -.55, .37, 0, .15, .9, .1, 1, 0, .93, -.06, .86, 0, .79, -.06, .72, 0, .65, -.06, .58, 0, .51, -.06, .45, .02, 0, .04, -.58, .27]), .2, .01));
      for (let i = 0; i < 4; i++) k.a("iron", box(.02, .03, .2), [-.5 + i * .07, .345 - i * .028, 0], [0, 0, -.38]);
    });
    k.a("brass", zc(.05, .27, 12), [.05, .02, 0]); for (const z of [-.12, .12]) k.a("brassD", tor(.07, .014, TAU, 14, 5), [.05, .02, z]);
    k.g([0, -.1, 0], [0, 0, HP], () => k.a("red", lathe([.19, .28, .21, .32, .21, .5, .19, .53, .21, .57, .2, .9, .12, 1.15, .075, 1.3, .05, 1.3], 24)));
    const e: V3 = [-1.75, -.85, 0];
    k.a("yellow", tube([[-1.25, -.1, 0], [-1.55, -.1, 0], [-1.8, -.3, .1], [-1.6, -.72, .18], [-1.15, -.78, .1], [-.9, -.5, -.08], [-1.2, -.26, -.16], [-1.62, -.45, -.1], e], .05, 70));
    for (let i = 0; i < 5; i++) k.rod("brass", e, [e[0] - .04 + (k.r() - .5) * .1, e[1] - .2, (k.r() - .5) * .1], .012, .008, 5);
  },
  spires: (k) => {
    const p: number[] = []; for (let i = 0; i <= 10; i++) p.push(1.3 - (i % 2) * .04, -.42 + i * .084); for (let i = 0; i <= 10; i++) p.push(-1.3 + (i % 2) * .04, .42 - i * .084);
    const cols = ["#8e1d16", "#1d4f9c", "#5a2f7a", "#1d1d1d", "#a8620f"];
    k.g(O, [0, 0, .03], () => {
      ticket(k, "faces", hole(poly(p), -1.14, .27, .04), 2.6 / .84, (c, w, h, r) => {
        sheet(c, w, h, "#e4d2a6", r); ink(c, "#2a1a10", 2); c.strokeRect(22, 10, w - 44, h - 20); hand(c, "ADMIT ONE · FIVE FACES SEEN", w / 2, 24, 17, "#2a1a10", r);
        for (let i = 0; i < 5; i++) {
          const col = cols[i] ?? "#000", R = h * .27; c.save(); c.translate(w * (.14 + .18 * i), h * .55); c.rotate((r() - .5) * .4); c.globalAlpha = .88; ink(c, col, 4); ring(c, 0, 0, R, r); ring(c, 0, 0, R * .86, r);
          c.fillStyle = col; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * R * .3, -R * .18, R * .07, 0, TAU); c.fill(); wob(c, [s * R * .45, -R * .42 + (i % 2) * 6, s * R * .18, -R * .38 - (i % 2) * 6], r, false, .6); }
          wob(c, [0, -R * .08, -R * .06, R * .12, R * .04, R * .14], r, false, .5); c.beginPath();
          if (i === 0) c.arc(0, R * .1, R * .4, .3, PI - .3); else if (i === 1) c.arc(0, R * .72, R * .4, PI + .4, TAU - .4); else if (i === 2) c.ellipse(0, R * .42, R * .13, R * .19, 0, 0, TAU);
          else if (i === 3) { c.moveTo(-R * .3, R * .4); c.lineTo(R * .3, R * .4); } else c.arc(R * .1, R * .2, R * .32, .1, HP + .4);
          c.stroke(); c.restore(); hand(c, String(i + 1), w * (.14 + .18 * i) + h * .3, h * .88, 18, col, r);
        }
      }, .024);
      k.rod("steel", [1.12, .18, .016], [1.12, .32, .016], .01, .01, 5);
    });
  },
  masks: (k) => {
    const nar = (y: number): number => 1 - .3 * Math.max(0, -y), sz = (x: number, y: number): number => .5 * Math.sqrt(Math.max(0, 1 - (x / (.8 * nar(y / 1.05))) ** 2 - (y / 1.05) ** 2));
    const P = (x: number, y: number, o = .01): V3 => [x, y, sz(x, y) + o];
    k.a("ivory", warp(new T.SphereGeometry(1, 40, 28, 0, PI), (v) => { v.x *= .8 * nar(v.y); v.y *= 1.05; v.z *= .5; }));
    for (const s of [-1, 1]) {
      k.a("ivory", tube([P(s * .1, .4, .02), P(s * .3, .5, .03), P(s * .54, .4, .02)], .04, 16)); k.a("iron", tube([P(s * .16, .27), P(s * .32, .2), P(s * .5, .28)], .022, 16));
      k.a("violet", sph(1, 12), P(s * .44, -.14, 0), O, [.12, .09, .02]); k.a("iron", sph(.03, 8), P(s * .7, .12, 0));
      k.a("cord", tube([P(s * .7, .12), [s * .92, -.1, -.08], [s * .98, -.6, -.04], [s * .88, -1.05, .06]], .025, 24));
    }
    k.a("ivory", sph(1, 14), P(0, .06, .02), O, [.09, .24, .12]);
    k.a("iron", sph(1, 16), P(0, -.52, 0), [.25, 0, 0], [.17, .23, .04]); k.a("red", tor(.2, .035, TAU, 28, 8), P(0, -.52, .02), [.25, 0, 0], [.88, 1.18, .8]); k.a("glow", sph(1, 10), P(0, -.55, .03), [.25, 0, 0], [.08, .12, .02]);
    k.a("blue", box(.12, .12, .02), P(0, .74, 0), [-.44, 0, PI / 4]);
    k.a("brass", tube([P(.22, .98), P(.3, .76), P(.2, .6), P(.4, .44), P(.5, .1), P(.62, -.1)], .013, 30, false, 5));
  },
  apex: (k) => k.g(O, [0, 0, -.05], () => {
    ticket(k, "apexT", torn(1.5, 1.1, -1, k.r), 1.5 / 1.1, (c, w, h, r) => {
      sheet(c, w, h, "#e8d7aa", r); ink(c, "#8e1d16", 5); c.strokeRect(70, 14, w - 84, h - 28); c.lineWidth = 2; c.strokeRect(80, 24, w - 104, h - 48);
      ink(c, "#5a2f7a", 9); wob(c, [w * .56, h * .2, w * .84, h * .68, w * .28, h * .68], r, true, 3); ink(c, "#8e1d16", 4); ring(c, w * .56, h * .52, h * .07, r);
      hand(c, "second half", w * .56, h * .8, 30, "#1d1436", r); hand(c, "No. 115", w * .8, h * .13, 22, "#3a2a18", r);
    });
    const t: V3[] = [[.09, .33, .016], [.51, -.198, .016], [-.33, -.198, .016]];
    for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; if (a && b) k.rod("glow", a, b, .012, .012, 5); }
  }),
  terrace: (k) => k.g(O, [0, .7, 0], () => {
    k.a("black", ext(rrect(.64, 1.55, .3), .12, .015), [0, -.07, 0], [-HP, 0, 0]); k.a("black", box(.6, .16, .5), [0, -.2, -.5]);
    for (let i = 0; i < 5; i++) k.a("black", box(.56, .07, .1), [0, -.16, .04 + i * .16]);
    k.a("twine", ext(rrect(.67, 1.58, .31), .035), [0, .02, 0], [-HP, 0, 0]);
    k.a("leatherD", sph(1, 20), [0, .2, .42], O, [.3, .24, .36]); k.a("leather", sph(1, 20), [0, .24, 0], O, [.29, .3, .6]); k.a("leatherD", sph(1, 16), [0, .26, -.6], O, [.3, .3, .2]);
    k.a("leather", cyl(.27, .3, .8, 22), [0, .66, -.42], [.06, 0, 0]); k.a("leatherD", tor(.27, .05, TAU, 24, 8), [0, 1.07, -.4], [HP + .06, 0, 0]);
    k.a("leatherD", rbox(.26, .95, .05, .1, .01), [0, .76, -.03], [-.42, 0, 0]); k.a("twine", tor(.3, .01, PI, 20, 5), [0, .2, .19], O, [.95, .88, 1]);
    const lp = (i: number, s: number): V3 => [s * .13, .52 + i * .096, .14 - i * .046];
    for (const s of [-1, 1]) {
      k.a("leather", rbox(.11, .66, .04, .04, .008), [s * .15, .76, 0], [-.42, 0, 0]);
      for (let i = 0; i < 6; i++) { k.a("brass", tor(.03, .011, TAU, 10, 5), lp(i, s), [-.42, 0, 0]); if (i < 5) k.rod("yellow", lp(i, s), lp(i + 1, -s), .016, .016, 6); }
      k.a("yellow", tor(.1, .016, TAU, 16, 5), [s * .12, 1, -.07], [0, 0, s * .5], [1.3, .6, 1]);
      k.a("yellow", tube([[s * .03, 1, -.08], [s * .2, .85, .02], [s * .26, .62, .06]], .016, 12, false, 5)); k.a("brass", sph(.022, 6), [s * .26, .61, .06], O, [1, 1.8, 1]);
    }
    k.a("yellow", sph(.04, 8), [0, 1.02, -.09]); k.a("leatherD", tor(.07, .022, TAU, 14, 6), [0, 1.12, -.7], [0, HP, 0]);
  }),
  disc: (k) => k.g(O, [.32, 0, .1], () => {
    k.a("brass", lathe([.13, .4, .5, .5, .52, .56, .52, .62, 0, .62], 40)); k.a("brassD", box(.16, .012, 1), [0, .627, 0]);
    for (const s of [0, PI]) { const d = new T.Shape(); d.moveTo(.11, -.4466); d.absarc(0, 0, .46, -1.3294, 1.3294, false); d.closePath(); k.a("brass", ext(d, .08, .04, 20), [0, .7, 0], [-HP, s, 0]); }
    k.a("brass", cyl(.13, .13, .5, 20), [0, .17, 0]); k.a("brassD", cyl(.1, .1, .92, 16), [0, -.5, 0]); k.a("brassD", new T.ConeGeometry(.1, .26, 16), [0, -1.09, 0], [PI, 0, 0]);
    const th: V3[] = [];
    for (let i = 0; i <= 88; i++) { const y = -.06 - i * .0125, a = (i * TAU) / 11, R = y > -.92 ? .118 : .118 * Math.max(.1, 1 - (-.92 - y) / .3); th.push([Math.cos(a) * R, y, Math.sin(a) * R]); }
    k.a("brass", tube(th, .03, 300, false, 5));
    const wsh = (ri: number, ro: number, t: number) => lathe([ri, -t, ro, -t, ro, t, ri, t, ri, -t], 32);
    k.a("steel", wsh(.15, .4, .025), [0, .36, 0], [.06, 0, .04]); k.a("brassD", tor(.22, .04, TAU * .93, 24, 4), [0, .28, 0], [HP, 0, .4]);
    k.a("brass", wsh(.16, .46, .03), [0, .1, 0], [-.14, 0, .1]); k.a("steel", wsh(.15, .36, .025), [.42, -1.05, .2], [1.15, 0, .35]);
  }),
  maze: (k) => {
    k.a("black", lathe([0, -1, .62, -1, .64, -.96, .6, -.9, .5, -.88, .48, -.8, .36, -.78, .34, -.7, .12, -.66, .09, -.6, .07, -.2, 0, -.2], 40));
    for (const [r, y] of [[.61, -.9], [.49, -.8], [.35, -.7], [.1, -.6]] as const) k.a("brass", tor(r, .016, TAU, 40, 6), [0, y, 0], [HP, 0, 0]);
    k.a("glow", sph(.05, 12), [.38, -.86, .36]); k.a("brass", tor(.055, .014, TAU, 16, 5), [.38, -.87, .36], [HP, 0, 0]); k.a("red", rbox(.3, .05, .12, .02, .008), [-.2, -.87, .48], [.2, 0, 0]);
    k.a("brass", cyl(.05, .05, .2, 12), [0, -.12, 0]); k.a("brass", tor(.5, .032, PI, 28, 8), [0, .46, 0], [0, 0, PI]);
    k.a("brass", rbox(.36, .13, .02, .02, .005), [0, -.4, .085]);
    k.a(k.tex("plate", 256, 80, (c, w, h, r) => { sheet(c, w, h, "#e6d5a6", r, 120); ink(c, "#8e1d16", 3); c.strokeRect(6, 6, w - 12, h - 12); hand(c, "LAST CALL", w / 2, h / 2, 36, "#1d1436", r); }), new T.PlaneGeometry(.32, .1), [0, -.4, .097]);
    for (const s of [-1, 1]) { k.g([s * .53, .46, 0], [0, 0, HP], () => { k.a("brass", cyl(.075, .075, .08, 14)); knurl(k, "brassD", .075, .08, 12); }); k.rod("steel", [s * .36, .46, 0], [s * .5, .46, 0], .03); }
    k.g([0, .5, 0], O, () => {
      k.a("black", rbox(.72, .98, .36, .16, .03)); k.a("violet", rbox(.6, .84, .39, .1, .01));
      for (let i = 0; i < 7; i++) k.a("brass", rbox(.8, .035, .43, .01, .006), [0, (i - 3) * .11, 0]);
      k.a("brass", ext(poly([-.09, -.46, .09, -.46, .09, .26, .06, .26, .06, .38, .03, .38, .03, .5, -.03, .5, -.03, .38, -.06, .38, -.06, .26, -.09, .26]), .03, .006), [0, 0, .225]);
      k.a("brass", cyl(.03, .05, .1, 10), [0, .53, 0]); k.a("brass", sph(.05, 10), [0, .6, 0]); k.a("glow", box(.012, .7, .012), [0, -.08, .248]);
    });
  },
};

export function objectFor(id: string, prints:Print[]=[]): T.Group {
  let seed = 7; for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) | 0;
  const k = new Kit(seed,prints), build = PROPS[id];
  if (build) build(k); else skeleton(k, "brass");
  const g = k.build(); g.name = `prop:${id}`; return g;
}
