# The coats, hung by their loops. Each is a body and two sleeves cut to size and let go: python wardrobe_cloth.py [name]
# x along the board, the wall at y 0, the room at -y, z up. A coat is made about its own hook (x 0).
import sys,numpy as np
from xpbd import *
pi=np.pi
def smooth(x,a,b):
    t=np.clip((np.asarray(x,float)-a)/(b-a),0,1);return t*t*(3-2*t)
TOP=1.612;WALL=-.017
SPEC=dict(
 overcoat=dict(L=1.03,neck=.42,chest=1.04,hem=1.14,bend=2.5e-6,sl=.60,sc=(.40,.31),drop=.115,half=.170,lim=(.30,.232),seed=1,deep=.066),
 puffer=dict(L=.70,neck=.44,chest=1.06,hem=.92,bend=6e-7,sl=.57,sc=(.47,.33),drop=.095,half=.166,lim=(.220,.220),seed=2,deep=.080),
 parka=dict(L=.87,neck=.42,chest=1.10,hem=1.22,waist=(.44,.80),bend=1.2e-5,sl=.58,sc=(.40,.29),drop=.125,half=.163,lim=(.232,.30),seed=3,deep=.064),
 mac=dict(L=.78,neck=.42,chest=1.02,hem=1.16,bend=5e-6,sl=.55,sc=(.39,.32),drop=.130,half=.158,lim=(.3,.3),twin=.018,seed=4,deep=.064))
