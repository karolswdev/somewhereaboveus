# The telephone table from a hall. x along it, its front to -y (the game's +z).
from kit import *
SIZE={0:2048,1:2048};EDGE=.004;QUALITY=88;REACH=.35;ALPHA={2:.46}
T=.741;P_=Set();TK=dict(light='#86552f',dark='#4a2c18',ring=.0014,knots=0,contrast=.42,pores=.9,ray=.15,calm=.35,far=[.08,.2],rough=.38,bare='#b17a48',worn=.55)
W=dict(feet=0,**TK)
# --- the table
o=round_poly([(-.40,-.18),(.40,-.18),(.40,.18),(-.40,.18)],.014,5);P_+=slab('varnished',o,T-.021,T,.0085,.0075,seg=5,name='top',dens=1.35,dens2=.35,opt=W)
for sx in(-1,1):
    for sy in(-1,1):
        z=np.linspace(0,T-.0205,9);u=z/z[-1];p=np.c_[sx*(.383-.021*u),sy*(.168-.016*u),z];P_+=loft('varnished',p,lambda i,k:oval(.0205+.0185*smooth(k,0,.9),.0205+.0185*smooth(k,0,.9),18),up=(0,1,0),end=.0025,name='leg',opt=TK)
zc=T-.021-.057
for s in(-1,1):P_+=bar('varnished',(s*.363,-.140,zc),(s*.363,.140,zc),.016,.112,.0015,end=.0005,name='side',opt=W)
P_+=bar('varnished',(-.352,.154,zc),(.352,.154,zc),.016,.112,.0015,end=.0005,name='back',opt=W)
P_+=bar('varnished',(-.352,-.155,T-.021-.106),(.352,-.155,T-.021-.106),.020,.014,.002,end=.0005,name='rail',opt=W)
# The drawer: its front in its opening, with the dark all round it.
P_+=slab('varnished',[(-.3435,-.0455),(.3435,-.0455),(.3435,.0455),(-.3435,.0455)],-.009,.009,.0016,.0005,seg=2,name='drawer',dens=1.25,opt=dict(feet=0,**{**TK,'worn':.8})).rot('x',pi/2).move(0,-.1555,T-.021-.0495)
P_+=bar('plain',(-.351,-.1440,T-.021-.050),(.351,-.1440,T-.021-.050),.004,.100,.0005,name='dark',dens=.2,opt=dict(col='#140b06',rough=.9))
P_+=turn('brass',[(0,-.002),(.0085,-.002),(.0088,.0006),(.0062,.0018),(.0046,.0050),(.0050,.0090),(.0085,.0125),(.0118,.0158),(.0122,.0182),(.0105,.0206),(.0060,.0220),(0,.0224)],28,name='knob',dens=1.8).rot('x',pi/2).move(0,-.1645,T-.021-.0495)
P_+=slab('varnished',[(-.350,-.148),(.350,-.148),(.350,.148),(-.350,.148)],.206,.220,.0030,.0025,seg=3,name='shelf',dens2=.5,opt=W)
SET=Set()
# --- the directory: a block of thin leaves, its limp cover, a corner turned
def directory(at,a):
    w,d,h=.225,.275,.056;g=Set();j=lambda P:P+np.c_[.0035*np.sin(P[:,2]/h*2.2+.4)*np.ones(len(P)),.0016*np.sin(P[:,2]/h*3),-(.004*smooth(P[:,0],.03,.12)+.0025*smooth(np.abs(P[:,1]),.08,.15))*smooth(P[:,2],.01,h)]
    q=round_poly([(-w/2+.004,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2+.004,d/2)],.0015,1);q=np.vstack([np.linspace(q[i],q[(i+1)%len(q)],max(1,int(np.ceil(np.linalg.norm(q[(i+1)%len(q)]-q[i])/.03))),endpoint=False) for i in range(len(q))])
    rows=[np.c_[q,np.full(len(q),z)] for z in np.linspace(.001,h-.001,7)];g+=grid('pages',np.array(rows),True,name='pages',dens=1.2).bend(j);tp=rows[-1];g+=grid('pages',np.array([tp[:,:3]*A(1-k,1-k,1) for k in(0,.5,1)]),True,kind='turn',out=(0,0,1),name='pages',dens=.8,opt=dict(lines=0)).bend(j)
    W_=w+.003;D=d+.004
    def cover(U,V):
        # Round the back, over the top; the near right corner has been turned up and pressed down again.
        s=U*(W_*2+h+.004);x=np.where(s<W_,W_/2-s,np.where(s<W_+h,-W_/2-.0042*np.sin(np.clip((s-W_)/h,0,1)*pi),-W_/2+(s-W_-h)));z=np.where(s<W_,.0002,np.where(s<W_+h,(s-W_),h+.0004));y=(V-.5)*D
        P=np.stack([x,y,z],-1);B=j(P.reshape(-1,3)).reshape(P.shape);B[...,2]=np.maximum(B[...,2],.0003);top=s>W_+h+.01;e=np.clip((x-W_/2+.034)+(-y-D/2+.034),0,None)*top;B[...,2]+=.0015*noise3(P.reshape(-1,3),.08,5).reshape(U.shape)**2*top+2.6*e**1.6*.32;B[...,0]-=.5*e*.5;B[...,1]+=.5*e*.5;return B
    g+=sheet('cover',cover,44,24,.0011,None,name='cover',dens=1.15,opt=dict());return g.rot('z',a).move(*at)
