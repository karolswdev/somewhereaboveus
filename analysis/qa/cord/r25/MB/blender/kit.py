# Solid things out of numpy: every surface is a grid with its true normals, its own flat chart (in metres), and the place it
# has in the board, the clay or the cloth it was cut from (`loc`: x along the grain). Blender only packs, bakes and exports.
# Blender's axes: z up. The game's x,y,z are x,z,-y here.
import numpy as np
pi=np.pi
A=lambda *a:np.array(a,float)
def unit(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
def smooth(x,a,b):
    t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
def rotm(axis,a):
    c,s=np.cos(a),np.sin(a);return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[axis])
def spline(p,n,even=True):
    p=np.asarray(p,float);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];m=np.gradient(p,s,axis=0)
    def f(q):
        i=np.clip(np.searchsorted(s,q)-1,0,len(s)-2);h=(s[i+1]-s[i])[:,None];t=((q-s[i])[:,None])/h
        return (1+2*t)*(1-t)**2*p[i]+t*(1-t)**2*h*m[i]+t**2*(3-2*t)*p[i+1]+t**2*(t-1)*h*m[i+1]
    return f(np.linspace(0,s[-1],n))
def curve(xs,ys):
    """Monotone cubic through points: a profile that never overshoots."""
    x=np.asarray(xs,float);y=np.asarray(ys,float);h=np.diff(x);d=np.diff(y)/h;m=np.zeros_like(y)
    for i in range(1,len(x)-1):
        if d[i-1]*d[i]>0:a,b=2*h[i]+h[i-1],h[i]+2*h[i-1];m[i]=(a+b)/(a/d[i-1]+b/d[i])
    m[0],m[-1]=d[0],d[-1]
    def f(q):
        q=np.clip(np.asarray(q,float),x[0],x[-1]);i=np.clip(np.searchsorted(x,q)-1,0,len(h)-1);t=(q-x[i])/h[i]
        return (1+2*t)*(1-t)**2*y[i]+t*(1-t)**2*h[i]*m[i]+t**2*(3-2*t)*y[i+1]+t**2*(t-1)*h[i]*m[i+1]
    return f

class Part:
    n_=0
    def __init__(s,mat,v,f,n,uv,loc,**k):
        s.mat=mat;s.v=v;s.f=f;s.n=n;s.uv=uv;s.loc=loc;s.dens=k.get('dens',1.);s.atlas=k.get('atlas',0);s.name=k.get('name',mat);s.opt=k.get('opt',{});s.isl=np.zeros(len(v),int)
        Part.n_+=1;s.seed=k.get('seed',Part.n_*7+3)
    def tris(s):return sum(len(q)-2 for q in s.f)
class Set(list):
    """Parts that are carried about together."""
    def __add__(s,o):return Set([*s,*o])
    def move(s,x=0,y=0,z=0):
        for p in s:p.v=p.v+A(x,y,z)
        return s
    def rot(s,axis,a,about=(0,0,0)):
        R=rotm(axis,a);o=A(*about)
        for p in s:p.v=(p.v-o)@R.T+o;p.n=p.n@R.T
        return s
    def bend(s,f):
        """f(P)->P, normals carried by its Jacobian."""
        for p in s:
            e=2e-4;P=p.v;J=np.stack([(f(P+np.eye(3)[i]*e)-f(P-np.eye(3)[i]*e))/(2*e) for i in range(3)],2)
            p.n=unit(np.einsum('nij,nj->ni',np.linalg.inv(J).transpose(0,2,1),p.n));p.v=f(P)
        return s
    def set(s,**k):
        for p in s:
            for a,b in k.items():setattr(p,a,b)
        return s
    def copy(s):
        import copy
        r=Set(copy.copy(p) for p in s)
        for p in r:Part.n_+=1;p.seed=Part.n_*7+3
        return r

