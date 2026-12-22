# Panels, sweeps, lathes and cushions for the car. Pure numpy; Blender is only asked for the triangulation.
# Car frame: x to the car's left, u rearward from the front axle, z up. In Blender y is u.
import numpy as np
from mathutils.geometry import delaunay_2d_cdt
from mathutils import Vector
pi=np.pi

def pchip(xs,ys):
    x=np.asarray(xs,float);y=np.asarray(ys,float);h=np.diff(x);d=np.diff(y)/h;m=np.zeros_like(y)
    for i in range(1,len(x)-1):
        if d[i-1]*d[i]>0:
            a,b=2*h[i]+h[i-1],h[i]+2*h[i-1];m[i]=(a+b)/(a/d[i-1]+b/d[i])
    m[0],m[-1]=d[0],d[-1]
    def f(q):
        q=np.asarray(q,float);i=np.clip(np.searchsorted(x,q)-1,0,len(h)-1);t=(q-x[i])/h[i]
        lo,hi=t<0,t>1;t0=np.clip(t,0,1)
        r=(1+2*t0)*(1-t0)**2*y[i]+t0*(1-t0)**2*h[i]*m[i]+t0**2*(3-2*t0)*y[i+1]+t0**2*(t0-1)*h[i]*m[i+1]
        return np.where(lo,y[0]+(q-x[0])*m[0],np.where(hi,y[-1]+(q-x[-1])*m[-1],r))
    return f
def smooth(x,a,b):
    t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
def smax(a,b,r):
    """Intersection with a round edge of radius r."""
    u=np.maximum(r+a,0);v=np.maximum(r+b,0)
    return np.minimum(-r,np.maximum(a,b))+np.hypot(u,v)

# ---------------------------------------------------------------- outlines
def rnd(pts,rad,seg=.012,closed=True,q=.40):
    """A polygon with its corners rounded. rad: one radius or one per corner."""
    p=np.asarray(pts,float);n=len(p);rad=np.broadcast_to(np.asarray(rad,float),(n,));out=[]
    for i in range(n):
        if not closed and i in(0,n-1):out.append(p[i]);continue
        a,b,c=p[i-1],p[i],p[(i+1)%n];r=rad[i]
        d1=a-b;l1=np.linalg.norm(d1);d1/=l1;d2=c-b;l2=np.linalg.norm(d2);d2/=l2
        ang=np.arccos(np.clip(d1@d2,-1,1))
        if r<1e-4 or ang>pi-.02:out.append(b);continue
        t=min(r/np.tan(ang/2),.49*l1,.49*l2);r=t*np.tan(ang/2)
        s,e=b+d1*t,b+d2*t;m=d1+d2;m/=np.linalg.norm(m);cen=b+m*(r/np.sin(ang/2))
        a0=np.arctan2(*(s-cen)[::-1]);a1=np.arctan2(*(e-cen)[::-1]);da=(a1-a0+pi)%(2*pi)-pi
        k=max(2,int(np.ceil(abs(da)*max(.35/abs(da),1)/.3)),int(np.ceil(abs(da)/q)),min(14,int(abs(da)*r/seg)))
        for j in range(k+1):
            f=a0+da*j/k;out.append(cen+r*np.array([np.cos(f),np.sin(f)]))
    q=[out[0]]
    for v in out[1:]:
        if np.linalg.norm(v-q[-1])>1e-4:q.append(v)
    if closed and np.linalg.norm(q[0]-q[-1])<1e-4:q.pop()
    return np.array(q)
def dense(p,step=.05,closed=True):
    out=[];n=len(p)
    for i in range(n if closed else n-1):
        a,b=p[i],p[(i+1)%n];k=max(1,int(np.ceil(np.linalg.norm(b-a)/step)))
        for j in range(k):out.append(a+(b-a)*j/k)
    if not closed:out.append(p[-1])
    return np.array(out)
