# The cleaner's mop and bucket (builder: src/cord/leaks/one.ts, mall): 24 litres on four castors, a down-press wringer hung on one end, the
# mop stood in it, and a floor sign that says nothing.
from forge import *
SHEETS=dict(yellow=dict(size=2048,mats=['tub','sign','water']),rest=dict(size=2048,mats=['grey','zinc','rubber','ash','yarn']))
REACH=.22;GROUND=0.
S=(-1,1);g=np.random.default_rng(6);WX=-.165
def tub():
    A=Heap();R=lambda y,w,d,r:ringed(squircle(w,d,r,9,6),y);f=lambda y:np.clip((y-.10)/.38,0,1)**.9;W_=lambda y:.445+.105*f(y);D_=lambda y:.305+.090*f(y)
    ys=(.128,.16,.21,.27,.33,.38,.42,.455,.482);body=[R(.094,.330,.190,.050),R(.092,.385,.245,.060),R(.097,.418,.278,.070),R(.108,.437,.297,.078)]+[R(y,W_(y),D_(y),.080) for y in ys]
    A.add(loft('tub',body,.0045,cap=(True,False),sharp=60))
    A.add(loft('tub',[R(y,w,d,r) for y,w,d,r in((.4800,W_(.48)-.0085,D_(.48)-.0085,.076),(.4870,W_(.48)-.0070,D_(.48)-.0070,.077),(.4915,W_(.48)+.001,D_(.48)+.001,.080),(.4925,W_(.48)+.011,D_(.48)+.011,.085),(.4895,W_(.48)+.0195,D_(.48)+.0195,.089),(.4820,W_(.48)+.0225,D_(.48)+.0225,.090),(.4660,W_(.48)+.0220,D_(.48)+.0220,.090),(.4635,W_(.48)+.0190,D_(.48)+.0190,.089),(.4650,W_(.48)+.0150,D_(.48)+.0150,.087),(.4740,W_(.48)+.005,D_(.48)+.005,.082))][::-1],sharp=60))
    x=np.linspace(-1,1,34);z=np.linspace(-1,1,24);h=.365;sq=lambda a,b:(a*(W_(h)/2-.004)*np.sqrt(1-.5*(b**2)**5*.35),b*(D_(h)/2-.004)*np.sqrt(1-.5*(a**2)**5*.35));G=np.array([[(sq(a,b)[0],h+.0008*np.sin(a*9+b*5),sq(a,b)[1]) for b in z] for a in x]);A.add(facing(cloth('water',G,sharp=80),(np.array([0,9.,0]),1)))
    # Castors: a boss moulded in the tub, a race, a pressed fork trailing its own way, a grey wheel.
    first=None
    for i,sw in enumerate((.4,-1.1,2.3,.2)):
        C=Heap();C.add(lathe('tub',[(.0,.1190),(.040,.1190),(.036,.1080),(.0335,.1010),(.0330,.0900),(.0310,.0870),(0,.0870)][::-1],26,sharp=40));C.add(lathe('zinc',[(0,.0780),(.0270,.0780),(.0290,.0795),(.0290,.0845),(.0270,.0875),(0,.0875)],24,sharp=40))
        F=Heap();F.add(rbox('zinc',(.046,.0028,.050),.001,1,at=(0,.0770,.004)))
        for s in S:F.add(plate('zinc',rnd([(-.021,.0775),(.029,.0775),(.029,.070),(-.014,.0265),(-.024,.0265),(-.028,.036)],.006,3),.0026,bev=.0006,seg=1).turn('y',pi/2).move(s*.0205+.0013,0,0));F.add(hexnut('zinc',.0062,.004,(s*.0218,.0372,.0195),(s,0,0),.0016))
        w=[(0,-.0105),(.0100,-.0115),(.0120,-.0090),(.0240,-.0085),(.0265,-.0115),(.0335,-.0118),(.0362,-.0095),(.0370,-.005)];F.add(lathe('rubber',w+[(r,-x) for r,x in w[::-1]],30,(0,.0372,.0195),(1,0,0),sharp=40));C.add(F.turn('y',sw))
        if first is None:first=C
        else:
            for p,q in zip(C,first):p.src=q
        A.add(C.move((1 if i&1 else -1)*.165,0,(1 if i&2 else -1)*.098))
    return A
