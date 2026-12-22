# What things are made of. Each takes the texels of its surface (Ctx) and gives colour (sRGB), roughness, metal and height (m).
import numpy as np
from scipy import ndimage as nd
hx=lambda s:np.array([int(s[i:i+2],16)/255 for i in(1,3,5)],np.float32)
def st(x,a,b):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
_lat={}
def lat(seed):
    if seed not in _lat:
        g=nd.gaussian_filter(np.random.default_rng(seed).standard_normal((48,48,48)).astype(np.float32),.75,mode='wrap');_lat[seed]=g/g.std()
    return _lat[seed]
def noise(P,s,seed=0):
    s=np.broadcast_to(np.asarray(s,np.float32),(3,));return nd.map_coordinates(lat(seed%97),((P/s+seed*3.71)%48).T,order=1,mode='grid-wrap').astype(np.float32)
def fbm(P,s,seed=0,o=4,g=.5):
    r=0;a=1;t=0
    for i in range(o):r=r+a*noise(P,np.asarray(s)/2**i,seed+i*13);t+=a*a;a*=g
    return r/t**.5
def cells(P,s,seed=0,r=.5):
    """Scattered points, one a cell: (distance to the nearest in cells, its own random number)."""
    q=P/s;b=np.floor(q).astype(np.int64);best=np.full(len(P),9.,np.float32);who=np.zeros(len(P),np.float32);tb=np.random.default_rng(seed).random((31,31,31,4)).astype(np.float32)
    for i in(-1,0,1):
        for j in(-1,0,1):
            for k in(-1,0,1):
                c=b+[i,j,k];h=tb[c[:,0]%31,c[:,1]%31,c[:,2]%31];d=np.sqrt(((q-c-(.5+(h[:,:3]-.5)*2*r))**2).sum(1));m=d<best;best=np.where(m,d,best);who=np.where(m,h[:,3],who)
    return best,who
class Ctx:
    def __init__(s,L,P,N,ao,edge,seed,px):s.L=L;s.P=P;s.N=N;s.ao=ao;s.edge=edge;s.seed=seed;s.px=px;s.n=len(L)
mix=lambda a,b,k:a*(1-k[:,None])+b*k[:,None]
def full(c,v):return np.full(c.n,v,np.float32)