def spline(pts,n):
    """Catmull-Rom through points, n samples, by chord length."""
    p=np.asarray(pts,float);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];q=np.linspace(0,s[-1],n)
    m=np.gradient(p,s,axis=0);i=np.clip(np.searchsorted(s,q)-1,0,len(s)-2);h=(s[i+1]-s[i])[:,None];t=((q-s[i])[:,None])/h
    return (1+2*t)*(1-t)**2*p[i]+t*(1-t)**2*h*m[i]+t**2*(3-2*t)*p[i+1]+t**2*(t-1)*h*m[i+1]
def area(p):
    x,y=p[:,0],p[:,1];return .5*np.sum(x*np.roll(y,-1)-y*np.roll(x,-1))
def ccw(p):return p if area(p)>0 else p[::-1].copy()
def inset(p,d):
    """Moved to the left of its travel by d: inward for a counter-clockwise loop."""
    a=np.roll(p,1,0);b=np.roll(p,-1,0);e1=p-a;e2=b-p
    e1/=np.linalg.norm(e1,axis=1)[:,None]+1e-12;e2/=np.linalg.norm(e2,axis=1)[:,None]+1e-12
    n1=np.c_[-e1[:,1],e1[:,0]];n2=np.c_[-e2[:,1],e2[:,0]];m=n1+n2;m/=np.linalg.norm(m,axis=1)[:,None]+1e-12
    c=np.clip(np.sum(m*n1,1),.4,1);return p+m*(d/c)[:,None]
def inside(p,q):
    x,y=q[:,0][:,None],q[:,1][:,None];x0,y0=p[:,0],p[:,1];x1,y1=np.roll(x0,-1),np.roll(y0,-1)
    with np.errstate(divide='ignore',invalid='ignore'):
        c=((y0>y)!=(y1>y))&(x<(x1-x0)*(y-y0)/(y1-y0)+x0)
    return c.sum(1)%2==1
def away(p,q):
    a=p[None];b=np.roll(p,-1,0)[None]-a;v=q[:,None]-a
    t=np.clip((v*b).sum(2)/((b*b).sum(2)+1e-15),0,1)[...,None];return np.linalg.norm(v-t*b,axis=2).min(1)

# ---------------------------------------------------------------- parts
class Part:
    def __init__(s,name,mat,v,f,n=None,uv=None,sharp=35,atlas=None,twin=False):
        s.name=name;s.mat=mat;s.v=np.asarray(v,float);s.f=[tuple(int(i) for i in q) for q in f];s.n=None if n is None else np.asarray(n,float)
        s.uv=None if uv is None else np.asarray(uv,float);s.sharp=sharp;s.atlas=atlas;s.twin=twin;s.node=None
    def mirror(s,name=None):
        k=np.array([-1,1,1]);p=Part(name or s.name+'_r',s.mat,s.v*k,[q[::-1] for q in s.f],None if s.n is None else s.n*k,s.uv,s.sharp,s.atlas,True)
        p.node=s.node;p.src=s
        if getattr(s,'wrapu',False):p.uv=p.uv*[-1,1]
        return p
    def move(s,x=0,u=0,z=0):s.v=s.v+np.array([x,u,z]);return s
    def rot(s,axis,a,about=(0,0,0)):
        c,k=np.cos(a),np.sin(a);R={'x':[[1,0,0],[0,c,-k],[0,k,c]],'u':[[c,0,k],[0,1,0],[-k,0,c]],'z':[[c,-k,0],[k,c,0],[0,0,1]]}[axis];R=np.array(R);o=np.array(about,float)
        s.v=(s.v-o)@R.T+o
        if s.n is not None:s.n=s.n@R.T
        return s
    def tris(s):return sum(len(q)-2 for q in s.f)
def join(name,mat,parts):
    v=[];f=[];n=0
    for p in parts:v.append(p.v);f+=[tuple(i+n for i in q) for q in p.f];n+=len(p.v)
    uv=np.vstack([p.uv for p in parts]) if all(p.uv is not None for p in parts) else None
    nn=np.vstack([p.n for p in parts]) if all(p.n is not None for p in parts) else None
    return Part(name,mat,np.vstack(v),f,nn,uv,parts[0].sharp)

