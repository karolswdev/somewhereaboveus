# The tea towel over the top rail of the chair (chair's own frame: it faces +y, its back at y -.24). python procession_cloth.py
import numpy as np
from xpbd import *
w,L=.30,.64;nu,nv=108,52;a=.395;top=.853;yc=-.2485;half=.0135
u=np.linspace(0,L,nu);v=np.linspace(0,1,nv);G=np.zeros((nu,nv,3));g=np.random.default_rng(3)
for i,q in enumerate(u):
    t=np.clip((q-a)/half,-np.pi/2,np.pi/2);o=np.array([-np.sin(t)*half,np.cos(t)*half]);n=np.array([-np.sin(t),np.cos(t)]);s=q-a-t*half
    # In folds: as much cloth again as there is room for, less of it over the rail.
    f=(.017+.004*np.sin(q*11))*(1+np.sin(v*2*np.pi*1.45+.9+.9*np.sin(q*6)+.55*np.sin(v*5+q*4)))*(.42+.58*min(1,abs(q-a)/.10))+.004
    ry=.032*max(0,min(1,(a-q-.10)/.05)) if q<a else 0
    G[i,:,0]=(v-.5)*.205*(1+.10*min(1,abs(q-a)/.2))+.010+.10*0;G[i,:,1]=yc+o[0]+n[0]*f+ry;G[i,:,2]=top+o[1]+n[1]*f*.5-abs(s)
U=np.stack(np.meshgrid(u,v*w,indexing='ij'),2).reshape(-1,2)
S,H,B=grid_springs(nu,nv);r=lambda E:rest_of(E,U)
tilt=.14
def bowed(f):
    # The rails are bowed: straightened out before they are measured.
    def g(P):
        Q=P.copy();Q[:,1]+=.014*(1-np.clip(P[:,0]/.1655,-1,1)**2)-.001;return f(Q)
    return g
zy=lambda z:np.interp(z,[.62,.70,.78,.86],[-.206,-.2185,-.2330,-.246])
solid=bowed(join(box((0,zy(.818),.818),(.42,.021,.067),.005,tilt),box((0,zy(.655),.655),(.42,.021,.057),.005,tilt)))
mid=int(round(a/L*(nu-1)));pins=[(mid+k)*nv+c for k in(-1,0,1) for c in range(nv)]
P=relax(G.reshape(-1,3),[(S,r(S),1e-8),(H,r(H),3e-6),(B,r(B)*.985,6e-5)],pins=pins,solid=solid,frames=110,sub=14,damp=3.5,gap=.0025,mu=.35,self_r=.004)
np.save('procession_towel.npy',P.reshape(G.shape).astype(np.float32));print(P.min(0).round(3),P.max(0).round(3))
