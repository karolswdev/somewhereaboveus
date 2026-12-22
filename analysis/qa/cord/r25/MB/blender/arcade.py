# The platform bench. x along it, its front to -y (the game's +z).
from kit import *
SIZE={0:2048};EDGE=.005;QUALITY=88;REACH=.4
P_=Set();XF=(-1.0,0,1.0)
F=lambda f,z,x=0.:np.stack(np.broadcast_arrays(np.asarray(x,float),-np.asarray(f,float),np.asarray(z,float)),-1)
def web(w,t,g=.0045):
    """Section of a casting: w in the plane of the frame (up), t across the bench (side); a shallow panel in each flank."""
    r=.0045;b=w/2;a=t/2;k=min(.011,w*.28);q=[(a-r,-b),(a,-b+r),(a,-b+k-.002),(a-g,-b+k+.002),(a-g,b-k-.002),(a,b-k+.002),(a,b-r),(a-r,b)];q=np.array(q);return np.vstack([q,-q])
CI=dict(mat='castiron')
SEAT=lambda f:.4075+.030*(f+.225)-.008*np.sin(np.clip((f+.225)/.45,0,1)*pi)   # the bearer's top
for x in XF:
    s=Set()
    # Front leg: splayed foot, and it opens out where it runs into the bearer.
    p=spline([(.258,.003),(.234,.075),(.214,.17),(.199,.27),(.191,.335),(.183,.392)],20);w=curve([0,.10,.3,.6,.80,.93,1],[.100,.066,.050,.046,.056,.078,.100])
    s+=loft('castiron',F(p[:,0],p[:,1]),lambda i,u:web(w(u),.046+.016*(1-smooth(u,0,.16))),up=(0,1,0),end=.001,name='leg')
    # Back leg and post in one, raked, with its rolled top.
    p=spline([(-.288,.003),(-.260,.075),(-.240,.17),(-.226,.27),(-.221,.35),(-.224,.42),(-.236,.52),(-.256,.65),(-.280,.79),(-.289,.842)],32);w=curve([0,.06,.2,.36,.44,.52,.62,1],[.100,.066,.050,.052,.078,.062,.044,.034])
    s+=loft('castiron',F(p[:,0],p[:,1]),lambda i,u:web(w(u),.046+.016*(1-smooth(u,0,.09)),.0045*(1-smooth(u,.9,1))),up=(0,1,0),end=.001,name='post')
    a=np.linspace(-.35,4.2,16);c=A(-.306,.846);r=np.linspace(.0170,.0105,16);s+=loft('castiron',F(c[0]+r*np.cos(a),c[1]+r*np.sin(a)),lambda i,u:rrect(.046,.014-.004*u,.004),up=(0,.3,1) if 0 else (0,0,1) if 0 else None or (0,1,.001),end=.003,name='roll') if 0 else tube('castiron',[(-.023,.296,.848),(.023,.296,.848)],.0185,16,name='roll',cap_=True)
    f=np.linspace(-.226,.236,16);s+=loft('castiron',F(f,SEAT(f)-.0185),web(.037,.047,.004),up=(0,0,1),end=.003,name='bearer')
    for f0 in(.262,-.292):
        o=round_poly([(-.055,-.0425),(.055,-.0425),(.055,.0425),(-.055,.0425)],.026,5)+A(0,-f0);o=o[:, :]
        q=np.c_[(o[:,0]),(o[:,1])];o=np.c_[q[:,0]*.80,-f0+(q[:,1]+f0)*1.50];hole=np.c_[.0*o[:14,0],o[:14,0]*0];t=np.arange(14)/14*2*pi;sg=1 if f0>0 else -1;hole=np.c_[.0095*np.cos(t),-f0-sg*.047+.0095*np.sin(t)]
        s+=plate('castiron',o,[hole],0,.018,.0045,2,name='foot',dens=1.1)
    P_+=s.move(x,0,0)
# --- arms on the two ends: a strap that dips, runs forward and curls in on itself
sp=[(-.250,.655),(-.225,.628),(-.180,.612),(-.110,.606),(-.020,.606),(.070,.603),(.135,.589),(.183,.558),(.203,.518),(.194,.482),(.165,.4655),(.137,.475),(.126,.500),(.137,.522),(.156,.522),(.164,.508),(.155,.499)]
p=spline(sp,110);p=p[np.unique(np.r_[np.arange(0,62,3),np.arange(62,110,1)])];w=curve([0,.08,.5,.72,.85,.95,1],[.032,.040,.044,.046,.038,.030,.022]);h=curve([0,.08,.4,.7,.85,1],[.026,.021,.0205,.0245,.0205,.0135])
for s in(-1,1):
    P_+=loft('castiron',F(p[:,0],p[:,1]),lambda i,u:oval(w(u),h(u),14)*A(1,1) if 0 else np.c_[w(u)/2*np.sign(c_)*np.abs(c_)**.75,h(u)/2*np.sign(s_)*np.abs(s_)**.9],up=(0,0,1),end=.003,name='arm',dens=1.2,opt=dict(chips=1.7)) if 0 else Set()