SET+=directory((.075,-.005,.2202),pi/2*0+.10)
# --- a pad for messages, its top sheet curling; a pencil
def pad(at,a):
    w,d=.105,.145;g=slab('pages',[(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)],0,.0072,.0004,seg=1,name='pad',dens=1.3,opt=dict(col='#e6d8bf',lines=.5))
    def top(U,V):
        x=(U-.5)*w;y=(V-.5)*d;e=np.clip((x-w/2+.030)+(-y-d/2+.036),0,None);k=19.;an=np.minimum(e*k,1.7);l=1/k;return np.stack([x-.62*(e-l*np.sin(an)),y+.62*(e-l*np.sin(an)),.0078+l*(1-np.cos(an))],-1)
    g+=sheet('pages',top,20,26,.0003,(w,d),edge=0,name='sheet',dens=1.3,opt=dict(col='#eadec8',lines=0));g+=slab('plain',[(-w/2-.0005,d/2-.013),(w/2+.0005,d/2-.013),(w/2+.0005,d/2+.0006),(-w/2-.0005,d/2+.0006)],.0003,.0084,.0006,seg=1,name='binding',opt=dict(col='#7d4a3a',rough=.8));return g.rot('z',a).move(*at)
SET+=pad((.200,-.025,T+.0002),.16)
def pencil(a,b,r=.0037):
    a,b=A(*a),A(*b);d=unit(b-a);L=np.linalg.norm(b-a);x=np.r_[0,.0006,np.linspace(.002,L-.020,6),L-.0185,L-.010,L-.0050,L-.0008,L];k=np.r_[.90,1,np.ones(6),1.0,.60,.32,.09,.04]*r;t=np.arange(12)/12*2*pi;hx_=1/np.cos((t+pi/6)%(pi/3)-pi/6)*.90;rows=[]
    for q,s in zip(x,k):
        f=smooth(q,L-.021,L-.017);u=s*(hx_*(1-f)+f);rows.append(np.c_[np.full(12,q),u*np.cos(t),u*np.sin(t)])
    P=np.array(rows);g=grid('pencil',P,True,loc=P,name='pencil',dens=1.6,opt=dict(L=float(L)))+cap('pencil',P[0],(-1,0,0),P[0],name='pencil',opt=dict(L=float(L)));Y=unit(np.cross(A(0,0,1),d));return lay(g,(a,d,Y,np.cross(d,Y)))
