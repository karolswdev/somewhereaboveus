# Glass, rubber, bright work, lamps, bumpers, wipers, wheels.
from body import *
def surf(chart,p,off=0.):return chart.at(np.asarray(p,float),off)
def bead(w,h,s0=0.,n=5,base=0.):
    """A half-round strip w wide and h high, centred at s0."""
    t=np.linspace(0,pi,n);c=[(s0+w/2,base),*[(s0+w/2*np.sign(np.cos(a))*abs(np.cos(a))**.7,base+h*(.35+.65*np.sin(a))) for a in t],(s0-w/2,base),(s0+w/2,base)];return np.array(c)
def loop(name,mat,chart,p,prof,off=0.,both=False,step=.11,**k):
    q=dense(ccw(np.asarray(p)),step);P,N=surf(chart,q,off);return add(sweep(name,mat,P,N,prof,True,**k),both)

# ---- windscreen
zb=lambda x:.9455-.055*x*x
zt_=lambda x:1.331-.030*x*x
xs=np.linspace(-.640,.640,15);xt=np.linspace(.500,-.500,13)
wsl=rnd(np.vstack([np.c_[xs,zb(xs)],np.c_[xt,zt_(xt)]]),[.045 if i in(0,14,15,27) else 0 for i in range(28)])
add(panel('screen','glass',wsC,inset(ccw(wsl),.004),h=.11,r=0,off=.001,skip=(0,)))
loop('screen_rubber','rubber',wsC,wsl,bead(.026,.010,.001,4,-.006))
loop('screen_bright','chrome',wsC,wsl,bead(.0115,.0065,.0045,5,.0025))
# the pillar between the screen and the rail
k=22;t=np.linspace(-.055,1,k);e1=np.c_[.652-.147*t,.914+.413*t]
P1,N1=surf(wsC,e1,-.003);rl=spline(np.vstack([[.466,.862],[.488,.884],rail[:6]]),k);P2,N2=surf(sideC,rl,.0)
m=7;V=[];w=np.linspace(0,1,m)
for i in range(k):
    for q in w:
        c=P1[i]*(1-q)+P2[i]*q;n=N1[i]*(1-q)+N2[i]*q;V.append(c+n/np.linalg.norm(n)*(.020*4*q*(1-q)*.55))
F=[(i*m+a,(i+1)*m+a,(i+1)*m+a+1,i*m+a+1) for i in range(k-1) for a in range(m-1)]
pil=Part('pillar','paint',V,F,None,np.array([[a*.05/m,i*.6/k] for i in range(k) for a in range(m)]),60);orient(pil,np.repeat(N1+N2,m,0));add(pil,True)
# ---- drip rail: up the pillar, along the roof, round the back of it and down the other side
s1,ns=surf(sideC,spline(np.vstack([[.490,.886],rail]),46),.002);ns=ns*.8+np.array([0,0,.35])
xb=np.linspace(.500,-.500,11);bk=np.c_[xb,2.430-.075*np.abs(xb)**2.2,1.343-.030*(np.abs(xb)/.53)**2.5];nb=np.tile([0,.9,.42],(11,1))
L=np.vstack([s1[:-1],bk,(s1[:-1]*[-1,1,1])[::-1]]);N=np.vstack([ns[:-1],nb,(ns[:-1]*[-1,1,1])[::-1]])
add(sweep('rail','chrome',L,N,bead(.013,.0085,0,5),False))
# and the roof's own edge turned down under it, behind the tailgate's top: no line there looks through into the car
xe=np.linspace(.515,-.515,11);be=np.c_[xe,2.421-.075*np.abs(xe)**2.2,1.341-.032*(np.abs(xe)/.53)**2.5]
add(sweep('roof_edge','paint',be,np.tile([0,.70,.72],(11,1)),[(.021,-.0008),(.021,0),(-.006,0),(-.006,-.0008),(.021,-.0008)],False))
for sg in(1,-1):
    q=(s1*[sg,1,1])[:-4];nn=(ns*[sg,1,1])[:-4];add(sweep('rail_shadow','rubber',q-nn*.001,nn,bead(.016,.004,.008*sg*(1 if sg>0 else 1),4),False))
# ---- door glass and frame
loop('door_rubber','rubber',sideC,wf,bead(.022,.006,-.007,3,-.006),both=True)
add(panel('door_glass','glass',sideC,inset(wf,.010),h=.15,r=0,off=-.008,skip=(0,)),True)
def strip(name,mat,chart,a,b,prof,n=12,both=True,off=0.):
    q=np.linspace(a,b,n);P,N=surf(chart,q,off);return add(sweep(name,mat,P,N,prof,False),both)
