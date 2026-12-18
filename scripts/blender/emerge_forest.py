"""Stone, opaline lenses and the forest pilot. Invoked by emerge.py.
Sections use metres with +Z toward the visitor, +Y vertical at runtime.
"""
import bpy
from math import sin, cos, pi, tau, sqrt
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def rgb(text):
    return Vector(tuple((u/255)**2.2 for u in bytes.fromhex(text)))


class Casting:
    def __init__(self):
        self.p, self.c, self.f = [], [], []

    def join(self, first, last, flip=False):
        for i in range(len(first)):
            corners = (first[i-1], first[i], last[i], last[i-1])
            self.f.append(corners[::-1] if flip else corners)

    def spin(self, pigment, section, offset=(0,0,0), n=56, flute=0, axes=(1,1,1)):
        color = rgb(pigment)
        prev = []
        for row in section:
            r, y = row[0:2]
            strength = row[2] if len(row)>2 else 1
            ids = []
            for j in range(n):
                t = j*tau/n
                k = (.5+.5*cos(flute*t))**2 if flute else 0
                x, z = (1-k*.023)*r*sin(t), (1-k*.023)*r*cos(t)
                ids.append(len(self.p))
                self.p.append((x*axes[0]+offset[0], -z*axes[2]-offset[2], y*axes[1]+offset[1]))
                self.c.append(color*(strength*(1-.18*k)))
            if prev:
                self.join(prev,ids)
            prev = ids

    def oval(self,pigment,offset,axes,n=24,m=10):
        self.spin(pigment,[(cos(a*pi/m),sin(a*pi/m)) for a in range(-m//2,m//2+1)],offset,n,axes=axes)

    def bake(self,name,reach=.6):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.p,[],self.f)
        mesh.update()
        for f in mesh.polygons:
            f.use_smooth=True
        ob=bpy.data.objects.new(name,mesh)
        bpy.context.scene.collection.objects.link(ob)
        tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
        c=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
        count=14
        for v in mesh.vertices:
            normal=v.normal
            axis=normal.orthogonal().normalized()
            cross=normal.cross(axis)
            start=v.co+normal*.002
            ao=0
            for i in range(count):
                u=(i+.5)/count
                a=i*2.399963
                direction=normal*sqrt(1-u)+sqrt(u)*(axis*cos(a)+cross*sin(a))
                d=tree.ray_cast(start,direction,reach)[3]
                if d is not None:ao+=1-d/reach
            gain=(1-.81*ao/count)**1.31
            c.data[v.index].color=(*[min(1,x*gain) for x in self.c[v.index]],1)
        return ob


def sanctuary():
    concrete = Casting()
    ivory='c5b9ab'
    # The soffit is pierced by two rings of lantern wells. Each angular
    # bay returns into the recess with a softly rolled edge.
    outer=10.4
    h=7.92
    concrete.spin(ivory,[(outer-.06,h,.48),(outer-.018,h+.009,.7),(outer,h+.05),
        (outer,h+1.24),(outer-.024,h+1.272),(outer-.06,h+1.28),
        (outer-.12,h+1.28),(9.82,h+1.21,.68),(.001,h+1.21,.6)],n=144)
    concrete.spin('b6aba0',[(.001,h,.4),(3.8,h,.42),(3.8,h+.1,.33)],n=72)
    for count,r0,r1,rc,iris in [(12,6.6,outer-.055,8.56,.94),(6,3.8,6.6,5.04,.775)]:
        for i in range(count):
            angle=(i+.5)*tau/count
            cc,ss=cos(angle),sin(angle)
            def point(u,v,y,k):
                concrete.p.append((u*cc+v*ss,-v*cc+u*ss,h+y))
                concrete.c.append(rgb(ivory)*k)
                return len(concrete.p)-1
            boundary=[]
            # Polar quadrilateral from the inner arc out to the fascia.
            for j in range(12):
                a=(j/6-1)*pi/count
                boundary.append((r0*sin(a),r0*cos(a)))
            for j in range(8):
                r=r0+(r1-r0)*j/8
                boundary.append((r*sin(pi/count),r*cos(pi/count)))
            for j in range(12):
                a=(1-j/6)*pi/count
                boundary.append((r1*sin(a),r1*cos(a)))
            for j in range(8):
                r=r1+(r0-r1)*j/8
                boundary.append((-r*sin(pi/count),r*cos(pi/count)))
            prev=[point(x,z,0,.38) for x,z in boundary]
            for f,y,g in [(1.13,0,.51),(1.04,0,.62),(1.009,.013,.78),(1,.042,.82),
                          (1,.156,.53),(.976,.19,.4),(.85,.205,.44),(.001,.205,.4)]:
                ids=[]
                for j in range(40):
                    a=tau*(j-6)/40
                    ids.append(point(iris*f*sin(a),rc-iris*f*cos(a),y,g))
                concrete.join(prev,ids)
                prev=ids
    # Deep-ribbed inner vestibule. The door's subtractive arch in the
    # runtime material clips a threshold into the front face.
    concrete.spin(ivory,[(4.12,-.22,.45),(4,.043,.6),(3.88,.17,.85),(3.81,.38),
        (3.77,.67),(3.76,6.71,.82),(3.79,7.36,.71),(3.92,7.78,.6),(4.1,7.96,.6)],n=240,flute=48)
    concrete.bake('SanctumCanopy',1.25)
    shaft=Casting()
    shaft.spin('d1c7bb',[(.726,-.13,.45),(.698,.01,.62),(.66,.079,.81),(.649,.19),
        (.617,1.42),(.58,6.97),(.585,7.55,.91),(.62,7.81,.7),(.72,7.98,.65)],n=80,flute=16)
    shaft.bake('SanctumColumn',.52)


def arcade():
    m=Casting()
    m.spin('c5c6b0',[(1.34,-.38,.43),(1.23,.08,.72),(1.17,.23),(1.16,4.87),
        (1.14,5.71,.81),(1.23,6,.64),(1.42,6.13,.45),(1.68,6.21,.38),
        (4.32,6.21,.38),(4.46,6.22,.49),(4.5,6.25,.84),(4.5,7.53),
        (4.48,7.58),(4.41,7.59),(1.48,7.59,.66),(.001,7.59,.58)],n=108)
    m.spin('505287',[(2.01*cos(i*pi/40),7.51+2.55*sin(i*pi/40)) for i in range(21)],n=56)
    m.bake('SanctumPortico',.78)
    m=Casting()
    m.spin('ff865d',[(.001,-.51),(.24,-.476),(.405,-.414),(.55,-.326),(.64,-.206),
        (.675,-.128),(.674,-.081),(.6,.063)],n=40)
    m.bake('PorticoOpal',.12)
    m=Casting()
    for r,y in [(.69,-.177),(.471,-.38)]:
        m.spin('3e3033',[(r-.085,y-.058),(r-.018,y-.057),(r,y-.041),(r,y+.037),(r-.018,y+.052),(r-.059,y+.056)],n=40)
    m.bake('PorticoSetting',.08)


def flyer():
    m=Casting()
    # Broad lacquered saucer, returning into a sculpted enamel underside.
    m.spin('ee5828',[(.001,-.102,.53),(1.92,-.13,.69),(2.046,-.104,.87),
        (2.128,-.06),(2.154,-.018),(2.148,.021),(2.106,.054),(1.93,.074),
        (1.671,.08),(1.24,.116),(.98,.177),(.903,.228),(.86,.29),(.76,.313),(.001,.326)],n=84)
    m.spin('393050',[(.001,-.64,.52),(.495,-.596),(.697,-.55),(.864,-.448),
        (1.106,-.386),(1.141,-.337),(1.18,-.226),(1.979,-.168),(2.11,-.101),
        (2.13,-.071),(2.102,-.043)],n=72)
    m.spin('825035',[(.296,-.633),(.514,-.61),(.595,-.585),(.595,-.556),(.47,-.543)],n=40)
    m.spin('15172c',[(.631,.273),(.67,.296),(.673,.346),(.608,.387),(.43,.384),(.001,.37)],n=48)
    m.spin('283355',[(.508*cos(i*pi/32),.326+.347*sin(i*pi/32)) for i in range(17)],(0,0,.23),n=44)
    for s in (-1,1):
        m.oval('252031',(.907*s,.155,-.07),(.13,.21,.76),20,10)
        m.oval('362430',(1.06*s,-.245,-.03),(.198,.215,.61),20,10)
        m.oval('aa6243',(1.058*s,-.197,.34),(.21,.149,.124),20,10)
        m.oval('161425',(1.058*s,-.195,.399),(.17,.126,.118),20,10)
        m.oval('d69746',(.72*s,.18,.52),(.049,.024,.044),12,6)
    # The little masked pilot peers over the fairing.
    m.spin('9f3921',[(.29,.334),(.365,.488),(.34,.634),(.286,.74),(.143,.807),(.089,.83)],(0,0,-.183),n=32,flute=6)
    m.oval('271631',(0,.82,-.149),(.118,.12,.104))
    m.oval('ffc64c',(0,.984,-.176),(.187,.201,.18))
    m.oval('271729',(0,.951,-.043),(.141,.08,.052))
    for s in (-1,1):
        m.oval('e8b052',(.117*s,.952,-.002),(.016,.017,.007),12,6)
    m.bake('ForestCraft',.34)


def seated():
    # The solitary robed sentinel rests with both hands folded, as seen
    # through the violet stone niche. His mask is shared with the gallery.
    m=Casting()
    clay='cf5635'
    m.spin(clay,[(.42,.665),(.455,.734),(.344,.966),(.348,1.38),(.404,1.51),
        (.36,1.604),(.198,1.68),(.124,1.71)],(0,0,0),64,16,(1,1,.785))
    for s in (-1,1):
        m.oval(clay,(s*.191,.842,.244),(.181,.166,.448))
        m.spin(clay,[(.108,.033),(.115,.12),(.127,.312),(.155,.68),(.166,.82),
            (.14,.908),(.075,.945),(.001,.951)],(.188*s,0,.573),32,9)
        m.oval('7e3c2b',(s*.187,.067,.655),(.108,.083,.162))
        m.oval(clay,(s*.381,1.324,.05),(.145,.294,.202))
        m.oval(clay,(s*.298,1.126,.236),(.234,.119,.201))
        m.oval('c78564',(s*.081,1.12+s*.032,.381),(.153,.061,.084))
        for i in range(4):
            m.oval('d69164',(s*.055,1.084+s*.032+i*.021,.454),(.067,.014,.024),12,6)
    m.spin('311e24',[(.075,1.52),(.129,1.628),(.159,1.735),(.16,1.988),(.021,2.053)],n=40)
    m.spin('78869d',[(.197,1.933),(.217,1.936),(.222,1.971),(.205,1.98),
        (.183,2.069),(.103,2.146),(.041,2.168),(.014,2.299),(.002,2.365)],n=42)
    m.bake('NicheKeeper',.28)


def build():
    sanctuary()
    arcade()
    flyer()
    seated()
