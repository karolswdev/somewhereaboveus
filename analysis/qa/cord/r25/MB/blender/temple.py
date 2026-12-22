# The table the evening before a birthday. Laid out as concept/back.png: x right, y up the picture; its front is -y, the game's +z.
from kit import *
SIZE={0:2048,1:2048};EDGE=.004;QUALITY=87;REACH=.4
T=.740;P_=Set();g_=np.random.default_rng(12)
Q=lambda x,y:((x-1350)/696.,(1018-y)/696.)
# --- the table: laminate, a band of aluminium screwed round it, splayed beech legs
o=round_poly([(-.625,-.39),(.625,-.39),(.625,.39),(-.625,.39)],.040,7);per=np.r_[0,np.cumsum(np.linalg.norm(np.diff(o,axis=0),axis=1))];m=len(o)
P_+=slab('laminate',inset(o,.0020),T-.004,T,.0006,.0004,seg=1,dens2=.05,name='top')
P_+=slab('board',inset(o,.0030),T-.0245,T-.0045,.0005,.0010,seg=1,name='core',dens=.45)
R=np.array([np.c_[inset(o,a),np.full(m,T+z)] for a,z in((.0032,-.0262),(.0010,-.0262),(.0002,-.0255),(0,-.0245),(0,-.0012),(.0006,.0002),(.0016,.0005),(.0024,.0003),(.0027,-.0010))]);L=np.stack([np.broadcast_to(per,R.shape[:2]),R[...,2],0*R[...,2]],2)
P_+=grid('alu',R,True,loc=L,name='band',dens=1.35,out=R-A(0,0,T-.013))
AL=dict(tone='#a89f92',rough=.40,tarnish=.7)
def screw(x,y,n):
    z=unit(A(*n,0));X=A(0,0,1);X=X*np.cos(.7*x+3*y)+np.cross(z,X)*np.sin(.7*x+3*y);return lay(turn('screwhead',[(0,.0011),(.0028,.0010),(.0044,.0004),(.0048,-.0004)][::-1],14,name='screw',dens=1.8),((x,y,T-.0135),X,np.cross(z,X),z))
for s in(-1,1):
    for x in np.linspace(-.55,.55,9):P_+=screw(x+g_.normal()*.003,s*.390,(0,s))
    for y in np.linspace(-.29,.29,5):P_+=screw(s*.625,y,(s,0))
W=dict(light='#c47f3d',dark='#a3622b',ring=.0022,knots=.08,contrast=.38,ray=.35,pores=.25,far=[.08,.2],rough=.34,bare='#d3a468')
for sx in(-1,1):
    for sy in(-1,1):
        n=7;z=np.linspace(0,T-.0265,n);u=z/z[-1];p=np.c_[sx*(.600-.030*u**1)-sx*0,sy*(.362-.030*u),z]
        P_+=loft('varnished',p,lambda i,k:rrect(.030+.028*smooth(k,-.1,1.05),.030+.028*smooth(k,-.1,1.05),.0065,4),up=(0,1,0),end=.004,name='leg',opt=W)
for s in(-1,1):
    P_+=bar('varnished',(-.545,s*.335,T-.0265-.0275),(.545,s*.335,T-.0265-.0275),.020,.055,.003,end=.0005,name='apron',opt=dict(feet=0,**W))
    P_+=bar('varnished',(s*.573,-.306,T-.0265-.0275),(s*.573,.306,T-.0265-.0275),.020,.055,.003,end=.0005,name='apron',opt=dict(feet=0,**W))