strip('division','rubber',sideC,B((900,262))[0],B((873,772))[0],bead(.017,.010,0,4,-.010),8)
strip('waist','chrome',sideC,B((412,788))[0],C((208,786))[0],bead(.0155,.009,0,5),20)
strip('waist_seal','rubber',sideC,B((420,776))[0],C((180,775))[0],bead(.012,.005,0,3,-.004),16)
# ---- quarter glass
loop('quarter_rubber','rubber',quartC,qw,bead(.024,.007,-.008,3,-.006),both=True)
loop('quarter_bright','chrome',quartC,qw,bead(.0115,.008,.002,4),both=True)
add(panel('quarter_glass','glass',quartC,inset(ccw(qw),.012),h=.16,r=0,off=-.006,skip=(0,)),True)
# ---- back glass
loop('back_rubber','rubber',backC,rw,bead(.026,.008,-.008,3,-.006))
loop('back_bright','chrome',backC,rw,bead(.0115,.0085,.003,5))
add(panel('back_glass','glass',backC,inset(ccw(rw),.012),h=.11,r=0,off=-.005,skip=(0,)))
# ---- the strip along the side
z0=.6745
for i,(a,b) in enumerate([(-.447,.4665),(.4835,1.6515),(1.669,2.926)]):
    ch=sideC;n=max(6,int((b-a)/.085));q=np.c_[np.linspace(a,b,n),np.full(n,z0)];P,N=surf(quartC0 if i==2 else sideC0,q)
    add(sweep(f'strip{i}','rubber',P,N,[(.0195,0),(.0195,.006),(.015,.0085),(-.015,.0085),(-.0195,.006),(-.0195,0),(.0195,0)],False),True)
    q2=q+[[.004,0]]*(n-1)+[[-.004,0]] if False else q
    P,N=surf(quartC0 if i==2 else sideC0,q[ :]);P[0]+=(P[1]-P[0])*.1;P[-1]+=(P[-2]-P[-1])*.1
    add(sweep(f'strip_top{i}','chrome',P,N,bead(.0105,.0042,-.0115,5,.0068),False),True)
    add(sweep(f'strip_low{i}','chrome',P,N,bead(.0036,.0022,.0115,4,.0072),False),True)
# ---- door handle, its lock, the tailgate's handle
def onside(u,z,h):
    P,N=surf(sideC,[[u,z]]);return P[0]+N[0]*h,N[0]
for u0,u1,z,both in[(1.425,1.6155,.8205,True)]:
    q=np.linspace([u0,z],[u1,z],14);P,N=surf(sideC,q);s=np.linspace(0,1,14);lift=.0165*np.minimum(1,np.minimum(s,1-s)*9)**.5+.006;P+=N*lift[:,None]
    add(sweep('handle','chrome',P,N,[(.013,-.004),(.0145,.002),(.012,.0075),(.004,.0095),(-.006,.0092),(-.013,.006),(-.0155,0),(-.0135,-.005),(.013,-.004)],False,sharp=50),True)
    for u in(u0+.006,u1-.012):
        c,n=onside(u,z,.008);add(cushion('handle_foot','chrome',c,(.022,.030,.031),.007,1,1),True)
    c,n=onside(u1-.016,z,.0225);add(lathe('handle_lock','plastic',[(.0052,0),(.0052,.0022),(0,.0022)],12,'x',c,face=1),True)
