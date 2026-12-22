# A street after rain (builder: src/cord/leaks/three.ts, canal). y=0 is the canal's water; the road stands a finger above it at the kerb and
# goes away under it; five kerbstones, seven flags, a gully, double yellow lines (painted: coats/canal.py), somebody's wheelie bin.
from street import *
SHEETS=dict(road=dict(size=2048,mats=['road','iron','pit','leaf']),stone=dict(size=2048,mats=['kerb','flag','soil','moss','grass']),bin=dict(size=2048,mats=['tub','lid','rubber','axle','label']))
REACH=.28;GROUND=None
S=(-1,1);g=np.random.default_rng(4);GX,GZ,GW,GD=.55,.262,.46,.375
def road():
    A=Heap();a,b=2.2875,2.70
    X=np.unique(np.round(np.r_[-b,-2.6,-2.48,-2.38,-2.33,-a,np.linspace(-a,GX-GW/2,26),np.linspace(GX-GW/2,GX+GW/2,7),np.linspace(GX+GW/2,a,16),2.33,2.38,2.48,2.6,b],5));Z=np.unique(np.round(np.r_[.055,GZ-GD/2,.105,.14,.18,.22,.27,.33,.39,GZ+GD/2,.50,.56,.62,.66,.70,.78,.88,1.02],5))
    def y(x,z):
        h=.0125+.0025*np.sin(x*2.1)-.0062*np.exp(-((z-.13)/.085)**2)+.0012*np.sin(x*13+z*9)+.0010*np.sin(x*29-z*31)-.004*max(z-.25,0)
        near=np.exp(-(max(abs(x-GX)-GW/2,0)/.12)**2)*np.exp(-(max(abs(z-GZ)-GD/2,0)/.10)**2);h=h*(1-near)+.0118*near
        e=max(abs(x)-a,0)/(b-a);f=max(z-.62,0)/.40;r=.012*np.sin(x*37+z*21)+.010*np.sin(z*53+x*17);k=np.hypot(e,f);return h-(.152*min(k,1.05)**.85+r*min(k*4,1)*.35 if k>0 else 0)
    # Its far edge wanders, as the water finds it, and so do its two ends.
    wob=lambda x,z:(.030*np.sin(x*2.3+.6)+.016*np.sin(x*6.1)+.009*np.sin(x*17))*float(smooth(z,.60,.66));far=lambda z:1+.012*np.sin(z*9)
    G=np.array([[(x*(far(z) if abs(x)>a+.02 else 1),y(x,z)-.004*(.5+.5*np.sin(x*5.3+1))*float(smooth(z,.50,.62)),z+wob(x,z)) for z in Z[::-1]] for x in X]);r=cloth('road',G,sharp=80)
    if np.cross(r.v[r.f[0][1]]-r.v[r.f[0][0]],r.v[r.f[0][2]]-r.v[r.f[0][0]])[1]<0:r.flip()
    _,r=r.split(lambda x,y,z:abs(x-GX)<GW/2-.002 and abs(z-GZ)<GD/2-.002);A.add(r)
    # The gully: its frame, the grate a little low in it, the dark under that.
    T=.0145;F=lambda p,at:Heap([p.turn('x',-pi/2).move(*at)]);A.add(F(plate('iron',rnd(rect(GW,GD),.006,2),.030,holes=[rnd(rect(GW-.056,GD-.056),.004,2)],bev=.0022,seg=2),(GX,T,GZ)))
    w,d=GW-.064,GD-.064;h=[];sw,n=.0335,6;pitch=(w-.030)/n
    for i in range(n):h.append(rnd(rect(sw,d-.062),.008,3)+V((i-(n-1)/2)*pitch,0))
    q=plate('iron',rnd(rect(w,d),.005,2),.034,holes=h,bev=.0026,seg=2,sharp=35);q.v[:,2]+=.0006*np.sin(q.v[:,0]*30);A.add(F(q,(GX,T-.0028,GZ)));A.add(rbox('iron',(w-.02,.006,.010),.002,1,at=(GX,T-.0035,GZ+d/2-.016)))
    # (The canal's own water is just under it: the dark is a sheet laid a hair above that.)
    A.add(cloth('pit',np.array([[(GX+x,.0022,GZ+z) for z in(GD/2-.03,.03-GD/2)] for x in(.03-GW/2,GW/2-.03)])))
    for x,z,yw,k,s,yy in((GX-.09,GZ+.05,.5,.085,3,T-.012),(GX+.155,GZ-.09,2.6,.07,6,T-.016),(GX+.03,GZ+.10,1.9,.08,8,T-.0005),(GX-.27,.155,.9,.09,9,.0125),(GX-.41,.115,2.8,.07,10,.011),(-.95,.135,1.7,.085,11,.011),(-1.75,.15,4.4,.09,12,.011),(1.55,.13,3.3,.085,13,.0125),(-.22,.30,5.2,.075,14,.014),(1.95,.42,.4,.08,15,.012)):
        l=maple(k,yw,(x,yy,z),s,curl=.55)
        if yy<T-.005:l.turn('x',.5,(x,yy,z))
        A.add(l)
    return A