# --- the cake on its plate
cx,cy=Q(1340,997);SET=Set();Z=T+.0003
pl=[(0,.0030),(.108,.0030),(.1105,0),(.1155,0),(.1180,.0034),(.140,.0082),(.1840,.0205),(.1885,.0226),(.1900,.0240),(.1893,.0252),(.1862,.0248),(.142,.0128),(.128,.0092),(.115,.0082),(.06,.0080),(0,.0080)]
CH=dict(base='#efe8dc',speck='#c9b79c',specks=.25,rough=.11,craze=.5,body='#cbbfae',chip=.5)
SET+=turn('plate',np.vstack([fillet(pl[:6],[0,.001,.001,.001,.002,0],1)[:-1],spline(pl[5:9],7),spline(pl[9:],14)]),72,name='plate',opt=dict(gold=.1868,**CH)).move(cx,cy,Z)
zc=Z+.0082;n=160;t=np.arange(n)/n*2*pi;C=np.c_[np.cos(t),np.sin(t)];rn=np.random.default_rng(3)
def wob(k,a,s):
    g=np.random.default_rng(s);return a*sum(g.normal()*np.sin(j*t+g.random()*6.28)/j**.5 for j in range(2,k))/2
def layer(z0,z1,r,s):
    h=z1-z0;pf=[(r-.010,0),(r-.004,.0012),(r+.0005,.006),(r+.0025,.018),(r+.0022,.034),(r-.0002,h-.007),(r-.005,h-.0014),(r-.012,h)];P=[]
    for q,z in pf:
        rr=q+wob(14,.0012,s)+.0009*noise3(np.c_[C*q,np.full(n,z)],.012,s);P.append(np.c_[C*rr[:,None],np.full(n,z0+z)])
    P.insert(0,np.c_[C*0,np.full(n,z0)]);P.append(np.c_[C*0,np.full(n,z1)]);return grid('sponge',np.array(P),True,kind='turn',cut=.45,name='sponge',dens=1.25)
SET+=layer(0,.0520,.1375,21).move(cx,cy,zc)+layer(.0585,.1105,.1365,22).move(cx,cy,zc)
b=wob(26,.0016,31)+.0022*np.abs(wob(40,1.,32));J=[]
for q,z in((-.03,.0500),(-.004,.0512),(-.0010,.0522),(.0012,.0548),(.0004,.0578),(-.004,.0592),(-.03,.0600)):J.append(np.c_[C*(.1360+q+(b if q>-.01 else 0))[:,None] if q>-.01 else C*(.1360+q),z-(.0030*np.clip(b/.004,0,1) if -.001<q<.0035 else 0)*np.ones(n)])
SET+=grid('jam',np.array(J),True,out=np.array(J)*A(1,1,0),name='jam',cut=.45,dens=1.3).move(cx,cy,zc)
n=330;t=np.arange(n)/n*2*pi;C=np.c_[np.cos(t),np.sin(t)]
# Icing: poured and pushed about with a knife, and let run.
dr=np.full(n,.0085)+np.abs(wob(9,.0060,41))+.0050*np.abs(np.sin(t*7.5+1.2*np.sin(t*3)))+.0030*np.sin(t*13+1)
for a,l,w in((.35,.040,.055),(1.15,.022,.05),(1.75,.034,.06),(2.45,.018,.07),(3.05,.043,.055),(3.75,.024,.06),(4.35,.057,.060),(4.78,.027,.05),(5.25,.046,.055),(5.85,.030,.06)):
    d=np.abs((t-a+pi)%(2*pi)-pi);w=w*(.78+.25*(l>.035));tg=l*np.clip(1-(d/w)**4.5,0,1)**.42+.010*np.exp(-(d/(w*1.35))**2);k_=.004;hh=np.clip(.5+.5*(tg-dr)/k_,0,1);dr=dr*(1-hh)+tg*hh+k_*hh*(1-hh)
wide=np.clip((dr-.010)/.03,0,1);top=.1105;I=[]
hs=lambda q:.0070+.0011*noise3(np.c_[q,q[:,:1]*0],.055,51)+.0012*np.sin(np.hypot(q[:,0]-.01,q[:,1])/.0135+1.4*np.arctan2(q[:,1],q[:,0]-.01))*np.exp(-(np.hypot(q[:,0],q[:,1])/.12)**6)
for q in(0,.012,.026,.042,.058,.074,.090,.104,.116,.126):P=C*q;I.append(np.c_[P,top+hs(P)])
e=.0072;re=.1385+wob(9,.0010,61)
for a in(20,42,64,84):k=np.radians(a);P=C*(re-.0095+(.0095+.0035)*np.sin(k))[:,None];I.append(np.c_[P,top+hs(P)*0+.0070-(.0095)*(1-np.cos(k))])
face=re+.0035
for v in(.12,.28,.46,.64,.80,.91,.98):
    # A run is thin at first and hangs full at its end.
    th=.0018*(1-wide)+wide*(.0008+.0048*smooth(v,.35,.80)*(1-smooth(v,.90,1.06)));P=C*(face-.0020+th)[:,None];I.append(np.c_[P,top-.0024-(dr)*v])
