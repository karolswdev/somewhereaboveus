from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

VIEW=(.59,.23,1)
LENS=28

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
    hide=T('brown_leather',.43)
    twill=T('poly_wool_herringbone',.27,tint=(.74,.61,.389))
    belt=T('poly_wool_herringbone',.27,tint=(.47,.36,.19),name='belt')
    shell=P('Pacific blue ABS',(.052,.126,.17),.33,.16)
    B(shell,0,.38,0,.46,.66,.268,.062)
    B(black,0,.38,0,.464,.665,.017,.007)
    for s in S:
        for i in range(-2,3):B(shell,i*.078,.37,s*.134,.03,.5,.009,.004)
        for t in S:
            B(black,s*.17,.05,t*.085,.042,.034,.045,.009)
            C(black,s*.17,.025,t*.085,.025,.026,16,roll=pi/2)
            C(steel,s*.17,.025,t*.085,.011,.027,12,roll=pi/2)
        C(steel,s*.09,.897,-.095,.01,.405,16)
        C(black,s*.09,1.083,-.095,.013,.033,16)
        C(black,s*.09,.716,-.095,.015,.018,16)
    B(black,0,1.11,-.095,.22,.03,.036,.012)
    B(hide,.237,.38,0,.014,.16,.03,.006)
    def folds(x,y,z,w,h,d,yaw):
        o=B(twill,x,y,z,w,h,d,h*.46,yaw=yaw)
        for v in o.data.vertices:
            v.co.z+=.004*sin(42*v.co.x+17*v.co.y)+.002*cos(86*v.co.x)
    folds(0,.739,.02,.42,.065,.253,0)
    folds(.014,.793,.02,.376,.054,.21,.075)
    folds(-.04,.822,.021,.22,.018,.116,.25)
    def hang(x,w,l,z):
        def fn(u,v):
            t=v*12
            a=min(pi/2,t*pi/6)
            return (x+w*(u-.5)+.011*sin(v*4+u),.745+.042*cos(a)-l*max(0,(t-3)/9)+.005*sin(u*8+v),z-.05+.05*sin(a)+.008*sin(12*u+2*v))
        grid(twill,16,12,fn,.009)
    hang(.077,.201,.298,.161)
    hang(-.139,.11,.342,.166)
    for i in range(3):C(hide,.147,.687-i*.085,.176,.011,.005,16,pitch=pi/2)
    B(belt,-.143,.433,.171,.115,.029,.031,.007,roll=.05)
    grid(belt,5,16,lambda u,v:(.179+.034*u+.008*v,.752-.459*v,.176+.006*cos(v*9)),.005)
    for s in S:
        B(brass,.205+s*.023,.294,.18,.005,.04,.008)
        B(brass,.205,.294+s*.02,.18,.05,.005,.008)
