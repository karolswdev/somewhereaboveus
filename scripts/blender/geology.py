"""Generate a small, instancing-ready library of formations and field plants.
Run Blender --background --factory-startup --python scripts/blender/geology.py
"""
from math import sin, cos, pi, tau, sqrt
from random import Random
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
rng = Random(1072)
jitter = rng.uniform

class Cast:
    def __init__(self):
        self.p, self.faces, self.dye = [], [], []

    def vertex(self, x, y, z, light=1., dye=(1,1,1)):
        self.p.append((x,-z,y))
        self.dye.append(tuple(c*light for c in dye))
        return len(self.p)-1

    def close(self,rings):
        self.faces.append(rings[0][::-1])
        for a,b in zip(rings,rings[1:]):
            for j in range(len(a)):
                self.faces.append([a[j-1],a[j],b[j],b[j-1]])
        self.faces.append(rings[-1])

    def sculpt(self,name,distance,smooth=False):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.p,[],self.faces)
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        for face in mesh.polygons:
            face.use_smooth=smooth
        mesh.update()
        # Bake the cracks with cosine-weighted rays in a hemisphere around
        # each vertex. Averaging the exposure across adjoining planes keeps
        # fracture edges crisp while shadows continue across them.
        tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
        c=mesh.color_attributes.new(name='Occlusion',type='BYTE_COLOR',domain='POINT')
        for v in mesh.vertices:
            normal=v.normal.normalized()
            ax=normal.orthogonal().normalized()
            ay=normal.cross(ax)
            occ=0.
            for k in range(40):
                u=(k+.5)/40
                a=k*2.399963
                ray=normal*sqrt(1-u)+sqrt(u)*(ax*cos(a)+ay*sin(a))
                d=tree.ray_cast(v.co+normal*.00053,ray,distance)[3]
                if d is not None:
                    occ+=1-d/distance
            ao=(1-.84*occ/40)**1.92
            c.data[v.index].color=(*[s*ao for s in self.dye[v.index]],1)
        ob=bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(ob)
        count=len(mesh.loop_triangles)
        print(name,count,'tris')
        assert 400<=count<=1200, name

# All plans are measured in the horizontal XZ plane. Split corners and
# deep bays interrupt the caprock so each escarpment has a different skyline.
table=[(-.96,-.3),(-1,.11),(-.74,.65),(-.41,.63),(-.33,.81),(-.06,.79),(.03,.46),(.15,.43),
       (.18,.72),(.37,.84),(.69,.76),(.74,.59),(.97,.41),(.83,-.47),(.39,-.91),(-.45,-.79)]
stair=[(-.97,.16),(-.69,.55),(-.65,.85),(-.23,.77),(.07,.58),(.5,.71),(.56,.34),(.89,.18),(.72,-.63),(.06,-.93),(-.54,-.74)]
shard=[(-.79,.4),(-.17,.92),(.42,.77),(.83,.58),(.93,-.33),(.37,-.91),(-.46,-.84),(-1,-.28)]
slab=[(-1,.44),(-.41,.97),(.56,.78),(1,.11),(.67,-.74),(-.55,-.84),(-.81,-.33)]
block=[(-.93,.67),(.15,1),(.89,.44),(.73,-.84),(-.43,-.62)]
# Fractional height, lateral erosion and pigment brightness along a bed.
butte=[(-.06,1.41,.53),(.12,1.19,.86),(.284,.941,.74),(.315,.89,.53),(.327,.96,.78),(.368,.925,1),
       (.441,.86,.75),(.764,.802,.73),(.788,.77,.48),(.799,.833,.89),(.849,.803,.94),
       (.868,.748,.78),(.969,.757,.82),(1,.665,1)]
ridge=[(-.05,1.46,.52),(.18,1.15,.85),(.36,.88,.79),(.464,.76,.61),(.508,.806,.97),(.61,.765,.8),(.946,.686,.78),(1,.544,1)]
lava=[(-.07,1.04,.59),(.306,.923,.81),(.37,.89,.7),(.394,.726,.94),(.561,.774,.65),(.78,.773,.82),
      (.814,.683,.69),(.934,.693,.83),(1,.537,1)]
chip=[(-.18,1.05,.41),(.7,.82,.74),(1,.52,1)]
apron=[(-.21,1.17,.41),(.38,.904,.87),(.58,.68,.77),(1,.44,.69)]

