# The pew. x along it, its front to -y.
from kit import *
SIZE={0:2048,1:2048};EDGE=.006;QUALITY=88;REACH=.5
P_=Set();L=1.71;H=.0225
# --- an end: arm scrolled over in front, the sweep up into a round head, an eye through it, an arch between its feet. (f forward, h up)
zc,yc,R=-.150,1.100,.170
def end():
    a0,a1=-.98,pi+.98;hd=[(zc+R*np.cos(t),yc+R*np.sin(t)) for t in np.linspace(a0,a1,40)]
    sc=[(.232+.066*np.cos(t),.612+.066*np.sin(t)) for t in np.linspace(-1.72,2.05,20)]
    sw=spline([sc[-1],(.165,.6655),(.110,.660),(.050,.672),(.000,.712),(-.034,.780),(-.050,.860),(-.055,.935),hd[0]],30)
    ft=lambda t:(-.030+.172*np.cos(t),.004+.098*np.sin(t))
    ar=[ft(t) for t in np.linspace(pi,0,20)]
    o=[(-.300,.0),(-.215,.0),*[(q[0],max(q[1],.012)) for q in ar],(.155,.0),(.240,.0),(.2405,.30)]
    o=round_poly([(-.300,0),(-.212,0)],0) if 0 else np.array(o)
    low=np.vstack([dense_([(-.248,.93),(-.262,.80),(-.268,.5),(-.268,.0)],.06),[(-.196,.0)],[(q[0],q[1]) for q in ar],[(.150,.0)],[(.222,0)],dense_([(.222,.03),(.2225,.536)],.08)])
    return np.vstack([low,sc,sw[1:-1],hd])
def dense_(p,st_):
    o=[]
    for a,b in zip(p[:-1],p[1:]):
        a,b=A(*a),A(*b);k=max(1,int(np.ceil(np.linalg.norm(b-a)/st_)));o+=[a+(b-a)*i/k for i in range(k)]
    return np.array(o+[A(*p[-1])])
E_=end();t=np.arange(40)/40*2*pi;eye=np.c_[zc+.070*np.cos(t),yc+.070*np.sin(t)]
def side(s):
    # Grain upright: x of the board is height. The edge is rolled, with a fine groove inside it.
    lc=lambda P:np.stack([P[...,1],P[...,0],P[...,2]],-1);g=Set();sd=700+s;k=dict(name='end',opt=dict(spiral=1),dens=1.1)
    a=np.sum(E_[:,0]*np.roll(E_[:,1],-1)-E_[:,1]*np.roll(E_[:,0],-1));o=E_ if a>0 else E_[::-1]
    prof=[(.0165,-H),(.0140,-H+.0024),(.0115,-H+.0003),(.0085,-H+.0004),(.0040,-H+.0022),(.0010,-H+.0065),(0,-H+.0115)];prof=prof+[(a_,-z) for a_,z in prof[::-1]]
    P=np.array([np.c_[inset(o,a_),np.full(len(o),z)] for a_,z in prof]);T=np.roll(o,-1,0)-np.roll(o,1,0);out=np.zeros_like(P);out[...,:2]=unit(np.c_[T[:,1],-T[:,0]]);out[...,2]=np.sign(P[...,2])*.4
    g+=grid('oak',P,True,loc=lc(P),out=out,seed=sd,**k)
    e=np.c_[zc+.0835*np.cos(t),yc+.0835*np.sin(t)]
    for z,n in((H,1),(-H,-1)):
        q=holed(inset(o,.0165),[e]);Q=np.c_[q,np.full(len(q),z)];g+=cap('oak',Q,(0,0,n),lc(Q),seed=sd,**k)
    # The eye and the bead round it, turned in one.
    b=[(.0835,H),(.0825,H-.0014),(.0812,H),(.0800,H+.0030),(.0770,H+.0050),(.0738,H+.0038),(.0715,H+.0004),(.0700,H-.0060)];b=b+[(r,-z) for r,z in b[::-1]];Q=np.array([[(zc+r*np.cos(x),yc+r*np.sin(x),z) for x in t] for r,z in b]);oo=Q-np.array([zc,yc,0]);oo[...,:2]*=-1;oo[...,2]=np.sign(Q[...,2])*np.abs(oo[...,2])*2
    g+=grid('oak',Q,True,loc=lc(Q),out=oo,seed=sd,name='eye',dens=1.2)
    for f,h in((.158,.405),(-.215,.415)):
        g+=turn('oak',[(0,.0075),(.007,.0070),(.0130,.0050),(.0168,.0015),(.0172,-.001)][::-1],20,name='plug',opt=dict(ray=0)).move(f,h,H)
    # f -> -y, h -> z, thickness -> x (outside is where the plugs are)
    return lay(g,((s*(L/2+H),0,0),(0,-1,0),(0,0,1),(s,0,0)) if s<0 else ((s*(L/2+H),0,0),(0,-1,0),(0,0,1),(-1,0,0))) if 0 else lay_side(g,s)
