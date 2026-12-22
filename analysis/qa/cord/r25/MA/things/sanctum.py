# Three panels of a garden fence and the push mower leant on it (builder: src/cord/leaks/six.ts, sanctum). It is walked beside, so no pale is
# another's twin: each is sawn, knotted, split and nailed on its own.
from forge import *
SHEETS=dict(front=dict(size=2048,mats=['pale'],margin=3),front2=dict(size=2048,mats=['pale2'],margin=3),back=dict(size=2048,mats=['hind','post','rail','nail'],margin=3),mower=dict(size=2048,mats=['green','steel','tyre','ash','grip','canvas','tin','grass']))
REACH=.22;GROUND=0.;S=(-1,1);BAY=1.83;PW=.125;g=np.random.default_rng(17)
def fence():
    A=Heap();n=0
    for i in range(4):
        x=(i-1.5)*BAY;f=g.uniform(0,6.3,4);lean=g.normal(0,.006,2)
        def warp(P,D,f=f):u=D/np.linalg.norm(D,axis=1)[:,None];return P+u*(.0012*np.sin(P[:,1]*5+f[0])+.0006*np.sin(P[:,1]*17+f[1]))[:,None]
        p=rbox('post',(.122,1.80,.122),.006,2,(1,14,1),f=warp).move(0,.62,0);p,_=p.split(lambda x,y,z:-.26<y<1.51);H=Heap([p])
        cap=lathe('post',[(.0,1.505),(.098,1.505),(.1005,1.508),(.1005,1.530),(.097,1.535),(.012,1.590),(0,1.592)],sect=rnd(circle(2**.5,4,a0=pi/4),.06,2),sharp=30);H.add(cap)
        for p in H:p.v0=p.v+V(200+i*3,0,0)
        H.turn('x',lean[0]).turn('z',lean[1]);A.add(H.move(x,0,0))
    for b in range(3):
        a=(b-1.5)*BAY+.061;run=BAY-.122
        for k,y in enumerate((.28,1.07)):
            f=g.uniform(0,6.3,2);p=rbox('rail',(run+.02,.082,.042),.004,2,(14,1,1),f=lambda P,D:P+np.c_[0*P[:,0],.0035*np.sin(P[:,0]*2.2+f[0]),.0015*np.sin(P[:,0]*3+f[1])]).move(0,y,-.0335);p.v0=p.v+V(300+(b*2+k)*3,0,0);A.add(p.move(a+run/2+0,0,0))
        for j in range(12):
            u=(j+.5)/12;top=1.415-.15*np.sin(pi*u)+g.normal(0,.0035);w=PW+g.normal(0,.0016);tip=g.normal(0,.004);sh=top-.072+g.normal(0,.003);bow=g.normal(0,.0045);f=g.uniform(0,6.3,4);t=.019
            o=[(-w/2,.030+g.normal(0,.004)),(w/2,.030+g.normal(0,.004)),(w/2,sh+g.normal(0,.002)),(tip,top),(-w/2,sh+g.normal(0,.002))]
            o=dense(rnd(o,[.003,.003,.004,.0045,.004],2),.16,True);p=plate('pale',o,t,bev=.0028,seg=2,sharp=50);p.move(0,0,t/2);
            def bend(v):x,y,z=v.T;return np.c_[x+.0018*np.sin(y*4+f[0])+.0010*np.sin(y*11+f[1]),y,z+bow*np.sin(y*2.2)+.0018*(x/w*2)**2*np.sign(bow)+.0008*np.sin(y*7+f[2])]
            # Split down to slices, or the bends would have nothing to bend.
            p=slices(p,[.16,.32,.50,.68,.86,1.04,1.20]);p.bend(bend);p.v0=p.v+V(n*3,0,0);p.turn('z',g.normal(0,.0035)).move(a+(j+.5)*run/12,0,g.normal(0,.0010))
            fr,hd=front_back(p);fr.mat='pale2' if n%2 else 'pale';A.add(fr,hd)
            for y in(.28,1.07):
                for s in S:
                    q=p.v[np.argmin(np.abs(p.v[:,1]-y)+9*(p.v[:,2]<p.v[:,2].mean()))];A.add(rivet('nail',.0042,.0018,(a+(j+.5)*run/12+s*(w*.27)+g.normal(0,.0035),y+g.normal(0,.009),q[2]-.0002),(g.normal(0,.08),g.normal(0,.08),1),8))
            n+=1
    return A
