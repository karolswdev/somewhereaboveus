# What the ordinary things are made with: sweeps, lathes, pressed and moulded shapes, each with its own unfolded
# charts in metres, so that a surface can be painted at the size it really is. Pure numpy, in the game's own frame:
# metres, x right, y up, +z toward whoever finds the thing.
import numpy as np
pi=np.pi
V=lambda *a:np.array(a,float)
unit=lambda v:np.asarray(v,float)/np.linalg.norm(v)

class Part:
    """v: vertices. f: faces, counter-clockwise from outside. uv: one per corner, metres. dens: how finely it is painted."""
    def __init__(s,mat,v,f,uv,sharp=40,dens=1.):
        s.mat=mat;s.v=np.asarray(v,float).reshape(-1,3);s.f=[tuple(int(i) for i in q) for q in f];s.uv=np.asarray(uv,float).reshape(-1,2)
        s.sharp=sharp;s.dens=dens;s.v0=None;s.src=None;s.cull=False;s.shade=1.
        assert len(s.uv)==sum(map(len,s.f)),(mat,len(s.uv),sum(map(len,s.f)))
    def copy(s):
        p=object.__new__(Part);p.__dict__.update(s.__dict__);p.v=s.v.copy();p.v0=None if s.v0 is None else s.v0.copy();return p
    def inst(s):
        """The same thing again: painted once, stood twice."""
        p=s.copy();p.src=s.src or s;return p
    def move(s,x=0,y=0,z=0):s.v=s.v+V(x,y,z);return s
    def turn(s,axis,a,about=(0,0,0)):return s.xf(rot(axis,a),about=about)
    def xf(s,R,at=(0,0,0),about=(0,0,0)):
        o=np.array(about,float);s.v=(s.v-o)@np.asarray(R).T+o+np.array(at,float);return s
    def size(s,k):s.v=s.v*np.asarray(k,float);return s
    def mirror(s,axis=0):
        s.v=s.v.copy();s.v[:,axis]*=-1;k=0;u=s.uv.copy();f=[]
        for q in s.f:n=len(q);u[k:k+n]=s.uv[k:k+n][::-1];f.append(q[::-1]);k+=n
        s.uv=u;s.f=f;s.src=None;return s
    def flip(s):
        k=0;u=s.uv.copy();f=[]
        for q in s.f:n=len(q);u[k:k+n]=s.uv[k:k+n][::-1];f.append(q[::-1]);k+=n
        s.uv=u;s.f=f;return s
    def bend(s,fn):s.v=np.asarray(fn(s.v),float);return s
    def set(s,**k):s.__dict__.update(k);return s
    def split(s,test):
        """Two parts out of one: the faces whose middle passes, and the rest."""
        out=[]
        for want in(True,False):
            f=[];u=[];k=0
            for q in s.f:
                if bool(test(*s.v[list(q)].mean(0)))==want:f.append(q);u.append(s.uv[k:k+len(q)])
                k+=len(q)
            ids=sorted({i for q in f for i in q});m={a:b for b,a in enumerate(ids)};p=Part(s.mat,s.v[ids],[tuple(m[i] for i in q) for q in f],np.vstack(u) if u else np.zeros((0,2)),s.sharp,s.dens);out.append(p)
        return out
    def tris(s):return sum(len(q)-2 for q in s.f)
class Heap(list):
    """Parts that go about together."""
    def add(s,*p):
        for q in p:s.extend(q) if isinstance(q,list) else s.append(q)
        return p[0]
    def move(s,*a,**k):[p.move(*a,**k) for p in s];return s
    def turn(s,*a,**k):[p.turn(*a,**k) for p in s];return s
    def xf(s,*a,**k):[p.xf(*a,**k) for p in s];return s
    def mark(s):
        for p in s:p.v0=p.v.copy()
        return s
    def inst(s):return Heap([p.inst() for p in s])
    def set(s,**k):[p.set(**k) for p in s];return s
def rot(axis,a):
    if isinstance(axis,str):axis=dict(x=(1,0,0),y=(0,1,0),z=(0,0,1))[axis]
    x,y,z=unit(axis);c,s=np.cos(a),np.sin(a);C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def to(d,spin=0.):
    """The turn that takes +y to d."""
    d=unit(d);a=np.cross([0,1,0],d);l=np.linalg.norm(a)
    R=np.eye(3) if l<1e-9 and d[1]>0 else rot('x',pi) if l<1e-9 else rot(a,np.arctan2(l,d[1]))
    return R@rot('y',spin)

# ---- lines and outlines
def pchip(xs,ys):
    x=np.asarray(xs,float);y=np.asarray(ys,float);h=np.diff(x);d=np.diff(y)/h;m=np.zeros_like(y)
    for i in range(1,len(x)-1):
        if d[i-1]*d[i]>0:a,b=2*h[i]+h[i-1],h[i]+2*h[i-1];m[i]=(a+b)/(a/d[i-1]+b/d[i])
    m[0],m[-1]=d[0],d[-1]
    def f(q):
        q=np.clip(np.asarray(q,float),x[0],x[-1]);i=np.clip(np.searchsorted(x,q)-1,0,len(h)-1);t=(q-x[i])/h[i]
        return (1+2*t)*(1-t)**2*y[i]+t*(1-t)**2*h[i]*m[i]+t**2*(3-2*t)*y[i+1]+t**2*(t-1)*h[i]*m[i+1]
    return f
