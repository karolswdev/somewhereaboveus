"""Portable sculptures for the Hall. Export via scripts/blender/emerge.py.

Units are metres in the finished room. Relief, fold occlusion and contact
darkening are baked into the Pigment point layer, leaving runtime light free
to turn from blue moonlight into gold as one ascends.
"""
from math import sin, cos, exp, tau, pi, sqrt
from functools import lru_cache
import bpy
from mathutils import Vector


def bell(t):
    return exp(-t*t)


@lru_cache(None)
def dye(code):
    return Vector(tuple((u/255.)**2.2 for u in bytes.fromhex(code)))


class Clay:
    def __init__(self):
        self.v, self.f, self.c = [], [], []

    def surface(self, rows, n, sample, loop=True, reverse=False):
        for i, t in enumerate(rows):
            k = len(self.v)
            width = n if loop else n+1
            for j in range(width):
                x, y, z, c = sample(t, (tau if loop else 1.)*j/n)
                self.v.append((x, -z, y))
                self.c.append(c)
                if i and j < n:
                    a, b = k+j, k+(j+1) % width
                    q = (a-width, b-width, b, a)
                    self.f.append(q[::-1] if reverse else q)

    def spin(self, rows, n=24):
        def sample(row, a):
            y, w, d, x, z, c = row
            return x+w*sin(a), y, z+d*cos(a), c
        self.surface(rows, n, sample)

    def bead(self, x, y, z, rx, ry, rz, color, m=10, n=16):
        self.spin([(y+ry*sin(t), rx*cos(t), rz*cos(t), x, z, color*(.85+.15*sin(t)))
                   for t in ((i/m-.5)*3.135 for i in range(m+1))], n)

    def limb(self, path, color, n=12, basis=(1, 0, 0)):
        rows = []
        p = [Vector(q[:3]) for q in path]
        axis = Vector(basis)
        for i, point in enumerate(p):
            length = (p[min(len(path)-1, i+1)]-p[max(i-1, 0)]).normalized()
            a = length.cross(axis).normalized()
            axis = a.cross(length).normalized()
            rows.append((point, axis.copy(), a, path[i][3], path[i][4]))
        def section(row, theta):
            origin, u, v, r, occlusion = row
            q = origin + r*(cos(theta)*u+sin(theta)*v)
            return *q, color*occlusion
        self.surface(rows, n, section)

    def finish(self, name):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.v, [], self.f)
        mesh.update()
        for p in mesh.polygons:
            p.use_smooth = True
        colors = mesh.color_attributes.new(name='Pigment', type='BYTE_COLOR', domain='POINT')
        for i, c in enumerate(self.c):
            colors.data[i].color = (*c, 1)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        return obj


def oracle():
    """An egg-shaped porcelain shell. The bridge flows out of both brows."""
    m = Clay()
    ivory = dye('f6fcad')
    ink, iris = dye('281321'), dye('100d22')
    def glaze(h, u):
        a = (u-.5)*3.62
        x = .174*cos(h)*sin(a)*(1+.13*sin(h))
        y = .235*sin(h)
        front = max(0., cos(a))
        z = .127*cos(h)*cos(a)
        # Sculpt symmetrically in face space rather than UV space.
        eye = bell((abs(x)-.073)/.051)*bell((y-.036)/.041)
        nose = bell(x/(.018+.016*bell((y+.049)/.031)))*bell((y+.021)/.089)
        brow = bell((y-.079-.27*abs(x))/.066)
        lip = bell((y+.107)/.019)*bell(x/.04)
        z += front*(.055*nose+.013*brow-.019*eye+.003*lip
                    +.009*bell((y+.158)/.033)+.013*bell((y+.02)/.053)*bell((abs(x)-.089)/.047))
        ao = .89-.56*eye-.16*lip-.3*bell((y+.061)/.014)*bell(x/.043)
        return x, y, z, ivory*(ao*(.42+.58*front))
    m.surface([(i/50-.5)*3.138 for i in range(51)], 58, glaze, False)
    for s in (-1, 1):
        m.bead(.071*s,.033,.104,.052,.044,.024,ink,12,24)
        m.bead(.069*s,.03,.125,.018,.012,.008,dye('c0d0e6'),8,14)
        m.bead(.068*s,.031,.132,.011,.012,.005,iris,8,14)
        m.bead(.068*s-.004,.036,.137,.0036,.0036,.002,dye('ffffff'),6,8)
        m.bead(s*.012,-.057,.160,.006,.003,.002,ink,6,8)
        m.limb([(s*.001,-.102,.129,.005,1),(s*.009,-.098,.13,.006,1),
                (s*.022,-.104,.129,.005,1),(s*.04,-.11,.12,.001,.7)],dye('6e1526'),8,(0,1,0))
    m.bead(0,-.112,.124,.034,.011,.009,ink)
    m.bead(0,-.121,.12,.03,.006,.008,dye('b43743'))
    m.finish('Oracle')


