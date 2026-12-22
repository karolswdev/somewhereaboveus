from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

VIEW=(.77,.5,1)
LENS=30
MAXTEX=512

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
    oak=T('dark_wood',1.31)
    velvet=T('velour_velvet',.54,tint=(.51,.018,.032))
    for s in S:
        # A continuous profile with a pierced circular crest on each end.
        x=.8725*s
        pts=[(.27,0),(.27,.58),(.25,.655),(.19,.69),(.1,.675),(0,.7),(-.08,.8),(-.115,.9)]
        pts.extend([(-.25+.17*cos(a),1.1+.17*sin(a)) for a in [-.9+j*(pi+1.65)/36 for j in range(37)]])
        pts.extend([(-.33,.9),(-.33,0)])
        side=L.sheet(oak,[(x,y,z) for z,y in pts],thick=.045)
        tool=C(iron,x,1.1,-.25,.071,.11,36,roll=pi/2)
        mod=side.modifiers.new('eye','BOOLEAN');mod.operation='DIFFERENCE';mod.object=tool
        bpy.context.view_layer.objects.active=side
        bpy.ops.object.modifier_apply(modifier=mod.name);bpy.data.objects.remove(tool,do_unlink=True)
        mod=side.modifiers.new('moulding','BEVEL');mod.width=.005;mod.segments=3
        U(oak,[(x,.613,.244),(x,.667,.215),(x,.688,.18),(x,.693,.054),(x,.764,-.054),(x,.896,-.129)],.026)
        for t in (1,-1):B(oak,x,.035,.206 if t==1 else -.27,.069,.07,.131,.006)
    B(oak,0,.44,.03,1.7,.04,.44,.009)
    B(oak,0,.37,.2,1.7,.1,.025)
    B(oak,0,.71,-.225,1.7,.58,.03,.004,pitch=-.175)
    B(oak,0,1,-.275,1.7,.05,.065,.01)
    B(oak,0,.25,-.2,1.7,.34,.025)
    B(oak,0,.6,-.305,1.6,.02,.1)
    B(oak,0,.64,-.35,1.6,.08,.012)
    B(velvet,0,.48,.04,1.64,.04,.38,.018)
    R(velvet,(-.8,.479,.23),(.8,.479,.23),.003)
    f=frame()
    binding=P('bookcloth',(.045,.018,.014),.61)
    B(paper,.003,.026,0,.182,.04,.252)
    for h in (.003,.049):B(binding,0,h,0,.19,.006,.26)
    B(binding,-.092,.026,0,.008,.052,.26)
    B(brass,0,.0522,0,.005,.001,.083,0)
    B(brass,0,.0522,-.019,.044,.001,.005,0)
    grid(brass,2,12,lambda u,v:(.028+.014*u+.008*sin(v*4),.024-.022*min(1,v*3)-.042*max(0,(v-.73)/.27),.117+.111*v),.001)
    move(f,-.42,.5,.07,.42)