def gridn(P,wu,wv):
    """Normals of a grid by central differences (n along, m around). The longer side of a vertex counts for more: flats stay flat."""
    du=np.roll(P,-1,0)-np.roll(P,1,0);dv=np.roll(P,-1,1)-np.roll(P,1,1)
    if not wu:du[0]=P[1]-P[0];du[-1]=P[-1]-P[-2]
    if not wv:dv[:,0]=P[:,1]-P[:,0];dv[:,-1]=P[:,-1]-P[:,-2]
    N=np.cross(du,dv);l=np.linalg.norm(N,axis=2)
    for i in range(len(P)):
        if l[i].max()<1e-11:
            j=1 if i==0 else i-1
            if i not in(0,len(P)-1):j=i+1
            N[i]=unit(N[j]).mean(0);l[i]=1
    for i in range(len(P)):
        z=l[i]<1e-11
        if z.any():N[i][z]=unit(N[i-1 if i==len(P)-1 else i+1][z]) if not (l[i-1 if i==len(P)-1 else i+1][z]<1e-11).any() else unit(N[i][~z].mean(0) if (~z).any() else A(0,0,1))
    return unit(N)
def grid(mat,P,wrap=True,uv=None,loc=None,N=None,out=None,kind=None,wu=False,**k):
    """A grid as parts: one chart, or for a turned thing one for each run of its profile (discs laid flat, walls unrolled)."""
    P=np.asarray(P,float);n,m=P.shape[:2]
    G=gridn(P,wu,wrap);c=P.mean((0,1))
    if N is None:
        if out is None:
            # A closed thing encloses something: its volume says which way is out.
            a,b,d=P[:-1],P[1:],np.roll(P,-1,1);e=np.roll(P,-1,1)[1:];a2,b2,d2,e2=(q-c for q in(a,b,d[:-1],e))
            if not wrap:a2,b2,d2,e2=(q[:,:-1] for q in(a2,b2,d2,e2))
            fl=(np.cross(b2,d2)*a2).sum()+(np.cross(e2,d2)*b2).sum()<0
        else:fl=(G*np.asarray(out,float)).sum()<0
        N=-G if fl else G
    else:fl=(G*N).sum()<0
    if loc is None:loc=P-c
    if wrap:
        P=np.concatenate([P,P[:,:1]],1);N=np.concatenate([N,N[:,:1]],1)
        loc=np.concatenate([loc,loc[:,:1]],1) if loc.shape[1]==m else loc;m+=1
    ds=np.linalg.norm(np.diff(P,axis=0),axis=2).mean(1);S=np.r_[0,np.cumsum(ds)]
    runs=[(0,n-1,'strip')]
    if kind=='turn':
        r=np.linalg.norm(P[:,:-1]-P[:,:-1].mean(1,keepdims=True),axis=2).mean(1);R=[];dr=np.abs(np.diff(r));fla=dr>.75*np.maximum(ds,1e-9);i=0
        while i<n-1:
            j=i
            while j+1<n-1 and fla[j+1]==fla[i] and (not fla[i] or np.sign(r[j+2]-r[j+1])==np.sign(r[i+1]-r[i])):j+=1
            R.append((i,j+1,'disc' if fla[i] else 'strip'));i=j+1
        # Slivers go with what they border.
        M=[]
        for q in R:
            if M and (S[q[1]]-S[q[0]]<.004 or S[M[-1][1]]-S[M[-1][0]]<.004):
                big=q if S[q[1]]-S[q[0]]>S[M[-1][1]]-S[M[-1][0]] else M[-1];M[-1]=(M[-1][0],q[1],big[2])
            else:M.append(q)
        runs=M
    V=[];F=[];NN=[];U=[];L=[];I=[];b=0;runs2=[]
    # A long way round is cut into lengths that lie well on an atlas.
    ru=[]
    for i0,i1,kd in runs:
        z=1 if kd=='disc' or uv is not None else max(1,int(np.ceil((S[i1]-S[i0])*k.get('dens',1.)/k.get('cutlong',9.))));e=np.unique(np.linspace(i0,i1,z+1).astype(int));ru+=[(a,b,kd) for a,b in zip(e[:-1],e[1:])]
    for i0,i1,kd in ru:
        w=np.linalg.norm(np.diff(P[i0:i1+1],axis=1),axis=2).sum(1).max()*k.get('dens',1.);z=1 if kd=='disc' or uv is not None else max(1,int(np.ceil(w/k.get('cut',.62))));e=np.unique(np.linspace(0,m-1,z+1).astype(int))
        runs2+=[(i0,i1,kd,j0,j1) for j0,j1 in zip(e[:-1],e[1:])]
    for i0,i1,kd,j0,j1 in runs2:
        q=slice(i0,i1+1);h=slice(j0,j1+1);nn=i1-i0+1;mm=j1-j0+1
        if uv is not None:u=uv[q]
        elif kd=='disc':
            u=P[q][...,:2]   # (Discs lie flat: turned things are made about z.)
        else:
            w=np.concatenate([np.zeros((nn,1)),np.cumsum(np.linalg.norm(np.diff(P[q][:,h],axis=1),axis=2),1)],1);w=w-w[:,-1:]/2;u=np.stack([np.broadcast_to(S[q][:,None],w.shape),w],2)
        V.append(P[q][:,h].reshape(-1,3));NN.append(N[q][:,h].reshape(-1,3));U.append(u.reshape(-1,2));L.append(loc[q][:,h].reshape(-1,3));I.append(np.full(nn*mm,len(I)))
        for i in range(nn-1):
            for j in range(mm-1):
                a=b+i*mm+j;f=[a,a+mm,a+mm+1,a+1] if not fl else [a,a+1,a+mm+1,a+mm]
                p0=[V[-1][x-b] for x in f];g=[x for z,x in enumerate(f) if np.abs(p0[z]-p0[z-1]).sum()>1e-9]
                if len(g)>2:F.append(tuple(g))
        b+=nn*mm
    p=Part(mat,np.vstack(V),F,np.vstack(NN),np.vstack(U),np.vstack(L),**k);p.isl=np.concatenate(I);return Set([p])
