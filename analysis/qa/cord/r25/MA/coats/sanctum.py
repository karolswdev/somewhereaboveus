from streets import *
SHEETS=dict(front=dict(size=2048,mats=['pale'],qn=76),front2=dict(size=2048,mats=['pale2'],qn=76),back=dict(size=2048,mats=['hind','post','rail','nail'],norm=.5,qc=80),mower=dict(size=2048,mats=['green','steel','tyre','ash','grip','canvas','tin','grass'],norm=1.))
_g=grass
def knotted(d,ax=1,many=1.6):
    """Softwood left bare for years. Each piece (three metres apart in its own frame) has its own knots, and the grain goes round them."""
    L=d.L.copy();k=np.round(L[:,0]/3).astype(int);X=L[:,0]-3*k;Y=L[:,ax].copy();dx=np.zeros(d.n,np.float32);kn=np.zeros(d.n,np.float32);ring=np.zeros(d.n,np.float32)
    for i in np.unique(k):
        g=np.random.default_rng(1000+int(i));m=np.flatnonzero(k==i);u=X[m] if ax==1 else L[m,1]-L[m,1].mean();v=Y[m] if ax==1 else X[m]
        for _ in range(g.poisson(many)+(i%4==0)):
            r=g.uniform(.005,.0125);a=g.uniform(-.045,.045) if ax==1 else g.uniform(-.028,.028);b=g.uniform(v.min()+.08,v.max()-.10);q=np.hypot((u-a),(v-b)/1.25);c=np.exp(-(q/(r*2.6))**2);dx[m]+=((u-a)/(np.abs(u-a)+r*.7))*r*1.5*np.exp(-((v-b)/(r*4.2))**2)*np.exp(-np.abs(u-a)/(r*3));t=step(q,r*1.08,r*.90);kn[m]=np.maximum(kn[m],t);ring[m]=np.where(t>.02,.5+.5*np.sin(q/r*15),ring[m])
    keep=d.L;d.L=L;d.L[:,0 if ax==1 else 1]-=dx;c,r,m,h=wood_(d,'#ad9f8a','#62553f','#d2c8b6',ax,1.,.0060,.6,0,.68,.45);d.L=keep
    # Silver where the sun gets, buff where it does not, green at the foot.
    f=d.vol(.35,951,oct=2);tone=np.sin(k*12.9)*.5+.5;c=mix(c,hexc('#c2aa85'),.10+.22*tone);c=c*(.93+.13*np.sin(k*7.7))[:,None];c=mix(c,mix(hexc('#3c2917'),hexc('#77573a'),ring),kn*.80);h=h-kn*3.5e-4+ring*kn*2e-4;rim=step(np.abs(kn-.5),.45,.1);c=c*(1-.35*rim)[:,None]
    return c,r,m,h
def ageing(d,c,r,h,foot=.26):
    y=d.P[:,1];al=step(d.vol(.045,952,(1,.55,1),oct=4)+3.0*step(y,foot,.0)-.9,.2,1.7);n=d.vol(.0022,953,oct=2);c=mix(c,hexc('#5d6630')*(1+.16*n)[:,None],al*.56);h=h+al*n*1.2e-4;w=step(d.vol(.022,954,(1,.06,1),oct=2),1.0,2.2);c=mix(c,hexc('#5b5042'),w*.28);return c,mix(r,.93+0*r,al),h
def weep(d,c):
    """A grey tear under each nail."""
    return c
def pale(d):
    c,r,m,h=knotted(d);c,r,h=ageing(d,c,r,h);y=d.P[:,1]
    for Y in(.28,1.07):t=step(d.vol(.006,955,(1,.03,1),oct=2),.6,1.8)*step(y,Y+.004,Y-.006)*step(y,Y-.12,Y-.01);c=mix(c,hexc('#4c4a47'),t*.45)
    c,r,h=lichen(d,c,r,h,-1.5,5);return out(grime(c,d,.45),r,m,h)
