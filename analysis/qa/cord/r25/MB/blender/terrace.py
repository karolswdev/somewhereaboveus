# Breakfast, laid for two. Laid out as concepts/terrace/top.png is (x right, y up the picture), then turned to the game's frame:
# the straight chair stands at the game's +x, where pull.ts seats the visitor.
from kit import *
SIZE={0:2048,1:2048};QUALITY=86;EDGE=.004
FUR,SET=0,1
parts=Set()
g_=np.random.default_rng(5)
P2=lambda x,y:((x-508)/955,(798-y)/955)
T=.74
# --- the table
K=[[*P2(*q),r] for q,r in(((212,477),.0062),((782,494),.0045),((690,606),.0030),((178,737),.0052),((778,760),.0060),((185,845),.0048),((208,957),.0075),((805,964),.0066),((195,1028),.0048),((805,1067),.0085),((690,1090),.0030))]
out=round_poly([(-.37,-.37),(.37,-.37),(.37,.37),(-.37,.37)],.021,6)
tab=slab('varnished',out,T-.028,T,.0085,.004,seg=5,atlas=FUR,name='top',dens=1.75,dens2=.3,seed=11,opt=dict(seams=[-.041,.127],K=K,light='#c67d3b',dark='#8d5325',ring=.0021,contrast=.62,stain=.8,worn=.5,feet=0))
W=dict(light='#c1783a',dark='#855022',ring=.0019,contrast=.6,far=[.10,.22])
for sx in(-1,1):
    for sy in(-1,1):
        x,y=sx*.310,sy*.310
        tab+=bar('varnished',(x,y,0),(x-sx*0,y-sy*0,T-.0285),.041,.041,.0065,up=(0,1,0),taper=(.050,.050),n=5,atlas=FUR,name='leg',opt=dict(knots=.5,**W))
for s in(-1,1):
    tab+=bar('varnished',(-.288,s*.3215,T-.0285-.0325),(.288,s*.3215,T-.0285-.0325),.019,.065,.002,end=.0005,atlas=FUR,name='apron',opt=dict(knots=.8,feet=0,**W))
    tab+=bar('varnished',(s*.3215,-.288,T-.0285-.0325),(s*.3215,.288,T-.0285-.0325),.019,.065,.002,end=.0005,atlas=FUR,name='apron',opt=dict(knots=.8,feet=0,**W))
    for t in(-1,1):
        # Blocks glued in the corners.
        tab+=slab('varnished',[(s*.313,t*.313),(s*.313,t*.232),(s*.300,t*.232),(s*.232,t*.300),(s*.232,t*.313)],T-.075,T-.030,.001,atlas=FUR,name='block',dens=.4,opt=dict(feet=0,light='#c9a06a',dark='#a87a48'))