def cap(mat,ring,nrm,loc=None,**k):
    """A flat face over a ring of points."""
    ring=np.asarray(ring,float);nrm=unit(A(*nrm));c=ring.mean(0);t=unit(np.cross(nrm,A(0,0,1)) if abs(nrm[2])<.9 else np.cross(nrm,A(1,0,0)));b=np.cross(nrm,t)
    d=ring-c;uv=np.c_[d@t,d@b];ar=np.sum(uv[:,0]*np.roll(uv[:,1],-1)-uv[:,1]*np.roll(uv[:,0],-1));i=range(len(ring));f=tuple(i) if ar>0 else tuple(i)[::-1]
    return Set([Part(mat,ring,[f],np.tile(nrm,(len(ring),1)),uv,ring if loc is None else np.asarray(loc,float),**k)])

# --- sections
def rrect(w,d,r,seg=3):
    """A rounded rectangle about 0: w across, d deep, counter-clockwise."""
    r=min(r,w/2*.999,d/2*.999);o=[]
    for k,(x,y) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for a in np.linspace(k*pi/2,(k+1)*pi/2,seg+1):o.append((x*(w/2-r)+r*np.cos(a),y*(d/2-r)+r*np.sin(a)))
    return np.array(o)
def oval(w,d,m=12):
    t=np.arange(m)/m*2*pi;return np.c_[w/2*np.cos(t),d/2*np.sin(t)]
def inset(p,d):
    a=np.roll(p,1,0);b=np.roll(p,-1,0);n1=unit(np.c_[-(p-a)[:,1],(p-a)[:,0]]);n2=unit(np.c_[-(b-p)[:,1],(b-p)[:,0]]);m=unit(n1+n2)
    return p+m*(np.asarray(d)/np.clip((m*n1).sum(1),.35,1))[:,None]
def frames(path,up):
    T=np.gradient(path,axis=0) if len(path)>2 else np.tile(path[1]-path[0],(len(path),1));T=unit(T);N=np.tile(A(*up),(len(path),1));N=unit(N-T*(N*T).sum(1)[:,None]);return T,np.cross(T,N),N
