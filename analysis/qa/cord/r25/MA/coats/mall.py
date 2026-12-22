from common import *
from canal import poly
SHEETS=dict(yellow=dict(size=2048,mats=['tub','sign','water'],norm=1.),rest=dict(size=2048,mats=['grey','zinc','rubber','ash','yarn'],norm=1.))
def yell(d,low,lip):
    x,y,z=d.P.T;f=d.vol(.09,801,oct=3);c=np.broadcast_to(hexc('#cf9b14'),(d.n,3))*(1+.045*f)[:,None];c=mix(c,hexc('#e2b844'),np.clip(.25+.3*step(d.N[:,1],.2,1)+.1*f,0,.6)*.5);s=np.clip(scratches(d,.42,1200,170,11,.09)*1.3,0,1);c=mix(c,hexc('#5b4a26'),s*.55*step(d.vol(.08,802),-1.,.6));e=d.edge(70,300)*step(d.vol(.010,803,oct=2),-.6,1.);c=mix(c,hexc('#6a5628'),e*.42)
    g=step(d.vol(.018,804,oct=4)*.75+low+.9*(1-d.ao),1.45,2.9);c=mix(c,hexc('#5d4d2a'),g*.50);gr=step(d.vol(.0022,805)+.5*low,2.35,2.8);c=mix(c,hexc('#3d3320'),gr*.5);cr=step(np.abs(d.vol(.022,806,oct=3)),.022,.0)*step(d.vol(.05,807),.2,1.2);c=mix(c,hexc('#54441f'),cr*.55)
    return out(c,.40+.05*f+.18*g+.12*s,0*f,d.vol(.0016,808)*1.4e-5-s*2.5e-5-cr*4e-5+f*3e-5)
def tub(d):
    y=d.P[:,1];ins=step(d.ao,.75,.45)*(y>.10)*(y<.48);o=yell(d,1.7*step(y,.20,.085)+.7*step(np.abs(y-.478),.022,.0)-.1,0);t=step(y+.006*d.vol(.03,809,oct=2),.415,.395)*ins+step(np.abs(y-.405),.012,.0)*ins;o['c']=mix(o['c'],hexc('#5f5740'),np.clip(t,0,1)*.55);return o
def sign(d):y=d.L[:,1];return yell(d,1.9*step(y,.10,.0)+.4*step(y,.56,.64),0)
def water(d):
    x,y,z=d.P.T;f=d.vol(.05,811,oct=3);c=np.broadcast_to(hexc('#5d584a'),(d.n,3))*(1+.10*f)[:,None];e=np.minimum(.235-np.abs(x),.165-np.abs(z));foam=step(d.vol(.045,812,(1,0,1),oct=3)+1.3*step(e,.035,.0),.75,1.0);a,r1=d.cells(.0062,81,by=d.P*[1,0,1]);b,r2=d.cells(.0026,82,by=d.P*[1,0,1]);big=(a>.55)
    q=np.where(big,np.sqrt(np.clip(r1*1.6,0,1)),np.sqrt(np.clip(r2*1.6,0,1)));c=mix(c,mix(hexc('#8f8a7c'),hexc('#d9d5c9'),np.clip(1-q*.8+.1*a,0,1)),foam*.85);h=foam*(1.2e-3+q*np.where(big,1.5e-3,6e-4));return out(c,.05+.28*foam,0*f,h+f*5e-5*(1-foam))
def grey(d):o=poly(d,'#5f6366','#8b8e8f','#3f3a32');o['h']=o['h']+d.vol(.0016,813)*2e-5;return o
def zinc(d):
    c,r,m,h=steel(d,'#96958f',.36,1.);w=step(d.vol(.007,814,oct=3)+.7*(1-d.ao),1.0,2.0)*.7;c=mix(c,hexc('#a9a79d'),w*.4);return out(c,r+.2*w,m-.5*w,h)
def rubber(d):c,r,m,h=rubber_(d,'#4b4945',.62) if 0 else rubber_(d,'#2f2e2c',.60);k=(d.P[:,1]<.09);c=np.where(k[:,None],c*1.55,c);return out(c,r,m,h)
def ash(d):
    c,r,m,h=wood_(d,'#bd935d','#86602f','#d9b682',1,.35,.0036,.5);y=d.P[:,1];hand=step(np.abs(y-1.45),.25,.05);c=mix(c,hexc('#8a673b'),hand*.35);wet=step(y,.72,.62);c=mix(c,hexc('#6d5333'),wet*.5);return out(c,r-.25-.12*hand,m,h*.5)
def yarn(d):
    # Four plies laid round each other, and the fibres in them.
    q=d.M;s=(q[:,1]/.0135+q[:,0]/.0092)%1;k=np.abs(np.sin(pi*s))**.7;fi=np.sin((q[:,1]/.0135+q[:,0]/.0092)*2*pi*5);f=d.vol(.03,821,oct=2);y=d.P[:,1];c=mix(hexc('#6b6152'),hexc('#bdb29c'),np.clip(.12+.75*k+.06*fi+.07*f+.10*np.sin(d.pid*2.3),0,1));w=step(y+.02*f,.50,.40);c=mix(c,c*.62,w);c=c*(.35+.65*step(d.ao,.10,.75))[:,None];return out(c,.95-.2*w,0*k,k*1.0e-3+fi*6e-5)
