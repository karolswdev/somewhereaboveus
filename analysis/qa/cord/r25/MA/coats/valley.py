from common import *
from PIL import ImageDraw
SHEETS=dict(stop=dict(size=2048,mats=['zinc','sign','case','paper','bolt'],norm=.5),bench=dict(size=2048,mats=['wood','green','coach'],norm=1.),
 glass=dict(material=dict(pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],metallicFactor=0,roughnessFactor=.16),alphaMode='BLEND',doubleSided=True),maps=dict(baseColorTexture=lambda:scratched()),q=90))
def scratched(n=512):
    r=np.random.default_rng(5);im=Image.new('L',(n,n),0);d=ImageDraw.Draw(im)
    for _ in range(90):x,y=r.random(2)*n;a=r.normal(.6,.7);l=r.random()**2*120+10;d.line([x,y,x+l*np.cos(a),y+l*np.sin(a)],int(40+90*r.random()),1)
    s=np.asarray(im)/255.;f=tile2(n,30,4)*.5+tile2(n,8,5)*.3;a=np.clip(.10+.05*f+.55*s,.05,.6);return np.asarray(np.dstack([np.full((n,n,3),.80),a])*255,np.uint8)
def bus(n=2000):
    """The side of a bus, nose to the left, on a 0.50 x 0.40 m plate at 4 dots a millimetre. Dark is 1."""
    im=Image.new('L',(n,int(n*.8)),0);d=ImageDraw.Draw(im);k=n/.5
    P=lambda q:[(x*k,y*k) for x,y in q];body=[(.066,.300),(.063,.290),(.066,.262),(.078,.200),(.084,.186),(.094,.180),(.425,.180),(.437,.184),(.443,.196),(.449,.290),(.447,.300)];d.polygon(P(body),255)
    d.polygon(P([(.076,.250),(.086,.199),(.108,.199),(.106,.250)]),0)
    for a,b in((.115,.150),(.163,.218),(.231,.290),(.303,.360),(.373,.428)):d.rounded_rectangle([a*k,.199*k,b*k,.238*k],.006*k,0)
    for x in(.150,.352):
        for r,v in((.0335,0),(.0265,255)):d.ellipse([(x-r)*k,(.298-r)*k,(x+r)*k,(.298+r)*k],v)
    return np.asarray(im,np.float32)/255
_bus=None
def sign(d):
    global _bus
    if _bus is None:_bus=bus()
    x,y,z=d.L.T;u=x-.070;v=2.70-y;n=_bus.shape[1];k=nd.map_coordinates(_bus,np.stack([v/.5*n,u/.5*n]),order=1,mode='constant');f=d.vol(.08,1,oct=3)
    c=np.broadcast_to(hexc('#dcd6c6'),(d.n,3))*(1+.03*f)[:,None];c=mix(c,hexc('#24557f') if 0 else hexc('#1f5490'),step(v,.1003,.0997)*.94);c=mix(c,hexc('#24262a'),k*.96)
    # Sun, road film, streaks.
    c=mix(c,hexc('#b9b2a0'),np.clip(.18+.16*f+.12*d.vol(.02,2,(1,.12,1),oct=2),0,.6)*.6)
    e=np.minimum(np.minimum(u,.5-u),np.minimum(v,.4-v));cx=np.clip(u,.018,.482);cy=np.clip(v,.018,.382);cor=np.hypot(u-cx,v-cy);e=np.minimum(e,.018-cor);bolts=np.minimum(np.hypot(u-.034,v-.042),np.hypot(u-.034,v-.358));corner=np.minimum(np.hypot(u-.5,v-.4),np.hypot(u-.5,v))
    q=d.vol(.012,3,oct=3)*.9+d.vol(.0035,4,oct=2)*.35;zone=2.1*step(e,.007,.0)+1.4*step(bolts,.030,.013)+1.5*step(corner,.055,.012)+.5*step(e,.022,.0)-.55*step(e,.02,.05);ch=step(q+zone-2.15,.0,.10);rim=step(q+zone-2.15,-.42,.02)*(1-ch)
    r=.16+.05*f;h=-ch*1.4e-4;c=mix(c,hexc('#5d6a72'),rim*.25);c=mix(c,hexc('#b07a3c'),step(q+zone-1.45,-.5,.7)*.45*(1-ch));c=mix(c,rusty(d,7)*(1+.2*d.vol(.0016,6)[:,None]),ch*.95);r=mix(r,.85+0*r,ch);h=h+ch*d.vol(.0014,8)*6e-5
    for by in(.042,.358):
        dx=u-.034+.004*d.vol(.03,9,(1,.3,1));s=step(np.abs(dx),.016,.002)*step(v-by,.0,.02)*step(v-by,.16,.02)*np.clip(.55+.4*d.vol(.007,10,(1,.07,1),oct=2),0,1);c=mix(c,hexc('#a5672a'),s*.62);r=r+.25*s
    c=mix(c,hexc('#3a342b'),step(1-d.ao,.4,.95)*.4);return out(c,r,0*r,h)