def wood_(c,light,dark,ring=.0032,knots=1.2,contrast=.75,knot='#74421f',far=(.03,.10),fibre=1.,pores=0.,ray=0.,seams=(),K=None,calm=1.):
    """Sawn out of a trunk: rings about an axis somewhere outside the board, bent round its knots."""
    L=c.L.astype(np.float32);sd=c.seed.copy();y=L[:,1].copy()
    for i,q in enumerate(seams):sd=sd+(L[:,1]>q)*(i*2+101)
    col=np.zeros((c.n,3),np.float32);h=np.zeros(c.n,np.float32);kn=np.zeros(c.n,np.float32);la,da,ka=hx(light),hx(dark),hx(knot);f=max(c.px*1.1,.00045)
    for s in np.unique(sd):
        k=sd==s;q=L[k];g=np.random.default_rng(int(s));off=A3(g)*3;w=q+off
        x,a,b=q[:,0],q[:,1],q[:,2];mid=np.array([a.min()+a.max(),b.min()+b.max()])/2;ph=-np.pi/2+g.normal()*.5;d=g.uniform(*far)
        yc,zc=mid+d*np.array([np.cos(ph),np.sin(ph)])
        Y=a-yc-x*g.normal()*.016*calm+.0045*calm*noise(w,(.30,.09,.09),5)+.0012*noise(w,(.05,.02,.02),6);Z=b-zc-x*g.normal()*.012*calm+.0045*calm*noise(w,(.34,.09,.09),7)
        r=np.hypot(Y,Z);kk=np.zeros(len(x),np.float32);kr=np.zeros(len(x),np.float32);span=np.ptp(x);lst=[]
        if K is not None:lst=[(u[0],u[1],u[2]) for u in K if len(u)<4 or u[3]==int(s)] 
        else:
            for _ in range(g.poisson(knots*max(span,.05)*max(np.ptp(a),.03)/.06)):lst.append((x.min()+span*g.random(),a.min()+np.ptp(a)*g.random(),g.uniform(.0035,.0085)))
        for xk,ak,rk in lst:
            fi=np.arctan2(b.max()-zc,ak-yc);pp=-Y*np.sin(fi)+Z*np.cos(fi);al=Y*np.cos(fi)+Z*np.sin(fi);z_=np.random.default_rng(int(abs(xk)*1e5)%9973);asp=z_.uniform(.62,1.05);sk=z_.uniform(-.25,.25);wob=1+.15*noise(w,.009,int(abs(xk)*991)%50)+.06*noise(w,.004,int(abs(ak)*991)%50)
            dk=np.hypot((x-xk)*asp+sk*pp,pp)*wob;ok=al>0;r=r+ok*rk*1.9*np.exp(-(dk/(rk*2.1))**2);m=ok*st(-dk,-rk*1.12,-rk*.86);kr=np.where(m>kk,dk/rk,kr);kk=np.maximum(kk,m)
        p=r/ring;p=p+.55*np.interp(r,np.linspace(0,.6,400),nd.gaussian_filter1d(g.standard_normal(400),2)*3).astype(np.float32);i=np.floor(p);t=p-i;am=np.random.default_rng(int(s)+1).random(997)[(i.astype(int))%997]
        # (Where the rings run too close for the picture they are an even tone.)
        late=st(t,.25,.9)*(1-st(t,.93,1.))*(.45+.75*am);
        fi1=noise(w,(.045,f*1.3,f*1.3),21);fi2=noise(w,(.012,f,f),22);br=fbm(w,(.22,.035,.035),23,3)
        strk=noise(w,(.16,.0065,.0065),24);e=np.clip(late*contrast*(1+.35*br)+.06*fi1*fibre+.10*br+.07*strk,0,1.1);cc=la*(1-e[:,None])+da*e[:,None];cc=cc*(1+.045*fibre*fi1+.03*fibre*fi2+.05*br+.05*g.normal())[:,None]
        hh=.000035*late+.00002*fi2*fibre
        if pores:
            pf=max(c.px*.75,.0004);po=noise(w,(.014,pf,pf),31)+.6*noise(w,(.006,pf,pf),32);pv=st(po,1.0,2.3)*(.35+.65*(1-late))*min(1,.0011/max(c.px,.0004))**.5;cc=cc*(1-.34*pores*pv)[:,None];hh=hh-.00007*pores*pv
        if ray:
            ry=noise(w,(.004,.0009,.006),33);cc=cc*(1+.09*ray*np.clip(ry,-1,2))[:,None]
        if len(lst):
            rg=.5+.5*np.sin(kr*9+1.6*noise(w,.004,41));kc=ka*(.92+.22*rg[:,None])*(1-.30*st(kr,.75,1.05)[:,None])*(1+.10*noise(w,.0016,43))[:,None];cr=st(-np.abs(noise(w,(.006,.006,.02),42)),-.10,-.02)*(kr<.75);kc=kc*(1-.6*cr[:,None])
            halo=st(-kr,-1e9,0)*0;cc=cc*(1-kk[:,None])+kc*kk[:,None];hh=hh-.00012*cr*kk
        col[k]=cc;h[k]=hh;kn[k]=kk
    # End grain: across the board the rings are cut square.
    for i,q in enumerate(seams):
        d=np.abs(L[:,1]-q);m=st(-d,-max(.0011,c.px*1.2),-.0002);col*=(1-.72*m)[:,None];h-=.0005*m
    return col,h,kn