P=C*(face-.0052)[:,None];I.append(np.c_[P,top-.0024-dr*1.005]);P=C*(face-.012)[:,None];I.append(np.c_[P,top-.0024-dr*.96])
I=np.array(I);SET+=grid('icing',I,True,kind=None,uv=None,name='icing',cut=.45,dens=1.0,out=I-A(0,0,top-.05)).move(cx,cy,zc)
# --- candles, none of them lit
def candle(x,y,c,a,s,lean):
    r=.0050;h=.075;nz=30;m=18;th=np.arange(m)/m*2*pi;z=np.r_[np.linspace(0,h-.004,nz),h-.0022,h-.0008];rows=[];L=[]
    for q in z:
        k=r*(1-.62*max(0,(q-(h-.010))/.010)**1.6);w=1+.22*(np.abs(np.cos(1.5*(th-q/.0215*2*pi)))**.8-.5);rows.append(np.c_[k*w*np.cos(th),k*w*np.sin(th),np.full(m,q)]);L.append(np.c_[th*.005,np.full(m,q),w-1])
    c_=Set();S_=dict(col=c);g=grid('wax',np.array(rows),True,loc=np.array(L),name='candle',opt=S_)+cap('wax',rows[-1],(0,0,1),L[-1],name='candle',opt=S_);c_+=g
    j=np.random.default_rng(s);w=spline([(0,0,h-.002),(.0004,0,h+.003),(.0004+j.normal()*.0006,j.normal()*.0006,h+.0065),(j.normal()*.0018,j.normal()*.0018,h+.0100)],7);c_+=tube('plain',w,.00085,6,name='wick',opt=dict(col='#efe7d6',rough=.95,bump=.0002))
    # The little fluted cup it stands in.
    f=lambda P:np.concatenate([P[...,:2]*(1+.075*np.cos(np.arctan2(P[...,1],P[...,0])*12)*smooth(np.hypot(P[...,0],P[...,1]),.006,.0095))[...,None],P[...,2:]],-1)
    c_+=turn('wax',[(.0050,-.004),(.0066,-.002),(.0085,.0010),(.0108,.0045),(.0112,.0062),(.0100,.0068),(.0082,.0050),(.0062,.0030),(.0050,.0030)],36,warp=f,name='cup',opt=dict(col='#eee0c8',cup=1),dens=1.2)
    return c_.rot('x',lean[0]).rot('y',lean[1]).rot('z',a).move(x,y,zc+top+.0060+.0010)
for (x,y),c,a,s in(((1288,940),'#e8807f',.2,1),((1373,917),'#86b2d1',1.,2),((1417,983),'#bd92cb',2.,3),((1384,1053),'#f0a264',3.,4),((1283,1037),'#97c2a4',4.,5),((1340,989),'#efc840',5.,6)):
    X,Y=Q(x,y);j=np.random.default_rng(s);SET+=candle(X,Y,c,a,s,j.normal(0,.022,2))
