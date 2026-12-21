from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

VIEW=(.94,.85,.39)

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
    yellow=P('braided PVC',(.67,.47,.045),.32)
    pts=[]
    for i in range(151):
        a=i*pi/10
        r=.3+.045*sin(a*.37+.8)+.012*sin(a*2.3)
        pts.append((r*cos(a),.014+.0125*i/20+.004*sin(a*1.7),r*sin(a)))
    tail=[(.3,.08,.21),(.34,.03,.43),(.42,.013,.66),(.56,.013,.9),(.63,.013,1.14),(.57,.013,1.38),(.45,.013,1.56)]
    U(yellow,pts+[(.02,.105,.09),(.22,.094,.155)]+tail,.012,n=8,res=3)
    C(black,pts[0][0],.014,-.012,.017,.032,8,pitch=pi/2)
    f=frame()
    H(black,0,.004,0,[(.012,0),(.017,.002),(.017,.027),(.013,.031),(.011,.11),(.008,.113)],20,pitch=pi/2)
    C(P('orange ABS',(.86,.17,.025),.36),0,.004,.052,.0165,.022,16,pitch=pi/2)
    H(brass,0,.004,0,[(.011,.108),(.012,.115),(.007,.133),(.003,.133),(.003,.12)],20,pitch=pi/2)
    for j in range(6): C(iron,0,.004,.068+.007*j,.0125,.002,16,pitch=pi/2)
    move(f,*tail[-1],yaw=atan2(-.12,.18))
    head=L.model('garden_sprinkler_01')
    # Preserve the spinner and both jets under their original transform.
    bpy.context.view_layer.update()
    for o in L.parts(head).values():
        if 'wheels' in o.name: bpy.data.objects.remove(o,do_unlink=True)
        elif 'body_main' in o.name:
            for ch in list(o.children):
                mat=ch.matrix_world.copy();ch.parent=head;ch.matrix_world=mat
            bpy.data.objects.remove(o,do_unlink=True)
    fit(head,-.95,.406,.75,h=.099,yaw=-.9)
    C(steel,-.95,.163,.75,.013,.43,16)
    C(brass,-.95,.391,.75,.018,.074,12)
    C(steel,-.95,.025,.75,.022,.066,8)
    R(brass,(-.95,.037,.75),(-.873,.037,.797),.018,8)
    for h in (.344,.36,.38,.421):C(brass,-.95,h,.75,.023,.009,12)