SET+=pencil((.300,.055,T+.0036),(.318,-.092,T+.0036))
# --- the telephone. Made facing -y about the middle of its base, z from the table.
def phone(at,a):
    g=Set();K=dict(mat='bakelite')
    zs=[.0065,.0075,.012,.022,.036,.052,.070,.088,.104,.1145,.1215,.1255,.1272];w=curve([0,.012,.03,.06,.09,.115,.1272],[.188,.188,.180,.163,.147,.134,.116]);f=curve([0,.010,.022,.040,.060,.080,.100,.115,.123,.1272],[-.1085,-.1085,-.1030,-.0847,-.0644,-.0441,-.0237,-.0085,.0060,.0180]);b=curve([0,.012,.03,.07,.11,.123,.1272],[.1040,.1040,.0990,.0920,.0840,.0760,.0640])
    def ring(z,ins=0.):
        W_=float(w(z))/2-ins;F=float(f(z))+ins;B=float(b(z))-ins;r=.030-.004*z/.12;r=min(r,(B-F)/2*.98);c=[]
        for k,(x,y) in enumerate([(W_-r,B-r),(-W_+r,B-r),(-W_+r,F+r*.72),(W_-r,F+r*.72)]):
            ry=r if k<2 else r*.72
            for t in np.linspace(k*pi/2,(k+1)*pi/2,8):c.append((x+r*np.cos(t),y+ry*np.sin(t)))
        c=np.array(c);o=[]
        for i in range(len(c)):
            p,q=c[i],c[(i+1)%len(c)];m=5 if (i+1)%8==0 else 1
            for j in range(m):o.append(p+(q-p)*j/m)
        return np.c_[np.array(o),np.full(len(o),z)]
    R=[ring(.0065,.004)]+[ring(z) for z in zs]+[ring(.1278,.012),ring(.1280,.026)];R=np.array(R);R[0,:,2]=.0062;R[-1,:,2]=.1279
    g+=grid('bakelite',R,True,loc=R,name='body',dens=1.35)+cap('bakelite',R[-1],(0,0,1),R[-1],name='body',dens=1.35)+cap('plain',R[0],(0,0,-1),name='pan',opt=dict(col='#2a221c',rough=.6),dens=.3)
    for x in(-1,1):
        for y in(-.076,.074):g+=turn('plain',[(0,0),(.0095,0),(.0106,.0012),(.0106,.0070),(0,.0070)],16,name='foot',dens=.6,opt=dict(col='#1d1916',rough=.85)).move(x*.066,y,0)
    # The cradle: two saddles, each with a horn before and behind.
    for x in(-1,1):
        s=slab('bakelite',round_poly([(-.0165,-.041),(.0165,-.041),(.0165,.041),(-.0165,.041)],.012,4),0,.026,.006,.0005,seg=4,name='cradle',dens=1.2)
        def sad(P,x=x):
            y=P[:,1];k=smooth(P[:,2],.004,.026);u=np.abs(y)/.041;Q=P.copy();Q[:,2]=P[:,2]+k*(.0125*smooth(u,.50,1.)-.0100*(1-smooth(u,.0,.62)));Q[:,0]=P[:,0]*(1-.16*k);Q[:,1]=y*(1-.10*k);return Q
        s=dense_top(s);g+=s.bend(sad).move(x*.0455,.036,.1215)
    # The dial, square to the slope of the front.
    p0,p1=A(0,-.1030,.022),A(0,-.0085,.115);sl=unit(p1-p0);n=unit(np.cross(A(1,0,0),sl));c=(p0+p1)/2+sl*.0015;fr=(c+n*.0026,A(1,0,0),sl,n);D=Set()
    D+=turn('bakelite',[(.0665,-.004),(.0665,.0010),(.0655,.0026),(.0630,.0032),(.0612,.0022),(.0606,.0008)],56,name='bezel',out=None or (0,0,1),dens=1.2)
    D+=turn('dialring',[(.0610,.0010),(.0300,.0014),(.0,.0014)],56,name='numbers',out=(0,0,1),dens=2.0)
    D+=turn('bakelite',[(.0285,.0012),(.0285,.0080),(.0276,.0094),(.0255,.0100),(.0243,.0094),(.0238,.0088)],44,name='hub',dens=1.3)+turn('pages',[(.0240,.0087),(0,.0090)],40,name='card',out=(0,0,1),dens=1.5,opt=dict(col='#dfcfb0',lines=0))
    # The wheel: clear, with ten holes; the light catches the edge of each.
    t=np.arange(16)/16*2*pi;hs=[]
    for i in range(10):
        an=np.radians(62+i*29.);hs.append(A(.0445*np.cos(an),.0445*np.sin(an)))
    t48=np.arange(56)/56*2*pi;out=np.c_[np.cos(t48),np.sin(t48)];wh=plate('acryl',out*.0590,[out[::2]*.0287]+[np.c_[h[0]+.0088*np.cos(t),h[1]+.0088*np.sin(t)] for h in hs],.0048,.0086,.0010,2,name='wheel');wh.set(atlas=2);D+=wh
    # The stop, bent over the edge of the wheel at the lower right.
    an=np.radians(-38);st_=lambda r,z,a_=0:(r*np.cos(an+a_),r*np.sin(an+a_),z);D+=loft('steel',spline([st_(.0650,.0020),st_(.0635,.0100),st_(.0590,.0122),st_(.0520,.0112),st_(.0445,.0098)],12),lambda i,u:rrect(.0105-.003*u,.0020,.0009,2),up=(0,0,1) if 0 else tuple(A(np.cos(an),np.sin(an),.35)),end=.0008,name='stop',dens=1.6,opt=dict(tone='#b3ada4',rough=.22,tarnish=.4))
    g+=lay(D,fr)
    # The handset lies across: one moulding, thickest where it is spoken into and heard.
    q=np.array([(-.1010,0,-.0205),(-.1015,0,-.0110),(-.1010,0,.0010),(-.0945,0,.0145),(-.0800,0,.0245),(-.0580,0,.0300),(-.0300,0,.0325),(0,0,.0333)]);q=np.vstack([q,(q[:-1]*A(-1,1,1))[::-1]]);n_=46;hp=spline(q,n_);L=np.linspace(-1,1,n_);k=np.abs(L);ry=curve([0,.35,.55,.70,.80,.88,.96,1],[.0148,.0155,.0185,.0270,.0330,.0352,.0345,.0320]);rx=curve([0,.35,.55,.70,.80,.88,.96,1],[.0125,.0130,.0155,.0225,.0295,.0340,.0350,.0325])
    T_=unit(np.gradient(hp,axis=0));N_=np.cross(T_,A(0,1,0));t=np.arange(26)/26*2*pi;H=np.array([hp[i]+N_[i][None]*(rx(k[i])*np.cos(t))[:,None]*1.+A(0,1,0)[None]*(ry(k[i])*np.sin(t))[:,None] for i in range(n_)]);S_=np.r_[0,np.cumsum(np.linalg.norm(np.diff(hp,axis=0),axis=1))];h=grid('bakelite',H,True,loc=H,name='handset',dens=1.35)
    for i,s in((0,-1),(-1,1)):
        c=hp[i];z=T_[i]*(-1 if i==0 else 1);x=unit(np.cross(A(0,1,0),z));h+=lay(turn('bakelite',[(.0322,-.0040),(.0308,-.0008),(.0308,.0004),(.0336,.0014),(.0352,.0034),(.0352,.0096),(.0338,.0128),(.0300,.0146),(.0262,.0142),(.0240,.0122),(.0,.0114)],36,name='cap',dens=1.2,opt=dict(holes=1)),(c,x,np.cross(z,x),z))
    g+=h.move(0,.036,.1400)
    # The lead: a tight curl from the cap at the left, down on to the table and round into the case.
    ld=spline([(-.1290,.036,.1190),(-.1400,.034,.1040),(-.1440,.026,.0750),(-.1470,.010,.0400),(-.1560,-.014,.0135),(-.1600,-.050,.0098),(-.1420,-.078,.0098),(-.1150,-.072,.0098),(-.1010,-.050,.0100),(-.0930,-.034,.0120)],420);T2=unit(np.gradient(ld,axis=0));u=unit(np.cross(T2,A(.2,.1,1)));v=np.cross(T2,u);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(ld,axis=0),axis=1))];w_=s/.0084*2*pi*1.+.9*np.sin(s*17);am=.0084*smooth(s,0,.012)*smooth(-s,-s[-1],-s[-1]+.012);coil=ld+u*(am*np.cos(w_))[:,None]+v*(am*np.sin(w_))[:,None];g+=tube('cord',coil,.0029,6,name='lead',cutlong=.55,dens=.8)
    for p_,q_ in(((-.121,.036,.1215),(-.133,.0350,.1130)),):g+=tube('cord',[p_,A(*p_)*.5+A(*q_)*.5,q_],lambda x:.0056-.0012*x,10,name='relief')
    return g.rot('z',a).move(*at)
