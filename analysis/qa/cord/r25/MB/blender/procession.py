# The kitchen table that was crawled under, and the chair pulled out from it. Built with the table's length along x and the
# chair at its +x end, as in concept/hero.png; then turned so that the chair stands at the game's -z.
from kit import *
import os
SIZE={0:2048,1:1024};EDGE=.004;QUALITY=86;REACH=.45
T=.74;W=dict(light='#c27a34',dark='#935626',contrast=.5,far=[.14,.25],calm=.25,ring=.0018,knot='#5c3014')
P_=Set()
# --- the top: laminate on boards, a beech strip round it
o=round_poly([(-.6,-.375),(.6,-.375),(.6,.375),(-.6,.375)],.035,7)
P_+=slab('laminate',inset(o,.0032),T-.004,T,.0006,.0004,seg=1,dens=1.0,dens2=.05,name='laminate')
r=np.array([[.0,-.0245],[.0032,-.0245],[.0040,-.0235],[.0040,-.0008],[.0034,.0],[.0,.0]]) 
ring=[];m=len(o)
for a,z in((.0040,-.0270),(.0006,-.0270),(.0,-.0262),(.0,-.0010),(.0009,.0001),(.0036,.0002),(.0036,-.0030)):ring.append(np.c_[inset(o,a),np.full(m,T+z)])
R=np.array(ring);per=np.r_[0,np.cumsum(np.linalg.norm(np.diff(o,axis=0),axis=1))];L=np.stack([np.broadcast_to(per,(7,m)),R[...,2],np.zeros((7,m))],2)
P_+=grid('strip',R,True,loc=L,name='strip',dens=1.3,out=R-A(0,0,T-.013),opt=dict(light='#cf9d68',dark='#b27c48',ring=.004,knots=0,contrast=.45,feet=0,worn=.7,dents=1.5))
for i in range(3):
    y=(i-1)*.2460;P_+=slab('raw',round_poly([(-.5945,y-.1225),(.5945,y-.1225),(.5945,y+.1225),(-.5945,y+.1225)],[.034 if i==0 else 0,.034 if i==0 else 0,.034 if i==2 else 0,.034 if i==2 else 0],5),T-.027,T-.0045,.0012,seg=1,name='board',dens=.8,seed=300+i)
for sx in(-1,1):
    for sy in(-1,1):
        x,y=sx*.520,sy*.295
        f=lambda i,u:rrect(.036+.024*smooth(u,0,.86),.036+.024*smooth(u,0,.86),.0045)
        zz=np.linspace(0,T-.0272,7);p=np.c_[x-sx*0+sx*.008*(zz/zz[-1]),y+sy*.008*(zz/zz[-1]),zz]
        P_+=loft('varnished',p,f,up=(0,1,0),end=.004,name='leg',opt=dict(knots=.8,**W))
        # The block in the corner and its two screws.
        cx,cy=sx*.497,sy*.272
        P_+=slab('raw',[(cx,cy),(cx-sx*.105,cy),(cx,cy-sy*.105)],T-.050,T-.0272,.0012,seg=1,name='block',opt=dict(light='#cfa67a',dark='#a97e52'),dens=.9)
        for a,b in((.022,.058),(.058,.022)):
            P_+=turn('screw',[(0,-.0010),(.0042,-.0010),(.0058,-.0004),(.0062,.0004)][::1],14,out=(0,0,-1),name='screw',dens=1.6).move(cx-sx*a,cy-sy*b,T-.0502)
ap=dict(name='apron')
for s in(-1,1):
    P_+=bar('varnished',(-.507,s*.297,T-.0272-.051),(.507,s*.297,T-.0272-.051),.022,.102,.002,end=.0005,opt=dict(feet=0,K=[[-.30,-.012,.0125],[.10,.012,.015],[.23,-.018,.007]] if s<0 else None,knots=.9,**W),dens=1.1,**ap)
    P_+=bar('varnished',(s*.522,-.282,T-.0272-.051),(s*.522,.282,T-.0272-.051),.022,.102,.002,end=.0005,opt=dict(feet=0,knots=1.,**W),**ap)
