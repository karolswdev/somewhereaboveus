"""Generate the shared ceremonial castings in metres from Blender 5.3."""
from pathlib import Path
import bpy,sys,os,importlib

here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
bpy.ops.wm.read_factory_settings(use_empty=True)
part=os.getenv('EMERGE_PART')
dest=Path('/tmp/emerge_'+part+'.glb') if part else here.parents[1]/'public/models/emerge.glb'
for name in ([part] if part else ['hall','forest']):
    module='emerge_'+name
    if not (here/(module+'.py')).exists():
        if part:raise FileNotFoundError(module)
        continue
    importlib.import_module(module).build()
objects=list(bpy.context.scene.objects)
if not objects:raise ValueError('No castings supplied')
for obj in objects:
    if obj.type=='MESH':
        print(obj.name,len(obj.data.loop_triangles),'triangles')
stage=dest.with_name('.emerge-'+str(os.getpid())+'.glb')
bpy.ops.export_scene.gltf(filepath=str(stage),export_format='GLB',export_materials='NONE',
    export_vertex_color='ACTIVE',export_active_vertex_color_when_no_material=True,export_animations=False)
# Byte normals and pigment, triangle strips: the same packing as the Crown kits.
from crown_clay import pack
pack(stage)
stage.replace(dest)