def dense_top(s):
    """The flat of a slab as a grid, so that it can be bent."""
    r=Set()
    for p in s:
        if len(p.f)==1 and p.n[0][2]>.9:
            o=p.v;c=o.mean(0);rows=np.array([c+(o-c)*k for k in(1,.8,.6,.4,.2,0)]);r+=grid(p.mat,rows,True,loc=rows,kind='turn',out=(0,0,1),name=p.name,dens=p.dens,seed=p.seed)
        elif len(p.f)==1:pass
        else:r.append(p)
    return r
SET+=phone((-.150,.010,T+.0002),0)
# --- the line: out of the back, along behind the pad, off the end, and over the floor to nothing
ln=spline([(-.112,.112,T+.013),(-.108,.128,T+.009),(-.085,.146,T+.0026),(.02,.150,T+.0022),(.18,.140,T+.0022),(.335,.105,T+.0022),(.392,.082,T+.0022),(.4075,.076,T-.0035),(.4110,.072,T-.030),(.4130,.060,T-.16),(.424,.040,.42),(.440,.005,.16),(.455,-.040,.045),(.490,-.110,.0065),(.570,-.205,.0022),(.672,-.305,.0022),(.722,-.440,.0022),(.680,-.585,.0022),(.575,-.690,.0022),(.505,-.800,.0022),(.515,-.930,.0022),(.560,-1.040,.0045)],230)
P_+=loft('cord',ln,oval(.0086,.0052,8),up=(0,0,1) if 0 else (.03,.02,1),end=0,name='line',dens=.8,cutlong=.75,opt=dict(flat=1))
def plug(p,d):
    z=unit(A(*d));x=unit(np.cross(A(0,0,1),z));g=turn('bakelite',[(.0040,-.020),(.0052,-.019),(.0048,-.0165),(.0056,-.0145),(.0052,-.012),(.0062,-.010),(.0105,-.006),(.0140,.000),(.0152,.008),(.0152,.0165),(.0145,.0180),(0,.0182)],28,name='plug',dens=1.3,warp=lambda P:P*A(1,1,1))
    for s in(-1,1):g+=turn('brass',[(.0025,.017),(.0025,.0350),(.0018,.0368),(0,.0372)],12,name='pin',dens=1.4,opt=dict(tone='#a9854f')).move(s*.0070,0,0)
    g+=turn('brass',[(0,.0004),(.0026,.0002),(.0030,-.0008)][::-1],12,name='plugscrew',opt=dict(tone='#8a6a40')).rot('x',-pi/2).move(0,.0152,.006)
    return lay(g,(A(*p),x,np.cross(z,x),z))
