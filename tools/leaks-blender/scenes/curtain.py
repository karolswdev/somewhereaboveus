from math import *
import bpy, bmesh, glob, os
from mathutils import Vector
MAXTEX=384
TEX={'arm':128,'orm':128,'nor':192,'rough':128}
BUDGET=10000

BUDGET=10900
MAXTEX=288
VIEW=(.64,.77,1)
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
    pine=T('white_planks_clean',1.18)
    linen=T('cotton_jersey',.43)
    cover=T('rough_linen',.37,tint=(.13,.185,.34))
    for s in S:
        B(pine,s*.47,.3,0,.028,.14,1.9)
        for z,h in ((-.97,1.06),(.97,.66)):
            B(pine,.47*s,h/2,z,.055,h,.055,.005)
            H(pine,.47*s,h,z,[(.021,-.007),(.034,.006),(.042,.03),(.035,.05),(.022,.067),(0,.072)],14)
    for z,b,t in ((-.97,.38,1.15),(.97,.26,.71)):
        L.sheet(pine,[(x,y,z) for x,y in [(-.45,b),(.45,b),(.45,t-.135),(.3,t-.048),(0,t),(-.3,t-.048),(-.45,t-.135)]],thick=.032)
    B(linen,0,.46,0,.9,.2,1.88,.047)
    def bed(u,v,fold=False):
        a=u*2-1
        z=(-.4+.2*v if fold else -.34+1.275*v)+.023*sin(5*u+.3)*(1-v)
        k=abs(a)
        hang=max(0,(k-.72)/.28)
        x=copysign(.44*min(1,k/.72)+.084*sin(1.54*hang)+hang*.009*sin(25*v+2*u),a)
        y=.634-.024*k*k-(.189 if fold else .31)*hang**2+.005*sin(14*u+9*v)+.005*cos(21*v+4*u)
        if fold:
            x*=1.025;y+=.019+.013*sin(v*pi)
        return x,y,z
    grid(cover,28,21,bed,.019)
    grid(linen,28,6,lambda u,v:bed(u,v,True),.012)
    def pillow(u,v,s):
        x,z=u*2-1,v*2-1
        k=(max(0,(1-x*x)*(1-z*z)))**.52
        return (.318*x*(.95+.05*z*z),.647+s*(.002+.088*k)+.005*sin(24*u+v*5),-.68+.206*z*(.96+.04*x*x))
    for s in S:grid(linen,16,10,lambda u,v:pillow(u,v,s),.009)
    fit(L.model('ClassicNightstand_01'),-.86,0,-.76,.45,.55,.41)
    L.place(L.model('desk_lamp_arm_01'),-.826,.55,-.946,yaw=-2.19,s=.66)