def A3(g):return g.random(3).astype(np.float32)
def use(c,col,rough,h,edge=.35,dirt=.5,scr=1.,dents=1.,polish=0.):
    """What years do to a finish: rubbed edges, dirt in corners, dents, scratches."""
    n=fbm(c.P,.03,51,3);e=st(c.edge*(1+.5*n),.10,.55);cav=1-st(c.ao,.12,.62)
    col=col*(1-edge*.35*e[:,None])*(1-dirt*.55*cav[:,None])
    d,w=cells(c.P,.018,52);r=.05+.09*w;pit=st(-d,-r,-r*.35)*(w>.72)*dents;h=h-.00022*pit;col=col*(1-.38*pit[:,None])
    d,w=cells(c.P,.0085,57);nk=st(-d,-(.10+.22*w),-(.04+.10*w))*(w>.55)*st(c.edge,.14,.40)*dents;h=h-.00045*nk;col=col*(1-.42*nk[:,None])
    sc=st(np.abs(noise(c.P@np.array([[.94,.34,0],[-.34,.94,0],[0,0,1]],np.float32),(.05,max(c.px,.0005),.05),53)),2.35,2.9)*scr;h=h-.00004*sc;col=col*(1+.10*sc[:,None])
    rough=rough+.07*n+.10*sc+.18*cav-polish*e
    return col,rough,h,e,cav
def varnished(c,light='#cf8a48',dark='#9a5526',ring=.0034,knots=1.2,contrast=.75,rough=.36,pores=0.,ray=0.,seams=(),K=None,feet=1.,worn=.35,knot='#74421f',far=(.03,.10),fibre=1.,dents=1.,bare='#c79a68',stain=0.,calm=1.):
    col,h,k=wood_(c,light,dark,ring,knots,contrast,knot,far,fibre,pores,ray,seams,K,calm);n=fbm(c.P,.05,61,3);col,r,h,e,cav=use(c,col,full(c,rough),h,edge=.4,dents=dents)
    # Rubbed through to the wood where hands and sleeves go; scuffed at the feet.
    ft=feet*st(-c.P[:,2],-.095,-.002)*(c.P[:,2]>-.01);fx=noise(c.L,(.02,.0018,.0018),64);b=np.clip(worn*st(e+.35*n,.55,1.05)+.85*ft*st(n*.7+.5*fx+ft*1.3,.55,1.15),0,1);col=mix(col,hx(bare)*(.92+.10*noise(c.L,(.03,.0011,.0011),62))[:,None],b*.62);col=col*(1-.30*ft*st(-n,-.1,.9))[:,None]
    if stain:
        for i,(x,y,ra) in enumerate(((.13,.05,.043),(-.21,-.12,.041))):
            d=np.abs(np.hypot(c.P[:,0]-x,c.P[:,1]-y)-ra);col=col*(1-stain*.22*st(-d,-.0022,-.0004)*(noise(c.P,.03,63)>-.6)*(c.N[:,2]>.9))[:,None]
    return col,np.clip(r+.30*b,.18,.95),full(c,0),h
def painted(c,paint='#e9d9b8',under='#b98852',under2=None,chips=1.,rough=.42,brush=1.,feet=1.,grime=1.,wood=1.):
    """Brushed on over the wood, knocked off its corners."""
    w,hw,_=wood_(c,under,'#8a5a30',.003,0,.6);n=fbm(c.P,.012,71,4);n2=fbm(c.P,.05,72,3);p=hx(paint)*np.ones((c.n,3),np.float32)
    b=noise(c.L,(.07,.0016,.0016),73)*.6+noise(c.L,(.03,.0008,.0008),74)*.4;h=.000022*b*brush;p=p*(1+.018*b*brush+.03*n2)[:,None]
    ft=feet*st(-c.P[:,2],-.05,0.)*(c.P[:,2]>-.01);e=st(c.edge,.10,.6)
    fn=noise(c.P,.0035,78);v=n*.50+.34*fn+e*1.70*chips+ft*1.45+n2*.35-1.62;ch=st(v,0.,.05);rim=st(v,-.16,-.01)*(1-ch)
    d,q=cells(c.P,.021,75);fl=st(-d,-(.05+.10*q),-(.03+.07*q))*(q>.985)*min(chips,1.);ch=np.maximum(ch,fl);sx=st(np.abs(noise(c.P@np.array([[.9,.3,.3],[-.35,.93,0],[-.28,-.1,.95]],np.float32),(.035,max(c.px*.8,.0005),.02),77)),2.2,2.8);p=p*(1-.13*sx)[:,None]
    cav=1-st(c.ao,.10,.60);p=p*(1-.38*grime*cav[:,None]*np.array([.8,1,1.35],np.float32));p=p*(1-.10*grime*ft)[:,None];p=p*(1-.16*rim)[:,None]
    # Thin paint shows the grain; hairline cracks run with it.
    cr=st(noise(c.L,(.05,max(c.px*.8,.0005),.004),76),2.2,2.8);p=p*(1-.20*cr*brush)[:,None]
    inner=w*.86 if under2 is None else mix(w*.86,hx(under2)*np.ones((c.n,3),np.float32),st(-v,-.22,-.10))
    col=mix(p,inner,ch*wood+(1-wood)*ch);h=h*(1-ch)+hw*ch-.00016*ch
    return col,np.clip(rough+.05*n2+.05*b*brush+.33*ch+.15*cav,.2,.95),full(c,0),h