def lay_side(g,s):
    for p in g:
        v=p.v;n=p.n;p.v=np.c_[s*(L/2+H)+s*v[:,2],-v[:,0],v[:,1]];p.n=np.c_[s*n[:,2],-n[:,0],n[:,1]]
        if s>0:p.f=[q[::-1] for q in p.f]
    return g
def fixwind(g):
    for p in g:
        c=0
        for q in p.f[:60]:
            a=p.v[list(q[:3])];c+=np.cross(a[1]-a[0],a[2]-a[0])@p.n[list(q)].mean(0)
        if c<0:p.f=[q[::-1] for q in p.f]
    return g
P_+=side(-1)+side(1)
# --- the seat and its rails
O=dict(feet=0)
P_+=loft('oak',[(-L/2-.004,0,0),(L/2+.004,0,0)],[(-.200,-.004),(-.196,-.0195),(-.188,-.020),(.196,-.020),(.203,-.015),(.205,-.004),(.2045,.008),(.199,.0165),(.190,.020),(-.200,.020)][::1],up=(0,0,1),end=0,name='seat',dens=1.0,opt=dict(worn=1.2,**O)).move(0,-.035,.440)
P_+=bar('oak',(-L/2,-.185,.370),(L/2,-.185,.370),.030,.100,.004,end=.0005,name='rail',opt=O)+bar('oak',(-L/2,.150,.370),(L/2,.150,.370),.030,.100,.004,end=.0005,name='rail',dens=.8,opt=O)
# --- the back: frame and three panels, made upright and leant
B=Set();z0,z1=.012,.415;yb=0
rail=lambda z,h,**q:bar('oak',(-L/2,0,z),(L/2,0,z),.032,h,.003,end=.0005,name='backrail',opt=dict(feet=0),**q)
B+=rail(z0+.035,.070)+rail(z1-.033,.066)
xs=[-L/2+.033,-.291,.291,L/2-.033]
for i,x in enumerate(xs):B+=bar('oak',(x,0,z0+.0695),(x,0,z1-.0655),.066 if i in(0,3) else .070,.032,.003,up=(0,1,0),end=.0005,name='stile',opt=dict(feet=0))
for i in range(3):
    a,b=xs[i]+.030,xs[i+1]-.030;m=(a+b)/2;w,h=b-a,z1-z0-.13
    P=Set();lo,hi=z0+.066,z1-.062
    for sg in(-1,1):
        # Fielded: thin at its edges, where it lies in the groove.
        r=lambda d,y:np.array([(a+d,sg*y,lo+d),(b-d,sg*y,lo+d),(b-d,sg*y,hi-d),(a+d,sg*y,hi-d)]);q=np.array([r(0,.0045),r(.0235,.0062),r(.0245,.0080)]);g_=grid('oak',np.repeat(q,1,1),True,loc=q,out=np.tile(A(0,sg,0),(3,4,1)),name='panel',seed=720+i,opt=dict(feet=0,ray=1.5 if i==1 else 1.));g_[0].uv=np.c_[g_[0].v[:,0],g_[0].v[:,2]];nn=A(0,sg,0);g_[0].n=unit(g_[0].n*.4+nn)
        P+=g_+cap('oak',q[-1],(0,sg,0),q[-1],name='panel',seed=720+i,opt=dict(feet=0,ray=1.5 if i==1 else 1.))
    B+=P