c0,n0=surf(backC,[[0,.7675]]);P,N=surf(backC,np.linspace([-.106,.7675],[.106,.7675],12),.004)
add(sweep('boot_handle','chrome',P,N,[(.018,0),(.018,.008),(.012,.014),(-.008,.016),(-.017,.012),(-.018,0),(.018,0)],False,sharp=28))
add(lathe('boot_lock','chrome',[(.0125,0),(.0125,.019),(.010,.0205),(.0075,.0195),(0,.0195)],20,'u',c0[0],face=1));add(box('boot_key','plastic',c0[0]+[0,.0198,0],(.0018,.001,.009),.0003,1))
# ---- mirrors
c,n=onside(.622,.8705,.003);add(cushion('mirror_foot','chrome',c,(.012,.085,.026),.0058,2,2,f=lambda P,D:P*np.c_[np.ones(len(P)),1-.25*(P[:,2]>0),np.ones(len(P))]),True)
hd=np.array([.846,.690,.988]);st=c+[.004,0,.006]
add(tube('mirror_stalk','chrome',[st,st+(hd-st)*.35+[0,.002,-.006],hd-[.014,0,.012]],.0062,8,8),True)
prof=[(0,-.026),(.014,-.0245),(.027,-.0195),(.038,-.011),(.0455,.001),(.0475,.009),(.0470,.0125),(.0445,.0135),(.0440,.0105)]
add(lathe('mirror_head','chrome',prof,24,'u',hd),True);add(lathe('mirror_glass','mirror',[(.0442,.0108),(0,.0118)],30,'u',hd,face=1),True)
# ---- grille, lamps
def fn(x,z,o=0.):P,N=surf(frontC,np.c_[np.atleast_1d(x),np.atleast_1d(z)*np.ones(len(np.atleast_1d(x)))],o);return P,N
zl,zh=.5555,.7345
add(panel('grille_back','under',frontC,np.array([[-.735,zl-.01],[.735,zl-.01],[.735,zh+.03],[-.735,zh+.03]]),h=.12,r=0,off=-.075,skip=(0,)))
X=np.linspace(-.394,.394,17)
for z in np.linspace(zl+.0125,zh-.0105,9):
    P,N=fn(X,z,-.006);add(sweep('slat','plastic',P,np.tile([0,-1,0.],(17,1)),[(.0052,-.030),(.0052,-.002),(.0030,.0005),(-.0030,.0005),(-.0052,-.003),(-.0036,-.030),(.0052,-.030)],False,sharp=30))
for x in(-.396,-.2,0,.2,.396):
    P,N=fn([x,x],[zl,zh],-.018 if abs(x)<.3 else -.004);add(sweep('grille_post','plastic',P,np.tile([0,-1,0.],(2,1)),[(.004,-.03),(.004,0),(-.004,0),(-.004,-.03),(.004,-.03)],False))
P,N=fn(np.linspace(-.655,.655,21),zh+.0035,-.004);add(sweep('grille_top','plastic',P,N,bead(.012,.004,0,3,-.012),False))
P,N=fn(np.linspace(-.655,.655,21),zl-.0005,-.004);add(sweep('grille_low','plastic',P,N,bead(.009,.004,0,3,-.012),False))
lx0,lx1,lz0,lz1=.4095,.6515,zl+.0055,zh-.0055
lamp=rnd([[lx0,lz0],[lx1,lz0],[lx1,lz1],[lx0,lz1]],.021)
loop('lamp_bright','chrome',frontC,inset(lamp,.005),bead(.0115,.008,0,5,.001),both=True)
loop('lamp_case','plastic',frontC,inset(lamp,.004),[(-.004,.001),(.0075,.001),(.0075,-.05),(-.004,-.05),(-.004,.001)],both=True)
cx,cz=(lx0+lx1)/2,(lz0+lz1)/2
def dome(a,b):return .0065*(1-((a-cx)/.125)**2)*(1-((b-cz)/.09)**2)
add(panel('lamp_lens','lens',frontC,inset(lamp,.010),h=.035,r=0,off=.002,bump=dome,skip=(0,),atlas='lens'),True)
# reflector: a bowl squared off by the lamp's shape
ang=np.linspace(0,2*pi,33)[:-1];rim=np.stack([np.interp(ang,np.unwrap(np.arctan2(*(inset(lamp,.010)-[cx,cz]).T[::-1])) if False else ang,ang)],1)
q=dense(inset(ccw(lamp),.0125),.008);a=np.arctan2(q[:,1]-cz,q[:,0]-cx);o=np.argsort(a);R=np.interp(ang,np.r_[a[o]-2*pi,a[o],a[o]+2*pi],np.tile(np.hypot(*(q-[cx,cz]).T)[o],3))
Pc,_=fn([cx],cz);V=[];rs=np.linspace(0,1,9)[1:];d=lambda r:-.052+.044*r*r
bowl=[np.array([cx,Pc[0][1]-d(0),cz])]
for r in rs:
    for i,t in enumerate(ang):
        rr=R[i]*r;x=cx+rr*np.cos(t);z=cz+rr*np.sin(t);uu=fn([x],z)[0][0][1];bowl.append([x,uu-(d(rr/.13) if rr/.13<1 else d(1)),z])