class Chart:
    """2D -> rays -> the body's surface F=0. rays(a,b) gives origins inside and outward directions."""
    def __init__(s,F,rays,reach=.9):s.F=F;s.rays=rays;s.reach=reach
    def at(s,p,off=0.):
        p=np.asarray(p,float);o,d=s.rays(p[:,0],p[:,1]);lo=np.zeros(len(p));hi=np.full(len(p),s.reach)
        # The last crossing going out, found from outside: step in until under the surface.
        k=60;t=np.linspace(s.reach,0,k);val=np.stack([s.F(*(o+d*x).T) for x in t]);ins=val<0;first=np.argmax(ins,0)
        first=np.where(ins.any(0),first,k-1);lo=t[first];hi=t[np.maximum(first-1,0)]
        for _ in range(34):
            m=(lo+hi)/2;i=s.F(*(o+d*m[:,None]).T)<0;lo=np.where(i,m,lo);hi=np.where(i,hi,m)
        P=o+d*((lo+hi)/2)[:,None];e=6e-4;N=np.stack([s.F(*(P+np.eye(3)[j]*e).T)-s.F(*(P-np.eye(3)[j]*e).T) for j in range(3)],1)
        N/=np.linalg.norm(N,axis=1)[:,None]
        off=np.asarray(off,float);return P+N*(off[:,None] if off.ndim else off),N

def cdt(loops,extra):
    pts=np.vstack([*loops,extra]) if len(extra) else np.vstack(loops);edges=[];k=0
    for l in loops:
        n=len(l);edges+=[(k+i,k+(i+1)%n) for i in range(n)];k+=n
    v,e,f,ov,oe,of=delaunay_2d_cdt([Vector((float(a),float(b))) for a,b in pts],edges,[],0,1e-7,True)
    v=np.array([(a.x,a.y) for a in v]);f=np.array([t for t in f if len(t)==3])
    c=v[f].mean(1);ok=inside(loops[0],c)
    for h in loops[1:]:ok&=~inside(h,c)
    # Where each given point went.
    where=np.zeros(len(pts),int)
    for i,o in enumerate(ov):
        for j in o:where[j]=i
    return v,f[ok],where

