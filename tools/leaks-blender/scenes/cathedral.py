from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

VIEW=(.1,.49,1)
LENS=38
BUDGET=24000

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
    linen=T('rough_linen',.28,tint=(1,.685,.41),rough=.29)
    base=L.model('painted_wooden_chair_01')
    chairs=[base]+[L.copy(base) for _ in range(7)]
    for s in S:
        for i in range(4):
            yaw=pi+s*.2+.06*sin(i*2.3+s)
            x=s*(1.08+.56*i*cos(.2)); z=-.56*i*sin(.2)+.03*sin(i*1.7+s*2)
            chair=chairs.pop(0)
            L.place(chair,x,0,z,yaw,s=.94)
            L.ground(chair)
            if i: continue
            f=frame()
            B(linen,0,.803,-.258,.422,.116,.06,.02,pitch=-.16)
            B(linen,0,.796,-.314,.079,.084,.063,.029)
            for t in S:
                grid(linen,7,16,lambda u,v:(t*(.018+.099*(1-cos(v*2*pi))),.795+(.043+.046*v)*sin(v*2*pi)+(u-.5)*.064,-.323-.024*sin(v*2*pi)-.008*sin(u*7)),.004)
                grid(linen,7,13,lambda u,v:(t*(.022+.117*v+.017*sin(6*v+u))+.086*(u-.5),.78-.588*v+.042*abs(.5-u),-.318-.017*sin(u*9+v*5)-.027*v),.004)
            move(f,x,0,z,yaw)