def smooth(x,a,b):t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
def spline(pts,n,closed=False):
    """Centripetal Catmull-Rom through the points, n samples evenly by length."""
    p=np.asarray(pts,float)
    p=np.vstack([p[-1],p,p[0],p[1]]) if closed else np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]])
    out=[];K=24
    for i in range(1,len(p)-2):
        a,b,c,d=p[i-1:i+3];t0=0;t1=t0+max(np.linalg.norm(b-a),1e-9)**.5;t2=t1+max(np.linalg.norm(c-b),1e-9)**.5;t3=t2+max(np.linalg.norm(d-c),1e-9)**.5
        t=np.linspace(t1,t2,K,endpoint=False)[:,None]
        A1=(t1-t)/(t1-t0)*a+(t-t0)/(t1-t0)*b;A2=(t2-t)/(t2-t1)*b+(t-t1)/(t2-t1)*c;A3=(t3-t)/(t3-t2)*c+(t-t2)/(t3-t2)*d
        B1=(t2-t)/(t2-t0)*A1+(t-t0)/(t2-t0)*A2;B2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3;out.append((t2-t)/(t2-t1)*B1+(t-t1)/(t2-t1)*B2)
    q=np.vstack(out+[p[-2][None]]);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];w=np.linspace(0,s[-1],n+1)[:-1] if closed else np.linspace(0,s[-1],n)
    return np.stack([np.interp(w,s,q[:,k]) for k in range(q.shape[1])],1)
def dense(p,step,closed=False):
    p=np.asarray(p,float);out=[];n=len(p)
    for i in range(n if closed else n-1):
        a,b=p[i],p[(i+1)%n];k=max(1,int(np.ceil(np.linalg.norm(b-a)/step-1e-6)))
        for j in range(k):out.append(a+(b-a)*j/k)
    if not closed:out.append(p[-1])
    return np.array(out)
def rnd(pts,rad,k=4,closed=True):
    """A polygon with its corners rounded, k steps a right angle."""
    p=np.asarray(pts,float);n=len(p);rad=np.broadcast_to(np.asarray(rad,float),(n,));out=[]
    for i in range(n):
        if not closed and i in(0,n-1):out.append(p[i]);continue
        a,b,c=p[i-1],p[i],p[(i+1)%n];r=rad[i];d1=a-b;l1=np.linalg.norm(d1);d1=d1/l1;d2=c-b;l2=np.linalg.norm(d2);d2=d2/l2
        ang=np.arccos(np.clip(d1@d2,-1,1))
        if r<1e-6 or ang>pi-.02:out.append(b);continue
        t=min(r/np.tan(ang/2),.49*l1,.49*l2);r=t*np.tan(ang/2);m=unit(d1+d2);cen=b+m*(r/np.sin(ang/2));s,e=b+d1*t-cen,b+d2*t-cen
        w=np.arccos(np.clip(s@e/r/r,-1,1));m_=max(1,int(round(k*w/(pi/2))))
        for j in range(m_+1):f=j/m_;out.append(cen+(np.sin((1-f)*w)*s+np.sin(f*w)*e)/np.sin(w))
    return np.array(out)
def rect(w,h,r=0,k=3):
    p=[(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)];return rnd(p,r,k) if r else np.array(p,float)
def circle(r,n=12,ry=None,a0=0.):
    a=a0+np.arange(n)/n*2*pi;return np.c_[r*np.cos(a),(ry or r)*np.sin(a)]
def area(p):x,y=p[:,0],p[:,1];return .5*np.sum(x*np.roll(y,-1)-y*np.roll(x,-1))
def ccw(p):p=np.asarray(p,float);return p if area(p)>0 else p[::-1].copy()
def inset(p,d):
    a=np.roll(p,1,0);b=np.roll(p,-1,0);e1=p-a;e2=b-p;e1/=np.linalg.norm(e1,axis=1)[:,None]+1e-12;e2/=np.linalg.norm(e2,axis=1)[:,None]+1e-12
    n1=np.c_[-e1[:,1],e1[:,0]];n2=np.c_[-e2[:,1],e2[:,0]];m=n1+n2;m/=np.linalg.norm(m,axis=1)[:,None]+1e-12
    return p+m*(d/np.clip(np.sum(m*n1,1),.35,1))[:,None]

# ---- solids
CUT=.55
def _strip(nr,nc,S,T,wrap,k0=0):
    """Faces and charts of a grid of nr rings of nc points; S (nc+wrap) round, T (nr) along, cut to lengths."""
    F=[];U=[];q=T[-1]/max(1,np.ceil(T[-1]/CUT));w=S[-1]*1.0+.02
    for i in range(nr-1):
        c=int((T[i]+T[i+1])/2/q);o=V(c*w*1.0,-c*q)
        for j in range(nc if wrap else nc-1):
            b=(j+1)%nc;F.append((k0+i*nc+j,k0+i*nc+b,k0+(i+1)*nc+b,k0+(i+1)*nc+j))
            U+=[(S[j]+o[0],T[i]+o[1]),(S[j+1]+o[0],T[i]+o[1]),(S[j+1]+o[0],T[i+1]+o[1]),(S[j]+o[0],T[i+1]+o[1])]
    return F,U
