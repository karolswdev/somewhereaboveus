# What is seen from the back seat, and through the glass. After concepts/car/interior-back-seat.png.
from trim import *
# ---- the insides of the sides: lining above the waist, card below
In=dict(flip=True,r=.004,lip=0)
up_=np.array([[.545,.872],[2.86,.872],[2.82,.92],[2.42,1.31],[2.30,1.345],[.93,1.350],[.845,1.325]])
add(panel('lining','lining',sideC,up_,[inset(ccw(wf),.006),inset(ccw(qw),.008)],h=.12,off=-.032,depth=.024,skip=(0,),**In),True)
cd=np.array([[.41,.30],[1.655,.30],[1.655,.885],[.545,.885],[.50,.80],[.41,.74]])
def card(a,b):return .010*smooth(np.minimum(np.minimum(a-.56,1.60-a),np.minimum(b-.40,.70-b)),0,.02)*-1
add(panel('door_card','vinyl',sideC,rnd(cd,.02),h=.09,off=-.048,depth=.02,flip=True,r=.005,lip=0),True)
add(panel('quarter_card','vinyl',sideC,np.array([[1.665,.27],[2.06,.27],[2.10,.56],[2.42,.655],[2.72,.57],[2.82,.60],[2.82,.885],[1.665,.885]]),h=.14,off=-.048,depth=.02,flip=True,r=.005,lip=0),True)
for a,b,z in((.50,1.64,.775),(1.68,2.10,.775)):
    P,N=surf(sideC,np.linspace([a,z],[b,z],8),-.048);add(sweep('card_bright','chrome',P,-N,bead(.007,.004,0,4),False),True)
