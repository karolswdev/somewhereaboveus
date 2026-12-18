"""Shared sculpting helpers for the Crown kits (Blender 5.3, headless).

Every casting is authored in finished-room metres with Y up, exactly as the
Three.js scenes place it. Relief shading and contact darkening are baked
into the `Pigment` point colours; UVs follow each surface's own parameters.
The kits export without materials, so runtime light stays free to move.
"""
from math import sin, cos, pi, tau, exp, sqrt, atan2, hypot, acos
from pathlib import Path
import os
import bpy

WHITE = (1., 1., 1.)


def bell(t):
    return exp(-t*t)


def mix(a, b, t):
    return a+(b-a)*t


def clamp(x, a=0., b=1.):
    return max(a, min(b, x))


def smooth(a, b, x):
    t = clamp((x-a)/(b-a))
    return t*t*(3-2*t)


def dye(code):
    """sRGB hex to the linear triple stored in the point colours."""
    return tuple((u/255.)**2.2 for u in bytes.fromhex(code.lstrip('#')))


def tint(color, k):
    return (color[0]*k, color[1]*k, color[2]*k)


def runs(points, angle=38.):
    """Split a polyline wherever it turns sharply, so each run shades smoothly
    and the corner between two runs stays a crisp arris."""
    out, run = [], [points[0]]
    limit = cos(angle*pi/180)
    for i in range(1, len(points)):
        run.append(points[i])
        if i < len(points)-1:
            ax, ay = points[i][0]-points[i-1][0], points[i][1]-points[i-1][1]
            bx, by = points[i+1][0]-points[i][0], points[i+1][1]-points[i][1]
            la, lb = hypot(ax, ay), hypot(bx, by)
            if la > 1e-9 and lb > 1e-9 and (ax*bx+ay*by)/(la*lb) < limit:
                out.append(run)
                run = [points[i]]
    out.append(run)
    return out


def arc(cx, cy, r, a0, a1, n=8, shade=1.):
    """Points on a circular arc in degrees, for building moulding profiles."""
    return [(cx+r*cos((a0+(a1-a0)*i/n)*pi/180), cy+r*sin((a0+(a1-a0)*i/n)*pi/180), shade) for i in range(n+1)]


