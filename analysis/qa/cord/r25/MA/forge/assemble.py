# A thing's parts -> one mesh a sheet, its charts packed, its corners' normals set, its occlusion baked -> <name>.glb (bare) and
# <name>.npz (what the painter needs). On the box:  blender -b -P assemble.py -- <name> [bake]
import sys,os,importlib,time
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here);a=sys.argv[sys.argv.index('--')+1:];name=a[0];flags=a[1:]
import warnings;warnings.simplefilter('ignore')
import bpy,numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
thing=importlib.import_module(name);parts=thing.parts();SHEETS=thing.SHEETS     # sheet -> dict(size,mats[,margin])
t0=time.time()
from fold import fold,table
sheets=fold(parts,SHEETS)
def mesh(n,ps):
    k=0;X=[];F=[]
    for p in ps:X.append(p.v);F+=[tuple(i+k for i in q) for q in p.f];k+=len(p.v)
    m=bpy.data.meshes.new(n);X=np.vstack(X);X=np.c_[X[:,0],-X[:,2],X[:,1]];m.from_pydata(X.tolist(),[],F);m.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    return m
def obj(n,ps,uvs,mat):
    m=mesh(n,ps);m.uv_layers.new(name='atlas').data.foreach_set('uv',np.vstack(uvs).astype(np.float32).ravel());N=np.vstack([p.ln for p in ps]);m.normals_split_custom_set(np.c_[N[:,0],-N[:,2],N[:,1]].tolist())
    o=bpy.data.objects.new(n,m);bpy.context.scene.collection.objects.link(o);m.materials.append(mat);return o
objs={}
for sh,(ps,own,d) in sheets.items():
    mt=bpy.data.materials.new(sh);mt.use_nodes=True;mt.use_backface_culling=not d.get('both',False)
    if d.get('alpha'):mt.surface_render_method='BLENDED'
    objs[sh]=(obj(sh,ps,[p.at for p in ps],mt),ps,own,d,mt)
np.savez_compressed(f'{here}/{name}.npz',**table(sheets))
bpy.ops.export_scene.gltf(filepath=f'{here}/{name}.glb',export_format='GLB',export_yup=True,export_apply=False,export_tangents=False,export_materials='EXPORT',export_animations=False,export_cameras=False,export_lights=False)
if 'bake' in flags:
    s=bpy.context.scene;s.render.engine='CYCLES';pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type='OPTIX';pr.get_devices()
    for q in pr.devices:q.use=q.type=='OPTIX'
    s.cycles.device='GPU';print('DEVICES',[q.name for q in pr.devices if q.use]);s.cycles.samples=getattr(thing,'SAMPLES',220);s.world=bpy.data.worlds.new('w');s.world.light_settings.distance=getattr(thing,'REACH',.35);s.render.bake.margin=6;s.render.bake.use_clear=False
    y=getattr(thing,'GROUND',0.)
    if y is not None:g=bpy.data.meshes.new('g');g.from_pydata([(-9,-9,y),(9,-9,y),(9,9,y),(-9,9,y)],[],[(0,1,2,3)]);s.collection.objects.link(bpy.data.objects.new('g',g))
    for sh,(o,ps,own,d,mt) in objs.items():
        if d.get('alpha'):o.hide_render=True
    for sh,(o,ps,own,d,mt) in list(objs.items()):
        if d.get('plain'):continue
        rest=[p for p in ps if p.src is not None];o.hide_render=True;b=obj('own',own,[p.at for p in own],mt)
        if rest:r=obj('rest',rest,[p.at for p in rest],bpy.data.materials.new('r'))
        im=bpy.data.images.new(sh,d['size'],d['size'],alpha=False);im.colorspace_settings.name='Non-Color';im.generated_color=(1,1,1,1);t=mt.node_tree;nd=t.nodes.new('ShaderNodeTexImage');nd.image=im;t.nodes.active=nd
        bpy.ops.object.select_all(action='DESELECT');b.select_set(True);bpy.context.view_layer.objects.active=b;bpy.ops.object.bake(type='AO');im.filepath_raw=f'{here}/{name}-{sh}-ao.png';im.file_format='PNG';im.save()
        bpy.data.objects.remove(b)
        if rest:bpy.data.objects.remove(r)
        o.hide_render=False
    print('BAKED')
print('WROTE',os.path.getsize(f'{here}/{name}.glb'),round(time.time()-t0,1),'s')