P,N=surf(sideC,np.linspace([.80,.655],[1.34,.67],9),-.052);q=add(sweep('armrest','vinyl',P,-N,[(.026,-.004),(.028,.030),(.020,.050),(-.006,.056),(-.022,.046),(-.026,.02),(-.022,-.004),(.026,-.004)],False,sharp=70),True)
c,n=onside(.86,.56,-.052);add(tube('winder','chrome',[c,c-[.03,0,0],c+[-.036,.02,-.03],c+[-.036,.045,-.075]],.0055,6,8),True);add(cushion('winder_knob','plastic',c+[-.048,.045,-.075],(.024,.018,.018),.007,2,1),True)
c,n=onside(1.02,.735,-.050);add(cushion('door_pull','chrome',c-[.010,0,0],(.012,.075,.020),.005,2,1),True)
# ---- headlining
hl=np.vstack([np.array([[x,.842+.16*x*x] for x in np.linspace(-.50,.50,9)]),[[.555,1.0],[.558,1.6],[.545,2.35]],np.array([[x,2.375-.05*x*x] for x in np.linspace(.48,-.48,7)]),[[-.545,2.35],[-.558,1.6],[-.555,1.0]]])
add(panel('headlining','headliner',roofC,hl,h=.12,off=-.030,flip=True,r=0,skip=(0,)))
# round the back window and the tail
add(panel('tail_lining','lining',backC,np.array([[-.66,.50],[.66,.50],[.68,.76],[.52,1.31],[-.52,1.31],[-.68,.76]]),[inset(ccw(rw),.008)],h=.14,off=-.034,depth=.024,skip=(0,),**In))
# pillars either side of the screen, in the body's colour, and the header
k=12;t=np.linspace(-.12,1.02,k);e=np.c_[.660-.148*t,.914+.413*t];p1,n1=surf(wsC,e,-.006);p2,n2=surf(sideC,spline(np.vstack([[.53,.84],[.575,.90],[.72,1.09],[.905,1.335]]),k),-.036)
V=np.stack([p1,p1*.5+p2*.5-(n1+n2)*.004,p2],1).reshape(-1,3);F=[(i*3+a,(i+1)*3+a,(i+1)*3+a+1,i*3+a+1) for i in range(k-1) for a in(0,1)]
q=Part('pillar_in','paint',V,F,None,np.array([[a*.03+1.2,i*.05] for i in range(k) for a in range(3)]),70);orient(q,-np.repeat(n1+n2,3,0));add(q,True)
p1,n1=surf(wsC,np.c_[np.linspace(-.50,.50,9),zt_(np.linspace(-.5,.5,9))-.010],-.006);p2,_=surf(roofC,np.array([[x,.85+.16*x*x] for x in np.linspace(-.50,.50,9)]),-.030)
V=np.stack([p1,p2],1).reshape(-1,3);q=Part('header','lining',V,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(8)],None,V[:,:2],80);orient(q,np.tile([0,.5,-1.],(18,1)));add(q)
# ---- floor, tunnel, bulkhead, wheel housings, underside
add(box('floor','carpet',[0,1.22,.285],(1.47,1.75,.03),.01,1))
add(box('dash_shelf','under',[0,.435,.893],(1.18,.12,.02),.003,1))
for sx in(-1,1):add(box('dash_end','dash',[sx*.683,.672,.735],(.060,.12,.27),.012,1))
add(cushion('tunnel','carpet',[0,1.15,.33],(.24,1.55,.15),.05,3,1))
add(box('bulkhead','carpet',[0,.42,.58],(1.46,.03,.62),.005,1))
add(box('boot_floor','carpet',[0,2.55,.44],(1.26,.70,.02),.004,1))
add(box('under','under',[0,1.2,.235],(1.30,3.05,.05),.004,1));add(box('engine','under',[0,-.06,.50],(.96,.60,.40),.03,1));add(box('radiator','under',[0,-.42,.60],(1.18,.02,.30),.003,1))
for cu in(0,WB):
    add(lathe('housing','under',[(.352,-.16),(.352,.115),(.338,.128)],28,'x',[.622,cu,WZ],a0=-.12,a1=pi+.12,face=None),True);h_=parts[-2]
    for p in parts[-2:]:orient(p,-(p.v-np.array([p.v[:,0].mean(),cu,WZ]))*[0,1,1])
    add(lathe('housing_in','under',[(.36,-.155),(.05,-.155)],20,'x',[.622,cu,WZ],a0=0,a1=pi,face=1),True)
    add(lathe('axle','under',[(.035,-.62),(.035,0)],10,'x',[.622,cu,WZ-.02],face=0),True)
    add(lathe('housing_out','under',[(.365,-.165),(.365,.10)],20,'x',[.622,cu,WZ],a0=0,a1=pi,face=0),True);
    add(lathe('housing_side','under',[(.365,-.165),(.02,-.165)],20,'x',[.622,cu,WZ],a0=0,a1=pi,face=-1),True)
for sx in(-1,1):
    add(box('post','under',[sx*.53,.395,.50],(.40,.012,.52),.002,1));add(box('post','under',[sx*.62,WB-.385,.44],(.22,.012,.42),.002,1))
# ---- dashboard: one moulding drawn across the car
def across(name,mat,sec,x0,x1,n=2,r=.012,sharp=40,rad=None):
    s=rnd(sec,rad if rad is not None else r,.006);m=len(s);X=np.r_[x0,x0+.004,np.linspace(x0+.012,x1-.012,n),x1-.004,x1];cen=s.mean(0);V=[]
    for i,x in enumerate(X):
        k=[.9,.965,1][min(i,2,len(X)-1-i) if i<3 or i>len(X)-4 else 2];V+= [(x,*(cen+(p-cen)*k)) for p in s]
    F=[(i*m+a,i*m+(a+1)%m,(i+1)*m+(a+1)%m,(i+1)*m+a) for i in range(len(X)-1) for a in range(m)]+[tuple(range(m)),tuple((len(X)-1)*m+a for a in range(m))[::-1]]
    V=np.array(V);w=np.r_[0,np.cumsum(np.linalg.norm(np.diff(s,axis=0),axis=1))];uv=np.array([[x,w[a]] for x in X for a in range(m)]);p=Part(name,mat,V,F,None,uv,sharp)
    return orient(p,V-np.array([(x0+x1)/2,*cen]))