# The moulded cap along the top.
pr=[(-.030,.0),(-.030,.006),(-.0265,.010),(-.0265,.013),(-.031,.017),(-.0325,.024),(-.0300,.031),(-.0230,.036),(-.010,.0385),(.010,.0385),(.0230,.036),(.0300,.031),(.0325,.024),(.031,.017),(.0265,.013),(.0265,.010),(.030,.006),(.030,.0)][::-1]
B+=loft('oak',[(-L/2,0,z1),(L/2,0,z1)],pr,up=(0,0,1),end=0,name='cap',dens=1.2,opt=dict(feet=0,worn=1.))
P_+=B.rot('x',-.14).move(0,.165,.452)
# --- the shelf for the row behind, its lip and stops
P_+=bar('oak',(-L/2,.252,.520),(L/2,.252,.520),.088,.018,.003,end=.0005,name='shelf',opt=O)+bar('oak',(-L/2,.291,.541),(L/2,.291,.541),.012,.034,.003,end=.0005,name='lip',opt=O)
for s in(-1,1):P_+=bar('oak',(s*(L/2-.007),.212,.548),(s*(L/2-.007),.284,.548),.012,.044,.003,name='stop',opt=O)
# --- the runner
o=round_poly([(-.838,-.178),(.838,-.178),(.838,.178),(-.838,.178)],.040,7);o=np.vstack([np.linspace(o[i],o[(i+1)%len(o)],max(1,int(np.ceil(np.linalg.norm(o[(i+1)%len(o)]-o[i])/.05))),endpoint=False) for i in range(len(o))])
rows=[]
for d,z in((.012,0),(.003,.002),(0,.010),(.003,.0175),(.012,.0215)):rows.append(np.c_[inset(o,d),np.full(len(o),z)])
c=lambda q:.0245+.0075*np.sin(np.clip((q[:,1]+.178)/.356,0,1)*pi)-.0065*np.exp(-((np.abs(q[:,0]+.05)-.40)/.19)**2)*np.exp(-(q[:,1]/.12)**2)+.0016*noise3(np.c_[q,q[:,:1]*0],.09,3)
for k in(.86,.68,.46,.22,0):
    b=inset(o,.012);q=np.c_[np.sign(b[:,0])*np.maximum(np.abs(b[:,0])-.166*(1-k),0),b[:,1]*k];q[:,0]=b[:,0]*(1-(1-k)*.17);rows.append(np.c_[q,c(q)])
RP=np.array(rows);RU=grid('velvet',RP,True,kind='turn',name='runner',dens=1.1)+cap('velvet',RP[0],(0,0,-1),name='runner',dens=.2)
for z in(.004,.0185):RU+=tube('velvet',np.c_[inset(o,-.0005),np.full(len(o),z)][list(range(len(o)))+[0]],.0036,6,cap_=False,name='piping',cutlong=.8,opt=dict(cord=1))
P_+=RU.move(0,-.045,.4602)
# --- the book, and its ribbon
def book(at,a):
    w,h,t=.170,.235,.046;g=Set();K=dict(col='#b9a88c')
    for z in(0,t-.0034):g+=slab('cloth',round_poly([(-w/2+.004,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2+.004,h/2)],[.001,.005,.005,.001],2),z,z+.0034,.0012,name='board',dens=1.3,opt=K)
    th=np.linspace(-pi/2,pi/2,11);r=t/2-.0003;sec=np.r_[np.c_[-r*.42*np.cos(th),r*np.sin(th)],np.c_[-(r-.003)*.42*np.cos(th[::-1])+.0005,(r-.003)*np.sin(th[::-1])]];g+=loft('cloth',[(-w/2+.004,-h/2,t/2),(-w/2+.004,h/2,t/2)],np.c_[sec[:,0],sec[:,1]],up=(0,0,1),end=0,name='spine',dens=1.3,opt=K)
    q=round_poly([(-w/2+.004,-h/2+.004),(w/2-.005,-h/2+.004),(w/2-.005,h/2-.004),(-w/2+.004,h/2-.004)],.001,1);g+=slab('pages',q,.0034,t-.0034,.0006,name='pages',dens=1.2)
    # The ribbon comes out at the foot of the page, over the edge of the seat, and hangs.
    p=spline([(.02,-.05,.022),(.022,-.112,.021),(.024,-.128,.014),(.027,-.150,.0025),(.030,-.172,.0010),(.031,-.186,-.006),(.0315,-.1895,-.030),(.033,-.1875,-.062),(.0345,-.1885,-.085)],36);n_=len(p)
    def f(U,V):
        i=(U[:,0]*(n_-1)).round().astype(int);T=unit(np.gradient(p,axis=0))[i];X=unit(np.cross(T,A(0,-.5,1)) if 0 else np.tile(A(1,.05,0),(len(i),1)));cut=np.where(U>.999,-.004*np.abs(V-.5)*2,0);return p[i][:,None]+X[:,None]*((V-.5)*.0125)[...,None]+T[:,None]*0+np.stack([0*V,0*V,cut*0],-1)
    g+=sheet('ribbon',f,n_-1,2,.0007,(.30,.0125),edge=0,name='ribbon',dens=1.6)
    return g.rot('z',a).move(*at)
