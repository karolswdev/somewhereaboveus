# The shell, its glass and its trims, traced from concepts/car/side.png, front.png and back.png.
from lib import *
S=489.2
def px(x,y):return ((x-360)/S,(784-y)/S)
# Points read off three-times enlargements of the side view.
A=lambda *q:[px(50+a/3,300+b/3) for a,b in q]
B=lambda *q:[px(500+a/3,80+b/3) for a,b in q]
C=lambda *q:[px(1080+a/3,80+b/3) for a,b in q]
D=lambda *q:[px(1300+a/3,380+b/3) for a,b in q]
arr=lambda *g:np.array([p for q in g for p in q])
WB=2.42;WZ=.29;ARCH=.333

# ---- the sheets the body is cut from
_side=pchip([.18,.25,.30,.348,.36,.50,.675,.79,.855,.885,.905,.93,1.05,1.20,1.36,1.45],
            [.690,.722,.738,.7485,.756,.769,.774,.767,.753,.739,.727,.716,.677,.622,.557,.52])
_plan=pchip([-.62,-.5,-.3,-.05,.3,.9,1.6,2.2,2.7,2.95,3.1],[-.05,-.036,-.017,-.005,0,.002,0,-.006,-.024,-.040,-.055])
def side(u,z,flare=1):
    f=0
    for w in(0,WB):
        d=np.hypot(u-w,z-WZ);f=f+.0165*(1-smooth(d,ARCH+.014,ARCH+.048))*smooth(z,.20,.36)
    return _side(z)+_plan(u)+f*flare-.03*smooth(u,1.6,2.8)*np.clip((z-.88)/.46,0,1.2)
fs=lambda x,u,z:(np.abs(x)-side(u,z))*.97
_bon=pchip([-.6,-.56,-.514,-.477,-.429,-.327,-.225,-.123,-.02,.082,.184,.2935,.37,.52],[.765,.781,.800,.813,.8295,.860,.884,.8996,.912,.920,.9256,.930,.9335,.941])
def bonnet(x,u):
    a=np.abs(x);return _bon(u)-.030*(a/.64)**2.6+.0085*(1-smooth(a,.362+.018*(u-.29),.378+.018*(u-.29)))*smooth(u,-.40,-.10)
ft=lambda x,u,z:(z-bonnet(x,u))*.95
def fnose(x,u,z):  # the upright front: leaning lamps' plane, swept back a little to the corners
    return (-.545+.040*np.abs(x/.7)**2.4+.02*np.clip(.74-z,-.1,.2)*-.35)-u
Fbon=lambda x,u,z:smax(fs(x,u,z),smax(ft(x,u,z),fnose(x,u,z),.055),.030)
_val=pchip([.15,.22,.262,.30,.358,.4056,.48,.6],[-.38,-.425,-.450,-.478,-.504,-.525,-.532,-.536])
fval=lambda x,u,z:(_val(z)+.055*np.abs(x/.7)**2.6-u)*.9
Fval=lambda x,u,z:smax(smax(fs(x,u,z),fval(x,u,z),.075),(.222+.02*np.abs(x)**2)-z,.030)
def ws(x,z):return .433+(z-.976)*1.055+.17*x*x+.012*np.sin(pi*np.clip((z-.93)/.4,0,1))*-1
fws=lambda x,u,z:(ws(x,z)-u)*.69
_roof=pchip([.70,.76,.818,.8657,.934,1.002,1.206,1.55,1.882,2.086,2.188,2.29,2.352,2.393,2.45],[1.292,1.318,1.341,1.357,1.372,1.380,1.3885,1.3925,1.389,1.383,1.378,1.3675,1.356,1.345,1.326])
roofz=lambda x,u:_roof(u)-.040*np.abs(x/.54)**2.5
fr=lambda x,u,z:z-roofz(x,u)
_tail=pchip([.18,.262,.319,.356,.411,.57,.683,.763,.80,.83,.92,1.024,1.153,1.245,1.33],[2.80,2.845,2.888,2.920,2.948,2.978,2.989,2.984,2.968,2.940,2.850,2.741,2.599,2.497,2.402])
fb=lambda x,u,z:(u-(_tail(z)-.075*np.abs(x)**2.2))*np.where(z>.8,.72,1.)
Fq=lambda x,u,z:smax(fs(x,u,z),fb(x,u,z),.046)
Fqv=lambda x,u,z:smax(smax(fs(x,u,z),fb(x,u,z),.055),.228-z,.028)