def pavement():
    A=Heap()
    for i in range(5):A.add(kerbstone(120+i,L=.901,up=.115,deep=.15,nx=34).move((i-2)*.915,.003*(i%2),-.0625))
    for i in range(7):c=(i-3)*.6536;A.add(flag(c-.3268+.0035,c+.3268-.0035,-.6625,-.0665,.1065,seed=130+i))
    for i in range(4):A.add(rbox('soil',(.014,.225,.100),.004,1,(1,5,3),at=((i-1.5)*.915,-.018,-.008)))
    A.add(bed(-2.28,2.28,-.655,-.060,-.22,.0935,seed=7))
    for i in range(1,7):
        x=(i-3.5)*.6536
        for _ in range(5):A.add(moss(g,x+g.normal(0,.0015),.0935,-g.uniform(.09,.64),g.uniform(.004,.0075)))
    for _ in range(16):A.add(moss(g,g.uniform(-2.2,2.2),.0945,-.0645,g.uniform(.004,.007)))
    A.add(tuft(g,-.327,.093,-.52,5,.04),tuft(g,1.63,.093,-.30,4,.035));return A
def bin_():
    B=Heap()
    def sq(w,d,r,cz=0):
        # A rounded rectangle with as many points on every corner and side, so that one can be drawn up into the next.
        o=[];C=((1,1),(-1,1),(-1,-1),(1,-1));at=lambda q,a:V(C[q][0]*(w/2-r)+r*np.cos(a),C[q][1]*(d/2-r)+r*np.sin(a))
        for q in range(4):
            for i in range(8):o.append(at(q,q*pi/2+i/7*pi/2))
            p0,p1=at(q,(q+1)*pi/2),at((q+1)%4,(q+1)*pi/2)
            for i in range(1,5):o.append(p0+(p1-p0)*i/5)
        return np.array(o)[::-1]+V(0,cz)
    R=lambda h,w,d,r,cz=0:ringed(sq(w,d,r,cz),h)
    f=lambda y:np.clip((y-.02)/.86,0,1);W_=lambda y:.392+.088*f(y);D_=lambda y:.440+.108*f(y);C_=lambda y:.022*(1-f(y))
    body=[R(.016,.300,.340,.040,.022),R(.0125,.352,.398,.050,.022),R(.016,.376,.424,.056,.022),R(.028,.390,.438,.060,.022)]+[R(y,W_(y),D_(y),.060,C_(y)) for y in(.06,.13,.22,.32,.42,.52,.62,.72,.80,.862)]
    B.add(loft('tub',body,cap=(True,False),sharp=50))
    rim=[(.862,W_(.862),D_(.862)),(.864,.506,.576),(.868,.518,.588),(.874,.522,.592),(.888,.523,.593),(.890,.5215,.5915),(.892,.523,.593),(.924,.525,.595),(.930,.521,.591),(.933,.512,.582),(.933,.480,.548)];B.add(loft('tub',[R(y,w,d,.066 if i else .060) for i,(y,w,d) in enumerate(rim)],sharp=40))
    # Webs under the rim.
    web=lambda:plate('tub',[(0,0),(0,-.075),(.0045,-.075),(.030,-.004),(.030,0)],.0045,bev=.0008,seg=1).move(0,0,.00225)
    for s in S:
        for x in(-.135,0,.135):B.add(web().turn('y',-s*pi/2).move(x,.866,s*(D_(.862)/2-.002)))
        for z in(-.16,.0,.16):B.add(web().turn('y',0 if s>0 else pi).move(s*(W_(.862)/2-.002),.866,z))
    # The lid: a lip, a step, a raised panel; two grips cast in at the front; the hinge at the back.
    lid=[(.936,.502,.576,.060),(.930,.512,.586,.064),(.932,.517,.591,.066),(.948,.519,.593,.066),(.956,.514,.588,.064),(.960,.500,.574,.060),(.966,.470,.540,.056),(.980,.448,.512,.054),(.985,.438,.500,.052),(.987,.400,.455,.048),(.988,.352,.402,.040),(1.000,.336,.384,.038),(1.004,.322,.368,.036),(1.007,.20,.24,.03),(1.008,.06,.08,.02)]
    B.add(loft('lid',[R(y,w,d,r,.004) for y,w,d,r in lid],cap=(False,True),sharp=42))
    for s in S:
        G=np.array([[(s*.155+x,.972+.030*smooth(z,.205,.225)*(1-.25*smooth(z,.275,.30))+.0015*np.cos(x*50),z) for x in np.linspace(-.045,.045,7)*(1-.18*smooth(z,.26,.302))] for z in np.linspace(.200,.302,10)])
        B.add(cloth('lid',G,.0095,sharp=50));B.add(plate('lid',[(-.018,0),(.030,0),(.030,.026),(.012,.026)],.005,bev=.001,seg=1).turn('y',-pi/2).move(s*.155+.0025,.968,.232))
    B.add(rod('tub',(-.178,.962,-.332),(.178,.962,-.332),.0155,18,caps='flat'))
    for s in S:
        lug=rnd([(-.020,-.080),(.028,-.086),(.030,-.030),(.022,.014),(.0,.024),(-.022,.012)],.012,3);B.add(plate('tub',lug,.034,bev=.004,seg=2).turn('y',pi/2).move(s*.190+.017,.962,-.330));B.add(rivet('tub',.012,.004,(s*.2075,.962,-.331),(s,0,0),16));B.add(rbox('lid',(.044,.022,.052),.006,2,at=(s*.120,.960,-.306)))
    # Wheels: a moulded disc in a hard tyre, on a bare steel axle through two lugs.
    zc,yc=-.238,.100;B.add(rod('axle',(-.232,yc,zc),(.232,yc,zc),.0095,14));first=None
    for s in S:
        w=Heap();pr=[(.066,-.017),(.075,-.019),(.090,-.0195),(.0965,-.0170),(.0985,-.013),(.0995,-.006),(.0995,.006),(.0985,.013),(.0965,.0170),(.090,.0195),(.075,.019),(.066,.017)];w.add(lathe('rubber',pr,56,(0,0,0),(1,0,0),sharp=50))
        for k in S:w.add(lathe('rubber',[(.0685,.0165),(.0675,.0125),(.0600,.0085),(.0420,.0075),(.0330,.0090),(.0300,.0165),(.0270,.0195),(.0150,.0205),(.0135,.0170),(0,.0165)],40,(0,0,0),(k,0,0),sharp=40))
        w.turn('x',.4*s)
        if first is None:first=w
        else:
            for p,q in zip(w,first):p.src=q
        B.add(w.move(s*.216,yc,zc));B.add(plate('tub',rnd([(-.028,-.026),(.028,-.026),(.055,.050),(-.012,.050)],.010,3),.024,bev=.003,seg=2).turn('y',pi/2).move(s*.176+.012,yc,zc))
    # A label that says nothing any more, one corner of it lifting.
    G=[]
    for x in np.linspace(-.066,.066,9):
        row=[]
        for y in np.linspace(-.042,.042,7):Y=.735+y;row.append((x+.075,Y,D_(Y)/2+C_(Y)+.0010+.012*np.clip((-x-.040+y-.022)/.05,0,1)**1.5))
        G.append(row)
    B.add(cloth('label',np.array(G),.0005));B.mark();return B.turn('y',.12).move(-1.25,.105,-.37)
def parts():return road()+pavement()+bin_()