# --- a chair, about its own seat's middle, facing +y
def chair(k):
    c=Set();I=dict(mat='painted',atlas=FUR);W_,D=.365,.360
    # Rear legs run on up as the posts, raked from the seat.
    for s in(-1,1):
        z=curve([0,.42,.62,.82],[-.205,-.163,-.180,-.226]);zz=np.r_[np.linspace(0,.36,5),np.linspace(.40,.82,10)]
        p=np.c_[s*(.176+.012*smooth(zz,.45,.82)+.008*smooth(-zz,-.35,0)),z(zz),zz];wd=curve([0,.30,.44,.82],[.030,.034,.036,.030])
        c+=loft(I['mat'],p,lambda i,u:rrect(.0305,wd(zz[i]),.0068,4),up=(0,1,0),end=.0078,atlas=FUR,name='post',opt=dict(paint='#ead2ab',chips=1.25+.15*k))
        c+=bar('painted',(s*.166,.150,0),(s*.160,.150,.4195),.027,.027,.003,up=(0,1,0),taper=(.033,.033),n=4,atlas=FUR,name='foreleg',opt=dict(paint='#ead2ab',chips=1.25))
        c+=bar('painted',(s*.166,-.146,.396),(s*.164,.135,.396),.017,.045,.002,end=.0005,atlas=FUR,name='rail',opt=dict(paint='#e8cfa6',feet=0))
    c+=bar('painted',(-.144,.156,.396),(.144,.156,.396),.017,.045,.002,end=.0005,atlas=FUR,name='rail',opt=dict(paint='#e8cfa6',feet=0));c+=bar('painted',(-.163,-.163,.396),(.163,-.163,.396),.017,.045,.002,end=.0005,atlas=FUR,name='rail',opt=dict(paint='#e8cd9c',feet=0))
    # The seat, let round the posts.
    n=.0205;o=round_poly([(-W_/2-.004,D/2),(-W_/2-.004,-.142),(-W_/2+n,-.142),(-W_/2+n,-D/2+.002),(W_/2-n,-D/2+.002),(W_/2-n,-.142),(W_/2+.004,-.142),(W_/2+.004,D/2)][::-1],[.004,.001,.001,.004,.004,.001,.001,.004] if 0 else [.012,.003,.0015,.004,.004,.0015,.003,.012],3)
    c+=slab('varnished',o,.4205,.4405,.0085,.003,seg=4,grain=pi/2,dens2=.35,dens=1.35,atlas=FUR,name='seat',opt=dict(light='#b36d33',dark='#7a461e',feet=0,knots=.25,worn=.8,ring=.0020,contrast=.55,far=[.05,.12]))
    # The back: one bowed rail between the posts.
    t=np.linspace(-1,1,13);z=.752;y0=curve([0,.42,.62,.82],[-.205,-.163,-.180,-.226])(z);pth=np.c_[t*.172,y0-.026*(1-t*t)+.002,np.full(13,z)]
    c+=loft('painted',pth,rrect(.017,.080,.004),up=(0,-.14,1),end=.0005,atlas=FUR,name='back',dens=1.2,opt=dict(paint='#ead2ab',feet=0,brush=1.2,chips=1.25))
    # Pegs and screw heads where it is held.
    for s in(-1,1):
        for h in(.735,.770):c+=turn('painted',[(0,0),(.0045,0),(.0045,.0006),(.0035,.0012),(0,.0012)],10,atlas=FUR,name='peg',opt=dict(feet=0)).rot('x',pi/2).move(s*.180,-.2005-(h-.735)*.15-.012,h) if 0 else Set()
    return c
near=chair(0).rot('z',0).move(0,-.53,0)
far=chair(1).rot('z',pi-.33).move(-.04,.60,0)
# --- the cloth
def mat_(cx,cy,w,d,s):
    f=lambda U,V:np.stack([cx+(U-.5)*w+.0016*np.sin(V*19+s)*(np.abs(U-.5)>.49)+.0012*np.sin(V*7+s*2),cy+(V-.5)*d+.0016*np.sin(U*23+s)*(np.abs(V-.5)>.49)+.0014*np.sin(U*9+s),T+.0018+.0007*(1+np.sin(U*11+s)*np.sin(V*8+s*3))*smooth(np.maximum(np.abs(U-.5),np.abs(V-.5)),.42,.5)],2)
    m=sheet('weave',f,20,14,.003,(w,d),atlas=SET,name='mat',seed=40+s,opt=dict(pitch=.0036,wob=.55,fl=.10,a='#62756c',b='#50635b',fleck='#94937e'));g=np.random.default_rng(s);n=0
    per=[(np.array([cx-w/2+x,cy+q*d/2]),A(0,q)) for q in(-1,1) for x in np.arange(.004,w,.0062)]+[(np.array([cx+q*w/2,cy-d/2+x]),A(q,0)) for q in(-1,1) for x in np.arange(.004,d,.0062)]
    for p,o in per:
        # Whipped edge: a loop of yarn over the hem.
        t=A(-o[1],o[0]);l=g.uniform(.0024,.0042);sk=g.uniform(-.0022,.0022);h=T+.0020;w_=.0014
        q=[[*(p-o*.0055-t*w_),h+.0010],[*(p+o*l*.55-t*w_*1.1+t*sk*.5),h+.0008],[*(p+o*l+t*sk),h-.0002],[*(p+o*l*.55+t*w_*1.1+t*sk*.5),h+.0008],[*(p-o*.0055+t*w_),h+.0010]]
        m+=tube('plain',np.array(q),.00150,3,cap_=False,atlas=SET,name='fringe',dens=.55,seed=60,opt=dict(col='#87907c' if n%3 else '#66776f',rough=.95,dirt=.6));n+=1
    return m
