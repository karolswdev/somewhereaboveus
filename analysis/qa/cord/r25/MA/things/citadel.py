# The bicycle at the weir. The machine is built upright about its own middle: x to its rider's left, z the way it
# goes; then it is turned to face +x and leant until its left grip meets the rail (concepts: r25/O/concepts/bicycle).
from forge import *
SHEETS=dict(frame=dict(size=2048,mats=['enamel','chrome','leather','red']),works=dict(size=2048,mats=['steel','tyre','rubber','black','chain','cable','brass','bowl']),
 rail=dict(size=2048,mats=['zinc','bolt','concrete','leaf']),
 glass=dict(size=512,mats=['glass'],plain=True,alpha=True,tile=.05))
REACH=.22;GROUND=0.
R=.35;REAR=V(0,R,-.53);FRONT=V(0,R,.59);BB=V(0,.285,-.025);LEAN=.16
SEAT=V(0,.815,-.24);HT=V(0,.852,.376);HB=V(0,.727,.422);HD=unit(HT-HB)
S=(-1,1)
def on(c,r,a,x=0):return V(x,c[1]+r*np.sin(a),c[2]+r*np.cos(a))
def wheel(rear):
    H=Heap()
    # Tyre: a round carcass with a slightly flatter crown, from bead to bead.
    a=np.radians(np.linspace(-126,126,15));tw,th=.0190,.0205;cy=.3305
    prof=[(cy+th*np.cos(t)-.0008*np.cos(t)**8,tw*np.sin(t)*(1+.05*np.cos(2*t))) for t in a]
    H.add(lathe('tyre',prof,76,d=(1,0,0),sharp=80))
    # Rim: brake tracks, a rolled lip, a hollow well.
    rim=[(.3185,-.0128),(.3192,-.0142),(.3165,-.0149),(.3040,-.0136),(.2996,-.0100),(.2972,-.0045),(.2966,0)]
    H.add(lathe('steel',[(r,x) for r,x in rim]+[(r,-x) for r,x in rim[-2::-1]],72,d=(1,0,0),sharp=50).flip())
    # Hub: barrel, drilled flanges, cones, axle.
    f=.031;rf=.0225 if rear else .0190
    half=[(.0,-.0405),(.0085,-.0405),(.0095,-.040),(.0125,-.0375),(.0125,-.0345),(.0155,-.0335),(rf-.001,-f-.0014),(rf,-f-.0008),(rf,-f+.0008),(rf-.001,-f+.0014),(.0150,-f+.003),(.0125,-.022),(.0118,0)]
    H.add(lathe('steel',half+[(r,-x) for r,x in half[-2::-1]],28,d=(1,0,0),sharp=30,dens=1.4))
    # Spokes, laced over three.
    n=36;first=None;fn=None
    for i in range(n):
        s=1 if i%2 else -1;k=i//2;w=(1 if k%2 else -1)*np.radians(58);b=2*pi*i/n;h=b+w;rh=rf-.0036
        o=.0022*(1 if k%2 else -1)
        p0=V(s*f+o*s*.9,rh*np.sin(h),rh*np.cos(h));p1=V(s*.0035,.2885*np.sin(b),.2885*np.cos(b));q=p0+unit(p1-p0)*.004;st=V(s*f-o*s*.9,p0[1],p0[2])
        if first is None:first={};
        key=(s,k%2)
        L=tube('steel',[st,p0,p1],.00105,5,step=None,caps='none',dens=.8);D=lathe('steel',[(.0021,0),(.0018,.0010),(0,.0016)],6,p0+V(s*(.0006 if o>0 else -.0006),0,0),(s*np.sign(o),0,0))
        N_=lathe('brass',[(.00135,-.012),(.0017,-.0112),(.0017,-.001),(.0027,.001)],6,V(0,.2985*np.sin(b),.2985*np.cos(b))+unit(p1-p0)*-.0005,unit(p1-p0))
        for t,p in(('l',L),('d',D),('n',N_)):
            j=(t,) if t!='l' else (t,)
            if j in first and len(first[j].f)==len(p.f):p.src=first[j]
            else:first[j]=p
            H.add(p)
    # A valve with its cap.
    a=np.radians(-100 if rear else 262);d=-V(0,np.sin(a),np.cos(a));H.add(lathe('rubber',[(.0035,0),(.0030,.012),(.0030,.030),(.0040,.031),(.0040,.040),(.0025,.042),(0,.042)],10,-d*.298,d))
    if rear:
        # The one sprocket, its dished carrier, a spoke guard's worth of grease.
        t=18;r=.0127/2/np.sin(pi/t);o=[]
        for i in range(t):
            for da,q in((-.36,r-.0036),(-.16,r-.0022),(-.07,r+.0036),(.07,r+.0036),(.16,r-.0022)):b=(i+da+.5)/t*2*pi;o.append((q*np.cos(b),q*np.sin(b)))
        H.add(plate('chain',o,.0022,holes=[circle(.017,20)],bev=.0004,seg=1).turn('y',-pi/2).move(x=-.0445))
        H.add(lathe('steel',[(.0125,0),(.020,.0004),(.020,.004),(.0165,.0055),(.0165,.009),(.012,.010),(.012,.013)],24,(-.036,0,0),(-1,0,0)))
    return H
def fork_blade(s):
    c=[(.024,.704,.4335),(.031,.690,.4375),(.0365,.640,.4530),(.0395,.560,.4790),(.0440,.480,.5075),(.0485,.415,.5440),(.0510,.375,.5760),(.0515,.361,.5875)]
    r=[.0125,.0135,.0135,.0128,.0110,.0088,.0074,.0068]
    p=spline(c,26);s0=np.linspace(0,1,8);rr=np.interp(np.linspace(0,1,26),s0,r);ov=np.interp(np.linspace(0,1,26),[0,.35,.8,1],[1.12,1.18,1.0,1.0])
    q=sweep('enamel',p,circle(1,14),scale=np.c_[rr/ov**.5*.92,rr*ov**.5*1.05],caps=('flat','round'),up=(0,.3,1),step=None)
    return q if s>0 else q.mirror()
def lug(at,d,r,L,point=.012,n=2,spin=0.,mat='enamel'):
    """The sleeve a tube is brazed into: its lip drawn out in points."""
    d=unit(d);k=28;a=np.arange(k)/k*2*pi;w=np.maximum(np.cos(a*n/1+spin),0)**2.2*point;rings=[(r,0*w),(r+.0016,0*w),(r+.0018,L-.006+w),(r+.0010,L-.0015+w),(r-.0004,L+w)]
    X=np.array([[ra*np.sin(t),h[j],ra*np.cos(t)] for ra,h in rings for j,t in enumerate(a)])
    from forge import _strip
    T=np.array([0,.0016,L,L+.004,L+.006]);F,U=_strip(5,k,np.arange(k+1)/k*2*pi*r,T,True);U=np.array(U);return Part(mat,X@to(d).T+at,F,U,55)