def slices(P,ys):
    """Cut across at each height: every face that spans one is parted there."""
    for y in ys:
        v=[tuple(q) for q in P.v];new={};F=[];U=[];k=0
        for q in P.f:
            u=P.uv[k:k+len(q)];k+=len(q);h=[P.v[i][1]-y for i in q]
            if min(h)>-1e-6 or max(h)<1e-6:F.append(q);U.append(u);continue
            lo=[];hi=[];lu=[];hu=[]
            for i in range(len(q)):
                j=(i+1)%len(q);(lo if h[i]<0 else hi).append(q[i]);(lu if h[i]<0 else hu).append(u[i])
                if (h[i]<0)!=(h[j]<0):
                    t=h[i]/(h[i]-h[j]);key=(min(q[i],q[j]),max(q[i],q[j]))
                    if key not in new:new[key]=len(v);v.append(tuple(P.v[q[i]]*(1-t)+P.v[q[j]]*t))
                    x=u[i]*(1-t)+u[j]*t;lo.append(new[key]);hi.append(new[key]);lu.append(x);hu.append(x)
            for a,b in((lo,lu),(hi,hu)):
                if len(a)>2:F.append(tuple(a));U.append(np.array(b))
        P.v=np.array(v);P.f=F;P.uv=np.vstack(U)
    return P
def front_back(P):
    """The face of a pale is painted finely, its back less so."""
    a=[];b=[];ua=[];ub=[];k=0;z=P.v[:,2].mean()
    for q in P.f:
        c=P.v[list(q)];n=np.cross(c[1]-c[0],c[2]-c[0]);u=P.uv[k:k+len(q)];k+=len(q);back=n[2]<-.5*np.linalg.norm(n)
        (b if back else a).append(q);(ub if back else ua).append(u)
    out=[]
    for f,u,m,dn in((a,ua,'pale',1.),(b,ub,'hind',.62)):
        ids=sorted({i for q in f for i in q});mp={o:i for i,o in enumerate(ids)};p=Part(m,P.v[ids],[tuple(mp[i] for i in q) for q in f],np.vstack(u),50,dn);p.v0=P.v0[ids];out.append(p)
    return out
def wheel(s):
    H=Heap();R=.185;H.add(lathe('tyre',[(R-.022,-.017),(R-.012,-.0195),(R-.004,-.0190),(R-.0008,-.0150),(R,-.006),(R,.006),(R-.0008,.0150),(R-.004,.0190),(R-.012,.0195),(R-.022,.017)],56,d=(1,0,0),sharp=60))
    H.add(lathe('green',[(R-.0215,-.0165),(R-.0215,.0165),(R-.026,.0175),(R-.034,.0165),(R-.037,.0125),(R-.0375,.004),(R-.0375,-.004),(R-.037,-.0125),(R-.034,-.0165),(R-.026,-.0175),(R-.0215,-.0165)],56,d=(1,0,0),sharp=50))
    H.add(lathe('green',[(0,-.020),(.022,-.020),(.0265,-.0175),(.0285,-.012),(.0330,-.0085),(.0330,.0085),(.0285,.012),(.0265,.0185),(.0215,.0225),(.0,.0225)],26,d=(1,0,0),sharp=45));H.add(lathe('steel',[(.0165,.022),(.0160,.027),(.012,.032),(.006,.0345),(0,.035)],18,d=(1,0,0),sharp=60))
    first=None
    for i in range(8):
        p=sweep('green',[(0,.026,0),(0,.085,0),(0,R-.034,0)],[(-.0095,-.0045),(-.0035,-.0060),(.0035,-.0060),(.0095,-.0045),(.0095,.0045),(.0035,.0060),(-.0035,.0060),(-.0095,.0045)],scale=[(1.25,1.2),(.95,1),(1.05,1)],up=(1,0,0),caps='none',step=None,sharp=40);p.turn('x',i*pi/4+.2)
        if first is None:first=p
        else:p.src=first
        H.add(p)
    # Lugs of the ratchet cast inside the hub.
    if s<0:H.turn('y',pi)
    return H
