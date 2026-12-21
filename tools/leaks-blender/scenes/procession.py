from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

VIEW=(.77,.47,.86)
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
    pine=T('kitchen_wood',.8)
    for s in S:
        for t in S:
            B(pine,s*.31,.356,t*.535,.058,.712,.058,.003)
            B(pine,s*.262,.672,t*.487,.13,.07,.02,yaw=s*t*pi/4)
        B(pine,s*.325,.667,0,.02,.09,1.01)
        B(pine,0,.667,s*.55,.56,.09,.02)
    B(pine,0,.72,0,.75,.019,1.2,.004)
    B(ivory,0,.734,0,.75,.012,1.2,.004)
    teal=P('glaze',(.066,.204,.257),.14)
    H(teal,.14,.74,-.22,[(0,0),(.033,0),(.039,.004),(.042,.091),(.041,.094),(.038,.094),(.036,.01),(0,.008)],36)
    U(teal,[(.178,.787-.029*cos(i*pi/8),-.22+.032*sin(i*pi/8)) for i in range(9)],.006)
    f=frame()
    B(black,0,.004,0,.073,.008,.15,.0035)
    B(iron,-.017,.009,-.055,.031,.004,.03)
    for j in S:
        C(steel,-.017+.007*j,.012,-.055,.006,.003)
        C(black,-.017+.007*j,.014,-.055,.005,.002)
    move(f,-.16,.74,-.34,.35)
    B(paper,.03,.7415,.28,.22,.003,.11,.001,yaw=-.2)
    f=frame()
    B(P('manila',(.73,.548,.288),.79),0,0,0,.229,.004,.162,.001)
    B(paper,-.01,.0023,0,.09,.0005,.039,0)
    B(P('postage',(.3,.034,.023)),.084,.0025,-.05,.026,.001,.031,0)
    for i in range(3):B(iron,-.018,.0027,i*.007-.007,.05+i*.004,.0002,.001,0)
    move(f,.09,.745,.31,.18)
    f=frame()
    ch=L.model('painted_wooden_chair_01')
    L.place(ch,s=.94);L.ground(ch)
    linen=T('rough_linen',.2,tint=(.72,.84,.91))
    def towel(u,t):
        x=.03+.3*(u-.5)
        y,z=[(.58,-.247),(.74,-.275),(.89,-.298),(.905,-.289),(.908,-.249),(.887,-.232),(.77,-.203),(.677,-.191)][t]
        return x,y+.004*sin(12*u),z+.006*sin(23*u+t*.25)
    grid(linen,24,7,lambda u,v:towel(u,round(7*v)),.003)
    for y in (.63,.647):grid(teal,24,1,lambda u,v:(.03+.3*(u-.5),y+v*.008+.004*sin(u*12),-.26-(y-.63)*.17+.006*sin(23*u+.12)),.001)
    move(f,.04,0,-1.02,.2)
