# Surfaces that more than one thing has. Each takes the dots of its own parts and gives colour (sRGB), roughness, metal, height (m).
import sys,os;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../forge'))
from skin import *
def rusty(d,s=1):return mix(hexc('#4a2a17'),hexc('#8a4f28'),np.clip(.5+.4*d.vol(.004,40+s,oct=2),0,1))
def chrome(d,base='#cfd0d1',pits=1.,rough=.07):
    f=d.vol(.03,11,oct=2);sc=d.vol(.0016,12,(1,1,1),oct=2);c=np.broadcast_to(hexc(base),(d.n,3))*(1+.03*f)[:,None];r=rough+.035*np.abs(f)+.03*np.clip(sc,0,2);m=np.ones(d.n,np.float32);h=sc*1.0e-6
    # Pinprick pits, gathered in patches and low down in the corners.
    zone=np.clip(.35*d.vol(.05,13)+.8*(1-d.ao),0,1.4);p=step(d.vol(.0019,14)+zone*1.25*pits,2.35,2.75);c=mix(c,rusty(d),p*.9);r=r+.5*p;m=m*(1-.85*p);h=h-p*2.5e-5
    g=step(1-d.ao,.45,.95)*.55;c=mix(c,hexc('#5a4c3e'),g*.75);r=r+.3*g;m=m-.35*g;return c,r,m,h
def steel(d,base='#a6a39c',rough=.32,tarnish=1.):
    f=d.vol(.02,21,oct=3);c=np.broadcast_to(hexc(base),(d.n,3))*(1+.06*f)[:,None];r=rough+.06*f+.05*np.clip(d.vol(.0014,22),-1,1);m=np.full(d.n,.95,np.float32)
    g=np.clip(step(1-d.ao+.10*d.vol(.006,23,oct=2)*tarnish,.30,.80),0,1)*tarnish;c=mix(c,hexc('#5d4a38'),g*.62);r=r+.25*g;m=m-.35*g
    p=step(d.vol(.0028,24,oct=2)+.8*g,2.0,2.5)*tarnish;c=mix(c,rusty(d,2),p*.85);r=r+.35*p;m=m-.7*p;e=d.edge(150,500)*.35;c=mix(c,hexc('#cfcdc6'),e);r=r-.08*e
    return c,np.clip(r,.08,1),np.clip(m,0,1),-p*2e-5+d.vol(.0012,25)*1.5e-6
def enamel(d,base,fade,primer='#918980',wear=1.,rough=.20,zone=0.,rust=.6,chip=.0060,thick=4e-5):
    """Stoved paint: sun on what faces up, grime in the corners, chips through to primer and rust, first at the edges."""
    f=d.vol(.06,31,oct=3);c=np.broadcast_to(hexc(base),(d.n,3))*(1+.05*f)[:,None];up=step(d.N[:,1],.1,.95);c=mix(c,hexc(fade),np.clip(.34*up+.10*f,0,.55));r=rough+.05*f+.07*up
    g=step(1-d.ao,.35,.95);c=mix(c,hexc('#2b211c'),g*.6);r=r+.30*g
    fine=d.vol(.0011,32,oct=2);r=r+.03*np.clip(fine,0,2);sc=step(d.vol(.0009,33,(1,.05,1))+.4*d.vol(.02,34),2.3,2.9)*.35;c=mix(c,hexc(fade),sc)
    k=d.vol(chip,35)*.62+d.vol(chip*.36,36)*.40+d.vol(chip*5,37)*.62+(1.55*d.edge(110,420)+zone)*wear;v=k-(3.05-.55*wear)
    ch=step(v,.0,.07);rim=step(v,-.20,.0)*(1-ch);rs=step(d.vol(chip*.8,38)+.5*k,1.1,2.2)*rust;pr=mix(np.broadcast_to(hexc(primer),(d.n,3))*(1+.08*fine)[:,None],rusty(d,3),rs)
    c=mix(c,hexc(fade)*.9+.08,rim*.5);c=mix(c,pr,ch);r=mix(r,np.full(d.n,.62),ch);h=-ch*thick+f*0-d.vol(.0035,39)*1.2e-6
    return c,np.clip(r,.08,1),ch*rs*.0,h
def out(c,r,m,h,**k):return dict(c=np.clip(c,0,1),r=np.clip(r,.03,1),m=np.clip(m,0,1),h=h,**k)
def rain(d,o,amount=1.,dark=.12,**k):
    """Drops on it: clear, so they darken a little under themselves and shine."""
    h,w=d.wet(amount,**k);o['h']=o['h']*(1-w)+h;o['r']=o['r']*(1-w)+.035*w;o['c']=o['c']*(1-dark*w)[:,None];return o
