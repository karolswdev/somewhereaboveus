"""Blender -b --factory-startup --python scripts/blender/vestments.py"""
from pathlib import Path
from math import sin, cos, pi, exp, sqrt, hypot, tanh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.gravity.z = -7.5
scene.render.fps = 30
garments = []
def fade(x, a, b):
    r = min(1, max(0, (x-a)/(b-a)))
    return r*r*(3-2*r)

def bell(x):
    return exp(-x*x)

class Pattern:
    def __init__(self):
        self.verts, self.quads, self.dye, self.pin = [], [], [], []

    def sweep(self, rows, n, cut):
        for i, row in enumerate(rows):
            k = len(self.verts)
            for j in range(n):
                x,y,z,dye,pin = cut(row, 2*pi*j/n-pi)
                self.verts.append((x,-z,y))
                self.dye.append(dye)
                self.pin.append(pin)
                if i:
                    a,b = k+j, k+(j+1)%n
                    self.quads.append((a-n,b-n,b,a))

    def sew(self, name, simulate=False):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts, [], self.quads)
        mesh.update()
        ob = bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(ob)
        garments.append((ob, self.dye))
        if simulate:
            group = ob.vertex_groups.new(name="Hanger")
            for j,weight in enumerate(self.pin):
                group.add([j],weight,'REPLACE')
            cloth = ob.modifiers.new("Gravity", 'CLOTH')
            s = cloth.settings
            s.quality, s.mass = 8, .26
            s.vertex_group_mass = group.name
            s.pin_stiffness = 12
            s.tension_stiffness, s.compression_stiffness = 48, 34
            s.shear_stiffness, s.bending_stiffness = 16, .6
            cloth.collision_settings.use_collision = False

def gown(i):
    seed = i*1.72
    pattern = Pattern()
    # Doubled edge, flared skirt, gathered waist, dropped shoulders, neckline.
    def bodice(y,a):
        top = fade(y,2.23,2.48)
        hem = 1-fade(y,0,.47)
        waist = bell((y-1.42)/.51)
        w = .434-.078*y-.067*waist+.142*fade(y,1.58,2.21)
        w += .039*sin(seed)*(1-y/2.5)
        w += (.113-w)*top
        d = .139-.022*y-.034*waist
        t = a+.06*sin(3*a+seed+y*.72)+.036*sin(y*3+a)+.045*y
        pleat = (1+cos(t*7+seed))*.5
        r = (.024*cos(4*t+seed)+.014*sin(3*a+y)+.034-.083*pleat**2)*(.95-.23*waist)*(1-top)
        r += .012*sin(24*y+sin(a*3)+seed)*waist
        x = (w+.61*r)*sin(a)+.019*sin(seed+y)*(1-top)
        z = (d+r)*cos(a)+.027*sin(a*2+seed+y)*(1-top)
        height = y+hem*(.025+.016*sin(t*4+seed)+.011*cos(t*7))
        height -= (.052*abs(sin(a))+.065*max(0,cos(a))**4)*fade(y,2.16,2.34)*(1-top)
        return x,height,z,1-.28*pleat**3*(1-top),fade(y,2.14,2.37)
    pattern.sweep([0,.021,.078,.19,.39,.62,.86,1.08,1.23,1.34,1.42,1.49,1.59,1.74,1.91,2.07,2.19,2.27,2.32,2.37,2.42,2.47,2.5],36,bodice)
    for side in (-1,1):
        def sleeve(u,a):
            q = seed+side*1.9
            elbow = bell((u-.39)/.16)
            cuff = 1-fade(u,0,.19)
            width = (.092+.017*sin(q)+.025*u+.036*cuff)*(1-.83*fade(u,.89,1))
            ripple = sin(37*u+sin(a)*2+q)
            fold = .021*cos(4*a+q+u*1.91)+.021*ripple*(elbow+.53*cuff)
            x = side*(.405+.047*sin(pi*u)-.122*u*u+.034*cos(q+u)+.041*cuff*sin(seed))+(width+fold)*sin(a)
            y = 2.37-(1-u)*(1.02+.18*sin(seed))+.037*sin(a+q)*cuff+.021*sin(a*2+q)*elbow
            z = .042*sin(q+u*3)+(.83*width+fold)*cos(a)+.045*(1-u)*cos(seed)
            return x,y,z,(.92+.08*ripple)*(.99-.22*bell((u-.041)/.011)),fade(u,.76,.98)
        pattern.sweep([0,.017,.041,.093,.19,.26,.32,.38,.43,.48,.55,.65,.76,.84,.91,.96,1],14,sleeve)
    pattern.sew('Gown'+str(i),True)