P_+=bar('raw',(0,-.2865,T-.0272-.014),(0,.2865,T-.0272-.014),.045,.028,.002,end=.0005,name='crossrail',opt=dict(light='#cb9a62',dark='#a26d38'))
# Glue that ran out and was left.
def blob(P):return P*A(1.25,.7,1)*(1+.22*noise3(P,.016,5))[:,None]
P_+=turn('glue',[(0,.011),(.005,.0100),(.0095,.0060),(.0115,.0),(.0105,-.005),(.006,-.009),(0,-.0100)][::-1],18,warp=lambda P:(P.reshape(-1,3)*A(1.25,.6,1)*(1+.20*noise3(P.reshape(-1,3),.016,5))[:,None]).reshape(P.shape),name='glue').move(.004,-.283,T-.0555)
P_+=turn('glue',[(0,.006),(.003,.0045),(.0042,0),(.0030,-.0075),(0,-.0100)][::-1],10,name='glue').move(.011,-.2835,T-.066)
# --- what lies on it
def mug(at,a):
    o=[(0,.0035),(.030,.0035),(.0315,0),(.0355,0),(.0375,.0035),(.0405,.0120),(.0425,.0300),(.0435,.0560),(.0438,.0850),(.0446,.0985),(.0450,.1035),(.0440,.1052),(.0424,.1050),(.0412,.1020)]
    i=[(.0400,.0850),(.0397,.0560),(.0385,.0300),(.0340,.0160),(.0220,.0125),(0,.0120)]
    q=np.vstack([fillet(o[:5],[0,.001,.001,.001,0],1)[:-1],spline(o[4:11],16),o[11:13],spline([o[13],*i],14)]);G=dict(base='#4c6a66',speck='#22302e',specks=1.3,body='#6d4a2e',rough=.20,craze=0.,chip=1.2,pool=.6)
    c=turn('mug',q,44,name='mug',dens=1.3,seed=77)
    h=spline([(.0415,0,.0880),(.0560,0,.0930),(.0720,0,.0880),(.0785,0,.0700),(.0740,0,.0480),(.0590,0,.0330),(.0400,0,.0290)],24);wd=curve([0,.12,.5,.9,1],[.0220,.0165,.0150,.0160,.0220]);th=curve([0,.12,.5,.9,1],[.0130,.0085,.0078,.0085,.0130])
    c+=luted(loft('mug',h,lambda i,u:oval(th(u),wd(u),14),up=(0,1,0),end=0,caps=(0,0),name='handle',seed=77),None,curve([0,.0120,.0300,.0560,.0850,.12],[.0375,.0405,.0425,.0435,.0438,.0446]),.010)
    c+=turn('tea',[(.0383,.0268),(.0370,.0265),(0,.0265)],32,out=(0,0,1),name='dregs',opt=dict(col='#3b2413'))
    return c.rot('z',a).move(*at)
ZT=T+.0002
P_+=mug((.325,.120,ZT),.10)
def phone(at,a):
    w,l,h=.052,.120,.0205;o=round_poly([(-l/2,-w/2),(l/2,-w/2),(l/2,w/2),(-l/2,w/2)],.0135,5);p=slab('phone',o,0,h,.0065,.0045,seg=4,name='phone',dens=1.6,opt=dict(l=l,w=w))
    f=lambda P:P+np.c_[0*P[:,0],0*P[:,0],-(.0022*(P[:,0]/(l/2))**2+.0012*(P[:,1]/(w/2))**2)*smooth(P[:,2],h*.4,h)]
    p=p.bend(f);p+=turn('phone',[(.0052,0),(.0052,.0007),(.0046,.0010),(.0036,.0003),(0,.0001)],16,out=(0,0,1),name='lens',dens=1.6,opt=dict(l=9,w=9)).move(l/2-.020,0,h-.0016);return p.rot('z',a).move(*at)
