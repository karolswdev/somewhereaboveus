# A bit of street (builder: src/cord/leaks/five.ts, forest): three kerbstones and the flags behind them, a galvanised lighting column with
# its lantern out over the road, a litter bin, and what missed it.
from street import *
SHEETS=dict(ground=dict(size=2048,mats=['kerb','flag','soil','moss','grass','leaf']),steel=dict(size=2048,mats=['zinc','alu','enamel','drum','brass','plinth','liner','paper','lid','gasket']),bowl=dict(size=512,mats=['bowl'],plain=True,alpha=True,tile=.06),lamp=dict(size=64,mats=['lamp'],plain=True))
REACH=.30;GROUND=-.004
UP=.11;S=(-1,1);g=np.random.default_rng(8)
def ground():
    A=Heap()
    for i in range(3):A.add(kerbstone(80+i,deep=.07).move((i-1)*.9,.002*(i%2),0))
    for i in(-.45,.45):A.add(rbox('soil',(.016,.094,.100),.004,1,(1,4,3),at=(i,.048,.054)))
    for i,(a,b) in enumerate(((-1.35,-.45),(-.45,.45),(.45,1.35))):A.add(flag(a+.004,b-.004,-.500,-.006,UP,seed=90+i))
    for i,(a,b) in enumerate(((-1.35,-.90),(-.90,0),(0,.90),(.90,1.35))):A.add(flag(a+.004,b-.004,-.800,-.507,UP,seed=95+i))
    A.add(bed(-1.338,1.338,-.79,-.004,.0,UP-.013,seed=5))
    for x,z in((-.45,-.10),(.45,-.33),(0,-.62),(.90,-.70),(-.90,-.503),(.2,-.503),(1.1,-.002),(-.2,-.002)):
        for _ in range(4):A.add(moss(g,x+g.normal(0,.03)*(z in(-.503,-.002)),UP-.012,z+g.normal(0,.03)*(z not in(-.503,-.002)),g.uniform(.004,.008)))
    A.add(tuft(g,-.45,UP-.014,-.30,5,.04),tuft(g,.90,UP-.014,-.62,4,.035))
    for x,z,yaw,k,s in((.28,-.11,.8,.075,2),(1.02,-.30,2.2,.09,5),(-1.10,-.26,4.1,.08,7),(.16,-.70,1.4,.07,11)):A.add(maple(k,yaw,(x,UP+.001,z),s))
    A.add(maple(.085,2.9,(-.55,.001,.17),13),maple(.07,.6,(.52,.001,.19),17));return A
