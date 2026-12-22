from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

BUDGET=9200
MAXTEX=320
VIEW=(.33,.4,1)
LENS=34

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
    slab=T('concrete_pavement',1.89)
    for i in range(5):B(curb,(i-2)*.9,-.02+.002*(i%2),.0625,.875,.26,.125,.015)
    for j in range(2):
        for i in range(5+j):
            if i==2 and j==0:continue
            a=max(-2.25,-2.25-j*.45+.9*i)
            b=min(2.25,-1.35-j*.45+.9*i)
            B(slab,(a+b)/2,.05,-.314-j*.6,b-a-.028,.12,.572,.008)
    crack=[(.07,-.024),(.01,-.13),(.11,-.25),(-.05,-.39),(.06,-.5),(0,-.6)]
    for s in S:
        outline=[(s*.436,-.024)]+[(x+s*.021,z) for x,z in crack]+[(s*.436,-.6)]
        L.sheet(slab,[(x,.031+s*x*.047,z) for x,z in outline],thick=.12)
    grass=P('grass',(.095,.176,.045),.76)
    for x,z in ((.035,-.2),(.07,-.47),(-.47,-.02)):
        for i in range(5):C(grass,x+i*.005,.108,z+.007*(i-2),.005,.09+.025*cos(i),4,0,roll=.26*(i-2))
    fit(L.model('street_lamp_01'),-1.62,.11,-.92,h=4.105)
    glove=L.model('garden_gloves_01')
    # Separate the connected components of the pair before fitting a single glove.
    o=next(iter(L.parts(glove).values()))
    bm=bmesh.new();bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.0001)
    pending=set(bm.verts);islands=[]
    while pending:
        stack=[pending.pop()];island=[]
        while stack:
            v=stack.pop();island.append(v)
            for e in v.link_edges:
                w=e.other_vert(v)
                if w in pending:pending.remove(w);stack.append(w)
        islands.append(island)
    keep=max(islands,key=len)
    if len(keep)>len(bm.verts)*.31:bmesh.ops.delete(bm,geom=list(set(bm.verts)-set(keep)),context='VERTS')
    bm.to_mesh(o.data);bm.free();o.data.update()
    fit(glove,1.15,.11,-.3,w=.219,yaw=.9)