def mower():
    A=Heap();R=.185;ax=V(0,R,0);w=None
    for s in S:
        q=wheel(s)
        if w is None:w=q
        else:
            for a,b in zip(q,w):a.src=b.src or b
        A.add(q.move(s*.272,R,0))
        # Side frame: a cast plate with a boss for the reel, a foot for the knife, an arm back to the roller.
        o=rnd([(-.085,-.060),(-.030,-.120),(.060,-.122),(.075,-.060),(.060,.030),(.020,.060),(-.045,.052),(-.080,.0)],.020,4);A.add(plate('green',o,.010,holes=[circle(.018,14)+V(-.038,-.030)],bev=.0025,seg=2).turn('y',-pi/2).move(s*.232+.005,R,.0));A.add(lathe('green',[(.030,0),(.0285,.007),(.020,.012),(0,.012)],20,(s*.226,R-.035,.030),(-s,0,0)),lathe('green',[(.026,0),(.024,.006),(.015,.010),(0,.010)],20,(s*.237,R,.0),(s,0,0)))
        A.add(sweep('green',spline([(s*.236,R-.060,-.060),(s*.240,R-.095,-.120),(s*.240,.066,-.190)],10),rnd(rect(.030,.0085),.003,2),up=(1,0,0),step=None).turn('y',0));A.add(hexnut('steel',.0105,.007,(s*.2445,.066,-.190),(s,0,0),.004),lathe('green',[(.020,0),(.019,.004),(0,.004)],18,(s*.2405,.066,-.190),(s,0,0)));A.add(hexnut('steel',.009,.006,(s*.2375,R-.105,.040),(s,0,0),.003))
        # Fork of the handle.
        p=[(s*.243,R+.004,-.010),(s*.243,R+.060,-.040),(s*.225,R+.115,-.076),(s*.150,R+.165,-.112),(s*.060,R+.200,-.138),(s*.024,R+.245,-.166),(s*.020,R+.330,-.215)];A.add(sweep('green',spline(p,26),rnd(rect(.026,.0085),.003,2),up=[(0,-.0,1)]*26,step=None,sharp=50,scale=np.c_[np.interp(np.linspace(0,1,26),[0,.5,.8,1],[1.1,1,1,1.15]),np.ones(26)]));A.add(hexnut('steel',.0115,.008,(s*.2500,R+.006,-.012),(s,0,0),.005))
    A.add(rod('steel',(-.238,.066,-.190),(.238,.066,-.190),.006,10));
    for s in S:A.add(lathe('ash',[(0,-.002),(.050,-.002),(.0575,.003),(.0595,.010),(.0595,.100),(.0600,.208),(.0575,.2145),(0,.2145)],30,(s*.0015,.0605,-.190),(s,0,0),sharp=40))
    A.add(rod('steel',(-.262,R,0),(.262,R,0),.0085,12));c=V(0,R-.035,.030);A.add(rod('green',c-V(.226,0,0),c+V(.226,0,0),.0095,14))
    # The reel: five knives wound round three spiders, their edges bright.
    for x in(-.180,0,.180):A.add(lathe('green',[(.0095,-.010),(.0165,-.009),(.0180,-.003),(.0180,.003),(.0165,.009),(.0095,.010)],16,c+V(x,0,0),(1,0,0)),plate('green',np.array([((.062 if i%4==0 else .058 if i%4 in(1,3) else .034)*np.cos(i/20*2*pi),(.062 if i%4==0 else .058 if i%4 in(1,3) else .034)*np.sin(i/20*2*pi)) for i in range(20)]),.005,holes=[circle(.0100,12)],bev=.001,seg=1).turn('y',pi/2).turn('x',-x*2.9*1.).move(*(c+V(x+.0025,0,0))))
    k=None
    for b in range(5):
        u=np.linspace(-.205,.205,22);G=np.array([[(x,r*np.cos(b*2*pi/5+x*2.9+.18*(r-.062)/.018),r*np.sin(b*2*pi/5+x*2.9+.18*(r-.062)/.018)) for r in(.056,.068,.0785,.0800)] for x in u]);p=cloth('steel',G,.0028,sharp=35);p.v0=p.v+V(0,0,0)
        if k is None:k=p
        else:p.src=k
        A.add(p.move(*c))
    A.add(rbox('steel',(.448,.0055,.062),.0012,1,(6,1,1),at=(0,R-.122,.012)).turn('x',-.12,(0,R-.122,.012)),rbox('green',(.452,.018,.020),.004,2,at=(0,R-.114,-.022)),rod('green',(-.232,R+.040,.030),(.232,R+.040,.030),.0085,12))
    # Handle: socket, ash shaft, crossbar, grips.
    a=V(0,R+.300,-.198);top=V(0,1.165,-.560);d=unit(top-a);A.add(sweep('green',[a-d*.012,a+d*.05,a+d*.120,a+d*.126],rnd(rect(.044,.040),.008,3),scale=[(1.05,1.05),(1,1),(.96,.96),(.85,.85)],up=(0,1,1),step=None,sharp=50))
    for h in(.030,.090):A.add(rivet('steel',.0068,.0035,a+d*h+unit(np.cross(V(1,0,0),d))*-.0205*np.sign(np.cross(V(1,0,0),d)[2])*-1,unit(np.cross(V(1,0,0),d))*np.sign(np.cross(V(1,0,0),d)[2]),12))
    sh=tube('ash',[a+d*.110,a+d*.30,a+d*.55,top-d*.012],[.0188,.0198,.0192,.0180],20,step=.25);A.add(sh);A.add(tube('ash',[top-V(.235,0,0),top-V(.10,0,0),top,top+V(.10,0,0),top+V(.235,0,0)],[.0155,.0175,.0195,.0175,.0155],18,step=None))
    for s in S:
        ts=[];rs=[]
        for a_,r in((0,.0160),(.001,.0200),(.007,.0205)):ts.append(a_);rs.append(r)
        for i in range(12):
            for a_,r in((.0015,.0178),(.0035,.0200),(.0065,.0201),(.0085,.0180)):ts.append(.008+i*.0092+a_);rs.append(r)
        for a_,r in((.1200,.0185),(.1220,.0212),(.1300,.0214),(.1345,.0190),(.1360,.0120),(.1362,.0)):ts.append(a_);rs.append(r)
        A.add(lathe('grip',list(zip(rs,ts)),18,top+V(s*.112,0,0),(s,0,0),sharp=50))
    return A
