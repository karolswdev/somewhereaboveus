from streets import *
SHEETS=dict(road=dict(size=2048,mats=['road','iron','pit','leaf'],qn=76,qo=86),stone=dict(size=2048,mats=['kerb','flag','soil','moss','grass'],qn=76,qo=86),bin=dict(size=2048,mats=['tub','lid','rubber','axle','label'],norm=1.))
_k,_f=kerb,flag
def kerb(d):o=_k(d,.26);o['r']=o['r']*.72;return o
def flag(d):
    o=_f(d,.26);w=step(d.vol(.17,501,oct=3)+.3*d.vol(.03,502),-.4,.9)*(d.N[:,1]>.8);o['r']=(o['r']*.75)*(1-w)+.09*w;o['c']=o['c']*(1-.30*w)[:,None];o['h']=o['h']*(1-.8*w);return o
def road(d):
    x,y,z=d.P.T;a,e=d.cells(.0105,71);b,e2=d.cells(.0052,72);f=d.vol(.16,503,oct=3);st=step(e,.03,.14)*(a>.30);c=np.broadcast_to(hexc('#333237'),(d.n,3))*(1+.10*f)[:,None]
    tone=np.stack([.17+.30*a**2.2,.165+.28*a**2.2,.165+.25*a**2.2],1);c=mix(c,tone,st*.8);tan=(a>.90)*st;c=mix(c,hexc('#8a7560'),tan*.65);h=st*np.sqrt(np.clip(e,0,.5))*3.0e-3+(b-.5)*1.0e-3*step(e2,0,.15)+f*4e-4;r=.62-.18*st
    # Two yellow lines, laid hot over the stones and worn off the tops of them; none where the gully is.
    u=d.vol(.05,504,(1,1,1),oct=2);gap=step(np.abs(x-.55),.230,.236);yl=np.zeros(d.n)
    for c0 in(.47,.57):yl=np.maximum(yl,step(np.abs(z-c0-.0015*u),.0262,.0240))
    hold=1-step(d.vol(.018,505,oct=3)+.75*st*step(e,.1,.3)+.55*d.vol(.35,506),.75,1.35);yl=yl*gap*hold;yc=mix(hexc('#b98a2c'),hexc('#8a6a2c'),np.clip(.35+.3*d.vol(.03,507,oct=2),0,1));c=mix(c,yc,yl*.95);h=h*(1-.45*yl)+yl*9e-4;r=mix(r,.48+0*r,yl)
    # Water lying along the kerb: flat, black, and a mirror.
    lv=y+h*.8+.0010*d.vol(.10,508,oct=2);w=step(lv,.0122,.0098)*step(z,.40,.30)*(np.abs(x)<2.30);damp=.55+.25*d.vol(.12,509,oct=3)
    r=r*(1-.35*np.clip(damp,0,1));c=c*(1-.20*np.clip(damp,0,1))[:,None];c=mix(c,hexc('#15140f'),w*.62);r=mix(r,.045+0*r,w);h=mix(h,h*.06,w)
    gr=step(z,.17,.06)*step(d.vol(.02,510,oct=3),-.3,.9)*(1-w);c=mix(c,hexc('#4a3d2c'),gr*.6);sl=step(y,-.012,-.05);c=mix(c,hexc('#3b3a30'),sl*.6);return out(c,r,0*r,h)
def iron(d):
    f=d.vol(.012,511,oct=3);c=mix(hexc('#2d2523'),hexc('#6d412a'),np.clip(.42+.32*f,0,1));p=step(d.N[:,1],.7,.95)*step(d.vol(.03,512,oct=2),-1.,.6);c=mix(c,hexc('#57504a'),np.clip(p*.55+.3*d.edge(80,250),0,1));c=mix(c,hexc('#17110d'),step(1-d.ao,.3,.9)*.6);w=step(d.vol(.03,513,oct=2),-.2,.9);return out(c,np.clip(.62-.18*p-.30*w+.05*f,.12,1),.35*p,d.vol(.0025,514,oct=2)*8e-5+f*8e-5)
def pit(d):f=d.vol(.02,515,oct=2);return out(np.broadcast_to(hexc('#0b0a08'),(d.n,3))*(1+.2*f)[:,None],.5+0*f,0*f,0*f)
def poly(d,base,fade,dirt):
    """Moulded polythene that has stood out for years: chalked on top, scuffed at the foot, rained on."""
    x,y,z=d.L.T;f=d.vol(.07,521,oct=3);c=np.broadcast_to(hexc(base),(d.n,3))*(1+.05*f)[:,None];up=step(d.N[:,1],.1,.9);c=mix(c,hexc(fade),np.clip(.22+.25*up+.12*f,0,.7)*.6);s1=np.clip(scratches(d)*1.3,0,1)*step(d.ao,.4,.8)
    c=mix(c,hexc(fade)*.6+.32,np.clip(s1*(.55+.6*step(y,.50,.08)),0,1));e=d.edge(70,300);c=mix(c,hexc(fade)*.8+.12,e*.35);mud=step(d.vol(.02,529,oct=3)+2.6*step(y,.20,.0)+.7*(1-d.ao),1.7,3.0);c=mix(c,hexc(dirt),mud*.55);run=step(d.vol(.009,530,(1,.05,1),oct=2),.9,2.1)*(1-up);c=mix(c,hexc(dirt),run*.20)
    return out(c,.40+.06*f+.10*up+.14*s1+.22*mud,0*f,d.vol(.0014,531)*1.3e-5-s1*2e-5+f*2e-5)
def tub(d):return rain(d,poly(d,'#33373b','#5b6064','#5d5648'),-.1,dark=-.25,count=1100,rmax=.0036,h=.24,seed=41)
def lid(d):return rain(d,poly(d,'#36598a','#7f9cc0','#4a4638'),.5,count=1700,rmax=.0048,h=.38,seed=42)
def rubber(d):
    x,y,z=d.L.T;q=np.hypot(y-.1,z+.238);a=np.arctan2(y-.1,z+.238);X=np.abs(x)-.216;t=step(q,.0945,.0970);g=np.maximum(step(np.abs(((a*20/pi)%1)-.5),.10,.05)*(np.abs(X)>.004),step(np.abs(np.abs(X)-.004),.0014,.0006));c,r,m,h=rubber_(d,'#1f1f20',.6);h=h-t*g*2.4e-3;c=c*(1-.4*t*g)[:,None];s=(q<.095)*(q>.072)*step(np.abs(q-.083),.0010,.0004);return out(c,r,m,h+s*3e-4)
def axle(d):c,r,m,h=steel(d,'#9a968e',.35,1.3);p=step(d.vol(.010,532,(.6,1,1),oct=3),.2,1.4);c=mix(c,rusty(d,9),p*.8);return out(c,r+.2*p,m-.7*p,h)
def label(d):
    f=d.vol(.02,533,oct=3);x,y=d.L[:,0]-.075,d.L[:,1]-.735;e=np.minimum(.066-np.abs(x),.042-np.abs(y));c=np.broadcast_to(hexc('#c9c3b4'),(d.n,3))*(1+.05*f)[:,None];t=step(e+.004*f,.012,.0);c=mix(c,hexc('#8d7a55'),t*.65);s=step(d.vol(.0045,534,oct=2),1.4,1.9);c=mix(c,hexc('#75695a'),s*.5);return out(c,.62+0*f,0*f,f*4e-5)
