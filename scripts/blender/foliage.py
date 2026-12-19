"""Generate the shared garden, conservatory and obsidian castings.
Blender --background --factory-startup --python scripts/blender/foliage.py
"""
from pathlib import Path
from math import sin, cos, tau, sqrt, pi
from random import Random
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
rng = Random(7475)

class Model:
    def __init__(self):
        self.p, self.f, self.c, self.uv = [], [], [], []

    def v(self, x, y, z, color=(1,1,1), value=1., uv=(0,0)):
        self.p.append((x,-z,y))
        self.c.append(tuple(s*value for s in color))
        self.uv.append(uv)
        return len(self.p)-1

    def join(self,a,b,wrap=True):
        for j in range(len(a) if wrap else len(a)-1):
            k=(j+1)%len(a)
            self.f.append((a[j],a[k],b[k],b[j]))

    def create(self,name,distance=0,solid=False):
        m=bpy.data.meshes.new(name)
        m.from_pydata(self.p,[],self.f)
        if solid:
            bm=bmesh.new()
            bm.from_mesh(m)
            bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
            bm.to_mesh(m)
            bm.free()
        for poly in m.polygons:
            poly.use_smooth=True
        m.update()
        ob=bpy.data.objects.new(name,m)
        bpy.context.collection.objects.link(ob)
        if not distance:
            return ob
        # Hemispherical, cosine-weighted rays bake ambient occlusion into
        # each pigment, including occluded branch forks and vessel fluting.
        tree=BVHTree.FromPolygons([v.co for v in m.vertices],[p.vertices[:] for p in m.polygons])
        c=m.color_attributes.new(name='Glaze',type='BYTE_COLOR',domain='POINT')
        for v in m.vertices:
            n=v.normal.normalized()
            ax=n.orthogonal().normalized()
            ay=n.cross(ax)
            ao=0
            for i in range(24):
                u=(i+.5)/24
                a=i*2.399963
                ray=n*sqrt(1-u)+sqrt(u)*(ax*cos(a)+ay*sin(a))
                d=tree.ray_cast(v.co+n*.00048,ray,distance)[3]
                if d is not None:
                    ao+=1-d/distance
            strength=(1-.81*ao/24)**1.39
            c.data[v.index].color=(*[s*strength for s in self.c[v.index]],1)
        if any(self.uv):
            layer=m.uv_layers.new(name='Veins')
            for loop in m.loops:
                layer.data[loop.index].uv=self.uv[loop.vertex_index]
        return ob

def pine(name,tiers,branches,width,bottom,green,droop):
    m=Model()
    def center(y):
        return .011*sin(4*y),-.007*y*y
    for j,(r,y) in enumerate([(.022,0),(.016,.09),(.011,.38),(.005,.75),(.001,1)]):
        a,b=center(y)
        row=[]
        for i in range(8):
            t=tau*i/8
            radius=r*(1+.13*sin(i*7.7))
            row.append(m.v(a+radius*sin(t),y,b+radius*cos(t),(.142,.075,.039),.58+.35*sin(i*11+y)))
        if j: m.join(prev,row)
        prev=row
    for level in range(tiers):
        fraction=level/(tiers-1)
        h=bottom+(.989-bottom)*fraction
        radius=width*(1-.82*fraction)**.95
        count=branches-(1 if level>=tiers-3 else 0)
        for i in range(count):
            angle=tau*(i+rng.uniform(-.135,.135))/count+level*2.4
            y=h+rng.uniform(-.028,.028)*(1-.64*fraction)
            span=radius*rng.uniform(.82,1.16)
            gap=rng.uniform(.91,1.16)*pi/count
            sag=droop*span*rng.uniform(.57,1.24)
            x,z=center(y)
            light=rng.uniform(.74,1.14)*(.86+.26*fraction)
            def twig(u,t,v,s):
                a=angle+t*gap
                return m.v(x+span*u*sin(a),y+v*sag,z+span*u*cos(a),green,s*light,(u,.5+.5*u*t))
            # A folded, forked frond with a raised spine, two subordinate
            # sprays, a low central keel and a curling terminal shoot.
            root=twig(.01,0,0,.36)
            ridge=twig(.49,0,-.18,.88)
            keel=twig(.44,0,-.77,.33)
            edges=[twig(.46,-1.23,-.52,.62),twig(.85,-.83,-1.16,1.04),
                   twig(.72,-.39,-.74,.65),twig(1,.02,-.91,1.18),
                   twig(.7,.44,-.68,.74),twig(.86,1,-1.04,.96),twig(.41,1.25,-.53,.61)]
            for a,b in zip([root]+edges,edges+[root]):
                m.f.append((ridge,a,b))
            for a,b in [(root,edges[0]),(edges[0],edges[3]),(edges[3],edges[-1]),(edges[-1],root)]:
                m.f.append((keel,b,a))
    return m.create(name,.138)