def Fwing(x,u,z):
    k=smooth(z,.47,.51);return k*Fbon(x,u,z)+(1-k)*Fval(x,u,z)
def Fquart(x,u,z):
    k=smooth(z,.47,.51);return k*Fq(x,u,z)+(1-k)*Fqv(x,u,z)
# ---- charts
one=np.ones_like
sideC=Chart(fs,lambda a,b:(np.c_[.3*one(a),a,b],np.c_[one(a),0*a,0*a]),.7)
def _bend(R):return R*pi/2
RF=.055
def _fender(a,s):
    x0=side(a,np.minimum(bonnet(.7*one(a),a)-.05,.88))-RF;z0=bonnet(.68*one(a),a)-RF-.008;L=_bend(RF);p=np.clip((s-z0)/RF,0,pi/2);over=np.maximum(s-z0-L,0)
    o=np.c_[np.where(s<z0,.3,x0-over),a,np.minimum(s,z0)];return o,np.c_[np.cos(p),0*a,np.sin(p)]
fenderC=Chart(Fwing,_fender,.6)
def fender_s(x,u):
    """The chart's s of a point on the bonnet's side of the shoulder."""
    x=np.asarray(x,float);u=np.asarray(u,float);x0=side(u,np.minimum(bonnet(.7*one(u),u)-.05,.88))-RF;return bonnet(.68*one(u),u)-RF-.008+_bend(RF)+(x0-x)
topC=Chart(Fbon,lambda a,b:(np.c_[a,b,.5*one(a)],np.c_[0*a,0*a,one(a)]),.7)
# The bonnet rolls over its leading edge: forward of ub the rays swing down to the front.
UB=-.40
def _bonnet(a,b):
    p=np.clip((UB-b)/.16,0,pi/2);return np.c_[a,np.maximum(b,UB),np.where(b<UB,.70,.5)],np.c_[0*a,-np.sin(p),np.cos(p)]
bonC=Chart(lambda x,u,z:smax(ft(x,u,z),fnose(x,u,z),.055),_bonnet,.6)
frontC=Chart(lambda x,u,z:fnose(x,u,z),lambda a,b:(np.c_[a,-.1*one(a),b],np.c_[0*a,-one(a),0*a]),.7)
def _wrap(x1,R,u0,sg):
    """Across the car, round the corner and along its side. sg -1 for the front, +1 for the back."""
    def f(a,b):
        k=np.sign(a);t=np.abs(a);L=_bend(R);p=np.clip((t-x1)/R,0,pi/2);over=np.maximum(t-x1-L,0)
        return np.c_[k*np.minimum(t,x1),u0-sg*over,b],np.c_[k*np.sin(p),sg*np.cos(p),0*a]
    return f
valC=Chart(Fval,_wrap(.62,.10,-.36,-1),.5)
rvalC=Chart(Fqv,_wrap(.64,.10,2.80,1),.5)
RQ=.07
def _quarter(a,b):
    a0=_tail(b)-.075*.7**2.2-RQ-.01;x0=side(a0,b)-RQ;L=_bend(RQ);p=np.clip((a-a0)/RQ,0,pi/2);over=np.maximum(a-a0-L,0)
    return np.c_[np.where(a<a0,.3,x0-over),np.minimum(a,a0),b],np.c_[np.cos(p),np.sin(p),0*a]
quartC=Chart(Fquart,_quarter,.7)
def quarter_a(x,z):
    x=np.asarray(x,float);z=np.asarray(z,float);a0=_tail(z)-.075*.7**2.2-RQ-.01;return a0+_bend(RQ)+(side(a0,z)-RQ-x)
def quarter_a(x,z):
    out=[]
    for X,Z in zip(np.atleast_1d(x),np.atleast_1d(z)):
        a0=_tail(Z)-.075*.7**2.2-RQ-.01;q=np.linspace(a0+.02,a0+.36,160);P,_=quartC.at(np.c_[q,np.full(160,Z)]);out.append(np.interp(-X,-P[:,0],q))
    return np.array(out)
