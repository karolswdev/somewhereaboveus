from common import *
SHEETS=dict(frame=dict(size=2048,mats=['enamel','chrome','leather','red']),works=dict(size=2048,mats=['steel','tyre','rubber','black','chain','cable','brass','bowl']),rail=dict(size=2048,mats=['zinc','bolt','concrete','leaf'],norm=.5),
 glass=dict(material=dict(pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],metallicFactor=0,roughnessFactor=.07),alphaMode='BLEND',doubleSided=True,normalTexture=dict(index=0)),maps=dict(normalTexture=lambda:flutes(),baseColorTexture=lambda:lens()),q=90))
def flutes(n=256):
    # Upright flutes, laid by the lens's own flat chart: 5 cm a picture, eleven to it.
    x=np.mgrid[0:n,0:n][1]/n;s=np.cos(2*pi*x*11);v=np.stack([.55*s*np.sign(1),0*s,np.ones_like(s)],2);v/=np.linalg.norm(v,axis=2)[...,None];return np.asarray((v*.5+.5)*255+.5,np.uint8)
def lens(n=256):x=np.mgrid[0:n,0:n][1]/n;s=.5+.5*np.sin(2*pi*x*11+.6);return np.asarray(np.dstack([.80+.18*s,.82+.16*s,.80+.16*s,.22+.34*s**2])*255,np.uint8)
def _guard(d):return (d.L[:,0]<-.046)&(d.L[:,2]<.09)&(np.abs(d.N[:,0])>.9)&(d.L[:,1]<.42)
def enamel_red(d):
    x,y,z=d.L.T;zone=.55*step(y,.75,.35)*step(z,-.02,.05)*step(d.N[:,2],-.2,.6)+.75*step(np.hypot(y-.301,z+.0275),.098,.112)*(x<-.04)*step(z,-.02,.06)
    c,r,m,h=enamel_(d,'#742123','#94443b',wear=1.25,zone=zone*.80+.10,rough=.19,chip=.0042);k=_guard(d);q=np.hypot(y-.301,z+.0275);h=h+k*(step(q,.0815,.0835)-step(q,.0870,.0890))*4e-4;g=step(d.vol(.03,82,oct=3)+1.1*(1-d.ao),.7,1.9)*.45;c=mix(c,hexc('#2a1412'),g);r=r+.22*g;pp=step(d.vol(.0016,83),2.05,2.4)*.8;c=mix(c,hexc('#b9a596'),pp*.6);return out(c,r,m,h)
enamel_=enamel;enamel=enamel_red
chrome_=chrome
def chrome(d):
    c,r,m,h=chrome_(d,'#c6c6c4',1.7,.09);b=step(d.vol(.022,84,oct=3),.2,1.7);c=mix(c,hexc('#8c8880'),b*.40);r=r+.16*b;sc=step(d.vol(.0010,85,(.06,1,1))+.3*d.vol(.02,86),2.1,2.6)*.4;return out(c,r+.1*sc,m,h-sc*8e-6)
steel_=steel
def steel(d):
    c,r,m,h=steel_(d,'#b0ada6');x,y,z=d.L.T;q=np.hypot(y-.35,z-.59);k=(q>.294)&(q<.3205)&(np.abs(x)<.0152)
    # The rims: the brake's bright track, a line of black either side of it, brown weather in the well and round the nipples.
    t=step(np.abs(q-.3105),.0052,.0044);l=step(np.abs(np.abs(q-.3105)-.0056),.0011,.0004);a=np.arctan2(y-.35,z-.59);n=step(np.abs(((a*36/2/pi+.5)%1)-.5),.17,.03)*step(q,.300,.2975);u=d.vol(.02,87,oct=3)
    c=np.where(k[:,None],mix(mix(mix(c,hexc('#827a6c'),(1-t)*(.42+.2*u)),hexc('#1d1a17'),l*.75),hexc('#5a3a22'),n*.7),c);r=np.where(k,np.where(t>.5,.24+.05*u,.46),r);m=np.where(k,m*(1-.5*n-.5*l),m);h=h-k*l*1.5e-4;return out(c,r,m,h)
def tyre(d):
    # A town tread: a rib down the middle, slanted sipes to each side; a dynamo's track and the maker's rings on the wall.
    x,y,z=d.L.T;a=np.arctan2(y-.35,z-.59);rr=np.hypot(y-.35,z-.59);u=a*.35;ax=np.abs(x);t=step(rr,.3385,.3420)
    v=(u/.0078+np.sign(x)*0+ax/.0085)%1;g=step(np.abs(v-.5),.15,.08)*step(ax,.0012,.0022)*step(ax,.0168,.0150);g2=step(np.abs((u/.0156+ax/.0085*.5)%1-.5),.08,.04)*step(ax,.008,.010);mid=step(np.abs(ax-.0010),.0007,.0003)
    h=-t*np.maximum(np.maximum(g,mid),g2)*9e-4
    s=(1-t);h=h+s*(step(np.abs(rr-.3290),.0007,.0003)+step(np.abs(rr-.3215),.0005,.0002))*3e-4+s*step(np.abs(rr-.3350),.0022,.0018)*(np.sin(a*300)>0)*1.6e-4
    c,r,m,h2=rubber_(d,'#262627',.70);worn=t*step(ax,.011,.004)*(1-g);c=mix(c,hexc('#47443f'),.45*worn);c=mix(c,hexc('#1b1a19'),np.clip(g*t,0,1)*.6);mud=step(d.vol(.02,81,oct=3)+.6*t,.7,2.)*.35;c=mix(c,hexc('#6a5d4c'),mud);tr=s*step(np.abs(rr-.3185),.0030,.0015)*(x<0);c=mix(c,hexc('#4a4846'),tr*.5);r=r-.2*tr
    return out(c,r,m,h+h2)