for i,t in enumerate(ang):
    x=cx+R[i]*np.cos(t);z=cz+R[i]*np.sin(t);bowl.append([x,fn([x],z)[0][0][1]+.001,z])
F=[(0,1+i,1+(i+1)%32) for i in range(32)]+[(1+j*32+i,1+(j+1)*32+i,1+(j+1)*32+(i+1)%32,1+j*32+(i+1)%32) for j in range(8) for i in range(32)]
b=Part('lamp_bowl','reflector',bowl,F,None,np.array(bowl)[:,[0,2]],60);orient(b,np.tile([0,-1,0.],(len(bowl),1)));add(b,True)
# amber, round the corner
corner=Chart(Fbon,wrap(.62,.10,-.36,-1),.5)
def ribs(p):return p
ta,tb=.6565,.7105
amb=rnd([[ta,zl+.0035],[tb,zl+.0035],[tb,zh-.0025],[ta,zh-.0025]],.007)
for s,nm in((1,'_l'),(-1,'_r')):
    pass
add(panel('indicator','amber',corner,amb,h=.02,r=.003,depth=.010,lip=0,off=.004,atlas='lens'),True)
loop('indicator_seat','rubber',corner,amb,bead(.008,.004,.0025,3,-.006),both=True)
# ---- tail lamps
tl=Chart(Fq,wrap(.64,.10,2.80,1),.5)
o_=rnd([[.6345,.5795],[.7045,.5795],[.7045,.7605],[.6345,.7605]],.014)
flip2=lambda p:p  # the wrap chart runs from the car's right to its left as seen from behind: mirrored below
def tail(name,mat,p,**k):
    # Seen from behind the chart's a runs against the eye; turn it so that its outline keeps the body on the left.
    c=Chart(Fq,lambda a,b:wrap(.64,.10,2.80,1)(-a,b),.5);q=np.asarray(p,float)*[-1,1];return panel(name,mat,c,q,**k)
