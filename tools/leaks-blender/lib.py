# Helpers for composing the Silver Cord leak objects in Blender from CC0 assets.
# All placement arguments are in THREE.JS coordinates of the leak group's local
# frame: metres, x right, y UP, z TOWARD the viewer (the front). Yaw is about +y.
# Blender frame: (x, y, z)_three -> (x, -z, y)_blender. Assets from Poly Haven
# come in Blender's own convention (front faces -Y_blender = +z three).
import bpy, bmesh, json, math, os, urllib.request
from mathutils import Vector, Euler, Matrix

ROOT = os.path.expanduser('~/dev/silver-cord-assets/leaks')
CACHE = os.path.join(ROOT, 'cache')
UA = {'User-Agent': 'asset-fetch/1.0'}
pi = math.pi
CREDITS = []  # (kind, id) used by this scene


def _get(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0:
        return path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120) as r, open(path + '.part', 'wb') as f:
        f.write(r.read())
    os.replace(path + '.part', path)
    return path


def _files(aid):
    p = os.path.join(CACHE, 'api', aid + '.json')
    _get('https://api.polyhaven.com/files/' + aid, p)
    return json.load(open(p))


def v3(x, y, z):
    """three -> blender location"""
    return Vector((x, -z, y))


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def _root(name):
    e = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(e)
    return e


def place(o, x=0, y=0, z=0, yaw=0, pitch=0, roll=0, s=1):
    """Pose an object in three coords. pitch: about three x (+ tips the top toward -z, i.e. away);
    roll: about three z (+ tips the top toward -x). Order: roll, pitch, then yaw."""
    o.location = v3(x, y, z)
    # three axes in blender: x->X, y->Z, z->-Y
    R = Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'X') @ Matrix.Rotation(-roll, 4, 'Y')
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = R.to_quaternion()
    if isinstance(s, (int, float)):
        o.scale = (s, s, s)
    else:  # (sx, sy, sz) in three axes
        o.scale = (s[0], s[2], s[1])
    return o


def model(aid, res='1k', name=None):
    """Import a Poly Haven model (glTF) under an empty and return the empty.
    The empty's origin is the asset's own origin (PH: on the floor, centred)."""
    d = _files(aid)['gltf']
    r = res if res in d else sorted(d.keys(), key=lambda k: int(k[:-1]))[0]
    g = d[r]['gltf']
    folder = os.path.join(CACHE, 'models', aid, r)
    main = _get(g['url'], os.path.join(folder, os.path.basename(g['url'])))
    for rel, inc in g.get('include', {}).items():
        _get(inc['url'], os.path.join(folder, rel))
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=main)
    new = [o for o in bpy.data.objects if o not in before]
    root = _root(name or aid)
    for o in new:
        if o.parent is None:
            o.parent = root
    CREDITS.append(('model', aid))
    return root


def parts(root):
    """Meshes under an imported model, by name."""
    return {o.name: o for o in root.children_recursive if o.type == 'MESH'}


def texture(tid, tile=1.0, res='1k', tint=None, rough=None, metal=None, name=None):
    """A Principled material from a Poly Haven texture set. `tile`: metres per repeat (used by box UVs)."""
    key = name or ('%s@%s' % (tid, tile))
    if key in bpy.data.materials:
        return bpy.data.materials[key]
    d = _files(tid)
    folder = os.path.join(CACHE, 'tex', tid)

    def img(kind):
        for k in ([kind] if isinstance(kind, str) else kind):
            if k in d and res in d[k]:
                fm = d[k][res]
                f = fm.get('jpg') or fm.get('png')
                p = _get(f['url'], os.path.join(folder, os.path.basename(f['url'])))
                return bpy.data.images.load(p, check_existing=True)
        return None
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    dif = img('Diffuse')
    if dif:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = dif
        if tint:
            mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
            mix.inputs['Factor'].default_value = 1.0
            nt.links.new(t.outputs['Color'], mix.inputs[6]); mix.inputs[7].default_value = (*tint, 1)
            nt.links.new(mix.outputs[2], b.inputs['Base Color'])
        else:
            nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
    arm = img('arm')
    if arm:
        arm.colorspace_settings.name = 'Non-Color'
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = arm
        sep = nt.nodes.new('ShaderNodeSeparateColor')
        nt.links.new(t.outputs['Color'], sep.inputs['Color'])
        if rough is None:
            nt.links.new(sep.outputs['Green'], b.inputs['Roughness'])
        if metal is None:
            nt.links.new(sep.outputs['Blue'], b.inputs['Metallic'])
    else:
        rg = img(['Rough', 'rough'])
        if rg and rough is None:
            rg.colorspace_settings.name = 'Non-Color'
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = rg
            nt.links.new(t.outputs['Color'], b.inputs['Roughness'])
    if rough is not None:
        b.inputs['Roughness'].default_value = rough
    if metal is not None:
        b.inputs['Metallic'].default_value = metal
    nor = img(['nor_gl', 'Normal'])
    if nor:
        nor.colorspace_settings.name = 'Non-Color'
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = nor
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(t.outputs['Color'], nm.inputs['Color'])
        nt.links.new(nm.outputs['Normal'], b.inputs['Normal'])
    m['tile'] = tile
    CREDITS.append(('texture', tid))
    return m


