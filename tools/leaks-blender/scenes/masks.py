from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

BUDGET=10000
VIEW=(.77,.5,.94)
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
    teak=T('dark_wood',.66)
    B(teak,0,.728,0,.8,.026,.36,.006)
    B(teak,0,.67,0,.72,.09,.3)
    B(teak,0,.67,.155,.36,.068,.011)
    C(brass,0,.67,.17,.011,.02,16,pitch=pi/2)
    for x in S:
        for z in S:
            B(teak,x*.355,.358,z*.14,.034,.715,.034)
            B(brass,x*.355,.014,z*.14,.035,.028,.035)
    B(teak,0,.2,0,.7,.016,.27)
    f=frame()
    ochre=P('yellow cover',(.78,.48,.015),.58)
    B(paper,.003,.024,0,.206,.04,.271)
    for h in (.002,.046):B(ochre,0,h,0,.21,.004,.275,.001)
    B(ochre,-.103,.024,0,.005,.048,.275)
    for i in range(3):B(iron,.035,.0483,.055+i*.015,.104,.001,.006,0)
    move(f,.1,.208,0,.14)
    fit(cc('rotary-telephone'),-.13,.741,.01,.238,.163,.198)
    B(paper,.22,.746,.04,.1,.009,.145,.001,yaw=.15)
    for i in range(9):B(steel,.213+i*.0015,.7506,.002+i*.011,.082,.0003,.0004,0,yaw=.15)
    R(ochre,(.29,.746,-.03),(.315,.746,.12),.004,6)
    R(black,(.315,.746,.12),(.316,.746,.126),.0015)
    U(black,[(-.13,.77,-.08),(-.02,.746,-.14),(.2,.746,-.12),(.384,.745,-.06),(.409,.745,-.05),(.425,.7,-.03),(.44,.4,0),(.46,.08,.04),(.52,.004,.14),(.68,.004,.3),(.77,.004,.52),(.62,.004,.72),(.5,.004,.9),(.56,.004,1.1)],.0035)
    B(ivory,.565,.008,1.115,.014,.012,.03,yaw=.3)