P_+=plug((.5715,-1.060,.0156),(.45,-1,-.03))
SET.set(atlas=1);parts=P_
for q in SET:parts.append(q)
for p in parts:
    if p.mat=='acryl':p.atlas=2
SIZE[2]=512
def bakelite(c,holes=0):
    from mats import fbm,noise,cells,st,hx,mix,full
    n=fbm(c.P,.05,601,3);f=noise(c.P,.0016,602);col=hx('#dbc08e')*(1+.030*n+.012*f)[:,None];k=st(fbm(c.P,.075,603,3)+.35*st(c.edge,.1,.5),.0,1.4);col=mix(col,hx('#c59f62'),.40*k)
    d,w=cells(c.P,.0075,604);s=st(-d,-(.05+.05*w),-.02)*(w>.45);col=mix(col,hx('#94703f'),.70*s);cav=1-st(c.ao,.06,.55);col=col*(1-.46*cav[:,None]*np.array([.75,1,1.25],np.float32));sc=st(np.abs(noise(c.P@np.array([[.8,.6,0],[-.6,.8,0],[0,0,1]],np.float32),(.03,max(c.px,.0004),.03),605)),2.4,3.);col=col*(1-.05*sc)[:,None];h=.000006*f-.00001*sc;r=full(c,.22)+.05*n+.10*sc+.16*cav
    if holes:
        x,y,z=c.L.T;R=np.hypot(x,y);q=np.zeros(c.n,np.float32)
        for R0,m in((0,1),(.0065,6),(.0130,12)):
            for i in range(m):a=i/m*2*np.pi;q=np.maximum(q,st(-np.hypot(x-R0*np.cos(a),y-R0*np.sin(a)),-.00175,-.00125))
        q=q*(z>.0095)*(c.N@c.N.mean(0)>.0 if False else 1);col=col*(1-.85*q)[:,None];h=h-.0008*q;gr=st(-np.abs(z-.0004),-.0007,-.0002);col=col*(1-.45*gr)[:,None]
    return col.astype(np.float32),np.clip(r,.1,.8),full(c,0),h.astype(np.float32)