def frames(p,closed=False,up=None):
    T=np.roll(p,-1,0)-np.roll(p,1,0) if closed else np.vstack([p[1]-p[0],p[2:]-p[:-2],p[-1]-p[-2]]) if len(p)>2 else np.vstack([p[1]-p[0]]*2)
    T=T/np.linalg.norm(T,axis=1)[:,None]
    if up is not None:
        up=np.broadcast_to(np.asarray(up,float),p.shape);N=up-T*(up*T).sum(1)[:,None];return T,N/np.linalg.norm(N,axis=1)[:,None]
    N=[np.cross(T[0],[0,1,0]) if abs(T[0][1])<.9 else np.cross(T[0],[1,0,0])];N[0]=unit(N[0])
    for i in range(1,len(p)):v=N[-1]-T[i]*(N[-1]@T[i]);N.append(unit(v))
    N=np.array(N)
    if closed:
        a=N[-1]-T[0]*(N[-1]@T[0]);a=unit(a);w=np.arctan2(np.cross(a,N[0])@T[0],a@N[0]);k=np.arange(len(p))/len(p)*w
        N=N*np.cos(k)[:,None]+np.cross(T,N)*np.sin(k)[:,None]
    return T,N
def sweep(mat,path,sect,closed=False,scale=None,caps='flat',up=None,sharp=40,dens=1.,step=.3,twist=0.):
    """A closed section [(s,n)..] (counter-clockwise) carried along a path; n lies along `up` where that is given.
    caps: flat, round or none; or a pair of them. scale: one or two numbers a point."""
    p=np.asarray(path,float);sc=None
    if scale is not None:
        sc=np.asarray(scale,float);sc=np.repeat(sc[:,None],2,1) if sc.ndim==1 else sc
    if step and not closed:
        q=[];w=[]
        for i in range(len(p)-1):
            k=max(1,int(np.ceil(np.linalg.norm(p[i+1]-p[i])/step-1e-6)))
            for j in range(k):q.append(p[i]+(p[i+1]-p[i])*j/k);w.append(None if sc is None else sc[i]+(sc[i+1]-sc[i])*j/k)
        q.append(p[-1]);w.append(None if sc is None else sc[-1]);p=np.array(q);sc=None if sc is None else np.array(w)
    if sc is None:sc=np.ones((len(p),2))
    T,N=frames(p,closed,up);sect=ccw(sect);nc=len(sect);ends=caps if isinstance(caps,(tuple,list)) else (caps,caps)
    if not closed:
        # Rounded ends: rings that close in on the last point.
        rad=np.abs(sect).max();a=np.linspace(0,pi/2,5)[1:-1]
        def dome(i,s):return [(p[i]+T[i]*s*rad*sc[i].mean()*np.sin(x)*.8,T[i],N[i],sc[i]*np.cos(x)) for x in a]
        pre=dome(0,-1)[::-1] if ends[0]=='round' else [];post=dome(len(p)-1,1) if ends[1]=='round' else []
        if pre or post:
            z=pre+[(p[i],T[i],N[i],sc[i]) for i in range(len(p))]+post;p,T,N,sc=(np.array([q[k] for q in z]) for k in range(4))
    if twist:
        k=np.linspace(0,twist,len(p));N=N*np.cos(k)[:,None]+np.cross(T,N)*np.sin(k)[:,None]
    B=np.cross(N,T);X=(p[:,None]+B[:,None]*(sect[None,:,0]*sc[:,0,None])[...,None]+N[:,None]*(sect[None,:,1]*sc[:,1,None])[...,None]).reshape(-1,3)
    # (B, N, T): s runs along B. Seen against T the section turns the other way, so faces are listed to look out.
    S=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.vstack([sect,sect[:1]]),axis=0),axis=1))]*sc.mean();q=np.vstack([p,p[:1]]) if closed else p
    t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]
    if closed:
        F,U=_strip(len(p)+1,nc,S,t,True);n=len(p);F=[tuple(i%(n*nc) for i in f) for f in F]
    else:F,U=_strip(len(p),nc,S,t,True)
    P=Part(mat,X,F,U,sharp,dens)
    c=np.repeat(p,nc,0);tot=0
    for f in P.f[:nc]:
        a=P.v[list(f)];tot+=np.cross(a[1]-a[0],a[2]-a[0])@(a.mean(0)-c[list(f)].mean(0))
    if tot<0:P.flip()
    if not closed:
        n=len(p);out=Heap([P])
        for e,base,s in((ends[0],0,-1),(ends[1],(n-1)*nc,1)):
            if e=='none':continue
            ring=[base+i for i in range(nc)];a=P.v[ring];nn=sum(np.cross(a[i]-a[0],a[i+1]-a[0]) for i in range(1,nc-1))
            idx=list(range(nc)) if nn@T[0 if s<0 else -1]*s>0 else list(range(nc))[::-1]
            P.f.append(tuple(ring[i] for i in idx));P.uv=np.vstack([P.uv,(sect*sc[0 if s<0 else -1])[idx]+V(-9*(s+2),3)])
    return P