P_+=book((.42,-.060,.4602+.0225),.10)
parts=P_
for p in parts:
    if p.name in('board','spine','pages','ribbon','runner','piping'):p.atlas=1
def oak_end(c,**k):
    from mats import oak,st,fbm
    sp=k.pop('spiral',0);col,r,m,h=oak(c,**k)
    if sp:
        # The scroll, one line cut with a gouge.
        x,y=c.L[:,1]-.232,c.L[:,0]-.612;rr=np.hypot(x,y);a=np.arctan2(y,x);t=(rr-.004)/.0125;d=np.abs(((t-a/(2*np.pi))+.5)%1-.5)*.0125*2;g=st(-d*1.0,-(.0026+.0050*rr/.04),-(.0004+.0022*rr/.04))*(rr<.0415)*(rr>.002);col=col*(1-.55*g)[:,None];h=h-.0019*g
        # Drawn along the floor once: two long scratches low on it.
        for u,v in((.17,.10),(.30,-.03)):
            q=np.abs(c.L[:,0]-u-v*c.L[:,1]-.02*np.sin(c.L[:,1]*7));s=st(-q,-.0016,-.0003)*st(fbm(c.L,.05,9,2),-.3,.5);col=col*(1+.28*s)[:,None];h=h-.00015*s
    return col.astype(np.float32),r,m,h.astype(np.float32)
def velvet(c,cord=0):
    from mats import fbm,noise,st,hx,mix,full
    n=fbm(c.P*np.array([1,1.4,1],np.float32),.10,401,4);g=noise(c.L,max(c.px*1.1,.0009),402);col=hx('#551a20')*(1+.16*g)[:,None];cr=np.exp(-((np.abs(c.P[:,0]+.05)-.40)/.22)**2)
    # Where it was sat on the pile lies over and takes the light.
    k=np.clip(.55*st(n+.9*cr,.1,1.5)+.10*g,0,1);col=mix(col,hx('#8a3a3b'),k);col=mix(col,hx('#2c0b10'),.55*st(-n+.3*g,.7,1.7));col=col*(1-.55*(1-st(c.ao,.1,.6)))[:,None]
    if cord:col=col*(1+.18*np.sin((c.L[:,0]*900+np.arctan2(c.L[:,2],c.L[:,1])*1)))[:,None]*1.12
    return np.clip(col,0,1).astype(np.float32),full(c,.92)-.10*k,full(c,0),(.00022*g-.0006*k*0+.0003*n).astype(np.float32)
def cloth(c,col='#b9a88c'):
    from mats import linen,fbm,st,hx,mix
    k,r,m,h=linen(c,col,.0009,.86,.035,0,.1,None,'#fff',.00010,.5);n=fbm(c.P,.03,411,3);e=st(c.edge+.10*n,.10,.5);k=mix(k,hx('#8b6d4b'),.45*e);k=mix(k,hx('#7d6a50'),.22*st(n,.3,1.6));return k.astype(np.float32),r,m,h
def pages(c):
    from mats import noise,fbm,st,hx,full
    n=fbm(c.P,.05,421,3);l=noise(c.L,(.08,.08,max(.0006,c.px)),422);return (hx('#cfae78')*(1+.11*l+.05*n)[:,None]*(1-.35*(1-st(c.ao,.05,.5)))[:,None]).astype(np.float32),full(c,.85),full(c,0),(.00007*l).astype(np.float32)
def ribbon(c):
    from mats import noise,fbm,st,hx,full
    l=noise(c.L,(.001,.02,1),431);n=fbm(c.L,.03,432,2);return (hx('#c99a3a')*(1+.10*l+.10*n)[:,None]).astype(np.float32),full(c,.45)+.05*l,full(c,0),(.00003*l).astype(np.float32)
PAINT=dict(oak=oak_end,velvet=velvet,cloth=cloth,pages=pages,ribbon=ribbon)