def panel(name,mat,chart,outline,holes=(),h=.045,r=.0025,depth=.011,lip=0,off=0.,flip=False,rows=(),cols=(),bump=None,uvk=(1,1),skip=(),pts=None,atlas=None,step=.09,sharp=35):
    """A pressed sheet laid on the body: true normals inside, a rolled edge, a return flange and a lip under its neighbour.
    skip: loops (0 the outline, 1.. the holes) left without an edge. bump(a,b): how far it stands off the surface."""
    out=dense(ccw(np.asarray(outline)),step);hs=[dense(ccw(np.asarray(q)),step)[::-1] for q in holes]
    edges=[out,*hs];rings=[l if i in skip or r==0 else inset(l,r) for i,l in enumerate(edges)]
    lo,hi=out.min(0),out.max(0);gx=np.arange(lo[0]+h/2,hi[0],h);gz=np.arange(lo[1]+h*.43,hi[1],h*.866);g=[]
    for j,z in enumerate(gz):g.append(np.c_[gx+(h/2 if j%2 else 0),np.full(len(gx),z)])
    g=np.vstack(g) if g else np.zeros((0,2));ex=[]
    for z in rows:ex.append(np.c_[np.arange(lo[0]+.01,hi[0],h*.8),np.full(len(np.arange(lo[0]+.01,hi[0],h*.8)),z)])
    for x in cols:ex.append(np.c_[np.full(len(np.arange(lo[1]+.01,hi[1],h*.8)),x),np.arange(lo[1]+.01,hi[1],h*.8)])
    for z in rows:g=g[np.abs(g[:,1]-z)>h*.4]
    for x in cols:g=g[np.abs(g[:,0]-x)>h*.4]
    if pts is not None:
        q=np.asarray(pts,float)
        if len(g):g=g[np.sqrt(((g[:,None]-q[None])**2).sum(2)).min(1)>h*.42]
        ex.append(q)
    g=np.vstack([g,*ex])
    if len(g):
        ok=inside(rings[0],g)&(away(rings[0],g)>min(h*.33,.007))
        for q in rings[1:]:ok&=~inside(q[::-1],g)&(away(q,g)>min(h*.33,.007))
        g=g[ok]
    v2,f,where=cdt(rings,g)
    def at(p,o=0.):
        k=off+(bump(p[:,0],p[:,1]) if bump else 0)
        P,N=chart.at(p,k)
        if bump:
            e=1.5e-3
            def q(a,b):
                t=p+np.array([a,b]);return chart.at(t,off+bump(t[:,0],t[:,1]))[0]
            M=np.cross(q(e,0)-q(-e,0),q(0,e)-q(0,-e));M/=np.linalg.norm(M,axis=1)[:,None]+1e-15;N=np.where((M*N).sum(1)[:,None]<0,-M,M)
        return P,(-N if flip else N)
    P,N=at(v2);V=[P];NN=[N];U=[v2*uvk];F=[]
    t=P[f];up=(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])*N[f].mean(1)).sum(1)>0
    F+=[tuple(q) if o else tuple(q[::-1]) for q,o in zip(f,up)];k=len(P);base=0
    for i,l in enumerate(edges):
        n=len(l);ia=where[base:base+n];base+=n
        if i in skip:continue
        A,Na=P[ia],N[ia];Q,Nq=at(l)
        if r==0:B0=A
        e=Q-A;e-=Nq*(e*Nq).sum(1)[:,None]
        if r==0:
            tq=np.roll(Q,-1,0)-np.roll(Q,1,0);e=np.cross(tq,Nq)
        e/=np.linalg.norm(e,axis=1)[:,None]+1e-12;rr=max(r,.0008)
        R=[(Q-e*rr*.29-Nq*rr*.29,(Nq+e)/2**.5),(Q-Nq*rr,e),(Q-Nq*depth,e)] if r else [(Q,e),(Q-Nq*depth,e)]
        if lip:R+=[(Q-Nq*depth,Nq),(Q+e*lip-Nq*depth,Nq)]
        start=k;d=0.
        for j,(X,Y) in enumerate(R):
            V.append(X);NN.append(Y);U.append((l-(inset(l,1.)-l)*(.002*(j+1)))*uvk);k+=n
        prev=ia;hard=len(R)-2 if lip else 99
        for j in range(len(R)):
            cur=np.arange(start+j*n,start+j*n+n)
            if not(j==0 and r==0) and j!=hard:
                F+=[(prev[a],cur[a],cur[(a+1)%n],prev[(a+1)%n]) for a in range(n)]
            prev=cur
    V=np.vstack(V);NN=np.vstack(NN);U=np.vstack(U)
    # Every face the way its normals look.
    F2=[]
    for q in F:
        p=V[list(q)];c=np.cross(p[1]-p[0],p[2]-p[0]) if len(q)==3 else np.cross(p[2]-p[0],p[3]-p[1])
        F2.append(q if c@NN[list(q)].mean(0)>0 else q[::-1])
    return Part(name,mat,V,F2,NN,U,sharp,atlas)

