from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

BUDGET=9700
MAXTEX=256
VIEW=(.5,.2,1)
LENS=29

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
    curb=T('concrete',1.25)
    for i in range(3):B(curb,(i-1)*.9,.055+.002*(i%2),.0625,.875,.11,.125,.01)
    zinc=P('zinc',(.37,.4,.42),.46,.74)
    H(zinc,.75,0,-.5,[(0,0),(.11,0),(.11,.02),(.076,.03),(.076,1.12),(.045,1.22),(.036,4.5),(0,4.5)],24)
    B(steel,.75,.62,-.425,.085,.46,.012,.005)
    B(black,.75,.62,-.417,.014,.03,.004)
    R(zinc,(.75,4.46,-.5),(.75,4.6,.02),.03)
    B(zinc,.75,4.593,.32,.24,.113,.62,.042)
    B(ivory,.75,4.541,.34,.19,.031,.45,.014)
    for i in range(6):B(iron,.75,4.647,.198+.046*i,.145,.007,.012)
    drum=P('green enamel',(.038,.085,.059),.39,.38)
    H(drum,-.55,0,-.48,[(0,0),(.27,0),(.27,.04),(.235,.05),(.254,.74),(.256,.8),(.262,.81),(.262,1.034),(.248,1.058),(.193,1.09),(.114,1.108),(0,1.112)],32)
    C(brass,-.55,.775,-.48,.259,.05,32)
    for i in range(4):
        t=i*pi/2
        B(black,-.55+.25*sin(t),.932,-.48+.25*cos(t),.182,.12,.034,.016,yaw=t)
    for i in range(24):
        t=i*pi/12
        R(drum,(-.55+.235*sin(t),.07,-.48+.235*cos(t)),(-.55+.253*sin(t),.733,-.48+.253*cos(t)),.008,6)
    fit(L.model('can_rusted'),-.02,.001,-.205,h=.093,yaw=.7,pitch=pi/2)
    fit(L.model('cigarette_pack'),.18,.001,-.29,w=.085,yaw=-.48,pitch=-pi/2)