hind=pale;pale2=pale
def post(d):c,r,m,h=knotted(d,1,2.);c,r,h=ageing(d,c,r,h,.34);top=d.L[:,1]>1.50;c2,r2,h2=lichen(d,c.copy(),r.copy(),h.copy(),.9,7);k=top*1.;return out(grime(mix(c,c2,k),d,.4),mix(r,r2,k),m,mix(h,h2,k))
def rail(d):c,r,m,h=knotted(d,0,3.);c,r,h=ageing(d,c,r,h,.36);return out(grime(c,d,.45),r,m,h)
def nail(d):c,r,m,h=zinc_(d,.003,'#6f706e',.2);return out(c,r,m*.8,h)
def green(d):c,r,m,h=enamel(d,'#385d47','#728d79','#7a5338',wear=1.35,rough=.34,zone=.28,rust=1.9,chip=.0055,thick=1.1e-4);g=step(d.vol(.015,961,oct=3)+.9*(1-d.ao),1.1,2.4);c=mix(c,hexc('#3a3720'),g*.5);return out(c,r+.2*g,m,h)
steel_=steel
def steel(d):
    c,r,m,h=steel_(d,'#7d786e',.40,1.5);x,y,z=d.L.T;q=np.hypot(y,z)*(np.abs(x)<.21);e=step(q,.0755,.0785)*(q<.085);p=step(d.vol(.012,962,oct=3),-.7,.9)*(1-e);c=mix(c,hexc('#4b3626'),p*.62);c=mix(c,hexc('#c9c8c2'),e*.8);return out(c,mix(r+.25*p,.18+0*r,e),mix(m-.55*p,1.+0*m,e),h)
def tyre(d):c,r,m,h=rubber_(d,'#3b3936',.70);g=step(d.vol(.02,963,oct=3),.3,1.8);c=mix(c,hexc('#5a5a38'),g*.35);q=d.M;t=step(np.abs((q[:,0]/.030)%1-.5),.07,.03)*(np.abs(np.hypot(d.L[:,1]-.185,d.L[:,2])-.185)<.004);return out(c,r,m,h-t*1.5e-3)
def ash(d):
    x,y,z=d.L.T;bar=y>1.13;roll=y<.13;keep=d.L;c1,r1,m,h1=wood_(d,'#b27a3a','#6d431f','#d3a15c',1,.35,.0036,.6);d.L=keep[:,[1,0,2]];c2,r2,_,h2=wood_(d,'#b27a3a','#6d431f','#d3a15c',1,.35,.0036,.6);d.L=keep;k=(bar|roll);c=np.where(k[:,None],c2,c1);h=np.where(k,h2,h1);w=step(d.vol(.013,964,oct=3)+.7*bar+.9*roll,.8,1.5);c=mix(c,hexc('#7b6852'),w*.55);r=.26+.45*w;ck=step(np.abs(d.vol(.010,965,(.25,1,1) if 0 else (1,.25,1))),.03,.0)*w;c=c*(1-.5*ck)[:,None];return out(grime(c,d,.4),r,0*r,h*.6)
def grip(d):c,r,m,h=rubber_(d,'#242221',.6);return out(c,r,m,h)
def canvas(d):
    q=d.M/.0021;wv=np.maximum(np.abs(np.sin(pi*q[:,0])),np.abs(np.sin(pi*q[:,1])));f=d.vol(.04,966,oct=4);c=np.broadcast_to(hexc('#ad9a78'),(d.n,3))*(1+.09*f)[:,None]*(.88+.14*wv)[:,None];g=step(d.vol(.03,967,oct=3)+.8*(1-d.ao),1.,2.4);c=mix(c,hexc('#6b6540'),g*.36);y=d.L[:,1];s=step(np.abs(y-.158),.0012,.0004)*step(np.abs(((d.L[:,0]+d.L[:,2])/.007)%1-.5),.38,.28);c=mix(c,hexc('#d9cba8'),s*.8);return out(grime(c,d,.5),.93+0*f,0*f,wv*1.6e-4+f*2e-4)
def tin(d):c,r,m,h=zinc_(d,.010,'#85867f',.4);p=step(d.vol(.014,968,oct=3)+.6*(1-d.ao),.7,1.7);c=mix(c,rusty(d,11),p*.6);return out(c,r+.15*p,m-.4*p,h+d.vol(.05,969)*2e-4)
def grass(d):f=d.vol(.003,970,oct=2);k=np.sin(d.pid*2.9)*.5+.5;c=mix(hexc('#33401a'),hexc('#7f9140'),np.clip(.30+.42*k+.22*f,0,1));c=np.where((np.sin(d.pid*5.1)>.75)[:,None],hexc('#a8995a')*(1+.1*f)[:,None],c);c=np.where((d.P[:,1]>.12)[:,None],c*1.12,c);return out(c,.7+0*f,0*f,f*6e-4,ao=np.maximum(d.ao,.75))
