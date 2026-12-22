# What Blender is not needed for: corner normals, packing the charts, and the painter's table of every corner.
import numpy as np,time
def corner(P):
    """Every corner's normal: the faces round it that turn less than `sharp`, by their area. And how sharply it stands out."""
    cnt=np.array([len(q) for q in P.f]);ix=np.concatenate([np.array(q) for q in P.f]);fc=np.repeat(np.arange(len(cnt)),cnt);st=np.r_[0,np.cumsum(cnt)[:-1]]
    a=P.v[ix];o=P.v[ix[st]][fc];nx=np.arange(len(ix))+1;last=st+cnt-1;nx[last]=st;c=np.cross(a-o,a[nx]-o);A=np.zeros((len(cnt),3));np.add.at(A,fc,c)
    l=np.linalg.norm(A,axis=1);bad=l<1e-14;N=A/np.where(bad,1,l)[:,None];w=np.minimum(l,np.percentile(l,99.9)*1.)
    order=np.argsort(ix,kind='stable');s=ix[order];b=np.r_[0,np.flatnonzero(np.diff(s))+1,len(s)];out=np.zeros((len(ix),3));cs=np.cos(np.radians(P.sharp));sz=np.diff(b)
    for k in np.unique(sz):
        g=order[b[:-1][sz==k][:,None]+np.arange(k)];n=N[fc[g]];ok=np.einsum('aik,ajk->aij',n,n)>cs-1e-9;out[g]=np.einsum('aij,aj,ajk->aik',ok.astype(float),w[fc[g]],n)
    l=np.linalg.norm(out,axis=1);out=np.where(l[:,None]>1e-15,out/np.where(l,l,1)[:,None],N[fc])
    vn=np.zeros_like(P.v);np.add.at(vn,ix,out);vn/=np.linalg.norm(vn,axis=1)[:,None]+1e-15
    i,j=ix,ix[nx];d=P.v[j]-P.v[i];dl=np.linalg.norm(d,axis=1)+1e-9;k=((vn[j]-vn[i])*d).sum(1)/dl**2;K=np.zeros(len(P.v));C=np.zeros(len(P.v))
    for q in(i,j):np.add.at(K,q,k);np.add.at(C,q,1)
    return cnt,ix,out,(K/np.maximum(C,1))[ix]
def pack(own,size,margin):
    """Every chart in its own upright box, tallest first, let down onto the skyline; as large as will go."""
    U=np.vstack([p.uv*p.dens for p in own]);isl=np.zeros(len(U),int);k=n=0
    for p in own:
        # Charts: faces that share a corner at the same place on the plane.
        key=np.c_[p.ix,np.round(p.uv*2e5).astype(np.int64)];_,c=np.unique(key,axis=0,return_inverse=True);c=c.ravel();par=np.arange(c.max()+1)
        def find(a):
            while par[a]!=a:par[a]=par[par[a]];a=par[a]
            return a
        j=0
        for m in p.cnt:
            r=find(c[j])
            for t in range(j+1,j+m):
                q=find(c[t])
                if q!=r:par[q]=r
            j+=m
        root=np.array([find(a) for a in range(len(par))]);_,g=np.unique(root[c],return_inverse=True);isl[k:k+len(c)]=g.ravel()+n;n+=g.max()+1;k+=len(c)
    lo=np.full((n,2),1e9);hi=-lo;np.minimum.at(lo,isl,U);np.maximum.at(hi,isl,U);wh=hi-lo;tall=wh[:,1]>wh[:,0];wh=np.where(tall[:,None],wh[:,::-1],wh);order=np.lexsort((-wh[:,0],-np.round(wh[:,1],4)));order=np.argsort(-(wh[:,1]+.25*wh[:,0]))
    def lay(s):
        G=2;W=size//G;sky=np.zeros(W,int);at=np.zeros((n,2))
        for i in order:
            w,h=np.ceil((wh[i]*s+margin)/G).astype(int);w=max(w,1)
            best=None
            for rot in((0,1) if h<W and w<W else (0,)):
                a,b=(w,h) if not rot else (h,w)
                if a>W:continue
                t=np.lib.stride_tricks.sliding_window_view(sky,a).max(1);x=int(np.argmin(t));y=t[x]+b
                if best is None or y<best[0]-.01:best=(y,x,t[x],a,b,rot)
            if best is None or best[0]>W:return None
            y,x,t,a,b,rot=best;sky[x:x+a]=y;at[i]=(x*G+margin/2,t*G+margin/2);turned[i]=rot
        return at
    turned=np.zeros(n,int);total=(wh[:,0]*wh[:,1]).sum();hi_s=size/total**.5;lo_s=hi_s*.3;best=None
    for _ in range(9):
        s=(lo_s+hi_s)/2;r=lay(s)
        if r is None:hi_s=s
        else:lo_s=s;best=(s,r,turned.copy())
    s,at,rt=best;q=(U-lo[isl])*s;sw=tall[isl]^(rt[isl]==1);q=np.where(sw[:,None],q[:,::-1],q)+at[isl];print(f'    {n} charts, {total*s*s/size**2:.0%} full');return q/size,1000/s
