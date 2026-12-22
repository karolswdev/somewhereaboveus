# A few metres of an ordinary street, as three rooms have it: kerbstones, flags, what lies between and under them, what grows there.
# x along the kerb, the kerb's back at z=0 and its face to +z, y=0 the road.
from forge import *
def kerbstone(seed,L=.886,up=.11,deep=.15,w=.125,mat='kerb',nx=36):
    """Half-battered, its arris worn round and knocked about; what the ground hides of it is painted coarsely."""
    g=np.random.default_rng(seed);H=up+deep;hy=H/2;hz=w/2;y=np.r_[-hy+.007,-.02,hy-.075,hy-.05,hy-.034,hy-.022,hy-.012,hy-.0071];z=np.r_[-hz+.007,-.01,hz-.05,hz-.036,hz-.025,hz-.015,hz-.0071]
    chips=[(g.uniform(-L/2,L/2),g.choice([1,1,-1]),g.uniform(.010,.030),g.uniform(.002,.007)) for _ in range(5)]+[(s*L/2,1,g.uniform(.012,.030),g.uniform(.003,.010)) for s in(-1,1)];ph=g.uniform(0,6.3,6)
    def f(P,D):
        P=P.copy();x,yy,zz=P.T;t=np.clip((yy-(hy-.09))/.09,0,1);P[:,2]-=np.where(zz>0,.026*t**1.2*zz/hz,0)
        # the round of the nose
        R=.026;cy,cz=hy-R,hz-.024-R;d=np.c_[P[:,1]-cy,P[:,2]-cz];l=np.linalg.norm(d,axis=1);k=(d[:,0]>0)&(d[:,1]>0)&(l>R);P[k,1]=cy+d[k,0]/l[k]*R;P[k,2]=cz+d[k,1]/l[k]*R
        nose=np.exp(-((P[:,1]-hy+.008)**2+(P[:,2]-hz+.034)**2)/.022**2)
        for a,s,r,dp in chips:q=np.exp(-((x-a)/r)**2)*dp*nose*(1 if s>0 else .4);P[:,1]-=q;P[:,2]-=q*.9
        n=.0010*np.sin(x*13+ph[0])*np.cos(P[:,1]*31+ph[1])+.0007*np.sin(x*41+ph[2]+P[:,2]*50);P[:,1]+=n*(yy>0);P[:,2]+=n*(zz>0);return P
    p=rbox(mat,(L,H,w),.006,2,(nx,y,z),f=f,sharp=75);p.move(0,up-hy,hz);p,_=p.split(lambda x,y,z:y>-deep+.012);p,back=p.split(lambda x,y,z:z>.004 or y>up-.012);lo=p.split(lambda x,y,z:y>-.045);H_=Heap([lo[0]])
    if lo[1].f:H_.add(lo[1].set(dens=.4))
    return H_
def flag(x0,x1,z0,z1,up=.11,thick=.07,seed=0,mat='flag',sides=.35):
    """One slab, lying as it has settled."""
    g=np.random.default_rng(seed);w,d=x1-x0,z1-z0;ph=g.uniform(0,6.3,5);tip=g.normal(0,.0028,3)
    def f(P,D):
        x,y,z=P.T;top=y>0;k=.0012*np.sin(x*7+ph[0])*np.cos(z*8+ph[1])+.0006*np.sin(x*23+ph[2]+z*17);e=np.minimum(w/2-np.abs(x),d/2-np.abs(z));k=k-.0022*np.exp(-e/.012);P=P.copy();P[:,1]+=k*top+tip[0]*x/w*2+tip[1]*z/d*2+tip[2]*.5
        P[:,0]+=.0012*np.sin(z*31+ph[3])*(np.abs(D[:,0])>.2);P[:,2]+=.0012*np.sin(x*27+ph[4])*(np.abs(D[:,2])>.2);return P
    p=rbox(mat,(w,thick,d),.0045,2,(max(3,int(w/.09)),1,max(3,int(d/.09))),f=f,sharp=75).move((x0+x1)/2,up-thick/2,(z0+z1)/2);p,_=p.split(lambda x,y,z:y>up-thick+.004);t,s=p.split(lambda x,y,z:y>up-.010);return Heap([t,s.set(dens=sides)])
