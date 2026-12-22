# A single bed as it was left, and the table and lamp by its head; after curtain/concept. The lamp is a shaded one: the jointed one is the tall one's.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from paint import *
from mathutils.noise import noise as N3
start();ZZ=(0,0,1)
nz=lambda x,y,z=0.:N3(Vector((x,y,z)))
E_=dict(mottle=.05,mscale=5,dirt=('#8a7350',.38,.018),bump=[(34,.0004,(1,1,.4)),(260,.00006)])
def yellowed(s,d):
    g=s.ramp(s.noise(2.6,detail=6,rough=.6),.50,.78);d['col']=s.mix(s.m('MULTIPLY',g,.30),d['col'],lin('#b99a6b'))
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);f=s.m('MULTIPLY',s.ramp(p.outputs[2],.0,.30,1,0),s.ramp(s.noise(24,detail=8,rough=.7),.50,.66));d['col']=s.mix(s.m('MULTIPLY',f,.5),d['col'],lin('#7a6040'))
surface('cream','#e3cfa6',rough=.34,chips=('#a17b50',1.45,.009),hook=yellowed,**E_)
W_=dict(tex='walnut_veneer',size=1.0,turn=True,keep=.6,k=1.6,rtex=.5,mottle=.12,mscale=6,grain=('#2c150c',.8),dirt=('#1c0d07',.8,.02))
surface('walnut','#6a3a20',rough=.36,edge=('#a3673c',.85,.004,.5,0),scratch=('#a06c45',.35),dust=('#a3927c',.07),**W_)
surface('brass','#a9824a',rough=.27,metal=1.,mottle=.2,mscale=40,dirt=('#3a2712',.9,.010),scratch=('#6f5226',.4))
def glaze(s,d):
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);r=s.noise(9,detail=4,stretch=(1,1,.25));d['col']=s.mix(s.ramp(r,.45,.7),d['col'],lin('#4d1f0a'));d['col']=s.mix(s.ramp(s.noise(5,detail=3,stretch=(1,1,.3)),.55,.72),d['col'],lin('#b5692f'))
surface('ceramic','#84431b',rough=.11,mottle=.10,mscale=14,hook=glaze,bump=[(26,.00025)])
def folds(s,d):
    f=s.ramp(s.noise(3,detail=4),.4,.7);d['col']=s.mix(s.m('MULTIPLY',f,.22),d['col'],lin('#c4a878'))
surface('shade','#ecdcc0',tex='rough_linen',size=.22,keep=.1,k=.6,rough=.9,nor=.8,mottle=.04,dirt=('#9b8258',.55,.012),hook=folds)
surface('binding','#d9c29a',tex='rough_linen',size=.2,keep=.1,rough=.85,mottle=.05)
def tick():
    n=880;x=(np.arange(n)+.5)/n*.088;y,xx=np.mgrid[0:n,0:n];s=(x%.022);a=np.where((s>.0105)[None,:,None],rgb('#6f8397'),rgb('#d4c3a8'));tw=.5+.5*np.sin((xx+y*1.)*2*pi/8);fine=((s>.0125)&(s<.0135))[None,:,None];a=np.where(fine,rgb('#d4c3a8'),a);h=np.broadcast_to(tw,(n,n));return np.broadcast_to(a,(n,n,3))*(.86+.18*h)[...,None],h
a,h=tick();tk=drawn('ticking',a,h,depth=.00012,size=.088,rough=.88)
surface('ticking',tk,tex='ticking',size=.088,keep=1.,rough=.88,nor=1.,mottle=.06,mscale=5,dirt=('#6d5e48',.4,.04))
surface('cotton','#e6e1d8',tex='rough_linen',size=.42,keep=.1,k=.5,rough=.93,nor=.7,mottle=.03,mscale=4,dirt=('#9a8d78',.38,.05),bump=[(9,.0030),(24,.0012),(70,.0003)])
def fulled(s,d):
    f=s.noise(520,detail=3,rough=.7);d['col']=s.scale(d['col'],s.ramp(f,.25,.75,.62,1.45));d['height']=s.m('ADD',d['height'],s.m('MULTIPLY',f,.0016));g=s.ramp(s.noise(7,detail=6,rough=.65),.48,.74);d['col']=s.mix(s.m('MULTIPLY',g,.16),d['col'],lin('#34405f'));pass