P_+=phone((.455,-.035,ZT),-.62)
def envelope(at,a):
    e=Set();w,h=.220,.155;K=dict(col='#c39a6a',rough=.88,vary=.05,bump=.00005)
    def back(U,V):x=(U-.5)*w;y=(V-.5)*h;return np.stack([x,y,.0009+.0016*smooth(np.abs(U-.5),.3,.5)*(.5+.5*np.sin(V*5+U*3))],2)
    e+=sheet('kraft',back,16,12,.0006,(w,h),name='envelope',dens=.9,opt=K)
    def front(U,V):x=(U-.5)*w;y=(V-.5)*h;return np.stack([x,y,.0024+.0020*np.sin(pi*U)*np.sin(pi*V*.9)+.0016*smooth(np.abs(U-.5),.3,.5)*(.5+.5*np.sin(V*5+U*3))-.0007*smooth(np.maximum(np.abs(U-.5),.5-V),.44,.5)],2)
    e+=sheet('kraft',front,16,12,.0006,(w,h),name='envelope',opt=dict(seams=1,w=w,h=h,**K))
    # The flap stands where a thumb tore it up.
    def flap(U,V):
        x=(U-.5)*w*(1-.93*V);l=V*.082;b=1.95*smooth(V,0,.35);d=np.diff(l,axis=1,prepend=0);y=h/2-.001+np.cumsum(np.cos(b)*d,1);z=.0012+np.cumsum(np.sin(b)*d,1);return np.stack([x+.004*V*np.sin(U*4),y+.003*np.sin(U*6)*V,z+.004*V*V*np.sin(U*5+1)],2)
    e+=sheet('kraft',flap,14,10,.0006,(w,.082),name='flap',opt=dict(gum=1,**K));return e.rot('z',a).move(*at)
P_+=envelope((.215,.000,ZT),-.30)
def letter(at,a):
    e=Set();w,h=.198,.099;K=dict(col='#e6e1d6',rough=.80,vary=.02,bump=.00002)
    for i in range(3):
        def f(U,V,i=i):x=(U-.5)*w;y=(V-.5)*h;s=(V if i%2 else 1-V);return np.stack([x,y+.0012*i,.0006+.0014*i+(.0065 if i==2 else .0028*i)*s**1.6*(1+.25*np.sin(U*4))+.0006*np.sin(U*6+i)],2)
        e+=sheet('kraft',f,14,10,.0005,(w,h),name='letter',dens=1. if i==2 else .5,opt=K)
    for i in(0,1):
        s=-1 if i==0 else 1;x=np.linspace(-w/2,w/2,14);th=np.linspace(-pi/2,pi/2,6);rows=np.array([np.c_[np.full(6,q),s*h/2+s*.0011*np.cos(th)+.0012*(i+.5),.0013+.0014*i+.0010*np.sin(th)] for q in x]);e+=grid('kraft',rows,False,out=(0,s,0),name='fold',dens=.6,opt=K)
    return e.rot('z',a).move(*at)
