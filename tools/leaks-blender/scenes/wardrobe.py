from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

BUDGET=50000
MAXTEX=256
VIEW=(.31,.1,1)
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
    B(T('kitchen_wood',.86),0,1.7,.012,2.2,.12,.024,.006)
    jacket=dec(cc('denim-jacket'),1900)
    coats=[jacket]+[L.copy(jacket) for _ in range(3)]
    for i in range(5):
        x=(i-2)*.48
        B(iron,x,1.7,.027,.03,.09,.006)
        U(iron,[(x,1.675,.028),(x,1.645,.07),(x,1.66,.11),(x,1.712,.126)],.0075,res=3)
        R(iron,(x,1.72,.028),(x,1.762,.074),.0075)
        for y,z in ((1.712,.126),(1.762,.074)):
            H(iron,x,y,z,[(0,-.013),(.011,-.008),(.013,0),(.011,.008),(0,.013)],10)
        if i==3:continue
        h=[1.06,.74,.9,0,.8][i]
        coat=coats.pop(0)
        fit(coat,x,1.68-h,.117,.418,h,.19)
        col=[(.31,.28,.23),None,(.72,.48,.12),None,(1,.15,.074)][i]
        if col:
            for o in L.parts(coat).values():
                for slot in o.material_slots:
                    m=slot.material.copy();slot.link='OBJECT';slot.material=m
                    tree=m.node_tree;bc=tree.nodes.get('Principled BSDF').inputs['Base Color']
                    if bc.links:
                        mix=tree.nodes.new('ShaderNodeMix');mix.data_type='RGBA';mix.blend_type='MULTIPLY'
                        mix.inputs['Factor'].default_value=1
                        tree.links.new(bc.links[0].from_socket,mix.inputs[6]);mix.inputs[7].default_value=(*col,1)
                        tree.links.new(mix.outputs[2],bc)
    fit(dec(cc('canvas-sneakers'),2900),.48,0,.201,d=.298)
    wool=T('rough_linen',.21,tint=(1,.54,.11))
    for s in S:
        grid(wool,8,14,lambda u,v:(-.96+.057*s+.08*(u-.5)+s*.021*v,1.68-v*(.64+s*.046),.094+min(1,v*6)*.131+.009*sin(u*10+v*5)),.006)