surface('blanket','#1c2540',rough=.97,mottle=.10,mscale=8,bump=[(40,.0008)],hook=fulled)
def hemst(s,d):
    fulled(s,d);stitched((.018,.021),.0055,'#43527c',.0014,depth=.0004)(s,d)
surface('hem','#1c2540',rough=.97,mottle=.10,mscale=8,bump=[(40,.0008)],hook=hemst)
surface('dark','#15100c',rough=.9)
# ------------------------------------------------------------------ the bedstead
atlas('a');node('bed')
def ball_post(x,z,top_,name):
    """Square stock, a turned foot, a turned neck and a ball."""
    y1=top_-.110
    lathe('cream',[(0,0),(.0165,0),(.0190,.0025),(.0190,.0150),(.0165,.0185),(.0150,.0230),(.0162,.0300),(.0215,.0700),(.0265,.1100),(.0285,.1300),(.0270,.1430),(.0235,.1490),(.0235,.1530),(.0300,.1570),(.0315,.1620),(.0300,.1680),(0,.1680)],28,(x,0,z),sharp=32)
    box('cream',(x,(.166+y1)/2,z),(.066,y1-.166,.066),.0035,3,grain=1)
    a=np.linspace(-1.05,pi/2,18);y=y1
    lathe('cream',[(.0330,y-.001),(.0340,y+.0010),(.0340,y+.0050),(.0322,y+.0070),(.0240,y+.0085),(.0205,y+.0125),(.0215,y+.0170),(.0275,y+.0205),(.0292,y+.0250),(.0275,y+.0295),(.0205,y+.0325),(.0175,y+.0365),(.0180,y+.0410)]+[(.0335*math.cos(t)*(1. if t>-.9 else .9),y+.0410+.0335*(math.sin(t)+math.sin(1.05))) for t in a],36,(x,0,z),sharp=35)
def board(z,bot,top0,rise,rail_b):
    """An end of the bed: bowed rail over a sunk panel."""
    w=.848;X=np.linspace(-w/2-.004,w/2+.004,31);T_=lambda x:top0+rise*(1-(2*x/w)**2);U_=lambda x:T_(x)-.060-.028*(1-(2*x/w)**2)
    o=np.vstack([np.c_[X,U_(X)],np.c_[X[::-1],T_(X[::-1])]]);prism('cream',o,.032,.0035,2,at=(0,0,z))
    sweep('cream',rnd([[-.0195,-.0065],[.0195,-.0065],[.0195,.0065],[-.0195,.0065]],.0060,4),np.c_[X[1:-1],T_(X[1:-1])-.0015,np.full(29,z)],ZZ,sharp=50)
    box('cream',(0,bot+.0375,z),(w+.008,.075,.032),.003,2,grain=0)
    for s in(-1,1):box('cream',(s*(w/2-.010),(bot+top0)/2,z),(.026,top0-bot-.03,.032),.0025,2,grain=1)
    o=np.vstack([[[-w/2,bot+.06],[w/2,bot+.06]],np.c_[X[::-1],U_(X[::-1])+.01]]);prism('cream',o,.0145,0,1,at=(0,0,z),dens=.8)
    # the small moulding round the panel, both faces
    lo=bot+.075;x0=w/2-.023;X2=np.linspace(-x0,x0,21)
    ring_=np.vstack([[[-x0,lo],[x0,lo]],np.c_[X2[::-1],U_(X2[::-1])]])
    for s in(-1,1):sweep('cream',[(0,-.0055),(.0045,-.0050),(.0062,-.0015),(.0062,.0010),(.0,.0010)],np.c_[ring_,np.full(len(ring_),z+s*.0072)],(0,0,s),closed=True,sharp=40,flip=False)
for x in(-.457,.457):ball_post(x,-.967,1.150,'h');ball_post(x,.967,.710,'f')
board(-.967,.170,.985,.075,.9);board(.967,.170,.555,.070,.5)
for s in(-1,1):box('cream',(s*.467,.240,0),(.026,.125,1.872),.004,3,grain=2)
for i in range(12):box('dark',(0,.290,-.86+i*.156),(.90,.018,.085),.002,1,dens=.08)
# ------------------------------------------------------------------ mattress and pillow
def tuft(v,u):
    x,y,z=v.T;w=v.copy();up_=smooth(y,.05,.13);w[:,1]+=up_*(-.012*np.exp(-((x-.02)/.24)**2-((z+.05)/.55)**2)+.004*np.sin(x*9)*np.sin(z*5));return w