P_+=letter((.222,-.018,ZT+.0062),-.20)
# --- the chair: about its seat's middle, facing +y
def chair():
    c=Set();B=dict(light='#b3713a',dark='#8a5026',ring=.0026,knots=.12,contrast=.45,ray=.3,pores=.25,rough=.30,bare='#c99458')
    zy=curve([0,.42,.62,.86],[-.232,-.196,-.206,-.246])
    for s in(-1,1):
        zz=np.r_[np.linspace(0,.38,6),np.linspace(.43,.86,10)];p=np.c_[s*(.178+.012*(1-zz/.86)),zy(zz),zz] if 0 else np.stack([s*(.178+.010*(1-zz/.86)),zy(zz),zz],1);w=curve([0,.42,.70,.86],[.030,.036,.034,.028])
        c+=loft('varnished',p,lambda i,u:rrect(.029,w(zz[i]),.006,3),up=(0,1,0),end=.007,name='post',opt=B)
        q=np.linspace(0,.424,6);c+=loft('varnished',np.stack([s*(.182-.017*q/.424),.196-.026*q/.424,q],1),lambda i,u:rrect(.028+.007*u,.028+.007*u,.006,3),up=(0,1,0),end=.004,name='foreleg',opt=B)
        c+=bar('varnished',(s*.168,-.184,.402),(s*.166,.160,.402),.019,.048,.002,end=.0005,name='rail',opt=dict(feet=0,**B))
        c+=bar('varnished',(s*.182,-.206,.185),(s*.176,.183,.170),.017,.024,.004,end=.0005,name='stretcher',opt=dict(feet=0,worn=.9,**B))
    c+=bar('varnished',(-.152,.166,.402),(.152,.166,.402),.019,.048,.002,end=.0005,name='rail',opt=dict(feet=0,**B));c+=bar('varnished',(-.165,-.197,.402),(.165,-.197,.402),.019,.048,.002,end=.0005,name='rail',opt=dict(feet=0,**B))
    c+=bar('varnished',(-.172,.186,.215),(.172,.186,.215),.017,.026,.004,end=.0005,name='stretcher',opt=dict(feet=0,worn=1.2,**B));c+=bar('varnished',(-.175,-.212,.235),(.175,-.212,.235),.017,.024,.004,end=.0005,name='stretcher',opt=dict(feet=0,**B))
    # The seat: dished for sitting, rounded where knees go over it.
    n=.0205;o=round_poly([(-.203,.196),(-.196,-.170),(-.194+n,-.170),(-.194+n,-.222),(.194-n,-.222),(.194-n,-.170),(.196,-.170),(.203,.196)],[.055,.004,.002,.006,.006,.002,.004,.055],6)
    # a dish needs points inside it: rings toward the middle
    z0,z1=.4265,.4545;rows=[]
    for d,z in((.010,z0),(.003,z0+.0015),(.0,z0+.008),(.0005,z1-.010),(.004,z1-.0035),(.010,z1-.0004)):rows.append(np.c_[inset(o,d),np.full(len(o),z)])
    c0=A(0,-.02);base=rows[-1][:,:2].copy();base[:,1]=np.maximum(base[:,1],-.160)
    for k in(.90,.78,.62,.44,.24,.0):
        q=c0+(base-c0)*k;rows.append(np.c_[q,z1-.0085*np.exp(-((np.hypot((np.abs(q[:,0])-.072)/.095,(q[:,1]+.045)/.120))**2))*(1-smooth(q[:,1],.06,.15))])
    P=np.array(rows);Lc=np.stack([P[...,1],P[...,0],P[...,2]],2);S_=dict(feet=0,light='#a96a38',dark='#7c4621',ring=.0021,knots=0,contrast=.35,calm=.4,ray=.3,pores=.25,rough=.42,worn=1.1,bare='#c08a52')
    c+=grid('varnished',P,True,loc=Lc,kind='turn',name='seat',dens=1.25,seed=501,opt=S_)+cap('varnished',P[0],(0,0,-1),Lc[0],name='seat',dens=.4,seed=501,opt=S_)
    c+=cap('varnished',[(-.172,-.217,z1-.0007),(.172,-.217,z1-.0007),(.172,-.150,z1-.0007),(-.172,-.150,z1-.0007)],(0,0,1),[(-.217,-.172,.03),(-.217,.172,.03),(-.150,.172,.03),(-.150,-.172,.03)],name='seatback',seed=501,opt=S_)
    # The dish is known: its normals are taken from it, not from the facets.
    for p in c:
        if p.name=='seat':
            q=p.v;H=lambda x,y:-.0085*np.exp(-((np.hypot((np.abs(x)-.072)/.095,(y+.045)/.120))**2))*(1-smooth(y,.06,.15));e=1e-3;k=(q[:,2]>z1-.0105)&(p.n[:,2]>.35)&(np.abs(q[:,0])<.183)&(q[:,1]<.178)&(q[:,1]>-.215);nn=unit(np.c_[-(H(q[:,0]+e,q[:,1])-H(q[:,0]-e,q[:,1]))/(2*e),-(H(q[:,0],q[:,1]+e)-H(q[:,0],q[:,1]-e))/(2*e),np.ones(len(q))]);p.n=np.where(k[:,None],nn,p.n)
    t=np.linspace(-1,1,11)
    for z,h in((.818,.066),(.655,.056)):
        y=float(zy(z));pth=np.stack([t*.1655,y-.014*(1-t*t)+.001,np.full(11,z)],1);c+=loft('varnished',pth,rrect(.020,h,.0055,3),up=(0,-.14,1),end=.0005,name='back',dens=1.15,opt=dict(feet=0,worn=.8,**B))
    f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'procession_towel.npy')
    if os.path.exists(f):
        G=np.load(f);c+=sheet('towel',lambda U,V:G,G.shape[0]-1,G.shape[1]-1,.0016,(.64,.30),edge=1,name='towel',dens=1.25,opt=dict(size=[.54,.30]))
    return c
