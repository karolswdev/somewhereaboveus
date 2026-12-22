from common import *
def kerb(d,wet=0.):
    c,r,m,h=concrete_(d,'#7f796f',.36+wet,.55,exposed=.85,holes=.35,speck=1.);nose=step(d.C,8,45);c=mix(c,hexc('#a49d90'),nose*.30);x,y,z=d.P.T;foot=step(y+.02*d.vol(.05,301,oct=2),.055,-.005);c=mix(c,hexc('#2e2a22'),foot*.55);r=r+.05*foot;return out(c,r,m,h)
def flag(d,wet=0.):
    c,r,m,h=concrete_(d,'#857f76',.32+wet,.30,grit=.7,exposed=.55,holes=.15,speck=1.);f=d.vol(.45,302,oct=2);c=c*(1+.09*np.sin(d.pid*2.7)+.05*f)[:,None];g=step(1-d.ao,.25,.85);c=mix(c,hexc('#3a352b'),g*.55)
    gum=step(d.vol(.013,303),2.45,2.6)*(d.N[:,1]>.9);c=mix(c,hexc('#4a4640'),gum*.6);h=h+gum*3e-4;return out(c,r,m,h)
def soil(d):
    a,e=d.cells(.011,61);b,e2=d.cells(.0045,62);f=d.vol(.05,304,oct=3);c=mix(hexc('#3a2f25'),hexc('#6b5c49'),np.clip(.30+.35*(b-.5)+.18*f,0,1));st=(a>.62)*step(e,.04,.16);c=mix(c,np.stack([.45+.22*a,.42+.20*a,.38+.18*a],1),st*.75);ms=step(d.vol(.03,305,oct=3)+.9*d.N[:,1],.6,1.4);c=mix(c,mix(hexc('#3c4622'),hexc('#77853a'),np.clip(.5+.4*d.vol(.003,306),0,1)),ms*.85)
    return out(grime(c,d,.4),.95+0*f,0*f,st*np.sqrt(np.clip(e,0,.5))*4e-3+(b-.5)*1.2e-3*step(e2,0,.2)+ms*8e-4*d.vol(.0025,307))
def grass(d):y=d.M[:,1];t=np.clip(y/np.maximum(y.max(),1e-4),0,1);c=mix(hexc('#4a5a26'),hexc('#93a548'),np.clip(t+.25*np.sin(d.pid*1.9),0,1));dry=(np.sin(d.pid*7.3)>.72);c=np.where(dry[:,None],hexc('#a08f57')*(.8+.3*t)[:,None],c);return out(c,.62+0*y,0*y,0*y)
def moss(d):f=d.vol(.0022,308,oct=2);c=mix(hexc('#33401c'),hexc('#7f8f3c'),np.clip(.45+.3*f+.3*step(d.N[:,1],.2,1),0,1));return out(c,.96+0*f,0*f,f*5e-4)
def leaf(d):f=d.vol(.012,309,oct=3);k=np.sin(d.pid*3.1)*.5+.5;c=mix(hexc('#5f2f17'),hexc('#b06a2c'),np.clip(.35*k+.3+.3*f,0,1));sp=step(d.vol(.003,310),1.5,2.);c=mix(c,hexc('#2f1a10'),sp*.7);return out(c,.58+.08*f,0*f,d.vol(.005,311)*8e-5)