cushion('ticking',(0,.4400,0),(.900,.270,1.860),.040,(10,2,22),4,tuft,grain=2,dens=.8)
for y in(.570,.310):
    q=rnd([[-.4425,-.9225],[.4425,-.9225],[.4425,.9225],[-.4425,.9225]],.036,6);tube('ticking',np.c_[q[:,0]*.996,np.full(len(q),y-.0125 if y>.4 else y+.0100),q[:,1]*.997],.0052,8,closed=True,dens=.5 if y<.4 else 1)
cr=lambda x,z:sum(a*math.exp(-abs(((x-px)*math.cos(t)+(z-pz)*math.sin(t))/w)**1.6)*math.exp(-(((x-px)*math.sin(t)-(z-pz)*math.cos(t))/l)**2) for px,pz,t,w,l,a in CR)
g=np.random.default_rng(12);CR=[(g.uniform(-.34,.34),g.uniform(-.19,.19),g.uniform(-1.4,1.4),g.uniform(.010,.026),g.uniform(.05,.14),g.uniform(-.0135,.0100)) for _ in range(46)]
nu,nv=64,44;top=np.zeros((nu,nv,3));bot=top.copy()
for i,u in enumerate(np.sin(np.linspace(-pi/2,pi/2,nu))):
    for j,v in enumerate(np.sin(np.linspace(-pi/2,pi/2,nv))):
        ex=1-.045*(1-v**2)**1.0*(abs(u)**3);ez=1-.075*(1-u**2)*(abs(v)**3);x=.365*u*ex;z=.225*v*ez
        r=max(0,(1-abs(u)**3.2)*(1-abs(v)**2.8));h=.092*r**.46;dent=.034*math.exp(-((x+.03)/.13)**2-((z+.01)/.10)**2)
        k=cr(x,z)*min(1,r*5)+.006*nz(x*9,z*9,2)*min(1,r*4);top[i,j]=[x,h-dent*r+k,z];bot[i,j]=[x,-.030*min(1,r*2.2)**.5+.002*nz(x*8,z*8,7),z]
with Group() as pl:
    uvp=np.stack(np.meshgrid(np.linspace(0,.73,nu),np.linspace(0,.45,nv),indexing='ij'),-1)
    p=grid('cotton',top,uv=uvp,sharp=180,flip=True,dens=1.7);q=grid('cotton',bot,uv=uvp,sharp=180,dens=.35)
    if vnorm(p)[:,1].mean()<0:p.flip()
    if vnorm(q)[:,1].mean()>0:q.flip()
    e=np.vstack([top[:,0],top[-1,1:],top[-2::-1,-1],top[0,-2:0:-1]]);tube('cotton',e,.0024,6,closed=True)
    # the open end of the case: its two hems lying one on the other, a little puckered
    m=np.array([[[.360+.034*t+.003*math.sin(v*7),.0035+.0030*math.sin(v*13+t*2)*(1-v*v)+.006*(1-v*v)*(1-t)-.0040*t,v*.214*(1-.02*t)] for t in(0,.3,.65,1)] for v in np.linspace(-1,1,40)]);p=grid('cotton',m,sharp=180)
    if vnorm(p)[:,1].mean()<0:p.flip()
    thicken(p,.0022,.6)
pl.rot('x',.07).rot('y',-.09).move(-.015,.622,-.680)
# ------------------------------------------------------------------ the bedclothes: one shape for all of them, carried over the edges of the mattress
atlas('b');node('clothes')
A,RC=.4530,.050
def phase(z,side):return 2*pi*z/.235+2.1*math.sin(2.7*z+1.2*side)+1.9*nz(z*2.6,side*5.1,3)+side*1.3
def body(x,z):
    """How far the top stands over the mattress: somebody got out on the right, and pushed it down the bed."""
    r=.012*nz(x*3.2,z*2.6,1)+.008*nz(x*7+z*2,z*6,4)
    for px,pz,t,w,l,a in RI:
        c_=(x-px)*math.cos(t)+(z-pz)*math.sin(t);s_=-(x-px)*math.sin(t)+(z-pz)*math.cos(t);c_+=.05*math.sin(s_*7+px*9);r+=1.9*a*math.exp(-(c_/w)**2)*math.exp(-(s_/l)**2)
    return .5*(r+math.sqrt(r*r+.0004))