def sweep(name,mat,P,N,prof,closed=True,caps=True,sharp=35,uvk=1.,T=None):
    """prof: [(s,h)..] an open or closed section, s to the right of travel, h along N. Counter-clockwise faces out."""
    P=np.asarray(P,float);N=np.asarray(N,float);n=len(P);prof=np.asarray(prof,float);m=len(prof)
    if T is None:T=(np.roll(P,-1,0)-np.roll(P,1,0)) if closed else np.gradient(P,axis=0)
    T=T/np.linalg.norm(T,axis=1)[:,None];N=N-T*(N*T).sum(1)[:,None];N/=np.linalg.norm(N,axis=1)[:,None];S=np.cross(T,N)
    V=(P[:,None]+S[:,None]*prof[None,:,0,None]+N[:,None]*prof[None,:,1,None]).reshape(-1,3);F=[]
    ring=np.allclose(prof[0],prof[-1]);w=m-1
    if ring:V=V.reshape(n,m,3)[:,:-1].reshape(-1,3);m-=1
    for i in range(n if closed else n-1):
        j=(i+1)%n
        for a in range(w):
            b=(a+1)%m;F.append((i*m+a,i*m+b,j*m+b,j*m+a))
    if not closed and caps and ring:F+=[tuple(range(m))[::-1],tuple((n-1)*m+a for a in range(m))]
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];w2=np.r_[0,np.cumsum(np.linalg.norm(np.diff(prof,axis=0),axis=1))][:m]
    uv=np.stack(np.broadcast_arrays(s[:,None],w2[None]),2).reshape(-1,2)*uvk
    p=Part(name,mat,V,F,None,uv,sharp)
    if ring:
        orient(p,V-np.repeat(P,m,0))
        if not closed and caps:
            for j,d in((-2,-T[0]),(-1,T[-1])):
                a=p.v[list(p.f[j])];c=sum(np.cross(a[i]-a[0],a[i+1]-a[0]) for i in range(1,len(a)-1))
                if c@d<0:p.f[j]=p.f[j][::-1]
    return p
def orient(p,out):
    """Turned so that most faces look along `out` (one vector per vertex)."""
    s=0
    for q in p.f:
        a=p.v[list(q)];c=np.cross(a[1]-a[0],a[2]-a[0]);s+=c@out[list(q)].mean(0)
    if s<0:p.f=[q[::-1] for q in p.f]
    return p
def circle(r,n=10,cx=0,cy=0):
    a=np.linspace(0,2*pi,n+1);return np.c_[cx+r*np.cos(a),cy+r*np.sin(a)]
def tube(name,mat,pts,r,sides=8,samples=None,closed=False,sharp=50):
    p=spline(pts,samples) if samples else np.asarray(pts,float)
    if closed:T=np.roll(p,-1,0)-np.roll(p,1,0)
    else:T=np.gradient(p,axis=0)
    T/=np.linalg.norm(T,axis=1)[:,None];N=[np.cross(T[0],[0,0,1.]) if abs(T[0][2])<.9 else np.cross(T[0],[1.,0,0])]
    for i in range(1,len(p)):
        v=N[-1]-T[i]*(N[-1]@T[i]);N.append(v/np.linalg.norm(v))
    return sweep(name,mat,p,np.array(N),circle(r,sides),closed,True,sharp)
def lathe(name,mat,prof,seg=48,axis='x',at=(0,0,0),sharp=35,uvk=1.,a0=0.,a1=2*pi,face=None):
    """prof: [(radius, along)]. Turned about the axis through `at`; along grows with +axis."""
    prof=np.asarray(prof,float);m=len(prof);full=abs(a1-a0-2*pi)<1e-6;n=seg if full else seg+1;t=a0+(a1-a0)*np.arange(n)/seg
    c,s=np.cos(t)[:,None],np.sin(t)[:,None];r,l=prof[:,0][None],prof[:,1][None];o=np.ones_like(c)
    X=dict(x=(o*l,c*r,s*r),u=(s*r,o*l,c*r),z=(c*r,s*r,o*l))[axis]
    V=np.stack(np.broadcast_arrays(*X),2).reshape(-1,3)+np.array(at,float);F=[]
    for i in range(n if full else n-1):
        j=(i+1)%n
        for a in range(m-1):
            q=[i*m+a,i*m+a+1,j*m+a+1,j*m+a]
            if prof[a][0]<1e-7:q=[q[0],q[1],q[2]]
            elif prof[a+1][0]<1e-7:q=[q[0],q[1],q[3]]
            F.append(tuple(q))
    w=np.r_[0,np.cumsum(np.linalg.norm(np.diff(prof,axis=0),axis=1))]
    uv=np.stack(np.broadcast_arrays((t/(2*pi))[:,None]*prof[:,0].max()*2*pi,w[None]),2).reshape(-1,2)*uvk
    p=Part(name,mat,V,F,None,uv,sharp);k='xuz'.index(axis);D=V-np.array(at,float);D[:,k]=0
    if face in(1,-1):D=np.eye(3)[k][None]*face*np.ones((len(V),1))
    elif face is None:
        # Both ends and the rim of a turned thing look out: judged about its middle.
        D=V-np.array(at,float);mid=(prof[:,1].min()+prof[:,1].max())/2;D[:,k]-=mid
    return orient(p,D)
