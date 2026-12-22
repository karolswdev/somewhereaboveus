# What every packed case has: a rounded body, corner caps with their rivets, straps with buckles.
from paint import *
rr=lambda w,h,rad,k=8:rnd([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],rad,k)
class Case:
    def __init__(s,W,H,D,y0,r):s.W,s.H,s.D,s.r=W,H,D,r;s.cy=y0+H/2;s.h=A3([W,H,D])/2-r
    def sdf(s,p):q=np.abs(p-[0,s.cy,0])-s.h;return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-s.r
    def hit(s,o,d,t):
        a=np.zeros(d.shape[:-1]);b=a+.4
        for _ in range(40):m=(a+b)/2;f=s.sdf(o+d*m[...,None])>t;b=np.where(f,m,b);a=np.where(f,a,m)
        return o+d*b[...,None]
    def nrm(s,p):e=1e-4;g=np.stack([s.sdf(p+np.eye(3)[i]*e)-s.sdf(p-np.eye(3)[i]*e) for i in range(3)],-1);return g/np.linalg.norm(g,axis=-1,keepdims=True)
    def caps(s,mat,rivet,reach=.052,m0=1.02,m1=.20,t=.0025,riv=.0042,only=None):
        for sx in(-1,1):
            for sy in(-1,1):
                for sz in(-1,1):
                    sg=A3([sx,sy,sz]);o=A3([0,s.cy,0])+sg*(A3([s.W,s.H,s.D])/2-reach);n=sg/3**.5;e1=A3([sx,0,0]);e1=e1-n*(e1@n);e1/=np.linalg.norm(e1);e2=np.cross(n,e1)
                    th=np.linspace(0,2*pi,43)[:-1];mx=m0+m1*np.cos(3*(th-pi));V_=np.r_[0,.12,.28,.45,.62,.78,.90,.96,.985,1.];lift=np.r_[0,0,0,0,0,0,0,.0006,.0003,-t+.0001]
                    P=np.stack([s.hit(o,(np.cos(mx*v)[:,None]*n+np.sin(mx*v)[:,None]*(np.cos(th)[:,None]*e1+np.sin(th)[:,None]*e2)),t+l) for v,l in zip(V_,lift)],1);p=grid(mat,P,cu=True,sharp=60,flip=True,dens=1.6)
                    if np.mean((vnorm(p)*(p.v-o)).sum(1))<0:p.f=[q[::-1] for q in p.f];p.uv=np.vstack([p.uv[a:b][::-1] for a,b in spans(p)])
                    for t0 in(pi/3,pi,5*pi/3):
                        for dt in(-.40,0,.40):
                            a=t0+dt;m=(m0+m1*math.cos(3*(a-pi)))*.86;q=s.hit(o,(math.cos(m)*n+math.sin(m)*(math.cos(a)*e1+math.sin(a)*e2))[None],t)[0];lathe(rivet,[(riv,-.0004),(riv*.96,.0006),(riv*.75,.0014),(0,.0020)],10,q,s.nrm(q[None])[0],sharp=50,dens=2)
