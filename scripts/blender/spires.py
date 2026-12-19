"""Export the entire neon city cast in metres. Blender 5.3, +Y up in glTF."""
from pathlib import Path
import bpy,sys,os,importlib
from math import sin,cos,pi,tau
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from emerge_forest import Casting

def tower(k,steps,n):
    # Section through reeded stone, luminous glass, and bronze mullions.
    # R marks recessed neon, G is moulding relief AO, B marks brass cornices.
    points=[];faces=[];tone=[]
    path=[(-1,-.068,0,.68),(-.981,-.022,0,.94),(-.94,0,0,1)]
    for i in range(n):
        center=(2*i+1-n)*.86/n
        width=.86/n
        for d,h,glow,ao in [(-.72,0,0,1),(-.61,-.028,0,.78),(-.58,-.06,0,.38),(-.42,-.057,1,.8),
                             (.42,-.057,1,.8),(.58,-.06,0,.38),(.61,-.028,0,.78),(.72,0,0,1)]:
            path.append((center+d*width,h,glow,ao))
    path.extend([(.94,0,0,1),(.981,-.022,0,.94),(1,-.068,0,.68)])
    previous=[]
    for r,y,light,trim in steps:
        current=[]
        for j in range(4):
            a=pi*j/2
            for x,z,g,ao in path:
                current.append(len(points))
                points.append((r*(x*cos(a)+(1+z)*sin(a)),r*(x*sin(a)-(1+z)*cos(a)),y))
                tone.append((g*light,ao*(.54 if light==0 and trim==0 else .97),trim,1))
        if previous:
            for i in range(len(previous)):
                faces.append((previous[i-1],previous[i],current[i],current[i-1]))
        previous=current
    faces.append(tuple(previous))
    name='Deco'+str(k)
    m=bpy.data.meshes.new(name)
    m.from_pydata(points,[],faces);m.update()
    c=m.color_attributes.new(name='Inlay',type='BYTE_COLOR',domain='POINT')
    for i,color in enumerate(tone):c.data[i].color=color
    for f in m.polygons:f.use_smooth=True
    ob=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(ob)

def skyline():
    for k,(n,shelves) in enumerate([(5,[(4,45),(3.15,49),(2.25,52),(1.21,54)]),
        (3,[(4,35),(3.42,42),(2.74,47),(2.01,50),(1.2,52),(.62,54)]),
        (6,[(4,47),(3.87,49),(2.9,51),(2.2,52)]),
        (4,[(4,38),(3,48),(1.74,54)])]):
        rows=[(4,0,1,0)]
        for idx,(r,h) in enumerate(shelves):
            if idx: rows.extend([(r,h0+.19,0,0),(r,h0+.33,1,0)])
            rows.extend([(r,h-.29,1,0),(r,h-.165,0,0),(r+.032,h-.117,0,.76),(r+.038,h-.044,0,.8),(r,h,0,0)])
            h0=h
        rows.extend([(.39,h+.1,0,0),(.38,h+.3,1,.5),(.179,h+1.39,1,.4),(.02,60,1,1)])
        tower(k,rows,n)

def rider():
    c=Casting()
    # Double return on the saucer lip, inset engine bell and sunken leather cockpit.
    c.spin('d4541e',[(.004,-.18,.24),(1.72,-.16,.45),(2.42,-.065,.8),(2.48,-.022),(2.48,.022),
        (2.425,.064),(2.33,.092),(1.91,.158),(1.71,.198),(1.53,.27),(1.05,.435),(.85,.45),(.8,.33,.32),(.01,.324)],n=80)
    c.spin('ffad55',[(2.46,-.018),(2.49,-.007),(2.49,.018),(2.46,.025)],n=80)
    c.spin('43243a',[(.001,-.417),(.74,-.417),(1.01,-.361),(1.26,-.21),(1.87,-.135)],n=56)
    c.spin('ff7226',[(.001,-.462),(.51,-.445),(.66,-.42),(.76,-.38)],n=48)
    c.spin('291928',[(.52,.32),(.641,.52),(.636,.634),(.466,.76),(.2,.765)],(0,0,-.1),n=32)
    robe='211523'
    c.spin(robe,[(.396,.55),(.41,.72),(.292,1.08),(.366,1.3),(.327,1.426),(.142,1.535),(.1,1.58)],(0,0,-.21),32,flute=10)
    c.oval(robe,(0,1.79,-.16),(.212,.265,.235))
    c.oval('3b1b2b',(0,1.78,.061),(.03,.04,.067))
    c.spin('d17846',[(.105,1.539),(.158,1.55),(.151,1.57)],(0,0,-.198),32)
    for s in [-1,1]:
        c.oval(robe,(s*.324,1.182,-.104),(.131,.275,.159))
        c.oval(robe,(s*.313,1.014,.193),(.119,.111,.323))
        c.oval(robe,(s*.261,.73,.328),(.182,.192,.504))
        c.oval(robe,(s*.274,.522,.809),(.168,.336,.146))
    c.bake('CloudPilot',.48)

bpy.ops.wm.read_factory_settings(use_empty=True)
skyline();rider()
for label in ['masks','apex']:
    mod='spires_'+label
    importlib.import_module(mod).build()
dest=here.parents[1]/'public/models/spires.glb'
stage=dest.with_name('.spires-'+str(os.getpid())+'.glb')
for ob in bpy.context.scene.objects:print(ob.name,len(ob.data.loop_triangles))
bpy.ops.export_scene.gltf(filepath=str(stage),export_format='GLB',export_materials='NONE',
    export_vertex_color='ACTIVE',export_active_vertex_color_when_no_material=True,export_animations=False)
# Byte normals and pigment, triangle strips: the same packing as the Crown kits.
from crown_clay import pack
pack(stage)
stage.replace(dest)