def wringer():
    A=Heap();x0,x1,z1,y0,y1=WX-.091,WX+.112,.158,.400,.632
    ch=rnd([(-.094,-.080),(-.084,-.125),(.100,-.125),(.112,-.080),(.112,.098),(.102,.108),(-.086,.108),(-.094,.098)],.010,3)
    for s in S:A.add(plate('grey',ch*[s,1],.0075,bev=.0018,seg=2).turn('y',0 if s>0 else pi).move(WX,.524,s*z1))
    for x,s in((x0,-1),(x1,1)):
        w=plate('grey',rnd(rect(2*z1-.006,y1-y0),.006,3),.0070,holes=[rnd(rect(2*z1-.060,.020),.008,3)+V(0,h) for h in(-.062,-.022,.018)],bev=.0016,seg=2);A.add(w.turn('y',s*pi/2).move(x,(y0+y1)/2,0))
    A.add(loft('grey',[ringed(squircle(w,d,.014,5,4,(WX+.0095,0)),y) for y,w,d in((.622,.210,.322),(.622,.224,.336),(.626,.228,.340),(.634,.228,.340),(.638,.224,.336),(.638,.206,.318),(.622,.204,.316))],sharp=50))
    A.add(rbox('grey',(.190,.008,.290),.003,1,at=(WX+.0105,.405,0)));A.add(rbox('grey',(.020,.150,.286),.004,2,at=(WX-.060,.50,0)).turn('z',.12,(WX-.060,.50,0)))
    # Straps over the bucket's lip, the shaft, the lever and its sleeve.
    for s in S:
        p=[(0,.455,.2125),(0,.480,.2135),(0,.4965,.2070),(0,.5005,.190),(0,.505,.172),(0,.520,.1652),(0,.555,.1645)]
        for x in(-.052,.052):
            A.add(sweep('zinc',[(WX+x,b,s*c) for a,b,c in spline(p,20)],rect(.034,.0032,.0008,1),up=[(0,.35,s)]*20,step=None,sharp=50))
            for y,z in((.470,.2150),(.538,.1665)):A.add(rivet('zinc',.0088,.0042,(WX+x,y,s*z),(0,0,s),14))
        A.add(lathe('zinc',[(.021,0),(.0225,.002),(.0225,.010),(.019,.0125),(.0125,.0130),(.0125,.0165),(.010,.0185),(0,.0190)],24,(WX,.585,s*(z1+.0005)),(0,0,s),sharp=40))
    A.add(rod('zinc',(WX,.585,-z1),(WX,.585,z1),.0095,14))
    l=[(WX,.585,.1720),(WX-.006,.625,.1735),(WX-.030,.720,.1800),(WX-.058,.830,.1900),(WX-.078,.915,.1980),(WX-.094,.985,.2050)];A.add(tube('zinc',l,.0112,16,smooth_=26,caps='round'))
    s_=spline(l,60)[-26:];d=unit(s_[-1]-s_[-2]);n=len(s_);rr=np.full(n,.0158);rr[:2]=(.0130,.0154);A.add(tube('rubber',np.vstack([s_,s_[-1]+d*.006,s_[-1]+d*.010]),np.r_[rr,.0148,.0100],18,step=None,sharp=50));return A