def plain(name, color, rough=.5, metal=0.0, alpha=1.0):
    """A plain physically-based material (painted metal, plastic, glass, water)."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if alpha < 1:
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND' if hasattr(m, 'blend_method') else None
    m['tile'] = 1.0
    return m


def _box_uv(obj):
    """World-scale box projection so a texture repeats every m['tile'] metres."""
    me = obj.data
    tile = 1.0
    if me.materials and me.materials[0] is not None:
        tile = float(me.materials[0].get('tile', 1.0))
    bm = bmesh.new(); bm.from_mesh(me)
    uv = bm.loops.layers.uv.verify()
    M = obj.matrix_world
    for f in bm.faces:
        n = (M.to_3x3() @ f.normal)
        ax = max(range(3), key=lambda i: abs(n[i]))
        for l in f.loops:
            p = M @ l.vert.co
            a, b = [(1, 2), (0, 2), (0, 1)][ax]
            l[uv].uv = (p[a] / tile, p[b] / tile)
    bm.to_mesh(me); bm.free()


def _mesh(name, bm, mat, smooth=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if mat:
        me.materials.append(mat)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return o


def _finish(o, uv=True):
    bpy.context.view_layer.update()
    if uv:
        _box_uv(o)
    return o


def box(mat, x, y, z, w, h, d, yaw=0, pitch=0, roll=0, bevel=0.0, name='box'):
    """A box centred at (x,y,z) three coords, w along x, h along y, d along z."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * w, v.co.y * d, v.co.z * h))
    o = _mesh(name, bm, mat)
    place(o, x, y, z, yaw, pitch, roll)
    if bevel:
        mod = o.modifiers.new('bv', 'BEVEL'); mod.width = bevel; mod.segments = 2; mod.limit_method = 'ANGLE'
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        bpy.ops.object.modifier_apply(modifier='bv')
        for p in o.data.polygons:
            p.use_smooth = True
    return _finish(o)


