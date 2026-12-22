# The cracked pavement (builder: src/cord/leaks/five.ts, gorge): five kerbs, two rows of flags, one of them broken through and never
# mended, a cast-iron lamp post, a red woollen glove.
from street import *
SHEETS=dict(ground=dict(size=2048,mats=['flag']),edge=dict(size=2048,mats=['kerb','soil']),post=dict(size=2048,mats=['iron','wool','grass','moss','leaf','brass']),glass=dict(size=256,mats=['glass'],plain=True,alpha=True,tile=.5))
REACH=.30;GROUND=-.012
UP=.11;g=np.random.default_rng(21)
def pavement():
    A=Heap()
    for i in range(5):A.add(kerbstone(40+i).move((i-2)*.9,.002*(i%2)-.001,0))
    gap=.007
    for i in range(4):A.add(rbox('soil',(.016,.20,.100),.004,1,(1,5,3),at=((i-1.5)*.9,-.004,.054)))
    for r in range(2):
        for i in range(5+r):
            a=max(-2.25,-2.25-r*.45+.9*i);b=min(2.25,-1.35-r*.45+.9*i)
            if r==0 and i==2:continue
            A.add(flag(a+gap/2+g.uniform(0,.0015),b-gap/2-g.uniform(0,.0015),-(r+1)*.6+gap/2,-r*.6-gap/2-.003*(r==0),UP,seed=60+r*8+i))
    B_=bed(-2.235,2.235,-1.185,-.004,-.10,UP-.0145,seed=3)
    for p in B_:
        x,y,z=p.v.T;k=np.clip((.475-np.abs(x))/.03,0,1)*np.clip((z+.625)/.03,0,1);p.v=np.c_[x,np.where(y>UP-.03,y-.046*k*(1-.35*np.exp(-(x/.06)**2)),y),z]
    A.add(B_)
    # The broken one. The break is the builder's, roughened; both halves have gone down toward it.
    cr=np.array([(.085,-.010),(.066,-.07),(.071,-.12),(.034,-.18),(.041,-.25),(.012,-.31),(.022,-.36),(-.020,-.43),(-.012,-.49),(-.046,-.55),(-.040,-.5965)]);d=dense(cr,.017);n=len(d);j=np.r_[0,np.cumsum(g.normal(0,1,n-2))*0+g.normal(0,.0062,n-2),0];d[:,0]+=j;d[1:-1,1]+=g.normal(0,.0025,n-2);w=.011+.018*np.sin(np.linspace(.15,2.9,n))**1.2*(.55+.75*np.abs(np.sin(np.linspace(0,7.5,n))))+np.abs(g.normal(0,.0025,n))
    for s in(-1,1):
        e=d+np.c_[s*w,0*w];o=np.vstack([[(s*.4455,-.010)],e if s<0 else e,[(s*.4455,-.5965)]]);o=dense(o,.05,True);q=plate('flag',np.c_[o[:,0],-o[:,1]],.070,bev=.0035,seg=2,sharp=60);q.v=np.c_[q.v[:,0],q.v[:,2],-q.v[:,1]];
        k=(s*.4455-q.v[:,0])*s/.4455;q.v[:,1]+=UP-(.030 if s<0 else .021)*np.clip(k,0,1.2)**1.25-.0008+.0012*np.sin(q.v[:,0]*9)*np.cos(q.v[:,2]*8);t,rest=q.split(lambda x,y,z:y>UP-.060);t,sd=t.split(lambda x,y,z:True);A.add(t)
    for a,z in d[1:-1]:
        # crumbs in the break
        for _ in range(2):
            r=g.uniform(.0025,.0085);p=rbox('flag',(r*2,r*1.3,r*1.7),r*.35,1,sharp=30,dens=.7);A.add(p.turn('y',g.uniform(0,3)).turn('x',g.uniform(-.6,.6)).move(a+g.normal(0,.010),UP-.031+g.uniform(-.004,.008),z))
    return A,d