def lighting(x0=.75,z0=-.50):
    L=Heap();r0,r1=.076,.044;at=(0,UP,0);foot=lathe('zinc',[(r0,-.05),(r0,1.24),(r0-.0015,1.246),(r1+.006,1.318),(r1+.0015,1.326),(r1+.0005,1.334)],36,at,sharp=30);L.add(foot)
    # The shaft, and the swept arm slipped onto it under a collar.
    top=4.06;L.add(tube('zinc',[(0,UP+1.33,0),(0,UP+top,0)],[r1,r1*.86],26,caps='none',step=.5));arm=[(0,UP+top-.05,0),(0,UP+top+.05,.001),(0,UP+top+.17,.012),(0,UP+top+.29,.055),(0,UP+top+.375,.135),(0,UP+top+.415,.245),(0,UP+top+.432,.365),(0,UP+top+.444,.475)];L.add(tube('zinc',arm,.0325,22,smooth_=26,caps='none'))
    L.add(lathe('zinc',[(.0375,-.045),(.0455,-.043),(.0465,-.035),(.0465,.020),(.0440,.026),(.0330,.030)],28,(0,UP+top,0),sharp=40));L.add(hexnut('zinc',.0085,.006,(0,UP+top-.010,.0460),(0,0,1),.004),hexnut('zinc',.0085,.006,(-.0460*.87,UP+top-.010,-.0460*.5),(-.87,0,-.5),.004))
    # The door, bent to the tube, in a dark gap; its lock takes a three-cornered key.
    w,h=.105,.66;yc=.92;o=rnd(rect(w,h),.018,4);u=np.linspace(-w/2,w/2,9);v=np.r_[-h/2,-h/2+.006,-h/2+.018,np.linspace(-h/2+.06,h/2-.06,6),h/2-.018,h/2-.006,h/2]
    def on(x,y,R):return V(R*np.sin(x/r0),UP+yc+y,R*np.cos(x/r0))
    G=[]
    for x in u:
        row=[]
        for y in v:
            cx,cy=np.clip(x,-w/2+.018,w/2-.018),np.clip(y,-h/2+.018,h/2-.018);d=V(x-cx,y-cy);l=np.linalg.norm(d)
            if l>1e-9:m=np.abs(d).max();d=d/l*m
            row.append(on(cx+d[0],cy+d[1],r0+.0022))
        G.append(row)
    L.add(cloth('zinc',np.array(G),.0030,sharp=40));path=dense(rnd(rect(w+.0035,h+.0035),.0197,5),.03,True);nm=np.array([V(np.sin(x/r0),0,np.cos(x/r0)) for x,y in path]);L.add(sweep('gasket',np.array([on(x,y,r0+.0001) for x,y in path]),[(-.0017,-.002),(.0017,-.002),(.0017,.0006),(-.0017,.0006)],closed=True,up=nm,step=None))
    n=unit(on(.030,0,1.)*V(1,0,1));c=on(.030,.262,r0+.0022);tri_=circle(.0042,3,a0=pi/2);k=plate('brass',circle(.0125,20),.004,holes=[tri_],bev=.0012,seg=2);k.v[:,2]+=.0036;L.add(k.turn('y',.030/r0).move(*c));L.add(rod('gasket',c-n*.001,c+n*.0012,.006,8))
    # The lantern: heel socket, die-cast canopy, a gasket, the ribbed bowl on four spring clips, the tube in it.
    N=Heap();hx,hz=.118,.330;sec=np.array([(hx*np.sign(np.sin(a))*np.abs(np.sin(a))**.80,hz*np.sign(np.cos(a))*np.abs(np.cos(a))**.72) for a in np.arange(52)/52*2*pi]);un=sec/1.
    N.add(lathe('alu',[(.985,.000),(1.030,.001),(1.040,.007),(1.040,.013),(1.015,.018),(.985,.024),(.965,.048),(.915,.074),(.800,.094),(.600,.105),(.320,.110),(0,.111)],at=(0,0,0),sect=un,sharp=45));N.add(lathe('gasket',[(.955,-.004),(1.018,-.004),(1.022,.000),(.98,.002)],at=(0,0,0),sect=un,sharp=45));N.add(lathe('enamel',[(.99,.0),(.90,.026),(.55,.036),(0,.038)],at=(0,0,0),sect=un,sharp=80))
    prof=[(0,-.118),(.30,-.1165),(.56,-.108),(.76,-.092),(.89,-.068),(.955,-.040),(.975,-.014),(.985,-.003)];b=lathe('bowl',prof,at=(0,0,0),sect=un,sharp=80);b.uv=np.c_[np.zeros(len(b.uv)),b.uv[:,1]];k=0
    for f in b.f:
        for i in range(len(f)):q=b.v[f[i]];b.uv[k+i]=(np.arctan2(q[0]/hx,q[2]/hz)*.26,q[1]);
        a_=b.uv[k:k+len(f),0];a_[a_<a_.max()-.8]+=.26*2*pi;b.uv[k:k+len(f),0]=a_;k+=len(f)
    N.add(b);N.add(tube('lamp',[(0,-.035,-.19),(0,-.035,.19)],.021,14,caps='round',step=.1));N.add(rod('gasket',(0,-.035,-.255),(0,-.035,-.205),.024,14),rod('alu',(0,-.02,.23),(0,.03,.23),.004,8))
    for s in S:
        for z in(-.17,.17):
            x=s*np.interp(abs(z),[0,.17,.33],[.118,.1165,.0])*1.045;N.add(sweep('zinc',spline([(x*.97,-.030,z),(x*1.01,-.014,z),(x*1.035,.004,z),(x*1.03,.020,z),(x*.965,.032,z)],10),rect(.013,.0022,.0006,1),up=(s,0,0),step=None))
    N.add(tube('alu',[(0,.040,-.470),(0,.040,-.310)],[.0415,.0440],24,caps='flat'));N.add(sweep('alu',[(0,.045,-.40),(0,.075,-.24)],rect(.012,.05,.004,2),scale=[(1,.4),(1,1)],up=(0,1,0)));
    for z in(-.445,-.395):
        for s in S:N.add(hexnut('zinc',.0072,.005,(s*.0415,.040,z),(s,0,0),.004))
    N.turn('x',-.055).move(0,UP+top+.4115,.335+.42-.10);L.add(N);return L.move(x0,0,z0)