P_+=chair().rot('z',pi/2+.20).move(1.02,-.04,0)
parts=P_.rot('z',pi/2)
for p in parts:
    if p.name in('mug','handle','phone','lens','envelope','flap','letter','fold','towel','dregs'):p.atlas=1
def laminate(c):
    from mats import fbm,noise,cells,st,hx,mix,full,use
    q=c.L*np.array([1,1,0],np.float32);n=fbm(q,.10,201,3);col=hx('#dac8a8')*(1+.022*n)[:,None]
    for s,t,colr,sd in((.0033,.15,'#b48f63',202),(.0024,.20,'#c4a57c',203),(.0055,.70,'#8f7350',204)):
        w0=q+.0012*np.stack([noise(q,.004,sd+20),noise(q,.004,sd+21),0*n],1);d,w=cells(w0*np.array([1,.62,1],np.float32),s,sd);col=mix(col,hx(colr),st(-d,-(.16+.16*w),-(.05+.10*w))*(w>t)*.85)
    # What a table has had done to it: rings of cups, cuts, a dull patch at each place.
    r=full(c,.34)+.035*n
    for x,y,ra in((.05,.17,.041),(-.31,-.13,.043),(.40,-.21,.040)):
        d=np.abs(np.hypot(q[:,0]-x,q[:,1]-y)-ra);k=st(-d,-.0024,-.0006)*(noise(c.P,.03,206)>-.4);col=col*(1-.10*k)[:,None];r=r+.12*k
    sc=st(np.abs(noise(q@np.array([[.8,.6,0],[-.6,.8,0],[0,0,1]],np.float32),(.09,max(c.px*.8,.0005),.05),207)),2.4,3.);col=col*(1-.10*sc)[:,None];r=r+.10*sc+.10*st(fbm(q,.14,208,2),.2,1.2)
    return col.astype(np.float32),np.clip(r,.2,.8),full(c,0),(-.00003*sc+.000012*noise(q,.0012,209)).astype(np.float32)