def robe(name,seed,train):
    pattern = Pattern()
    profile = [(0,.383,.318),(.015,.38,.315),(.044,.358,.305),(.081,.35,.30),(.142,.33,.29),
        (.22,.32,.281),(.33,.309,.268),(.47,.295,.25),(.63,.289,.24),(.81,.284,.232),
        (.97,.276,.218),(1.095,.27,.206),(1.17,.264,.198),(1.22,.261,.195),(1.26,.256,.193),
        (1.3,.25,.19),(1.34,.235,.185),(1.375,.21,.182),(1.41,.178,.177),(1.443,.159,.165),
        (1.478,.15,.159),(1.51,.145,.158),(1.54,.145,.157),(1.58,.144,.158),(1.63,.143,.162),
        (1.68,.143,.161),(1.72,.14,.155),(1.748,.135,.149),(1.77,.127,.144),(1.79,.116,.131),
        (1.81,.101,.116),(1.828,.077,.09),(1.84,.045,.053),(1.847,.001,.001)]
    def cut(row,a):
        y,w,d = row
        head = fade(y,1.347,1.565)
        skirt = 1-fade(y,1.18,1.46)
        rear = (.5-.5*cos(a))
        run = train*rear**3*exp(-y*10.4)
        t = a+.096*sin(3*a+seed+y*.64)+.087*y+.036*sin(a*2+3.8*y+seed)
        crease = (.5+.5*cos(9*t+seed+.52*sin(y*2+a)))**2.25
        r = (.026*cos(4*t+seed)+.013*sin(3*a-1.42*y)+.029-.091*crease)*skirt*(1.17-.26*y)
        r += .039*bell((abs(a)-1.04-.14*y)/.24)*bell((y-.98-.065*sin(a))/.37)
        # Bias-cut folds crossing the yoke and doubling back under the chin.
        tuck = y-(1.26-.12*rear+.08*cos(2*a+.48)+.026*sin(3*a+seed))
        r += .026*bell(tuck/.07)-.012*bell((tuck+.065)/.031)
        r += .013*sin(y*39+cos(a*3)*2.1+sin(a))*bell((y-1.425)/.116)
        x = (w+r+run*.33)*sin(a)+.014*sin(y*4.2+seed)*(1-head)
        z = (d+r)*cos(a)-run-.028*skirt+.044*head
        height = y+(.013+.011*sin(4*t+seed))*exp(-y*10)+.014*sin(a)*bell((y-1.22)/.26)
        return x,height,z,(.98-.31*skirt*crease),1
    pattern.sweep(profile,48,cut)
    # Replace the front panel between the yoke and crown. Its perimeter
    # supplies a single closed 72-stitch ring, matched stitch-for-stitch
    # through the turnover, lining and all the way to the back of the hood.
    l,r,b,t = 14,34,16,32
    pattern.quads = [q for q in pattern.quads if not (b<=q[0]//48<t and l<=q[0]%48<r)]
    rim = ([48*b+j for j in range(l,r)] + [48*i+r for i in range(b,t)] +
           [48*t+j for j in range(r,l,-1)] + [48*i+l for i in range(t,b,-1)])
    N = len(rim)
    # radius from the opening, depth, shading, blend with the perimeter
    for radius,z,shade,weight in [
        (.036,.141,.96,.49),(.031,.158,.97,.15),(.024,.179,1,0),
        (.017,.193,1,0),(.010,.199,1,0),(.004,.198,.99,0),
        (0,.193,.91,0),(-.002,.185,.71,0),(-.003,.17,.29,0),
        (-.004,.148,.038,0),(-.001,.117,.002,0),(-.003,.088,0,0),
        (-.014,.077,0,0),(-.03,.076,0,0)]:
        row=[]
        for j in range(N):
            a=2*pi*(j-10)/N
            u,v=sin(a),-cos(a)
            ripple=.0017*sin(4*a+seed)+.0015*sin(6*a+.5)
            shape=fade(z,.077,.164)
            x=u*(.091+radius+.006*v-.011*min(v,0)**2+ripple)
            y=1.614+v*(.149+radius+ripple)+.004*sin(2*a+seed)
            depth=z+shape*(.018*v+.024*v*v+.006*sin(3*a+seed)+.005*cos(5*a))
            p=Vector((x,-depth,y)).lerp(Vector(pattern.verts[rim[j]]),weight)
            row.append(len(pattern.verts))
            pattern.verts.append(tuple(p))
            pattern.dye.append(shade)
        for j in range(N):
            pattern.quads.append((rim[j-1],rim[j],row[j],row[j-1]))
        rim=row
    pole=len(pattern.verts)
    pattern.verts.append((0,-.076,1.614))
    pattern.dye.append(0)
    pattern.quads.extend((rim[j-1],rim[j],pole) for j in range(N))

    used = sorted(set(k for q in pattern.quads for k in q))
    index = {k:i for i,k in enumerate(used)}
    pattern.verts=[pattern.verts[i] for i in used]
    pattern.dye=[pattern.dye[i] for i in used]
    pattern.quads=[tuple(index[i] for i in q) for q in pattern.quads]
    pattern.sew(name)

def stride(ob):
    ob.shape_key_add(name="Rest")
    for frame in range(6):
        key = ob.shape_key_add(name='Stride'+str(frame), from_mix=False)
        p = frame*pi/3
        for v, rest in zip(key.data,ob.data.vertices):
            x,nz,y = rest.co
            z = -nz
            shin = 1-fade(y,.43,1.08)
            hem = exp(-y*5)
            side = tanh(x*10)
            front = fade(z,-.14,.15)
            wave = sin(p-.59*hem)
            step = wave*side
            leg = bell((abs(x)-.152)/.121)
            knee = leg*bell((y-.475)/.245)*front
            z += shin*(.164*step*(.54+.46*leg)+.044*abs(step)*front)
            z += .095*knee*max(0,sin(p+.48)*side)
            z -= hem*(1-front)*(.076+.052*cos(2*p+x*10)+.056*sin(p-1.3)*side)
            x += .04*hem*sin(p-1.14+z*4)+.022*shin*sin(p+y*2.7+x*9)
            y += hem*(.019+.061*max(0,side*cos(p-.26))*front+.012*cos(x*19+p))
            # The yoke counters the leading knee, the hood follows slightly
            # later. Keep the weight transfer above the grounded hem.
            shoulder = fade(y,.7,1.31)
            hood = fade(y,1.38,1.61)
            twist = -shoulder*(.123*sin(p-.32)-.08*hood*sin(p-.54))
            x,z = x*cos(twist)-z*sin(twist), z*cos(twist)+x*sin(twist)
            x += .031*shoulder*cos(p-.27)
            z += .014*hood*sin(2*p-.48)
            y += shoulder*(.012*(1+cos(2*p))+.036*x*cos(p))
            assert abs(z+nz) < .36 and abs(y-rest.co.z) < .11
            v.co = x,-z,y

def bake(ob,dye):
    if ob.modifiers:
        dg = bpy.context.evaluated_depsgraph_get()
        posed = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
        # Blend with the pattern to keep the narrow open cuffs and hem allowances.
        for v,o in zip(posed.vertices,ob.data.vertices):
            v.co = v.co.lerp(o.co,.25)
        ob.modifiers.clear()
        ob.data = posed
    mesh = ob.data
    for face in mesh.polygons:
        face.use_smooth = True
    mesh.update()
    tree = BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
    color = mesh.color_attributes.new(name="Crease",type="BYTE_COLOR",domain="POINT")
    for v in mesh.vertices:
        normal = v.normal
        axis = normal.orthogonal().normalized()
        cross = normal.cross(axis)
        start = v.co+normal*.002
        occlusion = 0
        for k in range(32):
            r = sqrt((k+.5)/32)
            a = k*2.399963
            ray = normal*sqrt(1-r*r)+r*(axis*cos(a)+cross*sin(a))
            distance = tree.ray_cast(start,ray,.22)[3]
            if distance is not None:
                occlusion += 1-distance/.22
        lum = dye[v.index]*(1-.87*occlusion/32)**1.62
        color.data[v.index].color = (lum,lum,lum,1)
    if ob.name in ('Stride','Train'):
        stride(ob)
    print(ob.name,len(mesh.vertices),len(mesh.loop_triangles),ob.dimensions[:])

if __name__ == '__main__':
    for i in range(5):
        gown(i)
    for f in range(1,19):
        scene.frame_set(f)
    robe('Vigil',.5,.28)
    robe('Train',2.1,.71)
    robe('Stride',4.28,.116)
    for ob,dye in garments:
        bake(ob,dye)
    out = Path(__file__).resolve().parents[2]/'public/models/vestments.glb'
    bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_materials='NONE',
        export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
        export_morph=True, export_morph_normal=False,export_animations=False)
