# The wings of a school stage (builder: src/cord/leaks/six.ts, emerge): two moulded chairs, one in the other, and a music stand with a part
# still open on it.
from forge import *
SHEETS=dict(shell=dict(size=2048,mats=['orange','cream','page','leafs']),frame=dict(size=2048,mats=['grey','cup','black','steel']))
REACH=.28;GROUND=0.
S=(-1,1);TURN=.75;NEST=.098
MID=np.array([(.226,.392),(.222,.408),(.208,.425),(.170,.437),(.110,.437),(.040,.430),(-.040,.425),(-.110,.427),(-.160,.440),(-.195,.468),(-.216,.510),(-.229,.565),(-.240,.630),(-.252,.700),(-.262,.755),(-.268,.790)])
def shell(mat):
    line=spline(MID,240);sl=np.r_[0,np.cumsum(np.linalg.norm(np.diff(line,axis=0),axis=1))];L=sl[-1];half=pchip([0,.04,.12,.38,.50,.60,.78,.93,.985,1.],[.196,.200,.205,.206,.200,.190,.178,.166,.161,.159])
    def pos(U,V_):
        """u across, a metre's worth either side (-1..1 is the visible face, past it the edge rolls under); v up the length."""
        v=np.clip(V_,0,1);z=np.interp(v*L,sl,line[:,0]);y=np.interp(v*L,sl,line[:,1]);dz=np.interp(np.clip(v*L+.003,0,L),sl,line[:,0])-np.interp(np.clip(v*L-.003,0,L),sl,line[:,0]);dy=np.interp(np.clip(v*L+.003,0,L),sl,line[:,1])-np.interp(np.clip(v*L-.003,0,L),sl,line[:,1]);l=np.hypot(dz,dy)+1e-12;nz,ny=-dy/l*-1.,dz/l*-1.
        s=np.where(ny*0+(-dz/l)*0+1,1,1);ny,nz=np.abs(-dz/l)*np.sign(-dz/l),(dy/l);a=np.clip(np.abs(U),0,1);rc=lambda e,r:r*(1-np.sqrt(np.clip(1-np.clip((r-e)/r,0,1)**2,0,1)));w=half(v)-rc((1-v)*L,.058)-rc(v*L,.040);seat=1-smooth(v,.42,.62);dish=(.016*seat+.026*(1-seat))*(a**2.6)-.006*seat*np.exp(-((v-.25)/.13)**2)*(1-a**2)
        # The edge rolls under square to the outline, wherever it runs: sideways along the sides, lengthwise over the crown, between the two round the corners.
        ww=lambda q:half(np.clip(q,0,1))-rc((1-np.clip(q,0,1))*L,.058)-rc(np.clip(q,0,1)*L,.040);hh=.0012;sl_=(ww(v+hh)-ww(v-hh))/(np.clip(v+hh,0,1)-np.clip(v-hh,0,1))/L;ln=np.hypot(1,sl_);ex=np.maximum(np.abs(U)-1,0);ev=np.maximum(np.maximum(-V_,V_-1),0);over=ev>0;e=np.where(over,ev,ex);roll=.0085*np.sin(np.clip(e,0,1)*pi*.86);end=np.where(V_>.5,1,-1)
        x=np.sign(U)*(w*a+np.where(over,0,roll/ln));off=dish-.0085*(1-np.cos(np.clip(e,0,1)*pi*.86));tz,ty=dz/l,dy/l;run=np.where(over,roll*end,np.where(ex>0,-roll*sl_/ln,0))
        crown=np.where(V_>.5,-.012*smooth(v,.86,1.)*a**2.4,.008*smooth(1-v,.86,1.)*a**2.2)*1.
        return np.stack([x,y+ny*off+ty*(run+crown),z+nz*off+tz*(run+crown)],-1)
    us=np.r_[-2.,-1.75,-1.5,-1.25,-1.,-.965,np.linspace(-.90,.90,23),.965,1.,1.25,1.5,1.75,2.];vs=np.r_[-1.,-.7,-.4,-.15,0,.003,.008,.015,.026,.04,np.linspace(.06,.80,30),np.linspace(.815,.955,11),.968,.978,.986,.992,.997,1.,1.15,1.4,1.7,2.];vc=.895
    sd0=rrect(.104,.034,.0168);sd=lambda a,b:sd0(a*half(vc),(b-vc)*L);p=pierced(mat,pos,us,vs,sd,.0030,sharp=75);facing(p,(np.array([0,.9,.9]),1)) if 0 else None
    # The slot's own rolled edge.
    o=dense(rnd(rect(.104,.034),.0168,7),.012,True);q=pos(o[:,0]/half(vc),vc+o[:,1]/L);q2=pos(o[:,0]/half(vc),vc+o[:,1]/L+0);n=np.tile(unit(V(0,.16,1)),(len(o),1));r=sweep(mat,q-n*.0014,circle(.0034,8),closed=True,up=n,step=None)
    c=p.f[len(p.f)//4];nn=np.cross(p.v[c[1]]-p.v[c[0]],p.v[c[2]]-p.v[c[0]]);
    return Heap([p,r]),pos
def chair(mat):
    A=Heap();sh,pos=shell(mat);A.add(sh);R=.0110
    # Two hoops of tube under the seat, splayed; a rail each side between them; a bar low between each pair of legs.
    for z0,z1,y0 in((.128,.205,.4070),(-.128,-.232,.4035)):
        p=[(-.214,.022,z1),(-.1935,.200,z0+(z1-z0)*.52),(-.176,.352,z0+(z1-z0)*.11),(-.166,.388,z0+(z1-z0)*.02),(-.143,y0,z0),(0,y0+.0,z0),(.143,y0,z0),(.166,.388,z0+(z1-z0)*.02),(.176,.352,z0+(z1-z0)*.11),(.1935,.200,z0+(z1-z0)*.52),(.214,.022,z1)];A.add(tube('grey',p,R,14,smooth_=62,caps='none'))
        yb=.338;k=lambda y:np.interp(y,[.022,.200,.352],[.214,.1935,.176]);zb=z0+(z1-z0)*.145;A.add(rod('grey',(-k(yb),yb,zb),(k(yb),yb,zb),.0078,12,caps='none'))
        for s in S:
            A.add(lathe('grey',[(.0078,.0),(.0098,.0015),(.0112,.0055),(.0125,.0100)],12,(s*(k(yb)-.0185),yb,zb),(s,0,0),sharp=80))
            f=V(s*.214,.022,z1);d=unit(V(s*.1935,.200,z0+(z1-z0)*.52)-f);A.add(lathe('cup',[(0,-.0235),(.0125,-.0235),(.0150,-.0215),(.0152,-.012),(.0140,.004),(.0142,.0085),(.0128,.0100),(.0112,.0102)],18,f,d,sharp=45))
    for s in S:
        A.add(tube('grey',[(s*.128,.4000,-.128),(s*.128,.4035,0),(s*.128,.4035,.128)],.0088,10,caps='none',step=None))
        for z in(-.085,.090):p=pos(np.array(s*.62),np.array(.30 if z>0 else .53)*0+np.interp(z,[-.085,.090],[.545,.235]));A.add(rivet('steel',.0068,.0022,p+V(0,.0004,0),(0,1,.0),14),rod('cup',p-V(0,.004,0),p-V(0,.022,0),.0085,10))
    return A
def stand():
    A=Heap();a=.36;c,s=np.cos(a),np.sin(a);R=np.stack([V(1,0,0),V(0,c,-s),V(0,s,c)],1);D=Heap();w,h=.50,.335
    o=rnd([(-w/2,-h/2+.012),(w/2,-h/2+.012),(w/2,h/2),(-w/2,h/2)],[.001,.001,.026,.026],6);D.add(plate('black',o,.0018,bev=.0005,seg=1).move(0,0,.0009))
    # The ledge is the same sheet turned up at the foot, its lip rolled.
    f=[(-h/2+.014,0),(-h/2+.006,.0008),(-h/2+.0015,.0050),(-h/2,.0120),(-h/2,.0420),(-h/2+.0022,.0465),(-h/2+.0085,.0480),(-h/2+.0145,.0480)];G=np.array([[(x*(1-.0*z),y,z) for y,z in f] for x in np.linspace(-w/2,w/2,15)]);D.add(cloth('black',G[::-1] if 0 else G,.0018,sharp=50))
    for q in S:D.add(tube('black',[(q*(w/2-.0008),-h/2+.013,0),(q*(w/2-.0008),h/2-.030,0)],.0022,6))
    # The part: a dozen leaves deep on the left, fewer on the right, the open pair lifting at their corners.
    pw,ph=.210,.280
    for q,n in((-1,7),(1,4)):
        for i in range(n):
            top=i==n-1;u=np.linspace(0,1,17);v=np.linspace(0,1,11);k=.0016+i*.00085
            G=np.array([[(q*(pw*uu*(1-.0009*(n-i))+.0008*np.sin(i*3+vv*5)),-.012-.144+ph*vv+.0007*np.cos(i*5),k+.0085*np.exp(-uu/.10)*(uu>0)*(1-np.exp(-uu/.03))*1.6+(.0042*uu**3*(.5+.5*np.sin(vv*3+q)) if top else 0)+(.020*max(0,uu+(1-vv if q<0 else vv)-1.80)**1.3*4 if top else 0)) for vv in v] for uu in u]);p=cloth('page' if top else 'leafs',G,sharp=80,dens=1.5 if top else .35)
            D.add(facing(p,(np.array([0,0,9.]),1)))
            if not top and i==0:pass
    D.add(tube('leafs',[(-pw-.0006,-.155,.0048),(-pw-.0006,.123,.0048)],.0036,5) if 0 else rbox('leafs',(.0008,ph*.995,.0052),.0003,1,at=(-pw-.0004,-.016,.0034)),rbox('leafs',(pw*2,.0008,.0040),.0003,1,at=(0,-.1562,.0024)))
    D.mark()
    # What carries it: a pressed channel, a pivot with its wing bolt.
    D.add(rbox('black',(.105,.060,.004),.0015,1,at=(0,-.045,-.0030)));
    for q in S:D.add(plate('black',rnd([(-.024,0),(.024,0),(.014,-.040),(-.014,-.040)],.008,3),.0030,bev=.0006,seg=1).turn('x',pi/2).turn('z',pi/2).move(q*.0165+.0015,-.045,-.004))
    D.add(rod('steel',(-.026,-.045,-.030),(.026,-.045,-.030),.0045,10),hexnut('steel',.0085,.005,(.0185,-.045,-.030),(1,0,0),.004),lathe('black',[(.0,0),(.012,0),(.013,.002),(.013,.010),(.011,.012),(0,.012)],16,(-.019,-.045,-.030),(-1,0,0)))
    D.xf(R,(0,1.2,0));A.add(D);pv=R@V(0,-.045,-.030)+V(0,1.2,0)
    x=pv[2];A.add(tube('steel',[(0,.62,0),(0,.98,0),(0,1.08,x*.35),(0,pv[1]-.02,x*.92),(0,pv[1]+.004,x)],.0095,14,smooth_=16));A.add(tube('black',[(0,.150,0),(0,.660,0)],.0125,18))
    A.add(lathe('black',[(.0126,-.030),(.0170,-.0295),(.0182,-.028),(.0182,.024),(.0168,.0265),(.0100,.0270)],26,(0,.655,0),sharp=40));kn=40;q=np.array([((.0225 if i%2 else .0208)*np.cos(i/kn*2*pi),(.0225 if i%2 else .0208)*np.sin(i/kn*2*pi)) for i in range(kn)]);A.add(rod('steel',(.016,.652,0),(.036,.652,0),.0050,12));A.add(plate('black',q,.0135,bev=.0014,seg=1,sharp=25).turn('y',pi/2).move(.0480,.652,0));A.add(lathe('black',[(.016,0),(.0155,.001),(0,.0014)],24,(.0480,.652,0),(1,0,0)))
    A.add(lathe('black',[(0,.095),(.0140,.095),(.0185,.0975),(.0195,.102),(.0195,.146),(.0180,.152),(.0126,.154)],26,sharp=40))
    for i in range(3):
        t=pi/6+i*2*pi/3;d=V(np.cos(t),0,np.sin(t));p=lambda r,y:d*r+V(0,y,0);A.add(tube('black',[p(.012,.124),p(.10,.113),p(.215,.099),p(.272,.091),p(.303,.075),p(.318,.050),p(.324,.022)],.0076,14,smooth_=26,caps='round'));A.add(lathe('cup',[(0,-.0205),(.0135,-.0205),(.0158,-.0185),(.0152,-.008),(.0112,.006),(.0102,.012),(.0084,.0135),(.0076,.0136)],18,p(.325,.0206),unit(p(.318,.050)-p(.324,.022)),sharp=45))
    return A
def parts():
    A=Heap()
    for i,m in enumerate(('orange','cream')):C=chair(m).mark().turn('y',TURN).move(-.5+.044*i*np.sin(TURN),NEST*i,.044*i*np.cos(TURN));A.add(C)
    B=stand();
    for p in B:
        if p.v0 is None:p.v0=p.v.copy()
    A.add(B.turn('y',-.22).move(.5,0,.14));return A