def tube(mat,path,r,sides=12,closed=False,caps='flat',smooth_=0,sharp=60,dens=1.,step=.3,ry=None,up=None):
    """r: one radius or one a point. smooth_: resample that many points through the path."""
    p=np.asarray(path,float);r=np.asarray(r,float)
    if smooth_:
        s0=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];p2=spline(p,smooth_,closed)
        if r.ndim:r=np.interp(np.linspace(0,1,len(p2)),s0/s0[-1],r)
        p=p2
    return sweep(mat,p,circle(1.,sides,ry),closed,np.broadcast_to(r,(len(p),)).copy(),caps,up,sharp,dens,None if smooth_ else step)
def lathe(mat,prof,seg=24,at=(0,0,0),d=(0,1,0),sharp=35,dens=1.,spin=0.,a0=0.,a1=2*pi,sect=None):
    """Turned about +y, then pointed along d. prof: [(radius, height)..]: going up it on the outside (counter-clockwise when
    the axis is at the left) faces out. Charts: walls unrolled, faces laid flat."""
    q=np.asarray(prof,float);m=len(q);full=abs(a1-a0-2*pi)<1e-6;n=seg if full else seg+1;th=a0+(a1-a0)*np.arange(seg+1)/seg
    if sect is None:di=np.c_[np.sin(th),np.cos(th)]
    else:
        # Any outline in place of a circle, of about radius one: an octagon, a square with its corners off.
        di=np.asarray(sect,float);di=di if area(di)<0 else di[::-1];seg=n=len(di);full=True;di=np.vstack([di,di[:1]]);th=np.r_[0,np.cumsum(np.linalg.norm(np.diff(di,axis=0),axis=1))]
    X=np.array([[r*di[a][0],h,r*di[a][1]] for a in range(n) for r,h in q]);F=[];U=[]
    e=np.diff(q,axis=0);l=np.linalg.norm(e,axis=1);kind=[abs(a[0])>1.15*abs(a[1]) for a in e];w=np.r_[0,np.cumsum(l)];run=[0]
    for i in range(1,m-1):
        run.append(run[-1]+int(kind[i]!=kind[i-1] or (kind[i] and e[i][0]*e[i-1][0]<0)))
    R=q[:,0].max()
    for i in range(m-1):
        same=[j for j in range(m-1) if run[j]==run[i]];lo,hi=same[0],same[-1]+1;off=V(run[i]*(7*R+.1),0)
        ring=min(q[lo][0],q[hi][0])>.55*max(q[lo][0],q[hi][0]) and max(q[lo][0],q[hi][0])>.03
        if kind[i] and not ring:
            inn=lo if q[lo][0]<q[hi][0] else hi;rho=lambda j:q[inn][0]+abs(w[j]-w[inn]);uv=lambda j,t:off+rho(j)*di[t]
        else:
            rr=q[lo:hi+1,0].max();k=max(1,int(np.ceil(rr*(a1-a0)/CUT)));tall=w[hi]-w[lo]+.012;uv=lambda j,t:off+V(rr*(th[t]-th[0])-cut*rr*(a1-a0)/k,w[j]+cut*tall)
        for a in range(seg):
            cut=0 if kind[i] and not ring else int((a+.5)/seg*k)
            b=(a+1)%n if full else a+1;quad=[(a,i,a),(b,i,a+1),(b,i+1,a+1),(a,i+1,a)]
            if q[i][0]<1e-7:quad=[quad[0],quad[2],quad[3]]
            elif q[i+1][0]<1e-7:quad=[quad[0],quad[1],quad[2]]
            F.append(tuple(x*m+j for x,j,_ in quad));U+=[uv(j,t) for _,j,t in quad]
    # The pole is one point.
    P=Part(mat,X,F,U,sharp,dens);weld(P);R_=to(d,spin);P.v=P.v@R_.T+np.array(at,float);return P
def weld(P,eps=1e-7):
    k={};m=np.zeros(len(P.v),int);v=[]
    for i,x in enumerate(np.round(P.v/eps).astype(np.int64)):
        t=tuple(x)
        if t not in k:k[t]=len(v);v.append(P.v[i])
        m[i]=k[t]
    P.v=np.array(v);P.f=[tuple(int(m[i]) for i in q) for q in P.f];return P
