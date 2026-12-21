from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

BUDGET=10100
MAXTEX=320
VIEW=(.68,.54,1)
LENS=27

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
    white=T('white_planks_clean',1.02)
    board=T('white_planks_clean',1.26)
    dark=T('dark_wood',1.26)
    mat=T('dirty_carpet',.54,tint=(.62,.35,.14))
    for i in range(7):B(board,0,.524,-.068-i*.142,1.7,.032,.132)
    for s in S:
        B(dark,0,.43,-.5+s*.48,1.7,.16,.04)
        for t in S:B(dark,s*.79,.25,-.5+t*.43,.09,.5,.09)
        L.sheet(dark,[(s*.58,y,z) for z,y in [(0,.2),(0,.365),(.3,.365),(.3,.23),(.58,.23),(.58,.095),(.86,.095),(.86,0),(.66,0)]],thick=.045)
    for i in range(3):B(board,0,.385-.135*i,.17+.28*i,1.3,.04,.31,.004)
    for z,bottom,top in ((.8,0,.94),(-.05,.54,1.54)):
        B(white,.62,(top+bottom)/2,z,.08,top-bottom,.08,.003)
        C(white,.62,top+.02,z,.062,.04,4,.02,yaw=pi/4,smooth=False)
    for h,r in ((.88,.032),(.42,.022)):R(white,(.62,h,.8),(.62,h+.58,-.05),r,8)
    B(white,-.79,1.6,-.07,.1,2.12,.1)
    B(white,-.22,2.74,-.07,1.36,.17,.12)
    L.sheet(white,[(-.74+x,2.35+y,-.07) for x,y in [(0,0),(.3,.3),(.3,.24),(.06,0)]],thick=.05)
    B(mat,0,.547,-.36,.74,.014,.46)
    for s in S:B(black,s*.355,.548,-.36,.03,.015,.46)
    boots=L.keep_only(L.model('rubber_boots'),['rubber_boots_dirty_l','rubber_boots_dirt_r'])
    for n,o in L.parts(boots).items():
        if n.endswith('_l'):fit(o,-.44,.27,.42,h=.385,yaw=.3)
        else:fit(o,-.137,.27,.456,h=.096,yaw=.09,roll=pi/2)