# Seen from behind x runs the other way.
backC=Chart(Fq,lambda a,b:(np.c_[-a,1.9*one(a),b],np.c_[0*a,one(a),0*a]),1.4)
roofC=Chart(fr,lambda a,b:(np.c_[a,b,1.0*one(a)],np.c_[0*a,0*a,one(a)]),.6)
wsC=Chart(fws,lambda a,b:(np.c_[a,1.6*one(a),b],np.c_[0*a,-one(a),0*a]),1.5)

parts=[]
def add(p,both=False,inst=False):
    parts.append(p)
    if both:parts.append(p.mirror())
    return p

# ---- shut lines
G=.0027 # half a gap
rail=arr(B((340,775),(490,612),(640,450),(760,316),(850,215),(900,180),(960,160),(1050,148),(1350,138),(1860,135)),C((600,140),(900,150),(1200,163),(1395,172)))
gap_f=arr(A((1700,145),(1672,172),(1656,225),(1645,290),(1632,440),(1629,600),(1634,800),(1643,1026)))  # wing | door
gap_r=arr(C((205,158),(210,300),(216,560),(222,775),(250,815),(262,905),(270,1000),(274,1140)),D((-385,330),(-398,480),(-420,640),(-440,776))) # door | quarter
sill_top=.2925
def off(p,d):
    """An open line moved to the left of its travel."""
    t=np.gradient(p,axis=0);t/=np.linalg.norm(t,axis=1)[:,None];return p+np.c_[-t[:,1],t[:,0]]*d
gf=spline(gap_f,26);gr=spline(np.vstack([gap_r[:5],gap_r[5:]]),34)
# Under the rail: the line the door's frame and the roof side are cut to.
under=off(rail,-.014);ru=spline(under,60)

# wing
bshut_x=lambda u:np.interp(u,[-.60,-.45,.36],[.665,.662,.640])
arch=lambda w,a0,a1,n,r=ARCH:np.c_[w+r*np.cos(np.linspace(a0,a1,n)),WZ+r*np.sin(np.linspace(a0,a1,n))]
u_top=np.linspace(.350,-.485,18)
zlow=.30
a0=np.arcsin((sill_top-WZ)/ARCH)
def ringpts(w,a=(-.05,pi+.05),n=30):
    # Points that follow the pressed lip of an arch, so that its light runs round it unbroken.
    return np.vstack([np.c_[w+r*np.cos(np.linspace(*a,n)),WZ+r*np.sin(np.linspace(*a,n))] for r in ARCH+np.array([.010,.018,.026,.034,.042,.050,.064])])
# Round the corner to where the bonnet's line comes down to the lamp.
_cor=Chart(Fbon,_wrap(.62,.10,-.36,-1),.5)
def corner_u(x,z):
    t=np.linspace(.62,.70,60);P,_=_cor.at(np.c_[t,np.full(60,z)]);return np.interp(x,P[:,0],P[:,1])
def fender_z(u,z):
    # The chart's s of a point z high on the wing's outer side at station u.
    q=np.linspace(z-.10,z+.12,120);P,_=fenderC.at(np.c_[np.full(120,u),q]);i=np.argmax(P[:,2]>=z);return q[i]
tip=np.array([[corner_u(.6655,z),z] for z in(.775,.755,.7385)])
_e=_cor.at(np.array([[t,.7385] for t in np.linspace(.668,.70,5)]))[0]
tip=np.vstack([tip,_e[1:,1:]]);tip=np.array([[u,fender_z(u,z)] for u,z in tip])
def seam(F,x1,u0,sg,t,z):
    P,_=Chart(F,_wrap(x1,.10,u0,sg),.5).at(np.c_[np.full(len(z),t),z]);return np.c_[P[:,1],z]
SF,SR=.700,.712;zs=np.array([.47,.42,.37,.33,.300]);sf=seam(Fval,.62,-.36,-1,SF+2*G,zs)
wing=np.vstack([
    [[gf[-1][0]-G,sill_top+.003]],
    off(gf,-G)[::-1][1:-1],              # up the door's front edge
    [[.4875,.905]],
    [[.440,fender_s(.672,.44)],[.400,fender_s(.650,.400)]],
    np.c_[u_top,fender_s(bshut_x(u_top)+G,u_top)],
    tip,[[-.4555,fender_z(-.4555,.7385)],[-.4535,.545]],[[-.4555,.50]],sf,[[sf[-1][0]+.012,.281],[-.375,.272]],
    arch(0,pi+.02,a0+.006,30)])