def raw(c,light='#e3c09a',dark='#c4946a'):
    from mats import wood_,fbm,noise,st,hx,mix,full,cells
    col,h,k=wood_(c,light,dark,.0024,.6,.40,'#9a6a3e',(.06,.16));n=fbm(c.P,.06,211,3);cav=1-st(c.ao,.25,.85)
    saw=np.sin(c.L[:,0]/.0042*2*np.pi+2.2*noise(c.L,(.2,.06,1),212))*st(noise(c.L,(.25,.1,1),213),-.2,.8);col=col*(1+.030*saw+.05*n)[:,None]*(1-.26*cav[:,None]);col=mix(col,hx('#6e5136'),.35*st(n+cav,.8,1.9))
    # Pencil: two strokes by the end of the rail, and a tick.
    dn=c.N[:,2]<-.8;pc=np.zeros(c.n,np.float32)
    for a,b in(((-.115,-.205),(-.060,-.245)),((.062,-.247),(.093,-.222)),((-.30,.10),(-.285,.082)),((-.285,.082),(-.245,.125))):
        # (P is in the game's frame: turned a quarter from the build's.)
        A_=np.array([-a[1],a[0]]);B=np.array([-b[1],b[0]]);v=B-A_;t=np.clip(((c.P[:,:2]-A_)@v)/(v@v),0,1);d=np.linalg.norm(c.P[:,:2]-A_-t[:,None]*v,axis=1);pc=np.maximum(pc,st(-d,-.0016,-.0004)*(.6+.4*(noise(c.P,.0012,214)>-.3)))
    col=mix(col,hx('#4a4540'),pc*dn*.75)
    return col.astype(np.float32),full(c,.86)+.04*n,full(c,0),(h*1.4+.00005*saw+.00006*noise(c.L,(.02,.0008,.0008),215)).astype(np.float32)
def screw(c):
    from mats import fbm,st,hx,full
    x,y=c.L[:,0],c.L[:,1];a=np.maximum(st(-np.abs(x),-.0011,-.0006)*(np.abs(y)<.0040),st(-np.abs(y),-.0011,-.0006)*(np.abs(x)<.0040));n=fbm(c.L,.003,221,2);return hx('#7a5f49')*(1+.2*n-.75*a)[:,None],full(c,.5)+.1*n,full(c,.7)*(1-a),-.0006*a
def glue(c):
    from mats import fbm,hx,full
    n=fbm(c.L,.006,222,3);return hx('#b06a16')*(1+.18*n)[:,None],full(c,.14),full(c,0),.0002*n
def mug_(c):
    from mats import glaze,fbm,noise,st,hx,mix
    col,r,m,h=glaze(c,'#4e6e69','#22302e',1.9,.19,0,.6,1.,0.,'#6d4a2e');n=fbm(c.L,.014,223,4);run=noise(c.L,(.006,.006,.05),224);col=mix(col,hx('#324b47'),np.clip(.35*st(n+.5*run,.1,1.4)+.35*st(-c.L[:,2],-.03,-.004),0,1));col=mix(col,hx('#8a7a55'),.30*st(-n-.3*run,.7,1.7))
    # Thrown: rings of the fingers; bare clay at the foot and where lips have been.
    b=np.maximum(st(-c.L[:,2],-.0042,-.0028),.75*st(c.L[:,2]+.0012*n,.1036,.1050));col=mix(col,hx('#7a5638')*(1+.08*noise(c.L,.0012,225))[:,None],b*.8);return col,r+.45*b,m,h+0*.00018*np.sin(c.L[:,2]/.0075*2*np.pi+.6*n)-.0002*b
def phone_(c,l=.12,w=.052):
    from mats import fbm,noise,cells,st,hx,mix,full
    n=fbm(c.P,.02,231,3);g=noise(c.L,max(.0009,c.px),232);col=hx('#2b2a29')*(1+.10*n)[:,None];r=full(c,.46)+.05*n;h=.000025*g
    if l<1:
        x,y=c.L[:,0],c.L[:,1];top=c.N[:,2]>.35;d=np.minimum(l*.5-.034-x,x+l*.5-.010);sm=st(-np.abs(d),-.0007,-.0002)*top;gr=top*(np.abs(x+l*.5-.022)<.006)*(np.sin((x)/.0022*2*np.pi)>0)*(np.abs(y)<.012);side=st(-np.abs(c.L[:,2]-.0085),-.0006,-.0002)*(np.abs(c.N[:,2])<.7);k=np.maximum(np.maximum(sm,gr*.7),side);col=col*(1-.65*k[:,None]);h=h-.0004*k
        sc=st(np.abs(noise(c.L@np.array([[.9,.43,0],[-.43,.9,0],[0,0,1]],np.float32),(.02,c.px,.02),233)),2.3,2.9);col=col*(1+.7*sc[:,None]);e=st(c.edge+.10*n,.16,.5);col=mix(col,hx('#6b6258'),.45*e);r=r+.12*sc-.10*e
    else:col=mix(col,hx('#0b0c10'),(np.hypot(c.L[:,0],c.L[:,1])<.0036)*1.);r=np.where(np.hypot(c.L[:,0],c.L[:,1])<.0036,.06,.35)
    return col.astype(np.float32),np.clip(r,.05,.9).astype(np.float32),full(c,0),h.astype(np.float32)