def box(name,mat,c,s,r=.004,seg=2,sharp=40):
    """A box about c, sides s, its edges rounded by r."""
    return cushion(name,mat,c,s,r,seg,1,sharp=sharp)
def cushion(name,mat,c,s,r,seg=4,n=8,f=None,sharp=80):
    """A rounded box with a grid on every face; f(P,Q) displaces (P about the centre, Q the direction out)."""
    hs=np.array(s,float)/2;r=min(r,hs.min()*.98);grid=[]
    for k in range(3):
        nk=n if np.isscalar(n) else n[k];a=np.asarray(nk,float) if not np.isscalar(nk) else np.linspace(-hs[k]+r,hs[k]-r,nk+1);t=np.linspace(0,pi/4,seg+1)[1:]
        lo=[(-hs[k]+r,-np.tan(x)) for x in t[::-1]];hi=[(hs[k]-r,np.tan(x)) for x in t];grid.append(np.array(lo+[(x,0) for x in a]+hi))
    V=[];F=[];key={}
    def vert(core,d):
        q=core+r*d/np.linalg.norm(d);k=tuple(np.round(q,6))
        if k not in key:key[k]=len(V);V.append((q,d/np.linalg.norm(d)))
        return key[k]
    for ax in range(3):
        i,j=[(1,2),(2,0),(0,1)][ax]
        for sg in(-1,1):
            gi,gj=grid[i],grid[j];idx=np.zeros((len(gi),len(gj)),int)
            for a,(ca,da) in enumerate(gi):
                for b,(cb,db) in enumerate(gj):
                    core=np.zeros(3);core[ax]=sg*(hs[ax]-r);core[i]=ca;core[j]=cb;d=np.zeros(3);d[ax]=sg;d[i]=da;d[j]=db;idx[a,b]=vert(core,d)
            for a in range(len(gi)-1):
                for b in range(len(gj)-1):
                    q=(idx[a,b],idx[a+1,b],idx[a+1,b+1],idx[a,b+1]);q=q if sg>0 else q[::-1]
                    if len(set(q))==4:F.append(q)
                    elif len(set(q))==3:F.append(tuple(dict.fromkeys(q)))
    P=np.array([v for v,_ in V]);D=np.array([d for _,d in V])
    if f is not None:P=f(P,D)
    a=np.abs(D);ax=a.argmax(1);uv=np.where((ax==0)[:,None],P[:,[1,2]],np.where((ax==1)[:,None],P[:,[0,2]],P[:,[0,1]]))
    return Part(name,mat,P+np.array(c,float),F,None,uv,sharp)

def split(p,test,name,mat):
    """Two surfaces out of one: the faces whose middle passes `test` become a part of `mat`."""
    keep=[];go=[]
    for q in p.f:(go if test(*p.v[list(q)].mean(0)) else keep).append(q)
    out=[]
    for f,n,m in((keep,p.name,p.mat),(go,name,mat)):
        ids=sorted({i for q in f for i in q});k={i:j for j,i in enumerate(ids)};out.append(Part(n,m,p.v[ids],[tuple(k[i] for i in q) for q in f],None,p.uv[ids],p.sharp))
    return out