us=np.linspace(-.49,.42,26)
shoulder=np.vstack([np.c_[us,bonnet(.68*one(us),us)-RF-.008+d] for d in(-.012,.008,.026,.043,.060,.078)])
p_wing=add(panel('wing','paint',fenderC,wing,pts=np.vstack([ringpts(0),shoulder]),rows=(.343,.352,.362),h=.055),True)
# door, with its window
_w=arr(B((408,775),(640,510),(885,250),(990,206),(1350,198),(1860,190)),C((172,187),(182,775)))
wf=rnd(ccw(_w),[.012,0,.05,.10,0,0,.022,.006][::1] if area(_w)>0 else [.012,0,.05,.10,0,0,.022,.006][::-1])
dtop=ru[(ru[:,0]>gf[0][0]+.03)&(ru[:,0]<gr[0][0]-G)]
door=np.vstack([off(gf,G)[2:],[[gr[-1][0]-G,sill_top+.003]],off(gr,-G)[::-1][1:],[[gr[0][0]-G,dtop[-1][1]]],dtop[::-1],[[gf[2][0]+.012,.900]]])
door=np.vstack([door[:len(off(gf,G)[2:])-1],[[gf[-1][0]+G,sill_top+.003]],door[len(off(gf,G)[2:]):]])
belt=np.linspace(.86,.925,5)
# The hand's hollow under the handle.
def hollow(a,b):return -.0125*smooth(.078-np.abs(a-1.507),0,.022)*smooth(b,.755,.775)*(1-smooth(b,.812,.826))
hp=np.array([[a,b] for a in np.linspace(1.42,1.594,17) for b in np.linspace(.750,.830,10)])
p_door=add(panel('door','paint',sideC,door,[wf],bump=hollow,pts=hp,rows=(.343,.352,.362,*belt[::2]),h=.075),True)
# quarter
_q=arr(C((243,183),(262,795),(1738,787),(1258,196),(900,188),(600,184)))
qw=rnd(_q,[.026,.030,.038,.040,0,0])
z_t=np.linspace(1.315,.765,22);tx=lambda z:np.interp(z,[.50,.74,.92,1.32],[.6275,.708,.640,.549])
qtop=ru[ru[:,0]>gr[0][0]+G+.004]
aR=np.arcsin((sill_top-WZ)/ARCH)
quarter=np.vstack([off(gr,G)[::-1][1:-1]*[1,1]])[::-1]
sr_=seam(Fqv,.64,2.80,1,SR+2*G,zs)
quarter=np.vstack([quarter,[[gr[-1][0]+G,sill_top+.003]],
    arch(WB,pi-aR-.006,-.06,30),[[2.765,.272],[sr_[-1][0]-.012,.281]],sr_[::-1],[[2.934,.50]],
    [[2.934,.566],[2.934,.7655]],[[quarter_a(.7095,.7655)[0],.7655]],
    np.c_[quarter_a(tx(z_t[::-1])+G,z_t[::-1]),z_t[::-1]],[[2.36,1.315]],qtop[::-1][3:]])