def cyl(mat, x, y, z, r, h, n=24, top=None, yaw=0, pitch=0, roll=0, name='cyl', smooth=True, cap=True):
    """A cylinder standing on y (centre at x,y,z), radius r at the bottom, `top` at the top."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=cap, segments=n, radius1=r, radius2=r if top is None else top, depth=h)
    o = _mesh(name, bm, mat, smooth)
    place(o, x, y, z, yaw, pitch, roll)
    return _finish(o)


def rod(mat, a, b, r, n=10, name='rod'):
    """A round bar from a to b (three coords)."""
    A, B = v3(*a), v3(*b)
    d = B - A
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=d.length)
    o = _mesh(name, bm, mat, True)
    o.location = (A + B) / 2
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return _finish(o)


def tube(mat, pts, r, n=8, res=4, name='tube'):
    """A smooth tube through points (three coords)."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY' if res <= 1 else 'NURBS')
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts):
        p.co = (*v3(*q), 1)
    if res > 1:
        sp.order_u = min(4, len(pts)); sp.use_endpoint_u = True; sp.resolution_u = res
    cu.bevel_depth = r; cu.bevel_resolution = max(1, n // 4); cu.use_fill_caps = True
    o = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(o)
    if mat:
        cu.materials.append(mat)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.view_layer.objects.active
    return _finish(o)


def lathe(mat, x, y, z, profile, n=32, yaw=0, pitch=0, roll=0, name='lathe'):
    """Turned about the local y axis: profile [[radius, height], ...]."""
    bm = bmesh.new()
    prev = None
    rings = []
    for (r, h) in profile:
        ring = [bm.verts.new((r * math.cos(2 * pi * i / n), r * math.sin(2 * pi * i / n), h)) for i in range(n)]
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            try:
                bm.faces.new((a[i], a[j], b[j], b[i]))
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = _mesh(name, bm, mat, True)
    place(o, x, y, z, yaw, pitch, roll)
    return _finish(o)


def sheet(mat, pts, name='sheet', thick=0.0):
    """A flat polygon through points (three coords), optionally solidified."""
    bm = bmesh.new()
    vs = [bm.verts.new(v3(*p)) for p in pts]
    bm.faces.new(vs)
    o = _mesh(name, bm, mat)
    if thick:
        mod = o.modifiers.new('s', 'SOLIDIFY'); mod.thickness = thick; mod.offset = 0
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        bpy.ops.object.modifier_apply(modifier='s')
    return _finish(o)


def group(name, *objs):
    """Parent objects to a new empty so they move as one (then `place` the empty)."""
    e = _root(name)
    for o in objs:
        o.parent = e
    return e


def bounds(objs=None):
    """World bbox of all meshes, in THREE coords: (min, max)."""
    lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
    bpy.context.view_layer.update()
    for o in (objs or bpy.context.scene.objects):
        if o.type != 'MESH':
            continue
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            t = Vector((p.x, p.z, -p.y))
            lo = Vector(map(min, lo, t)); hi = Vector(map(max, hi, t))
    return lo, hi


def fit(root, target_size, axis='y'):
    """Uniformly scale an imported model so its extent along a three axis equals target_size."""
    lo, hi = bounds([o for o in root.children_recursive if o.type == 'MESH'])
    i = 'xyz'.index(axis)
    k = target_size / max(1e-6, hi[i] - lo[i])
    root.scale = root.scale * k
    return k


def ground(root, y=0.0):
    """Drop an object so its lowest point sits at three y."""
    lo, hi = bounds([o for o in root.children_recursive if o.type == 'MESH'] or [root])
    root.location.z += y - lo.y
    return root


def glb(path, name=None, credit=None):
    """Import a local glTF/GLB (e.g. a CC0 model from cc0/<item>/) under an empty; returns the empty."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, path) if not path.startswith('/') else path)
    new = [o for o in bpy.data.objects if o not in before]
    root = _root(name or os.path.basename(path).split('.')[0])
    for o in new:
        if o.parent is None:
            o.parent = root
    CREDITS.append(('cc0', credit or path))
    return root


def copy(root, name=None):
    """A second instance of an imported model sharing its meshes and materials (no extra download or texture)."""
    def dup(o, parent):
        c = o.copy()
        bpy.context.scene.collection.objects.link(c)
        c.parent = parent
        if parent is not None:
            c.matrix_parent_inverse = o.matrix_parent_inverse.copy()
        for ch in o.children:
            dup(ch, c)
        return c
    c = dup(root, None)
    c.name = name or root.name + '_2'
    return c


def keep_only(root, prefixes):
    """Delete the meshes under `root` whose names start with none of `prefixes`."""
    for o in list(root.children_recursive):
        if o.type == 'MESH' and not any(o.name.startswith(p) for p in prefixes):
            bpy.data.objects.remove(o, do_unlink=True)
    return root


def cut(root, keep_from=None, keep_to=None, axis='z'):
    """Cut every mesh under root with a plane across a THREE axis and keep only the part between
    keep_from and keep_to (world three coords; None = unbounded). Holes are left open (fill afterwards if seen)."""
    i = 'xyz'.index(axis)
    bpy.context.view_layer.update()
    for o in [o for o in root.children_recursive if o.type == 'MESH']:
        me = o.data
        if me.users > 1:
            o.data = me = me.copy()
        bm = bmesh.new(); bm.from_mesh(me)
        M = o.matrix_world; Mi = M.inverted()
        for bound, keep_pos in ((keep_from, True), (keep_to, False)):
            if bound is None:
                continue
            p3 = [0, 0, 0]; p3[i] = bound
            n3 = [0, 0, 0]; n3[i] = 1
            co = Mi @ v3(*p3)
            nb = (Mi.to_3x3().transposed().inverted() @ Vector((n3[0], -n3[2], n3[1]))).normalized()
            geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
            bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=nb, clear_inner=keep_pos, clear_outer=not keep_pos)
        bm.to_mesh(me); bm.free()
    return root