def box_():
    """The grass box hooked on before the reel: canvas on a rod rim over a tin pan."""
    B=Heap();w,l,h=.430,.310,.175;z0=.215;rim=lambda k=1.,y=0.,e=0.:None
    def wall(a,b,n=24,m=12,out=(0,0,1)):
        # Canvas between two rim corners, sagging a little between its stitches and belly out with what is in it.
        a,b,out=V(*a),V(*b),V(*out);G=[]
        for i in np.linspace(0,1,n):
            row=[]
            for j in np.linspace(0,1,m):p=a+(b-a)*i;y=h-.004-.0075*np.sin(pi*i)*(1-j)-(h-.020)*j;o=.017*np.sin(pi*i)**.8*np.sin(pi*j)+.0050*np.sin(i*17+j*6)*np.sin(pi*j)+.0036*np.cos(i*33-j*9)*np.sin(pi*j)+.0040*np.sin((i*(1-i))*60+j*4)*np.exp(-min(i,1-i)/.12)*np.sin(pi*j)-.010*j;row.append(V(p[0],y,p[2])+out*o)
            G.append(row)
        return cloth('canvas',np.array(G),.0016,sharp=75)
    x,z1=w/2,z0+l;cs=[((-x,0,z1),(x,0,z1),(0,0,1)),((x,0,z1),(x,0,z0),(1,0,0)),((-x,0,z0),(-x,0,z1),(-1,0,0))]
    for a,b,o in cs:p=wall(a,b,out=o);B.add(facing(p,(V(0,h*.5,z0+l/2),-1)) if 0 else p)
    rimp=dense(rnd([(-x,z0-.02),(-x,z1),(x,z1),(x,z0-.02)],[0,.016,.016,0],4,False),.04);r=np.c_[rimp[:,0],h-np.where(rimp[:,1]>z1-.03,.0075*np.cos(np.clip(rimp[:,0]/x,-1,1)*pi/2),.0075*np.sin(np.clip((rimp[:,1]-z0)/l,0,1)*pi)),rimp[:,1]];B.add(tube('canvas',r,.0078*(1+.05*np.sin(np.arange(len(r))*1.7)),10,step=None,caps='round'))
    # Pan: floor, a front turned up, sides, riveted corners.
    G=np.array([[(a,b,c) for b,c in((.022,z0+.004),(.0195,z0+l*.5),(.021,z1-.012),(.026,z1-.002),(.040,z1+.0035),(.070,z1+.0060),(.0735,z1+.0045))] for a in np.linspace(-x-.002,x+.002,12)]);p=cloth('tin',G,.0012,sharp=40);B.add(facing(p,(V(0,9,z0),1)))
    for s in S:
        G=np.array([[(s*(x+.0035),y,z) for y in(.019,.040,.058)] for z in np.linspace(z0,z1+.002,8)]);B.add(cloth('tin',G,.0012*s*1.,sharp=40) if 0 else facing(cloth('tin',G,.0012,sharp=40),(V(0,.04,z0+l/2),-1)))
        for z,y in((z1-.018,.044),(z0+.03,.044)):B.add(rivet('steel',.0060,.0026,(s*(x+.0046),y,z),(s,0,0),10))
        B.add(rivet('steel',.0060,.0026,(s*(x-.020),.050,z1+.0060),(0,0,1),10));B.add(tube('steel',[(s*(x-.004),h-.004,z1+.004),(s*(x-.001),.10,z1+.004),(s*(x-.001),.058,z1+.006)],.0036,8));B.add(tube('steel',[(s*(x-.012),h+.010,z1-.002),(s*(x-.002),h+.004,z1+.010),(s*(x+.004),h-.012,z1+.010),(s*(x-.004),h-.016,z1+.004)],.0030,7,smooth_=10));B.add(tube('steel',[(s*(x),h,z0-.012),(s*(x+.006),h+.004,z0-.045),(s*(x+.010),h-.002,z0-.080),(s*(x+.012),h+.012,z0-.086)],.0045,8,smooth_=12))
    # What was cut: a heap of it, and the loose blades on top.
    X,Z=np.meshgrid(np.linspace(-1,1,26),np.linspace(-1,1,20),indexing='ij');Y=.098+.042*(1-X**2)*(1-.5*Z**2)+.008*np.sin(X*9+Z*4)*np.cos(Z*7)+.005*np.sin(X*21-Z*15);B.add(facing(cloth('grass',np.stack([X*(x-.006),Y,z0+l/2+Z*(l/2-.004)],-1),sharp=80,dens=.8),(V(0,9,z0),1)))
    for _ in range(620):
        a,c=g.uniform(-.95,.95),g.uniform(-.93,.93);y=.098+.042*(1-a*a)*(1-.5*c*c)+.004;q=g.uniform(0,2*pi);l_=g.uniform(.014,.036);t=np.linspace(-.5,.5,4);k=g.uniform(.004,.013);p0=V(a*(x-.018),y,z0+l/2+c*(l/2-.018));B.add(tube('grass',np.c_[np.cos(q)*t*l_,k*(1-4*t*t)+g.normal(0,.12)*t*l_,np.sin(q)*t*l_]+p0,np.array([.4,1,.9,.15])*.0013,3,ry=.35,caps='none',step=None))
    for _ in range(26):
        # And what stuck where it should not.
        q=g.uniform(0,2*pi);p0=V(g.uniform(-.2,.2),.0,0)+(V(0,.071,.055) if g.random()<.5 else V(0,h+.008,z1-z0*.0));l_=g.uniform(.012,.024);t=np.linspace(-.5,.5,4);B.add(tube('grass',np.c_[np.cos(q)*t*l_,.002*(1-4*t*t),np.sin(q)*t*l_]+p0,np.array([.4,1,.9,.15])*.0012,3,ry=.35,caps='none',step=None))
    return B
def parts():
    A=fence();M=Heap(mower()+box_())
    for p in M:
        if p.v0 is None:p.v0=p.v.copy()
    A.add(M.turn('y',.35).move(2.93,.0,.642));return A