def bed(x0,x1,z0,z1,y0,y1,mat='soil',seed=1,cell=.05):
    """What the flags lie on: rammed grit, seen in the joints and at the cut."""
    def f(P,D):
        x,y,z=P.T;n=.004*np.sin(x*71+seed)*np.sin(z*83+y*60)+.003*np.sin(x*137+z*111+y*95+seed);u=D/np.linalg.norm(D,axis=1)[:,None];return P+u*np.where(np.abs(D[:,1])>.7,n*.6,n*1.6)[:,None]
    b=rbox(mat,(x1-x0,y1-y0,z1-z0),.006,1,(int((x1-x0)/cell),max(2,int((y1-y0)/.03)),int((z1-z0)/cell)),f=f,sharp=80).move((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);b,_=b.split(lambda x,y,z:y>y0+.008);t,s=b.split(lambda x,y,z:y>y1-.012);return Heap([t.set(dens=.45),s.set(dens=.8)])
def blade(x,y,z,h,lean,yaw,w=.0022,mat='grass'):
    t=np.linspace(0,1,5);p=np.c_[np.sin(yaw)*lean*h*t**2,h*t*(1-.25*lean*t),np.cos(yaw)*lean*h*t**2]+V(x,y,z);return tube(mat,p,w*np.array([.8,1,.85,.55,.08]),3,caps='none',step=None,ry=.35,sharp=80)
def tuft(g,x,y,z,n,h,mat='grass'):
    return Heap([blade(x+g.normal(0,.007),y-.006,z+g.normal(0,.007),h*g.uniform(.45,1.1),g.uniform(.15,1.0),g.uniform(0,6.3),g.uniform(.0014,.0026),mat) for _ in range(n)])
def moss(g,x,y,z,r,mat='moss'):
    a=g.uniform(0,6.3,3);p=lathe(mat,[(r,-.004),(r*.93,r*.12),(r*.70,r*.30),(r*.35,r*.40),(0,r*.42)],11,(0,0,0),sharp=80);x_,y_,z_=p.v.T;t=np.arctan2(z_,x_);p.v=p.v*np.c_[1+.22*np.sin(2*t+a[0])+.12*np.sin(5*t+a[1]),np.ones(len(t)),1+.22*np.sin(3*t+a[2])];return p.move(x,y,z)
def maple(k,yaw,at,seed=0,mat='leaf',curl=1.):
    """A fallen leaf, k metres from its foot to its tip, dried and curling."""
    g=np.random.default_rng(seed);pts=[(0,1.),(.10,.80),(.17,.82),(.27,.50),(.42,.66),(.60,.92),(.70,.72),(.80,.70),(.90,.42),(1.12,.52),(1.27,.70),(1.42,.48),(1.75,.36),(2.35,.44),(2.7,.30),(3.02,.14)];full=[(l*np.sin(a),l*np.cos(a)) for a,l in pts]+[(-l*np.sin(a),l*np.cos(a)) for a,l in pts[:0:-1]]
    p=plate(mat,np.array(full)*k*.62,.0007,sharp=60);v=p.v;c=g.uniform(-1,1,3);x,y=v[:,0]/k,v[:,1]/k;up=k*curl*(.42*x*x+.16*np.maximum(y,0)**2+.05*np.sin(9*x+c[0]*3)*np.abs(x)+.06*np.sin(8*y+c[1]*3)*np.abs(y)+.05*c[2]*x);p.v=np.c_[v[:,0],v[:,2]+up+.0008,-v[:,1]]
    s=np.linspace(0,1,6);st=tube(mat,np.c_[.02*k*np.sin(s*3),.0012+.12*k*s*curl*.35,(.08+.50*s)*k],[.0008,.0008,.0009,.0010,.0011,.0015],5,step=None);return Heap([p,st]).turn('y',yaw).move(*at)