# --- the matches: sleeve, tray a finger open, one lying on the lid
def matches(at,a):
    L_,W_,H_=.058,.039,.0165;q=Set();t=.0009
    o=rrect(W_,H_,.0016,2);i=rrect(W_-2*t,H_-2*t,.0010,2)[::-1];P=[];Lc=[]
    for sec,xs in((o,(-L_/2,L_/2)),(i,(L_/2,-L_/2))):
        for x in xs:P.append(np.c_[np.full(len(sec),x),sec if sec is o else sec[::-1]]);Lc.append(P[-1])
    P=np.array(P+[P[0]]);q+=grid('match',P[:2],True,loc=P[:2],out=P[:2]*A(0,1,1),name='sleeve',dens=2.2,opt=dict(part=0));q+=grid('match',P[2:4],True,loc=P[2:4],out=-P[2:4]*A(0,1,1),name='sleeve',opt=dict(part=1))
    for x,k in((-1,0),(1,1)):q+=grid('match',np.array([P[0] if k==0 else P[1],P[3] if k==0 else P[2]]),True,out=A(x,0,0)*np.ones((2,len(o),3)),name='sleeve',opt=dict(part=1))
    s=.020;w,h=W_-2.6*t,H_-2.6*t;tr=Set()
    tr+=slab('match',[(-.028,-w/2),(.028,-w/2),(.028,w/2),(-.028,w/2)],-h/2,-h/2+.0009,.0002,seg=1,name='tray',opt=dict(part=1))
    for y in(-1,1):tr+=bar('match',(-.028,y*(w/2-.0005),0),(.028,y*(w/2-.0005),0),.0009,h,.0002,name='tray',opt=dict(part=1))
    tr+=bar('match',(.0276,-w/2+.001,0),(.0276,w/2-.001,0),.0009,h,.0002,name='tray',opt=dict(part=1))
    r=np.random.default_rng(6)
    for l in(2,):
        for k in range(9):
            y=(k-4)*.0036+r.normal()*.0003;z=-h/2+.0030+l*.0031;x=.0275-.0035-r.random()*.0008;tr+=stick((x-.044,y,z),(x-.0015,y+r.normal()*.0004,z),l==2)
    q+=tr.move(s,0,0);q+=stick((-.021,-.004,H_/2+.0012),(.022,.0062,H_/2+.0012),True)
    return q.rot('z',a).move(at[0],at[1],at[2]+H_/2)
def stick(a,b,near):
    d=unit(A(*b)-A(*a));k=bar('match',a,b,.0021,.0021,.0002,end=.0001,name='splint',opt=dict(part=2),dens=1. if near else .4);h=ball('match',(0,0,0),.00175,8 if near else 6,6 if near else 4,(1.55,1,1),name='head',opt=dict(part=3)).rot('z',np.arctan2(d[1],d[0])).move(*(A(*b)));return k+h
SET+=matches((*Q(1196,1163),Z),-.02)
# --- two plates for the first two slices, and their forks
sp=[(0,.0024),(.054,.0024),(.0560,0),(.0600,0),(.0620,.0030),(.072,.0066),(.0915,.0172),(.0942,.0190),(.0950,.0202),(.0945,.0212),(.0920,.0207),(.0735,.0108),(.066,.0086),(.060,.0078),(.030,.0074),(0,.0074)]
sp=np.vstack([fillet(sp[:6],[0,.001,.001,.001,.002,0],1)[:-1],spline(sp[5:9],6),spline(sp[9:],11)]);px,py=Q(1100,1027)
SET+=turn('plate',sp,56,name='sideplate',opt=CH).move(px-.004,py-.003,Z)+turn('plate',sp,56,name='sideplate',opt=CH).rot('z',1.).move(px+.003,py+.002,Z+.0098)
def fork(at,a,s):
    # Outline from the end of the handle to the four tines, then bent.
    h=[(0,.004),(.004,.0085),(.012,.0100),(.030,.0092),(.075,.0052),(.105,.0036),(.122,.0040),(.134,.0080),(.143,.0112),(.152,.0122)];tn=[]
    ys=[.0122,.0041,-.0041,-.0122];c=[.0094,.0032,-.0032,-.0094]
    for i,k in enumerate(c):
        w0,w1=.0021,.0011;tn+=[(.160,k+w0),(.185,k+w0*.9),(.200,k+w1),(.2045,k+.0004),(.2045,k-.0004),(.200,k-w1),(.185,k-w0*.9),(.160,k-w0)]
        if i<3:tn+=[(.1565,k-.0026),(.1565,c[i+1]+.0026)] if 1 else []
    up=[(x,y) for x,y in h];lo=[(x,-y) for x,y in h[::-1]];o=np.array(up+tn+lo)[::-1];o=np.vstack([np.linspace(o[i],o[(i+1)%len(o)],max(1,int(np.ceil(np.linalg.norm(o[(i+1)%len(o)]-o[i])/.012))),endpoint=False) for i in range(len(o))])
    zz=curve([0,.03,.08,.115,.140,.165,.190,.2045],[-.0010,.0012,.0030,-.0010,-.0085,-.0125,-.0095,-.0045]);G=[]
    # In strips across, so that it bends: each lengthwise band its own grid.
    e=stations(o,zz);return e.rot('z',a).move(*at)