def caliper(c,ang,off,rear=False):
    """A side-pull brake over the rim of a wheel at c: built flat (x across, y out from the axle, z along the tyre), then put on."""
    H=Heap();rp=.3110
    y0=.385
    for s,z in((-1,.0),(1,.0062)):
        # Each arm goes over the guard and down to its shoe.
        p=[(s*-.024,y0+.016),(s*-.010,y0+.006),(s*.012,y0+.002),(s*.030,y0-.008),(s*.0385,y0-.030),(s*.0375,y0-.055),(s*.034,rp-.004)];K=15
        H.add(sweep('steel',np.c_[spline(p,K),np.full(K,z)],rect(1,1,.28,2),scale=np.c_[np.full(K,.0058),np.interp(np.linspace(0,1,K),[0,.15,.4,.8,1],[.0085,.011,.0125,.0100,.0090])],caps='round',up=(0,0,1),step=None).bend(lambda v:v))
        # Shoe: a holder, a rubber block with its grooves, a nut outside.
        H.add(rbox('steel',(.0055,.012,.044),.0015,2,at=(s*.0235,rp,z+.002)));H.add(rbox('rubber',(.0075,.0095,.050),.0016,1,(1,1,1),at=(s*.0182,rp,z+.002)))
        H.add(rod('steel',(s*.022,rp,z+.002),(s*.040,rp,z+.002),.0030,10));H.add(hexnut('steel',.0062,.0048,(s*.0385,rp,z+.002),(s,0,0),.004));H.add(washer('steel',.0070,.0012,(s*.0375,rp,z+.002),(s,0,0)))
    H.add(rod('steel',(0,y0+.002,-.030),(0,y0+.002,.014),.0032,10));H.add(hexnut('steel',.0078,.0055,(0,y0+.002,.0125),(0,0,1),.004));H.add(lathe('steel',[(.0095,0),(.0095,.004),(.007,.005),(0,.005)],16,(0,y0+.002,-.0085),(0,0,1)))
    # The stirrup the cable pulls, its barrel adjuster, and the return spring.
    H.add(lathe('steel',[(.0028,0),(.0028,.010),(.0045,.0105),(.0045,.017),(.0034,.018),(.0034,.022),(0,.022)],12,(-.026 if rear else .026,y0+.012,.003),(0,1,0)));H.add(rod('cable',(-.026 if rear else .026,y0+.014,.003),(-.0255 if rear else .0255,y0-.016,.003),.0009,6))
    H.add(tube('steel',[(-.028,y0-.022,-.005),(-.016,y0-.001,-.006),(0,y0+.012,-.006),(.016,y0-.001,-.006),(.028,y0-.022,-.005)],.0011,6,smooth_=18))
    A=ang;r=V(0,np.sin(A),np.cos(A));t=V(0,-np.cos(A),np.sin(A))*(1 if off>0 else -1);M=np.stack([V(1,0,0)*(1 if off>0 else 1),r,t],1)
    if np.linalg.det(M)<0:
        for p in H:p.v[:,0]*=-1;p.flip()
        M=np.stack([V(-1,0,0),r,t],1)
    H.xf(M,c+t*abs(off));return H
def guard(c,a0,a1,n):
    """A mudguard: a shallow channel of rolled steel, its two lips turned under."""
    w=.0240;o=[(-w+.0008,-.0135),(-w-.0004,-.0150),(-w-.0012,-.0135),(-w-.0002,-.0100)]+[(w*np.sin(t),.0040*np.cos(t)*1.0-.0040) for t in np.linspace(-1.35,1.35,11)]
    o=o[:4]+[(x,y*(1+0*x)+0) for x,y in [(w*np.sin(t)*1.0,-.0115+.0115*np.cos(t)**.8+.0013*np.exp(-(t/.16)**2)) for t in np.linspace(-1.32,1.32,9)]]+[(-x,y) for x,y in o[:4][::-1]]
    inn=[(x*.955,y-.0010) for x,y in o[4:-4:2]][::-1];sec=np.array(o+inn);a=np.radians(np.r_[a0+np.array([0,.25,.7,1.4,2.4]),np.linspace(a0+4,a1-4,n-10),a1-np.array([2.4,1.4,.7,.25,0])]);ws=np.r_[.35,.58,.78,.92,.985,np.ones(n-10),.985,.92,.78,.58,.35];p=np.array([on(c,.3665,t) for t in a])
    P=sweep('chrome',p,sec,up=np.array([on((0,0,0),1,t) for t in a]),step=None,sharp=38,dens=.85,scale=np.c_[ws,np.ones(n)]);return P
def stay(c,a,r1,s,mat='chrome'):
    """One wire of a mudguard stay, its flattened eye at the guard and its loop at the axle."""
    H=Heap();e=on(c,.3575,a,s*.0262);h=on(c,.018,a,s*.0565);H.add(tube(mat,[h,h+(e-h)*.04+V(s*.001,0,0),e-(e-h)*.05+V(s*.004,0,0),e],[.0026,.0023,.0023,.0023],8,step=None))
    H.add(lathe('steel',[(.0062,-.001),(.0066,0),(.0062,.0016),(0,.0016)],14,e+V(s*.0005,0,0),(s,0,0)));H.add(hexnut('steel',.0046,.0032,e+V(s*.002,0,0),(s,0,0),.0015));return H