def loft(mat,path,sec,up=(0,0,1),end=.002,seg=3,caps=(1,1),square=False,**k):
    """A section carried along a path: sec(i,u)->[(side,up)] or one section; its ends rounded off by `end`. loc: (along, side, up)."""
    path=np.asarray(path,float);T,S,N=frames(path,up);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))];n=len(path)
    get=(lambda i:np.asarray(sec(i,s[i]/s[-1]),float)) if callable(sec) else (lambda i:np.asarray(sec,float))
    rows=[];L=[]
    def put(o,t,sn,nn,q,at):rows.append(o[None]+sn[None]*q[:,:1]+nn[None]*q[:,1:]);L.append(np.c_[np.full(len(q),at),q])
    a=np.linspace(0,pi/2,seg+1)
    if caps[0] and end:
        for x in a[:-1]:put(path[0]+T[0]*end*(1-np.cos(x)),T[0],S[0],N[0],inset(get(0),end*(1-np.sin(x))),end*(1-np.cos(x)))
    for i in range(n):
        o=path[i]
        if caps[0] and end and i==0:o=o+T[0]*end
        if caps[1] and end and i==n-1:o=o-T[-1]*end
        put(o,T[i],S[i],N[i],get(i),s[i])
    if caps[1] and end:
        for x in a[1:]:
            z=inset(get(n-1),end*(1-np.cos(x)));put(path[-1]-T[-1]*end*(1-np.sin(x)),T[-1],S[-1],N[-1],z,s[-1])
    P=np.array(rows);L=np.array(L);g=grid(mat,P,True,loc=L,**k);sd=g[0].seed
    if caps[0]:g+=cap(mat,P[0],-T[0],L[0],**{**k,'seed':sd})
    if caps[1]:g+=cap(mat,P[-1],T[-1],L[-1],**{**k,'seed':sd})
    return g
def bar(mat,a,b,w,d,r=.003,up=(0,0,1),taper=None,n=2,end=None,**k):
    """A straight board from a to b: w wide (across up), d deep (along up); taper: (w,d) at b."""
    a=A(*a);b=A(*b);t=np.linspace(0,1,n)[:,None];q=taper or (w,d)
    return loft(mat,a+(b-a)*t,lambda i,u:rrect(w+(q[0]-w)*u,d+(q[1]-d)*u,r),up,r if end is None else end,**k)
def slab(mat,out,z0,z1,r=.003,rb=None,seg=3,loc=None,grain=0.,dens2=None,**k):
    """An outline given thickness, its two edges rounded. loc: x along `grain` (radians)."""
    out=np.asarray(out,float)
    if np.sum(out[:,0]*np.roll(out[:,1],-1)-out[:,1]*np.roll(out[:,0],-1))<0:out=out[::-1]
    rb=r if rb is None else rb;rows=[]
    for x in np.linspace(0,pi/2,seg+1):rows.append(np.c_[inset(out,rb*(1-np.sin(x))),np.full(len(out),z0+rb*(1-np.cos(x)))])
    for x in np.linspace(0,pi/2,seg+1):rows.append(np.c_[inset(out,r*(1-np.cos(x))),np.full(len(out),z1-r*(1-np.sin(x)))])
    P=np.array(rows);c,s=np.cos(grain),np.sin(grain);L=lambda q:np.stack([q[...,0]*c+q[...,1]*s,-q[...,0]*s+q[...,1]*c,q[...,2]-z0],-1)
    g=grid(mat,P,True,loc=L(P),**k);sd=g[0].seed;k2={**k,'seed':sd}
    return g+cap(mat,P[-1],(0,0,1),L(P[-1]),**k2)+cap(mat,P[0],(0,0,-1),L(P[0]),**{**k2,'dens':k2.get('dens',1.)*(dens2 or 1)})
def round_poly(pts,rad,seg=4):
    p=np.asarray(pts,float);n=len(p);rad=np.broadcast_to(np.asarray(rad,float),(n,));o=[]
    for i in range(n):
        a,b,c=p[i-1],p[i],p[(i+1)%n];d1=unit(a-b);d2=unit(c-b);an=np.arccos(np.clip(d1@d2,-1,1));r=rad[i]
        if r<1e-5 or an>pi-.02:o.append(b);continue
        t=min(r/np.tan(an/2),.49*np.linalg.norm(a-b),.49*np.linalg.norm(c-b));r=t*np.tan(an/2);cen=b+unit(d1+d2)*(r/np.sin(an/2));s=b+d1*t;e=b+d2*t
        a0=np.arctan2(*(s-cen)[::-1]);da=(np.arctan2(*(e-cen)[::-1])-a0+pi)%(2*pi)-pi
        for j in range(seg+1):o.append(cen+r*A(np.cos(a0+da*j/seg),np.sin(a0+da*j/seg)))
    return np.array(o)
