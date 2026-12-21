# Stills of the small one from the PLY parts analysis/cord-small-ply.mjs writes: front, three-quarter, side, back and
# from 7 m at eye height, 640 px, Eevee. Run headless: blender -b -t 6 -P analysis/cord-small-render.py -- <ply dir> <out dir> [views]
import bpy, sys, os, math, glob
from mathutils import Vector
argv=sys.argv[sys.argv.index('--')+1:]
src,out=argv[0],argv[1]
views=argv[2].split(',') if len(argv)>2 else ['front','three','side','far']
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
for eng in ('BLENDER_EEVEE_NEXT','BLENDER_EEVEE'):
    try:
        sc.render.engine=eng;break
    except Exception: pass
try: sc.eevee.taa_render_samples=24
except Exception: pass
sc.render.resolution_x=sc.render.resolution_y=640
try: sc.view_settings.view_transform='AgX'
except Exception: sc.view_settings.view_transform='Filmic'
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True
w.node_tree.nodes['Background'].inputs[0].default_value=(.035,.024,.06,1);w.node_tree.nodes['Background'].inputs[1].default_value=1
def node(m,t):return m.node_tree.nodes.new(t)
def link(m,a,b):m.node_tree.links.new(a,b)
def colattr(m):
    a=node(m,'ShaderNodeVertexColor');return a
def cloth():
    m=bpy.data.materials.new('cloth');m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF']
    a=colattr(m);mul=node(m,'ShaderNodeMix');mul.data_type='RGBA';mul.blend_type='MULTIPLY';mul.inputs[0].default_value=1
    link(m,a.outputs['Color'],mul.inputs[6]);mul.inputs[7].default_value=(.94,.9,.85,1);link(m,mul.outputs[2],p.inputs['Base Color'])
    link(m,a.outputs['Alpha'],p.inputs['Alpha'])
    p.inputs['Roughness'].default_value=.6
    for k,v in (('Sheen Weight',1.),('Sheen Roughness',.38),('Thin Film Thickness',350.),('Thin Film IOR',1.32)):
        if k in p.inputs:p.inputs[k].default_value=v
    if 'Sheen Tint' in p.inputs:p.inputs['Sheen Tint'].default_value=(.97,.93,1,1)
    inv=node(m,'ShaderNodeMath');inv.operation='MULTIPLY_ADD';link(m,a.outputs['Alpha'],inv.inputs[0]);inv.inputs[1].default_value=-.5;inv.inputs[2].default_value=.535
    p.inputs['Emission Color'].default_value=(1,.84,.66,1);link(m,inv.outputs[0],p.inputs['Emission Strength'])
    for k in ('surface_render_method',):
        try: setattr(m,k,'DITHERED')
        except Exception: pass
    try: m.blend_method='HASHED'
    except Exception: pass
    return m
