# Three seats of an aeroplane on their piece of floor, and the wall that stood beside the window seat; after cloud/concept.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from paint import *
start();ZZ=(0,0,1);rr=lambda w,h,rad,k=8:rnd([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],rad,k)
# ------------------------------------------------------------------ the moquette: crosses of five stitches, locked together
def moquette(cells=20,px=40,size=.092):
    n=cells*px;C=np.zeros((cells,cells),int);g=np.random.default_rng(3)
    cols=[rgb('#b9571f'),rgb('#5c3a2a'),rgb('#b98a45'),rgb('#a14c22'),rgb('#6b4532')];mus=g.random((cells,cells))<.13;alt=g.random((cells,cells))<.3;sw=(g.random((cells,cells))<.24).astype(int)
    for i in range(cells):
        for j in range(cells):
            k=(i+2*j)%5;c=[(i,j),(i-1,j),(i,j-1),(i,j+1),(i+1,j)][k];a_,b_=c[0]%cells,c[1]%cells;od=((c[0]+3*c[1])//5+(sw[b_,a_]))%2;C[j,i]=2 if od==0 and mus[b_,a_] else (3 if alt[b_,a_] else 0) if od==0 else (4 if alt[b_,a_] else 1)
    y,x=np.mgrid[0:n,0:n]/px;ci,cj=np.floor(x).astype(int)%cells,np.floor(y).astype(int)%cells;a=np.array(cols)[C[cj,ci]]
    u,v=x%1,y%1;st=3;su,sv=(u*st)%1,(v*st*1.5)%1;loop=np.sin(su*pi)**.6*np.sin(sv*pi)**.6;edge=np.minimum(np.minimum(u,1-u),np.minimum(v,1-v));h=loop*.8+.2*np.clip(edge/.10,0,1)
    noise=g.normal(size=(n//4,n//4)).repeat(4,0).repeat(4,1);a=a*(.60+.50*h)[...,None]*(1+.07*noise)[...,None];return a,h
a,h=moquette();mq=drawn('moquette',a,h,depth=.0007,size=.092,rough=.92)
def seatwear(s,d):
    z=s.n('SeparateXYZ');s.link(s.geo.outputs['Normal'],z.inputs[0]);f=s.m('MULTIPLY',s.ramp(s.noise(6,detail=5),.45,.70),.30);d['col']=s.mix(f,d['col'],lin('#7a5236'))
surface('moquette',mq,tex='moquette',size=.092,keep=1.,k=1.,rough=.92,rtex=.6,nor=1.,mottle=.06,mscale=7,dirt=('#24120b',.55,.03),hook=seatwear)
surface('piping','#5b3726',tex='brown_leather',size=.4,keep=.2,rough=.5,nor=.6,mottle=.12,edge=('#8d6044',.5,.002,.5,0))
surface('vinyl','#422c26',tex='brown_leather',size=.30,keep=.2,rough=.46,rtex=.4,nor=1.1,mottle=.10,mscale=9,edge=('#80604f',.6,.004,.5,0),dirt=('#1b100c',.7,.012),scratch=('#6e5346',.5))
surface('cotton','#e9e2d6',tex='rough_linen',size=.30,keep=.1,k=.7,rough=.95,nor=1.3,mottle=.04,mscale=8,dirt=('#a8987c',.35,.03),bump=[(18,.0012),(60,.0003)])
def aged(s,d):
    g=s.ramp(s.noise(3,detail=6,rough=.65),.52,.78);d['col']=s.mix(s.m('MULTIPLY',g,.28),d['col'],lin('#a88a62'))
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);f=s.m('MULTIPLY',s.ramp(p.outputs[2],.05,.55,1,0),s.ramp(s.noise(22,detail=7,rough=.7),.52,.68));d['col']=s.mix(s.m('MULTIPLY',f,.45),d['col'],lin('#6f5c44'))
surface('abs','#d6bd9d',rough=.42,mottle=.05,mscale=5,edge=('#efdfc6',.4,.003,.35,0),dirt=('#6e5639',.7,.02),scratch=('#a08562',.6),bump=[(260,.00006)],hook=aged)
surface('wall','#d9c4a6',rough=.55,mottle=.05,mscale=3,dirt=('#74603f',.6,.03),scratch=('#a58c68',.45),bump=[(300,.00012),(5,.0010)],hook=aged)
surface('surround','#dfcaa9',rough=.40,mottle=.05,mscale=6,dirt=('#6b5537',.8,.02),edge=('#f0e2c9',.3,.003,.35,0))
surface('kick','#6f5949',tex='brown_leather',size=.35,keep=.1,rough=.6,nor=.6,mottle=.10,scratch=('#a08c74',.9),dirt=('#2c2018',.8,.02))
def slats(s,d):
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);h=s.m('SINE',s.m('MULTIPLY',p.outputs[2],2*pi/.0062));d['height']=s.m('MULTIPLY',h,.0005);d['col']=s.scale(d['col'],s.ramp(h,-1,.4,.80,1.04))
surface('shade','#cbb393',rough=.7,mottle=.05,dirt=('#6b5537',.6,.012),hook=slats)
A=dict(metal=1.,mottle=.14,mscale=26)
surface('alu','#b9b3ad',rough=.38,brushed=.08,dirt=('#3d352e',.8,.010),scratch=('#d8d2ca',.4),edge=('#ddd8d0',.5,.002,.25,1.),**A)
surface('cast','#aea7a0',rough=.48,dirt=('#352d26',.85,.02),bump=[(420,.00022),(40,.0003)],edge=('#d5cfc7',.55,.003,.3,1.),**A)
surface('polish','#bdb6b0',rough=.24,dirt=('#40372f',.8,.006),scratch=('#7c756d',.5),**A)
surface('bolt','#8a7560',rough=.45,dirt=('#2c2118',.9,.005),**A)
def rib(s,d):
    a_,b=tileuv(s);h=s.m('SINE',s.m('MULTIPLY',b,2*pi/.0058));f=s.m('SINE',s.m('MULTIPLY',a_,2*pi/.0021));q=s.m('ADD',h,s.m('MULTIPLY',f,.35));d['height']=s.m('MULTIPLY',q,.0004);d['col']=s.scale(d['col'],s.ramp(q,-1.2,1.,.68,1.12))
surface('web','#7f7672',rough=.82,mottle=.06,mscale=20,dirt=('#362d28',.5,.01),hook=rib)
def mesh(s,d):
    a_,b=tileuv(s);h=s.m('MULTIPLY',s.m('SINE',s.m('MULTIPLY',a_,2*pi/.0046)),s.m('SINE',s.m('MULTIPLY',b,2*pi/.0046)));f=s.ramp(h,-.1,.5);d['col']=s.mix(f,d['col'],lin('#1c110c'));d['height']=s.m('MULTIPLY',f,-.0010)
surface('net','#6a4632',rough=.85,mottle=.12,mscale=12,hook=mesh)
surface('binding','#3e271d',rough=.8,mottle=.1,bump=[(300,.0004)])
def tuft(s,d):
    f=s.noise(300,detail=3,rough=.7);d['col']=s.mix(s.ramp(f,.56,.66),d['col'],lin('#8a7059'));d['col']=s.scale(d['col'],s.ramp(f,.25,.6,.5,1.1));d['height']=s.m('MULTIPLY',f,.0035);w=s.ramp(s.noise(3,detail=4),.45,.7);d['col']=s.mix(s.m('MULTIPLY',w,.3),d['col'],lin('#6d5a4c'))
surface('carpet','#41322a',rough=.97,mottle=.10,mscale=10,dirt=('#1a120e',.6,.04),hook=tuft)
surface('dark','#141110',rough=.8);surface('seal','#4b443c',rough=.7,mottle=.1)
def screw(c,ax,r=.0045,m='bolt'):lathe(m,[(r,0),(r*.96,.0008),(0,.0016)],8,c,ax,sharp=40,dens=1.5)
# ------------------------------------------------------------------ one seat, about its own middle: sits at 0, faces +z
node('seat');rec=math.radians(13);pv=A3([0,.44,-.045]);yb=.44
lean=lambda ps:[p.rot('x',-rec,pv) for p in ps]
def sit(v,u):
    x,y,z=v.T;w=v.copy();up=smooth(y,-.02,.07);w[:,1]=y-up*.016*np.exp(-(x/.15)**2-((z+.03)/.17)**2)-.030*smooth(z,.16,.255)*up*.8+.004*np.sin(x*31+z*17)*up*np.exp(-(z/.15)**2);w[:,2]=z+.010*np.exp(-(x/.17)**2)*smooth(z,.1,.24)-.030*smooth(-y,-.01,.07)*smooth(z,.12,.24);return w
cushion('moquette',(0,.400,.175),(.462,.140,.470),.045,(11,3,11),4,sit,grain=0)
def pad(v,u):
    x,y,z=v.T;w=v.copy();f=smooth(z,-.01,.05);w[:,0]=x*(1-.10*smooth(y,.20,.35)**1.5);w[:,2]=z+f*(.020*np.exp(-((y+.20)/.10)**2)-.014*np.exp(-(x/.13)**2-((y-.02)/.16)**2)+.016*np.exp(-((y-.25)/.09)**2)+.014*(np.abs(x)/.2)**3+.0025*np.sin(y*37+x*11)*np.exp(-((y+.05)/.2)**2));return w
with Group() as bk:
    b=cushion('moquette',(0,yb+.335,-.010),(.450,.700,.105),.045,(11,15,2),4,pad,grain=0)
    # piping down both edges and over the shoulders, on the front and on the back
    o=rr(.4236,.6736,.034,7);o=np.vstack([spline(np.vstack([o,o[:1]]),2)[:-1]]);tube('piping',pad(np.c_[o,np.full(len(o),.0393)],None)+[0,yb+.335,-.010],.0044,7,closed=True)
lean(bk)
o=rr(.4136,.4436,.034,7);o=spline(np.vstack([o,o[:1]]),2)[:-1];tube('piping',sit(np.c_[o[:,0],np.full(len(o),.0568),o[:,1]],None)+[0,.400,.175],.0042,7,closed=True)
# the cloth over the head: laid over the crown, hanging 22 cm down the front
nu,nv=30,46;P=np.zeros((nu,nv,3))
for i,k in enumerate(np.linspace(-1,1,nu)):
    for j,t in enumerate(np.linspace(-.085,.255,nv)):
        x=k*.156;top_=.350;R=.046
        def prof(t):
            if t<0:q=A3([0,top_-R+min(0,t+R*pi/2)+(R*math.cos(-t/R) if -t<R*pi/2 else 0),-.0100-(R+.0075)*(math.sin(-t/R) if -t<R*pi/2 else 1)])
            else:q=A3([0,top_-R-max(0,t-R*pi/2)+(R*math.cos(t/R) if t<R*pi/2 else 0),-.0100+(R+.0075)*(math.sin(t/R) if t<R*pi/2 else 1)])
            return q
        q=prof(t);d=smooth(t,.05,.2)
        if t>.05:q[2]=max(q[2],pad(np.array([[x,q[1]+.0,.0525]]),None)[0,2]-.010+.0085)
        q[2]+=d*(.0035*math.sin(k*7+1)+.0030*math.sin(k*13+t*20)+.004*k*k);q[1]+=.0075-.004*(abs(k)>.9)*d-.003*k*k*(t<.05)+.003*math.sin(k*5)*d;P[i,j]=[x+.004*math.sin(t*22+k)*d,q[1]+yb+.335,q[2]]
with Group() as cl:
    p=grid('cotton',P,sharp=180,dens=1.5)
    if vnorm(p)[:,1].mean()<0:p.f=[g[::-1] for g in p.f];p.uv=np.vstack([p.uv[a:b][::-1] for a,b in spans(p)])
    thicken(p,.0016,.4);n=vnorm(p).reshape(nu,nv,3);hem=[P[i,-4]+n[i,-4]*.0007 for i in range(nu)];tube('cotton',hem,.0010,5)
    for i in(2,nu-3):tube('cotton',[P[i,j]+n[i,j]*.0006 for j in range(nv)],.0009,5)
lean(cl)
# behind: the moulded shell, its table latched up, the net for the paper
with Group() as sh:
    o=rnd([[-.226,-.385],[.226,-.385],[.226,.18],[.202,.345],[-.202,.345],[-.226,.18]],[.045,.045,.08,.075,.075,.08],7);p=prism('abs',o,.052,.016,5,at=(0,yb+.325,-.066),grain=0)
    r_=[prism('abs',rr(.376,.262,.030,6),.0170,.0050,3,at=(0,yb+.300,-.0985),grain=0,dens=1.2),prism('dark',rr(.386,.272,.034,6),.004,.0005,1,at=(0,yb+.300,-.0915),dens=.3)]
    lathe('alu',[(0,0),(.0165,0),(.0165,.004),(.0145,.0075),(.007,.009),(0,.009)],28,(0,yb+.452,-.0915),'-z',sharp=35);p=prism('alu',rnd([[-.0075,-.040],[.0075,-.040],[.0095,.006],[-.0095,.006]],.0070,4),.0060,.0018,3,grain=1,dens=1.6);p.move(0,yb+.452,-.103)
    for s in(-1,1):
        p=prism('alu',rnd([[-.011,-.035],[.011,-.035],[.011,.035],[-.011,.035]],.009,4),.014,.003,3,grain=1,dens=1.4);p.move(s*.196,yb+.195,-.099);lathe('alu',[(0,0),(.0052,0),(.0052,.003),(0,.004)],14,(s*.196,yb+.180,-.106),'-z',sharp=35);screw((s*.196,yb+.213,-.106),'-z')
    # the net: gathered under its elastic, bulging a little at the foot
    nu_,nv_=34,14;P=np.array([[[x*(1-.05*(1-v)),yb-.050+v*.185-.018*(1-(x/.18)**2)*v**6,-.092-.006-.022*math.sin(pi*min(1,v*1.15+.06))*(1-(abs(x)/.185)**4)-.0032*math.sin(x*165+math.sin(v*4))*smooth(v,.3,1)] for v in np.linspace(0,1,nv_)] for x in np.linspace(-.176,.176,nu_)])
    p=grid('net',P,sharp=180,dens=1.2)
    if vnorm(p)[:,2].mean()>0:p.f=[g[::-1] for g in p.f];p.uv=np.vstack([p.uv[a:b][::-1] for a,b in spans(p)])
    tube('binding',P[:,-1]+[0,0,-.001],.0058,8);tube('binding',np.vstack([P[0,::-1],P[:,0],P[-1]])[::2],.0036,7)
    for s in(-1,1):
        for y in(yb-.045,yb+.128):screw((s*.176,y,-.0965),'-z',.0055,'alu')
lean(sh)
# pan and pivots under the cushion
box('dark',(0,.324,.13),(.36,.012,.32),.004,2,dens=.2);prism('abs',rnd([[-.21,.045],[.21,.045],[.21,-.03],[-.21,-.03]],.012,3),.012,.004,2,at=(0,.345,-.052),grain=0,dens=.4)
seat=[np.array(place(x,0,0)) for x in(-.48,.48)]
# ------------------------------------------------------------------ what they share
atlas('b');node('cabin')
def arm(x,end=0):
    """One armrest: vinyl pad on a metal carrier, its ashtray in the nose."""
    p=cushion('vinyl',(x,.632,.030),(.060,.062,.350),.022,(2,2,8),4,lambda v,u:np.c_[v[:,0]*(1+.05*u[:,1]),v[:,1]+.004*np.cos(u[:,2]*2.4)-.003,v[:,2]],grain=2,sharp=60)
    o=rnd([[-.038,-.038],[.038,-.030],[.038,.036],[-.038,.034]],[.008,.022,.012,.004],4);p=prism('polish',o,.060,.0085,4,dens=1.2);p.rot('y',-pi/2);p.move(x,.631,.236)
    box('dark',(x,.6662,.240),(.039,.0016,.046),.0004,1,dens=.4);box('polish',(x,.6676,.2395),(.0365,.0026,.0425),.0010,2,dens=1.6);tube('polish',[[x-.017,.6682,.2165],[x+.017,.6682,.2165]],.0022,8);box('polish',(x,.6690,.2605),(.016,.0022,.004),.0008,2)
    box('alu',(x,.600,.03),(.030,.014,.36),.003,2,grain=2)
    o=rnd([[-.165,.600],[-.075,.600],[-.055,.560],[-.040,.360],[-.145,.345],[-.165,.42]],[.01,.02,.04,.02,.02,.03],4);p=prism('alu',np.c_[-o[:,0],o[:,1]][::-1],.026,.004,2,grain=1);p.rot('y',pi/2);p.move(x,0,0)
    lathe('alu',[(0,0),(.019,0),(.019,.003),(.012,.006),(0,.006)],22,(x+(.013 if end>=0 else -.013),.585,-.105),'x' if end>=0 else '-x',sharp=35)
for i,x in enumerate((-.72,-.24,.24,.72)):arm(x,-1 if i==0 else 1)
for s in(-1,1):          # cheeks at the two ends of the row
    o=rnd([[-.105,.62],[-.085,.40],[-.03,.315],[.12,.285],[.36,.300],[.392,.345],[.375,.385],[.20,.420],[.10,.47],[.04,.62]],[.03,.05,.06,.05,.03,.02,.02,.06,.06,.03],5)
    p=prism('abs',np.c_[-o[:,0],o[:,1]][::-1],.034,.013,5,grain=0);p.rot('y',pi/2);p.move(s*.753,0,0);lathe('bolt',[(0,0),(.0085,0),(.0080,.0014),(0,.002)],16,(s*.7700,.350,.27),'x' if s>0 else '-x')
# beams, legs, tracks
for z in(-.02,.30):box('alu',(0,.296,z),(1.44,.040,.045),.005,2,grain=0)
for x in(-.71,-.24,.24,.71):box('alu',(x,.300,.14),(.030,.030,.34),.003,2,grain=2,dens=.6)
for x in(-.50,.50):
    hole=[rnd([[.02,.060],[.205,.060],[.150,.200],[.075,.200]],.022,4)];o=rnd([[-.055,.012],[.285,.012],[.285,.040],[.215,.270],[.335,.276],[.335,.280],[-.045,.280],[-.045,.262],[.015,.225],[-.055,.040]],[.006,.008,.02,.05,.004,.002,.004,.01,.04,.02],4)
    p=prism('cast',np.c_[-o[:,0],o[:,1]][::-1],.044,.006,3,grain=1,holes=[np.c_[-hole[0][:,0],hole[0][:,1]][::-1]]);p.rot('y',pi/2);p.move(x,.014,0)
    for z in(-.045,.265):
        box('cast',(x,.030,z),(.070,.012,.085),.004,3,dens=.8)
        for s in(-1,1):lathe('bolt',[(0,0),(.0125,0),(.0125,.0022),(.0092,.0022)],20,(x+s*.026,.036,z),sharp=30);lathe('bolt',[(.0092,.0022),(.0092,.0092),(.0078,.0105),(0,.0108)],6,(x+s*.026,.036,z),sharp=20)
    box('alu',(x,.0215,.08),(.052,.008,1.30),.0015,1,grain=2);box('dark',(x,.0262,.08),(.009,.0010,1.29),.0002,1,grain=2,dens=.4)
    for i in range(24):lathe('dark',[(.0072,0),(0,.0002)],8,(x,.0268,.08-.63+i*.0548),dens=.4)
# carpet and its edge
box('carpet',(-.04,.0125,.08),(1.86,.022,1.30),.004,1,grain=0,dens=.55)
e=rr(1.88,1.32,.004,1);sweep('alu',[(.000,-.0035),(.0265,-.0035),(.0290,-.0010),(.0290,.0),(.0290,.0020),(.0265,.0020),(.0265,-.001),(0.,-.001)][::1],np.c_[e[:,0]-.04,np.zeros(len(e)),-e[:,1]+.08],(0,1,0),closed=True,sharp=30)
for s in(-1,1):
    for i in range(10):screw((-.04-.85+i*.189,.016,.08+s*.6635),'z' if s>0 else '-z',.0045)
    for i in range(7):screw((-.04+s*.9435,.016,.08-.57+i*.19),'x' if s>0 else '-x',.0045)
# belts: over the cushions, crossed, no two alike
def belt(cx,s,z1,x1,yaw,buckle):
    """From the rear corner on side s, over the cushion to (x1,z1)."""
    top_=lambda x,z:sit(np.array([[x-cx,.070,z-.175]]),None)[0,1]+.400
    ps=spline([[cx+s*.232,.440,-.020],[cx+s*.205,.478,.045],[cx+s*.12+x1*.1,0,z1*.42+.04],[cx+x1,0,z1]],10);L=clen(ps);P=[]
    for i,p in enumerate(ps):
        d=ps[min(i+1,len(ps)-1)]-ps[max(i-1,0)];d[1]=0;d/=np.linalg.norm(d);b=A3([d[2],0,-d[0]]);t=i/(len(ps)-1);row=[]
        for w in np.linspace(-1,1,7):
            q=p+b*w*.0235;y=top_(q[0],q[2])+.0035;f=smooth(t,.12,.36);q[1]=(p[1] if t<.4 else y)*(1-f)+y*f+.0045*(buckle and .30<t<.75)*math.sin((t-.30)/.45*pi);row.append(q)
        P.append(row)
    P=A3(P);uv=np.stack(np.meshgrid(L,np.linspace(0,.047,7),indexing='ij'),-1);p=grid('web',P,uv=uv,sharp=180,dens=1.5);p.off=np.zeros(2)
    if vnorm(p)[:,1].mean()<0:p.f=[g[::-1] for g in p.f];p.uv=np.vstack([p.uv[a:b][::-1] for a,b in spans(p)])
    thicken(p,.0017,.4);e=P[-1].mean(0);d=P[-1].mean(0)-P[-4].mean(0);d/=np.linalg.norm(d);n=np.cross(P[-1,-1]-P[-1,0],d);n/=np.linalg.norm(n);n=n*np.sign(n[1]);b=np.cross(n,d)
    p=grid('web',P[-9:-1]+n*.0020,uv=uv[-9:-1],sharp=180,dens=1.5);p.off=np.zeros(2)
    if vnorm(p)[:,1].mean()<0:p.f=[g[::-1] for g in p.f];p.uv=np.vstack([p.uv[a:b_][::-1] for a,b_ in spans(p)])
    with Group() as m:
        if buckle:
            cushion('polish',(0,.0075,.030),(.060,.0165,.066),.0060,(4,1,4),4,dens=2);cushion('polish',(0,.0165,.026),(.052,.0050,.052),.0022,(4,1,4),3,lambda v,u:np.c_[v[:,0],v[:,1]+.0025*smooth(u[:,2],-.2,1),v[:,2]],dens=2);tube('polish',[[-.027,.0145,.054],[.027,.0145,.054]],.0026,8)
        else:
            p=prism('polish',rnd([[-.0265,-.012],[.0265,-.012],[.0215,.050],[-.0215,.050]],[.003,.003,.010,.010],5),.0030,.0008,2,holes=[rr(.024,.014,.003,3)+[0,.030],rr(.047,.0055,.002,2)+[0,-.004]],dens=2);p.rot('x',pi/2);p.v[:,1]*=-1;p.flip();p.move(0,.0035,0)
    m.basis(e-d*.004,b*(1 if np.dot(np.cross(b,n),d)>0 else -1),n,d)
    tube('alu',[[cx+s*.236,.415,-.050],[cx+s*.236,.445,-.045],[cx+s*.226,.452,-.022],[cx+s*.236,.440,.004],[cx+s*.236,.410,.004]],.0036,8,4)
for cx,a,b,c,d in((-.48,-.105,.285,.120,.265),(0,-.085,.300,.135,.250),(.48,-.120,.270,.100,.290)):belt(cx,-1,d,c,0,False);belt(cx,1,b,a,0,True)
# ------------------------------------------------------------------ the wall
atlas('wall');node('wall');H=1.95;z0,z1=-.52,.62;xw=lambda y:-.915-.030*np.sin(np.clip(y/1.3,0,1)*pi)+.150*(np.maximum(0,y-1.02)/.93)**2.1
nx_=lambda y:(lambda g:np.array([1.,-g,0])/math.hypot(1,g))((xw(y+.002)-xw(y-.002))/.004)
def W(z,y,o=0.):return A3([xw(y),y,z])+nx_(y)*o
def skin(pts,mat='wall',o=0.,flip=False,**k):
    P=np.array([[W(z,y,o) for z,y in row] for row in pts]);uv=np.array([[(z,y) for z,y in row] for row in pts]);p=grid(mat,P,uv=uv,sharp=60,**k);w=vnorm(p)[:,0].mean()
    if (w<0)!=flip:p.f=[g[::-1] for g in p.f];p.uv=np.vstack([p.uv[a:b][::-1] for a,b in spans(p)])
    return p
wins=(-.175,.300);yc=1.04;hw,hh=.2375,.31;edges=[z0,wins[0]-hw,wins[0]+hw,wins[1]+hw,z1]
for f_,o in((False,0.),(True,-.040)):
    for a,b in((.0,yc-hh),(yc+hh,H)):skin([[(z,y) for y in np.linspace(a,b,18)] for z in np.linspace(z0,z1,7)],o=o,flip=f_,dens=.8 if not f_ else .25)
    for a,b in((edges[0],edges[1]),(edges[3],edges[4])):skin([[(z,y) for y in np.linspace(yc-hh,yc+hh,12)] for z in(a,b)],o=o,flip=f_,dens=.8 if not f_ else .25)
    for zc in wins:
        op=rr(.262,.350,.105,8)[::-1];an=np.arctan2(op[:,1],op[:,0]);k=np.minimum(hw/np.maximum(np.abs(np.cos(an)),1e-6),hh/np.maximum(np.abs(np.sin(an)),1e-6));sq=np.c_[k*np.cos(an),k*np.sin(an)]
        # the cell's own corners must be on its outline
        for cx_ in(-1,1):
            for cy_ in(-1,1):i=np.argmin(np.linalg.norm(sq-[cx_*hw,cy_*hh],axis=1));sq[i]=[cx_*hw,cy_*hh]
        P=np.array([[W(zc+q[0],yc+q[1],o) for q in(op[i]+(sq[i]-op[i])*t for t in(0,.3,1.))] for i in range(len(op))]);uv=np.array([[(zc+q[0],yc+q[1]) for q in(op[i]+(sq[i]-op[i])*t for t in(0,.3,1.))] for i in range(len(op))]);uv=np.vstack([uv,uv[:1]]);p=grid('wall',P,cu=True,uv=uv,sharp=60,dens=.8 if not f_ else .25);w=vnorm(p)[:,0].mean()
        if (w<0)!=f_:p.f=[g[::-1] for g in p.f];p.uv=np.vstack([p.uv[a:b][::-1] for a,b in spans(p)])
def ring(mat,zc,w,h,rad,sec,n=10,**k):
    q=rr(w,h,rad,n);P=[W(zc+a,yc+b) for a,b in q];N=[nx_(yc+b) for a,b in q];return sweep(mat,sec,P,N,closed=True,sharp=40,**k)
def glassy(m):b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.85,.90,.92,1);b.inputs['Alpha'].default_value=.10;b.inputs['Roughness'].default_value=.08;m.surface_render_method='BLENDED'
for i,zc in enumerate(wins):
    # two mouldings stepping in to the pane
    ring('surround',zc,.300,.390,.122,rnd([[-.004,-.022],[.007,-.022],[.0115,-.016],[.0120,.010],[.0085,.022],[.0010,.0275],[-.004,.0275]],[.001,.003,.004,.007,.006,.002,.001],3),dens=1.3)
    ring('surround',zc,.262,.350,.105,rnd([[-.030,-.004],[-.028,-.016],[-.012,-.017],[-.004,-.010],[.0065,-.004],[.0065,.004],[-.030,.004]],[.002,.004,.006,.006,.002,.001,.001],3),dens=1.3)
    ring('seal',zc,.246,.334,.098,rnd([[-.036,-.003],[-.0295,-.003],[-.0295,.006],[-.036,.006]],.002,2),dens=.8)
    q=rr(.250,.338,.10,8);P=np.array([W(zc+a,yc+b,-.0320) for a,b in q]);c=P.mean(0);p=grid('pane',np.stack([P,np.broadcast_to(c,P.shape)],1),cu=True,sharp=180)
    if vnorm(p)[:,0].mean()<0:p.f=[g[::-1] for g in p.f]
    drop=(.105,.272)[1-i];yt=yc+.172;ylo=yt-drop
    rows=[]
    for y in np.linspace(ylo,yt,8):
        w=.127 if y<yc+.07 and y>yc-.07 else .127-.10*(1-math.sqrt(max(0,1-((abs(y-yc)-.07)/.104)**2)));rows.append([W(zc+a,y,-.0225) for a in(-w,-w/2,0,w/2,w)])
    p=grid('shade',np.array(rows),sharp=60,dens=1.3)
    if vnorm(p)[:,0].mean()<0:p.f=[g[::-1] for g in p.f];p.uv=np.vstack([p.uv[a:b][::-1] for a,b in spans(p)])
    wb=.120 if abs(ylo-yc)<.09 else .127-.10*(1-math.sqrt(max(0,1-((abs(ylo-yc)-.07)/.104)**2)))-.004
    c=W(zc,ylo,-.0205);box('surround',c,(.0075,.017,2*wb),.0025,3,grain=2,dens=1.3);box('surround',c+[.0065,-.002,0],(.010,.012,.085),.0035,3,grain=2,dens=1.5)