add(across('dash','dash',[[.40,.60],[.66,.60],[.692,.71],[.712,.728],[.716,.806],[.744,.818],[.748,.866],[.712,.902],[.60,.908],[.475,.892]],-.655,.665,8,rad=[.01,.02,.02,.008,.004,.011,.026,.03,.02,.01]))
add(across('dash_low','dash',[[.42,.42],[.60,.42],[.665,.59],[.42,.60]],-.705,.705,4,rad=.015))
# the hood over the dials
hx,hw=.335,.375
add(across('hood','dash',[[.56,.905],[.800,.930],[.803,.944],[.70,.957],[.56,.930]],hx-hw/2,hx+hw/2,4,rad=[.005,.005,.005,.03,.01]))
for sx in(-1,1):add(box('hood_cheek','dash',[hx+sx*(hw/2-.011),.715,.845],(.022,.165,.185),.008,1))
add(box('hood_sill','dash',[hx,.745,.752],(hw,.075,.016),.006,1))
add(box('dials_back','plastic',[hx,.742,.845],(hw-.03,.01,.18),.002,1))
for i,x in enumerate((hx+.078,hx-.078)):
    d=lathe('dial','gauge',[(.0525,0),(0,0)],32,'u',[x,.7485,.848],face=1);v=d.v-np.array([x,.7485,.848]);d.uv=np.c_[(-v[:,0]/.105+.5)*.5+.5*i,v[:,2]/.105+.5];add(d)
    add(lathe('dial_rim','chrome',[(.0535,-.002),(.0535,.007),(.0555,.008),(.0575,.006),(.0575,-.002)],32,'u',[x,.7485,.848],face=None))
    for a in(0,1):
        t=(-2.2 if i==0 else -2.35);nd=box('needle','pale',[0,0,.018],(.0022,.0015,.052),.0004,1);nd.rot('u',-t).move(x,.7535,.848);add(nd);break
    add(lathe('needle_hub','plastic',[(.006,0),(.005,.005),(0,.005)],12,'u',[x,.752,.848],face=1))
# vents, wireless, heater, tray, glovebox
def vent(x,z,w,h):
    u=.7165
    add(box('vent_frame','plastic',[x,u,z],(w,.016,h),.005,2))
    P=rnd([[-w/2+.008,-h/2+.008],[w/2-.008,-h/2+.008],[w/2-.008,h/2-.008],[-w/2+.008,h/2-.008]],.004);q=dense(P,.05);add(sweep('vent_bright','chrome',np.c_[x+q[:,0]*-1,np.full(len(q),u+.0078),z+q[:,1]],np.tile([0,1.,0],(len(q),1)),bead(.0022,.0014,0,3),True))
    add(box('vent_dark','under',[x,u+.0072,z],(w-.02,.0025,h-.02),.0004,1))
    for k in range(4):add(box('vent_slat','plastic',[x,u+.0095,z-h/2+.016+k*(h-.032)/3],(w-.022,.004,.0035),.001,1))