def crag(m,plan,profile,x,z,rx,rz,h,y=0,turn=0,slope=.025,lean=0,soot=1):
    points=[]
    for a,b in plan:
        t=jitter(.93,1.07)
        points.append((rx*t*a,rz*t*b,jitter(-1,1)))
    layers=[]
    for level,extent,shade in profile:
        row=[]
        for a,b,d in points:
            wear=jitter(-.038,.033)
            u=a*(extent+wear)+lean*level*rx
            v=b*(extent+wear)
            h0=h*(level+slope*d*(.42+.58*level)+slope*a/rx)
            row.append(m.vertex(x+u*cos(turn)-v*sin(turn),y+h0,z+v*cos(turn)+u*sin(turn),shade*soot*jitter(.86,1.05)))
        layers.append(row)
    m.close(layers)

def talus(m,n,scale):
    for i in range(n):
        angle=i*2.399963
        r=jitter(.69,1.26)
        k=jitter(.048,.22)
        crag(m,block,chip,r*sin(angle),r*.77*cos(angle),k,k*.75,k*scale,.011,angle,.19,.12,jitter(.72,1.07))

def sandstone():
    m=Cast()
    crag(m,table,butte,-.18,-.07,.95,.72,1,slope=.014,lean=.039)
    crag(m,stair,ridge,.642,.03,.45,.53,.678,turn=-.4,slope=-.039)
    crag(m,slab,ridge,-.386,.41,.154,.31,.771,turn=.26,slope=.037)
    crag(m,shard,apron,.02,.1,1.25,1.09,.34)
    talus(m,11,.59)
    m.sculpt('Caprock',.36)
    m=Cast()
    crag(m,stair,butte,-.354,0,.607,.69,1,slope=-.036)
    crag(m,shard,butte,.507,-.14,.36,.427,.923,turn=.23,slope=.019,lean=.129)
    crag(m,block,ridge,.15,.25,.246,.517,.49,turn=.69)
    crag(m,block,ridge,-.674,.37,.229,.323,.63,turn=-.43)
    crag(m,stair,apron,.008,0,1.12,1.13,.433)
    talus(m,11,.74)
    m.sculpt('Cleft',.4)
    m=Cast()
    crag(m,shard,butte,-.19,-.12,.47,.71,.99,slope=.028,lean=-.14)
    crag(m,stair,ridge,.17,.08,.56,.674,.61,slope=.042)
    crag(m,block,ridge,-.65,.29,.26,.37,.73,turn=-.34,slope=.019)
    crag(m,slab,ridge,.727,.08,.226,.36,.785,turn=-.22,slope=.028,lean=.22)
    crag(m,shard,apron,0,0,1.19,1.21,.377)
    talus(m,12,.54)
    m.sculpt('Thumb',.28)
    m=Cast()
    crag(m,table,apron,0,0,1.2,1.05,.642,slope=.08)
    for i,(x,h) in enumerate([(-.84,.44),(-.538,.65),(-.242,.91),(-.083,.717),(.26,1),(.617,.68),(.84,.43)]):
        crag(m,slab if i%2 else block,ridge,x,jitter(-.12,.12),jitter(.209,.38),jitter(.47,.68),h,
             turn=jitter(-.46,.46),slope=.031,lean=.26,soot=jitter(.79,1.06))
    talus(m,11,1.17)
    m.sculpt('Scree',.37)