def kraft(c,col='#c39a6a',rough=.88,vary=.05,bump=.00005,seams=0,w=.22,h=.155,gum=0):
    from mats import fbm,noise,st,hx,mix,full
    n=fbm(c.L,.05,241,3);f=noise(c.L,(.006,max(.0007,c.px),.01),242);k=hx(col)*(1+vary*(.6*n+.5*f))[:,None]*(1-.40*(1-st(c.ao,.1,.6)))[:,None];z=bump*f+.0002*fbm(c.L,.03,243,3)
    if seams:
        # The two side folds lie under the long one: a step in the paper where each ends.
        x,y=c.L[:,0],c.L[:,1];for_=np.abs(np.abs(x)-(w/2-(y+h/2)*.62-.004));m=st(-for_,-.0009,-.0002)*(y<h*.32);k=k*(1-.16*m)[:,None];z=z+.0003*((np.abs(x)>(w/2-(y+h/2)*.62-.004)))
    if gum:k=mix(k,k*.88,st(c.L[:,1],.018,.022)*(c.L[:,2]<0));
    return k.astype(np.float32),full(c,rough)+.03*n,full(c,0),z.astype(np.float32)
def towel(c,size=(.54,.30)):
    from mats import linen,hx,mix,st,noise,fbm
    L0=c.L.copy();col,r,m,h=linen(c,'#a4adb6',.0011,.94,.028,.011,.6,size,'#c5ccd2',.0002,.5);x=c.L[:,0]+size[0]/2
    for a in(.040,.066):
        k=st(-np.abs(x-a),-.0068,-.0056)+st(-np.abs(size[0]-x-a),-.0068,-.0056);col=mix(col,hx('#47667f')*(1+.08*noise(c.L,(.001,.012,.1),251))[:,None],np.clip(k,0,1)*.9)
    s=fbm(c.L,.05,252,3);col=mix(col,hx('#8d8a80'),.16*st(s,.5,1.6));return col.astype(np.float32),r,m,h
def strip(c,**k):
    from mats import varnished,fbm,noise,st,hx,mix
    col,r,m,h=varnished(c,**k);n=noise(c.P,.0055,261)+.7*noise(c.P,.0022,262)
    # (The game's frame.) Something heavy caught it once, by the middle of the long side.
    for y,s,w in((-.03,-1,.021),(.41,1,.009),(-.47,1,.007)):
        d=np.hypot((c.P[:,1]-y)/w,(c.P[:,2]-.7385)/.0085)+.28*n;k_=st(-d,-1.05,-.80)*(np.sign(c.P[:,0])==s);b=st(-d,-1.35,-1.0)*(np.sign(c.P[:,0])==s);f=noise(c.P,(.0009,.012,.0009),263);col=mix(col,hx('#7a5230'),.55*b*(1-k_));col=mix(col,hx('#c9a271')*(1+.22*f)[:,None],k_);r=r+.4*k_;h=h-.0011*k_+.00025*f*k_
    return col.astype(np.float32),np.clip(r,.1,.95),m,h.astype(np.float32)
PAINT=dict(strip=strip,laminate=laminate,raw=raw,screw=screw,glue=glue,mug=mug_,phone=phone_,kraft=kraft,towel=towel)
