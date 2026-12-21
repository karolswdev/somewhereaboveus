from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

VIEW=(.32,.56,1)
LENS=38
BUDGET=8200
MAXTEX=320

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
    curb=T('concrete',1.27)
    slab=T('concrete_pavement',1.4)
    tar=T('asphalt_02',1.7)
    yellow=T('painted_plaster_wall',.62,tint=(1,.68,.045))
    for i in range(5):B(curb,(i-2)*.915,-.0675+.003*(i%2),0,.899,.365,.125,.014)
    for i in range(7):B(slab,(i-3)*.6536,-.045,-.3625,.643,.3,.6,.007)
    a,b=2.2875,2.7
    B(tar,0,-.055,.341,2*a,.134,.557,0)
    L.sheet(tar,[(-b,-.14,1.02),(b,-.14,1.02),(a,.012,.62),(-a,.012,.62)],thick=.03)
    for s in S:
        L.sheet(tar,[(s*a,.012,.0625),(s*a,.012,.62),(s*b,-.14,1.02),(s*b,-.14,.0625)][::s],thick=.03)
        B(iron,.55,.019,.26+s*.17,.45,.023,.03)
        B(iron,.55+s*.21,.019,.26,.03,.023,.37)
    B(black,.55,.013,.26,.42,.002,.33,0)
    for i in range(6):B(iron,.55+(i-2.5)*.062,.021,.26,.024,.021,.31,.003)
    for z in (.47,.57):
        for start,end in ((-a,.29),(.81,a)):B(yellow,(start+end)/2,.014,z,end-start,.004,.05,0)
    f=frame()
    fit(cc('wheelie-bin'),0,0,0,.53,1.002,.616)
    move(f,-1.25,.105,-.37,.12)