def emit(name,col=None,strength=1.,facing=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;nt.nodes.remove(nt.nodes['Principled BSDF'])
    e=node(m,'ShaderNodeEmission');o=nt.nodes['Material Output']
    if col is None:link(m,colattr(m).outputs['Color'],e.inputs[0])
    else:e.inputs[0].default_value=col
    e.inputs[1].default_value=strength
    if facing is None:link(m,e.outputs[0],o.inputs[0]);return m
    lw=node(m,'ShaderNodeLayerWeight');lw.inputs[0].default_value=.5
    inv=node(m,'ShaderNodeMath');inv.operation='SUBTRACT';inv.inputs[0].default_value=1;link(m,lw.outputs['Facing'],inv.inputs[1])
    pw=node(m,'ShaderNodeMath');pw.operation='POWER';link(m,inv.outputs[0],pw.inputs[0]);pw.inputs[1].default_value=facing
    sm=node(m,'ShaderNodeMath');sm.operation='MULTIPLY';link(m,pw.outputs[0],sm.inputs[0]);sm.inputs[1].default_value=strength
    link(m,sm.outputs[0],e.inputs[1])
    t=node(m,'ShaderNodeBsdfTransparent');ad=node(m,'ShaderNodeAddShader');link(m,t.outputs[0],ad.inputs[0]);link(m,e.outputs[0],ad.inputs[1]);link(m,ad.outputs[0],o.inputs[0])
    try: m.surface_render_method='BLENDED'
    except Exception: pass
    try: m.blend_method='BLEND'
    except Exception: pass
    return m
def hollow():
    m=bpy.data.materials.new('void');m.use_nodes=True;nt=m.node_tree;nt.nodes.remove(nt.nodes['Principled BSDF'])
    e=node(m,'ShaderNodeEmission');o=nt.nodes['Material Output'];lw=node(m,'ShaderNodeLayerWeight');lw.inputs[0].default_value=.5
    inv=node(m,'ShaderNodeMath');inv.operation='SUBTRACT';inv.inputs[0].default_value=1;link(m,lw.outputs['Facing'],inv.inputs[1])
    pw=node(m,'ShaderNodeMath');pw.operation='POWER';link(m,inv.outputs[0],pw.inputs[0]);pw.inputs[1].default_value=6
    sm=node(m,'ShaderNodeMath');sm.operation='MULTIPLY';link(m,pw.outputs[0],sm.inputs[0]);sm.inputs[1].default_value=.3
    mx=node(m,'ShaderNodeMix');mx.data_type='RGBA';link(m,sm.outputs[0],mx.inputs[0]);mx.inputs[6].default_value=(.01,.007,.005,1);mx.inputs[7].default_value=(1,.66,.36,1)
    link(m,mx.outputs[2],e.inputs[0]);link(m,e.outputs[0],o.inputs[0]);return m
mats={'cloth':cloth(),'lining':emit('lining'),'void':hollow(),'eye':emit('eye',(1,.94,.82,1),.22*2,3.)}
for f in sorted(glob.glob(os.path.join(src,'*.ply'))):
    bpy.ops.wm.ply_import(filepath=f)
    o=bpy.context.selected_objects[0];k=''.join(c for c in os.path.basename(f)[:-4] if c.isalpha())
    o.data.materials.append(mats[k])
    for poly in o.data.polygons:poly.use_smooth=True
bpy.ops.mesh.primitive_plane_add(size=30);fl=bpy.context.object
fm=bpy.data.materials.new('floor');fm.use_nodes=True;fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.06,.045,.07,1);fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.8;fl.data.materials.append(fm)
def light(kind,loc,col,energy,size=1.):
    d=bpy.data.lights.new(kind,'AREA');d.color=col;d.energy=energy;d.size=size
    o=bpy.data.objects.new(kind,d);sc.collection.objects.link(o);o.location=loc
    dirv=Vector((0,0,.75))-Vector(loc);o.rotation_euler=dirv.to_track_quat('-Z','Y').to_euler()
light('key',(-2.2,-2.6,3.),(1,.86,.7),260,1.5)
light('rim',(2.,2.4,2.4),(.62,.52,1),220,1.)
light('fill',(2.8,-1.5,1.2),(.5,.6,.9),45,2.)
cd=bpy.data.cameras.new('cam');cam=bpy.data.objects.new('cam',cd);sc.collection.objects.link(cam);sc.camera=cam
shots={'front':(0,3.4,1.25,70),'three':(40,3.4,1.25,70),'side':(90,3.4,1.25,70),'far':(25,7.,1.67,40),'back':(160,3.4,1.25,70)}
for v in views:
    a,r,h,lens=shots[v];th=math.radians(a)
    cam.location=(r*math.sin(th),-r*math.cos(th),h);cd.lens=lens
    cam.rotation_euler=(Vector((0,0,.68))-cam.location).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=os.path.join(out,v+'.png');bpy.ops.render.render(write_still=True)