def celebrant():
    c = Clay()
    tangerine, amber = dye('ff5834'), dye('ffae49')
    jet, clay = dye('23112e'), dye('8e2141')
    # Crown with a high turned edge and a narrow, sail-like vermilion fin.
    c.spin([(h, r, r*.94, 0, -.048, amber*f) for h,r,f in (
        (1.81,.06,.36),(1.835,.228,.5),(1.906,.383,.63),(2.01,.514,.73),
        (2.083,.544,.94),(2.176,.517,1),(2.256,.437,.98),(2.317,.277,.87),
        (2.341,.095,.64),(2.344,.001,.45))], 56)
    c.spin([(h,w,d,0,z,tangerine*a) for h,w,d,z,a in (
        (1.822,.048,.024,.115,.45),(1.876,.082,.08,.226,.62),
        (2.01,.139,.129,.333,.77),(2.115,.172,.165,.326,1),
        (2.293,.162,.213,.194,1),(2.52,.118,.163,.086,1),
        (2.831,.057,.085,.014,1),(3.126,.005,.006,-.039,.96))],36)
    # Stretch the band between the crown and neck.
    c.v=[(x,z,y+.102) for x,z,y in c.v]
    c.bead(0,1.756,-.027,.201,.276,.212,jet,18,32)
    c.spin([(h,w,d,0,-.046,tangerine*f) for h,w,d,f in (
        (0,.39,.35,.32),(.6,.311,.257,.68),(.838,.263,.236,.74),
        (1.025,.299,.202,.77),(1.284,.387,.229,1),(1.361,.408,.206,1),
        (1.398,.25,.183,.82),(1.426,.163,.14,.53),(1.452,.157,.146,.58),(1.463,.153,.142,.54),(1.474,.158,.146,.63),(1.488,.153,.145,.42),(1.502,.158,.146,.66),(1.543,.146,.143,.57),(1.561,.143,.138,.42),(1.604,.131,.126,.39))],32)
    def breast(t, u):
        x = (u-.5)*(.012+.746*t**.69)
        y = .934+.454*t+.049*(1.-abs(2*u-1))*t*t*t
        z = .192+.022*t-.87*x*x-.091*t**8*bell(x/.143)
        return x,y,z,amber*(.77+.22*t-.19*bell((u-.5)/.025))
    c.surface([i/8 for i in range(9)],32,breast,False)
    for s in (-1,1):
        c.spin([(y,w,d,x*s,z,tangerine*a) for x,y,z,w,d,a in (
            (.443,.974,.009,.121,.133,.62),(.443,.998,.008,.125,.136,.91),
            (.409,1.34,-.03,.095,.089,1),(.424,1.387,-.04,.073,.065,1),(.438,1.431,-.048,.033,.032,1),
            (.447,1.438,-.04,.002,.003,.91))],16)
        c.limb([(.442*s,1.08,-.013,.09,.43),(.454*s,.969,.039,.096,.8),
                (.453*s,.909,.15,.076,.95),(.405*s,.914,.264,.07,.87),
                (.278*s,.968,.37,.056,.78)],jet)
    c.finish('Diadem')