# what nobody was meant to see: the frames and stringers it hung on, and the quilt of insulation between them
surface('primer','#7d8159',rough=.62,mottle=.10,mscale=7,edge=('#b3ada0',.6,.002,.4,.9),dirt=('#2e2c1e',.8,.02),scratch=('#b9b48f',.4))
def quilt(s,d):
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);a_=s.m('ABSOLUTE',s.m('SINE',s.m('MULTIPLY',p.outputs[1],pi/.115)));b=s.m('ABSOLUTE',s.m('SINE',s.m('MULTIPLY',p.outputs[2],pi/.115)));h=s.m('POWER',s.m('MULTIPLY',a_,b),.35);d['height']=s.m('MULTIPLY',h,.010);d['col']=s.scale(d['col'],s.ramp(h,.1,.8,.62,1.08));q=s.noise(40,detail=6,rough=.7);d['height']=s.m('ADD',d['height'],s.m('MULTIPLY',q,.0035))
surface('quilt','#b5aa8c',rough=.42,metal=.25,mottle=.10,mscale=9,dirt=('#4c4432',.6,.03),hook=quilt)
for p in parts:
    if p.node=='wall' and p.mat=='wall' and vnorm(p)[:,0].mean()<0:p.mat='quilt';p.dens=.55
for z in(z0+.012,.0625,z1-.012):
    ys_=np.linspace(.01,H-.02,30);P=[W(z,y,-.056) for y in ys_];N=[nx_(y) for y in ys_]
    if abs(z-.0625)<.01:sweep('primer',rnd([[.018,-.020],[.018,.020],[.014,.020],[.014,.003],[-.024,.003],[-.024,.016],[-.028,.016],[-.028,-.003],[.014,-.003],[.014,-.020]],.001,1),P,N,sharp=35)
    else:sweep('primer',rnd([[.016,-.011],[.016,.011],[-.020,.011],[-.020,-.011]],.002,2),P,N,sharp=40)
    for i in range(14):screw(W(z+(.012 if abs(z-.0625)<.01 else 0),.09+i*.134,-.076 if abs(z-.0625)>.01 else -.0385),-nx_(.09+i*.134),.0042)