def litter(x0=-.55,z0=-.48):
    B=Heap();R=.240;y0=UP;B.add(lathe('plinth',[(.212,0),(.218,.004),(.218,.098),(.20,.102)],44,(0,y0,0),sharp=40))
    H0,Hw,H1=.092,.700,.895                         # hem, sill of the hood, shoulder
    pr=[(R-.010,H0+.002),(R-.002,H0),(R+.0035,H0+.004),(R+.0035,H0+.014),(R,H0+.020),(R,.20),(R,.32),(R,.45),(R,.60),(R,.655),(R+.0025,.657),(R+.0025,.687),(R,.689),(R,.700)];d=lathe('drum',pr,64,(0,y0,0),sharp=40)
    def dent(v):
        x,y,z=v.T;t=np.arctan2(x,z);k=.013*np.exp(-((t-.55)/.13)**2-((y-y0-.23)/.035)**2)+.006*np.exp(-((t+.9)/.2)**2-((y-y0-.50)/.05)**2);return np.c_[x*(1-k/R),y,z*(1-k/R)]
    B.add(d.bend(dent))
    # The hood: four openings with their edges turned in.
    nu,ys=100,np.r_[.700,.712,.724,.737,.752,.768,.784,.800,.815,.828,.840,.852,.866,.880,.895];ww,wh,yc=.200,.114,.794
    G=np.array([[(R*np.sin(a),y0+y,R*np.cos(a)) for y in ys] for a in np.arange(nu)/nu*2*pi]);hood=cloth('drum',G,.0022,sharp=50,wrap=True,hem=False)
    def win(v):
        t=np.arctan2(v[...,0],v[...,2]);q=(t+pi/4)%(pi/2)-pi/4;return q*R,v[...,1]-y0-yc
    def sd(a,b,r=.032):qx=np.abs(a)-ww/2+r;qy=np.abs(b)-wh/2+r;return np.hypot(np.maximum(qx,0),np.maximum(qy,0))+np.minimum(np.maximum(qx,qy),0)-r
    keep=[];U=[];k=0;edge=set()
    for f in hood.f:
        c=hood.v[list(f)].mean(0);a,b=win(c)
        if sd(a,b)>0:keep.append(f);U.append(hood.uv[k:k+len(f)])
        else:edge|=set(f)
        k+=len(f)
    live={i for f in keep for i in f}
    for i in edge&live:
        v=hood.v[i];rr=np.hypot(v[0],v[2]);a,b=win(v);t=np.arctan2(v[0],v[2])
        for _ in range(6):e=1e-4;dd=sd(a,b);gx=(sd(a+e,b)-sd(a-e,b))/2/e;gy=(sd(a,b+e)-sd(a,b-e))/2/e;l=np.hypot(gx,gy)+1e-9;a-=dd*gx/l;b-=dd*gy/l
        t+=(a-win(v)[0])/R;hood.v[i]=(rr*np.sin(t),b+y0+yc,rr*np.cos(t))
    hood.f=keep;hood.uv=np.vstack(U);B.add(tidy(hood));o=dense(rnd(rect(ww,wh),.032,6),.02,True)
    for q in range(4):
        p=np.array([((R-.0012)*np.sin(q*pi/2+a/R),y0+yc+b,(R-.0012)*np.cos(q*pi/2+a/R)) for a,b in o]);nm=np.array([(np.sin(q*pi/2+a/R),0,np.cos(q*pi/2+a/R)) for a,b in o]);B.add(sweep('drum',p,circle(.0040,8),closed=True,up=nm,step=None))
    B.add(lathe('drum',[(R,.8940),(R+.0040,.8955),(R+.0042,.9030),(R-.001,.908),(R-.030,.930),(R-.080,.957),(R-.145,.976),(.040,.985),(0,.986)],64,(0,y0,0),sharp=35));B.add(lathe('plinth',[(0,.972),(.12,.965),(R-.030,.925),(R-.006,.898)],40,(0,y0,0),sharp=80).flip())
    # The bag, folded over the inner drum's lip and sagging.
    t=np.arange(72)/72*2*pi;f1=.006*np.sin(t*9+1)+.004*np.sin(t*23)+.003*np.sin(t*37+2);rg=[]
    for r,y,k in((R-.012,.655,.2),(R-.016,.716,.8),(R-.024,.733,1.4),(R-.036,.727,1.6),(R-.055,.680,2.4),(R-.075,.60,3.2),(R-.12,.53,3),(.03,.50,1)):rg.append(np.c_[(r+f1*k)*np.sin(t),y0+y+.7*k*(.004*np.sin(t*7)+.003*np.sin(t*19+1)),(r+f1*k)*np.cos(t)])
    B.add(loft('liner',rg,cap=(False,True),sharp=80));
    # Something of what has been put in it.
    B.add(rbox('paper',(.13,.07,.09),.01,2,2,f=lambda P,D:P+.006*np.sin(P[:,[1,2,0]]*90)).turn('x',.5).turn('y',.7).move(.05,y0+.60,.09));return B.move(x0,0,z0)
def cup():
    C=Heap();C.add(lathe('paper',[(0,.004),(.0265,.004),(.0275,.0),(.0290,.0005),(.0405,.1055),(.0425,.1065),(.0425,.109)],36,sharp=40));C.add(lathe('lid',[(.0432,.1015),(.0446,.1020),(.0450,.1080),(.0438,.1095),(.0425,.1100),(.0418,.1180),(.0405,.1195),(.0375,.1195),(.0365,.1165),(0,.1160)],36,sharp=35,dens=1.3));C.add(lathe('gasket',[(.0034,0),(0,.0001)],14,(0,.11615,.029),(0,1,0)));
    C.turn('y',2.3);C.turn('x',pi/2+.090).turn('y',.95).move(-.02,UP+.0462,-.22);return C
def parts():A=ground();A.add(lighting());A.add(litter());A.add(cup());return A