def dialring(c):
    from mats import fbm,st,hx,mix,full,noise
    from PIL import Image,ImageDraw,ImageFont
    k=1024;im=Image.new('L',(k,k),0);d=ImageDraw.Draw(im)
    for f in('/System/Library/Fonts/Supplemental/Arial.ttf','/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if os.path.exists(f):F=ImageFont.truetype(f,92);break
    for i in range(10):
        a=np.radians(62+i*29.);x,y=k/2+.0445/.062*k/2*np.cos(a),k/2-.0445/.062*k/2*np.sin(a);d.text((x,y),str((i+1)%10),255,F,anchor='mm')
    T_=np.asarray(im).astype(np.float32)/255;u=np.clip(((c.L[:,0]/.062+1)/2*k),0,k-1);v=np.clip(((1-c.L[:,1]/.062)/2*k),0,k-1);m=nd_map(T_,v,u);n=fbm(c.L,.02,611,3);R=np.hypot(c.L[:,0],c.L[:,1]);col=hx('#b89c6a')*(1+.04*n)[:,None];col=mix(col,hx('#1f1812'),m*(.86+.1*(n>-1)));col=col*(1-.40*st(R,.054,.061)-.35*st(-R,-.034,-.029))[:,None];return col.astype(np.float32),full(c,.45),full(c,0),full(c,0)
def nd_map(T_,v,u):
    from scipy import ndimage as nd
    return nd.map_coordinates(T_,[v,u],order=1)
import os
def brass(c,tone='#a5813f'):
    from mats import steel,fbm,st,mix,hx
    col,r,m,h=steel(c,tone,.26,.6,.9);n=fbm(c.P,.006,621,3);return mix(col,hx('#5c4424'),.35*st(n,.2,1.6)),r+.08*n,m,h
def cord(c,flat=0):
    from mats import fbm,st,hx,mix,full,noise
    n=fbm(c.P,.05,631,3);col=hx('#b7aa92' if flat else '#d6bd8c')*(1+.05*n)[:,None];col=col*(1-.55*(1-st(c.ao,.10,.7)))[:,None]
    h=full(c,0)
    if flat:g=st(-np.abs(c.L[:,1]),-.0008,-.0002);col=col*(1-.25*g)[:,None];h=-.0003*g;d=st(-c.P[:,2],-.02,-.003);col=mix(col,hx('#7d705c'),.35*d*st(n,-.8,1.))
    return col.astype(np.float32),full(c,.42)+.05*n,full(c,0),h
def pages(c,col='#cdb083',lines=1):
    from mats import noise,fbm,st,hx,full
    n=fbm(c.P,.05,641,3);l=noise(c.L,(.09,.09,max(.0006,c.px)),642)*(np.abs(c.N[:,2])<.6)*lines;f=noise(c.L,.0014,643);return (hx(col)*(1+.13*l+.035*n+.012*f)[:,None]*(1-.40*(1-st(c.ao,.05,.55)))[:,None]).astype(np.float32),full(c,.88),full(c,0),(.00010*l+.00001*f).astype(np.float32)
def cover(c):
    from mats import noise,fbm,st,hx,mix,full
    n=fbm(c.P,.05,651,4);f=noise(c.L,(.004,.0011,.01),652);cr=st(-np.abs(noise(c.L@np.array([[.8,.6,0],[-.6,.8,0],[0,0,1]],np.float32),(.05,.021,.1),653)),-.05,0)+st(-np.abs(noise(c.L@np.array([[.3,-.95,0],[.95,.3,0],[0,0,1]],np.float32),(.07,.027,.1),654)),-.045,0);cr=np.clip(cr,0,1)*st(n,-.6,.8)
    col=hx('#a77f2f')*(1+.08*n+.03*f)[:,None];col=mix(col,hx('#d9bd7c'),.55*cr);e=st(c.edge+.08*n,.12,.5);col=mix(col,hx('#d8c08c'),.6*e);col=mix(col,hx('#6d5423'),.30*st(-n,.5,1.7));col=col*(1-.45*(1-st(c.ao,.08,.6)))[:,None];return col.astype(np.float32),full(c,.62)+.06*n+.1*cr,full(c,0),(.00025*cr+.00003*f+.0005*fbm(c.L,.04,655,3)).astype(np.float32)
def pencil_(c,L=.148):
    from mats import noise,fbm,st,hx,mix,full
    x=c.L[:,0];n=fbm(c.L,.01,661,2);sc=.0014*np.cos(np.arctan2(c.L[:,2],c.L[:,1])*6);col=hx('#d3891a')*(1+.04*n)[:,None];w=st(x+sc,L-.0192,L-.0188);col=mix(col,hx('#d2a878')*(1+.08*noise(c.L,(.008,.0005,.0005),662))[:,None],w);col=mix(col,hx('#2e2a28')*np.ones((c.n,3),np.float32),st(x,L-.0058,L-.0052));col=mix(col,hx('#cda06c')*np.ones((c.n,3),np.float32),st(-x,-.0004,-.0001)*(1-w));e=st(c.edge,.1,.5)*(1-w);col=mix(col,hx('#d9b27a'),.35*e*st(n,0,1.2));return col.astype(np.float32),(.30+.45*w).astype(np.float32),full(c,0),full(c,0)
def acryl(c):
    from mats import noise,st,hx,full
    s=st(np.abs(noise(c.L,(.02,.0006,.02),671)),2.1,2.9);e=st(c.edge,.08,.4);return (hx('#e9e0cc')*(1-.12*s+.05*e)[:,None]).astype(np.float32).clip(0,1),full(c,.10)+.2*s,full(c,0),full(c,0)
PAINT=dict(bakelite=bakelite,dialring=dialring,brass=brass,cord=cord,pages=pages,cover=cover,pencil=pencil_,acryl=acryl)