c_=np.cos(np.arange(16)/16*2*pi);s_=np.sin(np.arange(16)/16*2*pi)
def arm():
    # Its frames are carried along in the plane it lies in: across is always the bench's length.
    q=F(p[:,0],p[:,1]);T=unit(np.gradient(q,axis=0));X=np.tile(A(1,0,0),(len(p),1));N=np.cross(X,T);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))];u=s/s[-1];a=(w(u)/2)[:,None]*np.sign(c_)*np.abs(c_)**.75;b=(h(u)/2)[:,None]*np.sign(s_)*np.abs(s_)**.9
    R=q[:,None]+X[:,None]*a[...,None]+N[:,None]*b[...,None];L=np.stack([np.broadcast_to(s[:,None],a.shape),a,b],2);k=dict(name='arm',dens=1.2,opt=dict(chips=1.7));return grid('castiron',R,True,loc=L,**k)+cap('castiron',R[0],-T[0],L[0],**k)+cap('castiron',R[-1],T[-1],L[-1],**k)
for s in(-1,1):P_+=arm().move(s*1.0,0,0)+turn('castiron',[(0,0),(.0215,0),(.0225,.003),(.0200,.007),(.0140,.010),(.0125,.0145),(0,.0145)],20,name='armfoot').move(s*1.0,-.1665,.4425)
# --- the slats
g=np.random.default_rng(4);B=dict(rough=.30)
def dome(at,n,r=.0125):
    z=unit(A(*n));x=unit(np.cross(z,A(0,.3,1)));k=dict(name='bolt',opt=dict(tone='#8b8177',rough=.42,tarnish=.8,scratch=.6));return lay(turn('steel',[(0,-.001),(r,-.001),(r*1.02,.0012),(r*.86,.0042),(r*.55,.0066),(0,.0076)],16,**k),(at,x,np.cross(z,x),z))
def nut(at,n,r=.0098):
    z=unit(A(*n));x=unit(np.cross(z,A(0,.3,1)));k=dict(name='nut',opt=dict(tone='#7c6653',rough=.6,tarnish=.9,scratch=.4));return lay(turn('steel',[(0,0),(.0135,0),(.0135,.0018),(0,.0018)],16,**k)+hexn(r,.0085,(0,0,.0018),**k)+turn('steel',[(0,.0165),(.0040,.0165),(.0050,.0155),(.0050,.0090)][::-1],10,**k),(at,x,np.cross(z,x),z))
for j in range(5):
    f=.1955-j*.0955;z=float(SEAT(f))+.0162;d=.030
    P_+=bar('bench',(-1.1,-f,z),(1.1,-f,z),.0835,.032,.0095,up=(0,-d,1),n=2,end=.0045,name='slat',dens=1.25,opt=dict(lip=(1.35 if j==0 else .75-.1*j),**B)).rot('x',float(g.normal()*.004),(0,-f,z)).move(0,0,g.normal()*.0006)
    for x in XF:
        if not(j==0 and x):P_+=dome((x+g.normal()*.001,-f,z+.0162),(0,-d,1))
back=lambda z:np.interp(z,[.42,.52,.65,.79,.86],[-.224,-.236,-.256,-.280,-.291])
for j in range(4):
    z=.522+j*.0895;f=float(back(z))+.0225+.0165;t=.155;n=(0,-np.cos(t),np.sin(t))
    P_+=bar('bench',(-1.1,-f,z),(1.1,-f,z),.032,.077,.0095,up=(0,np.sin(t),np.cos(t)),n=2,end=.0045,name='slat',dens=1.2,opt=dict(lip=.55 if j<3 else .8,**B)).move(0,g.normal()*.0006,0)
    for x in XF:
        P_+=dome((x,-f+n[1]*.0162,z+n[2]*.0162),n);P_+=nut((x,-float(back(z))+.0185,z-.006),(0,1,-.12))
P_+=tube('castiron',[(-1.022,-.2015,.285),(-.4,-.2015,.284),(.4,-.2015,.284),(1.022,-.2015,.285)],.0098,14,name='rod',opt=dict(feet=0))
for s in(-1,1):P_+=nut((s*1.0235,-.2015,.285),(s,0,0),.0165)+tube('steel',[(s*1.02,-.2015,.285),(s*1.046,-.2015,.285),(s*1.0475,-.2015,.285)],lambda u:.0078-.0015*(u>.97),14,name='stud',opt=dict(tone='#7c6653',rough=.55,tarnish=.9))
for s in(-1,1):P_+=ball('castiron',tuple(F(p[-1,0],p[-1,1],s*1.0)[...]),.0115,14,10,(1.05,1,1),name='armtip')
parts=P_