def mop():
    A=Heap();a=V(WX,.600,.0);d=unit(V(.139,.988,-.050));A.add(lathe('ash',[(.0,.0),(.0190,.0),(.0200,.003),(.0200,.050),(.0185,.056),(.0152,.060),(.0142,.064),(.0140,.30),(.0141,.70),(.0139,1.10),(.0137,1.255),(.0125,1.264),(.0085,1.270),(0,1.272)],22,a-d*.012,d,sharp=40))
    # Cotton: seventy-odd plied yarns, gathered under the collar, over the wringer's edges and down.
    def yarn(pts,r):
        p=spline(np.array(pts),18);p[1:-1]+=np.cumsum(g.normal(0,.0007,(16,3)),0)*np.sin(np.linspace(0,pi,16))[:,None];A.add(tube('yarn',p,np.r_[r*(1+.14*np.sin(np.linspace(0,g.uniform(4,9),16)+g.uniform(0,6))),r*1.10,r*.72],6,step=None,sharp=80))
    for i in range(78):
        way=0 if i<46 else 1 if i<62 else 2;u=g.uniform(-1,1);th=g.uniform(0,2*pi);lay=g.uniform(0,.016);r=g.uniform(.0050,.0064);s0=a+V(.012*np.cos(th),.004,.012*np.sin(th));drop=g.uniform(.09,.255)
        if way<2:
            s=1 if way==0 else -1;x=WX+(.058 if s>0 else .012)+u*(.056 if s>0 else .060);k=.55+.45*abs(u);zc=s*(.170+.004)
            pts=[s0,a+V((x-WX)*.30,.026+lay,s*.045),a+V((x-WX)*.75,.050+lay*.8,s*.110),V(x,.6500+lay,s*.158),V(x+u*.004,.6460+lay*.6,s*(.1785+lay*.7)),V(x+u*.010,.618,s*(.1870+lay)),V(x+u*.014+g.normal(0,.004),.560,s*(.1900+lay+.026*smooth(.56,.60,.50))),V(x+u*.018+g.normal(0,.006),.638-drop*.86-.0,s*(.2200+lay*.8) if drop>.13 else s*(.1950+lay)),V(x+u*.020+g.normal(0,.007),.628-drop,s*(.2245+lay*.8) if drop>.13 else s*(.1960+lay))]
        else:
            z=u*.105;dr=drop*.75;pts=[s0,a+V(.040,.030+lay,z*.4),a+V(.090,.045+lay,z*.85),V(WX+.116,.6480+lay,z),V(WX+.1290+lay*.6,.6360,z),V(WX+.1330+lay,.590,z+g.normal(0,.003)),V(WX+.1330+lay+g.normal(0,.003),.640-dr,z+g.normal(0,.006))]
        yarn(pts,r)
    for i in range(26):
        # What lies in the basket.
        t=i/26*2*pi+g.normal(0,.1);k=g.uniform(.7,1);yarn([a+V(.010*np.cos(t),.004,.010*np.sin(t)),a+V(.040*np.cos(t),.020,.045*np.sin(t)),a+V(.072*np.cos(t)*k,.004,.095*np.sin(t)*k),a+V(.085*np.cos(t+.3)*k,-.045,.120*np.sin(t+.3)*k)],.0058)
    A.add(sweep('yarn',np.c_[.0195*np.cos(q:=np.arange(20)/20*2*pi),0*q+.0,.0195*np.sin(q)]@to(d).T+a+d*.001,circle(.0042,6),closed=True));return A
def sign():
    A=Heap();H=.640;lean=.22;o=[(-.168,0),(-.112,0),(-.106,.022),(-.090,.050),(-.066,.064),(.066,.064),(.090,.050),(.106,.022),(.112,0),(.168,0),(.128,H-.030),(.112,H),(-.112,H),(-.128,H-.030)];o=rnd(o,[.007,.007,.02,.02,.02,.02,.02,.02,.007,.007,.02,.026,.026,.02],4);slot=rnd(rect(.128,.044),.021,6)+V(0,H-.068)
    q=rnd([(-.143,.098),(.143,.098),(.115,H-.118),(-.115,H-.118)],.012,3)
    for s in S:
        L=Heap();L.add(plate('sign',o,.0085,holes=[slot],bev=.0026,seg=2,sharp=45))
        # A bead round the edge, another round the blank field, a turned lip to the slot.
        for path,r,zz in((inset(ccw(o),.0060),.0030,.0),(ccw(q),.0022,.0),):
            for face in(0,-.0085):L.add(sweep('sign',np.c_[dense(path,.06,True),np.full(len(dense(path,.06,True)),face)],rect(2*r,2*r*.8,r*.7,2),closed=True,up=(0,0,1),step=None,sharp=70,dens=.8 if face==0 else .5))
        L.add(sweep('sign',np.c_[inset(ccw(slot),-.0030),np.full(len(slot),-.00425)],rnd(rect(.0065,.0150),.003,2),closed=True,up=(0,0,1),step=None,sharp=60))
        L.move(0,0,.00425);v=L
        for p in L:p.v0=p.v+V(0,0,0 if s>0 else 3)
        L.turn('y',0 if s>0 else pi).turn('x',-s*lean).move(0,0,s*(H*np.sin(lean)+.006));A.add(L)
    top=H*np.cos(lean)
    for x in(-.072,.072):A.add(rod('sign',(x-.018,top-.006,0),(x+.018,top-.006,0),.0085,14))
    for s in S:A.add(rod('grey',(s*.128,.255,-(top-.255)*np.tan(lean)),(s*.128,.255,(top-.255)*np.tan(lean)),.0032,8))
    return A.turn('y',-.7).move(.5,.0005,1.25)
def parts():return tub()+wringer()+mop()+sign()
