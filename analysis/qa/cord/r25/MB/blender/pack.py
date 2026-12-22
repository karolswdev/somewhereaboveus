# Charts are nearly all strips, squares and discs: laid as rectangles against a skyline, longest first.
import numpy as np
def fit(wh,S,gap):
    """wh in texels: positions and which were turned, or None."""
    o=np.argsort(-wh.max(1)*1000-wh.min(1));sky=np.zeros(S);at=np.zeros((len(wh),2));tn=np.zeros(len(wh),bool)
    for i in o:
        best=None
        for t in(0,1):
            w,h=wh[i][::-1] if t else wh[i];w=int(np.ceil(w+gap));h=h+gap
            if w>S or h>S:continue
            m=np.lib.stride_tricks.sliding_window_view(sky,w).max(1);waste=m*w-np.r_[0,np.cumsum(sky)][w:]+np.r_[0,np.cumsum(sky)][:-w];c=m+h+.25*waste/w;x=int(np.argmin(np.where(m+h<=S,c,1e18)))
            if m[x]+h<=S and (best is None or c[x]<best[0]):best=(c[x],x,m[x],w,h,t)
        if best is None:return
        _,x,y,w,h,t=best;sky[x:x+w]=y+h;at[i]=(x+gap/2,y+gap/2);tn[i]=t
    return at,tn
def pack(uvs,S,gap=4):
    """uvs: one array a chart, in metres. Returns them in 0..1 and texels a metre."""
    R=[]
    for u in uvs:
        # Straightened: the turn that makes its box smallest.
        best=(1e9,0)
        for a in np.linspace(0,np.pi/2,31)[:-1]:
            c,s=np.cos(a),np.sin(a);q=u@np.array([[c,s],[-s,c]]);e=np.ptp(q,0);k=e[0]*e[1]*(1 if a==0 else 1.02)
            if k<best[0]:best=(k,a)
        c,s=np.cos(best[1]),np.sin(best[1]);q=u@np.array([[c,s],[-s,c]]);R.append(q-q.min(0))
    wh=np.array([np.ptp(q,0) for q in R]);lo,hi=10.,(S*S/wh.prod(1).sum())**.5
    good=None
    for _ in range(13):
        k=(lo+hi)/2;f=fit(wh*k,S,gap)
        if f:lo=k;good=(k,f)
        else:hi=k
    k,(at,tn)=good;out=[]
    for q,p,t in zip(R,at,tn):
        q=q*k
        if t:q=np.c_[q[:,1].max()-q[:,1],q[:,0]]
        out.append((q+p)/S)
    return out,k