def lamp(px=-1.62,pz=-.92):
    L=Heap();oc=rnd(circle(1/np.cos(pi/8),8,a0=pi/8),.10,3);at=(0,UP,0)
    # Plinth, pedestal, its door; then rings, the fluted shaft, the ladder bar, the neck.
    L.add(lathe('iron',[(.212,-.03),(.212,.035),(.206,.046),(.190,.052),(.186,.062),(.184,.215),(.178,.228),(.160,.240),(.156,.262),(.148,.275),(.142,.290),(.139,.300),(.133,.880),(.139,.890),(.150,.905),(.154,.925),(.153,.965),(.145,.980),(.128,.998),(.122,1.030),(.112,1.045),(.100,1.050)],at=at,sect=oc,sharp=28))
    r=lambda z,R,h:[(R-.012+.0*h,z),(R-.003,z+h*.12),(R,z+h*.35),(R,z+h*.65),(R-.003,z+h*.88),(R-.012,z+h)]
    L.add(lathe('iron',[(.100,1.04)]+r(1.055,.112,.045)+[(.092,1.112),(.088,1.150)]+r(1.160,.102,.034)+[(.088,1.205),(.084,1.240)]+r(1.250,.094,.026)+[(.0805,1.290),(.0795,1.300)],36,at,sharp=50))
    hs=np.r_[1.30,1.312,1.325,1.345,1.60,2.00,2.40,2.735,2.755,2.768,2.78];sh=lathe('iron',[(np.interp(h,[1.3,2.78],[.0790,.0560]),h) for h in hs],72,at,sharp=60)
    x,y,z=sh.v.T;t=np.arctan2(x,z);dep=smooth(y-UP,1.312,1.345)*(1-smooth(y-UP,2.735,2.768));fl=np.abs(np.cos(t*7))**.55*-1+1;k=1-.115*dep*(1-np.clip(fl*2.6,0,1));sh.v=np.c_[x*k,y,z*k];L.add(sh)
    L.add(lathe('iron',[(.056,2.77)]+r(2.785,.074,.028)+[(.062,2.815),(.0625,2.905)]+r(2.908,.072,.024)+[(.060,2.935),(.053,2.975),(.055,3.020)]+r(3.030,.077,.030)+r(3.060,.070,.020)+[(.060,3.085),(.066,3.130),(.082,3.150),(.090,3.156),(.090,3.166),(0,3.166)],36,at,sharp=50))
    y=UP+2.860
    for s in(-1,1):
        L.add(lathe('iron',[(.030,.050),(.030,.064),(.024,.070),(.0165,.074),(.0150,.10),(.0150,.226),(.017,.232),(.024,.236),(.0315,.248),(.0335,.262),(.0300,.278),(.019,.291),(0,.295)],18,(0,y,0),(s,0,0),sharp=50))
    # Door: a plate let into the front face, on two hinges, with a square-headed lock.
    f=.1385;tl=np.arctan(.006/.58);D=Heap([plate('iron',rnd(rect(.082,.36),.012,3),.010,bev=.003,seg=2).move(0,0,.0035)]);rim=rnd(rect(.094,.372),.017,3);D.add(sweep('iron',np.c_[rim,0*rim[:,0]+.0002],[(-.0025,-.004),(.0025,-.004),(.0018,.0018),(-.0018,.0018)],closed=True,up=(0,0,1),step=None))
    for h in(-.115,.115):D.add(rod('iron',(.047,h-.018,.005),(.047,h+.018,.005),.0058,10),rbox('iron',(.026,.026,.005),.0015,1,at=(.036,h,.0050)),rivet('iron',.0035,.002,(.030,h,.0075),(0,0,1)))
    D.add(lathe('brass',[(.0095,0),(.0095,.003),(.006,.0035),(.006,.0015),(0,.0015)],14,(-.026,0,.0035),(0,0,1)));L.add(D.turn('x',-tl).move(0,UP+.590,f-.0025))
    # Lantern: a corner to the street. Bottom frame, four bars, eaves, cap, finial; the burner in it is dead.
    Q=Heap();b0,b1,y0,y1=.115,.196,3.190,3.640;c=lambda i,r,h:V(r*np.sin(i*pi/2),UP+h,r*np.cos(i*pi/2))
    sq=rnd(circle(1,4),.05,2);Q.add(lathe('iron',[(0,3.158),(.112,3.158),(.128,3.166),(.130,3.180),(.124,3.194),(.112,3.198),(0,3.198)],at=at,sect=sq,sharp=30))
    for i in range(4):
        a,b=c(i,b0+.004,y0),c(i,b1+.004,y1);out=unit(V(np.sin(i*pi/2),0,np.cos(i*pi/2)));Q.add(sweep('iron',[a,b],rnd([(-.0125,-.008),(-.006,-.008),(0,-.0015),(.006,-.008),(.0125,-.008),(.0105,.0025),(0,.0085),(-.0105,.0025)],.0015,1),up=out,sharp=35))
        a2,b2=c(i,b0-.006,y0),c(i,b1-.006,y1);a3,b3=c(i+1,b0-.006,y0),c(i+1,b1-.006,y1);gl=cloth('glass',np.array([[a2+(b2-a2)*v,a3+(b3-a3)*v] for v in np.linspace(0,1,3)]));n_=np.cross(gl.v[1]-gl.v[0],gl.v[2]-gl.v[0]);Q.add(gl if n_@(gl.v.mean(0)-V(0,gl.v[:,1].mean(),0))>0 else gl.flip())
        for h,q_ in((y0+.006,b0),(y1-.010,b1-.002)):Q.add(sweep('iron',[c(i,q_,h),c(i+1,q_,h)],rnd(rect(.012,.014),.002,1),up=(0,1,0)))
        # The scrolled stays under it.
        s=unit(V(np.sin(i*pi/2+pi/4),0,np.cos(i*pi/2+pi/4)));Q.add(tube('iron',[s*.058+V(0,UP+3.035,0),s*.066+V(0,UP+3.085,0),s*.088+V(0,UP+3.128,0),s*.112+V(0,UP+3.146,0),s*.118+V(0,UP+3.158,0)],[.0060,.0062,.0062,.0062,.0075],8,smooth_=9,caps='round'))
    Q.add(lathe('iron',[(.196,3.628),(.216,3.628),(.2225,3.634),(.2235,3.644),(.216,3.652),(.206,3.656),(.120,3.735),(.055,3.790),(.052,3.798),(.0,3.798)],at=at,sect=rnd(circle(1,4),.045,2),sharp=30));Q.add(lathe('iron',[(.190,3.632),(.0,3.632)],at=at,sect=sq).flip() if 0 else lathe('iron',[(0,3.634),(.198,3.634)],at=at,sect=sq,sharp=30))
    for i in range(4):Q.add(sweep('iron',[c(i,.212,3.654),c(i,.052,3.797)],circle(.0055,8),up=(0,1,0)))
    Q.add(lathe('iron',[(.052,3.785)]+r(3.796,.056,.016)+[(.036,3.820),(.031,3.850)]+r(3.856,.047,.026)+[(.027,3.892),(.024,3.908)]+r(3.912,.034,.020)+[(.018,3.942),(.017,3.952),(.026,3.958),(.0315,3.972),(.0300,3.986),(.021,3.999),(0,4.0045)],26,at,sharp=50))
    Q.add(rod('brass',(0,UP+3.19,0),(0,UP+3.33,0),.009,10),lathe('brass',[(.010,3.33),(.022,3.338),(.024,3.35),(.012,3.356),(.0,3.356)],14,at))
    for s in(-1,1):Q.add(tube('brass',[(0,UP+3.35,0),(s*.020,UP+3.39,0),(s*.030,UP+3.42,0),(s*.030,UP+3.45,0)],.0045,8,smooth_=8),lathe('brass',[(.008,3.45),(.010,3.458),(.010,3.50),(.006,3.515),(0,3.516)],10,(s*.030,UP,0)))
    L.add(Q);return L.move(px,0,pz)