laid=mat_(*P2(505,987),.480,.322,1)+mat_(*P2(504,564),.478,.242,2)
M0=T+.0034
# --- china
G=dict(base='#e6cfaa')
def plate(at,s):
    p=[(0,.0024),(.050,.0024),(.0525,0),(.057,0),(.0595,.0030),(.070,.0062),(.0895,.0160),(.0922,.0186),(.0925,.0200),(.0915,.0211),(.0890,.0205),(.0700,.0108),(.0640,.0086),(.0600,.0078),(.030,.0072),(0,.0072)]
    return turn('glaze',fillet(p,[0,.001,.001,.001,.002,.01,.002,.001,.001,.001,.003,.01,.006,.004,0,0],1),52,at,atlas=SET,name='plate',dens=1.1,opt=G)
def saucer(at):
    p=[(0,.0020),(.036,.0020),(.038,0),(.042,0),(.0440,.0024),(.060,.0085),(.0735,.0165),(.0750,.0182),(.0745,.0192),(.0728,.0190),(.058,.0122),(.044,.0072),(.031,.0060),(.0285,.0050),(0,.0050)]
    return turn('glaze',np.vstack([fillet(p[:6],[0,.0008,.0008,.0008,.0008,0],1)[:-1],spline(p[5:8],6),spline(p[8:11],8)[0:],p[11:]]),48,at,atlas=SET,name='saucer',opt=G)
def cup(at,a):
    o=[(0,.0042),(.0205,.0042),(.0218,0),(.0246,0),(.0252,.0050),(.0262,.0078),(.0325,.0150),(.0385,.0270),(.0415,.0420),(.0432,.0560),(.0440,.0660),(.0437,.0678),(.0424,.0680),(.0412,.0660)]
    i=[(.0402,.0560),(.0385,.0420),(.0355,.0280),(.0290,.0165),(.0180,.0108),(0,.0100)]
    q=np.vstack([fillet(o[:6],[0,.0008,.0008,.0008,.0008,0],1)[:-1],spline(o[5:11],11),o[11:13],spline([o[13],*i],15)])
    c=turn('glaze',q,44,atlas=SET,name='cup',dens=1.1,opt=G)
    # Its handle: out from under the lip, round, and back in low; thicker where it is luted on.
    h=spline([(.0415,0,.0555),(.0520,0,.0605),(.0640,0,.0590),(.0695,0,.0490),(.0660,0,.0365),(.0545,0,.0265),(.0385,0,.0225)],26);wd=curve([0,.12,.5,.9,1],[.0125,.0088,.0080,.0086,.0130]);th=curve([0,.12,.5,.9,1],[.0095,.0062,.0056,.0062,.0092])
    c+=luted(loft('glaze',h,lambda i,u:oval(th(u),wd(u),12),up=(0,1,0),end=0,caps=(0,0),atlas=SET,name='handle',opt=G),None,curve([0,.0050,.0078,.0150,.0270,.0420,.0560,.0660,.08],[.0246,.0252,.0262,.0325,.0385,.0415,.0432,.0440,.0442]),.007)
    c+=turn('tea',[(.0395,.0548),(.0402,.0556),(.0394,.0553),(.0375,.0550),(.020,.0550),(0,.0550)],40,atlas=SET,name='tea',dens=.8,out=(0,0,1))
    return c.rot('z',a).move(*at)
