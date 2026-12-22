from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

BUDGET=28000
VIEW=(.32,.36,1)
LENS=37

def build(L):
    P,T,C,R,U,H=L.plain,L.texture,L.cyl,L.rod,L.tube,L.lathe
    def B(m,x,y,z,w,h,d,b=.002,**kw):
        return L.box(m,x,y,z,w,h,d,bevel=b,**kw)
    def cc(key):
        path=glob.glob(os.path.join(L.ROOT,'cc0',key,'*.glb'))[0]
        return L.glb(path,credit=key)
    def fit(o,x,y,z,w=None,h=None,d=None,yaw=0,pitch=0,roll=0):
        L.place(o,yaw=yaw,pitch=pitch,roll=roll)
        parts=list(L.parts(o).values()) or [o]
        a,b=L.bounds(parts)
        size=b-a
        scales=[t/s if t else None for t,s in zip((w,h,d),size)]
        k=next(t for t in scales if t)
        scale=[v or k for v in scales]
        if max(scale)-min(scale)>1e-6:
            o=L.group('fit',o)
        o.scale=(scale[0],scale[2],scale[1])
        a,b=L.bounds(parts)
        o.location+=L.v3(x-(a.x+b.x)/2,y-a.y,z-(a.z+b.z)/2)
        return o
    def dec(root,n):
        for o in L.parts(root).values():
            tris=sum(len(f.vertices)-2 for f in o.data.polygons)
            if tris<=n: continue
            bpy.context.view_layer.objects.active=o
            mod=o.modifiers.new('reduce','DECIMATE');mod.ratio=n/tris
            bpy.ops.object.modifier_apply(modifier=mod.name)
        return root
    def frame():
        return set(bpy.context.scene.objects)
    def move(before,*args,**kw):
        return L.place(L.group('assembly',*[o for o in frame()-before if not o.parent]),*args,**kw)
    def grid(m,n,k,fn,thick=0):
        bm=bmesh.new()
        rows=[[bm.verts.new(L.v3(*fn(i/n,j/k))) for i in range(n+1)] for j in range(k+1)]
        for a,b in zip(rows,rows[1:]):
            for i in range(n): bm.faces.new([a[i],a[i+1],b[i+1],b[i]])
        o=L._finish(L._mesh('cloth',bm,m,True))
        if thick:
            mod=o.modifiers.new('hem','SOLIDIFY');mod.thickness=thick
        return o
    steel=P('nickel',(.52,.54,.56),.27,.91)
    iron=P('powder coat',(.033,.048,.045),.38,.55)
    black=P('rubber',(.012,.014,.017),.58)
    ivory=P('ivory enamel',(.85,.82,.72),.27)
    brass=P('brass',(.71,.43,.13),.26,.89)
    paper=P('paper',(.87,.83,.72),.86)
    S=(-1,1)
    # Keep portrait objects within the 4:3 preview without changing the export.
    def preview(sc,*_):
        if sc.camera: sc.camera.data.lens=globals().get('LENS',34)
    bpy.app.handlers.render_init.append(preview)
    car=cc('family-car')
    bpy.context.view_layer.update()
    glass=P('smoked laminated glass',(.22,.33,.36),.12,.22,.21)
    for o in list(L.parts(car).values()):
        # Bake inherited pivots and glTF quantization before cutting.
        M=o.matrix_world.copy()
        o.parent=car
        o.matrix_world=M
        if o.data.users>1:o.data=o.data.copy()
        o.data.transform(M)
        L.place(o)
        if 'glass' in o.name:
            o.data.materials.clear();o.data.materials.append(glass)
    bpy.context.view_layer.update()
    def drop(o):bpy.data.objects.remove(o,do_unlink=True)
    def thin(o,k):
        bpy.context.view_layer.objects.active=o
        mod=o.modifiers.new('reduce','DECIMATE');mod.ratio=k
        bpy.ops.object.modifier_apply(modifier=mod.name)
    def wipers(x,y,z,dx,dy,dz):
        for j in (0,1):
            a=Vector((x+j*dx,y,z))
            v=Vector((.47,dy,dz))
            R(black,a,a+v*.63,.011,8)
            R(iron,a+.21*v,a+v,.016,8)
            C(black,*a,.023,.024,12)
    L.keep_only(car,['interior','steering_wheel_mesh','glass_windshield'])
    parts=L.parts(car)
    for image in list(bpy.data.images):
        if image.name in ("body_paint","body_ao","tire_normal"):bpy.data.images.remove(image,do_unlink=True)
    # The donor wheel is nearly flush with the instruments. Pull its column out.
    for name,o in parts.items():
        if name=='interior':
            L.cut(L.group('dashboard',o),keep_from=-.119)
            L.cut(o.parent,keep_from=.57,axis='y')
            o.parent=car
            L.place(o,.46,0,-.856,yaw=pi,s=(1.174,1.298,1.16))
        elif 'steering' in name:
            L.place(o,.437,0,-.618,yaw=pi,s=(1.18,1.295,1.18))
        else:
            L.place(o,.46,-.105,-.229,yaw=pi,s=(1.31,1.443,1.194))
    graphite=P('dashboard vinyl',(.037,.042,.049),.59)
    paint=P('pewter body',(.31,.36,.41),.23,.74)
    B(black,.46,.03,-.72,1.84,.06,1.3,.018)
    B(graphite,.46,.3,-.8,.22,.5,1.1,.035)
    B(paint,.46,1.285,-1.5,1.96,.05,.3,.012)
    B(black,.46,1.308,-1.338,1.84,.038,.12,.012)
    B(graphite,.46,.818,-1.135,1.79,.17,.56,.038)
    for s in S:
        B(paint,.46+s*.95,.66,-1.33,.06,1.3,.14,.012)
        R(paint,(.46+s*.91,1.3,-1.36),(.46+s*.74,1.85,-.44),.042,20)
        R(black,(.46+s*.88,1.3,-1.36),(.46+s*.71,1.85,-.44),.031)
    R(paint,(-.306,1.853,-.44),(1.226,1.853,-.44),.043,20)
    R(black,(.46,1.85,-.45),(.46,1.78,-.498),.012)
    B(black,.46,1.765,-.5,.248,.076,.033,.014)
    B(steel,.46,1.765,-.482,.226,.06,.006)
    R(black,(0,1.19,-.6),(0,1.08,-.88),.044)
    R(iron,(-.04,1.17,-.68),(-.25,1.2,-.66),.012)
    for x in (-.094,.094):
        C(steel,x,1.22,-.705,.074,.034,36,pitch=pi/2)
        C(black,x,1.22,-.685,.067,.009,36,pitch=pi/2)
        for j in range(13):
            a=(j-6)*.385
            B(ivory,x+.054*sin(a),1.22+.054*cos(a),-.679,.003,.011,.002,0,roll=-a)
        R(P('vermilion',(.76,.035,.01)),(x,1.22,-.677),(x-.046,1.22+(.02 if x<0 else -.02),-.677),.0025)
    for x in (-.15,.01,.17):
        R(steel,(x,.2,-1.22),(x,.442,-1.334),.012)
        B(black,x,.2,-1.22,.058,.11,.022,.005,pitch=-.5)
    R(black,(.46,.546,-.3),(.46,.67,-.1),.019)
    wipers(-.16,1.35,-1.39,.7,.304,.487)
    B(graphite,.46,.88,-.921,1.79,.342,.254,.028)
    B(black,.46,.434,-1.346,1.804,.803,.055,.013)
    R(steel,(.46,.545,-.61),(.43,.842,-.49),.016)
    H(black,.43,.829,-.49,[(0,0),(.032,.01),(.038,.044),(.023,.07),(0,.073)])