class Clay:
    def __init__(self, color=WHITE):
        self.v, self.f, self.c, self.uv = [], [], [], []
        self.color = color
        # Straightness, as a share of a grid's own size, below which a row is redundant.
        self.slack = 4e-4

    def _put(self, x, y, z, shade, u, v):
        self.v.append((x, -z, y))
        if isinstance(shade, (int, float)):
            shade = tint(self.color, shade)
        self.c.append(shade)
        self.uv.append((u, v))

    def grid(self, rows, cols, fn, loop=False):
        """fn(i, j) -> x, y, z, shade. `loop` closes the j direction.
        Interior rows and columns that sit on the straight line between their
        kept neighbours, in place and in pigment, carry nothing and are left out."""
        import numpy as np
        k = len(self.v)
        pts, tones = np.empty((rows, cols, 3)), np.empty((rows, cols, 3))
        for i in range(rows):
            for j in range(cols):
                x, y, z, shade = fn(i, j)
                if isinstance(shade, (int, float)):
                    shade = tint(self.color, shade)
                pts[i, j], tones[i, j] = (x, y, z), shade
        tones = np.clip(tones, 0, 1)
        flat = pts.reshape(-1, 3)
        eps = self.slack*float(np.linalg.norm(flat.max(0)-flat.min(0)))

        def thin(P, C):
            n, keep, a = len(P), [0], 0
            while a < n-1:
                b = a+1
                for far in range(a+2, n):
                    d = P[far]-P[a]
                    span = (d*d).sum(1)
                    if span.min() < 1e-14:
                        break
                    ok = True
                    for mid in range(a+1, far):
                        e = P[mid]-P[a]
                        t = (e*d).sum(1)/span
                        if t.min() < 1e-4 or t.max() > 1-1e-4 or np.linalg.norm(e-d*t[:, None], axis=1).max() > eps \
                                or np.abs(C[mid]-C[a]-(C[far]-C[a])*t[:, None]).max() > .012:
                            ok = False
                            break
                    if not ok:
                        break
                    b = far
                keep.append(b)
                a = b
            return keep

        ri, cj = list(range(rows)), list(range(cols))
        if self.slack:
            if rows > 2:
                ri = thin(pts, tones)
            if cols > (3 if loop else 2):
                Q, D = pts[ri].transpose(1, 0, 2), tones[ri].transpose(1, 0, 2)
                if loop:
                    Q, D = np.concatenate([Q, Q[:1]]), np.concatenate([D, D[:1]])
                cj = thin(Q, D)
                if loop:
                    cj = cj[:-1]
                    if len(cj) < 3:
                        cj = list(range(cols))
        width = len(cj)
        for i in ri:
            for j in cj:
                x, y, z = pts[i, j]
                self._put(float(x), float(y), float(z), tuple(float(u) for u in tones[i, j]),
                          j/max(1, cols-(0 if loop else 1)), i/max(1, rows-1))
        for i in range(len(ri)-1):
            for j in range(width if loop else width-1):
                a = k+i*width+j
                b = k+i*width+(j+1) % width
                self.f.append((a, b, b+width, a+width))

    def lathe(self, profile, n=32, cx=0., cz=0., relief=None, a0=0., a1=tau, sharp=38.):
        """Spin (radius, y, shade) about the vertical. relief(a, r, y) may
        return a radial offset and a shade factor for flutes and scallops."""
        closed = abs(a1-a0-tau) < 1e-6
        for run in runs(profile, sharp):
            def fn(i, j, run=run):
                r, y, shade = run[i]
                a = a0+(a1-a0)*j/(n if closed else n-1)
                if relief:
                    dr, k = relief(a, r, y)
                    r, shade = r+dr, shade*k
                return cx+r*sin(a), y, cz+r*cos(a), shade
            self.grid(len(run), n, fn, loop=closed)

    def sweep(self, profile, z0, z1, segments=1, sharp=38., relief=None):
        """Extrude an (x, y, shade) profile along Z."""
        for run in runs(profile, sharp):
            def fn(i, j, run=run):
                x, y, shade = run[i]
                z = mix(z0, z1, j/segments)
                if relief:
                    dx, dy, k = relief(x, y, z)
                    x, y, shade = x+dx, y+dy, shade*k
                return x, y, z, shade
            self.grid(len(run), segments+1, fn)

    def fan(self, points, shade=1.):
        """Flat cap over a convex outline of (x, y, z)."""
        k = len(self.v)
        cx = sum(p[0] for p in points)/len(points)
        cy = sum(p[1] for p in points)/len(points)
        cz = sum(p[2] for p in points)/len(points)
        self._put(cx, cy, cz, shade, .5, .5)
        for i, p in enumerate(points):
            self._put(*p[:3], p[3] if len(p) > 3 else shade, .5+.5*cos(tau*i/len(points)), .5+.5*sin(tau*i/len(points)))
        for i in range(len(points)):
            self.f.append((k, k+1+i, k+1+(i+1) % len(points)))

    def box(self, x, y, z, w, h, d, shade=1., top=None, bottom=None):
        """Six crisp faces, centred. Optional lighter top or darker underside."""
        hx, hy, hz = w/2, h/2, d/2
        top = shade if top is None else top
        bottom = shade*.62 if bottom is None else bottom
        faces = [
            ([(-hx, -hy, hz), (hx, -hy, hz), (hx, hy, hz), (-hx, hy, hz)], shade),
            ([(hx, -hy, -hz), (-hx, -hy, -hz), (-hx, hy, -hz), (hx, hy, -hz)], shade*.9),
            ([(hx, -hy, hz), (hx, -hy, -hz), (hx, hy, -hz), (hx, hy, hz)], shade*.95),
            ([(-hx, -hy, -hz), (-hx, -hy, hz), (-hx, hy, hz), (-hx, hy, -hz)], shade*.95),
            ([(-hx, hy, hz), (hx, hy, hz), (hx, hy, -hz), (-hx, hy, -hz)], top),
            ([(-hx, -hy, -hz), (hx, -hy, -hz), (hx, -hy, hz), (-hx, -hy, hz)], bottom),
        ]
        for quad, k in faces:
            base = len(self.v)
            for i, (a, b, c) in enumerate(quad):
                self._put(x+a, y+b, z+c, k, (0, 1, 1, 0)[i], (0, 0, 1, 1)[i])
            self.f.append((base, base+1, base+2, base+3))

    def tube(self, path, radius, n=8, shade=1., basis=(0., 1., .013)):
        """Round section along a list of (x, y, z[, r[, shade]]) points."""
        from mathutils import Vector
        pts = [Vector(p[:3]) for p in path]
        axis = Vector(basis).normalized()
        frames = []
        for i, p in enumerate(pts):
            t = (pts[min(len(pts)-1, i+1)]-pts[max(0, i-1)]).normalized()
            a = t.cross(axis)
            if a.length < 1e-5:
                a = t.cross(Vector((1, 0, 0)))
            a.normalize()
            axis = a.cross(t).normalized()
            frames.append((p, axis.copy(), a))
        def fn(i, j):
            p, u, v = frames[i]
            r = path[i][3] if len(path[i]) > 3 else radius
            k = path[i][4] if len(path[i]) > 4 else shade
            a = tau*j/n
            q = p+r*(cos(a)*u+sin(a)*v)
            return q.x, q.y, q.z, k*(.82+.18*cos(a))
        self.grid(len(path), n, fn, loop=True)

    def ball(self, x, y, z, rx, ry=None, rz=None, shade=1., m=10, n=16):
        ry = rx if ry is None else ry
        rz = rx if rz is None else rz
        def fn(i, j):
            t = (i/m-.5)*pi
            a = tau*j/n
            return x+rx*cos(t)*sin(a), y+ry*sin(t), z+rz*cos(t)*cos(a), shade*(.8+.2*sin(t))
        self.grid(m+1, n, fn, loop=True)

    def merge(self, other, dx=0., dy=0., dz=0., yaw=0., scale=1.):
        k = len(self.v)
        c, s = cos(yaw), sin(yaw)
        for (x, nz, y) in other.v:
            z = -nz
            x, z = (x*c+z*s)*scale, (-x*s+z*c)*scale
            self.v.append((x+dx, -(z+dz), y*scale+dy))
        self.c += other.c
        self.uv += other.uv
        self.f += [tuple(i+k for i in face) for face in other.f]

    def finish(self, name, smooth=True):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.v, [], self.f)
        mesh.update()
        for p in mesh.polygons:
            p.use_smooth = smooth
        colors = mesh.color_attributes.new(name='Pigment', type='BYTE_COLOR', domain='POINT')
        for i, c in enumerate(self.c):
            colors.data[i].color = (clamp(c[0]), clamp(c[1]), clamp(c[2]), 1)
        layer = mesh.uv_layers.new(name='UVMap')
        for loop in mesh.loops:
            layer.data[loop.index].uv = self.uv[loop.vertex_index]
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        return obj