laid+=plate((*P2(431,1012),M0),0)+plate((*P2(585,560),M0),1)
s1=(*P2(606,918),M0);s2=(*P2(392,547),M0)
laid+=saucer(s1)+cup((s1[0]-.002,s1[1]+.004,M0+.0052),.05)+saucer(s2)+cup((s2[0],s2[1]+.004,M0+.0052),pi+.12)
# --- the egg
def egg(at):
    p=[(0,0),(.0205,0),(.0222,.0012),(.0222,.0030),(.0200,.0052),(.0120,.0110),(.0092,.0165),(.0100,.0205),(.0170,.0262),(.0240,.0350),(.0270,.0450),(.0275,.0530),(.0268,.0545),(.0252,.0538),(.0243,.0460),(.0210,.0370),(.0140,.0310),(0,.0290)]
    e=turn('glaze',np.vstack([fillet(p[:5],[0,.0008,.0008,.0008,0],1)[:-1],spline(p[4:12],18),p[12:13],spline(p[13:],8)]),36,atlas=SET,name='eggcup',opt=dict(base='#17307c',speck='#0a1540',specks=.8,body='#b7a58c',rough=.10,craze=.1))
    # Shell: an egg's outline up to where it was cracked off, a ragged white rim, and the yolk standing in it.
    n=48;t=np.arange(n)/n*2*pi;g=np.random.default_rng(8);H=.0575;R=.0222
    r_=lambda z:R*np.sqrt(np.clip(1-((z/H*2-1))**2,0,1))*(1.10-.22*z/H)
    jag=.0412+.0012*np.sin(t*2+1)+.0009*np.sin(t*5+2)+.0005*np.sin(t*11)+g.uniform(-.0004,.0004,n)-.0020*(np.abs((t-2.1))<.16)-.0014*(np.abs((t-4.4))<.11)
    zs=np.linspace(0,1,15)**1.25;rows=[np.c_[r_(np.maximum(.0002,z*jag))*np.cos(t),r_(np.maximum(.0002,z*jag))*np.sin(t),z*jag] for z in zs];rows[0][:,:2]=0
    e+=grid('shell',np.array(rows),True,out=rows_out(rows),kind='turn',atlas=SET,name='shell',dens=1.3).move(0,0,.0345)
    ri=r_(jag);w=[(ri,jag),(ri-.0005,jag+.0001),(ri-.0008,jag+.0004),(ri-.0022,jag+.0011+g.uniform(-.0002,.0003,n)),(ri-.0044,jag+.0002+g.uniform(-.0003,.0003,n)),(ri-.0062,jag*.5+.0180),(ri*.58,np.full(n,.0372)),(ri*.42,np.full(n,.0381)),(ri*.0,np.full(n,.0386))]
    rows=[np.c_[a*np.cos(t),a*np.sin(t),z] for a,z in w];e+=grid('eggwhite',np.array(rows[:6]),True,out=(0,0,1),kind='turn',atlas=SET,name='white',dens=1.4).move(0,0,.0345);e+=grid('yolk',np.array(rows[5:]),True,out=(0,0,1),kind='turn',atlas=SET,name='yolk',dens=1.4).move(0,0,.0345)
    return e.rot('z',.6).move(*at)
def rows_out(rows):
    q=np.array(rows);o=q-q.mean((0,1));return o
laid+=egg((*P2(354,905),M0))
# --- toast: half a slice, and what fell off it
def toast(at,a):
    n=26;t=np.linspace(0,pi,n);o=np.c_[.0600*np.cos(t)*(1+.02*np.sin(5*t)),.0560*np.sin(t)**.86*(1+.025*np.sin(3*t+1))];o=np.vstack([o,np.c_[np.linspace(-.057,.057,14),np.zeros(14)]]);o=o+np.random.default_rng(2).normal(0,.00025,o.shape)
    rows=[]
    for d,z in((.0018,0),(.0004,.0010),(0,.003),(0,.0100),(.0006,.0122),(.0022,.0134)):rows.append(np.c_[inset(o,d),np.full(len(o),z)])
    # The top rises a little to its crust.
    c=A(0,.022)
    for k,z in((.86,.0131),(.70,.0122),(.45,.0119),(.2,.0121),(0,.0122)):q=c+(rows[5][:,:2]-c)*k;rows.append(np.c_[q,z+.0006*noise3(np.c_[q,q[:,:1]*0],.02,3)])
    P=np.array(rows);P[:,:,2]+=.0010*noise3(P.reshape(-1,3)*[1,1,.2],.03,9).reshape(P.shape[:2])*smooth(P[:,:,2],.002,.012);P[:,:,:2]+=(.0015*noise3(P.reshape(-1,3),.013,12).reshape(P.shape[:2]))[...,None]*(P[:,:,2:]>.001);g=grid('toast',P,True,kind='turn',atlas=SET,name='toast',dens=1.5)+cap('toast',P[0],(0,0,-1),dens=.4,atlas=SET,name='toast')
    return g.rot('z',a).move(*at)