for y in(.46,.70,1.38,1.66):
    n_=nx_(y);P=[W(z,y,-.052) for z in np.linspace(z0+.02,z1-.02,7)];sweep('primer',rnd([[.012,-.016],[.012,.016],[-.014,.012],[-.014,-.012]],.003,2),P,n_,sharp=40)
    for i in range(10):screw(W(z0+.08+i*.108,y,-.0655),-n_,.0038)
for zc in wins:ring('primer',zc,.345,.435,.14,rnd([[-.058,-.014],[-.040,-.014],[-.040,.014],[-.058,.014]],.003,2))
# kick panel, its strips, the trims up both edges and over the top
skin([[(z,y) for y in np.linspace(.030,.300,5)] for z in np.linspace(z0+.015,z1-.015,3)],'kick',.004,dens=.8)
for y in(.020,.310):
    sweep('alu',rnd([[.002,-.009],[.0075,-.009],[.0085,-.006],[.0085,.006],[.0075,.009],[.002,.009]],.001,1),[W(z0+.005,y),W(z1-.005,y)],nx_(y),sharp=30)
    for i in range(8):screw(W(z0+.05+i*.149,y,.0085),nx_(y),.0040)
ys=np.linspace(.0,H,40)
for z,s in((z0,-1),(z1,1)):
    P=[W(z,y,-.020) for y in ys];N=[nx_(y) for y in ys];sweep('surround',rnd([[-.0225,-.004],[.0240,-.004],[.0240,.022],[.0225,.022],[.0225,.0],[-.0225,.0]] if False else [[-.0235,-.0125],[.0235,-.0125],[.0235,.0125],[-.0235,.0125]],.004,2),P,N,sharp=40)
    for i in range(13):y=.08+i*.148;screw(W(z+s*.0125,y,-.020),(0,0,s),.0045)
P=[W(z,H,-.020) for z in np.linspace(z0-.0125,z1+.0125,5)];sweep('surround',rnd([[-.0235,-.010],[.0235,-.010],[.0235,.010],[-.0235,.010]],.004,2),P,nx_(H),sharp=40)
finish(sys.argv[sys.argv.index('--')+1],sizes={'a':2048,'b':2048,'wall':1536},own={'pane':glassy},copies={'seat':seat},aodist=.25,q=78)
