from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

MAXTEX=288
BUDGET=9700
VIEW=(.34,.72,1)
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
    oak=T('kitchen_wood',.66)
    B(black,0,.075,-.03,1.2,.15,.5)
    B(ivory,0,.159,-.02,1.204,.018,.56)
    B(oak,0,.51,-.297,1.24,.72,.006)
    for s in S:
        B(ivory,s*.611,.51,-.02,.018,.72,.56)
        B(ivory,s*.3105,.511,.269,.615,.712,.018,.004)
        C(steel,s*.06,.75,.2935,.007,.14,16)
        for h in (.695,.805):C(steel,s*.06,h,.284,.005,.014,12,pitch=pi/2)
    for a,b in ((-.63,-.512),(.432,.63)):B(oak,(a+b)/2,.89,0,b-a,.04,.6,.003)
    for s in S:B(oak,-.04,.89,s*.258,.944,.04,.084,.003)
    sink=fit(cc('kitchen-sink'),-.04,.743,-.017,1.016,.552,.478)
    sink.scale.x*=-1
    fit(cc('dish-drying-rack'),-.397,.919,-.012,.29,.206,.28)
    def tub(m,profile):
        o=H(m,.224,.778,-.002,profile,32)
        for v in o.data.vertices:
            x,y,z=v.co;r=hypot(x,y)
            v.co.x=copysign(sqrt(abs(x)*r),x)*.169
            v.co.y=copysign(sqrt(abs(y)*r),y)*.15
        o.data.update()
    tub(P('cherry polypropylene',(.63,.028,.016),.24),[(0,0),(.84,0),(.87,.008),(1,.156),(1.05,.16),(1.05,.166),(.975,.166),(.955,.154),(.83,.012),(0,.012)])
    tub(P('dishwater',(.31,.44,.47),.07,.15),[(.94,.128),(0,.128)])
    H(P('detergent',(.022,.31,.071),.19),.543,.91,-.13,[(0,0),(.036,0),(.039,.012),(.039,.075),(.032,.105),(.035,.145),(.03,.175),(.015,.196),(.013,.21),(0,.21)],20)
    C(ivory,.543,1.131,-.13,.013,.024,12)
    C(ivory,.543,1.15,-.13,.006,.016,10)
    B(paper,.543,.968,-.094,.04,.06,.004)
    B(P('sponge',(.93,.61,.039)),.53,.926,.11,.11,.03,.07,.006,yaw=-.25)
    B(iron,.53,.945,.11,.11,.008,.07,yaw=-.25)