fuel=rnd([px(1634,421),px(1707,421),px(1705,368),px(1632,368)],.02)
zq=np.linspace(.50,1.31,32);cp=np.vstack([np.c_[_tail(zq)-.075*.7**2.2-RQ-.01+d,zq] for d in(-.015,.012,.036,.060,.084,.11)])
p_quarter=add(panel('quarter','paint',quartC,quarter,[qw,fuel],pts=np.vstack([ringpts(WB),cp]),rows=(.343,.352,.362,*belt[:4:2]),h=.07))
# The filler is on the left only.
_q2=(panel('quarter','paint',quartC,quarter,[qw],pts=np.vstack([ringpts(WB),cp]),rows=(.343,.352,.362,*belt[:4:2]),h=.07)).mirror('quarter_right')
_q2.twin=False;add(_q2)
add(panel('fuel_flap','paint',quartC,inset(ccw(fuel),.0035),h=.05))
# sill
sill=np.array([[.352,.2895],[.352,.262],[.372,.222],[.40,.214],[2.045,.214],[2.062,.225],[2.085,.262],[2.09,.2895]])
add(panel('sill','plastic',sideC,rnd(sill,.012),h=.08,r=.004,off=-.004),True)
# bonnet: chart b runs on past the leading edge and down the front
ub=np.linspace(.352,-.40,12)
def bon_b(u):return u
rear=np.array([[x,.292+.063*(abs(x)/.64)**2.4] for x in np.linspace(-.638,.638,15)])
bon=np.vstack([np.c_[-(bshut_x(ub[1:])-G),ub[1:]],[[-.660,-.50],[-.660,-.640]],[[-.660,-.6475],[.660,-.6475]],[[.660,-.64],[.660,-.50]],np.c_[bshut_x(ub[1:])-G,ub[1:]][::-1],rear[::-1]])
p_bon=add(panel('bonnet','paint',bonC,bon,pts=np.array([[k*(c+.018*(b-.29)),b] for k in(-1,1) for c in(.352,.362,.366,.370,.374,.378,.388) for b in np.arange(-.34,.27,.05)]),h=.05))
# scuttle between the bonnet and the screen, with its row of slots
sr=np.array([[x,.296+.063*(abs(x)/.64)**2.4] for x in np.linspace(-.640,.640,17)])
def wsb(x):return ws(x,bonnet(x,.42+.15*x*x)+.006)+.012
sc=np.vstack([sr,[[x,wsb(np.array(x))] for x in np.linspace(.690,-.690,21)]])
cowlC=Chart(lambda x,u,z:smax(fs(x,u,z),ft(x,u,z),.03),lambda a,b:(np.c_[a,b,.5*one(a)],np.c_[0*a,0*a,one(a)]),.7)
add(panel('scuttle','paint',cowlC,sc,h=.07,r=.0015,depth=.008))
for x in np.arange(-.345,.35,.030):add(panel('slot','under',cowlC,rnd([[x-.009,.312],[x+.009,.312],[x+.009,.330],[x-.009,.330]],.003,q=.8)+[0,.02*(x/.36)**2],h=.03,r=0,off=.0006,skip=(0,)))
# below the lamps
under_l=np.array([[-.700,.512],[.700,.512],[.700,.5525],[-.700,.5525]])
add(panel('nose_rail','paint',Chart(Fbon,_wrap(.62,.10,-.36,-1),.5),np.array([[-.7135,.47],[.7135,.47],[.7135,.5515],[-.7135,.5515]]),h=.05))
def meet(u,z,F,x1,R,u0,sg):
    # Where on a wrapped chart the body is at station u.
    t=np.linspace(x1,x1+R*pi/2,80);P,_=Chart(F,_wrap(x1,R,u0,sg),.5).at(np.c_[t,np.full(80,z)]);o=np.argsort(P[:,1]);return np.interp(u,P[o,1],t[o])
ve=np.c_[np.full(5,SF),zs]
low=np.array([[SF-.012,.279],[.64,.266]])
hv=np.vstack([ve,low]);val=np.vstack([hv*[-1,1],[[-.3,.258],[0,.256],[.3,.258]],hv[::-1]])
add(panel('valance','paint',valC,val,h=.05,rows=(.29,)))
# roof, to the rail and to the two screens
re=spline(rail[4:],40)
def side_x(u,z):return side(u,z)
rx=np.array([[side_x(u,z)-.004,u] for u,z in re])
rf_front=np.array([[x,.8045+.155*x*x] for x in np.linspace(-.512,.512,15)])
rf_back=np.array([[x,2.4175-.075*abs(x)**2.2] for x in np.linspace(.53,-.53,15)])
rx=rx[(rx[:,1]>.862)&(rx[:,1]<2.385)]
roof=np.vstack([rf_front,rx,rf_back,np.c_[-rx[::-1,0],rx[::-1,1]]])
add(panel('roof','paint',roofC,roof,h=.065,depth=.006,lip=.003))
# tailgate
txg=lambda z:tx(z)-G
zt=np.linspace(.770,1.318,14)
tg=np.array([[.622,.520],[.624,.60],[.6255,.7665],[.7035,.7665],*[[txg(z),z] for z in zt[1:]]])
tg=np.vstack([np.c_[-tg[::-1,0],tg[::-1,1]],tg[:1],tg[1:]])
rw=rnd([[-.612,.925],[.612,.925],[.508,1.297],[-.508,1.297]],[.045,.045,.05,.05])
plate_r=rnd([[-.312,.541],[.312,.541],[.312,.722],[-.312,.722]],.022)
def recess(a,b):
    d=np.minimum(.312-np.abs(a),np.minimum(b-.541,.722-b));return -.013*smooth(d,.001,.010)