def stations(o,zz):
    """The fork as five lofts: the handle to the neck of the tines, and each tine."""
    w=curve([0,.0022,.012,.030,.075,.105,.122,.134,.143,.152,.1575],[.0040,.0075,.0100,.0092,.0052,.0036,.0040,.0080,.0112,.0122,.0120]);K=dict(tone='#aaa49b',rough=.24,tarnish=.55);g=Set()
    x=np.r_[np.linspace(0,.012,5),np.linspace(.018,.12,14),np.linspace(.126,.1575,9)];s=np.linspace(-1,1,9);rows=[]
    for q in x:
        W_=float(w(q));H=float(zz(q));t=.0024-.0008*smooth(q,.12,.155);cr=.0012*(1-s*s)*(1-smooth(q,.11,.135))-.0020*(1-s*s)*smooth(q,.128,.150);top=np.c_[np.full(9,q),W_*s,H+cr];b=np.c_[np.full(7,q),W_*s[::-1][1:-1]*.94,H+cr[::-1][1:-1]-t];rows.append(np.vstack([top,b]))
    P=np.array(rows);g+=grid('steel',P,True,loc=P.copy(),name='fork',opt=K,dens=1.2)+cap('steel',P[-1],(1,0,0),name='fork',opt=K)+cap('steel',P[0],(-1,0,0),name='fork',opt=K)
    for c in(.0093,.0031,-.0031,-.0093):
        x=np.r_[np.linspace(.1545,.2000,9),.2030,.2046];p=np.c_[x,np.full(len(x),c),zz(x)-.0013-.0011*(1-(c/.0122)**2)];wd=curve([.154,.160,.19,.200,.2046],[.0052,.0040,.0034,.0025,.0010]);g+=loft('steel',p,lambda i,u:oval(float(wd(x[i])),.0021 if x[i]<.2 else .0014,8),up=(0,0,1),end=0,name='tine',opt=K,dens=1.2)
    return g
fz=Z+.0098+.0080
for i,(x0,y0,x1,y1) in enumerate(((1077,1112,1098,966),(1100,1118,1120,970))):
    a,b=A(*Q(x0,y0)),A(*Q(x1,y1));d=b-a;SET+=fork((*a,fz+.0148),np.arctan2(d[1],d[0]),i).rot('x',0)
