# The bow behind the chair and its two ends. The chair faces -y; its back leans to +y as it goes up. python cathedral_cloth.py
import numpy as np
from xpbd import *
W=.150;n=np.array([0,.894,-.447]);BK=lambda z:-.2+.5*z     # the middle of the posts, y at height z
K=np.array([0.,BK(.752)+.034,.748]);nv=21;v=np.linspace(0,1,nv)
def solid(P):
    d=(P-np.array([0,BK(.75),.75]))@n-.026;d=np.where(P[:,2]<.60,1.,d);return d,np.tile(n,(len(P),1))
def ribbon(name,L,center,across,wide,pins,seed,frames=70,diag=0.,bend=2e-5,g=9.81):
    nu=len(center);u=np.linspace(0,1,nu);T=np.gradient(center,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];X=across-T*(across*T).sum(1)[:,None];X/=np.linalg.norm(X,axis=1)[:,None];N=np.cross(T,X);G=np.zeros((nu,nv,3))
    for i in range(nu):
        w=wide[i];r=np.clip(w/W,.12,1.);k=3.0;a=np.sqrt(max(0,(1/r)**1.25-1))*w/(k*2*np.pi)*1.5;a=min(a,.0125);ph=.8*np.sin(u[i]*4+seed);G[i]=center[i]+X[i]*((v-.5)*w)[:,None]+N[i]*(a*np.sin(v*2*np.pi*k+ph))[:,None]
    ul=np.linspace(0,L,nu);U=np.stack(np.meshgrid(ul,v*W,indexing='ij'),2);
    if diag:U[...,0]=U[...,0]*(1-diag*(v-.5)[None]*(ul/L)[:,None]);
    U=U.reshape(-1,2);S,H,B=grid_springs(nu,nv);r=lambda E:rest_of(E,U);P=relax(G.reshape(-1,3),[(S,r(S),1e-8),(H,r(H),4e-6),(B,r(B),bend)],pins=[i*nv+j for i in pins for j in range(nv)],solid=solid,frames=frames,sub=14,damp=4.,gap=.001,mu=.3,self_r=.0045,g=g);np.save(f'cathedral_{name}.npy',P.reshape(G.shape).astype(np.float32));print(name,P.min(0).round(3),P.max(0).round(3))
def sp(p,m):
    from kit import spline
    return spline(p,m)
for s,name,drop,l in((-1,'earl',-.36,.40),(1,'earr',-.44,.38)):
    d=np.array([s*np.cos(drop),0,np.sin(drop)]);e=np.array([-s*np.sin(drop)*-1*-1,0,np.cos(drop)]);y=np.array([0,1.,0]);nu=44
    c=sp([K+d*.004+y*.006,K+d*.040+y*.016,K+d*.100+y*.034,K+d*.155+y*.036,K+d*.176+y*.020,K+d*.160+y*.004,K+d*.100-y*.004,K+d*.040-y*.004,K+d*.004-y*.004],nu);L=np.linalg.norm(np.diff(c,axis=0),axis=1).sum()
    u=np.linspace(0,1,nu);w=np.interp(np.minimum(u,1-u)*2,[0,.12,.35,.65,1],[.026,.040,.085,.118,.122]);ribbon(name,L*1.05,c,np.tile(e,(nu,1)),w,[0,1,nu-2,nu-1],3+s,frames=26,bend=8e-7,g=1.6)
for s,name,L,x1 in((-1,'taill',.285,-.075),(1,'tailr',.360,.040)):
    nu=40;c=sp([K+[s*.004,.004,-.004],K+[s*.012+x1*.15,.010,-.040],K+[x1*.45,.014,-.130],K+[x1*.8,.006,-.230],K+[x1,.0,-L]],nu);u=np.linspace(0,1,nu);w=np.interp(u,[0,.1,.35,.7,1],[.024,.034,.066,.092,.104]);ribbon(name,L,c,np.tile([1.,0,.0],(nu,1)),w,[0,1],8+s,frames=80,diag=.20*s,bend=1.2e-5)