def zinc_(d,size=.009,base='#91989c',white=.35):
    """Hot-dip galvanising gone dull: spangles, runs, a bloom of white rust, brown at the welds."""
    a,e=d.cells(size,5);b,_=d.cells(size*.42,8);f=d.vol(.09,51,oct=3);t=(a-.5)*.23+(b-.5)*.11+.035*f;c=np.broadcast_to(hexc(base),(d.n,3))*(1+t)[:,None];r=.50+.30*(a-.5)+.10*(b-.5)+.05*f;m=np.full(d.n,.72,np.float32)-.15*np.abs(f)
    w=step(d.vol(.03,52,(1,.35,1),oct=3)+.8*(1-d.ao),.9,2.1)*white;c=mix(c,hexc('#b9bfbf'),w);r=r+.25*w;m=m-.5*w;g=step(1-d.ao,.40,.95);c=mix(c,hexc('#4c4a44'),g*.55);r=r+.2*g;m=m-.3*g
    p=step(d.vol(.004,53,oct=2)+1.3*g+.5*d.edge(200,500),2.2,2.9);c=mix(c,rusty(d,4),p*.8);m=m-.6*p;r=r+.2*p
    return c,np.clip(r,.2,1),np.clip(m,0,1),(a-.5)*6e-6*(e>.02)+f*2e-5+d.vol(.002,54)*2e-6
def concrete_(d,base='#8b867a',damp=.5,moss=.5,grit=1.,exposed=.5,holes=1.,speck=0.):
    """Cast concrete: laitance worn to its stones, blowholes, tide marks, moss where it stays wet."""
    f=d.vol(.18,61,oct=4);c=np.broadcast_to(hexc(base),(d.n,3))*(1+.075*f+.05*d.vol(.006,62,oct=2))[:,None];a,e=d.cells(.0085,11);b,e2=d.cells(.0036,12);wear=np.clip(.45*d.vol(.05,63,oct=3)+.9*d.edge(12,60)+exposed-.3,0,1)
    st=step(e,.05,.16)*(a>.35)*wear;tone=np.stack([.80+.42*a,.80+.38*a,.78+.36*a],1);c=c*(1-st[:,None])+c*tone*st[:,None];sand=(b-.5)*step(e2,.03,.12);c=c*(1+.16*sand*grit)[:,None];h=(st*np.sqrt(np.clip(e,0,.5))*7e-4*grit+sand*2.2e-4*grit+f*4e-4)
    if speck:
        # Grit of every colour in the skin of it, down to what the eye only just parts.
        s1=d.vol(.0021,74);s2=d.vol(.0031,75);g=np.random.default_rng(9).standard_normal(d.n).astype(np.float32);pale=step(s2,1.25,1.7);dark=step(-s2-.15*s1,1.25,1.7);tan=step(d.vol(.0038,76),1.5,1.9)
        c=c*(1+speck*(.07*s1+.045*g))[:,None];c=mix(c,hexc('#c9c1b2'),pale*.55*speck);c=mix(c,hexc('#4b4742'),dark*.60*speck);c=mix(c,hexc('#a07c5c'),tan*.50*speck);h=h+speck*(s1*7e-5+pale*3.2e-4+tan*3e-4-dark*1.6e-4)
    hole=step(d.vol(.0055,64)+.25*d.vol(.05,65),2.05+.9*(1-holes),2.45+.9*(1-holes));c=c*(1-.55*hole)[:,None];h=h-hole*1.2e-3
    run=np.clip(d.vol(.022,66,(1,.10,1),oct=2),-1,2)*(1-np.abs(d.N[:,1]))
    w=np.clip(damp+.35*f+.28*run-.0+.45*(1-d.ao),0,1);c=c*(1-.46*w)[:,None];r=.93-.34*w
    ms=step(d.vol(.028,67,oct=4)+1.5*(1-d.ao)-.5+.3*run,.9,1.9)*moss;mc=mix(hexc('#3d4526'),hexc('#6f7a3a'),np.clip(.5+.35*d.vol(.003,68,oct=2),0,1));c=mix(c,mc,ms*.85);r=mix(r,np.full(d.n,.97),ms);h=h+ms*(6e-4+3.5e-4*d.vol(.0016,69))
    return c,np.clip(r,.3,1),np.zeros(d.n,np.float32),h
_s={}
def scratches(d,size=.5,n=1100,count=150,seed=1,long=.10):
    """Hairlines every way, in knots, as things get them that are dragged and knocked."""
    k=(size,n,count,seed)
    if k not in _s:
        from PIL import ImageDraw
        g=np.random.default_rng(seed);im=Image.new('L',(n*2,n*2),0);w=ImageDraw.Draw(im);q=2*n/size;knots=g.random((14,2))*size
        for i in range(count):
            p=knots[g.integers(14)]+g.normal(0,.035,2) if g.random()<.75 else g.random(2)*size;a=g.uniform(0,pi);l=long*g.random()**2.2+.006;b=a+g.normal(0,.15);u=p+l/2*np.array([np.cos(a),np.sin(a)]);v=u+l/2*np.array([np.cos(b),np.sin(b)])
            for ox in(-size,0,size):
                for oy in(-size,0,size):w.line([((x+ox)*q,(y+oy)*q) for x,y in(p,u,v)],int(70+185*g.random()),1 if g.random()<.7 else 2)
        _s[k]=np.asarray(im.resize((n,n),Image.LANCZOS),np.float32)/255
    return d.flat(_s[k],size)