def fillet(prof,rad,seg=3):
    """An open profile with its inner corners rounded."""
    p=np.asarray(prof,float);rad=np.broadcast_to(np.asarray(rad,float),(len(p),));q=round_poly(p,[0,*rad[1:-1],0],seg);return q
def turn(mat,prof,seg=48,at=(0,0,0),warp=None,**k):
    """Turned: [(radius,height)] from the middle of the foot, up the outside, to the middle inside. warp(P)->P."""
    pr=np.asarray(prof,float);t=np.arange(seg)/seg*2*pi;P=np.stack([pr[:,:1]*np.cos(t),pr[:,:1]*np.sin(t),np.repeat(pr[:,1:],seg,1)],2)
    L=P.copy()
    if warp:P=warp(P)
    return grid(mat,P,True,loc=L,kind='turn',**k).move(*at)
def tube(mat,pts,r,sides=8,n=None,up=(0,0,1),cap_=True,**k):
    p=spline(pts,n) if n else np.asarray(pts,float);T=unit(np.gradient(p,axis=0));N=[unit(np.cross(T[0],A(*up)) if abs(T[0]@A(*up))<.95 else np.cross(T[0],A(1,.3,0)))]
    for i in range(1,len(p)):N.append(unit(N[-1]-T[i]*(N[-1]@T[i])))
    N=np.array(N);S=np.cross(T,N);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];t=np.arange(sides)/sides*2*pi
    rr=np.array([r(x/s[-1]) for x in s]) if callable(r) else np.full(len(p),r)
    P=p[:,None]+rr[:,None,None]*(N[:,None]*np.cos(t)[None,:,None]+S[:,None]*np.sin(t)[None,:,None]);L=np.stack(np.broadcast_arrays(s[:,None],rr[:,None]*np.cos(t),rr[:,None]*np.sin(t)),2)
    g=grid(mat,P,True,loc=L,**k)
    if cap_:kk={**k,'seed':g[0].seed};g+=cap(mat,P[0],-T[0],L[0],**kk)+cap(mat,P[-1],T[-1],L[-1],**kk)
    return g
def ball(mat,c,r,seg=16,rows=10,sq=(1,1,1),**k):
    a=np.linspace(-pi/2,pi/2,rows+1);return turn(mat,np.c_[r*np.cos(a),r*np.sin(a)],seg,c,warp=lambda P:P*A(*sq),**k)
def sheet(mat,f,nu,nv,t,size=None,edge=2,**k):
    """Cloth or paper: f(u,v)->points over the unit square (arrays), given thickness t with a round edge. loc: (u,v,side) in metres of `size`."""
    u=np.linspace(0,1,nu+1);v=np.linspace(0,1,nv+1);U,V=np.meshgrid(u,v,indexing='ij');P=f(U,V);du=np.gradient(P,axis=0);dv=np.gradient(P,axis=1);N=unit(np.cross(du,dv))
    if size is None:size=(np.linalg.norm(np.diff(P,axis=0),axis=2).sum(0).mean(),np.linalg.norm(np.diff(P,axis=1),axis=2).sum(1).mean())
    L=np.stack([(U-.5)*size[0],(V-.5)*size[1],np.zeros_like(U)],2);uv=L[:,:,:2]
    a=grid(mat,P+N*t/2,False,uv=uv,loc=L+A(0,0,t/2),N=N,out=N,**k);kk={**k,'seed':a[0].seed}
    a+=grid(mat,P-N*t/2,False,uv=uv,loc=L-A(0,0,t/2),N=-N,out=-N,**kk)
    # The edge all round.
    idx=[(i,0) for i in range(nu)]+[(nu,j) for j in range(nv)]+[(i,nv) for i in range(nu,0,-1)]+[(0,j) for j in range(nv,0,-1)];I=tuple(np.array(idx).T);E=P[I];M=N[I]
    T=unit(np.roll(E,-1,0)-np.roll(E,1,0));O=np.cross(T,M);
    if ((E-P.mean((0,1)))*O).sum()<0:O=-O
    ang=np.linspace(-pi/2,pi/2,edge+2);R=np.array([E+M*np.sin(x)*t/2+O*np.cos(x)*t/2 for x in ang]);NN=np.array([M*np.sin(x)+O*np.cos(x) for x in ang]);LL=np.array([L[I]+A(0,0,np.sin(x)*t/2) for x in ang])
    return a+grid(mat,R,True,loc=LL,N=NN,out=NN,**kk)