tp=P2(414,1008);laid+=toast((tp[0]+.012,tp[1]-.008,M0+.0074),pi/2+.55-.62+.55)
def crumbs(at,r,n,s,far=.05):
    g=np.random.default_rng(s);o=Set()
    for _ in range(n):
        a=g.random()*6.283;d=far*g.random()**.6;q=g.uniform(.0006,.0019)*(1 if g.random()<.85 else 1.6);b=ball('plain',(0,0,0),q,6,4,(1,g.uniform(.6,1),g.uniform(.5,.8)),atlas=SET,name='crumb',dens=.8,opt=dict(col=('#b9722f','#d6a45e','#94501d')[g.integers(3)],rough=.85,bump=.0002))
        for p in b:p.v=p.v*(1+.28*noise3(p.v,q*1.3,int(g.integers(99))))[:,None]
        o+=b.rot('z',a*3).move(at[0]+d*np.cos(a)*r[0],at[1]+d*np.sin(a)*r[1],at[2]+q*.42)
    return o
c1=P2(455,1030);laid+=crumbs((c1[0]+.006,c1[1],M0+.0074),(.62,.8),24,3,.046)+crumbs((*P2(583,560),M0+.0074),(1,1),22,4,.050)+crumbs((*P2(470,870),M0-.0002),(1,1),5,6,.05)
# --- spoons and a knife, along +x from the bowl's tip
def spoon(at,a,tilt=0.,L=.130):
    w=curve([0,.004,.014,.024,.034,.040,.046,.060,.095,.120,.128,.130],[.001,.0075,.0128,.0140,.0105,.0060,.0034,.0028,.0046,.0068,.0060,.0030]);d=curve([0,.006,.022,.036,.044,.130],[0,.0030,.0062,.0022,0,0]);z=curve([0,.010,.036,.046,.062,.090,.130],[.0055,.0046,.0052,.0085,.0125,.0100,.0052]);x=np.r_[np.linspace(0,.05,24),np.linspace(.054,L,20)]
    th=curve([0,.03,.046,.062,.130],[.0010,.0011,.0026,.0024,.0013]);s=np.linspace(-1,1,11);rows=[]
    for q in x:
        W_,D,H,t=float(w(q)),float(d(q)),float(z(q)),float(th(q));top=np.c_[np.full(11,q),W_*s,H-D*(1-s*s)];crown=0 if D>.0004 else .0007*(1-s*s);top[:,2]+=crown;bot=np.c_[np.full(9,q),W_*s[::-1][1:-1]*.93,H-D*(1-s[::-1][1:-1]**2)-t*(1-.35*s[::-1][1:-1]**2)];rows.append(np.vstack([top,bot]))
    P=np.array(rows);L_=np.stack([P[...,0],P[...,1],P[...,2]],2);g=grid('steel',P,True,loc=L_,atlas=SET,name='spoon',dens=1.1,opt=dict(rough=.22,tarnish=.5));return g.rot('y',tilt).rot('z',a).move(*at)