# --- the knife: a wood handle pinned through, and a long blunt blade
def knife(at,a):
    x=np.r_[np.linspace(.145,.360,18),np.linspace(.364,.380,7)];lo=curve([.145,.150,.30,.355,.372,.380],[-.0150,-.0170,-.0178,-.0160,-.0090,.0]);hi=curve([.145,.150,.30,.355,.372,.380],[.0150,.0165,.0165,.0155,.0095,.001]);S_=dict(tone='#aea79f',rough=.22,tarnish=.3,scratch=1.5);rows=[]
    for q in x:l,h=float(lo(q)),float(hi(q));rows.append(np.array([(q,l,-.00015),(q,l+.012*(h-l)/.034,-.0009),(q,h-.0008,-.0011),(q,h,-.0006),(q,h,.0006),(q,h-.0008,.0011),(q,l+.012*(h-l)/.034,.0009),(q,l,.00015)]))
    g=grid('steel',np.array(rows),True,loc=np.array(rows),name='blade',opt=S_,dens=1.2)
    out=spline([(.003,-.0135),(.0,-.004),(.0005,.006),(.006,.0145),(.030,.0150),(.075,.0132),(.115,.0138),(.146,.0150)],22);lo_=spline([(.146,-.0150),(.120,-.0128),(.085,-.0142),(.045,-.0125),(.015,-.0160),(.003,-.0135)],20);o=np.vstack([out,lo_[:-1]])
    for s in(-1,1):g+=slab('varnished',o,0,.0075,.0042,.0002,seg=3,name='scale',dens=1.3,opt=dict(light='#6d3d22',dark='#3d1e10',ring=.0016,knots=0,contrast=.6,pores=1.,feet=0,rough=.36,bare='#8a5a38')).bend(lambda P,s=s:P*A(1,1,s)) if 0 else (slab('varnished',o,.0009,.0084,.0042,.0002,seg=3,name='scale',dens=1.3,opt=dict(light='#6d3d22',dark='#3d1e10',ring=.0016,knots=0,contrast=.6,pores=1.,feet=0,rough=.36,bare='#8a5a38')) if s>0 else slab('varnished',o*A(1,-1),.0009,.0084,.0042,.0002,seg=3,name='scale',opt=dict(light='#6d3d22',dark='#3d1e10',ring=.0016,knots=0,contrast=.6,feet=0,rough=.36)).rot('x',pi))
    g+=slab('steel',inset(o if np.sum(o[:,0]*np.roll(o[:,1],-1)-o[:,1]*np.roll(o[:,0],-1))>0 else o[::-1],.0001),-.0010,.0010,.0002,seg=1,name='tang',opt=S_)
    for x_ in(.045,.108):g+=turn('steel',[(0,.0088),(.0038,.0088),(.0045,.0083),(.0045,.006)][::-1],14,name='rivet',opt=dict(tone='#b5aea4',rough=.35)).move(x_,0,0)
    return g.rot('z',a).move(at[0],at[1],at[2]+.0084)
k0,k1=Q(1541,1150),Q(1534,866);SET+=knife((*k0,Z),np.arctan2(k1[1]-k0[1],k1[0]-k0[0]))
SET.set(atlas=1);parts=P_+SET
import colours
def laminate(c):
    from mats import fbm,noise,cells,st,hx,mix,full
    q=c.L*np.array([1,1,0],np.float32);n=fbm(q,.10,501,3);a=fbm(q,.0040,502,4);b=fbm(q,.016,503,3);col=hx('#dac5a3')*(1+.02*n)[:,None];col=mix(col,hx('#cdb08a'),.26*st(a+.4*b,.35,1.6));col=mix(col,hx('#eee3d2'),.40*st(-a+.3*b,.5,1.6))
    sc=st(np.abs(noise(q@np.array([[.96,.28,0],[-.28,.96,0],[0,0,1]],np.float32),(.10,max(c.px*.8,.0005),.05),504)),2.4,3.);k=st(np.abs(noise(q@np.array([[.5,.86,0],[-.86,.5,0],[0,0,1]],np.float32),(.03,max(c.px*.8,.0005),.05),505)),2.5,3.)*np.exp(-((q[:,1]+.25)/.14)**2);col=col*(1-.10*sc-.22*k)[:,None];cav=1-st(c.ao,.15,.8);col=col*(1-.22*cav)[:,None]
    return col.astype(np.float32),np.clip(full(c,.36)+.05*n+.10*sc,.2,.8),full(c,0),(-.00003*sc-.00006*k).astype(np.float32)
def alu(c):
    from mats import steel,fbm,noise,cells,st,hx,mix
    col,r,m,h=steel(c,'#c6c1b8',.36,.8,.30);f=noise(c.L,(.05,max(c.px,.0006),1),511);n=fbm(c.P,.05,512,3);d,w=cells(c.P,.012,513);dn=st(-d,-(.10+.16*w),-.04)*(w>.80);col=col*(1+.05*f-.05*n-.16*dn)[:,None];return col.astype(np.float32),np.clip(r+.05*f,.12,.8),m,h+.000012*f-.0003*dn