vent(.030,.770,.115,.052);vent(-.110,.770,.115,.052)
add(box('stack','dash',[-.04,.700,.637],(.275,.085,.20),.012,2))
add(box('radio_surround','plastic',[-.04,.7435,.700],(.235,.008,.085),.003,1))
q=dense(rnd([[-.105,-.030],[.105,-.030],[.105,.030],[-.105,.030]],.004),.08);add(sweep('radio_edge','chrome',np.c_[-.04-q[:,0],np.full(len(q),.7475),.700+q[:,1]],np.tile([0,1.,0],(len(q),1)),bead(.0024,.0016,0,3),True))
g=box('radio_scale','gauge2',[-.04,.7485,.709],(.118,.003,.026),.0008,1);g.uv=np.c_[-(g.v[:,0]+.04)/.118+.5,(g.v[:,2]-.709)/.026+.5];add(g)
for x in(-.125,.045):add(lathe('radio_knob','pale',[(.0135,.0),(.0135,.010),(.0115,.0135),(0,.0135)],18,'u',[x,.748,.702],face=1));add(lathe('radio_ring','chrome',[(.0165,0),(.0165,.003),(.0135,.003)],18,'u',[x,.748,.702],face=1))
for i in range(5):add(box('radio_key','plastic',[-.084+i*.022,.7505,.6815],(.0195,.008,.011),.002,1))
add(box('tray','plastic',[-.04,.7435,.618],(.205,.004,.055),.002,1))
add(box('glove','dash',[-.42,.716,.672],(.42,.03,.115),.010,2));add(box('glove_latch','plastic',[-.42,.7325,.712],(.05,.005,.016),.002,1))
# ---- steering wheel, column, stalks
wc=np.array([hx,.905,.868]);tl_=.47
def onwheel(p):p.rot('x',tl_,(0,0,0)).move(*wc);add(p);return p
a=np.linspace(0,2*pi,37)[:-1];ring=np.c_[.186*np.cos(a),0*a,.186*np.sin(a)]
onwheel(sweep('wheel_rim','plastic',ring,np.tile([0,1.,0],(36,1)),circle(.0118,9),True,sharp=180))
for sx in(-1,1):
    onwheel(sweep('spoke','plastic',np.array([[sx*.03,-.016,.004],[sx*.09,-.010,.0],[sx*.150,-.003,-.004],[sx*.180,0,-.006]]),np.tile([0,1.,0],(4,1)),[(.019,-.004),(.017,.004),(-.017,.004),(-.019,-.004),(.019,-.004)],False,sharp=30))
    onwheel(box('spoke_slot','under',[sx*.10,-.0042,-.001],(.075,.003,.011),.001,1))
onwheel(cushion('boss','plastic',[0,-.004,-.004],(.118,.034,.066),.014,2,2))
onwheel(lathe('column','plastic',[(.030,-.24),(.036,-.03),(.030,-.018)],16,'u',(0,0,0),face=0))
for s_,a_ in((1,.25),(-1,.1)):onwheel(tube('stalk','plastic',[[s_*.03,-.06,.01],[s_*.10,-.055,.02],[s_*.175,-.045,.03+a_*.03]],.0052,6,6))
# ---- pedals, lever, brake
for x in(.44,.335,.235):add(box('pedal','rubber',[x,.60,.42],(.05,.014,.07),.004,1).rot('x',.0));add(tube('pedal_arm','plastic',[[x,.585,.44],[x,.50,.62]],.007,6))
gx,gu=0,.985
add(box('gaiter_base','plastic',[gx,gu,.405],(.105,.125,.012),.004,2));gp=[(.050,0),(.0505,.010),(.044,.016),(.0445,.026),(.036,.031),(.0365,.041),(.027,.046),(.0275,.055),(.018,.061),(.010,.066)]
add(lathe('gaiter','rubber',gp,20,'z',[gx,gu,.409],sharp=75));add(tube('lever','plastic',[[gx,gu,.46],[gx,gu-.006,.55],[gx,gu-.016,.60]],.0062,8));add(cushion('knob','plastic',[gx,gu-.018,.622],(.038,.038,.056),.0185,3,1))
add(tube('handbrake','plastic',[[0,1.42,.415],[0,1.33,.445],[0,1.22,.475]],.013,10,5));add(lathe('handbrake_button','chrome',[(.007,-.012),(.007,0)],10,'u',[0,1.218,.476],face=None))
# ---- mirror, visors
rz=roofz(0,.93)-.032
add(cushion('mirror_foot_in','plastic',[0,.935,rz-.006],(.052,.045,.018),.007,2,1));add(tube('mirror_arm','plastic',[[0,.935,rz-.01],[0,.955,rz-.045],[0,.985,rz-.072]],.0075,8,5))
mh=cushion('mirror_case','plastic',[0,0,0],(.232,.022,.066),.0105,2,1);mg=box('mirror_in','mirror',[0,.0105,0],(.215,.0016,.051),.0007,1)
for p in(mh,mg):p.rot('x',.12).move(0,.995,rz-.098);add(p)
for sx in(-1,1):
    c=np.array([sx*.30,1.005,0.]);z=roofz(np.array(.30),np.array(1.0))-.047;p=cushion('visor','headliner2',[0,0,0],(.40,.175,.020),.0095,2,1);p.rot('x',.06).rot('u',sx*.055).move(c[0],c[1],z);add(p)
    for d in(-.165,.165):
        zz=roofz(np.array(abs(c[0]+sx*d)),np.array(.915))-.040;add(box('visor_clip','chrome',[c[0]+sx*d,.918,zz],(.022,.012,.014),.004,1))