q0=P2(660,898);q1=P2(657,1012);laid+=spoon((q0[0]+.002,q0[1]+.004,M0+.0065),np.arctan2(q1[1]-q0[1],q1[0]-q0[0]),-.02)
q0=P2(338,588);laid+=spoon((q0[0],q0[1],M0+.0095),.045,-.02)
def knife(at,a):
    x=np.r_[np.linspace(0,.112,20),np.linspace(.1135,.120,5),np.linspace(.124,.190,12)];rows=[]
    lo=curve([0,.004,.012,.030,.100,.112,.118,.124,.150,.182,.190],[.0015,-.0045,-.0080,-.0092,-.0080,-.0060,-.0034,-.0040,-.0058,-.0062,-.0015]);hi=curve([0,.004,.012,.030,.100,.112,.118,.124,.150,.182,.190],[.0035,.0068,.0078,.0080,.0074,.0060,.0034,.0040,.0058,.0062,.0015]);th=curve([0,.09,.112,.118,.128,.160,.186,.190],[.0011,.0018,.0032,.0052,.0060,.0068,.0052,.0015]);t=np.arange(14)/14*2*pi
    for q in x:
        c=(lo(q)+hi(q))/2;h=(hi(q)-lo(q))/2;rows.append(np.c_[np.full(14,q),c+h*np.cos(t),th(q)/2*np.sign(np.sin(t))*np.abs(np.sin(t))**(1 if q>.118 else .7)])
    P=np.array(rows);return grid('steel',P,True,loc=P.copy(),atlas=SET,name='knife',opt=dict(rough=.20,tarnish=.35)).rot('z',a).move(*at)
# --- the pot
def pot(at,a):
    o=[(0,.0030),(.0330,.0030),(.0345,0),(.0385,0),(.0395,.0045),(.0400,.0070),(.0540,.0200),(.0635,.0400),(.0650,.0560),(.0600,.0760),(.0480,.0930),(.0400,.0990),(.0385,.1010),(.0392,.1040),(.0388,.1052),(.0368,.1052),(.0355,.1030),(.0352,.0960),(.0300,.0900)]
    p=turn('glaze',np.vstack([fillet(o[:6],[0,.001,.001,.001,.001,0],1)[:-1],spline(o[5:12],20),fillet(o[12:],[0,.0008,.0008,.0008,.001,.002,0],1)]),56,atlas=SET,name='pot',dens=1.05,opt=G)
    l=[(.0300,.1000),(.0338,.1003),(.0343,.1022),(.0335,.1050),(.0320,.1062),(.0290,.1120),(.0210,.1185),(.0110,.1218),(.0068,.1232),(.0062,.1250),(.0080,.1275),(.0098,.1310),(.0095,.1350),(.0065,.1385),(0,.1398)]
    p+=turn('glaze',np.vstack([l[:4],spline(l[4:9],10),spline(l[9:],10)]),36,atlas=SET,name='lid',dens=1.1,opt=G)
    s=spline([(-.050,0,.040),(-.066,0,.049),(-.080,0,.064),(-.089,0,.082),(-.0975,0,.0975),(-.1075,0,.1070)],24);r=curve([0,.12,.28,.6,.9,1],[.0285,.0222,.0165,.0112,.0095,.0102]);T_,S_,N_=frames(s,(0,1,0));t=np.arange(20)/20*2*pi;rows=[]
    for i in range(24):rows.append(s[i]+r(i/23)*(N_[i][None]*np.cos(t)[:,None]+S_[i][None]*np.sin(t)[:,None])*(1 if i else 1))
    tip=rows[-1]
    for k,b in((.90,.0012),(.78,.0010),(.70,-.002),(.66,-.012),(.60,-.028)):rows.append(s[-1]+(tip-s[-1])*k+T_[-1]*b)
    rows.append(np.tile(s[-1]-T_[-1]*.028,(20,1)));BR=curve([0,.0070,.0200,.0400,.0560,.0760,.0930,.0990,.16],[.0390,.0400,.0540,.0635,.0650,.0600,.0480,.0400,.0390]);p+=luted(grid('glaze',np.array(rows),True,atlas=SET,name='spout',opt=G),None,BR,.014)
    h=spline([(.052,0,.0880),(.070,0,.0985),(.090,0,.0985),(.1035,0,.0830),(.1030,0,.0610),(.0880,0,.0420),(.060,0,.0320)],30);wd=curve([0,.12,.5,.9,1],[.0200,.0125,.0112,.0125,.0205]);th=curve([0,.12,.5,.9,1],[.0150,.0090,.0080,.0090,.0150])
    p+=luted(loft('glaze',h,lambda i,u:oval(th(u),wd(u),14),up=(0,1,0),end=0,caps=(0,0),atlas=SET,name='pothandle',opt=G),None,BR,.012);return p.rot('z',a).move(*at)