p_tg=add(panel('tailgate','paint',backC,rnd(tg,[.02 if i in(0,len(tg)-1) else 0 for i in range(len(tg))]),[rw],h=.045,bump=recess,rows=(.5415,.5455,.5495,.553,.710,.7135,.7175,.7215,.79,.81,.83,.85),cols=(-.3115,-.3075,-.3035,-.300,.300,.3035,.3075,.3115),uvk=(1,1.2)))
# the strip between the lamps' feet and the bumper, and the panel under it
add(panel('tail_rail','paint',Chart(Fq,_wrap(.64,.10,2.80,1),.5),np.array([[-.6985,.47],[.6985,.47],[.6985,.5145],[-.6985,.5145]]),h=.06))
for s in(1,-1):
    q=np.array([[.6265,.5145],[.6985,.5145],[.6985,.572],[.6265,.572]]);q=q if s>0 else np.c_[-q[::-1,0],q[::-1,1]]
    add(panel('tail_foot'+'lr'[s<0],'paint',Chart(Fq,_wrap(.64,.10,2.80,1),.5),q,h=.06))
re_=np.c_[np.full(5,SR),zs]
hv=np.vstack([re_,[[SR-.012,.279],[.65,.268]]]);rv=np.vstack([hv*[-1,1],[[0,.266]],hv[::-1]])
add(panel('rear_valance','paint',rvalC,rv,h=.05,rows=(.30,)))
wrap=_wrap

# Black behind every line and slot, so that what shows in them is depth.
dk=dict(h=.16,r=0,off=-.0135,skip=(0,1,2))
add(panel('back_wing','under',fenderC,np.vstack([[[.53,.30],[.53,.86],[.47,.885],[.40,fender_s(.60,.40)]],np.c_[u_top,fender_s(.62*one(u_top),u_top)],[[-.44,.78],[-.44,.30],[-.38,.28]],arch(0,pi-.05,a0+.05,30,ARCH+.004)]),**{**dk,'h':.07}),True)
add(panel('back_side','under',sideC,np.vstack([[[.52,.25],[2.05,.25]],[[2.02,.45],[2.12,.60],[2.4,.655],[2.72,.60],[2.86,.45],[2.90,.55],[2.90,.80],[2.345,1.285],[.905,1.30],[.545,.86]]]),[inset(ccw(wf),-.012)[::1],inset(ccw(qw),-.012)],**{**dk,'h':.10}),True)
add(panel('back_top','under',topC,np.array([[-.69,.42],[-.69,-.40],[.69,-.40],[.69,.42]])[::1],**{**dk,'off':-.016}))
add(panel('back_tail','under',backC,np.array([[-.70,.50],[.70,.50],[.70,.76],[.53,1.31],[-.53,1.31],[-.70,.76]]),[inset(ccw(rw),-.012)],**{**dk,'off':-.017}))

fs0=lambda x,u,z:(np.abs(x)-side(u,z,0))*.97
sideC0=Chart(fs0,lambda a,b:(np.c_[.3*one(a),a,b],np.c_[one(a),0*a,0*a]),.7)
Fq0=lambda x,u,z:smax(fs0(x,u,z),fb(x,u,z),.046)
quartC0=Chart(Fq0,_quarter,.7)

# and a dark ribbon behind the seam between the quarter and the tailgate
zz=np.linspace(.78,1.31,14);P_,N_=backC.at(np.c_[-tx(zz),zz],-.0125)
add(sweep('back_seam','under',P_,N_,[(.028,-.0005),(.028,.0005),(-.028,.0005),(-.028,-.0005),(.028,-.0005)],False),True)