def noise3(P,s,seed=0):
    """Cheap smooth noise for shapes (sum of sines), about -1..1."""
    g=np.random.default_rng(seed);o=0
    for _ in range(7):
        d=unit(g.standard_normal(3))*(.6+.9*g.random());o=o+np.sin((P/s)@d*2*pi*.55+g.random()*6.283)
    return o/7**.5/1.2

def luted(g,body,axis_r,reach=.012,most=1.):
    """Stuck on wet: near the turned body the normals run over into its own. axis_r(z)->radius of the body, about its own axis."""
    for p in g:
        r=np.hypot(p.v[:,0],p.v[:,1]);R=axis_r(p.v[:,2]);w=(1-smooth(r-R,-.002,reach))*most;e=5e-4;sl=(axis_r(p.v[:,2]+e)-axis_r(p.v[:,2]-e))/(2*e);n=unit(np.c_[p.v[:,0]/np.maximum(r,1e-9),p.v[:,1]/np.maximum(r,1e-9),-sl]);p.n=unit(p.n*(1-w[:,None])+n*w[:,None])
    return g
def holed(outer,holes):
    """One loop that goes round a shape and round what is cut out of it, by way of a cut no wider than nothing."""
    L=[tuple(p) for p in np.asarray(outer,float)]
    for h in holes:
        h=[tuple(p) for p in np.asarray(h,float)][::-1];D=np.linalg.norm(np.array(L)[:,None]-np.array(h)[None],axis=2);i,j=np.unravel_index(D.argmin(),D.shape);L=L[:i+1]+h[j:]+h[:j+1]+L[i:]
    return np.array(L)
def plate(mat,out,holes,z0,z1,r=.001,seg=1,loc=None,**k):
    """A slab with holes through it, every edge eased."""
    ccw=lambda p:p if np.sum(p[:,0]*np.roll(p[:,1],-1)-p[:,1]*np.roll(p[:,0],-1))>0 else p[::-1]
    out=ccw(np.asarray(out,float));holes=[ccw(np.asarray(h,float)) for h in holes];g=Set();sd=k.pop('seed',None) or Part.n_*7+11;lc=loc or (lambda P:P)
    prof=[(r*(1-np.sin(x)),z0+r*(1-np.cos(x))) for x in np.linspace(0,pi/2,seg+1)]+[(r*(1-np.cos(x)),z1-r*(1-np.sin(x))) for x in np.linspace(0,pi/2,seg+1)]
    for q,s in [(out,1)]+[(h,-1) for h in holes]:
        P=np.array([np.c_[inset(q,s*a),np.full(len(q),z)] for a,z in prof]);c=q.mean(0);o=np.zeros_like(P);T=np.roll(q,-1,0)-np.roll(q,1,0);o[...,:2]=np.c_[T[:,1],-T[:,0]]*s;g+=grid(mat,P,True,loc=lc(P),out=unit(o),seed=sd,**k)
    for z,s in((z1,1),(z0,-1)):
        L=holed(inset(out,r),[inset(h,-r) for h in holes]);P=np.c_[L,np.full(len(L),z)];g+=cap(mat,P,(0,0,s),lc(P),seed=sd,**k)
    return g
def lay(g,frame):
    """Things made lying in x,y,z carried to frame=(origin, x axis, y axis, z axis)."""
    o,x,y,z=(A(*q) for q in frame);R=np.stack([x,y,z],1)
    for p in g:p.v=p.v@R.T+o;p.n=p.n@R.T
    return g
def hexn(r,h,at=(0,0,0),mat='steel',**k):
    t=np.arange(6)/6*2*pi;return slab(mat,np.c_[r*np.cos(t),r*np.sin(t)],0,h,r*.12,.0003,seg=1,**k).move(*at)