def rubber_(d,base='#222224',rough=.62):
    f=d.vol(.02,71,oct=3);c=np.broadcast_to(hexc(base),(d.n,3))*(1+.10*f)[:,None];dust=step(d.vol(.012,72,oct=3)+.7*(1-d.ao),.8,2.2);c=mix(c,hexc('#6b655b'),dust*.28);e=d.edge(120,500);c=mix(c,hexc('#3c3b3b'),e*.5);return c,rough+.08*f-.16*e+.15*dust,np.zeros(d.n,np.float32),d.vol(.0012,73)*8e-6
def grime(c,d,k=.4,col='#1f1a15'):return mix(c,hexc(col),step(1-d.ao,.3,.95)*k)
def wood_(d,base='#7f7365',dark='#3f362c',pale='#a39a8b',ax=0,weather=1.,ring=.0062,checks=1.,seed=0,low=.35,fine=1.):
    """Sawn timber with its grain along `ax`: rings cut through, the soft of each washed out by weather, fine checks and the odd long one."""
    L=d.L;o=[k for k in range(3) if k!=ax];along=[1.,1.,1.];along[ax]=.045;f=d.vol(.10,201+seed,along,oct=2);warp=d.vol(.05,203+seed,along,oct=2);u=L[:,o[0]]+.022*f;v=L[:,o[1]]+.05+.012*warp
    q=np.hypot(u*1.0+.013,v*1.9)/ring+.8*f;s=q%1;late=step(s,.45,.93)*(1-step(s,.93,1.));al=list(along);al[ax]=.018;fib=d.vol(.0011,205+seed,al,oct=2);fib2=d.vol(.0030,207+seed,al,oct=2)
    t=np.clip(.45+.20*d.vol(.12,209+seed,oct=3)+.22*fib2+.16*fib,0,1);c=mix(hexc(dark),hexc(base),low+(1-low)*t);c=mix(c,hexc(pale),np.clip(.30*fib+.35*t-.05,0,.8)*weather*.75);c=c*(1-.30*late*(1-.3*weather))[:,None]
    ck=step(np.abs(d.vol(.0075,211+seed,al)),.055,.0)*step(d.vol(.05,213+seed,along,oct=2)+.25*fib2,.55,1.35)*checks;end=step(np.abs(d.N[:,ax]),.75,.95)
    c=c*(1-.72*ck*min(1,fine+.15))[:,None];h=(late*1.6e-4+fib*3.5e-5+fib2*6e-5)*weather*(1-.6*end)-ck*9e-4
    fa=[1.,1.,1.];fa[ax]=.040;fs=step(d.vol(.0019,218+seed,fa)+.35*d.vol(.012,219+seed,al)-.3*late,1.05,1.9)*weather*(1-end);c=c*(1-.50*fs*fine)[:,None];h=h-fs*3.2e-4;hl=step(-d.vol(.0019,218+seed,fa),1.1,2.0)*weather*(1-end);c=mix(c,hexc(pale),hl*.45*fine)
    e=step(np.abs(d.vol(.010,215+seed)),.06,.0)*step(d.vol(.02,216+seed),-.1,.8)*end*checks;c=c*(1-.55*e-.22*end)[:,None];h=h-e*6e-4+end*3e-5*fib
    g=step(1-d.ao,.35,.95);c=mix(c,hexc('#26211b'),g*.55);r=.80+.06*fib-.05*late+.1*ck;return c,np.clip(r,.3,1),np.zeros(d.n,np.float32),h
def lichen(d,c,r,h,amount=1.,seed=0,ochre='#b98a26',grey='#a9ada0'):
    up=step(d.N[:,1],-.3,.6);g_=d.vol(.0022,236+seed)*.55;a=step(d.vol(.0055,231+seed,oct=2)+.9*d.vol(.09,232+seed)+.3*up+g_,2.2-.5*amount,2.6-.5*amount);b=step(d.vol(.0065,233+seed,oct=2)+.9*d.vol(.11,234+seed)+.3*up+g_,2.3-.5*amount,2.7-.5*amount);n=d.vol(.0016,235,oct=2)
    c=mix(c,hexc(ochre)*(1+.15*n)[:,None],a*.8);c=mix(c,hexc(grey)*(1+.12*n)[:,None],b*.75*(1-a));k=np.maximum(a,b);return c,mix(r,.95+0*r,k),h+k*(3e-4+1.6e-4*n)