# ---- seats
def lean(p,a,about):return p.rot('x',a,about)
def seat(cx):
    q=[];pv=np.array([0,1.30,.47]);a=-.24
    def back_shape(P,D):
        P=P.copy();x,y,z=P.T;w=1-.20*smooth(z,.05,.29)*1.;P[:,0]=x*w;f=np.exp(-(x/.15)**2);P[:,1]=y+np.where(y<0,.020*f*smooth(z,-.26,-.1),.006*f)+.012*np.cos(z*5);return P
    XC=.158
    def sb(P,D):
        P=back_shape(P,D);x,y,z=P.T;k=np.exp(-(x/.17)**8);P[:,1]+=-.005*np.abs(np.sin(z/.123*pi))*(D[:,1]<-.5)*k;return P
    b=cushion('seat_back','vinyl',[0,1.335,.755],(.470,.125,.560),.052,3,([-.183,-XC,-.06,.06,XC,.183],1,13),sb,sharp=180)
    wz=lambda z:1-.20*smooth(z-.755,.05,.29)
    bb,cb=split(b,lambda x,u,z:abs(x)<XC*wz(z)+.001,'seat_cloth','cloth')
    q+=[lean(bb,a,pv),lean(cb,a,pv)]
    # piping down both seams, over the top, and across the back
    zz=np.linspace(-.27,.228,9);t=np.linspace(0,pi/2,5)[1:];cs=lambda z:.012*np.cos(z*5);ff=np.exp(-(XC/.15)**2)
    for sx in(-1,1):
        L=[(1.335+.0648+.012*np.cos(z*5)+.006*np.exp(-(XC/.15)**2),z) for z in zz]+[(1.335+.0105+.0548*np.cos(k)+cs(.228+.0548*np.sin(k))+.006*ff,.228+.0548*np.sin(k)) for k in t]+[(1.335-.0105-.0548*np.sin(k)+cs(.228+.0548*np.cos(k))+.02*ff,.228+.0548*np.cos(k)) for k in t]+[(1.335-.0648+.012*np.cos(z*5)+.020*np.exp(-(XC/.15)**2),z) for z in zz[::-1]]
        P=np.array([(sx*XC*(1-.20*smooth(z,.05,.29)),y,z+.755) for y,z in L]);q.append(lean(tube('seat_piping','vinyl',P,.0042,5),a,pv))
    xs_=np.linspace(-XC,XC,9);w_=1-.20*smooth(.196,.05,.29);P=np.c_[xs_*w_,1.335+.0648+.012*np.cos(.98)+.006*np.exp(-(xs_/.15)**2),np.full(9,.951)];q.append(lean(tube('seat_piping','vinyl',P,.0042,5),a,pv))
    def base_shape(P,D):
        P=P.copy();x,y,z=P.T;P[:,2]=z-np.where(z>0,.018*np.exp(-(x/.14)**2),0)+np.where(z>0,.03*smooth(-y,0,.26),0);return P
    def bs(P,D):
        P=base_shape(P,D);x,y,z=P.T;P[:,2]+=-.006*np.abs(np.sin(y/.102*pi))*(D[:,2]>.5)*np.exp(-(x/.17)**8);return P
    q+=split(cushion('seat_base','vinyl',[0,1.09,.440],(.490,.520,.150),.055,3,([-.19,-.165,-.06,.06,.165,.19],10,1),bs,sharp=180),lambda x,u,z:abs(x)<.166 and z>.42,'seat_cloth','cloth')
    # headrest: vinyl ends and piping about a cloth middle, on its two pins
    def hr(P,D):
        P=P.copy();P[:,1]+=.012*(P[:,0]/.13)**2;P[:,0]*=1-.10*smooth(-P[:,2],0,.08);return P
    h=split(cushion('headrest','vinyl',[0,1.352,1.150],(.262,.092,.138),.038,4,([-.093,-.05,0,.05,.093],1,2),hr,sharp=180),lambda x,u,z:abs(x)<.1055*(1-.10*smooth(1.150-z,0,.08))+.0005 if False else abs(x)<.104,'headrest_cloth','cloth')
    for sx in(-1,1):
        zz=np.linspace(0,2*pi,25)[:-1];rx,rz_=.0455,.0685;cc=np.sign(np.cos(zz))*np.abs(np.cos(zz))**.55*rx;ss=np.sign(np.sin(zz))*np.abs(np.sin(zz))**.55*rz_
        x=.1045*sx*(1-.10*smooth(-ss,0,.08));h.append(tube('headrest_piping','vinyl',np.c_[x,1.352+cc+.012*(.1045/.13)**2,1.150+ss],.0036,5,closed=True))
        h.append(tube('headrest_pin','chrome',[[sx*.062,1.352,1.02],[sx*.062,1.352,1.12]],.0062,10));h.append(lathe('headrest_collar','plastic',[(.016,1.018),(.016,1.026),(.010,1.030)],16,'z',[sx*.062,1.352,0]))
    for p in h:lean(p,a+.03,pv);q.append(p)
    q.append(box('seat_rail','under',[0,1.08,.335],(.40,.46,.07),.01,1))
    for p in q:p.move(cx)
    return q