g=np.random.default_rng(4);RI=[(-.20,-.12,.42,.040,.34,.030),(.12,.10,.62,.036,.30,.026),(.28,-.22,1.05,.034,.26,.030),(-.06,.42,.30,.042,.36,.022),(.26,.50,-.40,.036,.28,.024),(-.30,.30,-.55,.034,.26,.020),(.02,-.30,1.25,.030,.30,.022),(.33,.18,.25,.030,.22,.020),(-.33,-.30,1.0,.030,.20,.018),(.05,.70,1.3,.034,.34,.016)]
def cloth(sv,z,drop,off,full=1.,dz=0.):
    """A point of the cover: sv in -1..1 from hem to hem, z along the bed."""
    side=1 if sv>0 else -1;S=abs(sv);L=A-RC+RC*pi/2+drop;t=S*L;base=.5760
    ed=smooth(z,.86,.945);pz=phase(z+.16*max(0,t-A)*side*.6,side);pipe=max(.0,(.5+.5*math.cos(pz)))**(1.5+1.2*nz(z*2.7,side*2.,9))*max(.12,.72+1.35*nz(z*1.9+3,side*3.,5));dn=max(0,t-(A-RC)-RC*pi/2)
    carry=math.exp(-max(0,(A-RC)-t)/.13);amp=(.034*carry if t<A-RC else .034+.066*smooth(dn,0,.30))*full*(1-.75*ed)
    zz=z+dz+.020*math.sin(pz)*smooth(dn,.02,.30)*full
    if t<A-RC:
        x=t;y=base+off+body(side*x,z)*full*(1-.8*ed)+amp*pipe-.105*ed;return [side*x,y,zz]
    a=min((t-(A-RC))/RC,pi/2);nx,ny=math.sin(a),math.cos(a);b=body(side*(A-RC),z)*full*(1-a/(pi/2))*(1-.8*ed)
    x=A-RC+RC*nx;y=base-RC+RC*ny-dn;o=off+amp*pipe+.003*nz(z*9,dn*9,side)
    x+=nx*o+.034*smooth(dn,.06,.24);y+=ny*(o+b)-.105*ed*ny-(.03*ed if dn>0 else .03*ed*nx);return [side*x,y,zz]
def lay(mat,z0,z1,nu,nv,drop,off,full=1.,dens=1.,hemz=None,back=False,edge=None):
    P=np.zeros((nu,nv,3));uv=np.zeros((nu,nv,2));Sv=np.linspace(-1,1,nv);Lm=A-RC+RC*pi/2+.42
    for j,s in enumerate(Sv):
        a_,b_=z0(s),z1(s)
        for i,t in enumerate(np.linspace(0,1,nu)):
            z=a_+(b_-a_)*t;d=drop(z,s);P[i,j]=cloth(s,z,d,off(t,s) if callable(off) else off,full);uv[i,j]=[z,s*Lm]
    p=grid(mat,P,uv=uv,sharp=180,dens=dens)
    if vnorm(p)[:,1].sum()<0:p.flip()
    return p,P
dr=lambda z,s:.405+.030*math.sin(2.3*z+(1 if s>0 else 2.6))+.018*nz(z*4,3.*(1 if s>0 else -1),8)+(.075*(1-smooth(z,-.45,.35)) if s>0 else .045*smooth(z,.2,.85))
zt=lambda s:-.385+.050*math.sin(s*2.2+.4)+.030*max(0,s)
p,P=lay('blanket',zt,lambda s:.936,92,96,dr,.0085,dens=1.);nn=vnorm(p).reshape(P.shape)
# its hem, a double thickness turned in on both sides, sewn twice
for j0,j1,s in((0,3,-1),(-4,-1,1)):
    J=[0,1,2,3] if s<0 else [-1,-2,-3,-4];H=np.stack([P[:,j]+nn[:,j]*(.0028 if k<3 else .0004) for k,j in enumerate(J)],1);L_=np.linalg.norm(np.diff(H,axis=1),axis=2).mean(0);v=np.r_[0,np.cumsum(L_)];uz=np.linspace(0,1.32,H.shape[0]);q=grid('hem',H,uv=np.stack(np.meshgrid(uz,v,indexing='ij'),-1),sharp=180,dens=1.5);q.off=np.zeros(2)
    if (vnorm(q)*nn[:,J].reshape(-1,3)).sum()<0:q.flip()
    e=H[:,0];q=grid('blanket',np.stack([e,e-nn[:,J[0]]*.007+[0,.002,0],P[:,J[2]]-nn[:,J[2]]*.012+[0,.02,0]],1),sharp=180,dens=.5)
    if (vnorm(q)[1::3,0]*s).mean()>0:q.flip()