def zinc(d):
    c,r,m,h=zinc_(d);y=d.P[:,1];mud=step(y+.05*d.vol(.05,11,oct=2),.34,.0);c=mix(c,hexc('#5b5140'),mud*.6);r=r+.2*mud;m=m*(1-.7*mud);return out(c,r,m,h)
def bolt(d):
    c,r,m,h=zinc_(d,.005,'#8f9290',.2);p=step(1-d.ao+.35*d.vol(.006,12,oct=2),.10,.65);c=mix(c,rusty(d,8),p*.85);return out(c,r+.2*p,m*(1-.8*p),h)
def case(d):
    f=d.vol(.03,13,oct=3);br=d.vol(.0009,14,(1,.03,1) );c=np.broadcast_to(hexc('#a3a3a2'),(d.n,3))*(1+.05*f+.03*br)[:,None];ox=step(d.vol(.008,15,oct=3)+.6*(1-d.ao),.9,1.9)*.6;c=mix(c,hexc('#d0d1cd'),ox*.4);g=step(1-d.ao,.35,.9);c=mix(c,hexc('#33302b'),g*.6);return out(c,.42+.07*f+.25*ox,.85-.5*ox-.4*g,br*2e-6+f*1e-5)
def paper(d):
    x,y,z=d.L.T;f=d.vol(.05,16,oct=3);x=x-.03;y=y-1.42;c=np.broadcast_to(hexc('#d9c49c'),(d.n,3))*(1+.035*f)[:,None];e=np.minimum(.0905-np.abs(x),.158-np.abs(y));c=mix(c,hexc('#a5824f'),step(e+.008*f,.022,.0)*.5);cz=step(np.abs(d.vol(.016,25,oct=2)),.05,.0)*step(d.vol(.05,26),-.4,.8);c=mix(c,hexc('#9f7f50'),cz*.35);t=y+.150+.006*np.sin(x*31)+.010*f;c=mix(c,hexc('#b08a56'),step(t,.012,-.02)*.25)
    s=step(d.vol(.0022,17),2.3,2.7);c=mix(c,hexc('#8a6637'),s*.4);fold=0*y;c=c*(1-.12*fold)[:,None];return out(grime(c,d,.4),.9+0*f,0*f,-fold*2e-4+d.vol(.02,18,oct=2)*2e-4)
def wood(d):
    c,r,m,h=wood_(d,'#8b8071','#463c31','#b0a797');v=step(d.vol(.045,19,(.35,1,1),oct=3)+.5*(1-d.ao)-.6*d.edge(40,140),.55,1.5);c=mix(c,hexc('#59402a')*(.75+.25*np.clip(d.vol(.004,20,(.05,1,1)),-1,1))[:,None],v*.55);r=r-.28*v;e=d.edge(60,160);c=mix(c,hexc('#aaa294'),e*.35);c,r,h=lichen(d,c,r,h,-.35);return out(c,r,m,h)
def green(d):
    y=d.P[:,1];z=.9*step(y,.16,-.02)+.25;c,r,m,h=enamel(d,'#2c4a39','#57715f','#6e5a44',wear=1.15,rough=.36,zone=z,rust=1.6,chip=.007,thick=9e-5);return out(c,r,m,h)
def coach(d):c,r,m,h=zinc_(d,.004,'#a2a5a4',.15);return out(c,r-.08,m,h)
