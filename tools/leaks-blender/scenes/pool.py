from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

VIEW=(1.2,1.35,.32)
LENS=37
BUDGET=100000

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
    import bisect
    pts=[Vector(p) for p in [(-.06,.014,2.94),(-.02,.066,2.6),(.03,.066,1.3),(-.03,.066,0),(.02,.066,-1.1),(.1,.066,-1.8),(.27,.078,-2.22),(.42,.078,-2.42),(.53,-.025,-2.55),(.62,-.125,-2.67),(.87,-.135,-3),(1.42,-.135,-3.1),(1.82,-.135,-2.7),(1.87,-.135,-2.1),(1.57,-.135,-1.65)]]
    pts=[2*pts[0]-pts[1]]+pts+[2*pts[-1]-pts[-2]]
    def curve(t):
        pos=min(1,max(0,t))*14
        i=min(13,int(pos));u=pos-i
        a,b,c,d=pts[i:i+4]
        p,q,r=[sqrt((j-k).length) for j,k in ((a,b),(b,c),(c,d))]
        m=((b-a)/p-(c-a)/(p+q)+(c-b)/q)*q
        n=((c-b)/q-(d-b)/(q+r)+(d-c)/r)*q
        return b+(c-b)*(3-2*u)*u*u+(1-u)*u*((1-u)*m-u*n)
    arc=[0]
    for i in range(200):arc.append(arc[-1]+(curve((i+1)/200)-curve(i/200)).length)
    def parameter(l):
        i=bisect.bisect_right(arc,l)-1
        return (i+(l-arc[i])/(arc[i+1]-arc[i]))/200
    U(steel,[curve(parameter(arc[-1]*i/128)) for i in range(128)]+[pts[-2]],.007,res=1)
    U(steel,[(-.064+.03*cos(i*pi/12),.014,2.972+.03*sin(i*pi/12)) for i in range(25)],.006,res=1)
    colors=[P('red PE',(.67,.024,.016),.22),P('white PE',(.91,.884,.78),.2)]
    originals={}
    for i in range(100):
        l=.3+(i+.5)*.118
        if l>=arc[-1]:break
        j=i//3%2
        if j in originals:o=L.copy(originals[j])
        else:
            o=originals[j]=H(colors[j],0,0,0,[(.009,-.05),(.043,-.05),(.052,-.046),(.058,-.035),(.058,-.008),(.055,-.005),(.055,.005),(.058,.008),(.058,.035),(.052,.046),(.043,.05),(.009,.05),(.009,-.05)],24)
        t=parameter(l)
        o.location=L.v3(*curve(t))
        o.rotation_quaternion=Vector((0,0,1)).rotation_difference(L.v3(*(curve(t+.0001)-curve(t-.0001))).normalized())
