from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

MAXTEX=512
VIEW=(.56,.36,1)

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
    wood=T('kitchen_wood',1.45,tint=(.68,.46,.31))
    for x in (-1.03,0,1.03):
        def bar(z,y,z2,y2,t=.034):
            B(iron,x,(y+y2)/2,(z+z2)/2,.05,hypot(y2-y,z2-z),t,.005,pitch=atan2(z2-z,y2-y))
        bar(.21,.02,.2,.424)
        bar(-.3,.02,-.22,.398)
        bar(.24,.421,-.24,.391)
        bar(-.215,.39,-.35,.87)
        bar(-.266,.2,.205,.2,.023)
        for z in (.21,-.3):
            B(iron,x,.012,z,.088,.024,.104,.006)
            for s in S:C(steel,x,.026,z+.036*s,.007,.006,6)
        if x:
            bar(.2,.44,.215,.64)
            B(iron,x,.645,-.02,.06,.035,.54,.012)
            U(iron,[(x,.61,.21),(x,.59,.133),(x,.52,.11),(x,.45,.11)],.011)
    R(iron,(-1.03,.2,-.02),(1.03,.2,-.02),.014)
    for i in range(9):
        z=.2-i*.098
        y=.435+z*.0625
        a=-.0625
        if i>=5:
            l=.14+(i-5)*.105
            y,z,a=.398+.9627*l,-.186-.2707*l,-.274
        slat=B(wood,0,y,z,2.2,.027 if i<5 else .078,.078 if i<5 else .027,.005,pitch=a)
        for uv in slat.data.uv_layers.active.data:uv.uv=tuple(reversed(uv.uv))
        angle=a+(pi/2 if i>=5 else 0)
        for x in (-1.03,0,1.03):
            C(steel,x,y+.014*cos(angle),z+.014*sin(angle),.007,.003,10,pitch=angle)
