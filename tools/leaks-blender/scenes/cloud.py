from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

BUDGET=10800
MAXTEX=384
VIEW=(1.04,.45,1)
LENS=30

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
    carpet=T('dirty_carpet',.8,tint=(.095,.141,.242))
    B(carpet,-.04,.012,.08,1.9,.024,1.34)
    for x in (-.5,.5):B(steel,x,.027,.08,.04,.008,1.34)
    row=cc('airplane-seats')
    o=next(iter(L.parts(row).values()))
    # Lift the cushion up to the seat datum and keep both feet and headrests fixed.
    y0=min(v.co.z for v in o.data.vertices)
    span=max(v.co.z for v in o.data.vertices)-y0
    for v in o.data.vertices:
        q=(v.co.z-y0)/span
        v.co.z+=span*.065*min(q/.338,(1-q)/.662)
    o.data.update()
    fit(row,0,.033,.125,1.519,1.109,.641)
    belt=P('woven belt',(.227,.259,.32),.75)
    for x in (-.5,0,.5):
        for s in S:
            grid(belt,2,9,lambda u,v:(x+s*(.134-.195*v)+(u-.5)*.041,.481+.004*s+.005*sin(v*pi),.11+.265*v+.032*s*(u-.5)),.004)
        B(steel,x+.004,.492,.295,.061,.012,.048,.004,yaw=.4)
        B(iron,x+.003,.5,.296,.043,.005,.019,.001,yaw=.4)
    f=frame()
    wall=P('cabin lining',(.28,.306,.339),.47)
    panel=B(wall,.05,.98,0,1.14,1.96,.05,.02)
    for x,drop in ((-.2,.12),(.33,.27)):
        cut=C(black,x,1.04,0,.13,.25,40,pitch=pi/2)
        cut.scale.y=.18/.13
        mod=panel.modifiers.new('window','BOOLEAN');mod.operation='DIFFERENCE';mod.object=cut
        bpy.context.view_layer.objects.active=panel
        bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(cut,do_unlink=True)
        for z,r,a,b,m in ((-.031,.021,.151,.201,ivory),(-.029,.006,.132,.18,black)):
            U(m,[(x+a*cos(i*pi/20),1.04+b*sin(i*pi/20),z) for i in range(41)],r,res=1)
        B(ivory,x,1.22-drop/2,.006,.265,drop,.01,.004)
        B(steel,x,1.228-drop,-.006,.078,.012,.019,.003)
    for poly in panel.data.polygons:poly.use_smooth=False
    move(f,-.9,0,0,-pi/2,pitch=-.09)