nu,nv=44,80;su,sv=30,26
def make(n):
    q=SPEC[n];g=np.random.default_rng(q['seed']);L=q['L'];s=np.linspace(0,1,nu)**1.0*L;th=np.arange(nv)/nv*2*pi
    circ=q['neck']+(q['chest']-q['neck'])*smooth(s,0,.21)+(q['hem']-q['chest'])*smooth(s,.25,L)
    if 'waist' in q:circ=circ*(1-(1-q['waist'][1]/q['chest'])*np.exp(-((s-q['waist'][0])/.045)**2))
    # Laid out at first as it will hang: the shoulders over their slope, the rest straight down with the slack in folds.
    sh=.215;z=TOP-np.where(s<sh,q['drop']*(s/sh)**1.0*1.0,q['drop']+(s-sh));a=np.interp(s,[0,.05,sh,sh+.12,L],[.060,.088,q['half'],q['half']+.004,q['half']+.022]);b=np.interp(s,[0,.05,sh,L],[.043,.050,q['deep'],q['deep']*1.02]);yc=WALL-.004-b
    G=np.zeros((nu,nv,3));ph=g.random(4)*6
    for i in range(nu):
        e=1.25 if s[i]>.1 else 1.;c,k=np.cos(th),np.sin(th);r=1+.075*smooth(s[i],.16,.45)*np.sin(9*th+ph[0]+1.4*np.sin(s[i]*4+ph[1]))+.035*smooth(s[i],.2,.6)*np.sin(17*th+ph[2])
        G[i]=np.c_[a[i]*np.sign(k)*np.abs(k)**(1/e)*r,yc[i]-b[i]*np.sign(c)*np.abs(c)**(1/e)*r,np.full(nv,z[i])]
    S,H,B=grid_springs(nu,nv,True);ds=np.diff(s)
    # Rest lengths: down, the cloth's own; round, each ring's share of its girth.
    ri=lambda E:(E//nv);
    def rest(E):
        i=E//nv;j=E%nv;dj=np.abs(i[:,0]-i[:,1])*0+np.minimum((j[:,0]-j[:,1])%nv,(j[:,1]-j[:,0])%nv);w=(circ[i[:,0]]+circ[i[:,1]])/2/nv*dj;return np.hypot(w,s[i[:,0]]-s[i[:,1]])
    rB=rest(B);y0=yc[8]
    # What holds the shoulders out is the tailor's work inside them.
    side_=[wall(0,-q['lim'][0],1),wall(0,q['lim'][1],-1)]
    sol=join(wall(1,WALL,-1),*side_,*[capsule((sg*.030,-.066,TOP-.028),(sg*(q['half']-.022),-.068,TOP-q['drop']-.022),.030) for sg in(-1,1)])
    pins=np.arange(nv)
    P=relax(G.reshape(-1,3),[(S,rest(S),2e-8),(H,rest(H),3e-6),(B,rB,q['bend'])],pins=pins,solid=sol,frames=85,sub=12,damp=3.5,gap=.003,mu=.5,self_r=.007).reshape(G.shape)
    np.save(f'wardrobe_{n}.npy',P.astype(np.float32));print(n,P.reshape(-1,3).min(0).round(3),P.reshape(-1,3).max(0).round(3),flush=True)
    # The body, for the sleeves to lie against.
    du=np.gradient(P,axis=0);dv=np.roll(P,-1,1)-np.roll(P,1,1);N=np.cross(du,dv);N/=np.linalg.norm(N,axis=2)[...,None]+1e-12
    if ((P-P.mean((0,1)))*N)[...,:2].sum()<0:N=-N
    T=cKDTree(P.reshape(-1,3));Pn=N.reshape(-1,3);Pp=P.reshape(-1,3)
    def body(X):
        d,i=T.query(X,k=3);w=1/(d+1e-4);w/=w.sum(1)[:,None];p=(Pp[i]*w[...,None]).sum(1);m=(Pn[i]*w[...,None]).sum(1);m/=np.linalg.norm(m,axis=1)[:,None]+1e-9;h=((X-p)*m).sum(1);return np.where((d[:,0]<.05)&(h>-.045)&(X[:,2]<TOP-q['drop']-.10),h,1.),m
    for sg,nm in((-1,'l'),(1,'r')):
        t=np.linspace(0,1,su);ls=t*q['sl'];cs=q['sc'][0]+(q['sc'][1]-q['sc'][0])*smooth(t,0,.8);tip=np.array([sg*(q['half']-.024),-.068,TOP-q['drop']-.020]);G=np.zeros((su,sv,3));tt=np.arange(sv)/sv*2*pi
        # It starts just clear of the coat's side, wherever that has come to hang, and leans in from there.
        ze=np.linspace(P[...,2].min(),TOP,60);ex=np.array([max([abs(p[0]) for p in Pp[np.abs(Pp[:,2]-z_)<.02] if p[0]*sg>0]+[.0]) for z_ in ze]);zs=tip[2]-np.interp(t,[0,.10,.25,1],[0,.045,.135,q['sl']*.985]);xo=np.interp(zs,ze,ex)+.043;xl=q['lim'][0 if sg<0 else 1]-.040;fw=np.maximum(xo-xl,0);xo=np.minimum(xo,xl)
        path=np.stack([sg*(abs(tip[0])+(xo-abs(tip[0]))*smooth(t,0,.20)),tip[1]+np.interp(t,[0,.3,1],[0,-.004,-.020])-smooth(t,.05,.30)*np.minimum(fw*1.5,.055),zs],1)
        D=np.gradient(path,axis=0);D/=np.linalg.norm(D,axis=1)[:,None]
        for i in range(su):
            X=np.array([0,1.,0]);Y=np.cross(D[i],X);Y/=np.linalg.norm(Y);r=cs[i]/(2*pi)*(.90+.10*0);el=1.18*(1-smooth(t[i],0,.18))+.62*smooth(t[i],0,.18);r=r*(.66+.34*smooth(t[i],.0,.16));w=1+.05*np.sin(3*tt+t[i]*9+q['seed'])*smooth(t[i],.1,.4);G[i]=path[i]+X*(r/el*np.cos(tt)*w)[:,None]+Y*(r*el*np.sin(tt)*w)[:,None]
        S,H,B=grid_springs(su,sv,True)
        def rest(E):
            i=E//sv;j=E%sv;dj=np.minimum((j[:,0]-j[:,1])%sv,(j[:,1]-j[:,0])%sv);return np.hypot((cs[i[:,0]]+cs[i[:,1]])/2/sv*dj,ls[i[:,0]]-ls[i[:,1]])
        # The elbow has a bend sewn into it: the front of the sleeve is a little short.
        E=S;R=rest(S);j=E%sv;i=E//sv;fr=(np.sin(tt[j[:,0]]*1+pi)*0+np.cos(tt[j[:,0]]));R=R*np.where((i[:,0]!=i[:,1])&(np.abs(t[i[:,0]]-.45)<.12),1+.10*fr,1.)
        Q=relax(G.reshape(-1,3),[(S,R,2e-8),(H,rest(H),3e-6),(B,rest(B),q['bend']*.6)],pins=np.arange(sv*2),solid=join(wall(1,WALL,-1),*side_,body),frames=70,sub=12,damp=3.5,gap=.004,mu=.4,self_r=.007).reshape(G.shape);np.save(f'wardrobe_{n}_{nm}.npy',Q.astype(np.float32))
        if sg>0 and q.get('twin'):R_=Q*[-1,1,1]+[q['twin'],.004,.006];np.save(f'wardrobe_{n}_l.npy',R_.astype(np.float32))
for n in SPEC:
    if len(sys.argv)<2 or n in sys.argv[1:]:make(n)
# --- what lies over them: two hoods fallen forward, and a scarf
from coat import Coat,soft,GIRTH
from kit import spline
def cloud(P,N):
    T=cKDTree(P);
    def f(X):
        d,i=T.query(X,k=3);w=1/(d+1e-4);w/=w.sum(1)[:,None];p=(P[i]*w[...,None]).sum(1);m=(N[i]*w[...,None]).sum(1);m/=np.linalg.norm(m,axis=1)[:,None]+1e-9;return np.where(d[:,0]<.06,((X-p)*m).sum(1),1.),m
    return f
def hood(n):
    q=SPEC[n];P=np.load(f'wardrobe_{n}.npy').astype(float);C=Coat(P,q['L']);m=72;th=np.arange(m)/m*2*pi;x=th/(2*pi)*GIRTH;fr=np.cos(th);ctr=P[0].mean(0);big=1. if n=='parka' else .92
    down=lambda k:np.interp(fr,[-1,-.4,.3,1],k)
    R=[C.at(np.full(m,.004),x,.004)[0],C.at(down([.020,.030,.050,.065]),x,.014)[0],C.at(down([.040,.062,.110,.150])*big,x,down([.020,.030,.034,.030]))[0],C.at(down([.052,.080,.135,.185])*big,x,down([.026,.040,.054,.052]))[0]]
    rad=lambda r,dz,dy=0.:np.c_[ctr[0]+np.sin(th)*r*1.06,np.minimum(ctr[1]+dy-np.cos(th)*r*.80,WALL-.004),ctr[2]+dz]
    R+=[C.at(down([.048,.066,.110,.150])*big,x,down([.030,.060,.080,.082]))[0],rad(.094*big,down([.040,.030,.004,-.030])),rad(.074*big,down([.052,.040,.012,-.022]),-.004),rad(.052,down([.030,.016,-.010,-.045]),-.004),rad(.030,down([.004,-.010,-.030,-.055]),-.002)]
    R=np.array(R);G=np.stack([spline(R[:,j],34) for j in range(m)],1);g=np.random.default_rng(q['seed']+20)
    a=smooth(np.arange(34)/33,.10,.35)*(1-smooth(np.arange(34)/33,.80,1))
    for i in range(34):
        c=G[i]-ctr;c[:,2]*=.2;c/=np.linalg.norm(c,axis=1)[:,None];G[i]+=c*(a[i]*(.0060*np.sin(5*th+1.2+i*.10)+.0040*np.sin(11*th+2+i*.07)))[:,None]
    S_,H,B=grid_springs(34,m,True);E=G.reshape(-1,3);r=lambda e:np.linalg.norm(E[e[:,0]]-E[e[:,1]],axis=1);top=int(np.argmax(G[:,m//2,2]));pins=[*range(m),*[33*m+j for j in range(m)],*[top*m+(m//2+k)%m for k in(-2,-1,0,1,2)]]
    f=cloud(C.P.reshape(-1,3),C.N.reshape(-1,3));Q=relax(E,[(S_,r(S_)*1.035,3e-8),(H,r(H)*1.03,2e-6),(B,r(B),q['bend']*.35)],pins=pins,solid=join(wall(1,WALL,-1),f),frames=24,sub=12,damp=6,gap=.005,mu=.5).reshape(G.shape);np.save(f'wardrobe_{n}_hood.npy',Q.astype(np.float32));print(n,'hood',Q.reshape(-1,3).min(0).round(3),Q.reshape(-1,3).max(0).round(3),flush=True)
def scarf():
    n='overcoat';q=SPEC[n];C=Coat(np.load(f'wardrobe_{n}.npy').astype(float),q['L']);f=cloud(np.vstack([C.at(np.linspace(0,q['L'],200)[:,None],np.linspace(-.5,.5,130)[None],.008)[0].reshape(-1,3)]),C.at(np.linspace(0,q['L'],200)[:,None],np.linspace(-.5,.5,130)[None])[1].reshape(-1,3))
    for nm,x0,x1,L in(('sl',-.092,-.088,.60),('sr',.090,.070,.75)):
        a,b=64,14;d=np.linspace(0,1,a);v=np.linspace(-1,1,b);w=np.interp(d,[0,.08,.25,1],[.035,.037,.040,.041]);G=np.zeros((a,b,3))
        for i in range(a):
            dn=-.012+d[i]*L;p0,nn=C.at(np.array([max(dn+.012,0.)]),np.array([x0+(x1-x0)*d[i]]),.034);G[i]=p0+np.array([1.,0,0])*(v*w[i])[:,None]+np.array([0,-1,0])*(.006*np.sin(v*4+d[i]*5)*(1-.5*d[i])+.004*(1-v*v))[:,None]
        U=np.stack(np.meshgrid(np.linspace(0,L,a),v*.0465,indexing='ij'),2).reshape(-1,2);S_,H,B=grid_springs(a,b);r=lambda e:rest_of(e,U);Q=relax(G.reshape(-1,3),[(S_,r(S_),4e-8),(H,r(H),4e-6),(B,r(B),4e-6)],pins=range(b*2),solid=join(wall(1,WALL,-1),f),frames=80,sub=12,damp=3.5,gap=.013,mu=.55,self_r=0).reshape(G.shape);np.save(f'wardrobe_scarf_{nm}.npy',Q.astype(np.float32));print(nm,Q.reshape(-1,3).min(0).round(3),Q.reshape(-1,3).max(0).round(3),flush=True)
if len(sys.argv)<2 or 'over' in sys.argv[1:]:
    hood('parka');hood('mac');scarf()
