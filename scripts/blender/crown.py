"""Parametric castings in metres. Grids unfold along their natural seams."""
from math import sin, cos, pi, tau, sqrt, exp
from pathlib import Path
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)


def sheet(name, cols, rows, point, wrap=False):
    n = cols if wrap else cols+1
    vertices, faces, coords = [], [], []
    for j in range(rows+1):
        for i in range(n):
            x, y, z = point(i/cols, j/rows)
            vertices.append((x, -z, y))
    for j in range(rows):
        for i in range(cols):
            k, l = j*n+i, j*n+(i+1)%n
            faces.append((k, l, l+n, k+n))
            coords.extend([(i/cols, j/rows), ((i+1)/cols, j/rows),
                           ((i+1)/cols, (j+1)/rows), (i/cols, (j+1)/rows)])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    uv = mesh.uv_layers.new(name='Unfolded')
    for loop, co in zip(uv.data, coords):
        loop.uv = co
    for face in mesh.polygons:
        face.use_smooth = True
    bpy.context.collection.objects.link(bpy.data.objects.new(name, mesh))


def lathe(name, profile, ribs=0, amplitude=.08, segments=48, power=1):
    def pt(u, v):
        row = profile[round(v*(len(profile)-1))]
        y, radius = row[:2]
        a = tau*u
        if ribs and (len(row) < 3 or row[2]):
            radius *= 1-amplitude*(.5+.5*cos(ribs*a))**1.5
        def shape(c):
            return (1 if c > 0 else -1)*abs(c)**power*radius
        return shape(sin(a)), y, shape(cos(a))
    sheet(name, segments, len(profile)-1, pt, True)


def export(name):
    target = Path(__file__).resolve().parents[2]/'public/models'/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_texcoords=True,
                              export_normals=True, export_materials='NONE', export_cameras=False)