def rbox(mat,size,r=.003,seg=2,n=1,at=(0,0,0),f=None,sharp=60,dens=1.):
    """A box with rounded edges, n faces along each side of each face. f(P,D) displaces."""
    hs=np.array(size,float)/2;r=min(r,hs.min()*.98);grid=[];n=(n,)*3 if np.isscalar(n) else n
    for k in range(3):
        a=np.linspace(-hs[k]+r,hs[k]-r,n[k]+1) if np.isscalar(n[k]) else np.asarray(n[k],float);t=np.linspace(0,pi/4,seg+1)[1:]
        grid.append(np.array([(-hs[k]+r,-np.tan(x)) for x in t[::-1]]+[(x,0) for x in a]+[(hs[k]-r,np.tan(x)) for x in t]))
    X=[];F=[];U=[];key={}
    def vert(c,d):
        q=c+r*d/np.linalg.norm(d);k=tuple(np.round(q,7))
        if k not in key:key[k]=len(X);X.append((q,d/np.linalg.norm(d)))
        return key[k]
    for ax in range(3):
        i,j=[(1,2),(2,0),(0,1)][ax]
        for sg in(-1,1):
            gi,gj=grid[i],grid[j];ix=np.zeros((len(gi),len(gj)),int);si=gi[:,0]+np.arctan(gi[:,1])*r;sj=gj[:,0]+np.arctan(gj[:,1])*r;o=V((ax*2+(sg>0))*4*hs.max()*2.2,0)
            for a,(ca,da) in enumerate(gi):
                for b,(cb,db) in enumerate(gj):
                    c=np.zeros(3);c[ax]=sg*(hs[ax]-r);c[i]=ca;c[j]=cb;d=np.zeros(3);d[ax]=sg;d[i]=da;d[j]=db;ix[a,b]=vert(c,d)
            for a in range(len(gi)-1):
                for b in range(len(gj)-1):
                    q=[(a,b),(a+1,b),(a+1,b+1),(a,b+1)];q=q if sg>0 else q[::-1];g=[];u=[]
                    ca=int((si[a]+si[a+1]-2*si[0])/2/CUT);cb=int((sj[b]+sj[b+1]-2*sj[0])/2/CUT);cut=V(ca*.011,cb*.011)
                    for (x,y) in q:
                        if ix[x,y] not in g:g.append(int(ix[x,y]));u.append(o+cut+V(si[x],sj[y]))
                    if len(g)>2:F.append(tuple(g));U+=u
    P=np.array([v for v,_ in X]);D=np.array([d for _,d in X])
    if f is not None:P=f(P,D)
    # Long faces are cut into charts that fit a sheet.
    return Part(mat,P+np.array(at,float),F,U,sharp,dens)
def tri(loops):
    """Triangles of a polygon with holes: indices into the loops laid end to end."""
    try:from mathutils.geometry import delaunay_2d_cdt
    except ImportError:
        import mapbox_earcut as ear
        return [tuple(int(i) for i in t) if (lambda e:e[0][0]*e[1][1]-e[0][1]*e[1][0])(np.vstack(loops)[list(t[1:])]-np.vstack(loops)[t[0]])>0 else tuple(int(i) for i in t[::-1]) for t in ear.triangulate_float64(np.vstack(loops),np.cumsum([len(l) for l in loops])).reshape(-1,3)]
    from mathutils import Vector
    pts=np.vstack(loops);edges=[];k=0
    for l in loops:n=len(l);edges+=[(k+i,k+(i+1)%n) for i in range(n)];k+=n
    v,e,f,ov,oe,of=delaunay_2d_cdt([Vector((float(a),float(b))) for a,b in pts],edges,[],0,1e-9,True)
    v=np.array([(a.x,a.y) for a in v]);back=[o[0] for o in ov];f=[t for t in f if len(t)==3]
    def ins(p,q):
        x,y=q;x0,y0=p[:,0],p[:,1];x1,y1=np.roll(x0,-1),np.roll(y0,-1)
        with np.errstate(divide='ignore',invalid='ignore'):return (((y0>y)!=(y1>y))&(x<(x1-x0)*(y-y0)/(y1-y0)+x0)).sum()%2==1
    out=[]
    for t in f:
        c=v[list(t)].mean(0)
        if ins(loops[0],c) and not any(ins(h,c) for h in loops[1:]):
            a=v[list(t)];e1,e2=a[1]-a[0],a[2]-a[0];s=e1[0]*e2[1]-e1[1]*e2[0];t=t if s>0 else t[::-1];out.append(tuple(back[i] for i in t))
    return out