def screwhead(c):
    from mats import fbm,st,hx,full
    s=st(-np.abs(c.L[:,1]),-.0009,-.0005)*(np.abs(c.L[:,0])<.0043);n=fbm(c.L,.003,521,2);return (hx('#9a8b76')*(1+.10*n-.72*s)[:,None]).astype(np.float32),full(c,.42)+.06*n,full(c,.85)*(1-s),(-.0007*s).astype(np.float32)
def plate_(c,gold=0,**k):
    from mats import glaze,st,hx,mix,fbm,noise
    col,r,m,h=glaze(c,**k);R=np.hypot(c.L[:,0],c.L[:,1]);n=fbm(c.L,.02,531,3)
    if gold:
        g=st(-np.abs(R-gold),-.0016,-.0009)*st(n,-1.9,-1.1)*(c.N[:,2]>-.2);col=mix(col,hx('#b98a3e'),g);m=g*.9;r=r+.14*g
    # Knives have been over it.
    sc=st(np.abs(noise(c.L@np.array([[.7,.71,0],[-.71,.7,0],[0,0,1]],np.float32),(.02,c.px,.1),532)),2.3,2.9)*(R<.07)*(c.N[:,2]>.5);return (col*(1-.10*sc)[:,None]).astype(np.float32),np.clip(r+.08*sc,.05,.9),m,h
def sponge(c):
    from mats import fbm,noise,cells,st,hx,mix,full
    n=fbm(c.L,.018,541,4);w0=c.L+.0010*np.stack([noise(c.L,.004,1),noise(c.L,.004,2),noise(c.L,.004,3)],1);d,w=cells(w0,.0038,542);hl=st(-d,-(.14+.36*w*w),-(.05+.16*w*w))*(w>.2);d2,w2=cells(w0,.0020,543);h2=st(-d2,-.36,-.10)*(w2>.35);z=(c.L[:,2]%.0585)/.052;crust=np.clip(st(np.abs(z-.5),.34,.50)+.3*n,0,1)
    col=mix(hx('#e8a944')*np.ones((c.n,3),np.float32),hx('#c67a2b'),np.clip(.14+.18*n+.62*crust,0,1));col=col*((1-.17*hl-.10*h2)*(1+.06*noise(c.L,.0016,544)))[:,None];col=col*(1-.40*(1-st(c.ao,.08,.6)))[:,None];return col.astype(np.float32),full(c,.90),full(c,0),(-.0009*hl-.0005*h2+.0002*noise(c.L,.0014,545)+.0004*n).astype(np.float32)
def jam(c):
    from mats import fbm,noise,cells,st,hx,mix,full
    n=fbm(c.L,.010,551,4);d,w=cells(c.L,.0034,552);s=st(-d,-.22,-.08)*(w>.6);col=mix(hx('#7c1512')*np.ones((c.n,3),np.float32),hx('#b02a1c'),st(n,-.4,1.4));col=mix(col,hx('#d98a4c'),.35*s);return col.astype(np.float32),full(c,.12)+.08*st(n,.5,1.5),full(c,0),(.0007*n+.0003*s).astype(np.float32)
def icing(c):
    from mats import fbm,noise,st,hx,mix,full
    q=c.L.copy();R=np.hypot(q[:,0],q[:,1]);a=np.arctan2(q[:,1],q[:,0]);n=fbm(q,.05,561,3);up=(c.N[:,2]>.6)
    # Strokes of the knife: ridges where it was lifted and set down again.
    w1=noise(q,(.045,.045,1),566);w2=noise(q,(.045,.045,1),567);sx=(q[:,0]+.030*w1+.35*q[:,1]*w2)/.030+.3*n;sy=(q[:,1]*.9-q[:,0]*.35+.030*w2)/.026;k=np.maximum(st(np.abs((sx%1)-.5)*2,.35,1.)**2*st(w1,-.4,.6),st(np.abs((sy%1)-.5)*2,.35,1.)**2*st(-w1,-.2,.8))*up;f=noise(np.stack([q[:,0]+.02*w1,q[:,1]+.02*w2,0*R],1).astype(np.float32),(.022,.0016,1),564)*up
    col=hx('#f2e2c6')*(1+.018*n+.03*k)[:,None];thin=st(-n-.2*noise(q,.01,565),.5,1.7)*(~up);col=mix(col,hx('#e6cfa2'),.35*thin);col=col*(1-.30*(1-st(c.ao,.06,.6)))[:,None]*np.array([1,.99,.97],np.float32);return col.astype(np.float32),np.clip(full(c,.27)+.05*n+.05*f*up,.12,.6),full(c,0),(.0013*k+.00012*f+.0004*n).astype(np.float32)