# the sheet, turned back over it
bw=lambda s:.170+.030*math.sin(s*3+1)
nvB=104;Lb=A-RC+RC*pi/2+.42;db=lambda z,s_:dr(z,s_)-.115-.05*math.sin(z*5+s_);rows=[]
for a in np.linspace(pi,0,7)[:-1]:            # round the fold, from beneath
    rows.append([cloth(s_,zt(s_)-.006-.0095*math.sin(a),db(zt(s_),s_),.0135+.0055*math.cos(a)) for s_ in np.linspace(-1,1,nvB)])
for t in np.linspace(0,1,22):
    rows.append([cloth(s_,zt(s_)-.006+bw(s_)*t,db(zt(s_)+bw(s_)*t,s_),.0190+.0035*math.sin(t*pi)+.0022*(1+math.sin(s_*31+t*5))*t) for s_ in np.linspace(-1,1,nvB)])
for t,o_ in((1.,.0025),(.86,.0040)):      # its hem, turned in
    rows.append([cloth(s_,zt(s_)-.006+bw(s_)*t,db(zt(s_)+bw(s_)*t,s_),.0190+.0022*(1+math.sin(s_*31+5))-o_) for s_ in np.linspace(-1,1,nvB)])
PB=A3(rows);cl_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(PB,axis=0),axis=2).mean(1))];p=grid('cotton',PB,uv=np.stack(np.meshgrid(cl_,np.linspace(-Lb,Lb,nvB),indexing='ij'),-1),sharp=180,dens=1.3)
if vnorm(p)[:,1].sum()<0:p.flip()