laid+=pot((*P2(393,745),T),.02)
# --- butter
def dish(at):
    ov=lambda w,d,r,z:np.c_[rrect(w,d,r,5),np.full(24,z)];R=[(.094,.060,.010,0),(.098,.064,.012,.0008),(.104,.070,.013,.006),(.116,.081,.014,.0345),(.1195,.0845,.015,.0375),(.1200,.0850,.015,.0390),(.1188,.0838,.0145,.0400),(.1160,.0810,.014,.0398),(.1125,.0775,.013,.0380),(.1085,.0735,.012,.0300),(.1000,.0650,.011,.0095),(.0940,.0590,.009,.0068),(.060,.036,.008,.0062)]
    P=np.array([ov(*q) for q in R]);d=grid('glaze',P,True,kind='turn',atlas=SET,name='butterdish',opt=G)+cap('glaze',P[-1],(0,0,1),atlas=SET,name='butterdish',opt=G)+cap('glaze',P[0],(0,0,-1),atlas=SET,dens=.3,opt=G,name='butterdish')
    b=slab('butter',rrect(.060,.040,.004,3),0,.026,.003,.001,atlas=SET,name='butter',dens=1.2).bend(lambda P:P+np.c_[.0010*noise3(P,.03,4),.0010*noise3(P,.03,5),(.0016*noise3(P,.03,6)-.002*smooth(P[:,0],.0,.03))*smooth(P[:,2],.004,.024)])
    return (d+b.rot('z',.05).move(.004,-.004,.0062)).move(*at)
bd=(*P2(618,745),T);laid+=dish(bd);laid+=knife((P2(512,735)[0],P2(512,735)[1],T+.0432),-.012)
# --- the napkin, folded in four
def napkin(at,a):
    o=Set();w=.143;z=0;t=.0011
    for i,(dx,dy,r) in enumerate(((0,0,0),(.0032,-.0018,.012),(.0070,.0008,-.020),(.0095,-.0045,.014))):
        s=i
        def f(U,V,i=i,s=s):
            x=(U-.5)*w;y=(V-.5)*w;q=np.stack([x,y,x*0],2).reshape(-1,3);n=noise3(q,.055,s+20).reshape(U.shape);e=smooth(np.maximum(np.abs(U-.5),np.abs(V-.5)),.36,.5)
            # Two sides are folds and come down round; the other two lie open.
            lift=.0024*(3-i)+.0016*n*(1.3 if i==0 else .7)*(1-.4*e)+.0010*e*(1 if i==0 else 0)*np.sin(U*7+V*5)
            return np.stack([x,y,.0012+lift-(.0012*smooth(-U,-.06,0.)+.0012*smooth(V,.94,1.))*(3-i)*.6],2)
        o+=sheet('linen',f,18,18,t*1.5,(w,w),atlas=SET,name='napkin',dens=1.1 if i==0 else .45,opt=dict(hem=.009,size=[w,w],thread=.0007,vary=.028,col='#cdb795',wr=2.6,crease=1)).rot('z',r).move(dx,dy,0)
    # The folds themselves, rolled over from layer to layer.
    for k,(l0,l1) in enumerate(((0,1),(2,3))):
        zc=.0012+.0021*(3-(l0+l1)/2)-.0010;y=np.linspace(-w/2+.001,w/2-.001,14);c=np.c_[np.full(14,-w/2+.0004),y,zc+.0004*np.sin(y*90+k)]
        th=np.linspace(-pi/2,pi/2,7);rows=[np.c_[c[i][0]-.0020*np.cos(th),np.full(7,c[i][1]),c[i][2]+.0017*np.sin(th)] for i in range(14)];o+=grid('linen',np.array(rows),False,out=(-1,0,0),atlas=SET,name='napkinfold',dens=.8,opt=dict(thread=.0007,vary=.028,col='#cdb795'))
    return o.rot('z',a).move(*at)
