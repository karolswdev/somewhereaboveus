from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

VIEW=(.34,.32,1)
LENS=37
MAXTEX=288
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
    base=dec(L.model('SchoolChair_01'),2400)
    for i,c in enumerate([base,L.copy(base)]):
        fit(c,-.5+.07*i*sin(.75),.19*i,.07*i*cos(.75),h=.81,yaw=.75)
    f=frame()
    fit(dec(cc('music-stand'),3540),0,0,0,.51,1.362,.513)
    # Inclination of the score follows the slope of the sheet rest.
    g=frame()
    ink=P('ink',(.021,.017,.015),.74)
    for s in S:
        B(paper,s*.107,0,0,.211,.297,.004,.001,roll=s*.014)
    # Engraved staves and noteheads share their mesh.
    line=B(ink,0,0,0,.178,.0009,.00045,0)
    dot=C(ink,0,0,0,.0036,.00055,8,pitch=pi/2)
    stem=B(ink,0,0,0,.001,.017,.00045,0)
    for s in S:
        for i in range(5):
            y=.098-i*.05
            for j in range(5):L.place(L.copy(line),s*.107,y+.004*j,.0026)
            for j in range(10):
                x=s*.107-.08+j*.017
                h=y+.008+.009*sin(j*2.7+i)
                L.place(L.copy(dot),x,h,.00265,pitch=pi/2,s=(1.34,1,.76))
                L.place(L.copy(stem),x+.004,h+.008,.0026)
    for o in (line,dot,stem):bpy.data.objects.remove(o,do_unlink=True)
    move(g,0,1.171,.008,pitch=-.515)
    move(f,.5,0,.14,-.22)