def bike():
    B=Heap();T=lambda a,b,r,n=20,**k:B.add(tube('enamel',[a,b],r,n,**k))
    # ---- the frame: tubes, and the lugs they are brazed into
    T(BB,SEAT+unit(SEAT-BB)*.012,.0145);T(SEAT+V(0,.002,.005),V(0,.817,.392),.0127);T(V(0,.757,.410),BB,.0145)
    B.add(lathe('enamel',[(.0185,0),(.0185,.009),(.0172,.011),(.0172,np.linalg.norm(HT-HB)-.011),(.0185,np.linalg.norm(HT-HB)-.009),(.0185,np.linalg.norm(HT-HB))],24,HB,HD))
    h1=V(0,.817,.388);B.add(lug(V(0,.817,.392),(0,0,-1),.0131,.048,.016),lug(V(0,.757,.410),BB-V(0,.757,.410),.0149,.058,.018),lug(SEAT,BB-SEAT,.0149,.036,.016),lug(SEAT+V(0,.002,0),(0,0,1),.0131,.040,.014),lug(BB,SEAT-BB,.0149,.046,.012),lug(BB,V(0,.757,.41)-BB,.0149,.046,.012))
    B.add(lathe('enamel',[(.0190,-.034),(.0205,-.0335),(.0205,.0335),(.0190,.034)],26,BB,(1,0,0)))
    for s in S:
        B.add(lathe('steel',[(.0190,.034),(.0195,.0345),(.0195,.038),(.0150,.0395),(.0110,.0400),(.0110,.043)],24,BB,(s,0,0)))
        B.add(tube('enamel',[V(s*.0155,.806,-.246),V(s*.0205,.790,-.2585),V(s*.0405,.560,-.4030),V(s*.0500,.372,-.5165)],[.0070,.0080,.0076,.0062],12,caps='round',smooth_=16))
        B.add(tube('enamel',[V(s*.0180,.287,-.040),V(s*.0300,.293,-.090),V(s*.0395,.318,-.300),V(s*.0490,.347,-.508)],[.0100,.0108,.0095,.0070],12,caps='round',smooth_=16))
        # Dropout: a slotted plate, an axle nut and washer, and the eye the stays share.
        o=rnd([(-.014,-.013),(.010,-.016),(.030,-.006),(.030,.006),(.010,.020),(-.006,.024),(-.018,.010)],.006,3);p=plate('enamel',o,.0045,bev=.0010,seg=1).turn('y',pi/2).move(x=s*.0510+.00225);B.add(p.move(0,R,-.53))
        for c in(REAR,FRONT):
            B.add(rod('steel',c,c+V(s*.0715,0,0),.0047,12));B.add(lathe('steel',[(.0115,.0535),(.0118,.0545),(.0112,.0560),(0,.0560)],20,c,(s,0,0)));B.add(hexnut('steel',.0098,.0085,c+V(s*.0600,0,0),(s,0,0),.006,.3 if s>0 else 1.0))
            B.add(lathe('steel',[(.0128,.0560),(.0132,.0572),(.0125,.0590),(0,.0600)],20,c,(s,0,0)))
        B.add(fork_blade(s));q=plate('enamel',rnd([(-.010,-.012),(.010,-.012),(.013,.004),(.006,.024),(-.006,.024),(-.013,.004)],.006,3),.0045,bev=.001,seg=1).turn('y',pi/2).move(x=s*.0510+.00225);B.add(q.turn('x',-.55).move(0,R,.59))
    B.add(rod('enamel',(-.0300,.665,-.337),(.0300,.665,-.337),.0062,12),rod('enamel',(-.0310,.300,-.140),(.0310,.300,-.140),.0060,12))
    # Crown, headset cups, locknut.
    c=HB-HD*.018;B.add(sweep('enamel',spline([(-.0355,.693,.4365),(-.024,.7040,.4325),(0,.7085,.4305),(.024,.7040,.4325),(.0355,.693,.4365)],16),rect(1,1,.36,3),scale=np.c_[np.full(16,.028),np.interp(np.linspace(0,1,16),[0,.5,1],[.018,.025,.018])],up=(0,1,0),caps='round',step=None))
    B.add(rod('enamel',c-HD*.004,HB,.0150,18))
    cup=lambda f:[(.0178,0),(.0200,.0006),(.0212,.0030),(.0212,.0058),(.0196,.0078),(.0186,.0085),(.0210,.0100),(.0216,.0118),(.0216,.0150),(.0200,.0168),(.0160,.0172)]
    B.add(lathe('chrome',cup(0),28,HT,HD,dens=1.3),lathe('chrome',cup(0),28,HB+HD*.0005,-HD,dens=1.3));B.add(hexnut('chrome',.0200,.0070,HT+HD*.0172,HD));B.add(lathe('chrome',[(.0165,0),(.0165,.003),(.013,.0045)],24,HT+HD*.0242,HD))
    # ---- stem, bars, grips
    stem=HT+HD*.108;B.add(rod('chrome',HT,stem,.0111,18));bar=V(0,.951,.3620)
    B.add(tube('chrome',[stem-HD*.012,stem+V(0,.004,.004),bar+V(0,0,-.006)],[.0111,.0122,.0130],16,smooth_=7));B.add(lathe('chrome',[(.0150,-.0165),(.0166,-.0150),(.0170,0),(.0166,.0150),(.0150,.0165)],24,bar,(1,0,0),dens=1.3))
    B.add(rbox('chrome',(.022,.016,.013),.003,2,at=bar+V(0,-.0165,.0085)));B.add(hexnut('steel',.0062,.0050,bar+V(.011,-.0175,.0095),(1,0,0),.003),rivet('steel',.0062,.0035,bar+V(-.011,-.0175,.0095),(-1,0,0)))
    half=[(0,.951,.362),(.045,.952,.3655),(.082,.962,.3765),(.115,.989,.386),(.146,1.019,.3805),(.175,1.0365,.3480),(.196,1.0390,.2980),(.2085,1.0355,.2500),(.2450,1.0245,.1750),(.2790,1.0135,.1050)]
    pts=np.array([(-x,y,z) for x,y,z in half[:0:-1]]+half);path=spline(pts,80);B.add(tube('chrome',path,.0111,16,step=None,dens=1.2))
    one=path[len(path)//2:];sL=np.r_[0,np.cumsum(np.linalg.norm(np.diff(one,axis=0),axis=1))];at=lambda s:np.array([np.interp(s,sL,one[:,k]) for k in range(3)]);dirn=lambda s:unit(at(s+.004)-at(s-.004));end=sL[-1]
    # Ribbed rubber: thirteen rings and a mushroom end.
    g0=end-.128;ts=[];rs=[]
    for a,r in((0,.0136),(.0005,.0168),(.006,.0172),(.0075,.0160)):ts.append(a);rs.append(r)
    for i in range(13):
        for a,r in((.0008,.0143),(.0024,.0163),(.0050,.0165),(.0068,.0147)):ts.append(.0085+i*.0080+a);rs.append(r)
    for a,r in((.1135,.0150),(.1150,.0172),(.1230,.0176),(.1280,.0160),(.1305,.0120),(.1312,.0060)):ts.append(a);rs.append(r)
    P=np.array([at(min(g0+t,end)) + (dirn(end-.004)*max(0,g0+t-end)) for t in ts]);grip=tube('rubber',P,rs,16,step=None,sharp=50,dens=1.2)
    B.add(grip,grip.copy().mirror())
    # Brake levers: a band round the bar, a lug, and a cast blade that follows the grip.
    b=g0-.010;L=Heap();L.add(lathe('steel',[(.0116,-.0065),(.0136,-.0060),(.0140,0),(.0136,.0060),(.0116,.0065)],20,at(b),dirn(b)));c0=at(b)
    L.add(sweep('steel',spline([c0+V(-.001,-.010,.000),c0+V(-.004,-.024,.002),c0+V(-.004,-.036,-.002)],8),rect(1,1,.3,2),scale=np.c_[np.interp(np.linspace(0,1,8),[0,1],[.012,.010]),np.full(8,.016)],up=(0,0,1),caps='round',step=None))
    pv=c0+V(-.003,-.032,-.001);L.add(rod('steel',pv+V(-.0085,0,0),pv+V(.0085,0,0),.0036,10),rivet('steel',.0055,.0025,pv+V(.0085,0,0),(1,0,0)),rivet('steel',.0055,.0025,pv+V(-.0085,0,0),(-1,0,0)),rivet('steel',.0042,.002,c0+V(.003,-.019,.0005),(1,0,0)))
    bl=[pv+V(0,.002,.014),pv+V(.001,-.003,-.002),pv+V(.010,-.012,-.030),pv+V(.025,-.026,-.062),pv+V(.040,-.045,-.092),pv+V(.0455,-.058,-.108)]
    L.add(sweep('steel',spline(bl,24),circle(1,12),scale=np.c_[np.interp(np.linspace(0,1,24),[0,.15,.5,.9,1],[.0055,.0062,.0066,.0060,.0066]),np.interp(np.linspace(0,1,24),[0,.15,.5,.9,1],[.0080,.0072,.0048,.0040,.0052])],up=(0,1,.3),caps='round',step=None,dens=1.2))
    stop=pv+V(-.002,.004,.020);L.add(lathe('steel',[(.0042,-.004),(.0046,0),(.0046,.006),(.0036,.0075),(.0036,.012),(0,.012)],12,stop,(-.25,.1,1)))
    B.add(L);B.add([p.copy().mirror() for p in L]);st=stop+V(-.003,.001,.010);mr=lambda v:v*V(-1,1,1)
    B.add(tube('cable',[st,st+V(-.014,.0,.030),V(.135,.962,.402),V(.088,.900,.430),V(.058,.830,.446),V(.038,.775,.458),V(.0275,.749,.4445)],.0027,8,smooth_=40))
    B.add(tube('cable',[mr(st),mr(st)+V(.016,-.002,.028),V(-.125,.955,.380),V(-.085,.905,.375),V(-.040,.860,.325),V(-.012,.8365,.235),V(-.002,.8327,.130),V(0,.8327,-.080),V(-.006,.8330,-.185),V(-.021,.829,-.238),V(-.034,.800,-.292),V(-.034,.752,-.336),V(-.026,.7130,-.3625)],.0027,8,smooth_=64))
    for z in(.120,-.100):B.add(lathe('chrome',[(.0129,-.0045),(.0136,-.0045),(.0136,.0045),(.0129,.0045)],24,(0,.817,z),(0,0,1),dens=1.4),sweep('chrome',[(0,.8327,z-.0045),(0,.8327,z+.0045)],circle(.0037,12),step=None))
    # ---- the bell, just inboard of the left grip
    b2=g0-.030;q=at(b2);up=unit(V(.02,1,.05));bell=Heap();D=2.0
    B.add(lathe('steel',[(.0115,-.006),(.0132,-.0055),(.0132,.0055),(.0115,.006)],20,q,dirn(b2)));B.add(rod('steel',q+up*.010,q+up*.0195,.0065,12))
    k=q+up*.0185;k0=k;bell0=len(B);B.add(lathe('steel',[(0,0),(.0220,0),(.0262,.0022),(.0268,.0045),(.0262,.0062),(.022,.0070)],36,k,up,dens=1.6))
    a=np.linspace(.10,pi/2,11);dome=[(.0290,.0060),(.0318,.0056),(.0326,.0066),(.0324,.0080),(.0312,.0088),(.0311,.0100)]+[(.0310*np.cos(t),.0092+.0225*np.sin(t)) for t in a[:-1]]+[(0,.0317)]
    B.add(lathe('chrome',dome,44,k,up,sharp=50,dens=D));B.add(lathe('steel',[(.0050,0),(.0050,.0008),(.0040,.0022),(0,.0027)],14,k+up*.0312,up,dens=D))
    # Its thumb lever: a pressed spoon with a hollow, dark where the thumb has been.
    f=unit(V(-.80,0,-.60));sd=np.cross(up,f);o=k+up*.0045+f*.0245;G=[]
    for i,t in enumerate(np.linspace(0,1,12)):
        w=np.interp(t,[0,.25,.42,.62,.8,.93,1],[.0040,.0034,.0036,.0088,.0100,.0068,.0012]);G.append([o+f*t*.038+sd*w*s+up*(.0030*np.sin(t*2.2)-(.0024*smooth(t,.45,.75))*(1-s*s)) for s in np.linspace(-1,1,7)])
    B.add(cloth('black',np.array(G)[:,::-1],.0014,dens=D))
    for p in B[bell0:]:p.v=k0+(p.v-k0)*1.42
    # ---- lamp on the crown's bracket, its glass fluted
    lc=V(0,.795,.507);ld=unit(V(0,-.035,1));body=[(0,-.048),(.0075,-.0470),(.0190,-.0410),(.0300,-.0290),(.0372,-.0120),(.0400,.0080),(.0405,.0270),(.0420,.0278),(.0436,.0300),(.0438,.0370),(.0428,.0405),(.0405,.0418),(.0385,.0405),(.0380,.0370)]
    B.add(lathe('chrome',body,40,lc,ld,dens=1.3));B.add(lathe('bowl',[(.0383,.0350),(.0340,.0220),(.0240,.0060),(.0120,-.0030),(0,-.0050)],32,lc,ld,sharp=80))
    B.add(lathe('brass',[(.005,-.004),(.005,.003),(.0062,.005),(.0062,.007),(0,.007)],12,lc,ld));B.add(lathe('glass',[(.0382,.0375),(.0330,.0395),(.0200,.0420),(0,.0430)],36,lc,ld,sharp=80))
    B.add(rivet('steel',.0032,.0030,lc+V(0,.0432,.0350),(0,1,0)))
    f0=lc+V(0,-.040,.000);B.add(sweep('steel',spline([(0,.7110,.4560),(0,.7190,.4720),(0,.7345,.4850),(0,.7530,.4990)],14),rect(.016,.0040,.0012,2),up=(0,-.7,1),step=None));B.add(sweep('steel',spline([(0,.7480,.4960),(0,.7560,.5020),f0+V(0,.004,0)],8),rect(.010,.010,.003,2),up=(0,-.3,1),step=None))
    B.add(rod('steel',(-.0125,.7480,.4965),(.0125,.7480,.4965),.0034,10),hexnut('steel',.0066,.005,(.0110,.7480,.4965),(1,0,0),.003),rivet('steel',.006,.003,(-.0120,.7480,.4965),(-1,0,0)),hexnut('steel',.0075,.005,(0,.7125,.4595),(0,-.2,1),.003))
    # ---- the bottle dynamo against the tyre, on the right blade
    d0=V(-.0318,.6660,.5440);dd=unit(V(.023,.118,-.006));dyn=d0-dd*.108
    B.add(lathe('steel',[(0,0),(.0050,0),(.0050,.004),(.0135,.0045),(.0165,.0075),(.0175,.0120),(.0175,.0480),(.0168,.0500),(.0172,.0520),(.0165,.0560),(.0105,.0720),(.0090,.0780),(.0090,.0860),(.0102,.0870),(.0102,.0890),(.004,.0895),(.004,.0930)],28,dyn,dd,dens=1.2))
    kn=30;o=np.array([((.0122 if i%2 else .0113)*np.cos(i/kn/2*2*pi),(.0122 if i%2 else .0113)*np.sin(i/kn/2*2*pi)) for i in range(kn*2)]);w=plate('rubber',o,.0150,bev=.0012,seg=1,sharp=25);w.v[:,2]+=.0150;B.add(w.xf(to(dd)@rot('x',-pi/2),dyn+dd*.0925));B.add(hexnut('steel',.0045,.0030,dyn+dd*.1075,dd,.002))
    mid=dyn+dd*.036;bl_=V(-.0415,.585,.4710);B.add(sweep('steel',[bl_+V(-.012,.0,.004),mid+V(-.0185,-.004,-.012),mid+V(-.0185,-.004,.002)],rect(.0030,.017,.0010,2),up=(0,1,0),step=None));B.add(lathe('steel',[(.0145,-.0095),(.0170,-.0090),(.0170,.0090),(.0145,.0095)],20,bl_,(0,.62,-.2),sharp=40))
    for z in(.004,.030):B.add(hexnut('steel',.0052,.0036,bl_+V(-.0145-.0*z,0-z*.08,.004+z),(-1,0,.1),.0025))
    B.add(tube('cable',[dyn+V(0,.001,0),dyn+V(.002,-.014,-.012),V(-.046,.566,.495),V(-.0445,.610,.4490),V(-.034,.690,.4210),V(-.022,.735,.4470),V(-.012,.758,.4720),lc+V(-.004,-.020,-.040)],.0013,6,smooth_=36))
    # ---- wheels, guards, stays, brakes
    W1=wheel(False);W2=wheel(True);own=[p for p in W1 if p.src is None]
    tw={};
    for p in W1:tw.setdefault((p.mat,len(p.f)),p)
    for p in W2:
        k_=(p.mat,len(p.f));m=tw.get(k_)
        if m is not None and p.mat in('tyre','steel','brass','rubber') and len(m.uv)==len(p.uv) and np.allclose(m.uv,p.uv,atol=.02):p.src=m.src or m
    W1.move(*FRONT);W2.turn('x',.7).move(*REAR);B.add(W1);B.add(W2)
    B.add(guard(REAR,9,177,50),guard(FRONT,75,199,38))
    for s in S:B.add(stay(FRONT,np.radians(186),0,s));B.add(stay(REAR,np.radians(157),0,s))
    B.add(rod('steel',(0,.7120,.4400),(0,.7120,.4560),.0040,10));B.add(caliper(FRONT,np.radians(114.0),.0270));B.add(caliper(REAR,np.radians(59.5),-.0290,True))
    # ---- drive: chainwheel, cranks set straight up and down, pedals, chain, its guard
    cx=-.0445;t=42;rc=.0127/2/np.sin(pi/t);o=[]
    for i in range(t):
        for da,q in((-.34,rc-.0036),(-.15,rc-.0020),(-.06,rc+.0036),(.06,rc+.0036),(.15,rc-.0020)):b=(i+da+.5)/t*2*pi;o.append((q*np.cos(b),q*np.sin(b)))
    hol=[]
    for i in range(5):
        a0,a1=np.array([i*72+13,i*72+59])*pi/180;hol.append(rnd([(r*np.cos(a),r*np.sin(a)) for r,a in [(.066,x) for x in np.linspace(a0,a1,7)]]+[(r*np.cos(a),r*np.sin(a)) for r,a in [(.027,x) for x in np.linspace(a1-.25,a0+.25,4)]],.005,2))
    B.add(plate('steel',o,.0030,holes=hol,bev=.0005,seg=1).turn('y',-pi/2).move(x=cx+.0*0-.0015+.003).move(*BB))
    for s in S:
        d=-1 if s<0 else 1;x0,x1=s*.0560,s*.0640;L=.170
        B.add(sweep('steel',[BB+V(x0,d*u*L,0) + V((x1-x0)*u,0,0) for u in(0,.12,.3,.6,.9,1)],rect(1,1,.32,3),scale=[(.0140,.0260),(.0132,.0240),(.0120,.0190),(.0112,.0168),(.0110,.0180),(.0120,.0215)],up=(0,0,1),caps='round',step=None))
        B.add(lathe('steel',[(.0165,-.013),(.0175,-.011),(.0175,.007),(.0160,.0095),(.0105,.0100),(.0095,.0080),(0,.0080)],24,BB+V(s*.0560,0,0),(s,0,0)));B.add(hexnut('steel',.0078,.0035,BB+V(s*.0635,0,0),(s,0,0)))
        if s<0:B.add(rod('steel',BB+V(-.034,0,0),BB+V(-.046,0,0),.013,18))
        c=BB+V(x1,d*L,0);pc=c+V(s*.0500,0,0);B.add(lathe('steel',[(.0095,-.0075),(.0105,-.006),(.0105,.006),(.0080,.0085),(.0060,.0090),(.0060,.0150)],16,c,(s,0,0)));B.add(rod('steel',c,c+V(s*.0930,0,0),.0052,12),lathe('steel',[(.0082,.0900),(.0088,.0915),(.0088,.0960),(.0070,.0990),(0,.1000)],16,c,(s,0,0)))
        pd=Heap()
        for z in S:pd.add(rbox('rubber',(.0720,.0300,.0265),.0045,2,1,at=(0,0,z*.0235)))
        for x in S:
            e=rnd([(-.0385,-.011),(-.012,-.0185),(.012,-.0185),(.0385,-.011),(.0385,.011),(.012,.0185),(-.012,.0185),(-.0385,.011)],.007,3);pl=plate('steel',e,.0022,bev=.0006,seg=1).turn('y',x*pi/2).move(x=x*.0385);pd.add(pl)
            for z in S:pd.add(hexnut('steel',.0044,.003,(x*.0384,0,z*.0250),(x,0,0),.0015))
        B.add(pd.turn('x',.10 if s<0 else -.06).move(*pc))
    # The chain: round both wheels, an inner link, an outer link.
    ax=V(cx,0,0);c1=REAR;r1=.0127/2/np.sin(pi/18);c2=BB;dv=V(0,c2[1]-c1[1],c2[2]-c1[2]);Dl=np.linalg.norm(dv);e=dv/Dl;nn=V(0,e[2],-e[1])*1.
    if nn[1]<0:nn=-nn
    sn=(rc-r1)/Dl;cs=(1-sn*sn)**.5;ntop=nn*cs-e*sn;nbot=-nn*cs-e*sn
    def arc(c,r,n0,n1,back,k):
        a0=np.arctan2(n0[1],n0[2]);a1=np.arctan2(n1[1],n1[2])
        if back:
            while a1<a0:a1+=2*pi
        else:
            while a1<a0:a1+=2*pi
        return [c+V(0,r*np.sin(a),r*np.cos(a)) for a in np.linspace(a0,a1,k)]
    loop=arc(c1,r1,ntop,nbot,True,20);bot=[loop[-1]];q0,q1=c1+nbot*r1,c2+nbot*rc
    slack=[q0+(q1-q0)*u-V(0,.011*4*u*(1-u),0) for u in np.linspace(0,1,14)[1:-1]];big=arc(c2,rc,nbot,ntop,False,30);line=np.array(loop+slack+big+[c1+ntop*r1+(c2+ntop*rc-c1-ntop*r1)*u for u in np.linspace(1,0,8)[1:-1]])
    n=int(round(np.linalg.norm(np.diff(np.vstack([line,line[:1]]),axis=0),axis=1).sum()/.0127));n+=n%2;pin=spline(line,n,True);pr=.0127
    def lk(w,th,h):
        o=[];
        for a in np.linspace(-pi/2,pi/2,4):o.append((pr/2+h*np.cos(a),h*np.sin(a)))
        o.append((0,h*.72))
        for a in np.linspace(pi/2,3*pi/2,4):o.append((-pr/2+h*np.cos(a),h*np.sin(a)))
        o.append((0,-h*.72));H=Heap()
        for s in S:p=plate('chain',o,th,back=False,sharp=30).turn('y',s*pi/2).move(x=s*w);H.add(p)
        for s in S:
            if w>.004:H.add(*[lathe('chain',[(.0021,0),(0,.0011)],6,(s*w,0,z*pr/2),(s,0,0)) for z in S])
        H.add(lathe('chain',[(.0039,-.0030),(.0039,.0030)],8,(0,0,pr/2),(1,0,0)))
        return H
    inner,outer=lk(.0036,.0012,.0042),lk(.0049,.0012,.0042)
    for i in range(n):
        a,b=pin[i],pin[(i+1)%n];d=unit(b-a);M=np.stack([V(1,0,0),np.cross(d,V(1,0,0)),d],1);src=outer if i%2 else inner
        H=Heap(src) if i<2 else src.inst()
        if i<2:H=Heap([p.copy() for p in src]);
        if i==0:in0=H
        if i==1:out0=H
        if i>1:
            for p,q in zip(H,(out0 if i%2 else in0)):p.src=q
        B.add(H.xf(M,(a+b)/2+V(cx,0,0)))
    # Chainguard: a pressed face with a rolled edge, open behind.
    gc=V(0,.301,-.0275);gr=.1130;top=.4125;low=.3500;ta=np.arcsin((low-gc[1])/gr);o=[(gc[2]+gr*np.cos(a),gc[1]+gr*np.sin(a)) for a in np.linspace(pi*.5,-(pi+ta),52)]
    o=[(z,y) for z,y in o];o[0]=(gc[2],top+.0015);tail=[(-.200,.3490),(-.460,.3530),(-.489,.3640),(-.4905,.3950),(-.476,.4075),(-.300,.4120)];O=np.array(o+tail);O=np.vstack([O[:52],rnd(np.vstack([O[51:52],O[52:],O[:1]]),[0,.02,.02,.014,.018,.02,0,0],4,False)[1:-1]])
    F=plate('enamel',O,.0012,holes=[circle(.0560,40)+V(BB[2],BB[1])],bev=0,sharp=30);F.turn('y',-pi/2);B.add(F.move(x=-.0545+.0008))
    pth=np.c_[np.full(len(O),-.0470),O[:,1],O[:,0]];out=[];ar=ccw(O);
    wall=sweep('enamel',np.c_[np.full(len(ar),-.0463),ar[:,1],ar[:,0]],[(-.0006,-.0082),(.0006,-.0082),(.0008,.0050),(-.0008,.0078),(-.0022,.0085),(-.0022,.0074),(-.0008,.0062)],closed=True,up=(-1,0,0),sharp=50);B.add(wall)
    B.add(lathe('enamel',[(.0850,-.0002),(.0838,.0009),(.0815,.0026),(.0795,.0031),(.0615,.0031),(.0585,.0026),(.0562,.0008),(.0556,-.0060)],52,(-.0545,BB[1],BB[2]),(-1,0,0),sharp=60))
    for z,y in((-.470,.382),(-.195,.372)):B.add(sweep('enamel',[(-.040,y,z),(-.0535,y,z)],rect(.010,.004,.001,1),up=(0,1,0)),rivet('steel',.005,.0022,(-.0538,y,z),(-1,0,0)))
    # ---- rack
    deck=.800;r5=.0050;xw=.0675;lp=rnd([(-xw,-.352),(-xw,-.728),(xw,-.728),(xw,-.352)],[0,.024,.024,0],5,False);P=np.array([(x,deck,z) for x,z in lp]);P=np.vstack([[(-.0300,.748,-.3130),(-.0400,.757,-.3230),(-xw+.004,.783,-.338)],P[0:],[(xw-.004,.783,-.338),(.0400,.757,-.3230),(.0300,.748,-.3130)]])
    B.add(tube('black',P,r5,10,step=.12));
    for x in(-.024,.024):B.add(tube('black',[(x,deck-.001,-.728),(x,deck-.001,-.362)],.0036,8))
    for z in(-.362,-.490,-.612):B.add(rod('black',(-xw,deck-.002,z),(xw,deck-.002,z),.0038,8))
    clip=rnd([(-.052,-.702),(-.052,-.470),(-.020,-.440),(.020,-.440),(.052,-.470),(.052,-.702)],[0,.015,.015,.015,.015,0],3,False);B.add(tube('black',[(x,deck+.0125-.004*smooth(z,-.70,-.60)*0,z) for x,z in clip],  .0042,8,step=.1))
    B.add(rod('black',(-.060,deck+.0105,-.702),(.060,deck+.0105,-.702),.0036,8))
    for s in S:
        B.add(coil('black',(s*.018,deck+.0105,-.702),(s*.052,deck+.0105,-.702),.0082,.0019,9,6,10));B.add(tube('black',[(s*xw,deck,-.688),(s*.0675,.640,-.638),(s*.0600,.374,-.5330)],.0045,10,caps='round'));B.add(tube('black',[(s*xw,deck,-.470),(s*.0670,.640,-.492),(s*.0600,.374,-.5270)],.0045,10,caps='round'))
        e=plate('black',rnd([(-.010,-.024),(.010,-.024),(.012,.016),(-.012,.016)],.006,3),.003,bev=.0006,seg=1).turn('y',pi/2).move(x=s*.0600+.0015);B.add(e.move(0,.374,-.530))
        B.add(rivet('steel',.0055,.003,(s*.0620,.360,-.530),(s,0,0)))
    # ---- red reflector on the guard
    a=np.radians(136);n_=V(0,np.sin(a),np.cos(a));up_=V(0,np.cos(a),-np.sin(a))*-1;up_=up_ if up_[1]>0 else -up_;M=np.stack([np.cross(up_,n_),up_,n_],1);rf=Heap()
    rf.add(plate('black',rnd(rect(.0480,.0900),.0200,5),.0110,bev=.0030,seg=2),plate('red',rnd(rect(.0370,.0600),.0090,4),.0050,bev=.0022,seg=2,dens=1.6).move(z=.0034))
    for s in S:rf.add(rivet('steel',.0038,.0018,(0,s*.0365,0),(0,0,1)))
    B.add(rf.xf(M,on(REAR,.3650+.0125,a)))
    # ---- saddle: thick leather over a sprung frame
    zr,zn=-.4350,-.1500;wf=pchip([0,.035,.12,.24,.38,.52,.68,.86,.96,1],[.040,.066,.0850,.0915,.0850,.0620,.0370,.0265,.0190,.0080]);cr=pchip([0,.06,.18,.45,.75,.93,1],[.9790,.9900,.9930,.9790,.9800,.9840,.9750]);dp=pchip([0,.1,.25,.45,.62,.85,1],[.0300,.0400,.0480,.0560,.0480,.0300,.0200])
    # Laid out from a spine to its rim all the way round, so that the skirt closes behind and before.
    nr=11;tt=np.r_[(1-np.cos(np.linspace(0,pi/2,13)))*.24,np.linspace(.29,.80,9),1-(1-np.cos(np.linspace(pi/2,0,7)))*.16];rim=[(wf(t)*np.sqrt(np.clip(1-((.17-t)/.17)**2,0,1) if t<.17 else np.clip(1-((t-.93)/.07)**2,0,1) if t>.93 else 1),t) for t in tt]
    rim=[(-w,t) for w,t in rim]+[(w,t) for w,t in rim[-2:0:-1]];N_=len(rim);G=np.zeros((N_+1,nr,3));Q=np.zeros((N_+1,nr,2));ss=np.array([0,.17,.35,.52,.67,.79,.88,.945,.985,1.0,.992]);dn=np.array([0,0,0,0,0,0,.012,.05,.16,.48,1.])
    for i in range(N_+1):
        w,t=rim[i%N_];c=np.clip(t,.20,.90);O=V(w,(t-c)*(zn-zr));cz=zr+c*(zn-zr);L_=np.linalg.norm(O)+1e-9;arc=0
        for j,(s_,k_) in enumerate(zip(ss,dn)):
            f_=s_*(1-.05*k_);tz=c+(t-c)*f_;edge_=1-np.sqrt(np.clip(1-s_**2.6,0,1));hump=.0050*np.exp(-((abs(s_)-.52)/.24)**2)*smooth(1-t,.25,.6)
            y=cr(tz)+hump-dp(t)*(.46*edge_+.54*k_);G[i,j]=(O[0]*f_,y,cz+O[1]*f_)
            if j:arc+=np.linalg.norm(G[i,j]-G[i,j-1])
            Q[i,j]=(O[0]/L_*arc,cz+O[1]/L_*arc)
    G=G[:-1];Q=Q-Q.min((0,1));face=lambda G:np.cross(G[1,4]-G[0,4],G[0,5]-G[0,4])[1]
    if face(G)<0:G=G[::-1].copy();Q=Q[::-1].copy()
    if np.abs(G[0]-G[-1]).max()<1e-9:raise SystemExit('saddle closes twice')
    # (Turned about, the first row of the chart is the old last one: they are the same place.)
    if face(G)>0 and rim[0][1]==0 and np.linalg.norm(Q[0,-2]-Q[-1,-2])>1e-9:raise SystemExit('saddle chart')
    sad=tidy(cloth('leather',G,.0042,sharp=80,dens=1.5,uv=np.vstack([Q[1:],Q[1:2]]) if G[0,5,0]!=0 and abs(Q[0,5,0]-Q[-1,5,0])<1e-9 else Q,wrap=True,hem=False));B.add(sad);B.add(tube('leather',G[:,-1]+V(0,.0004,0),.0024,6,True,step=None))
    def skin(t,q):
        """The place on the skirt by where it is along the saddle; q: its side, and how high up from the lip."""
        w_=max(1e-6,0 if t in(0,1) else 1)*np.sign(q);i=min(range(N_),key=lambda i:abs(rim[i][1]-t)+(0 if t in(0,1) or np.sign(rim[i][0])==w_ else 9))
        best=min(((np.linalg.norm(G[a,nr-1]-V(rim[i][0]*.95,G[a,nr-1][1],zr+rim[i][1]*(zn-zr))),a) for a in range(N_)))[1];b_=nr-3;p=.6*G[best,b_]+.4*G[best,b_+1];n=unit(np.cross(G[(best+1)%N_,b_]-G[best-1,b_],G[best,b_+1]-G[best,b_-1]));return p,(n if n@(p-V(0,.95,np.clip(p[2],zr+.06,zn-.03)))>0 else -n)
    for t,q in((.0,1),(.05,1),(.05,-1),(.29,1),(.29,-1),(.86,1),(.86,-1)):p,n=skin(t,q);B.add(rivet('steel',.0058,.0024,p,n,14,dens=1.5))
    B.add(rbox('chain',(.140,.008,.012),.003,2,at=(0,.9470,-.4120)))
    for s in S:
        B.add(coil('chain',(s*.0500,.8830,-.4020),(s*.0500,.9450,-.4080),.0128,.0026,4.2,8,16,.0165));B.add(lathe('chain',[(0,-.010),(.0095,-.010),(.0105,-.008),(.0105,-.001),(.0135,0),(.0135,.0025),(0,.0025)],16,(s*.0500,.8810,-.4020)))
        B.add(tube('chain',[(s*.0480,.8790,-.4000),(s*.0420,.8810,-.3700),(s*.0230,.8990,-.3200),(s*.0180,.9120,-.2700),(s*.0125,.9300,-.2000),(s*.0070,.9480,-.1640)],.0034,8,smooth_=22,caps='round'))
    B.add(rbox('chain',(.030,.018,.010),.003,2,at=(0,.9500,-.1610)))
    sp=unit(SEAT-BB);top_=SEAT+sp*.1000;B.add(rod('chrome',SEAT,top_,.0125,18));B.add(lathe('chrome',[(.0150,0),(.0168,.0010),(.0168,.0070),(.0150,.0085),(.0126,.0090)],24,SEAT+sp*.0100,sp),lathe('enamel',[(.0145,-.02),(.0178,-.0190),(.0178,.0085),(.0165,.0105),(.013,.0105)],24,SEAT,sp))
    B.add(rod('enamel',(-.013,.808,-.2600),(.013,.808,-.2600),.0062,12),rivet('steel',.0066,.004,(-.0125,.808,-.2600),(-1,0,0)),hexnut('steel',.0066,.005,(.0125,.808,-.2600),(1,0,0),.003))
    B.add(lathe('steel',[(.0128,-.013),(.0165,-.012),(.0165,.010),(.0140,.012),(0,.012)],20,top_,sp));cl=top_+V(0,.0025,.002);B.add(rod('steel',cl+V(-.032,0,0),cl+V(.032,0,0),.0046,10))
    for s in S:B.add(lathe('steel',[(.0145,0),(.0160,.0015),(.0160,.0060),(.0140,.0075),(0,.0075)],18,cl+V(s*.0175,0,0),(s,0,0)),hexnut('steel',.0080,.0055,cl+V(s*.0250,0,0),(s,0,0),.004))
    # A little toolbag loop is all that is left of the bag.
    return B
def railing():
    A=Heap();TOP=.985;MID=.600;PL=.200;r=.0242;rp=.0302;X=(-1.30,-.10,1.10)
    # The plinth: cast in one, its arrises knocked about; its foot is well under the ground.
    rng=np.random.default_rng(5)
    def rough(P,D):
        x,y,z=P.T;w=.0022*np.sin(x*9.1+1)*np.cos(z*14)+.0016*np.sin(x*23+y*17)+.0010*np.sin(x*61+z*40);edge=(np.abs(D)>.25).sum(1)>1
        nick=np.zeros(len(P))
        for a,s,k in((-1.21,1,.016),(-.62,1,.011),(.33,1,.019),(.95,1,.009),(-.35,-1,.014),(.70,-1,.012),(1.20,1,.020),(-1.0,-1,.017)):nick+=.30*k*np.exp(-((x-a)/(.026+k))**2)*(np.sign(z)==s)*(y>.2)
        return P+D/np.linalg.norm(D,axis=1)[:,None]*(w*(D[:,1]>-.5))[:,None]-np.c_[0*x,nick*edge*.8,np.sign(z)*nick*edge*.9]
    plinth=rbox('concrete',(2.66,PL+.30,.25),.011,3,(92,5,3),f=rough,at=(-.10,(PL-.30)/2,0),sharp=70);seen,_=plinth.split(lambda x,y,z:y>-.29);seen,deep=seen.split(lambda x,y,z:y>-.10);A.add(seen,deep.set(dens=.25))
    first=None
    for i,x in enumerate(X):
        H=Heap();H.add(lathe('zinc',[(rp,.0),(rp,TOP-PL)],28,(0,PL,0)))
        # Weld, footplate, four anchors with washers and nuts.
        H.add(lathe('zinc',[(rp+.0075,.012),(rp+.0062,.0145),(rp+.0025,.0185),(rp,.0205)],28,(0,PL,0)));p=plate('zinc',rnd(rect(.155,.155),.010,3),.012,bev=.0018,seg=2).turn('x',-pi/2).move(0,PL+.012,0);H.add(p)
        for a in S:
            for b in S:H.add(washer('bolt',.0125,.0022,(a*.055,PL+.012,b*.055),(0,1,0)),hexnut('bolt',.0108,.0090,(a*.055,PL+.0142,b*.055),(0,1,0),.0120,spin=a*1.3+b*.7+i))
        # Clamp fittings: a tee at the top, a cross half way, each with its grub screw.
        for y,tee in((TOP,1),(MID,0)):
            H.add(lathe('zinc',[(r+.0006,-.046),(r+.0050,-.0455),(r+.0066,-.043),(r+.0066,.043),(r+.0050,.0455),(r+.0006,.046)],30,(0,y,0),(1,0,0)))
            prof=[(rp+.0006,-.062),(rp+.0048,-.0615),(rp+.0064,-.059),(rp+.0064,.0 if tee else .059)]+([] if tee else [(rp+.0048,.0615),(rp+.0006,.062)]);H.add(lathe('zinc',prof,30,(0,y,0)))
            for q,n in(((0,y-.045,-rp-.0045),(0,0,-1)),((.030,y,-r-.0045),(0,0,-1))):H.add(lathe('zinc',[(.0095,0),(.0090,.0050),(.0062,.0055),(.0050,.0030),(0,.0030)],14,q,n))
        H.turn('y',[.0,.04,-.03][i])
        if first is None:first=H
        else:
            for p,q in zip(H,first):p.src=q
        A.add(H.move(x,0,0))
    for y,dz in((TOP,0),(MID,0)):
        A.add(tube('zinc',[(-1.372,y,dz),(1.172,y+.001,dz)],r,24,caps='none'))
        for x,s in((-1.372,-1),(1.172,1)):A.add(lathe('zinc',[(r+.0008,-.016),(r+.0024,-.015),(r+.0024,.001),(r-.001,.0042),(0,.0060)],26,(x,y,dz),(s,0,0)))
    # Two leaves that came down on it.
    def leaf(x,z,yaw,k,y=PL+.003):
        o=[];lobes=[(0,1.),(.62,.86),(1.18,.62),(2.05,.42)]
        pts=[(0,1.)]
        for a,l in((.26,.52),(.62,.88),(.86,.44),(1.25,.66),(1.75,.34),(2.45,.40),(3.05,.16)):pts.append((a,l))
        full=[(l*np.sin(a),l*np.cos(a)) for a,l in pts]+[(-l*np.sin(a),l*np.cos(a)) for a,l in pts[:0:-1]]
        p=plate('leaf',dense(np.array(full)*k,.012,True),.0006);v=p.v;p.v=np.c_[v[:,0],v[:,2]+.9*(v[:,0]**2)/k*.35+.010*np.sin(v[:,1]*60+x*9)*np.abs(v[:,1])/k,-v[:,1]];L=Heap([p,tube('leaf',[(0,0,0),(.003,.004,.03),(-.002,.001,k*.95)],.0010,5,smooth_=6)]);return L.turn('y',yaw).move(x,y,z)
    A.add(leaf(-.72,.040,.7,.048),leaf(.415,-.045,2.5,.040));return A
def parts():
    B=bike().mark();B.turn('y',pi/2)     # its front to +x, its right side to the door
    B.turn('x',-LEAN)                    # over toward the rail
    B.move(.0,0,.4695)
    B.turn('z',-.024).move(0,-.0045,0)   # the ground falls a finger to the right there
    return railing()+B
