from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

VIEW=(-.66,.25,1)
LENS=32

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
    zinc=P('zinc',(.39,.42,.46),.54,.76)
    oak=T('weathered_planks',1.22)
    C(zinc,0,1.33,0,.038,2.86,32)
    C(steel,0,2.77,0,.043,.02)
    blue=P('blue enamel',(.024,.103,.33),.26)
    f=frame()
    B(ivory,0,2.5,.32,.014,.4,.5,.005)
    for s in S:
        B(blue,s*.008,2.65,.32,.003,.085,.49,0)
        B(iron,s*.009,2.477,.32,.006,.136,.3,.003)
        for i in range(5): B(ivory,s*.012,2.505,.32+(i-2)*.054,.002,.048,.045,0)
        for d in (-.09,.09):
            C(black,s*.01,2.4,.32+d,.03,.004,20,roll=pi/2)
            C(ivory,s*.013,2.4,.32+d,.011,.002,16,roll=pi/2)
        B(steel,0,2.5+s*.12,.052,.045,.032,.136)
        C(steel,0,2.5+s*.12,0,.041,.039)
    move(f,yaw=.5)
    B(iron,0,1.42,.052,.25,.34,.03,.006)
    B(paper,0,1.42,.069,.217,.304,.004)
    B(blue,0,1.551,.072,.2,.027,.001,0)
    for i in range(17):
        B(blue if i%5==0 else iron,0,1.518-i*.014,.072,.19,.003 if i%5==0 else .001,.001,0)
    for x in (-1.7,-.7):
        B(iron,x,.167,-.38,.045,.534,.045)
        B(iron,x,.375,-.72,.045,.95,.045)
        B(iron,x,.415,-.55,.045,.04,.388)
        for z in (-.65,-.53,-.41):C(steel,x,.467,z,.007,.003,10)
    for z in (-.65,-.53,-.41):B(oak,-1.2,.45,z,1.2,.032,.1,.004)
    for y in (.65,.79): B(oak,-1.2,y,-.68,1.2,.1,.03,.004,pitch=-.055)
