# Modelling kit for set C. Everything is drawn in the game's own frame (x right, y up, z toward the viewer, metres);
# finish() turns it for Blender, lays every part out on an atlas, bakes its procedural surface and exports a GLB.
import bpy,bmesh,math,os,sys
import numpy as np
from mathutils import Vector,Matrix
from mathutils.geometry import delaunay_2d_cdt
pi=math.pi;sin,cos=np.sin,np.cos
here=os.path.dirname(os.path.abspath(__file__));TEX=os.path.join(here,'..','tex')
parts=[];rng=np.random.default_rng(7);_node=[''];_atlas=['a']
A3=lambda p:np.asarray(p,float)
def node(n=''):_node[0]=n
def atlas(n='a'):_atlas[0]=n
def smooth(x,a,b):t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
def axm(ax,a):
    if isinstance(ax,str):ax={'x':(1,0,0),'y':(0,1,0),'z':(0,0,1)}[ax]
    return np.array(Matrix.Rotation(a,3,Vector(ax)))
class Part:
    def __init__(s,mat,v,f,uv,sharp=35,add=True,dens=1.):
        s.mat=mat;s.v=A3(v);s.f=[tuple(int(i) for i in q) for q in f];s.uv=A3(uv);s.sharp=sharp;s.node=_node[0];s.atlas=_atlas[0];s.dens=dens;s.off=rng.random(2)*3;s.auv=None;s.flat=True;s.n=None
        if add:parts.append(s)
    def rot(s,ax,a,about=(0,0,0)):
        R=axm(ax,a);about=A3(about);s.v=(s.v-about)@R.T+about;return s
    def move(s,x=0,y=0,z=0):s.v=s.v+[x,y,z];return s
    def map(s,fn):s.v=A3(fn(s.v));return s
    def basis(s,o,X,Y,Z):s.v=A3(o)+s.v@np.array([X,Y,Z],float);return s
    def set(s,**k):
        for a,b in k.items():setattr(s,a,b)
        return s
    def flip(s):
        k=0
        for q in s.f:
            for a in(s.uv,s.auv):
                if a is not None:a[k:k+len(q)]=a[k:k+len(q)][::-1].copy()
            k+=len(q)
        s.f=[q[::-1] for q in s.f];return s
    def tris(s):return sum(len(q)-2 for q in s.f)
class Group(list):
    """What is added between two moments, to be moved as one."""
    def __enter__(s):s.k=len(parts);return s
    def __exit__(s,*a):s[:]=parts[s.k:]
    def rot(s,*a,**k):
        for p in s:p.rot(*a,**k)
        return s
    def move(s,*a,**k):
        for p in s:p.move(*a,**k)
        return s
    def basis(s,*a):
        for p in s:p.basis(*a)
        return s
    def map(s,fn):
        for p in s:p.map(fn)
        return s
# ---------------------------------------------------------------- lines
def spline(pts,k=8,closed=False):
    p=A3(pts);n=len(p);out=[]
    if n<3:return np.linspace(p[0],p[-1],k+1)
    g=(lambda i:p[i%n]) if closed else (lambda i:p[i] if 0<=i<n else (2*p[0]-p[1] if i<0 else 2*p[-1]-p[-2]))
    for i in range(n if closed else n-1):
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2);t1=np.linalg.norm(b-a)**.5+1e-9;t2=t1+np.linalg.norm(c-b)**.5+1e-9;t3=t2+np.linalg.norm(d-c)**.5+1e-9
        for t in np.linspace(t1,t2,k,endpoint=False):
            A1=(t1-t)/t1*a+t/t1*b;A2=(t2-t)/(t2-t1)*b+(t-t1)/(t2-t1)*c;A3_=(t3-t)/(t3-t2)*c+(t-t2)/(t3-t2)*d
            B1=(t2-t)/t2*A1+t/t2*A2;B2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3_;out.append((t2-t)/(t2-t1)*B1+(t-t1)/(t2-t1)*B2)
    if not closed:out.append(p[-1])
    return np.array(out)