def glaze(c,base='#ead9bd',speck='#7d4c24',specks=1.15,rough=.13,rim=.0,pool=.5,chip=1.,craze=.35,body='#b98a5e',tint=None):
    n=fbm(c.P,.022,81,3);col=hx(base)*(1+.022*n)[:,None]*np.ones((c.n,3),np.float32);r=full(c,rough)+.025*n
    for s,t,a,sd in((.0046,.55,.60,82),(.0095,.62,.9,83)):
        d,w=cells(c.L,s,sd);k=st(-d,-(.055+.075*w),-(.02+.04*w))*(w>1-specks*(1-t));col=mix(col,hx(speck)*(.75+.7*np.modf(w*17)[0][:,None]),k*a)
    if craze:
        d,w=cells(c.L+.0009*np.stack([noise(c.L,.004,84),noise(c.L,.004,85),noise(c.L,.004,86)],1),.0058,87,.5);col=col*(1-craze*.09*st(np.abs(np.modf(w*7)[0]-.5),.44,.5)*st(d,.55,.75))[:,None]
    cav=1-st(c.ao,.10,.65);col=col*(1-pool*.42*cav[:,None]*np.array([.7,1,1.25],np.float32))
    # Thin on the edges, and here and there gone from them.
    e=st(c.edge,.12,.6);col=mix(col,hx(body),.20*e*st(n,-.6,1.));d,w=cells(c.P,.013,88);k=st(-d,-(.10+.12*w),-(.07+.08*w))*(w>.86)*st(c.edge,.25,.5)*chip;col=mix(col,hx(body)*.92,k);r=r+.5*k
    return col,np.clip(r,.05,.9),full(c,0),-.00025*k+.000010*n
def steel(c,tone='#b9b4aa',rough=.24,scratch=1.,tarnish=.35,patt=0.):
    n=fbm(c.P,.012,91,3);f=max(c.px,.00025);s=noise(c.L,(.03,f,f),92);s2=st(noise(c.L@np.array([[.8,.6,0],[-.6,.8,0],[0,0,1]],np.float32),(.02,f,f),93),1.9,2.6);cav=1-st(c.ao,.15,.7)
    col=hx(tone)*(1+.03*s*scratch-.05*tarnish*n)[:,None];col=col*(1-tarnish*.55*cav[:,None]*np.array([.85,1,1.2],np.float32));return col,np.clip(rough+.05*s*scratch+.10*s2*scratch+.06*n+.2*cav*tarnish,.08,.8),full(c,1),.000004*s*scratch-.000008*s2
def plain(c,col='#808080',rough=.6,metal=0.,vary=.06,grain=.002,bump=.00002,dirt=.5):
    n=fbm(c.L,.03,95,3);g=noise(c.L,max(grain,c.px*1.2),96);cav=1-st(c.ao,.12,.62);k=hx(col)*(1+vary*n+vary*.4*g)[:,None]*(1-dirt*.5*cav[:,None]);return k,np.clip(rough+.05*n+.03*g,.05,1),full(c,metal),bump*g
