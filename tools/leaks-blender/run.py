# blender -b --factory-startup --python run.py -- <room> [norender]
# Builds scenes/<room>.py, exports out/leak-<room>.glb, renders out/prev-<room>.png.
import bpy, sys, os, json, math, importlib.util
from mathutils import Vector
ROOT = os.path.expanduser('~/dev/silver-cord-assets/leaks')
sys.path.insert(0, ROOT)
import lib as L

argv = sys.argv[sys.argv.index('--') + 1:]
room = argv[0]
norender = 'norender' in argv
L.clear()
spec = importlib.util.spec_from_file_location('scene_' + room, os.path.join(ROOT, 'scenes', room + '.py'))
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)
S.build(L)
budget = getattr(S, 'BUDGET', 30000)
maxtex = getattr(S, 'MAXTEX', 1024)
bpy.context.view_layer.update()

# Bake everything to plain meshes (curves, modifiers) and count triangles.
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
deps = bpy.context.evaluated_depsgraph_get()
def tris(o):
    e = o.evaluated_get(deps)
    return sum(len(p.vertices) - 2 for p in e.data.polygons)
total = sum(tris(o) for o in meshes)
if total > budget:
    # Thin the heaviest meshes first: anything over 2000 triangles takes the cut.
    heavy = [o for o in meshes if tris(o) > 2000]
    light = total - sum(tris(o) for o in heavy)
    ratio = max(.05, (budget - light) / max(1, total - light))
    for o in heavy:
        m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = ratio
    deps = bpy.context.evaluated_depsgraph_get()
    total2 = sum(tris(o) for o in meshes)
    print('DECIMATE', total, '->', total2, 'ratio', round(ratio, 3))
    total = total2

# One image per file: a model imported twice shares its pictures.
seen = {}
for img in list(bpy.data.images):
    key = bpy.path.abspath(img.filepath) if img.filepath else None
    if key and key in seen:
        img.user_remap(seen[key]); bpy.data.images.remove(img)
    elif key:
        seen[key] = img
# Textures no bigger than needed; per-image override via S.TEX = {'name-substring': px}.
over = getattr(S, 'TEX', {})
for img in list(bpy.data.images):
    if img.users == 0 or img.size[0] == 0:
        continue
    lim = maxtex
    for k, v in over.items():
        if k in img.name:
            lim = v
    # Roughness/metal/occlusion carry little at this size; normals a little more.
    if '_arm' in img.name or 'rough' in img.name.lower() or 'metallicRoughness' in img.name:
        lim = min(lim, 256)
    elif '_nor' in img.name or 'normal' in img.name.lower():
        lim = min(lim, 512)
    w, h = img.size
    if max(w, h) > lim:
        k = lim / max(w, h)
        img.scale(max(1, int(w * k)), max(1, int(h * k)))

lo, hi = L.bounds()
out = os.path.join(ROOT, 'out')
os.makedirs(out, exist_ok=True)
glb = os.path.join(out, 'leak-%s.glb' % room)
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
    o.select_set(o.type in ('MESH', 'EMPTY'))
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_apply=True,
                          export_yup=True, export_image_format='WEBP', export_image_quality=82,
                          export_animations=False, export_cameras=False, export_lights=False)
info = {'room': room, 'tris': total, 'bytes': os.path.getsize(glb),
        'min': [round(v, 3) for v in lo], 'max': [round(v, 3) for v in hi],
        'credits': sorted(set(L.CREDITS))}
json.dump(info, open(os.path.join(out, 'info-%s.json' % room), 'w'))
print('INFO', json.dumps(info))

if not norender:
    sc = bpy.context.scene
    # A grey floor, a studio sky and a key light; none of it exported.
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, lo.y - .001))
    fl = bpy.context.object
    fm = bpy.data.materials.new('floor'); fm.use_nodes = True
    fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.32, .32, .31, 1)
    fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .8
    fl.data.materials.append(fm)
    hdr = L._get('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_08_1k.hdr',
                 os.path.join(L.CACHE, 'hdri', 'studio_small_08_1k.hdr'))
    wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True
    env = wd.node_tree.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(hdr)
    wd.node_tree.links.new(env.outputs['Color'], wd.node_tree.nodes['Background'].inputs['Color'])
    wd.node_tree.nodes['Background'].inputs['Strength'].default_value = .9
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.2; sun.angle = .15
    so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so)
    so.rotation_euler = (math.radians(50), 0, math.radians(30))
    # Camera: from the front (+z three), to the right and above, framing the bbox.
    c = (lo + hi) / 2; size = hi - lo
    view = getattr(S, 'VIEW', (.55, .42, 1.0))
    d = Vector(view).normalized()
    rad = .5 * size.length
    cam = bpy.data.cameras.new('cam'); cam.lens = 40
    co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co)
    fov = 2 * math.atan(18 / cam.lens)
    dist = rad / math.sin(fov / 2) * .92
    p3 = c + d * dist
    co.location = L.v3(*p3)
    target = L.v3(*c)
    co.rotation_euler = (target - co.location).to_track_quat('-Z', 'Y').to_euler()
    cam.clip_start = .01; cam.clip_end = 200
    sc.camera = co
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = 16
    sc.cycles.use_denoising = True
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 4
    sc.render.resolution_x = 640; sc.render.resolution_y = 480
    sc.render.filepath = os.path.join(out, 'prev-%s.png' % room)
    sc.view_settings.view_transform = 'AgX'
    bpy.ops.render.render(write_still=True)
    print('RENDERED', sc.render.filepath)
