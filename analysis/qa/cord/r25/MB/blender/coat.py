# How a coat that has been hung is read: any place on it by how far down and how far round it is (metres, from the middle of
# the front, + to the wearer's left as it faces the room, +x). Shared by the cloth (wardrobe_cloth.py) and the model (wardrobe.py).
import numpy as np
pi=np.pi
GIRTH=1.06
class Coat:
    def __init__(s,P,L):
        s.P=P;s.L=L;s.nu,s.nv=P.shape[:2];du=np.gradient(P,axis=0);dv=np.roll(P,-1,1)-np.roll(P,1,1);N=np.cross(du,dv);N/=np.linalg.norm(N,axis=2)[...,None]+1e-12;c=P.mean(1,keepdims=True);s.N=N if ((P-c)*N)[...,:2].sum()>0 else -N
    def at(s,d,x,off=0.):
        """d down from the neck, x round; arrays of one shape."""
        d,x=np.broadcast_arrays(np.asarray(d,float),np.asarray(x,float));i=np.clip(d/s.L*(s.nu-1),0,s.nu-1.001);j=(x/GIRTH*s.nv)%s.nv;a=i.astype(int);b=j.astype(int);f=(i-a)[...,None];g=(j-b)[...,None];b1=(b+1)%s.nv
        mixn=lambda A:(A[a,b]*(1-f)+A[a+1,b]*f)*(1-g)+(A[a,b1]*(1-f)+A[a+1,b1]*f)*g
        n=mixn(s.N);n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-12;return mixn(s.P)+n*(np.asarray(off,float)[...,None] if np.ndim(off) else off),n
def soft(P,k,wrap=True,axis=0):
    """Smoothed a little along an axis (offsets laid over folds should not follow every one of them)."""
    for _ in range(k):
        if axis==1 and wrap:P=(np.roll(P,1,1)+2*P+np.roll(P,-1,1))/4
        else:
            Q=P.copy();q=[slice(None)]*P.ndim;a,b,c=list(q),list(q),list(q);a[axis]=slice(0,-2);b[axis]=slice(1,-1);c[axis]=slice(2,None);Q[tuple(b)]=(P[tuple(a)]+2*P[tuple(b)]+P[tuple(c)])/4;P=Q
    return P
