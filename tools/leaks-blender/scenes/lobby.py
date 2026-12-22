from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

MAXTEX=256
BUDGET=9400
VIEW=(.37,.38,1)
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
    oak=T('dark_wood',.84)
    marble=T('marble_01',1.14,rough=.19)
    hide=T('brown_leather',.61)
    straps=P('chocolate leather',(.075,.034,.019),.42)
    f=frame()
    trolley=cc('porter-trolley')
    fit(trolley,0,0,0,1.1,.901,.617,yaw=pi/2)
    # The railway cart carries a garment rail above its deck.
    for m,w,y,d,t in ((brass,.55,.292,.31,.024),(straps,.532,.308,.29,.01)):
        outline=[(-w,d),(-.439,d),(-.439,.226),(.018,.226),(.018,d),(w,d),(w,-d),(.018,-d),(.018,-.226),(-.439,-.226),(-.439,-d),(-w,-d)]
        deck=L.sheet(m,[(x,y,z) for x,z in outline],thick=t)
        mod=deck.modifiers.new('edge','BEVEL');mod.segments=2;mod.width=.003
    for s in S:
        U(brass,[(s*.439+.064,.27,-.197),(s*.439+.064,1.43,-.197),(s*.439+.064,1.665,-.221),(s*.439+.064,1.71,0),(s*.439+.064,1.665,.221),(s*.439+.064,1.43,.197),(s*.439+.064,.27,.197)],.019,res=4)
        H(brass,s*.439+.064,1.686,0,[(.022,0),(.022,.016),(.039,.029),(.037,.061),(.018,.078),(0,.08)],14)
    R(brass,(-.375,1.695,0),(.503,1.695,0),.02)
    B(hide,.089,.566,.032,.679,.498,.25,.04)
    for t in S:
        B(straps,.089+t*.187,.566,.032,.045,.505,.258,.012)
        B(brass,.089+t*.187,.682,.165,.053,.041,.009)
        B(straps,.089+t*.187,.682,.171,.037,.026,.004)
    U(straps,[(.01,.79,.032),(.018,.849,.032),(.083,.86,.032),(.159,.849,.032),(.168,.79,.032)],.012)
    move(f,-.74,0,0,.5)
    f=frame()
    B(marble,0,.755,0,1,.04,.56,.008)
    for s in S:
        for t in S:B(oak,s*.45,.368,t*.23,.05,.736,.05,.004)
        B(oak,s*.45,.66,0,.022,.14,.42)
        B(oak,0,.66,s*.23,.86,.14,.022)
        B(paper,.14+s*.112,.782,.02,.22,.008,.3,roll=s*.03)
    B(oak,0,.4,-.23,.86,.38,.016)
    C(brass,0,.66,.25,.014,.025,pitch=pi/2)
    fit(cc('service-bell'),-.28,.775,.1,w=.135)
    move(f,.92,0,.1,-.25)