pine('Hemlock',9,8,.183,.245,(.052,.199,.104),.91)
pine('Nordmann',9,7,.217,.289,(.044,.144,.084),.67)
pine('BlueFir',10,7,.166,.208,(.062,.17,.155),.78)

def urn(name,fluted):
    m=Model()
    clay=(.69,.184,.078) if fluted else (.78,.358,.22)
    band=(.92,.52,.248)
    earth=(.068,.022,.021)
    profile=[(.003,.01),(.358,.01),(.415,.035),(.414,.078),(.382,.095),(.347,.142),
             (.376,.184),(.46,.238),(.521,.313),(.563,.431),(.568,.516),(.544,.607),
             (.489,.69),(.453,.736),(.453,.784),(.487,.795),(.499,.81),(.5,.856),
             (.478,.875),(.42,.875),(.396,.843),(.395,.81),(.364,.806),(.003,.817)]
    for j,(r,y) in enumerate(profile):
        color=earth if j>20 else band if j in (3,15,16,19) else clay
        ring=[]
        for i in range(64):
            a=tau*i/64
            d=(.017*sin(a*16) if fluted else .008*sin(a*32+pi/2)) if 7<=j<=11 else 0
            ring.append(m.v((r+d)*sin(a),y,(r+d)*cos(a),color,.92+4*d))
        if j:m.join(last,ring)
        last=ring
    for i in range(17):
        angle=i*2.39996
        u=i/16
        reach=.18+u**.69*rng.uniform(.91,1.12)
        height=1.89-.55*u+rng.uniform(-.16,.14)
        sag=.09+1.66*u**1.1
        color=rng.choice([(.039,.25,.102),(.094,.323,.126),(.12,.28,.054),(.047,.239,.151)])
        width=rng.uniform(.14,.223) if fluted else rng.uniform(.11,.179)
        curl=rng.uniform(-.35,.35)
        for k in range(27):
            t=k/26
            a=angle+curl*t
            x=.095+reach*(.32*t+.68*t*t)
            y=.801+height*(1.46*t-.46*t*t)-sag*(t**3.25)*.703
            tip=max(0,(t-.15)/.85)
            breadth=.009+width*max(0,sin(tip*pi))**.61
            row=[]
            for j in range(7):
                q=(j-3)/3
                nick=.52 if not fluted and abs(q)>.9 and (k+j//4)%4==2 and k>9 else 1
                side=breadth*q*nick
                sideY=abs(side)*(.24-.56*abs(q))+.17*side*sin(4*t+i)
                row.append(m.v(sin(a)*x+side*cos(a),y+sideY,cos(a)*x-side*sin(a),
                  color,(.62+.43*t)*(1.33 if j==3 else .96),((q+1)/2,t)))
            if k:m.join(prev,row,False)
            prev=row
    m.create(name,.49)

urn('Canna',True)
urn('Calathea',False)

def sculpture():
    # Build clay volumes around a seated figure, fuse the garment and
    # cascading slips into one continuous mass, then polish and retopologize.
    m=Model()
    def form(rows,n=24):
        for j,(x,y,z,rx,rz) in enumerate(rows):
            ring=[]
            for i in range(n):
                a=tau*i/n
                ring.append(m.v(x+rx*sin(a),y,z+rz*cos(a)))
            if j:m.join(prev,ring)
            else:m.f.append(tuple(reversed(ring)))
            prev=ring
        m.f.append(tuple(ring))
    def path(*points):
        for (x,y,z,r),(X,Y,Z,R) in zip(points,points[1:]):
            dist=Vector((X-x,Y-y,Z-z)).length
            steps=int(dist/(min(r,R)*.67))+1
            for j in range(steps+1):
                u=j/steps
                a=x+(X-x)*u
                b=y+(Y-y)*u
                c=z+(Z-z)*u
                s=r+(R-r)*u
                form([(a,b-cos(t*pi/10)*s,c,sin(t*pi/10)*s,sin(t*pi/10)*s) for t in range(11)],12)
    form([(0,1.97,0,1.18,1.18),(0,2.088,0,1.19,1.19),(0,2.142,0,1.08,1.08),
          (0,2.18,0,.87,.9),(-.03,2.22,0,.658,.71),(-.11,2.29,-.06,.48,.44)],64)
    for i,h in enumerate([1.54,.48,1.14,1.73,.8,.46,1.45,.96,1.35,.46,1.62,1.1,1.84]):
        a=tau*i/13+.083
        width=rng.uniform(.075,.149)
        rows=[]
        for t,r,size in [(0,1.075,.23),(.054,1.085,.84),(.2,1.09,.73),(.65,1.115,1),(.89,1.11,1.42),(.97,1.085,1.67),(1,1,.48)]:
            k=a+.116*cos(i+3*t)*(1-t)
            rows.append((r*sin(k),2.106-h*(1-t),r*cos(k),size*width,size*width))
        form(rows,18)
    # Contrapposto spine, elongated bowed head, tucked knees, bent arms.
    form([(-.18,2.13,-.09,.39,.45),(-.19,2.34,-.15,.435,.42),(-.26,2.58,-.16,.292,.315),
          (-.225,2.817,-.12,.337,.284),(-.164,3.019,-.034,.414,.243),
          (-.137,3.096,-.01,.359,.206),(-.097,3.154,.013,.126,.112),
          (-.051,3.37,.049,.11,.11)])
    form([(.037,3.21,.154,.07,.07),(.017,3.279,.127,.144,.148),
          (-.006,3.42,.09,.195,.211),(-.031,3.56,.076,.187,.209),
          (-.061,3.66,.054,.124,.14),(-.074,3.71,.045,.04,.043)])
    path((-.183,3.614,-.064,.119),(-.192,3.631,-.071,.11))
    path((-.124,2.336,.04,.25),(.294,2.87,.429,.186),(.499,2.254,.624,.131),(.69,2.15,.74,.1))
    path((-.366,2.37,.055,.224),(-.352,2.407,.584,.187),(-.131,2.31,.747,.155),(.35,2.196,.67,.092))
    path((-.474,3.001,-.034,.126),(-.637,2.59,.188,.098),(-.652,2.214,.472,.073),(-.67,2.16,.625,.065))
    path((.154,3.005,-.013,.11),(.415,2.756,.14,.088),(.31,3.011,.441,.067),(.16,2.983,.49,.055))
    ob=m.create('Bather',solid=True)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    ob.data.remesh_voxel_size=.021
    bpy.ops.object.voxel_remesh()
    for kind,props in [('SMOOTH',dict(iterations=12,factor=.76)),('DECIMATE',dict(ratio=.052))]:
        mod=ob.modifiers.new(kind,kind)
        for name,value in props.items():setattr(mod,name,value)
        bpy.ops.object.modifier_apply(modifier=mod.name)
    for face in ob.data.polygons:face.use_smooth=True

sculpture()
for ob in bpy.context.scene.objects:
    print(ob.name,len(ob.data.loop_triangles),'tris')
out=Path(__file__).resolve().parents[2]/'public/models/foliage.glb'
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_materials='NONE',
    export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,export_animations=False)
# Byte normals and pigment, short UVs, triangle strips: the same packing as the Crown kits.
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown_clay import pack
pack(out)
