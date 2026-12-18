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

    def _put(self, x, y, z, shade, u, v):
        self.v.append((x, -z, y))
        if isinstance(shade, (int, float)):
            shade = tint(self.color, shade)
        self.c.append(shade)
        self.uv.append((u, v))

    def grid(self, rows, cols, fn, loop=False):
        """fn(i, j) -> x, y, z, shade. `loop` closes the j direction."""
        k = len(self.v)
        width = cols
        for i in range(rows):
            for j in range(cols):
                x, y, z, shade = fn(i, j)
                self._put(x, y, z, shade, j/max(1, cols-(0 if loop else 1)), i/max(1, rows-1))
        for i in range(rows-1):
            for j in range(cols if loop else cols-1):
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


def export(filename):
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
    stage.replace(dest)
    print(f'{filename}: {total} triangles, {dest.stat().st_size/1024:.0f} KiB')