def begin():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def strip(tris):
    """Order a triangle list as one strip, joined by collapsed triangles.
    Winding is kept, so single-sided finishes still face outward."""
    edge = {}
    for n, (a, b, c) in enumerate(tris):
        edge[(a, b)], edge[(b, c)], edge[(c, a)] = (n, c), (n, a), (n, b)
    used = [False]*len(tris)

    def run(n, turn, commit):
        t = tris[n]
        s = [t[turn], t[(turn+1) % 3], t[(turn+2) % 3]]
        seen = {n}
        while True:
            p, q = s[-2], s[-1]
            hit = edge.get((q, p) if len(s) % 2 else (p, q))
            if not hit or used[hit[0]] or hit[0] in seen:
                break
            seen.add(hit[0])
            s.append(hit[1])
        if commit:
            for m in seen:
                used[m] = True
        return s

    out = []
    for n in range(len(tris)):
        if used[n]:
            continue
        best = max(range(3), key=lambda turn: len(run(n, turn, False)))
        s = run(n, best, True)
        if out:
            out += [out[-1], s[0]]
            if len(out) % 2:
                out.append(s[0])
        out += s
    return out


def pack(path, plain=()):
    """Repack a GLB with compact vertex streams the loader reads natively:
    normals as signed bytes (KHR_mesh_quantization), UVs inside 0..1 as
    unsigned shorts and the baked pigment as bytes. Positions stay float.
    Triangles are written as strips wherever that is shorter.
    Castings named in `plain` wear only vertex-lit finishes, so they ship
    without a UV stream."""
    import json
    import struct
    import numpy as np
    raw = Path(path).read_bytes()
    n = struct.unpack_from('<I', raw, 12)[0]
    doc = json.loads(raw[20:20+n])
    blob = raw[28+n:28+n+struct.unpack_from('<I', raw, 20+n)[0]]
    kinds = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
    width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}

    def read(acc):
        view = doc['bufferViews'][acc['bufferView']]
        w = width[acc['type']]
        at = view.get('byteOffset', 0)+acc.get('byteOffset', 0)
        return np.frombuffer(blob, kinds[acc['componentType']], acc['count']*w, at).reshape(-1, w)

    role = {}
    bare = {node['mesh'] for node in doc['nodes'] if node.get('name') in plain and 'mesh' in node}
    missing = set(plain)-{node.get('name') for node in doc['nodes']}
    if missing:
        raise KeyError('No such casting: '+', '.join(sorted(missing)))
    for index, mesh in enumerate(doc['meshes']):
        for prim in mesh['primitives']:
            if index in bare:
                prim['attributes'].pop('TEXCOORD_0', None)
            for key, i in prim['attributes'].items():
                role[i] = key
            role[prim['indices']] = 'INDEX'
    out, views = bytearray(), []
    live, accessors, stripped = {}, [], set()
    for i, acc in enumerate(doc['accessors']):
        if i not in role:
            continue
        live[i] = len(accessors)
        accessors.append(acc)
        a, key, stride = read(acc), role[i], None
        if key == 'NORMAL':
            q = np.zeros((len(a), 4), 'i1')
            q[:, :3] = np.clip(np.rint(a*127), -127, 127)
            a, stride = q, 4
            acc.update(componentType=5120, normalized=True)
            acc.pop('min', None), acc.pop('max', None)
        elif key == 'TEXCOORD_0' and a.min() >= 0 and a.max() <= 1:
            a = np.rint(a*65535).astype('<u2')
            acc.update(componentType=5123, normalized=True)
        elif key == 'COLOR_0' and acc['componentType'] == 5123:
            a = np.rint(a/257.).astype('u1')
            acc.update(componentType=5121, normalized=True)
        elif key == 'INDEX' and a.max() < 65535:
            chain = strip([tuple(int(v) for v in t) for t in a.reshape(-1, 3)])
            if len(chain) < a.size:
                a = np.array(chain, '<u2').reshape(-1, 1)
                acc['count'] = len(chain)
                stripped.add(i)
            else:
                a = a.astype('<u2')
            acc['componentType'] = 5123
        while len(out) % 4:
            out.append(0)
        view = {'buffer': 0, 'byteOffset': len(out), 'byteLength': a.nbytes}
        if key == 'INDEX':
            view['target'] = 34963
        elif key:
            view['target'] = 34962
        if stride:
            view['byteStride'] = stride
        out += a.tobytes()
        acc['bufferView'] = len(views)
        acc.pop('byteOffset', None)
        views.append(view)
    while len(out) % 4:
        out.append(0)
    doc['accessors'] = accessors
    for mesh in doc['meshes']:
        for prim in mesh['primitives']:
            if prim['indices'] in stripped:
                prim['mode'] = 5
            prim['attributes'] = {key: live[i] for key, i in prim['attributes'].items()}
            prim['indices'] = live[prim['indices']]
    doc['bufferViews'] = views
    doc['buffers'] = [{'byteLength': len(out)}]
    for field in ('extensionsUsed', 'extensionsRequired'):
        doc[field] = sorted(set(doc.get(field, []))|{'KHR_mesh_quantization'})
    text = json.dumps(doc, separators=(',', ':')).encode()
    text += b' '*(-len(text) % 4)
    Path(path).write_bytes(struct.pack('<III', 0x46546C67, 2, 28+len(text)+len(out))
                           + struct.pack('<II', len(text), 0x4E4F534A)+text
                           + struct.pack('<II', len(out), 0x004E4942)+bytes(out))


def export(filename, plain=()):
    """Write public/models/<filename>, replacing it atomically."""
    dest = Path(__file__).resolve().parents[2]/'public/models'/filename
    total = 0
    for obj in sorted(bpy.context.scene.objects, key=lambda o: o.name):
        if obj.type == 'MESH':
            obj.data.calc_loop_triangles()
            n = len(obj.data.loop_triangles)
            total += n
            print(f'{obj.name:22s}{n:7d} triangles')
    stage = dest.with_name('.'+dest.stem+'-'+str(os.getpid())+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(stage), export_format='GLB', export_materials='NONE',
                              export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
                              export_animations=False, export_yup=True)
    pack(stage, plain)
    stage.replace(dest)
    print(f'{filename}: {total} triangles, {dest.stat().st_size/1024:.0f} KiB')
