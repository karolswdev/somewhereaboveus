# Parts -> one mesh a surface, atlas UVs, baked occlusion -> GLB. blender -b -P assemble.py -- <dir> <out.glb> [bake]
import sys,os,json
here,out=sys.argv[sys.argv.index('--')+1:][:2];flags=sys.argv[sys.argv.index('--')+3:]
sys.path.insert(0,here)
import bpy,numpy as np
from mathutils import Vector
import build
from mats import materials,TILE,MISC
bpy.ops.wm.read_factory_settings(use_empty=True)
parts=build.parts
ATLAS={'paint':'paint'}
def mesh_of(p,name='t'):
    m=bpy.data.meshes.new(name);m.from_pydata(p.v.tolist(),[],p.f);m.validate(clean_customdata=False)
    if len(m.polygons)!=len(p.f):raise SystemExit(f'{p.name}: {len(p.f)-len(m.polygons)} bad faces')
    return m
# Corner normals.
for p in parts:
    m=mesh_of(p);m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool))
    if p.n is None:
        m.set_sharp_from_angle(angle=np.radians(p.sharp));m.update()
        a=np.empty(len(m.loops)*3);m.corner_normals.foreach_get('vector',a);p.ln=a.reshape(-1,3).copy()
    else:p.ln=p.n[np.concatenate([np.array(q) for q in p.f])]
    p.count=np.array([len(q) for q in p.f]);p.idx=np.concatenate([np.array(q) for q in p.f])
    p.uv1=(p.uv if p.uv is not None else np.zeros((len(p.v),2)))[p.idx]
    p.uv1=p.uv1/TILE.get(p.mat,1.);p.uv0=None
    bpy.data.meshes.remove(m)
coll=bpy.context.scene.collection
def build_obj(name,ps,mat):
    k=0;V=[];F=[];LN=[];U0=[];U1=[]
    for p in ps:
        V.append(p.v);F+=[tuple(i+k for i in q) for q in p.f];k+=len(p.v);LN.append(p.ln);U1.append(p.uv1);U0.append(p.uv0 if p.uv0 is not None else p.uv1)
    m=bpy.data.meshes.new(name);m.from_pydata(np.vstack(V).tolist(),[],F)
    m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool))
    m.uv_layers.new(name='atlas').data.foreach_set('uv',np.vstack(U0).ravel());m.uv_layers.new(name='tile').data.foreach_set('uv',np.vstack(U1).ravel())
    m.normals_split_custom_set(np.vstack(LN).tolist())
    o=bpy.data.objects.new(name,m);coll.objects.link(o)
    if mat:m.materials.append(mat)
    return o
def pack(group,margin):
    ps=[p for p in parts if group(p) and not getattr(p,'twin',False)]
    if not ps:return
    o=build_obj('pack',ps,None);bpy.context.view_layer.objects.active=o;o.select_set(True)
    m=o.data;m.uv_layers.active_index=0
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_mode(type='FACE')
    # Pressed panels keep their own flat charts; the rest is unfolded.
    bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT')
    k=0;sel=np.zeros(len(m.polygons),bool)
    for p in ps:
        if p.n is None or getattr(p,'unfold',False):sel[k:k+len(p.f)]=True
        k+=len(p.f)
    m.polygons.foreach_set('select',sel);bpy.ops.object.mode_set(mode='EDIT')
    if sel.any():bpy.ops.uv.smart_project(angle_limit=np.radians(60),island_margin=0,scale_to_bounds=False,correct_aspect=False);bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale()
    if sel.any():
        # Unfolded pieces come out at any size: brought to metres, as the panels are.
        bpy.ops.object.mode_set(mode='OBJECT');u=np.empty(len(m.loops)*2);m.uv_layers['atlas'].data.foreach_get('uv',u);u=u.reshape(-1,2);k=0;a2=a3=0.;spans=[]
        for p in ps:
            n=len(p.idx)
            if p.n is None or getattr(p,'unfold',False):
                spans.append((k,k+n));e=np.cumsum(p.count)
                for b,c in zip(e,p.count):
                    q=u[k+b-c:k+b];x,y=q[:,0],q[:,1];a2+=abs(.5*np.sum(x*np.roll(y,-1)-y*np.roll(x,-1)));w=p.v[p.idx[b-c:b]];a3+=.5*np.linalg.norm(sum(np.cross(w[i]-w[0],w[i+1]-w[0]) for i in range(1,c-1)))
            k+=n
        f=(a3/a2)**.5
        for a,b in spans:u[a:b]*=f
        k=0
        for p in ps:
            if (k,k+len(p.idx)) not in spans:u[k:k+len(p.idx)]=p.uv1*TILE.get(p.mat,1.)
            k+=len(p.idx)
        m.uv_layers['atlas'].data.foreach_set('uv',u.ravel());bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True,margin=margin,margin_method='FRACTION',shape_method='CONCAVE' if 'fine' in flags else 'AABB')
    bpy.ops.object.mode_set(mode='OBJECT')
    u=np.empty(len(m.loops)*2);m.uv_layers['atlas'].data.foreach_get('uv',u);u=u.reshape(-1,2);k=0
    for p in ps:p.uv0=u[k:k+len(p.idx)].copy();k+=len(p.idx)
    bpy.data.objects.remove(o)
    for p in parts:
        if group(p) and getattr(p,'twin',False):
            s=p.src.uv0;e=np.cumsum(p.src.count);p.uv0=np.concatenate([s[b-c:b][::-1] for b,c in zip(e,p.src.count)])+[1,0]
if 'noatlas' not in flags:
    pack(lambda p:p.mat=='paint',.0015)
    pack(lambda p:p.mat in MISC,.0012)
M=materials(here,flags+(['plain'] if 'bake' in flags else []))
groups={}
for p in parts:groups.setdefault((p.node or '',p.mat),[]).append(p)
objs=[]
for (node,mat),ps in groups.items():
    org=np.zeros(3)
    if node:
        org=np.array(build.nodes[node]);ps=[p for p in ps]
        for p in ps:p.v=p.v-org
    o=build_obj(f'{node}_{mat}_hand' if node else mat,ps,M[mat]);o.location=org;objs.append(o)
    if node:o['way']=[c for a in build.axes[node] for c in(a[0],a[2],-a[1])]
if 'bake' in flags:
    import bake;bake.positions(here,parts);bake.run(here,objs,MISC);print('BAKED');sys.exit(0)
if 'blend' in flags:bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here,'car.blend'))
tris=0
for o in objs:o.data.calc_loop_triangles();n=len(o.data.loop_triangles);tris+=n;print('%-24s %6d'%(o.name,n))
print('TRIS',tris)
# Into the room's own frame: the nose to +z, where it stands, and at the size it was to whoever sat in the back.
import frame
root=frame.apply(objs) if 'game' in flags else None
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_yup=True,export_apply=False,export_image_format='WEBP' if 'final' in flags else 'AUTO',export_image_quality=88,export_tangents=False,export_materials='EXPORT',export_extras=True,export_animations=False,export_cameras=False,export_lights=False)
print('WROTE',out,os.path.getsize(out))