c_=Chart(Fq,lambda a,b:wrap(.64,.10,2.80,1)(-a,b),.5)
loop('tail_bright','chrome',c_,o_*[-1,1],bead(.009,.012,0,5,-.003),both=True)
i_=.0055;x0,x1=.6345+i_,.7045-i_
add(tail('tail_amber','amber',rnd([[x0,.7015],[x1,.7015],[x1,.7605-i_],[x0,.7605-i_]],[.002,.002,.010,.010]),h=.02,r=.002,depth=.01,lip=0,off=.006,atlas='lens'),True)
rev=rnd([[x0+.003,.5905],[x0+.033,.5905],[x0+.033,.6325],[x0+.003,.6325]],.003)
add(tail('tail_red','red',rnd([[x0,.5795+i_],[x1,.5795+i_],[x1,.7000],[x0,.7000]],[.010,.010,.002,.002]),holes=[rev*[-1,1]],h=.02,r=.002,depth=.01,lip=0,off=.006,atlas='lens'),True)
add(tail('tail_clear','clear',inset(ccw(rev),.0006),h=.02,r=.0015,depth=.01,lip=0,off=.0055,atlas='lens'),True)
# ---- bumpers
def bumper(name,x1,u1,uend,zc,sg,bow):
    # Plan: along the front, round the corner, back along the side.
    r=.075;c=[[-x1,uend],[-x1,u1+bow*sg*-1]] ;p=[]
    f=np.linspace(-x1+r,x1-r,15);front=np.c_[f,u1-sg*bow*np.abs(f/(x1-r))**2.6]
    a=np.linspace(0,pi/2,7);k=front[-1];cor=np.c_[k[0]+r*np.sin(a),k[1]-sg*(r-r*np.cos(a))]
    sd=np.linspace(cor[-1],[x1-.012,uend],5)[1:];half=np.vstack([cor[1:],sd])
    q=np.vstack([half[::-1]*[-1,1],front,half]);
    if sg>0:q=q[::-1]
    P=np.c_[q,np.full(len(q),zc)];T=np.gradient(P,axis=0);N=np.cross([0,0,1.],T)*-1;N/=np.linalg.norm(N,axis=1)[:,None]
    if (N[len(N)//2]@[0,sg,0])<0:N=-N
    # s is down when travelling left to right seen from outside.
    H=.112
    def sec(z0,z1,h,bul,back=-.035):
        s=np.array([-1,-.93,-.72,-.3,.3,.72,.93,1]);return np.array([(-z0,back),*[(-(z0+(z1-z0)*(v+1)/2),h+bul*(1-abs(v)**4)-.006*(abs(v)>.99)) for v in s],(-z1,back),(-z0,back)])
    add(sweep(name+'_top','chrome',P,N,sec(.018,.056,.002,.008),False,sharp=60))
    add(sweep(name+'_low','chrome',P,N,sec(-.054,-.024,.0,.009),False,sharp=60))
    add(sweep(name+'_band','plastic',P,N,sec(-.0255,.0195,.007,.0045,-.03),False,sharp=60))
    add(sweep(name+'_back','under',P,N,[(.050,-.03),(.050,-.034),(-.050,-.034),(-.050,-.03),(.050,-.03)],False))
    for x in(-1,1):
        X=.722*x;uu=np.interp(abs(X),front[:,0][7:],front[:,1][7:]) if abs(X)<x1-r else u1-sg*bow
        add(cushion(name+'_guard','plastic',[X,uu+sg*.004,zc+.001],(.082,.056,.122),.014,2,2))
bumper('bumper_f',.798,-.592,-.356,.460,-1,.028)
bumper('bumper_r',.806,3.004,2.795,.472,1,.030)
# ---- plates
def plate(name,x,u,z,w,h,tilt,sg):
    p=box(name,'plate',[0,0,0],(w,.003,h),.0012,1);p.uv=np.c_[(p.v[:,0]*(-sg)/w+.5),(p.v[:,2]/h+.5)]
    p.rot('x',tilt).move(x,u,z);add(p)
    for a in(-1,1):
        s=lathe(name+'_screw','steel',[(.0045,0),(.004,.0018),(0,.0022)] if sg>0 else [(0,-.0022),(.004,-.0018),(.0045,0)],10,'u',[a*(w/2-.02),sg*.0015,0]);s.rot('x',tilt).move(x,u,z);add(s)
plate('plate_f',0,-.560,.338,.52,.112,-.17,-1)
plate('plate_r',0,2.9785,.632,.52,.112,.055,1)
# ---- wipers, half way over: pivots on the scuttle, arms lying a little off the glass
nodes={};axes={}
gN=np.array(fws.__call__ and [0,-.69,.728]);gN=gN/np.linalg.norm(gN)
DOWN,UP=1.38,.12
def wiper(name,x0,x1,ang,L,B0):
    z0=zb(x0)-.012;p0=np.array([x0,ws(x0,z0)-.030,z0+.002]);nodes[name]=p0.tolist()
    def on(x,z,o):P,N=surf(wsC,[[x,z]],o);return P[0]
    d=np.array([np.sin(ang),np.cos(ang)*.69]) # over the glass, in x and z
    # Where its tip lies on the glass, from the foot of the stroke to the top of it: nine places, seen from the pivot.
    way=[]
    for a in np.linspace(-DOWN,-UP,9):v=on(x0+np.sin(a)*(L+B0*.6),z0+.012+np.cos(a)*.69*(L+B0*.6),.0045)-p0;way.append((v/np.linalg.norm(v)).tolist())
    axes[name]=way
    tip=np.array([x0,z0+.012])+d*L;P=[p0+[0,0,.012],on(x0+d[0]*.10,z0+.012+d[1]*.10,.024),on(x0+d[0]*L*.55,z0+.012+d[1]*L*.55,.026),on(*tip,.019)]
    q=[lathe(name+'_boss','plastic',[(0,.022),(.009,.021),(.0125,.014),(.0135,0)],16,'z',p0,face=1),
       sweep(name+'_arm','plastic',spline(P,10),np.tile(gN,(10,1)),[(.0062,-.002),(.0058,.0025),(-.0058,.0025),(-.0062,-.002),(.0062,-.002)],False)]
    bl=[]
    for v in np.linspace(-1,1,13):
        c=tip+d*(v*B0+.0);bl.append(on(c[0],c[1],.0045))
    bl=np.array(bl);q.append(sweep(name+'_blade','rubber',bl,np.tile(gN,(13,1)),[(.0011,-.0045),(.0042,.003),(.0042,.0055),(-.0042,.0055),(-.0042,.003),(-.0011,-.0045),(.0011,-.0045)],False))
    br=[bl[i]+gN*h for i,h in((1,.007),(3,.012),(6,.016),(9,.012),(11,.007))];q.append(sweep(name+'_bow','plastic',spline(br,12),np.tile(gN,(12,1)),[(.0036,-.0012),(.0036,.0012),(-.0036,.0012),(-.0036,-.0012),(.0036,-.0012)],False))
    q.append(box(name+'_clip','plastic',bl[6]+gN*.016,(.011,.030,.010),.002,1).rot('z',0))
    for p in q:p.node=name;add(p)
# Seen by the driver both lean to the car's right as they rise.
wiper('wiper_a',.372,0,-.92,.335,.215)
wiper('wiper_b',-.085,0,-.92,.335,.215)
for x in(-.2,.2):add(cushion('washer','plastic',[x,.18,bonnet(np.array(x),np.array(.18))+.003],(.018,.022,.010),.0045,2,1))
# ---- exhaust
add(tube('exhaust','steel',[[.42,2.45,.205],[.44,2.70,.213],[.445,2.865,.212]],.0235,16,8))
add(lathe('exhaust_in','under',[(0,.0012),(.0190,.0012)],14,'u',[.445,2.8665,.212],face=1))

add(cushion('silencer','under',[.36,2.36,.262],(.22,.42,.10),.045,2,1))
# ---- wheels
def wheel(cx,cu,sg=1):
    """Built for the car's left, its outer face to +x."""
    q=[]
    half=[(.1865,.0600),(.1935,.0690),(.1995,.0718),(.2015,.0738),(.2045,.0728),(.222,.0790),(.240,.0808),(.2425,.0822),(.2455,.0808),(.258,.0780),(.2700,.0715),(.2800,.0635),(.2862,.0540),(.2885,.0400),(.2900,.0120)]
    prof=half[::-1];prof=[(.20,-.0715),(.240,-.0808),(.2700,-.0715),(.2862,-.0540)]+[(r,-a) for r,a in half[13:]]+prof
    ty=lathe('tyre','tyre',prof,44,'x',(0,0,0),40,face=0);L_=ty.uv[:,1].max();ty.uv=np.c_[np.repeat(np.arange(44)/22.,len(prof)),ty.uv[:,1]/L_];ty.wrapu=True;q.append(ty)
    rim=[(.150,-.050),(.168,-.058),(.176,-.066)]
    q.append(lathe('rim','steel',[(.1435,.0315),(.1480,.0290),(.1530,.0290),(.1575,.0335),(.1620,.0420),(.1680,.0475),(.1730,.0520),(.1765,.0590),(.1800,.0650),(.1850,.0688),(.1890,.0700),(.1912,.0680),(.1912,.0640),(.1865,.0600)],40,'x',sharp=50,face=1))
    q.append(lathe('rim_in','under',[(.150,-.055),(.150,.028)],32,'x',face=0))
    hz=pchip([.05,.088,.096,.104,.112,.130,.140,.1435],[.045,.045,.0455,.0480,.0490,.0465,.0385,.0315])
    F_=lambda x,u,z:(x-hz(np.hypot(u,z)));K=1/.125
    disc=Chart(F_,lambda a,b:(np.c_[-.2*one(a),b*np.cos(a*K),b*np.sin(a*K)],np.c_[one(a),0*a,0*a]),.5)
    h=pi/10*.125;sec=np.array([[-h,.086],[0,.086],[h,.086],[h,.100],[h,.115],[h,.130],[h,.1435],[0,.1435],[-h,.1435],[-h,.130],[-h,.115],[-h,.100]])
    slot=rnd([[-.0165,.1155],[.0165,.1155],[.0165,.1345],[-.0165,.1345]],.0065,.02,q=.55)
    one_=panel('disc','steel',disc,sec,[slot],h=.05,r=.0032,depth=.010,lip=0,skip=(0,))
    for i in range(10):
        p=Part('disc','steel',one_.v.copy(),one_.f,one_.n.copy(),one_.uv+[i*.2,0]);p.rot('x',2*pi*i/10+.15);q.append(p)
    q.append(lathe('cap','chrome',[(.0915,.0455),(.0915,.0520),(.0890,.0560),(.0850,.0580),(.0700,.0640),(.0480,.0690),(.0300,.0712),(.0290,.0722),(.0270,.0722),(.0258,.0712),(0,.0722)],28,'x',sharp=40,face=1))
    q.append(lathe('drum','under',[(.135,.0),(.135,.02),(.05,.03),(0,.03)],24,'x',face=1))
    lug=[];
    for p in q:p.move(cx,cu,.29);p.name+=f'_{cu:.0f}'
    return q
for cu in(0,WB):
    for p in wheel(.692,cu):add(p,True)