def witness():
    body, visor = Clay(), Clay()
    white, coal = dye('ffffff'), dye('23152c')
    def gown(y,a):
        f = .016*cos(12*a+y)+.008*sin(19*a+.2*y)
        r = .344-.069*bell((y-.96)/.25)+.051*bell((y-1.225)/.12)-.216*bell((y-1.46)/.146)
        return (r+f)*sin(a),y,(.234+f-.107*bell((y-1.47)/.143))*cos(a)-.068,white*((.73+f*7)*(.51+.4*y))
    body.surface([i*.067 for i in range(20)]+[1.316,1.356,1.38,1.4,1.455],44,gown)
    def wrapped(t,a):
        x=.211*sin(a)*cos(t)*(1.+.135*sin(t))
        y=1.647+.302*sin(t)
        z=-.051+.241*cos(a)*cos(t)
        front=max(0.,cos(a))
        nm=bell(x/.031)*bell((y-1.617)/.065)
        seam=bell((y-1.491+.18*x)/.019)
        ripple=bell((y-1.424+.19*x)/.015)
        return x, y, z+front*(.049*nm+.017*seam-.012*ripple),white*(.81-.19*ripple+.12*seam-.16*nm)
    body.surface([(i/22-.5)*3.13 for i in range(23)],40,wrapped)
    body.spin([(h,r,r,0,-.051,white*ao) for h,r,ao in (
        (1.322,.239,.65),(1.389,.189,.8),(1.414,.205,.7),
        (1.433,.197,.54),(1.464,.191,.54),(1.488,.148,.41))])
    for s in (-1,1):
        body.limb([(.152*s,1.286,-.084,.092,.7),(.315*s,1.229,-.049,.135,.91),
                   (.392*s,1.066,.015,.118,.7),(.413*s,.967,.153,.102,.75),
                   (.397*s,.982,.258,.099,.89),(.367*s,1.032,.406,.072,.63)],white,14)
    # One curved, polished piece of dark porcelain follows the hood from
    # cheek to cheek and rises at the bridge of the covered nose.
    def lens(t,u):
        x=(u-.5)*.371
        radius=sqrt(max(.0,1-(x/.186)**2))
        middle=1.675+.021*bell(x/.051)-.014*bell((abs(x)-.104)/.05)
        height=radius*(.067+.028*bell((abs(x)-.118)/.051)-.038*bell(x/.034))
        y=middle+t*height
        arc=max(0.,1-(x/.211)**2-((y-1.647)/.302)**2)
        nose=.047*bell(x/.031)*bell((y-1.617)/.065)
        z=-.051+.241*sqrt(arc)+nose+.013
        z+=.028*(1.-t*t)*bell((abs(x)-.093)/.079)
        return x,y,z,coal*(.76+.24*t)
    visor.surface([i/6-1 for i in range(13)],34,lens,False)
    for s in (-1,1):
        x,y,z,c=lens(.38,.5+(s*.089-.011)/.371)
        visor.bead(x,y,z+.003,.009,.009,.005,dye('fff9da'),6,10)
    # A hand wraps around the carved rail with four individually tapered digits.
    body.v=[(x,z,y+max(0.,y-1.03)*.167) for x,z,y in body.v]
    visor.v=[(x,z,y+max(0.,y-1.03)*.167) for x,z,y in visor.v]
    body.finish('Witness')
    visor.finish('Nocturne')
    hand=Clay()
    for s in (-1,1):
        hand.bead(.363*s,1.028,.432,.088,.048,.095,white)
        for j in range(4):
            x=s*(.297+j*.042)
            hand.limb([(x,1.044,.44,.021,.52),(x,1.039,.504,.021,.82),
                       (x+s*.008,1.009,.533,.019,1),(x+s*.011,.929+.008*j,.559,.017,.79),
                       (x+s*.012,.917+.008*j,.555,.008,.58)],white,8)
        hand.limb([(.313*s,1.049,.385,.026,.72),(.282*s,1.033,.428,.02,.78),
                   (.273*s,1.018,.456,.013,.93)],white,8)
    hand.finish('Fingertips')


def drapery():
    c = Clay()
    def velvet(t,u):
        # A pair of returning waves pinches the dark valley under each pleat.
        a = tau*(7*u+.072*sin(12*u+2*t)+.104*(1-t)**3*sin(24*u))
        x = (u-.5)*(3+.183*(1-t)**5)-.036*sin(a)
        f = bell(t/.086)
        y = t*10+.082*f*cos(.5*a)
        z = (.148+.09*f)*cos(a)+.045*cos(2*a)+.045*sin(11*u-2*t)+.13*f
        cavity = .418+.482*(1+cos(a))*.5+.087*cos(2*a)
        hem = 1-.31*bell((y-.153)/.032)-.53*bell(y/.081)-.35*bell((10-y)/.28)
        return x,y,z,dye('ffffff')*(hem*cavity)
    c.surface([0,.006,.012,.015,.02,.04,.063,.1,.18,.3,.44,.61,.8,.936,.975,1],98,velvet,False)
    c.finish('Velour')
    c=Clay()
    walnut=dye('ac7163')
    profile=[(0,.14,.55),(.072,.14,.83),(.081,.107,.52),(.104,.122,.8),
             (.135,.119,.85),(.234,.068,.93),(.365,.059,.84),(.482,.071,.73),
             (.572,.107,.7),(.622,.116,.71),(.651,.11,.59),(.666,.095,.47),
             (.689,.127,.68),(.711,.123,.59),(.729,.083,.38),(.773,.126,.56),(.852,.132,.32)]
    c.spin([(h,r,r,0,0,walnut*f) for h,r,f in profile],22)
    c.finish('Spindle')


def build():
    oracle()
    celebrant()
    witness()
    drapery()
