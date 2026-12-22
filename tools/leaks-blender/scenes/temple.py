from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

BUDGET=25000
MAXTEX=256
TEX.update({'strawberry_chocolate_cake_diff':512})
VIEW=(.34,.83,1)
LENS=36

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
    wood=T('kitchen_wood',.91)
    for s in S:
        for t in S:C(wood,s*.53,.355,t*.3,.023,.71,4,.034,yaw=pi/4,smooth=False)
        B(wood,0,.665,s*.31,1.04,.09,.02)
        B(wood,s*.54,.665,0,.02,.09,.6)
    B(ivory,0,.725,0,1.25,.03,.78,.005)
    B(steel,0,.725,0,1.256,.016,.786,.004)
    H(ivory,.06,.74,-.03,[(0,0),(.106,0),(.181,.012),(.19,.019),(.18,.023),(.106,.009),(0,.009)],40)
    fit(dec(L.model('strawberry_chocolate_cake'),5470),.06,.749,-.03,.292,.122,.29)
    for i,c in enumerate([(.83,.19,.3),(.25,.55,.83),(.97,.73,.079),(.321,.66,.23),(.86,.206,.32),(.93,.88,.71)]):
        a=2*pi*i/5+.3;r=.085 if i<5 else 0
        x=.06+r*sin(a);z=-.03+r*cos(a)
        C(P('wax'+str(i),c,.43),x,.905,z,.007,.15,12)
        C(black,x,.987,z,.0014,.014,6)
    fit(dec(cc('matchbox'),1010),.4,.74,.2,w=.131,yaw=.5)
    plate=dec(cc('ceramic-plate'),970)
    for i,o in enumerate([plate,L.copy(plate)]):fit(o,-.37,.74+i*.013,.12,.236,.024,.236)
    for x,z,a in ((-.385,.12,.3),(-.35,.125,.42)):
        f=frame()
        B(steel,0,0,-.035,.01,.003,.11,.001)
        B(steel,0,0,.028,.024,.003,.024,.001)
        for i in range(4):B(steel,(i-1.5)*.007,0,.059,.003,.003,.04,0)
        move(f,x,.767,z,a)
    B(steel,.3,.743,-.12,.016,.003,.21,.001,yaw=-.3)
    B(black,.268,.746,-.02,.02,.012,.1,.004,yaw=-.3)