def volcanic():
    m=Cast()
    crag(m,stair,lava,-.27,0,.91,.852,.89,turn=.12,slope=.054,lean=.15)
    crag(m,shard,lava,.37,.2,.54,.674,1,slope=-.048,lean=-.17)
    for x,z,h,r in [(-.59,.48,.56,.34),(-.25,.78,.44,.357),(.19,.62,.49,.249),(.55,.564,.67,.324),(.86,0,.56,.333)]:
        crag(m,slab,ridge,x,z,r,r*1.29,h,turn=jitter(-.31,.31),slope=.092,lean=.178)
    talus(m,8,.91)
    m.sculpt('Escarpment',.36)
    m=Cast()
    crag(m,stair,apron,0,0,1.039,.898,.495)
    for i,(x,z) in enumerate([(-.7,.007),(-.41,-.296),(.038,-.18),(.284,-.162),(.66,0),(-.45,.46),(-.12,.59),(.36,.457)]):
        crag(m,block,lava,x,z,jitter(.26,.39),jitter(.36,.54),[.47,.76,1,.65,.76,.44,.32,.49][i],
             turn=jitter(.06,.68),slope=.051,lean=-.42)
    talus(m,8,.74)
    m.sculpt('Basalt',.38)
    m=Cast()
    for x,z,h,r in [(-.454,-.26,.673,.688),(.141,-.14,.954,.597),(.68,.056,.65,.478),
                    (-.646,.419,.51,.411),(-.16,.386,.455,.451),(.402,.525,.341,.352)]:
        crag(m,shard,chip,x,z,r,r*.87,h,turn=jitter(.13,1.75),slope=.124,lean=.198)
    talus(m,9,.91)
    m.sculpt('Shingle',.44)

def hedge():
    # Clipped terraces. Scalloped fronts are offset from the upper course
    # so the planting reads as one continuous parterre down each avenue.
    m=Cast()
    def course(x,z,rx,rz,low,top,color):
        row=[]
        for dx,dz,a in [(1,1,0),(1,-1,1),(-1,-1,2),(-1,1,3)]:
            for j in range(4):
                t=(a+j/3)*pi/2
                row.append(((rx-.214)*dx+.214*sin(t),(rz-.214)*dz+.214*cos(t),jitter(-.016,.016)))
        rings=[]
        for k,r,light in [(0,.911,.3),(.22,.969,.59),(.775,1,.83),(.945,.965,.977),(1,.886,1)]:
            rings.append([m.vertex(x+u*r,y*(.67+k*.33)+low+k*(top-low),z+v*r,light*jitter(.89,1.02),color) for u,v,y in row])
        m.close(rings)
    course(.182,-.034,.759,.774,-.233,.795,(.126,.223,.053))
    course(.394,.215,.413,.493,.477,1,(.174,.267,.082))
    course(-.319,-.361,.509,.584,-.141,.559,(.157,.266,.073))
    course(-.487,.451,.482,.478,-.16,.458,(.139,.249,.086))
    course(-.04,.798,.657,.252,-.117,.326,(.212,.327,.088))
    course(-.04,-.83,.721,.249,-.117,.289,(.129,.226,.054))
    m.sculpt('Parterre',.478,True)

def sage():
    m=Cast()
    for i in range(16):
        a=i*2.399963
        extent=sqrt((i+.5)/16)
        reach=extent*jitter(.63,.91)
        h=(1-.62*extent)*jitter(.79,1.24)
        def branch(t):
            r=reach*(t*.55+t*t*.45)
            return Vector((r*cos(a),h*(1.38*t-.38*t*t)-.073,r*sin(a)))
        bark=(.278,.121,.043)
        rings=[]
        for t in (0,.5,1.):
            p=branch(t)
            r=.026-.019*t
            rings.append([m.vertex(p.x+r*cos(tau*j/3),p.y,p.z+r*sin(tau*j/3),.87,bark) for j in range(3)])
        m.close(rings)
        for j in range(11):
            angle=a+j*2.38
            root=branch(.34+.064*j)
            tip=root+Vector((.153*cos(angle),jitter(.094,.22),.153*sin(angle)))
            side=Vector((.068*sin(angle),0,-.068*cos(angle)))
            mid=root.lerp(tip,.58)
            tone=rng.choice([(.45,.455,.142),(.347,.38,.147),(.594,.451,.197),(.32,.33,.094)])
            vein=m.vertex(*mid,1,tone)
            points=[m.vertex(*root,.42,tone),m.vertex(*(mid+side),.871,tone),m.vertex(*tip,1.254,tone),m.vertex(*(mid-side),.7,tone)]
            m.p[vein]=(mid.x,-mid.z,mid.y+.037)
            for k in range(4):
                m.faces.append([points[k-1],points[k],vein])
    m.sculpt('Sagebrush',.34,True)

sandstone()
volcanic()
hedge()
sage()
out=Path(__file__).resolve().parents[2]/'public/models/geology.glb'
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_materials='NONE',
    export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,export_animations=False)
# Byte normals and pigment, short UVs, triangle strips: the same packing as the Crown kits.
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown_clay import pack
pack(out)
