# A small cloth solver (extended position-based dynamics): points, springs that cannot be cheated, solids given as distances.
import numpy as np
from scipy.spatial import cKDTree
def colour(E,n):
    """Springs in groups that share no point: each group is solved at once."""
    used=[0]*n;out=[]
    for k,(a,b) in enumerate(E.tolist()):
        m=used[a]|used[b];c=0
        while m>>c&1:c+=1
        used[a]|=1<<c;used[b]|=1<<c
        while len(out)<=c:out.append([])
        out[c].append(k)
    return [np.array(x) for x in out]
def grid_springs(nu,nv,wrap=False):
    I=np.arange(nu*nv).reshape(nu,nv);w=(lambda A,k:np.roll(A,-k,1)) if wrap else None;S=[];B=[]
    S.append(np.stack([I[:-1],I[1:]],2).reshape(-1,2));H=[];B.append(np.stack([I[:-2],I[2:]],2).reshape(-1,2))
    if wrap:
        S.append(np.stack([I,w(I,1)],2).reshape(-1,2));H.append(np.stack([I[:-1],w(I,1)[1:]],2).reshape(-1,2));H.append(np.stack([I[1:],w(I,1)[:-1]],2).reshape(-1,2));B.append(np.stack([I,w(I,2)],2).reshape(-1,2))
    else:
        S.append(np.stack([I[:,:-1],I[:,1:]],2).reshape(-1,2));H.append(np.stack([I[:-1,:-1],I[1:,1:]],2).reshape(-1,2));H.append(np.stack([I[1:,:-1],I[:-1,1:]],2).reshape(-1,2));B.append(np.stack([I[:,:-2],I[:,2:]],2).reshape(-1,2))
    return np.vstack(S),np.vstack(H),np.vstack(B)
def faces_of(nu,nv,wrap=False):
    return [(a*nv+b,(a+1)*nv+b,(a+1)*nv+(b+1)%nv,a*nv+(b+1)%nv) for a in range(nu-1) for b in range(nv if wrap else nv-1)]
def relax(P,groups,pins=(),solid=None,frames=90,sub=12,dt=1/60,damp=2.,gap=.002,mu=.5,g=9.81,self_r=0.,iters=1,move=None,extra=None,mass=None):
    """groups: [(E (k,2), rest (k,), compliance)]. solid(P)->(distance,normal). Returns where it comes to rest."""
    P=np.array(P,float);n=len(P);V=np.zeros_like(P);w=np.ones(n) if mass is None else 1/np.asarray(mass,float);pins=np.asarray(list(pins),int);w[pins]=0;home=P[pins].copy();J=[]
    for E,r,c in groups:
        for q in colour(E,n):J.append((E[q,0],E[q,1],r[q],c))
    h=dt/sub;near=None;pair=None
    if self_r:
        # Neighbours in the cloth are allowed to be neighbours.
        import scipy.sparse as sp
        A=sp.coo_matrix((np.ones(len(groups[0][0])),groups[0][0].T),(n,n));A=((A+A.T+sp.eye(n))>0).astype(np.int32);A=((A@A)>0).astype(np.int32);A=((A@A)>0).tocsr()
    for f in range(frames):
        if move is not None:home=move(f/frames,home)
        if self_r:
            q=cKDTree(P).query_pairs(self_r*1.6,output_type='ndarray')
            if len(q):q=q[np.asarray(A[q[:,0],q[:,1]]).ravel()==0]
            pair=q if len(q) else None
        for s in range(sub):
            V[:,2]-=g*h;V*=max(0,1-damp*h);O=P.copy();P=P+V*h*(w>0)[:,None];P[pins]=home
            for _ in range(iters):
                for a,b,r,c in J:
                    d=P[a]-P[b];l=np.sqrt((d*d).sum(1))+1e-12;wa,wb=w[a],w[b];k=(l-r)/(wa+wb+c/(h*h)+1e-12);d*=(k/l)[:,None];P[a]-=d*wa[:,None];P[b]+=d*wb[:,None]
            if pair is not None:
                a,b=pair.T;d=P[a]-P[b];l=np.sqrt((d*d).sum(1))+1e-12;m=l<self_r
                if m.any():
                    a,b,d,l=a[m],b[m],d[m],l[m];z=(d*((self_r-l)/l*.4)[:,None]);np.add.at(P,a,z*(w[a]>0)[:,None]);np.add.at(P,b,-z*(w[b]>0)[:,None])
            if solid is not None:
                d,N=solid(P);m=(d<gap)&(w>0)
                if m.any():
                    P[m]+=N[m]*(gap-d[m])[:,None];t=P[m]-O[m];t-=N[m]*(t*N[m]).sum(1)[:,None];P[m]-=t*mu
            if extra is not None:P=extra(P,f/frames)
            V=(P-O)/h
            sp_=np.sqrt((V*V).sum(1));V*=np.minimum(1,2.5/np.maximum(sp_,1e-9))[:,None]
    return P
def rest_of(E,U):return np.linalg.norm(U[E[:,0]]-U[E[:,1]],axis=1)
# --- solids
def join(*fs):
    def f(P):
        r=[q(P) for q in fs];D=np.stack([a for a,_ in r]);k=D.argmin(0);i=np.arange(len(P));return D[k,i],np.stack([b for _,b in r])[k,i]
    return f
def box(c,s,r=.004,rx=0.):
    c=np.array(c,float);q=np.array(s,float)/2-r;R=np.array([[1,0,0],[0,np.cos(rx),-np.sin(rx)],[0,np.sin(rx),np.cos(rx)]])
    def f(P):
        p=(P-c)@R;a=np.abs(p)-q;o=np.maximum(a,0);l=np.linalg.norm(o,axis=1);ins=a.max(1);k=a.argmax(1);n=np.where((l>1e-9)[:,None],o/np.maximum(l,1e-9)[:,None],np.eye(3)[k])*np.where(p<0,-1,1);return np.where(l>1e-9,l,ins)-r,n@R.T
    return f
def capsule(a,b,r):
    a,b=np.array(a,float),np.array(b,float);d=b-a;L=d@d
    def f(P):
        t=np.clip((P-a)@d/L,0,1);v=P-a-t[:,None]*d;l=np.linalg.norm(v,axis=1)+1e-12;return l-r,v/l[:,None]
    return f
def wall(axis,at,sign):
    e=np.zeros(3);e[axis]=sign
    def f(P):return (P[:,axis]-at)*sign,np.tile(e,(len(P),1))
    return f
def field(fn,e=5e-4):
    """Any distance function; its slope by differences."""
    def f(P):
        d=fn(P);n=np.stack([fn(P+np.eye(3)[i]*e)-d for i in range(3)],1);return d,n/np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
    return f