def rubber(d):c,r,m,h=rubber_(d);return out(c,r,m,h)
def leather(d):
    x,y,z=d.L.T;f=d.vol(.03,91,oct=3);c=np.broadcast_to(hexc('#5e3222'),(d.n,3))*(1+.17*f+.07*d.vol(.007,96,oct=2))[:,None]
    # Rubbed pale where one sits; dark with rain and polish at the skirt.
    top=step(d.N[:,1],.55,.98)*step(np.abs(np.abs(x)-.045),.045,.012);c=mix(c,hexc('#a5683d'),np.clip(top*(.55+.2*f),0,1));lip=d.edge(90,260);c=mix(c,hexc('#b57545'),lip*.7);c=mix(c,hexc('#2c1711'),step(1-d.ao,.35,.9)*.6)
    a,e=d.cells(.0021,21);crack=step(e,.07,.0)*step(d.vol(.018,92,oct=2),-.2,1.);cr2=step(np.abs(d.vol(.011,93,(1,1,.45),oct=2)),.055,.0)*step(d.vol(.04,94),-.4,.8);c=c*(1-.30*crack-.42*cr2)[:,None];h=(np.sqrt(np.clip(e,0,.6))*9e-5)-crack*2.2e-5-cr2*2.0e-4;h=h+d.vol(.012,95,oct=2)*1.9e-4
    under=step(d.N[:,1],-.05,-.4);c=mix(c,hexc('#5b4331'),under*.7);r=.42-.10*top-.08*lip+.10*crack+.35*under+.05*f;return out(c,r,0*r,h)
def black(d):c,r,m,h=enamel_(d,'#1f1f22','#3a3a3d','#6d655b',wear=.95,rough=.27,rust=1.,chip=.004);return out(c,r,m,h)
def chain(d):
    c,r,m,h=steel_(d,'#5d5347',.36,1.2);g=step(1-d.ao+.12*d.vol(.004,97),.15,.7);c=mix(c,hexc('#19140f'),g*.75);r=mix(r,np.full(d.n,.30),g*.8);e=d.edge(300,900);c=mix(c,hexc('#a59a8b'),e*.6);return out(c,r,m-.3*g,h)
def cable(d):f=d.vol(.01,98);c=np.broadcast_to(hexc('#1d1d1f'),(d.n,3))*(1+.08*f)[:,None];return out(c,.36+.05*f,0*f,d.M[:,1]*0)
def red(d):
    # Three-cornered prisms behind a skin of plastic: each cell half bright, half deep.
    a,e=d.cells(.0050,31);q=np.clip(e*2.2,0,1);c=mix(hexc('#4a0508'),hexc('#d2181c'),np.clip(.18+.75*q*(.5+.6*a),0,1));return out(c,np.full(d.n,.10),0*q,np.clip(e,0,.5)*5e-4)
def brass(d):f=d.vol(.004,99,oct=2);c=np.broadcast_to(hexc('#9a7c4a'),(d.n,3))*(1+.15*f)[:,None];return out(grime(c,d,.5),.36+.08*f,np.full(d.n,.9),0*f)
def bowl(d):f=d.vol(.01,100,oct=2);c=np.broadcast_to(hexc('#d9d6cc'),(d.n,3))*(1+.04*f)[:,None];return out(c,.16+.05*f,np.ones(d.n),2.6e-4*np.cos(d.L[:,0]*2*pi/.0052))
def zinc(d):
    c,r,m,h=zinc_(d);y=d.L[:,1];w=step(np.abs(y-.219),.010,.002)*step(d.vol(.012,55,oct=2),-.7,.6);c=mix(c,rusty(d,5),w*.8);r=r+.2*w;m=m*(1-.8*w);h=h+step(np.abs(y-.215),.007,.0)*d.vol(.003,56)*1.4e-4;return out(c,r,m,h)
def bolt(d):c,r,m,h=zinc_(d,.006,'#9aa09f',.2);p=step(1-d.ao+.25*d.vol(.006,57,oct=2),.35,.8);c=mix(c,rusty(d,6),p*.75);y=d.L[:,1];h=h+(y>.2235)*(d.C>40)*np.sin(y*2*pi/.00175)*1.3e-4;return out(c,r+.1*p,m*(1-.7*p),h)
def concrete(d):
    c,r,m,h=concrete_(d,'#8d877b',.38,.75);x,y,z=d.P.T
    for X in(-1.3,-.1,1.1):
        # Rust that has wept from under each plate.
        for a in(-.055,.055):s=step(np.abs(x-X-a+.006*d.vol(.05,58)),.022,.003)*step(y,.02,.19)*(np.abs(z)>.07)*np.clip(.55+.4*d.vol(.02,59,(1,.15,1),oct=2),0,1);c=mix(c,hexc('#7b4c2b'),s*.42)
    return out(c,r,m,h)
def leaf(d):x,y,z=d.L.T;f=d.vol(.01,101,oct=2);c=mix(hexc('#7a3d1c'),hexc('#b5702c'),np.clip(.5+.35*f,0,1));return out(c,.55+.1*f,0*f,d.vol(.004,102)*5e-5)