# the sheet below, from under the pillow
p,PS=lay('cotton',lambda s:-.800+.02*math.sin(s*4)+.075*smooth(s,.1,1),lambda s:zt(s)+.012,30,84,lambda z,s:.225+.03*math.sin(z*6+s),.0055,.97,dens=.9)
# ------------------------------------------------------------------ the table and its lamp
atlas('a');node('table');tx,tz=-.86,-.76
with Group() as tb:
    box('walnut',(0,.5405,0),(.420,.019,.350),.0060,4,grain=0)
    for sx in(-1,1):
        for sz in(-1,1):
            bm=bmesh.new();rings=[[bm.verts.new((a*w/2,y,b*w/2)) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))] for w,y in((.036,.531),(.036,.369),(.021,0))]
            for a,b in zip(rings,rings[1:]):
                for i in range(4):bm.faces.new((a[i],a[(i+1)%4],b[(i+1)%4],b[i]))
            bm.faces.new(rings[0]);bm.faces.new(rings[-1][::-1]);bevel(bm,.0022,2);solid('walnut',bm,1).move(sx*.175,0,sz*.140)
        box('walnut',(sx*.183,.450,0),(.016,.162,.246),.0015,2,grain=2)
    box('walnut',(0,.450,-.148),(.316,.162,.016),.0015,2,grain=0,dens=.4)
    for y in(.522,.378):box('walnut',(0,y,.147),(.316,.018,.018),.0015,2,grain=0)
    box('walnut',(0,.450,.1475),(.3105,.1210,.0170),.0028,3,grain=0);box('dark',(0,.45,.130),(.32,.13,.004),0,1,dens=.2);box('walnut',(0,.385,0),(.33,.010,.27),.001,1,dens=.2)
    lathe('brass',[(0,0),(.0180,0),(.0180,.0014),(.0162,.0028),(.0080,.0034),(.0062,.0058),(.0060,.0110),(.0088,.0138),(.0146,.0168),(.0160,.0210),(.0148,.0252),(.0100,.0282),(0,.0294)],32,(0,.450,.156),'z',sharp=32,dens=2)
    y=.550
    lathe('dark',[(.054,0),(.054,.002),(0,.002)][:2],30,(0,y,0),dens=.2)
    lathe('brass',[(.0570,.0004),(.0590,.0020),(.0590,.0075),(.0570,.0095),(.0520,.0105),(.0510,.0145),(.0465,.0175),(.0440,.0205),(.0390,.0215)],48,(0,y,0),sharp=30,dens=2)
    bl=spline([(.0400,.0210),(.0435,.0260),(.0400,.0330),(.0380,.0400),(.0455,.0600),(.0600,.0880),(.0675,.1150),(.0655,.1420),(.0540,.1660),(.0370,.1820),(.0285,.1930),(.0275,.2010),(.0330,.2070),(.0395,.2110),(.0405,.2160),(.0370,.2210),(.0290,.2240),(.0200,.2250)],3)
    lathe('ceramic',bl,56,(0,y,0),sharp=180,dens=2)
    lathe('brass',[(.0215,.2245),(.0215,.2285),(.0150,.2310),(.0110,.2350),(.0110,.2620),(.0150,.2645),(.0195,.2670),(.0195,.2720),(.0140,.2750),(.0125,.2790),(.0125,.3300),(0,.3300)],30,(0,y,0),sharp=32,dens=2)
    # the shade: pleated, bound at both rims, on its spider
    N=76;th=np.linspace(0,2*pi,N*4,endpoint=False);rows=np.linspace(0,1,9);S=np.zeros((len(th),9,3));y0,y1=.282,.508
    for i,t in enumerate(th):
        for j,k in enumerate(rows):
            r=.1405+(.1120-.1405)*k;w=(i%4);pl_=(0,.0021,.0030,.0008)[w]*(1-.35*k);r+=pl_-.0014+.0012*math.sin(3*t+1)*(1-k);tt=t+.05*k*0+.0022*math.sin(i*2.7);S[i,j]=[r*math.sin(tt),y+y0+(y1-y0)*k,r*math.cos(tt)]
    p=grid('shade',S,cu=True,sharp=28,dens=1.5)
    c=S.mean((0,1));
    if ((p.v-c)*[1,0,1]*vnorm(p)).sum()<0:p.flip()
    inn=[(.1375,y0+.002),(.1100,y1-.002)];q=lathe('shade',inn,60,(0,y,0),flip=True,sharp=60,dens=.6)
    for r,h_ in((.1400,y0+.0035),(.1118,y1-.0035)):
        a=np.linspace(0,2*pi,73)[:-1];sweep('binding',rnd([[-.0055,-.0026],[.0055,-.0026],[.0055,.0026],[-.0055,.0026]],.0016,2),np.c_[r*np.sin(a),np.full(72,y+h_),r*np.cos(a)],(0,1,0),closed=True,sharp=60,dens=1.2)
    for k in range(3):t=k*2*pi/3+.4;tube('brass',[[.013*math.sin(t),y+.3290,.013*math.cos(t)],[.06*math.sin(t),y+.470,.06*math.cos(t)],[.110*math.sin(t),y+y1-.008,.110*math.cos(t)]],.0014,6,5,dens=.8)
    lathe('cotton',[(.0128,.325),(.0128,.345),(.020,.365),(.0285,.390),(.0290,.405),(.0230,.425),(.010,.434),(0,.435)],24,(0,y,0),sharp=180)
    # the flex, down behind
    tube('dark',[[0,y+.006,-.056],[0,y+.004,-.090],[.01,y+.004,-.150],[.012,y-.004,-.178],[.012,y-.06,-.180],[.02,.25,-.180],[.03,.03,-.186],[.05,.0045,-.215],[.11,.0035,-.235],[.19,.0035,-.205],[.235,.0045,-.150]],.0026,7,7,dens=.5)
    p=cushion('dark',(0,0,0),(.026,.020,.034),.006,(2,1,2),3);p.rot('y',.65).move(.248,.011,-.128)
    for q_ in(-1,1):p=box('brass',(q_*.0065,0,.024),(.0022,.0055,.016),.0006,1);p.rot('y',.65).move(.248,.011,-.128)
tb.move(tx,0,tz)
finish(sys.argv[sys.argv.index('--')+1],sizes={'a':2048,'b':2048},aodist=.30,q=78)