for p in seat(.315):add(p,True)
# rear bench
def pleat(P,D,ax,face):return .005*np.abs(np.sin(P[:,0]/.085*pi))
rb=cushion('bench_back','cloth',[0,2.09,.745],(1.10,.12,.53),.045,3,(18,1,3),lambda P,D:np.c_[P[:,0],P[:,1]-.006*np.abs(np.sin(P[:,0]/.135*pi))*(D[:,1]<-.3),P[:,2]],sharp=180);lean(rb,-.30,(0,2.05,.50));add(rb)
add(cushion('bench_base','cloth',[0,1.80,.455],(1.12,.50,.16),.055,3,(18,3,1),lambda P,D:np.c_[P[:,0],P[:,1],P[:,2]+(.006*np.abs(np.sin(P[:,0]/.135*pi))+.025*smooth(-P[:,1],0,.24))*(D[:,2]>.3)],sharp=180))
add(box('bench_plinth','carpet',[0,1.80,.335],(1.10,.46,.08),.01,1))
add(box('shelf','carpet',[0,2.50,.880],(1.20,.46,.014),.004,1))
# belts on the door posts
for sx in(1,):
    P,N=surf(sideC,np.linspace([1.632,1.255],[1.655,.42],8),-.040);add(sweep('belt','rubber',P,-N,[(.022,0),(.022,.0016),(-.022,.0016),(-.022,0),(.022,0)],False),True);add(cushion('belt_ring','plastic',P[0]-N[0]*.006,(.012,.06,.034),.005,2,1),True)