def glove():
    """Knitted, damp, put down flat by whoever found it. Fingers along +z, back of the hand up."""
    F=[((-.029,.0090,.030),(-.038,.0062,.083),.0112,.0096),((-.0105,.0095,.036),(-.0125,.0070,.104),.0115,.0100),((.0090,.0095,.035),(.0120,.0066,.097),.0115,.0098),((.0270,.0088,.026),(.0345,.0060,.079),.0106,.0090)];fl=(1,.60,1)
    def f(P):
        q=P.copy();d=capsule(P,(-.013,.009,.022),(-.010,.009,-.030),.0335,.0330,(1,.30,1));d=smin(d,capsule(P,(.014,.009,.020),(.010,.009,-.030),.0325,.0320,(1,.30,1)),.012)
        for a,b,r0,r1 in F:d=smin(d,capsule(P,a,b,r0,r1,fl),.0065)
        th=smin(capsule(P,(.034,.0105,-.020),(.058,.0090,.014),.0135,.0120,fl),capsule(P,(.058,.0090,.014),(.064,.0075,.036),.0118,.0098,fl),.006);d=smin(d,th,.010)
        cf=capsule(P,(-.001,.0088,-.046),(-.002,.0092,-.088),.0318,.0335,(1,.30,1));cf=np.maximum(cf,-(P[:,2]+.098));d=smin(d,cf,.008)
        # The cuff's ribs, a dent along the back, wrinkles where the knuckles would be.
        d=d-.0011*np.cos(P[:,0]/.0062*2*pi)*smooth(-P[:,2],.046,.054);d=d+.0016*np.exp(-((P[:,2]-.030-.25*np.abs(P[:,0]))/.008)**2)*(P[:,1]>.01)*np.sin(P[:,0]*300)+.0022*np.exp(-((P[:,0]+.004)/.014)**2-((P[:,2]+.012)/.030)**2)*(P[:,1]>.008);d=d+.0016*np.sin(P[:,2]*120+P[:,0]*60)*(P[:,1]>.01)*np.exp(-((P[:,2]+.01)/.05)**2)
        return np.maximum(d,-(P[:,1]-.0004))
    p=nets('wool',f,(-.075,-.006,-.112),(.085,.034,.122),.0036,dens=3.2);p.v0=p.v.copy();p.v[:,1]+=.0009*np.sin(p.v[:,0]*90)*0;return p.turn('y',.9).move(1.15,UP+.0012,-.30)
def parts():
    P,d=pavement();A=Heap(P);A.add(lamp());A.add(glove())
    y=UP-.046
    for k,(i,n,h) in enumerate(((3,5,.065),(9,11,.100),(14,8,.075),(22,9,.090),(29,14,.115),(33,6,.065))):
        i=min(i,len(d)-1);A.add(tuft(g,d[i,0],y,d[i,1],n,h))
        for _ in range(11):A.add(moss(g,d[i,0]+g.normal(0,.010),y+g.uniform(-.004,.012),d[i,1]+g.normal(0,.036),g.uniform(.006,.016)))
    for x,z in((-.45,-.02),(.45,-.33),(1.35,-.004),(-1.36,-.45),(-.90,-.603),(1.80,-.75),(.9,-.604)):
        A.add(tuft(g,x,UP-.014,z,4,.036))
        for _ in range(3):A.add(moss(g,x+g.normal(0,.012)*(abs(z)>.55 or z>-.05),UP-.013,z+g.normal(0,.012)*(abs(z)<.55),g.uniform(.004,.008)))
    A.add(maple(.085,1.1,(.62,UP+.001,-.92),4),maple(.070,2.7,(-1.02,UP+.001,-.18),9));return A