def wax(c,col='#e8807f',cup=0):
    from mats import fbm,noise,st,hx,mix,full
    n=fbm(c.P,.006,571,3);k=hx(col)*(1+.05*n)[:,None]
    if not cup:k=k*(1+1.7*np.clip(c.L[:,2],-.08,.08))[:,None];k=mix(k,np.minimum(hx(col)*1.12+.05,1)*np.ones((c.n,3),np.float32),.5*st(c.L[:,1],.066,.074))
    k=k*(1-.16*(1-st(c.ao,.05,.6)))[:,None];return np.clip(k,0,1).astype(np.float32),full(c,.34)+.05*n,full(c,0),(.00008*n).astype(np.float32)
def match(c,part=0):
    from mats import fbm,noise,cells,st,hx,mix,full
    n=fbm(c.P,.006,581,3);f=noise(c.L,(.004,.0006,.0006),582);o=np.ones((c.n,3),np.float32)
    if part==0:
        x,y,z=c.L.T;top=np.abs(c.N[:,2])>.7;col=hx('#a83a2c')*(1+.07*n)[:,None];r=np.hypot(x,y);b=st(-np.abs(np.maximum(np.abs(x)/.0262,np.abs(y)/.0168)-1),-.035,-.015)*top;col=mix(col,hx('#e6cfa4'),.9*b);ds=st(-r,-.0112,-.0107)*top;col=mix(col,hx('#e6cfa4')*o,.95*ds)
        # A sun, and nothing said.
        a=np.arctan2(y,x);ray=st(np.cos(a*12),.1,.5)*(r>.0055)*(r<.0092)*top;col=mix(col,hx('#a83a2c')*o,.9*np.maximum(ray,st(-r,-.0045,-.0040)*top));sd=(np.abs(c.N[:,1])>.7);sg=noise(c.L,.0005,583);col=np.where(sd[:,None],hx('#4e2a24')*(1+.18*sg)[:,None],col);e=st(c.edge+.12*n,.10,.45);col=mix(col,hx('#c9ae86')*o,.55*e);return col.astype(np.float32),np.where(sd,.9,.55).astype(np.float32),full(c,0),(np.where(sd,.00012*sg,.00002*f)).astype(np.float32)
    if part==1:return (hx('#c39c68')*(1+.07*n+.05*f)[:,None]*(1-.55*(1-st(c.ao,.05,.6)))[:,None]).astype(np.float32),full(c,.88),full(c,0),(.00004*f).astype(np.float32)
    if part==2:return (hx('#e2bd84')*(1+.06*n+.08*f)[:,None]*(1-.45*(1-st(c.ao,.05,.6)))[:,None]).astype(np.float32),full(c,.8),full(c,0),(.00004*f).astype(np.float32)
    return (hx('#a8392a')*(1+.10*n)[:,None]*(1-.4*(1-st(c.ao,.05,.6)))[:,None]).astype(np.float32),full(c,.82),full(c,0),(.00015*n).astype(np.float32)
def board(c):
    from mats import fbm,noise,hx,full
    n=fbm(c.L,.05,591,3);g=noise(c.L,.0022,592);return (hx('#a5835a')*(1+.06*n+.10*g)[:,None]).astype(np.float32),full(c,.9),full(c,0),(.0001*g).astype(np.float32)
PAINT=dict(laminate=laminate,alu=alu,screwhead=screwhead,plate=plate_,sponge=sponge,jam=jam,icing=icing,wax=wax,match=match,board=board)