def plate(mat,outline,depth,holes=(),bev=0.,seg=2,back=True,sharp=40,dens=1.,split=0):
    """An outline [x,y] given depth along z, its front at z=0 facing +z, both faces' edges rounded by bev."""
    L=[ccw(outline)]+[ccw(h)[::-1] for h in holes];X=[];F=[];U=[];k=0;big=np.ptp(L[0],axis=0).max()+.05
    a=np.linspace(0,pi/2,seg+1) if bev else [pi/2]
    rings=[(bev*(1-np.sin(t)),-bev*(1-np.cos(t)),bev*(1-t)) for t in a]     # in, z, chart inset
    if back:rings+=[(i,-depth-z,c) for i,z,c in rings[::-1]]
    else:rings+=[(0,-depth,0)]
    base=[];nr=len(rings);nf=len(a)
    for l in L:
        base.append(k)
        for (i,z,_) in rings:X.append(np.c_[inset(l,i) if i else l,np.full(len(l),z)]);k+=len(l)
    idx=np.concatenate([b+np.arange(len(l)) for b,l in zip(base,L)]);top=[inset(l,rings[0][0]) if rings[0][0] else l for l in L];flat=np.vstack(top);T=tri(top)
    for t in T:F.append(tuple(idx[i] for i in t));U+=[flat[i] for i in t]
    if back:
        lift=np.concatenate([np.full(len(l),(nr-1)*len(l)) for l in L])
        for t in T:F.append(tuple((idx+lift)[i] for i in t[::-1]));U+=[flat[i]*[-1,1]+V(big*2.4,0) for i in t[::-1]]
    off=0.
    for b,l in zip(base,L):
        n=len(l);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.vstack([l,l[:1]]),axis=0),axis=1))]
        for r in range(nr-1):
            front=r<nf-1;rear=back and r>=nr-nf
            for j in range(n):
                m=(j+1)%n;F.append((b+r*n+j,b+(r+1)*n+j,b+(r+1)*n+m,b+r*n+m))
                if front or rear:
                    A,B=(inset(l,rings[r][2]),inset(l,rings[r+1][2]));q=[A[j],B[j],B[m],A[m]];U+=[x*([1,1] if front else [-1,1])+V(0 if front else big*2.4,0) for x in q]
                else:
                    c=int((s[j]+s[j+1])/2/CUT);o=V(big*5-c*CUT,off+c*(depth+.01));U+=[o+V(s[j],-rings[r][1]),o+V(s[j],-rings[r+1][1]),o+V(s[j+1],-rings[r+1][1]),o+V(s[j+1],-rings[r][1])]
        off+=(int(s[-1]/CUT)+1)*(depth+.01)
    return Part(mat,np.vstack(X),F,U,sharp,dens)
def cloth(mat,G,thick=0.,sharp=60,dens=1.,uv=None,wrap=False,hem=True):
    """A sheet through a grid of points G[i][j]; its face is where (du x dv) points. With thickness it has a back and a rim.
    wrap: the last row joins the first (uv then has one row more). hem: False leaves the first column (a spine) without a rim."""
    G=np.asarray(G,float);nu,nv=G.shape[:2];mu=nu if wrap else nu-1;own_uv=uv is None
    if uv is None:
        du=np.diff(np.vstack([G,G[:1]]) if wrap else G,axis=0);dv=np.diff(G,axis=1);su=np.r_[0,np.cumsum(np.linalg.norm(du,axis=2).mean(1))];sv=np.r_[0,np.cumsum(np.linalg.norm(dv,axis=2).mean(0))];uv=np.stack(np.meshgrid(su,sv,indexing='ij'),2)
    ix=np.arange(nu*nv).reshape(nu,nv);F=[];U=[];uv=np.asarray(uv,float)
    # Charts no longer than a sheet will take.
    ku=max(1,int(np.ceil((uv[...,0].max()-uv[...,0].min())/CUT)));kv=max(1,int(np.ceil((uv[...,1].max()-uv[...,1].min())/CUT)))
    if wrap and not own_uv:ku=kv=1
    big=max(np.ptp(uv[...,0]),np.ptp(uv[...,1]))
    def put(q,back):
        c=np.array([(int((i+.5)/mu*ku) if ku>1 else 0) for i in [min(a[0] for a in q)]+[0]])[0];e=int((min(a[1] for a in q)+.5)/(nv-1)*kv) if kv>1 else 0
        o=V(c*.013+(big*1.3+.1)*back,e*.013);return [uv[a]+o for a in q]
    def quad(i,j):return [(i,j),(i+1,j),(i+1,j+1),(i,j+1)]
    X=G.reshape(-1,3)
    for i in range(mu):
        for j in range(nv-1):q=quad(i,j);F.append(tuple(ix[a%nu,b] for a,b in q));U+=put(q,0)
    if thick:
        gu=np.roll(G,-1,0)-np.roll(G,1,0) if wrap else np.gradient(G,axis=0);gv=np.gradient(G,axis=1);N=np.cross(gu,gv);l=np.linalg.norm(N,axis=2)[...,None]
        if not hem and l[:,0].max()<1e-9 or not hem:N[:,0]=N[:,1]/(l[:,1]+1e-15);N[:,0]=N[:,0];l=np.linalg.norm(N,axis=2)[...,None]
        N/=l+1e-15;n=len(X);X=np.vstack([X,(G-N*np.asarray(thick)).reshape(-1,3)])
        for i in range(mu):
            for j in range(nv-1):q=quad(i,j)[::-1];F.append(tuple(n+ix[a%nu,b] for a,b in q));U+=put(q,1)
        t=float(np.mean(np.asarray(thick)));off=big*2.9+.3
        rims=[[(i,nv-1) for i in range(nu,-1,-1)]]+([[(i,0) for i in range(nu+1)]] if hem else []) if wrap else [[(i,0) for i in range(nu)]+[(nu-1,j) for j in range(1,nv)]+[(i,nv-1) for i in range(nu-2,-1,-1)]+[(0,j) for j in range(nv-2,-1,-1)]]
        s=0
        for rim in rims:
            for a,b in zip(rim,rim[1:]):
                a=(a[0]%nu,a[1]);b=(b[0]%nu,b[1]);l=np.linalg.norm(G[b]-G[a]);c=int(s/CUT);o=V(off-c*CUT,c*(t+.01));F.append((ix[a],n+ix[a],n+ix[b],ix[b]));U+=[o+V(s,0),o+V(s,t),o+V(s+l,t),o+V(s+l,0)];s+=l
    return Part(mat,X,F,U,sharp,dens)