def fold(parts,SHEETS,log=print):
    """Normals and a place on its sheet for every corner of every part. Gives {sheet: (all its parts, the ones painted, its settings)}."""
    t0=time.time();where={m:s for s,d in SHEETS.items() for m in d['mats']};out={}
    for p in parts:
        p.cnt,p.ix,p.ln,p.curv=corner(p)
        if p.v0 is None:p.v0=p.v
    for sh,d in SHEETS.items():
        ps=[p for p in parts if where[p.mat]==sh]
        if not ps:continue
        own=[p for p in ps if p.src is None];ids={id(p) for p in own}
        for p in ps:assert p.src is None or id(p.src) in ids,'an instance of nothing: '+p.mat
        if d.get('plain'):
            for p in ps:p.at=p.uv/d.get('tile',1.)
        else:
            q,mm=pack(own,d['size'],d.get('margin',4));k=0
            for p in own:p.at=q[k:k+len(p.ix)];k+=len(p.ix)
            log(f'{sh}: {mm:.2f} mm a dot')
            for p in ps:
                if p.src is not None:assert len(p.src.ix)==len(p.ix);p.at=p.src.at
        out[sh]=(ps,own,d)
    from collections import Counter
    c=Counter();n=Counter()
    for p in parts:c[p.mat]+=p.tris();n[p.mat,p.tris()]+=1
    log('TRIS',sum(c.values()),dict(c.most_common(14)));log('  most:',', '.join(f'{m} {t}x{k}' for (m,t),k in sorted(n.items(),key=lambda q:-q[0][1]*q[1])[:14]));log('folded in',round(time.time()-t0,1),'s');return out
def table(sheets):
    out={}
    for sh,(ps,own,d) in sheets.items():
        if d.get('plain'):continue
        T=[];K=[];mats=d['mats'];k=0
        U=np.vstack([p.at for p in own]);P=np.vstack([p.v[p.ix] for p in own]);L=np.vstack([p.v0[p.ix] for p in own]);N=np.vstack([p.ln for p in own]);C=np.concatenate([p.curv for p in own]);M=np.vstack([p.uv for p in own]);S=np.concatenate([np.full(len(p.ix),p.shade) for p in own])
        for i,p in enumerate(own):
            b=k+np.r_[0,np.cumsum(p.cnt)[:-1]]
            for s in np.unique(p.cnt):
                q=b[p.cnt==s]
                for j in range(1,s-1):T.append(np.c_[q,q+j,q+j+1]);K.append(np.c_[np.full(len(q),mats.index(p.mat)),np.full(len(q),i)])
            k+=len(p.ix)
        out.update({sh+'/'+a:b.astype(np.float32) for a,b in dict(U=U,P=P,L=L,N=N,C=C,M=M,S=S).items()});out[sh+'/T']=np.vstack(T).astype(np.int32);out[sh+'/K']=np.vstack(K).astype(np.int32)
    return out
