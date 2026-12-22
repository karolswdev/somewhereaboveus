# One canvas plimsoll, stepped out of: heel at -x, toe at +x, sole on z 0. Used for the pair under the bare hanger (shoes.py)
# and for the pair by the coats (wardrobe.py).
from kit import *
def outline(d=0.,n=112):
    """The sole seen from above, for the left foot (its inside at -y): n points, from the heel round by the outside (+y) to the toe."""
    k=spline([(-.1425,.0),(-.1385,.0190),(-.1240,.0320),(-.0900,.0350),(-.0400,.0365),(.0200,.0450),(.0650,.0505),(.1000,.0440),(.1260,.0290),(.1395,.0100),(.1425,-.0060),(.1370,-.0230),(.1180,-.0385),(.0850,-.0455),(.0450,-.0430),(.0000,-.0330),(-.0450,-.0300),(-.0900,-.0325),(-.1240,-.0310),(-.1385,-.0190),(-.1425,.0)],400)
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(k,axis=0),axis=1))];q=np.linspace(0,s[-1],n+1)[:-1];p=np.c_[np.interp(q,s,k[:,0]),np.interp(q,s,k[:,1])];return inset(p[::-1],d)[::-1] if d else p
def shoe(side=1,seed=1,atlas=0,lace_=True,lod=0):
    g=Set();n=80 if lod else 112;O=outline(0,n);KW=dict(atlas=atlas);ax=lambda x:.0025*np.clip((x-.02)/.10,0,1)   # the middle of the foot bends in a little toward the toe
    # --- rubber: the sole and the band round it, up at the toe a little
    lift=lambda x:.0060*smooth(x,.075,.1425)**1.5+.0015*smooth(-x,.10,.1425)
    ring=lambda d,z:np.c_[outline(d,n),np.full(n,z)+lift(outline(d,n)[:,0])]
    bump=lambda z:0.0
    R=[ring(.0085,0),ring(.0025,.0004),ring(.0006,.0025),ring(0,.0060),ring(.0002,.0150),ring(.0006,.0225),ring(.0012,.0252),ring(.0026,.0262),ring(.0046,.0258)];R=np.array(R)
    # The bumper: a second, thicker band about the toe.
    x=R[...,0];w=smooth(x,.066,.078)*smooth(R[...,2],.002,.006)*(1-smooth(R[...,2],.0275,.0315));c=np.r_[.03,0,0];dirn=unit(R-c);dirn[...,2]=0;R=R+dirn*(w*.0022)[...,None]
    g+=grid('rubber',R,True,out=R-A(0,0,.012),loc=R,name='foxing',cut=.36,dens=1.15,**KW)+cap('rubber',R[0],(0,0,-1),R[0],name='sole',dens=.35,opt=dict(sole=1),**KW)
    # --- the upper: from the band up and over to the mouth: a long opening, wide at the ankle, a slit down the instep
    m=n;ot=outline(.0032,n);t=np.arange(n)/n
    mouth=spline([(-.1290,.0,.0860),(-.1255,.0145,.0850),(-.1130,.0245,.0800),(-.0850,.0290,.0700),(-.0500,.0285,.0640),(-.0180,.0245,.0660),(.0020,.0185,.0700),(.0200,.0150,.0675),(.0420,.0125,.0600),(.0600,.0100,.0525),(.0665,.0045,.0500),(.0675,-.0010,.0498),(.0655,-.0065,.0500),(.0580,-.0110,.0525),(.0400,-.0130,.0600),(.0180,-.0150,.0675),(.0000,-.0185,.0700),(-.0200,-.0240,.0660),(-.0520,-.0275,.0640),(-.0860,-.0280,.0700),(-.1130,-.0240,.0800),(-.1255,-.0145,.0850),(-.1290,.0,.0860)],500);mouth[:,2]=mouth[:,2]*1.0+.0245*0
    mouth[:,2]=curve([-.129,-.113,-.085,-.050,-.018,.002,.020,.042,.0675],[.1130,.1060,.0935,.0860,.0880,.0915,.0885,.0790,.0640])(mouth[:,0]);mouth[:,1]+=ax(mouth[:,0])
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(mouth,axis=0),axis=1))]
    # Each point of the sole's edge is joined to the mouth where the canvas would run: matched by eye at the heel, the side, the toe.
    so=np.r_[0,np.cumsum(np.linalg.norm(np.diff(np.vstack([ot,ot[:1]]),axis=0),axis=1))];fr=so[:-1]/so[-1];ix=lambda p,q:np.argmin(np.linalg.norm(p-q,axis=1))
    keyo=[0]+[ix(ot,A(*q)) for q in((-.10,.034),(-.02,.036),(.045,.048),(.095,.043),(.1385,.0),(.095,-.042),(.045,-.042),(-.02,-.031),(-.10,-.032))]+[n];keym=[0]+[ix(mouth[:,:2],A(*q)) for q in((-.095,.028),(-.02,.0245),(.030,.0140),(.056,.0110),(.0675,-.0010),(.054,-.0115),(.028,-.0140),(-.02,-.024),(-.095,-.027))]+[499]
    km=np.interp(np.arange(n),keyo,s[keym]);M_=np.stack([np.interp(km,s,mouth[:,i]) for i in range(3)],1)
    nr=19 if lod else 26;U=np.linspace(0,1,nr);B=np.c_[ot,np.full(n,.0230)+lift(ot[:,0])];X=B[:,0];P=[]
    toe=smooth(X,.02,.12);heel=smooth(-X,.10,.14);sd=1-np.maximum(toe,heel)
    outd=np.c_[unit(M_[:,:2]-B[:,:2])*-1,np.zeros(n)]
    H=M_[:,2]-B[:,2]
    for u in U:
        # Up the wall first, then in: how soon it turns in is what makes a toe a toe and a heel a heel.
        c1=B+np.c_[outd[:,:2]*(.0030*sd+.0010*toe-.0010*heel)[:,None],(H*(.55*sd+.50*toe+.62*heel))];c2=M_+np.c_[-(M_[:,:2]-B[:,:2])*(.16*sd+.46*toe+.05*heel)[:,None],-H*(.22*sd+.02*toe+.30*heel)]
        P.append(((1-u)**3)[...,None]*B+3*((1-u)**2*u)*c1+3*((1-u)*u*u)*c2+(u**3)*M_ if 0 else (1-u)**3*B+3*(1-u)**2*u*c1+3*(1-u)*u*u*c2+u**3*M_)
    P=np.array(P);N=gridn(P,False,True);N=np.where(((P-A(0,0,.04))*N).sum(-1)[...,None].mean()<0,-N,N)
    x,y,z=P[...,0],P[...,1],P[...,2];UU=U[:,None]*np.ones(n)
    # Bent at the ball of the foot a thousand times: creases across the vamp; slack in the side.
    r=np.random.default_rng(seed);cr=np.exp(-((x-.072-.10*np.abs(y)*0)/.018)**2)*smooth(z,.032,.05);d=.0017*np.sin((x+.18*np.abs(y-.002))/.0085*2*pi*.62+.6+seed)*cr;d+=.0021*noise3(P.reshape(-1,3)*A(1,1,.6),.040,seed+3).reshape(x.shape)*smooth(UU,.05,.3)*(1-smooth(UU,.85,1));d-=.0026*np.exp(-((x+.040)/.034)**2)*np.exp(-((UU-.55)/.26)**2);d+=.0016*np.sin((x*.8+z*1.1)/.017*2*pi*.6+seed)*np.exp(-((x+.02)/.045)**2)*smooth(UU,.15,.4)*(1-smooth(UU,.75,.95))
    d=np.where(x<.04,np.maximum(d,-.0014),d)   # (Its lining stands behind it.)
    # The cap of the toe, the stays by the lacing, the strip up the heel: each a layer more.
    tc=smooth(x+.35*(y-ax(x))**2/.05*.8,.0985,.0997);d=d*(1-tc)+.0013*tc
    dm=np.linalg.norm((P-M_[None]),axis=2);st_=smooth(-dm,-.0168,-.0155)*(x>-.012)*(x<.080)*(1-tc);hl=smooth(-np.abs(y),-.0100,-.0088)*(x<-.09);d+=.0011*st_+.0010*hl
    P2=P+N*d[...,None];L=np.stack([P[...,0],P[...,1],P[...,2]],-1);L2=L.copy();g+=grid('canvas',P2,True,loc=L2,out=N,name='upper',cut=.40,dens=1.25,opt=dict(side=side),**KW)
    # --- the lining, down to the dark it was stepped out of
    top=P2[-1];G=[]
    for k,(q,dz) in enumerate(((.0020,-.0004),(.0034,-.006),(.0062,-.018),(.0076,-.035))):
        c=np.c_[unit(np.c_[M_[:,0]-np.clip(M_[:,0],-.09,.03),M_[:,1]-ax(M_[:,0])]),np.zeros(n)];zz=np.maximum(top[:,2]+dz,.032);G.append(np.c_[top[:,:2]-c[:,:2]*q,zz])
    b=outline(.0075,n);G.append(np.c_[b,np.full(n,.0300)+lift(b[:,0])]);G=np.array(G);g+=grid('lining',G,True,out=A(0,0,.05)-G*A(.2,1,0),loc=G,name='lining',cut=.40,dens=.6,**KW)
    b0=np.c_[b,np.full(n,.0300)+lift(b[:,0])];cc=np.c_[np.clip(b[:,0],-.10,.09),ax(b[:,0])*1,np.full(n,.0290)];rows=np.array([b0*(1-k)+cc*k for k in(0,.5,1)]);g+=grid('insole',rows,True,out=A(0,0,1),loc=rows,name='insole',dens=.7,uv=rows[...,:2] if 0 else None,kind='turn',**KW)
    # Bound round the ankle: a soft roll of the same cloth.
    i0=[i for i in range(n) if M_[i,0]<.012];order=sorted(i0,key=lambda i:(i+n//2)%n);rl=top[order]+A(0,0,.0004);rl=spline(np.vstack([rl[:1],rl[2:-2:3],rl[-1:]]),84);g+=tube('canvas',rl,lambda u:.0026*(.55+.45*smooth(u,0,.05)*smooth(1-u,0,.05)),8,name='collar',opt=dict(bind=1,side=side),**KW)
    # --- the tongue
    def tongue(U,V):
        x=.084-.108*U;hz=np.interp(x,[-.024,-.005,.015,.045,.074,.084],[.1080,.0975,.0885,.0775,.0625,.0560]);w=np.interp(x,[-.024,-.020,-.012,.0,.04,.074,.084],[.0125,.0190,.0232,.0245,.0225,.0190,.0150]);v=(V-.5)*2;return np.stack([x-.006*v*v*(U>.6),v*w+ax(x),hz-.0075*np.abs(v)**2.2-.004],-1)
    g+=sheet('canvas',tongue,18,10,.0026,None,name='tongue',opt=dict(tongue=1,side=side),**KW)
    if not lace_:return g
    # --- eyelets, five a side, set in the stays; the lace through them
    T_=[[],[]];xs=np.linspace(.0580,.0010,5)
    for sg,k in((1,0),(-1,1)):
        for xe in xs:
            c=[i for i in range(n) if np.sign(M_[i,1]-ax(M_[i,0]))==sg];i=min(c,key=lambda i:abs(M_[i,0]-xe)+(0 if M_[i,2]>.05 else 9));row=P2[:,i];dd=np.linalg.norm(row-row[-1],axis=1);j=int(np.argmin(np.abs(dd-.0070)));q=row[j];nn=N[j,i];tx=unit(np.cross(nn,A(0,1,0) if abs(nn[1])<.9 else A(1,0,0)));fr_=(q+nn*.0002,tx,np.cross(nn,tx),nn);T_[k].append((q+nn*.0010,nn))
            g+=lay(turn('eyelet',[(.0044,-.0004),(.0044,.0006),(.0036,.0013),(.0027,.0010),(.0024,-.0006)],14,name='eyelet',out=(0,0,1),dens=1.4,**KW)+turn('plain',[(.0026,-.0002),(0,-.0002)],10,name='hole',out=(0,0,1),dens=.4,opt=dict(col='#3a2e24',rough=.9),**KW),fr_)
    def lace(p,nrm,w=.0064,th=.0027,**k):
        p=np.asarray(p,float);N_=np.asarray(nrm,float);T=unit(np.gradient(p,axis=0));N_=unit(N_-T*(N_*T).sum(1)[:,None]);S=np.cross(T,N_);t=np.arange(8)/8*2*pi;ca,sa=np.cos(t),np.sin(t);W_=np.full(len(p),w) if np.isscalar(w) else w
        R=p[:,None]+S[:,None]*(W_[:,None]/2*np.sign(ca)*np.abs(ca)**.85)[...,None]+N_[:,None]*(th/2*np.sign(sa)*np.abs(sa)**.95)[None,:,None];s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];Lc=np.stack(np.broadcast_arrays(s[:,None],W_[:,None]/2*ca,th/2*sa),2);return grid('lace',R,True,loc=Lc,name='lace',**KW)+cap('lace',R[0],-T[0],Lc[0],name='lace',**KW)+cap('lace',R[-1],T[-1],Lc[-1],name='lace',**KW)
    def over(a,b,na,nb,h,n_=8):
        u=np.linspace(0,1,n_)[:,None];return a*(1-u)+b*u+A(0,0,1)*(h*np.sin(u*pi)**.8)+unit(na+nb)*0,na*(1-u)+nb*u+A(0,0,.8)*np.sin(u*pi)
    q,nq=over(T_[0][0][0],T_[1][0][0],T_[0][0][1],T_[1][0][1],.0030);g+=lace(q,nq)
    for i in range(4):
        for (a,b),h in(((0,1),.0042),((1,0),.0066)):q,nq=over(T_[a][i][0]-A(.0,0,.0012),T_[b][i+1][0],T_[a][i][1],T_[b][i+1][1],h);g+=lace(q,nq)
    # The bow: two ears gone soft and two ends, off a knot lying on the top of the tongue.
    K=A(-.0060,ax(0),.1010);
    for sg in(-1,1):
        q,nq=over(T_[0 if sg>0 else 1][4][0],K+A(0,sg*.002,0),T_[0 if sg>0 else 1][4][1],A(0,0,1),.0020,9);g+=lace(q,nq)
        j=r.normal(size=8)*.0025;y=lambda v:sg*v
        ear=spline([K,K+A(.004,y(.010),.0065),K+A(.010+j[0],y(.026),.0050+j[1]),K+A(.018+j[2],y(.0420),-.0110),K+A(.0240,y(.0480),-.0250+j[3]*.6),K+A(.0290,y(.0440),-.0270),K+A(.0230,y(.0330),-.0130),K+A(.0110,y(.0170),.0010),K+A(.0015,y(.0030),.0005)],26 if lod else 40);Tn=unit(np.gradient(ear,axis=0));nr_=np.cross(Tn,np.cross(A(.35,y(.9),.55),Tn)) if 0 else unit(np.cross(Tn,A(.93,y(-.35),.12)));nr_*=np.where((nr_[:,2:]*1)[0]<0,-1,1);g+=lace(ear,nr_,.0058)
        end=spline([K,K+A(.010,y(.007),.0050),K+A(.026,y(.0170+j[4]),-.0040),K+A(.0400+j[5],y(.0290),-.0220),K+A(.0460,y(.0375),-.0400+j[6]),K+A(.0455,y(.0410),-.0500)],24);Tn=unit(np.gradient(end,axis=0));nr_=unit(np.cross(Tn,A(.5,y(-.86),.1)));nr_*=np.where(nr_[0,2]<0,-1,1);wd=.0058*np.ones(24);wd[-3:]=[.0050,.0036,.0046];g+=lace(end,nr_,wd)
    kn=ball('lace',(0,0,0),.0048,14,9,(1.05,1.0,.80),name='knot',**KW);g+=kn.move(*(K+A(.001,0,.0012)))
    if side<0:
        for p in g:p.v=p.v*A(1,-1,1);p.n=p.n*A(1,-1,1);p.f=[q[::-1] for q in p.f]
    return g
def rubber(c,sole=0):
    from mats import fbm,noise,cells,st,hx,mix,full
    x,y,z=c.L.T;n=fbm(c.P,.02,701,4);g=noise(c.L,max(.0006,c.px),702);col=hx('#d5c5a2')*(1+.05*n+.02*g)[:,None];h=.00002*g;bm=st(x,.0665,.0675)
    if sole:return (hx('#b59f7c')*(1+.08*n)[:,None]).astype(np.float32),full(c,.8),full(c,0),(.0005*np.sign(np.sin(x/.004*2*np.pi)*np.sin(y/.004*2*np.pi))).astype(np.float32)
    # A blue-black line round the band; the bumper is embossed, like cane.
    zl=z-.0060*st(x,.075,.1425)**1.5;ln=st(-np.abs(zl-.0178),-.0017,-.0012)*(1-bm);col=mix(col,hx('#3d4046')*(1+.12*n)[:,None],ln*st(n+.6*g,-2.9,-1.9)*.88);h=h-.0002*ln
    a=np.arctan2(y,x-.06)*.075;b=np.abs(np.sin(a/.0022*np.pi))*np.abs(np.sin((zl/.0026+.5*(np.floor(a/.0022)%2))*np.pi));em=st(b,.10,.6)*bm*st(zl,.0030,.0045)*st(-zl,-.0245,-.0230);h=h+.00042*em*(.55+.45*st(n+.5*g,-1.2,.6));col=col*(1-.16*(bm-em)*(bm>0))[:,None]
    low=st(-z,-.013,-.001);col=mix(col,hx('#8d7c5e'),np.clip(.62*low+.26*st(n,-.1,1.2),0,1));gr=st(n+.8*low+.25*g,1.15,1.7)*st(-z,-.014,-.006);col=mix(col,hx('#6e7040'),.60*gr);col=col*(1-.40*(1-st(c.ao,.08,.6)))[:,None]
    sc=st(noise(c.P,(.004,.004,.0016),703),1.7,2.3);col=mix(col,hx('#5e5a55'),.30*sc);return col.astype(np.float32),np.clip(.52+.06*n+.15*low,.2,.95).astype(np.float32),full(c,0),h.astype(np.float32)
def canvas(c,side=1,bind=0,tongue=0):
    from mats import fbm,noise,cells,st,hx,mix,full
    x,y,z=c.L.T;ax=.0025*np.clip((x-.02)/.10,0,1);n=fbm(c.P,.022,711,4);n2=fbm(c.P,.06,712,3);t=max(.0011,c.px*2.1)
    # Woven on the slant to the foot: two threads each way that the eye can count up close.
    u=(x*.96+z*.28)/t;v=(z*.96-x*.28+np.abs(y)*.9)/t;iu,iv=np.floor(u).astype(int),np.floor(v).astype(int);ov=(iu+iv)%2==0;w=np.where(ov,np.sin((u-iu)*np.pi),np.sin((v-iv)*np.pi));g=noise(c.L,.0009,713)
    col=hx('#d3c4a4')*(1+.045*n+.05*g)[:,None]*(.86+.20*w)[:,None];h=.00016*w+.00003*g
    if not bind and not tongue:
        yy=y-ax;tl=x+.35*yy**2/.05*.8;tc=st(tl,.0988,.0994);se=np.zeros(c.n,np.float32);ed=np.zeros(c.n,np.float32)
        # Where the foot bends it is grey.
        cr=np.exp(-((x-.074)/.017)**2)*st(z,.030,.045);col=mix(col,hx('#857a69'),np.clip(cr*(.42+.28*n),0,.75));col=mix(col,hx('#9b8c72'),.35*st(n2-(z-.05)*9,.3,1.7))
        # Seams, sewn twice: the quarter over the vamp, the stay by the lacing, the strip up the heel.
        def seam(d,on,two=.0034):
            nonlocal_=0;e=st(-np.abs(d),-.0007,-.0001)*on;s=np.zeros(c.n,np.float32)
            for q in(.0020,.0020+two):s=np.maximum(s,st(-np.abs(d-q),-.00085,-.0003)*on*(np.sin((x*.9+z*.7)/.0024*2*np.pi)>-.35))
            return e,s
        q=.0520+.55*np.abs(yy)-.10*(z-.03);e1,s1=seam(q-x+.004,(tc<.5)*(z<.085));mz=curve([-.129,-.113,-.085,-.050,-.018,.002,.020,.042,.0675],[.1130,.1060,.0935,.0860,.0880,.0915,.0885,.0790,.0640])(x);dw=(mz-z)+.55*np.maximum(np.abs(yy)-np.interp(x,[-.02,0,.02,.042,.06,.0675],[.0245,.0185,.015,.0125,.010,.002]),0);e2,s2=seam(.0205-dw,(x>-.012)*(x<.062)*(tc<.5));e3,s3=seam(.0094-np.abs(y),x<-.10,.0030);e=np.maximum(np.maximum(e1,e2),e3);s=np.maximum(np.maximum(s1,s2),s3)*(1-e)
        col=col*(1-.45*e)[:,None];col=mix(col,hx('#e6d8bb')*(1+.1*g)[:,None],.95*s);h=h-.0005*e+.00045*s
        rb=hx('#e0d0ac')*(1+.035*n)[:,None];sc=st(noise(c.P,(.0040,.0018,.0018),714)+.5*g,1.7,2.5);rb=mix(rb,hx('#77716a'),.45*sc);rb=mix(rb,hx('#a08a5e'),.40*st(n+.3*noise(c.P,.006,715),.0,1.4));col=np.where(tc[:,None]>.5,rb,col);h=np.where(tc>.5,.00001*g-.00005*sc,h);el=st(-np.abs(tl-.0988),-.0010,-.0002);col=col*(1-.42*el)[:,None];h=h-.0004*el;r=np.where(tc>.5,.50+.08*n+.1*sc,.95)
    else:
        r=full(c,.95)
        if bind:col=mix(col,hx('#ab997a'),.35*st(n,-.2,1.2));s=(np.sin(c.L[:,0]/.0024*2*np.pi)>-.3)*st(-np.abs(c.L[:,2]+.0014),-.0007,-.0002);col=mix(col,hx('#e6d8bb')*np.ones((c.n,3),np.float32),.6*s)
    col=col*(1-.55*(1-st(c.ao,.08,.62)))[:,None];return np.clip(col,0,1).astype(np.float32),np.clip(r,.2,1).astype(np.float32),full(c,0),h.astype(np.float32)
def lace(c):
    from mats import fbm,noise,st,hx,mix,full
    s,w,t=c.L.T;b=np.sin((s/.0021+np.abs(w)/.0021)*np.pi)*np.sign(1)*.5+.5;n=fbm(c.P,.02,721,3);g=noise(c.L,.0007,722);col=hx('#e6d7b8')*(.74+.32*b+.05*n+.07*g)[:,None];col=mix(col,hx('#a39379'),.35*st(n,.3,1.6));col=col*(1-.5*(1-st(c.ao,.1,.65)))[:,None];return np.clip(col,0,1).astype(np.float32),full(c,.95),full(c,0),(.00022*b+.00004*g).astype(np.float32)
def lining(c):
    from mats import fbm,noise,st,hx,mix,full
    n=fbm(c.P,.02,731,3);g=noise(c.L,.0011,732);col=hx('#a5927a')*(1+.06*n+.06*g)[:,None];col=mix(col,hx('#4b3f36')*np.ones((c.n,3),np.float32),st(-c.L[:,2],-.085,-.040));return (col*(1-.5*(1-st(c.ao,.05,.5)))[:,None]).astype(np.float32),full(c,.95),full(c,0),(.00006*g).astype(np.float32)
def insole(c):
    from mats import fbm,noise,st,hx,mix,full
    n=fbm(c.P,.03,741,3);g=noise(c.L,.0013,742);col=hx('#3f332c')*(1+.10*n+.14*g)[:,None];wr=np.exp(-(((c.L[:,0]+.095)/.028)**2+(c.L[:,1]/.02)**2));return mix(col,hx('#5a4a3e'),.5*wr).astype(np.float32),full(c,.92),full(c,0),(.00008*g).astype(np.float32)
def eyelet(c):
    from mats import steel
    return steel(c,'#9d958a',.34,.4,.8)
PAINT=dict(rubber=rubber,canvas=canvas,lace=lace,lining=lining,insole=insole,eyelet=eyelet)