def loft(mat,rings,thick=0.,cap=(False,False),sharp=50,dens=1.):
    """Closed outlines, one above another (each n points of 3): the skin between them, facing out if they run counter-clockwise seen from the end."""
    G=np.asarray(rings,float).transpose(1,0,2);p=cloth(mat,G,thick,sharp,dens,wrap=True);H=Heap([p]);n,m=G.shape[:2]
    for want,j,back in((cap[0],0,True),(cap[1],m-1,False)):
        if want:
            i=[k*m+j for k in range(n)];i=i[::-1] if back else i;v=G[:,j];ax=np.argsort(-np.ptp(v,axis=0))[:2];p.f.append(tuple(i));p.uv=np.vstack([p.uv,[(p.v[k][ax[0]]+(7 if back else 9),p.v[k][ax[1]]) for k in i]])
    return p
def ringed(sect,h,k=(1,1),c=(0,0)):
    """An outline (x,z) laid flat at height h."""
    s=np.asarray(sect,float);return np.c_[s[:,0]*k[0]+c[0],np.full(len(s),h),s[:,1]*k[1]+c[1]]
def facing(P,to):
    """Turned so that it looks toward `to` (or away from it, for (point,-1))."""
    s=1
    if isinstance(to,tuple) and len(to)==2:to,s=to
    k=0
    for q in P.f[::max(1,len(P.f)//200)]:a=P.v[list(q)];n=np.cross(a[1]-a[0],a[2]-a[0])+np.cross(a[2]-a[0],a[-1]-a[0]);k+=n@(np.asarray(to,float)-a.mean(0))
    return P if k*s>0 else P.flip()
def tidy(P,eps=1e-6):
    """Corners that have met become one, and what has no face left goes."""
    weld(P,eps);f=[];u=[];k=0
    for q in P.f:
        w=P.uv[k:k+len(q)];k+=len(q);o=[i for i in range(len(q)) if q[i]!=q[i-1]]
        if len(o)>2 and len({q[i] for i in o})==len(o):f.append(tuple(q[i] for i in o));u.append(w[o])
    P.f=f;P.uv=np.vstack(u);return P
def pierced(mat,pos,us,vs,sd,thick,sharp=70,dens=1.):
    """A shell pos(u,v) with a hole in it where sd(u,v)<0: the grid's own corners are drawn to the hole's edge."""
    A,B=np.meshgrid(us,vs,indexing='ij');nu,nv=A.shape;ca=(A[1:,1:]+A[:-1,:-1])/2;cb=(B[1:,1:]+B[:-1,:-1])/2;gone=sd(ca,cb)<0;t=np.zeros((nu,nv),bool);k=t.copy()
    for a in(0,1):
        for b in(0,1):w=(slice(a,nu-1+a),slice(b,nv-1+b));t[w]|=gone;k[w]|=~gone
    e=t&k
    for _ in range(8):
        h=1e-4;d=sd(A,B);gx=(sd(A+h,B)-sd(A-h,B))/2/h;gy=(sd(A,B+h)-sd(A,B-h))/2/h;l=gx*gx+gy*gy+1e-9;A=np.where(e,A-d*gx/l,A);B=np.where(e,B-d*gy/l,B)
    p=cloth(mat,pos(A,B),thick,sharp,dens);g=np.r_[gone.ravel(),gone.ravel()];f=[];u=[];k=0
    for i,q in enumerate(p.f):
        if not(i<len(g) and g[i]):f.append(q);u.append(p.uv[k:k+len(q)])
        k+=len(q)
    p.f=f;p.uv=np.vstack(u);return tidy(p)
def rrect(w,h,r):
    """How far a point lies outside a rounded rectangle about the origin."""
    def f(a,b):qx=np.abs(a)-w/2+r;qy=np.abs(b)-h/2+r;return np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
    return f
def squircle(w,d,r,k=8,m=5,c=(0,0)):
    """A rounded rectangle [x,z] with the same number of points on every corner and side: for lofting one into the next."""
    o=[];C=((1,1),(-1,1),(-1,-1),(1,-1));at=lambda q,a:V(C[q][0]*(w/2-r)+r*np.cos(a),C[q][1]*(d/2-r)+r*np.sin(a))
    for q in range(4):
        for i in range(k):o.append(at(q,q*pi/2+i/(k-1)*pi/2))
        p0,p1=at(q,(q+1)*pi/2),at((q+1)%4,(q+1)*pi/2)
        for i in range(1,m):o.append(p0+(p1-p0)*i/m)
    return np.array(o)[::-1]+V(*c)
def coil(mat,a,b,r,wire,turns,sides=8,per=14,r1=None,ends=.0,dens=1.):
    """A spring from a to b."""
    a,b=np.array(a,float),np.array(b,float);R=to(b-a);h=np.linalg.norm(b-a);n=int(turns*per)+1;t=np.linspace(0,1,n);rr=r+((r1 or r)-r)*t
    y=np.interp(t,[0,ends,1-ends,1],[0,wire*2,h-wire*2,h]) if ends else t*h
    return tube(mat,np.c_[rr*np.cos(t*turns*2*pi),y,rr*np.sin(t*turns*2*pi)]@R.T+a,wire,sides,step=None,dens=dens)
def nets(mat,f,lo,hi,h,sharp=80,dens=1.,flat=1,polish=3):
    """The skin of a solid given by its distance f(P) (negative inside): surface nets on a grid of h, then drawn onto it.
    Its charts are what is seen from either side along axis `flat`."""
    lo,hi=np.array(lo,float),np.array(hi,float);n=np.ceil((hi-lo)/h).astype(int)+1;ax=[lo[k]+np.arange(n[k])*h for k in range(3)];P=np.stack(np.meshgrid(*ax,indexing='ij'),-1);v=f(P.reshape(-1,3)).reshape(n)
    s=v<0;corner=np.array([(a,b,c) for a in(0,1) for b in(0,1) for c in(0,1)]);S=np.stack([s[a:n[0]-1+a,b:n[1]-1+b,c:n[2]-1+c] for a,b,c in corner],-1);cell=S.any(-1)&~S.all(-1);ids=np.full(cell.shape,-1);ids[cell]=np.arange(cell.sum());idx=np.argwhere(cell);acc=np.zeros((len(idx),3));cnt=np.zeros(len(idx))
    for a in range(8):
        for k in range(3):
            if corner[a][k]:continue
            b=corner[a].copy();b[k]=1;i,j=idx+corner[a],idx+b;va,vb=v[tuple(i.T)],v[tuple(j.T)];c=(va<0)!=(vb<0);t=np.where(c,va/np.where(va-vb==0,1,va-vb),0);acc+=np.where(c[:,None],i+(j-i)*t[:,None],0);cnt+=c
    X=lo+acc/cnt[:,None]*h;F=[]
    for k in range(3):
        u,w=(k+1)%3,(k+2)%3;d=np.zeros(3,int);d[k]=1;a=s[tuple(slice(0,n[q]-(q==k)) for q in range(3))];b=s[tuple(slice(int(q==k),None) for q in range(3))]
        for i in np.argwhere(a!=b):
            if i[u]<1 or i[w]<1 or i[u]>n[u]-2 or i[w]>n[w]-2:continue
            q=[]
            for du,dw in((-1,-1),(0,-1),(0,0),(-1,0)):c=i.copy();c[u]+=du;c[w]+=dw;q.append(int(ids[tuple(c)]))
            F.append(tuple(q) if a[tuple(i)] else tuple(q[::-1]))
    grad=lambda X:np.stack([(f(X+np.eye(3)[k]*h*.05)-f(X-np.eye(3)[k]*h*.05))/(h*.1) for k in range(3)],1)
    for _ in range(polish):g=grad(X);X=X-np.clip(f(X),-h*.5,h*.5)[:,None]*g/np.maximum((g*g).sum(1),.25)[:,None]
    G=grad(X);a,b=[k for k in range(3) if k!=flat];U=[];big=(hi-lo).max()*1.2
    for q in F:
        up=G[list(q)].mean(0)[flat]>0;U+=[(X[i][a]+(0 if up else big),X[i][b]) for i in q]
    return Part(mat,X,F,U,sharp,dens)
def smin(a,b,k):
    """Two distances run together over k metres."""
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def capsule(P,a,b,r0,r1=None,flat=(1,1,1)):
    q=(P-V(*a))/np.array(flat,float);d=(V(*b)-V(*a))/np.array(flat,float);t=np.clip((q@d)/(d@d),0,1);return np.linalg.norm(q-t[:,None]*d,axis=1)-(r0+((r0 if r1 is None else r1)-r0)*t)
# ---- fixings
def hexnut(mat,r,h,at,d,cap=0.,spin=0.,hole=0.,dens=1.):
    """Across its corners 2r, standing h along d; cap: the length of thread that shows through it."""
    H=Heap();o=circle(r,6);R=to(d,spin)@rot('x',-pi/2)
    p=plate(mat,o,h,bev=min(h*.18,r*.12),seg=1,dens=dens);p.v[:,2]+=h;H.add(p.xf(R,at))
    if cap:H.add(lathe(mat,[(r*.56,0),(r*.56,cap-r*.1),(r*.46,cap),(0,cap)],10,np.array(at)+unit(d)*h,d,dens=dens))
    return H
def rivet(mat,r,h,at,d,seg=10,dens=1.):
    a=np.linspace(0,pi/2,4);return lathe(mat,[(r*np.cos(t),h*np.sin(t)) for t in a[:-1]]+[(0,h)],seg,at,d,sharp=60,dens=dens)
def washer(mat,r,h,at,d,seg=16,dens=1.):return lathe(mat,[(r,0),(r,h*.7),(r*.94,h),(0,h)],seg,at,d,dens=dens)
def rod(mat,a,b,r,sides=10,caps='flat',dens=1.,r1=None):return tube(mat,[a,b],[r,r if r1 is None else r1],sides,caps=caps,dens=dens)