def weave(c,a='#54696a',b='#40585b',fleck='#a79a86',pitch=.0030,fl=.10,rough=.95,h=.0006,wob=.25,fade=.12,tw=1,contrast=.55,grime=.4):
    """Two sets of yarn over and under each other. loc x,y in the cloth."""
    x=c.L[:,0]/pitch+wob*noise(c.L,(.02,.02,9.),101);y=c.L[:,1]/pitch*1.12+wob*noise(c.L,(.02,.02,9.),102);ix=np.floor(x).astype(int);iy=np.floor(y).astype(int);fx,fy=x-ix,y-iy
    ov=((ix//tw+iy)%2==0);cr=np.where(ov,np.sin(np.pi*fx),np.sin(np.pi*fy));al=np.where(ov,np.sin(np.pi*fy),np.sin(np.pi*fx));z=np.clip(cr,0,1)**.6*(.35+.65*np.clip(al,0,1)**.7)
    tb=np.random.default_rng(103).random((211,211));thk=np.where(ov,tb[(ix*7)%211,3],tb[(iy*5)%211,9]);z=z*(.62+.55*thk);yarn=np.where(ov,tb[ix%211,(iy//3)%211],tb[(ix//3)%211,(iy+97)%211]);sp=noise(c.L,(max(c.px,pitch*.35),)*3,104)
    col=np.where(ov[:,None],hx(a),hx(b))*(1+.16*(yarn-.5)+.07*sp)[:,None];k=(yarn>1-fl);col=np.where(k[:,None],hx(fleck)*(1+.08*sp)[:,None],col)
    col=col*(1-contrast+contrast*z)[:,None]*(1+fade*fbm(c.P,.09,105,3))[:,None];cav=1-st(c.ao,.10,.6);col=col*(1-grime*.5*cav)[:,None]
    return col.astype(np.float32),full(c,rough),full(c,0),(h*z+.00004*sp).astype(np.float32)
def linen(c,col='#d2c1a4',thread=.0008,rough=.9,vary=.05,hem=0.,wr=1.,size=None,stitch='#efe4cd',h=.00012,grime=.35,crease=0):
    t=max(thread,c.px*1.6);sl=noise(c.L,(t*11,t*.75,.1),111);sw=noise(c.L,(t*.75,t*11,.1),112);n=fbm(c.L,.05,113,3);k=hx(col)*(1+vary*(.75*sl+.75*sw)+.035*n)[:,None];z=(sl+sw)*.35*h+wr*.00035*fbm(c.L,.028,114,3)
    if crease:
        # Ironed once in quarters, and used since.
        for ax,off in((0,.004),(1,-.012)):
            d=np.abs(c.L[:,ax]-off-.0015*noise(c.L,.03,115));m=st(-d,-.0022,-.0002);z=z+.0005*m;k=k*(1+.05*m)[:,None]
        rg=np.abs(noise(c.L@np.array([[.8,.6,0],[-.6,.8,0],[0,0,1]],np.float32),(.05,.016,.1),116));z=z+.0006*st(-rg,-.35,0);k=k*(1-.05*st(-rg,-.25,0))[:,None]
    cav=1-st(c.ao,.10,.6);k=k*(1-grime*.55*cav)[:,None]
    if hem and size:
        d=np.minimum(size[0]/2-np.abs(c.L[:,0]),size[1]/2-np.abs(c.L[:,1]));b=st(-np.abs(d-hem),-.0010,-.0003);al=np.where(size[0]/2-np.abs(c.L[:,0])<size[1]/2-np.abs(c.L[:,1]),c.L[:,1],c.L[:,0]);q=b*(np.sin(al/.0026*2*np.pi)>-.2);k=k*(1-.14*b)[:,None];k=mix(k,hx(stitch),q*.7);z=z+.00022*st(-d,-hem,-hem+.0012)+.00012*q
    return k.astype(np.float32),full(c,rough),full(c,0),z.astype(np.float32)
def tea(c,col='#8a3408'):
    r=np.hypot(c.L[:,0],c.L[:,1]);m=r.max();e=st(r/m,.45,1.);return mix(hx(col)*np.ones((c.n,3),np.float32),hx('#d08a35'),e*.75)*(1+.03*fbm(c.P,.01,121))[:,None],full(c,.04),full(c,0),full(c,0)+.0009*st(r/m,.93,1.)*.4
def flat(c,col='#ffffff',rough=.5,metal=0.):return hx(col)*np.ones((c.n,3),np.float32),full(c,rough),full(c,metal),full(c,0)
M=dict(varnished=varnished,painted=painted,glaze=glaze,steel=steel,plain=plain,weave=weave,linen=linen,tea=tea,flat=flat)
def castiron(c,paint='#2f4434',old='#d9bd95',rust='#8a4d2a',chips=1.,feet=1.,rough=.42,grain=1.):
    """Paint over older paint over iron: knocked back through all three."""
    n=fbm(c.P,.016,301,4);n2=fbm(c.P,.07,302,3);g=noise(c.L,max(.0016,c.px*1.3),303);p=hx(paint)*(1+.05*n2+.035*g)[:,None];e=st(c.edge,.08,.5);ft=feet*st(-c.P[:,2],-.15,-.005)
    v=n*.75+e*1.0*chips+ft*.75+n2*.3-1.55;a=st(v,0,.05);b=st(v,.42,.52)
    sm=noise(c.P,.0030,306)*.55+noise(c.P,.0014,307)*.55+.40*n+.7*e;fr=st(sm,1.55-.12*chips,1.75-.12*chips);a=np.maximum(a,fr);b=np.maximum(b,st(sm,2.0,2.2))
    cr=hx(old)*(1+.10*n+.05*g)[:,None];ru=hx(rust)*(1+.20*n+.12*g)[:,None];col=p*(1-.22*st(v,-.14,0)*(1-a))[:,None];col=mix(col,cr,a);col=mix(col,ru,b)
    # Rust weeps a little below where it shows; dust lies at the feet.
    cav=1-st(c.ao,.12,.62);col=col*(1-.42*cav)[:,None];col=mix(col,hx('#8d7b62'),.38*ft*st(n2,-.8,.8));h=.00006*g*grain+.00005*fbm(c.L,.005,305,2)*grain-.00022*a-.00016*b
    return col.astype(np.float32),np.clip(rough+.05*g+.25*a+.18*b+.2*ft,.2,.95),full(c,0),h.astype(np.float32)
def bench(c,light='#a9662c',dark='#6b3b19',lip=1.,rough=.33,**k):
    """Varnish worn off where people sit, grey at the sawn ends."""
    col,r,m,h=varnished(c,light,dark,ring=.0022,knots=.35,contrast=.55,rough=rough,pores=.5,ray=.2,far=(.06,.16),feet=0,worn=.25,dents=1.2,**k);n=fbm(c.P,.05,311,3);f=noise(c.L,(.05,.0012,.0012),312);w=lip*(np.exp(-((np.abs(c.P[:,0])-.52)/.34)**2)+.55*np.exp(-(c.P[:,0]/.3)**2))
    k_=np.clip(st(w*.75+.30*n+.10*f+.9*st(c.edge,.1,.5)-.95,0,.55),0,1)*.62;col=mix(col,hx('#cf9f68')*(1+.07*f)[:,None],k_);en=np.maximum(st(np.abs(c.L[:,0]-np.median(c.L[:,0]))-1.082+.016*f+.022*np.random.default_rng(5).normal(size=997)[c.seed%997]+.012*n,0,.030),0)*.75;col=mix(col,hx('#a08f7c')*(1+.10*f)[:,None],en);return col,np.clip(r+.32*np.maximum(k_,en),.2,.95),m,h+.00003*f*np.maximum(k_,en)
def oak(c,light='#8c5a2c',dark='#53321a',ray=.8,**k):
    a=dict(ring=.0026,knots=0,contrast=.62,rough=.40,pores=1.15,ray=.10,feet=1.25,worn=.6,bare='#b98247',dents=1.,far=(.04,.12));a.update(k);col,r,m,h=varnished(c,light,dark,**a)
    # Old wax: black in the corners, and the long shining flecks of a quartered board.
    if ray:
        q=noise(c.L+.004*np.stack([noise(c.L,.03,324)*0,noise(c.L,.02,325),noise(c.L,.02,326)],1),(max(c.px*.9,.0012),.013,.03),321)+.5*noise(c.L,.05,327);col=mix(col,hx('#b98448'),.24*ray*st(q,1.35,2.3))
    n=fbm(c.P,.09,322,3);return (col*(1+.07*n)[:,None]*(1-.30*(1-st(c.ao,.2,.8)))[:,None]).astype(np.float32),r,m,h
M.update(castiron=castiron,bench=bench,oak=oak)