laid+=napkin((*P2(613,1071),M0-.0004),-.02)
parts=(tab+near+far+laid)
# Into the game's frame: the bottom of the picture is +x.
parts.rot('z',pi/2)

def shell(c):
    from mats import fbm,noise,cells,st,hx,mix,full
    n=fbm(c.L,.009,131,3);d,w=cells(c.L,.0016,132);k=st(-d,-.30,-.12)*(w>.45);col=hx('#d9864f')*(1+.05*n-.10*k)[:,None];e=st(c.L[:,2],.005,.013)*0;return col.astype(np.float32),full(c,.55)+.05*n,full(c,0),(-.00004*k+.00001*noise(c.L,.0006,133)).astype(np.float32)
def eggwhite(c):
    from mats import fbm,st,hx,mix,full
    n=fbm(c.L,.004,134,3);return (hx('#f3ead9')*(1+.04*n-.12*(1-st(c.ao,.2,.8)))[:,None]).astype(np.float32),full(c,.32)+.06*n,full(c,0),.00012*n
def yolk(c):
    from mats import fbm,st,hx,mix,full
    n=fbm(c.L,.007,135,3);r=np.hypot(c.L[:,0],c.L[:,1]);return mix(hx('#f0920f')*np.ones((c.n,3),np.float32),hx('#f4b64c'),st(r+.0012*n,.0085,.0125))*(1+.05*n)[:,None],full(c,.12),full(c,0),.00030*n
def toast_(c):
    from mats import fbm,noise,cells,st,hx,mix,full
    n=fbm(c.L,.012,136,4);d,w=cells(c.L*np.array([1,1.25,1.1],np.float32)+.0010*np.stack([noise(c.L,.004,1),noise(c.L,.004,2),noise(c.L,.004,3)],1),.0050,137);r=.12+.42*w*w;hole=st(-d,-r,-r*.45)*(w>.25);d2,w2=cells(c.L,.0021,138);h2=st(-d2,-.34,-.12)*(w2>.3)
    L=c.L;R=np.hypot(L[:,0]/.060,L[:,1]/.056);side=np.abs(c.N[:,2])<.55;cut=side&(L[:,1]<.0025);cr=st(R,.80,.99)
    n3=fbm(c.L*np.array([1,.45,1],np.float32),.0075,140,4);col=mix(hx('#d79a4e')*np.ones((c.n,3),np.float32),hx('#8a4517'),np.clip(.38+.42*n+.42*n3+.75*cr,0,1));col=mix(col,hx('#e0b066'),np.clip(hole*.8*(w<.7),0,1)*(1-cr));col=col*(1-.30*hole*(w>.7)-.14*h2)[:,None]
    crumb=hx('#f3dfb0')*(1-.22*h2-.30*hole+.05*n)[:,None];rim=st(np.abs(L[:,2]-.0068)+.0012*n,.0036,.0066);crumb=mix(crumb,hx('#b8742f'),rim*.7);col=np.where(cut[:,None],crumb,np.where(side[:,None],hx('#8f4c1c')*(1+.22*n+.12*n3)[:,None],col));col=col*(1-.4*(1-st(c.ao,.1,.6)))[:,None]
    return col.astype(np.float32),full(c,.86),full(c,0),(-.0011*hole-.00035*h2+.00035*n).astype(np.float32)
def butter(c):
    from mats import fbm,st,hx,full
    n=fbm(c.L,.012,139,3);return (hx('#f5d684')*(1+.03*n-.10*(1-st(c.ao,.1,.6)))[:,None]).astype(np.float32),full(c,.33)+.08*n,full(c,0),(.00030*n+.00012*np.sin(c.L[:,1]/.0021+n)).astype(np.float32)
PAINT=dict(shell=shell,eggwhite=eggwhite,yolk=yolk,toast=toast_,butter=butter)
