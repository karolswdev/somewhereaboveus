# The wings of a school stage (builder: src/cord/leaks/six.ts, emerge): two moulded chairs, one in the other, and a music stand with a part
# still open on it.
from forge import *
SHEETS=dict(shell=dict(size=2048,mats=['orange','cream','page','leafs']),frame=dict(size=2048,mats=['grey','cup','black','steel']))
REACH=.28;GROUND=0.
S=(-1,1);TURN=.75;NEST=.098
MID=np.array([(.226,.392),(.222,.408),(.208,.425),(.170,.437),(.110,.437),(.040,.430),(-.040,.425),(-.110,.427),(-.160,.440),(-.195,.468),(-.216,.510),(-.229,.565),(-.240,.630),(-.252,.700),(-.262,.755),(-.268,.790)])
def shell(mat):
    line=spline(MID,240);sl=np.r_[0,np.cumsum(np.linalg.norm(np.diff(line,axis=0),axis=1))];L=sl[-1];half=pchip([0,.04,.12,.38,.50,.60,.78,.93,.985,1.],[.196,.200,.205,.206,.200,.190,.178,.166,.161,.159])
    # The shell laid flat: x across, s up its length. Its outline is one curve, and the grid's four corners sit in the middle of its four round
    # ones, so that the edge can be rolled under square to it all the way.
    ss=np.linspace(0,L,90);R0,R1=.045,.062;
    crn=lambda c,r,a0,a1:np.c_[c[0]+r*np.cos(q:=np.linspace(a0,a1,24)),c[1]+r*np.sin(q)]
    h0,h1=float(half(R0/L)),float(half(1-R1/L));keep=(ss>R0)&(ss<L-R1);side_=np.c_[half(ss[keep]/L),ss[keep]]
    right=np.vstack([crn((h0-R0,R0),R0,-pi/4,0)[:-1],side_,crn((h1-R1,L-R1),R1,0,pi/4)[1:]]);top=np.vstack([crn((h1-R1,L-R1),R1,pi/4,pi/2)[:-1],np.c_[np.linspace(h1-R1,-(h1-R1),30),np.full(30,L)],crn((-(h1-R1),L-R1),R1,pi/2,3*pi/4)[1:]])[::-1];bot=np.vstack([crn((-(h0-R0),R0),R0,-3*pi/4,-pi/2)[:-1],np.c_[np.linspace(-(h0-R0),h0-R0,30),np.zeros(30)],crn((h0-R0,R0),R0,-pi/2,-pi/4)[1:]])
    def curve(P,out):
        t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];t/=t[-1];d=np.gradient(P,axis=0);d/=np.linalg.norm(d,axis=1)[:,None];nn=np.c_[d[:,1],-d[:,0]];nn=nn if (nn*out).sum()>0 else -nn
        return lambda q:(np.stack([np.interp(q,t,P[:,k]) for k in(0,1)],-1),np.stack([np.interp(q,t,nn[:,k]) for k in(0,1)],-1))
    cr,ct,cb=curve(right,(1,0)),curve(top,(0,1)),curve(bot,(0,-1));mx=np.array([-1.,1.]);cl=lambda q:tuple(z*mx for z in cr(q))
    def flat(U,V_):
        u,v=(np.clip(U,-1,1)+1)/2,np.clip(V_,0,1);R,L_,T,B=cr(v)[0],cl(v)[0],ct(u)[0],cb(u)[0];u=u[...,None];v=v[...,None];p00,p10,p01,p11=cb(np.array(0.))[0],cb(np.array(1.))[0],ct(np.array(0.))[0],ct(np.array(1.))[0]
        return (1-v)*B+v*T+(1-u)*L_+u*R-((1-u)*(1-v)*p00+u*(1-v)*p10+(1-u)*v*p01+u*v*p11)
    def pos(U,V_):
        U,V_=np.asarray(U,float),np.asarray(V_,float);q=flat(U,V_);ex=np.maximum(np.abs(U)-1,0);ev=np.maximum(np.maximum(-V_,V_-1),0);e=np.clip(np.maximum(ex,ev),0,1);u,v=(np.clip(U,-1,1)+1)/2,np.clip(V_,0,1)
        nr=np.where((ev>0)[...,None],np.where((V_>.5)[...,None],ct(u)[1],cb(u)[1]),np.where((U>0)[...,None],cr(v)[1],cl(v)[1]));roll=.0120*np.sin(e*pi*.80);q=q+nr*roll[...,None]
        x,s_=q[...,0],q[...,1];s0=np.clip(s_,0,L);k=.003;z=np.interp(s0,sl,line[:,0]);y=np.interp(s0,sl,line[:,1]);a_,b_=np.clip(s0-k,0,L),np.clip(s0+k,0,L);dz=np.interp(b_,sl,line[:,0])-np.interp(a_,sl,line[:,0]);dy=np.interp(b_,sl,line[:,1])-np.interp(a_,sl,line[:,1]);l=np.hypot(dz,dy)+1e-12;tz,ty=dz/l,dy/l;ny,nz=-tz,ty
        f=s0/L;a=np.clip(np.abs(x)/half(f),0,1.05);seat=1-smooth(f,.42,.62);dish=(.016*seat+.022*(1-seat)*(1-.55*smooth(f,.80,1.)))*(a**2.6)-.006*seat*np.exp(-((f-.25)/.13)**2)*(1-np.minimum(a,1)**2)
        off=dish-.0120*(1-np.cos(e*pi*.80));return np.stack([x,y+ny*off+ty*(s_-s0),z+nz*off+tz*(s_-s0)],-1)
    ring=np.r_[.2,.4,.6,.8,1.];us=np.r_[-1-ring[::-1],-1.,-.975,-.94,np.linspace(-.88,.88,25),.94,.975,1.,1+ring];vs=np.r_[-ring[::-1],0,.012,.03,.055,np.linspace(.085,.80,28),np.linspace(.815,.945,11),.965,.985,1.,1+ring];sc=.895*L
    sd0=rrect(.104,.034,.0168)
    def sd(a,b):q=flat(np.asarray(a),np.asarray(b));return np.where((np.abs(a)<.9)&(b>.6)&(b<.98),sd0(q[...,0],q[...,1]-sc),1.)
    p=pierced(mat,pos,us,vs,sd,.0030,sharp=80)
    if np.cross(p.v[p.f[600][1]]-p.v[p.f[600][0]],p.v[p.f[600][2]]-p.v[p.f[600][0]])@V(0,.6,.6)<0:raise SystemExit('the shell is inside out')
    # (Where on the flat shell a place is, back as u and v: enough for the slot's rim and the rivets.)
    def at(x,s_):
        u,v=np.array(x/.18),np.array(s_/L)
        for _ in range(30):q=flat(u,v);u=u+(x-q[...,0])/.18;v=v+(s_-q[...,1])/L
        return pos(u,v)
    # The slot's own rolled edge.
    o=dense(rnd(rect(.104,.034),.0168,8),.010,True);q=at(o[:,0],sc+o[:,1]);n=np.tile(unit(V(0,.16,1)),(len(o),1));r=sweep(mat,q-n*.0015,circle(.0036,10),closed=True,up=n,step=None)
    return Heap([p,r]),lambda x,f:at(np.array(x),np.array(f*L))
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
        for f_ in(.235,.545):p=pos(s*.128,f_);A.add(rivet('steel',.0068,.0022,p+V(0,.0004,0),(0,1,.0),14),rod('cup',p-V(0,.004,0),p-V(0,.022,0),.0085,10))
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