def rnd(pts,rad,k=5,closed=True):
    p=A3(pts);n=len(p);rad=np.broadcast_to(np.asarray(rad,float),(n,));out=[]
    for i in range(n):
        if not closed and i in(0,n-1):out.append(p[i]);continue
        a,b,c=p[i-1],p[i],p[(i+1)%n];d1=a-b;l1=np.linalg.norm(d1);d1=d1/l1;d2=c-b;l2=np.linalg.norm(d2);d2=d2/l2
        ang=math.acos(max(-1,min(1,d1@d2)))
        if rad[i]<1e-5 or ang>pi-.02:out.append(b);continue
        t=min(rad[i]/math.tan(ang/2),.49*l1,.49*l2);s,e=b+d1*t,b+d2*t
        for q in np.linspace(0,1,k+1):
            w=1/math.sin(ang/2)*0+math.sin(ang/2);out.append(((1-q)**2*s+2*q*(1-q)*w*b+q*q*e)/((1-q)**2+2*q*(1-q)*w+q*q))
    return np.array(out)
def circle(r,n,ry=None):a=np.linspace(0,2*pi,n,endpoint=False);return np.c_[r*cos(a),(ry or r)*sin(a)]
def clen(p):return np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
# ---------------------------------------------------------------- surfaces
def grid(mat,P,cu=False,cv=False,flip=False,sharp=35,uv=None,caps=(None,None),**k):
    """P[i,j]: i runs along u, j along v. cu/cv: closed that way. Vertices that coincide in a row become one."""
    P=A3(P);nu,nv=P.shape[:2];U=np.concatenate([P,P[:1]],0) if cu else P;V=np.concatenate([P,P[:,:1]],1) if cv else P
    if uv is None:
        du=np.linalg.norm(np.diff(U,axis=0),axis=2).max(1);dv=np.linalg.norm(np.diff(V,axis=1),axis=2).max(0);u,v=np.r_[0,np.cumsum(du)],np.r_[0,np.cumsum(dv)];uv=np.stack(np.meshgrid(u,v,indexing='ij'),-1)
    idx=np.arange(nu*nv).reshape(nu,nv)
    for j in range(nv):
        if np.ptp(P[:,j],0).max()<1e-7:idx[:,j]=idx[0,j]
    for i in range(nu):
        if np.ptp(P[i],0).max()<1e-7:idx[i]=idx[i,0]
    F=[];T=[]
    for i in range(nu if cu else nu-1):
        for j in range(nv if cv else nv-1):
            a=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)];q=[];t=[]
            if flip:a=a[::-1]
            for x,y in a:
                w=idx[x%nu,y%nv]
                if w in q:continue
                q.append(w);t.append(uv[x,y])
            if len(q)>2:F.append(q);T+=t
    v=P.reshape(-1,3);T=np.array(T)
    for e,c in zip((0,-1),caps):          # flat ends across v at u=0 / u=end
        if c is None:continue
        ring=idx[e,:];o=v[ring].mean(0);d=v[ring]-o;x=d[0]/max(np.linalg.norm(d[0]),1e-9);nn=np.cross(d[0],d[len(d)//4]);nn/=max(np.linalg.norm(nn),1e-9);y=np.cross(nn,x);q=list(ring);t=np.c_[d@x,d@y]-[0,.7]
        if (e==0)==flip:q=q[::-1];t=t[::-1]
        F.append(q);T=np.vstack([T,t])
    used=np.unique(np.concatenate([np.array(q) for q in F]));m=-np.ones(len(v),int);m[used]=np.arange(len(used))
    return Part(mat,v[used],[m[np.array(q)] for q in F],T,sharp,**k)
def lathe(mat,prof,n=32,at=(0,0,0),ax='y',sharp=35,a0=0,a1=None,flip=False,**k):
    """prof: (radius, height), bottom to top seen from outside. ax: which way its height points ('-z' too, or a vector)."""
    pr=A3(prof);full=a1 is None;a=np.linspace(a0,2*pi if full else a1,n,endpoint=not full)
    P=np.stack([np.stack([r*sin(a),np.full(len(a),h),r*cos(a)],-1) for r,h in pr],1)
    p=grid(mat,P,cu=full,sharp=sharp,flip=flip,**k);p.flat=False
    if not(isinstance(ax,str) and ax=='y'):
        d=Vector({'x':(1,0,0),'z':(0,0,1),'-x':(-1,0,0),'-z':(0,0,-1),'-y':(0,-1,0)}.get(ax,ax) if isinstance(ax,str) else ax).normalized();p.v=p.v@np.array(Vector((0,1,0)).rotation_difference(d).to_matrix()).T
    return p.move(*at)
def turned(mat,a,b,prof,n=16,**k):
    """A turned stick from a to b; prof: (how far along 0..1, radius)."""
    a,b=A3(a),A3(b);l=np.linalg.norm(b-a);p=lathe(mat,[(0,0)]*(prof[0][1]>1e-6)+[(r,t*l) for t,r in prof]+[(0,l)]*(prof[-1][1]>1e-6),n,a,(b-a)/l,**k);p.uv=p.uv[:,::-1];return p
def frames(p,closed=False,ref=None):
    n=len(p);t=np.array([(p[(i+1)%n] if closed or i<n-1 else p[i])-(p[i-1] if closed or i>0 else p[i]) for i in range(n)]);t/=np.linalg.norm(t,axis=1)[:,None]
    if ref is None:ref=np.eye(3)[np.argmin(np.abs(t[0]))]
    N=[];x=A3(ref)-t[0]*(t[0]@A3(ref));x/=np.linalg.norm(x)
    for i in range(n):x=x-t[i]*(t[i]@x);x/=np.linalg.norm(x);N.append(x)
    N=np.array(N)
    if closed:                               # spread the twist
        e=N[-1]-t[0]*(t[0]@N[-1]);e/=np.linalg.norm(e);w=math.atan2(np.cross(N[0],e)@t[0],N[0]@e);
        for i in range(n):N[i]=np.array(Matrix.Rotation(-w*i/n,3,Vector(t[i])))@N[i]
    return t,N,np.cross(t,N)
def tube(mat,pts,r=.005,n=8,k=0,closed=False,ends='round',sharp=50,**kw):
    p=spline(pts,k,closed) if k else A3(pts);m=len(p);t,N,B=frames(p,closed);R=np.broadcast_to(np.asarray(r(np.linspace(0,1,m)) if callable(r) else r,float),(m,));a=np.linspace(0,2*pi,n,endpoint=False)
    ring=lambda c,N,B,r:c+r*(cos(a)[:,None]*N+sin(a)[:,None]*B)
    P=[ring(p[i],N[i],B[i],R[i]) for i in range(m)]
    if not closed and ends=='round':
        P=[ring(p[0]-t[0]*R[0]*math.sin(q),N[0],B[0],R[0]*math.cos(q)) for q in(pi/2,1.05,.55)]+P+[ring(p[-1]+t[-1]*R[-1]*math.sin(q),N[-1],B[-1],R[-1]*math.cos(q)) for q in(.55,1.05,pi/2)]
    q=grid(mat,np.array(P),cu=closed,cv=True,sharp=sharp,flip=True,caps=(1,1) if not closed and ends=='flat' else (None,None),**kw);q.flat=False;return q
def sweep(mat,sec,path,ref,closed=False,secclosed=True,sharp=35,flip=False,caps=True,**k):
    """A section (a along ref-ish, b along t x ref) carried along a line, mitred at its corners."""
    p=A3(path);n=len(p);sec=A3(sec);out=[];x,y=sec.T;ccw=(not secclosed) or (x*np.roll(y,-1)-y*np.roll(x,-1)).sum()>0;flip=ccw!=flip
    refs=np.broadcast_to(A3(ref),(n,3))
    for i in range(n):
        d0=p[i]-p[i-1] if closed or i>0 else p[1]-p[0];d1=p[(i+1)%n]-p[i] if closed or i<n-1 else d0
        d0=d0/np.linalg.norm(d0);d1=d1/np.linalg.norm(d1);t=d0+d1;t/=np.linalg.norm(t);r=refs[i]-t*(refs[i]@t);r/=np.linalg.norm(r);b=np.cross(t,r)
        # stretch across the mitre
        e=d1-d0;c=max(t@d0,.2);R=np.outer(sec[:,0],r)+np.outer(sec[:,1],b)
        if np.linalg.norm(e)>1e-6:e/=np.linalg.norm(e);R=R+np.outer(R@e,e)*(1/c-1)
        out.append(p[i]+R)
    return grid(mat,np.array(out),cu=closed,cv=secclosed,sharp=sharp,flip=flip,caps=(1,1) if caps and not closed and secclosed else (None,None),**k)
def boxuv(v,f,grain,norm=None):
    g=grain;o=[i for i in range(3) if i!=g];T=[]
    for q in f:
        p=v[list(q)];nn=np.zeros(3)
        for i in range(1,len(p)-1):nn+=np.cross(p[i]-p[0],p[i+1]-p[0])
        a=int(np.argmax(np.abs(nn)*[1.0001,1.0002,1]));s=1 if nn[a]>=0 else -1
        if a==g:t=np.c_[p[:,o[0]]*s,p[:,o[1]]]
        else:
            w=[i for i in o if i!=a][0];t=np.c_[p[:,g],p[:,w]*(s if ((g+1)%3==w)==((w+1)%3==a) else -s)]
        T.append(t+[0,(2*a+(s>0))*3.] if norm else t)      # on the atlas no two sides may touch, or they would be laid over one another
    return np.vstack(T)
def solid(mat,bm,grain=0,sharp=35,**k):
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.verts.ensure_lookup_table();bm.verts.index_update();v=np.array([tuple(q.co) for q in bm.verts]);f=[[l.index for l in q.verts] for q in bm.faces];bm.free()
    p=Part(mat,v,f,boxuv(v,f,grain),sharp,**k);p.auv=boxuv(v,f,grain,True);return p
def bevel(bm,r,seg,ang=20):
    if r>0:
        e=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>math.radians(ang)]
        bmesh.ops.bevel(bm,geom=e,offset=r,segments=seg,profile=.5,affect='EDGES',clamp_overlap=True)
def box(mat,c,s,r=.002,seg=2,grain=None,rot=None,taper=None,**k):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    for q in bm.verts:
        w=1. if taper is None or q.co.y>0 else taper;q.co=(q.co.x*s[0]*w,q.co.y*s[1],q.co.z*s[2]*w)
    bevel(bm,min(r,.49*min(s)),seg);p=solid(mat,bm,int(np.argmax(s)) if grain is None else grain,**k)
    if rot:p.rot(*rot)
    return p.move(*c)
def prism(mat,out,d,r=.002,seg=2,grain=0,holes=(),at=(0,0,0),**k):
    """An outline [x,y] given depth d along z, centred on it."""
    rings=[A3(out)]+[A3(h) for h in holes];V=[];E=[];b=0
    for q in rings:
        n=len(q);V+=[Vector((x,y)) for x,y in q];E+=[(b+i,b+(i+1)%n) for i in range(n)];b+=n
    v2,_,fs,*_=delaunay_2d_cdt(V,E,[],1,1e-7)
    # 1: inside; holes are cut by the even-odd rule
    def inside(c,q):
        x,y=c;a=q;b=np.roll(q,-1,0);m=(a[:,1]>y)!=(b[:,1]>y);return (m&(x<(b[:,0]-a[:,0])*(y-a[:,1])/np.where(b[:,1]==a[:,1],1,b[:,1]-a[:,1])+a[:,0])).sum()%2==1
    bm=bmesh.new()
    if len(rings)==1:
        lo=[bm.verts.new((x,y,-d/2)) for x,y in rings[0]];hi=[bm.verts.new((x,y,d/2)) for x,y in rings[0]];bm.faces.new(lo[::-1]);bm.faces.new(hi);n=len(lo)
        for i in range(n):bm.faces.new((lo[i],lo[(i+1)%n],hi[(i+1)%n],hi[i]))
    else:
        W=np.array([tuple(q) for q in v2]);lo=[bm.verts.new((x,y,-d/2)) for x,y in W];hi=[bm.verts.new((x,y,d/2)) for x,y in W];keep=[]
        for t in fs:
            c=W[list(t)].mean(0)
            if inside(c,rings[0]) and not any(inside(c,h) for h in rings[1:]):keep.append(t)
        edge={}
        for t in keep:
            bm.faces.new([hi[i] for i in t]);bm.faces.new([lo[i] for i in t][::-1])
            for a,b in zip(t,list(t[1:])+[t[0]]):edge[(a,b)]=1
        for a,b in edge:
            if (b,a) not in edge:bm.faces.new((hi[a],lo[a],lo[b],hi[b]))
        for q in [q for q in bm.verts if not q.link_faces]:bm.verts.remove(q)
    bevel(bm,r,seg);return solid(mat,bm,grain,**k).move(*at)
def cushion(mat,c,s,r,n=(10,4,10),seg=4,shape=None,grain=0,rot=None,sharp=180,**k):
    """A rounded block with enough skin to be pushed about: shape(p, unit) -> p."""
    s=A3(s);bm=bmesh.new();ax=[]
    for i in range(3):
        h=s[i]/2;q=min(r,h*.999);e=h-q*(1-cos(np.linspace(0,pi/2,seg+1)));ax.append(np.unique(np.round(np.r_[-e,np.linspace(-(h-q),h-q,n[i]+1),e],7)))
    seen={}
    def vert(p):
        p=A3(p);k=tuple(np.round(p,6))
        if k not in seen:
            h=s/2;q=np.minimum(r,h*.999);i=np.clip(p,-(h-q),h-q);d=p-i;w=d/q
            # cube corner -> ball
            x,y,z=w;b=np.array([x*math.sqrt(max(0,1-y*y/2-z*z/2+y*y*z*z/3)),y*math.sqrt(max(0,1-z*z/2-x*x/2+z*z*x*x/3)),z*math.sqrt(max(0,1-x*x/2-y*y/2+x*x*y*y/3))])
            seen[k]=bm.verts.new(i+b*q)
        return seen[k]
    for a in range(3):
        u,v=[i for i in range(3) if i!=a]
        for sg in(-1,1):
            for i in range(len(ax[u])-1):
                for j in range(len(ax[v])-1):
                    q=[]
                    for x,y in((i,j),(i+1,j),(i+1,j+1),(i,j+1)):p=[0,0,0];p[a]=sg*s[a]/2;p[u]=ax[u][x];p[v]=ax[v][y];q.append(vert(p))
                    q=list(dict.fromkeys(q))
                    if len(q)>2:
                        try:bm.faces.new(q)
                        except ValueError:pass
    p=solid(mat,bm,grain,sharp,**k)
    if shape:p.v=A3(shape(p.v,p.v/(s/2)))
    if rot:p.rot(*rot)
    return p.move(*c)
def thicken(p,t,dens=.5,mat=None):
    """A cloth given a back and an edge: p is an open sheet."""
    n=vnorm(p);k=len(p.v);E={}
    for q in p.f:
        for a,b in zip(q,q[1:]+q[:1]):E[(a,b)]=E.get((a,b),0)+1
    rim=[(a,b) for a,b in E if (b,a) not in E];back=Part(mat or p.mat,p.v-n*t,[q[::-1] for q in p.f],np.vstack([p.uv[s:e][::-1] for s,e in spans(p)]),p.sharp,dens=dens);back.node=p.node;back.atlas=p.atlas
    loc={};c=0
    for q in p.f:
        for i in q:loc[i]=p.uv[c];c+=1
    v=[];f=[];uv=[]
    for a,b in rim:
        i=len(v);o=p.v;m=(n[a]+n[b])/2;v+=[o[a],o[b],o[b]-n[b]*t,o[a]-n[a]*t];f.append((i+1,i,i+3,i+2));l=np.linalg.norm(o[a]-o[b]);g=loc[b]-loc[a];g=A3([-g[1],g[0]])/max(np.linalg.norm(g),1e-9)*t;uv+=[loc[b],loc[a],loc[a]+g,loc[b]+g]
    r=Part(p.mat,v,f,uv,180,dens=3.);r.node=p.node;r.atlas=p.atlas;return p,back,r
def spans(p):
    c=0
    for q in p.f:yield c,c+len(q);c+=len(q)
def vnorm(p):
    n=np.zeros_like(p.v)
    for q in p.f:
        w=p.v[list(q)];m=sum((np.cross(w[i]-w[0],w[i+1]-w[0]) for i in range(1,len(q)-1)),np.zeros(3));n[list(q)]+=m
    return n/np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
def mirror(ps,ax=0):
    out=[]
    for p in list(ps):
        q=Part(p.mat,p.v*np.where(np.arange(3)==ax,-1,1),[f[::-1] for f in p.f],np.vstack([p.uv[a:b][::-1] for a,b in spans(p)]),p.sharp,dens=p.dens);q.node,q.atlas=p.node,p.atlas;out.append(q)
    return out
def helix(c,ax,r,l,turns,n=12):
    a=np.linspace(0,2*pi*turns,int(turns*n)+1);P=np.c_[r*cos(a),l*a/a[-1],r*sin(a)];d=Vector(ax).normalized();return A3(c)+P@np.array(Vector((0,1,0)).rotation_difference(d).to_matrix()).T
# ---------------------------------------------------------------- cloth
def drape(P,colliders,frames=60,pin=None,mass=.3,stiff=15,bend=.5,thick=.004,quality=8,friction=15,damp=5,rest=None,self_=True,air=1,gravity=1.,push=None,shrink=0,pressure=None,faces=None,moves=None):
    """P[i,j] sheet of points (or a flat list with faces=); colliders: Parts. Returns the points after `frames`."""
    s=bpy.context.scene;P=A3(P);sh=P.shape;s.gravity=(0,-9.81*gravity,0);s.render.fps=24;s.frame_start=1;s.frame_end=frames+2;s.frame_set(1);objs=[]
    if faces is None:
        nu,nv=sh[:2];I=np.arange(nu*nv).reshape(nu,nv);faces=[(I[i,j],I[i+1,j],I[i+1,j+1],I[i,j+1]) for i in range(nu-1) for j in range(nv-1)]
    m=bpy.data.meshes.new('cloth');m.from_pydata((rest if rest is not None else P).reshape(-1,3).tolist(),[],[tuple(map(int,q)) for q in faces]);o=bpy.data.objects.new('cloth',m);s.collection.objects.link(o)
    if rest is not None:
        o.shape_key_add(name='rest');k=o.shape_key_add(name='start');k.data.foreach_set('co',P.reshape(-1,3).ravel());k.value=1;o.active_shape_key_index=1
    c=o.modifiers.new('c','CLOTH');q=c.settings;q.quality=quality;q.mass=mass;q.tension_stiffness=q.compression_stiffness=stiff;q.shear_stiffness=stiff*.35;q.bending_stiffness=bend;q.tension_damping=q.compression_damping=damp;q.shear_damping=damp;q.bending_damping=.5;q.air_damping=air;q.shrink_min=shrink
    if rest is not None:q.rest_shape_key=o.data.shape_keys.key_blocks['rest']
    if pressure is not None:q.use_pressure=True;q.uniform_pressure_force=pressure
    c.point_cache.frame_start=1;c.point_cache.frame_end=frames+2
    z=c.collision_settings;z.distance_min=thick;z.use_self_collision=self_;z.self_distance_min=thick;z.collision_quality=4;z.self_friction=friction
    if pin is not None:
        g=o.vertex_groups.new(name='pin');w=np.asarray(pin,float).ravel()
        for i in np.nonzero(w>0)[0]:g.add([int(i)],float(w[i]),'REPLACE')
        q.vertex_group_mass='pin';q.pin_stiffness=1.
        if moves is not None:     # pinned points carried to where moves(P) puts them over the first half
            e=o.shape_key_add(name='go');e.data.foreach_set('co',A3(moves).reshape(-1,3).ravel());e.value=0;e.keyframe_insert('value',frame=1);e.value=1;e.keyframe_insert('value',frame=max(2,frames//2))
    for p in colliders:
        cm=bpy.data.meshes.new('hard');cm.from_pydata(p.v.tolist(),[],p.f);co=bpy.data.objects.new('hard',cm);s.collection.objects.link(co);x=co.modifiers.new('x','COLLISION');co.collision.thickness_outer=thick;co.collision.cloth_friction=friction;co.collision.damping=.5;objs.append(co)
    for f in range(1,frames+1):s.frame_set(f)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();out=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',out);e.to_mesh_clear()
    for x in [o]+objs:bpy.data.objects.remove(x)
    s.frame_set(1);out=out.reshape(sh);print('CLOTH ok',np.abs(out-P).max().round(3),'low',out.reshape(-1,3).min(0).round(3),out.reshape(-1,3).max(0).round(3));return out
def relax(P,k=1,w=.5):
    P=P.copy()
    for _ in range(k):
        Q=P.copy();Q[1:-1]+=w*((P[:-2]+P[2:])/2-P[1:-1]);P=Q.copy();P[:,1:-1]+=w*((Q[:,:-2]+Q[:,2:])/2-Q[:,1:-1])
    return P
def subdiv(P,k=2):
    """A sheet's points made k times as fine, smoothly."""
    f=lambda P:np.stack([spline(P[:,j],k) for j in range(P.shape[1])],1);return np.swapaxes(f(np.swapaxes(f(P),0,1)),0,1)
