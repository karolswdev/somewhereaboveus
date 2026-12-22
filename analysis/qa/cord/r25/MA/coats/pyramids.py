from common import *
SHEETS=dict(cloth=dict(size=2048,mats=['nylon'],qn=80),inner=dict(size=2048,mats=['lining','sheet','bed'],norm=.5),gear=dict(size=1024,mats=['pole','rope','wood','peg','elastic','zip','tape','yellow','black','bowl'],norm=1.),
 lens=dict(material=dict(pbrMetallicRoughness=dict(baseColorFactor=[1,.93,.78,1],metallicFactor=0,roughnessFactor=.3),emissiveFactor=[1.,.80,.50],extensions=dict(KHR_materials_emissive_strength=dict(emissiveStrength=2.5)))))
# The torch really lights what is before it: a warm spot out of its lens, across the sill.
import numpy as _n
_a=-1.13;_d=_n.array([_n.sin(_a),0,_n.cos(_a)]);_p=_n.array([.30,.034,1.47])+_d*.185
def _q(d):
    # A punctual light looks along its own -z.
    f=_n.array([0,0,-1.]);d=d/_n.linalg.norm(d);c=_n.cross(f,d);q=_n.r_[c,1+f@d];return (q/_n.linalg.norm(q)).tolist()
LIGHTS=[dict(type='spot',color=[1.,.74,.42],intensity=5.,range=2.6,spot=dict(innerConeAngle=.18,outerConeAngle=.62))]
NODES=[dict(name='beam',translation=_p.tolist(),rotation=_q(_d+_n.array([0,.10,-.32])),extensions=dict(KHR_lights_punctual=dict(light=0)))]
W,L,H=.70,1.05,1.05;PEG=(-1.05,-.35,.35,1.05)
def weave(d,k=1.):
    q=d.M/.00115;return (np.abs(np.sin(pi*q[:,0]))+np.abs(np.sin(pi*q[:,1])))*.5*k
def stitches(d,dist,along,row):
    """A row of thread at `row` metres from an edge: bright dashes in a little ditch."""
    on=step(np.abs(dist-row),.0016,.0007);da=step(np.abs((along/.0052)%1-.5),.36,.24);return on*da,on
def cloth_(d,base,fade,dark):
    x,y,z=d.L.T;f=d.vol(.12,701,oct=4);c=np.broadcast_to(hexc(base),(d.n,3))*(1+.040*f)[:,None];up=step(d.N[:,1],.2,.9);c=mix(c,hexc(fade),np.clip(.28*up+.05*f,0,.5));wv=weave(d);c=c*(1+.045*d.vol(.0019,702)+.03*d.vol(.0045,708,oct=2))[:,None]
    # Old fold lines from the bag, and fine creasing between them.
    cr=np.abs(d.vol(.045,703,oct=3));fine=step(cr,.05,.0)*step(d.vol(.12,704),-.5,.9);fold=np.zeros(d.n)
    for p,q in((z,.42),(y,.33)):fold=np.maximum(fold,step(np.abs((p/q+.35)%1-.5)*q,.0035,.0006)*np.clip(.6+.5*d.vol(.07,705),0,1))
    c=mix(c,hexc(fade),np.clip(fine*.30+fold*.35,0,1));h=f*3e-4+d.vol(.0021,709)*2.5e-5+fine*2.4e-4+fold*3.5e-4+d.vol(.02,706,oct=3)*2.0e-4
    g=step(1-d.ao,.35,.95);c=mix(c,hexc(dark),g*.45);r=.56+.06*f+.05*fine;return c,r,h,f
def seams(d,c,h,thread):
    x,y,z=d.L.T;ax=np.abs(x);out_=np.zeros(d.n);row=np.zeros(d.n);wall=np.abs(d.N[:,2])<.5
    sl=np.hypot(W,H);foot=(W-ax)*H/sl*0+y/H*sl       # up the slope from the hem
    for r in(.024,.031):a,b=stitches(d,foot,np.where(wall,z,x),r);out_=np.maximum(out_,a);row=np.maximum(row,b)
    end=np.abs(ax*H+(y-H)*W)/sl                      # in the ends: from the sloping edge
    for r in(.014,.022):a,b=stitches(d,end,y,r);k=~wall;out_=np.maximum(out_,a*k);row=np.maximum(row,b*k)
    for r in(.012,.019):a,b=stitches(d,L-np.abs(z),y,r);out_=np.maximum(out_,a*wall);row=np.maximum(row,b*wall)
    rt=(H-y-.085*(1-(z/L)**2))/H*sl
    for r in(.014,.022):a,b=stitches(d,rt,z,r);out_=np.maximum(out_,a*wall);row=np.maximum(row,b*wall)
    patch=np.zeros(d.n)
    for p in PEG:
        # A kite of double cloth where each loop is let in; and one at each peak.
        u=np.where(wall,np.abs(z-p),(W-ax)*.8 if abs(p)>1 else 9.);v=foot-.012;e=np.minimum(v+.004,(.105-v)*.42-u*.92);k=(e>0)*1.;patch=np.maximum(patch,k);a,b=stitches(d,np.where(k,e,9),v,.0055);out_=np.maximum(out_,a);row=np.maximum(row,b)
    q=np.where(wall,L-np.abs(z),ax);v=H-.0-y;e=np.minimum(.085-v*.9,.9);e=np.minimum(e,.075-q);k=(v<.11)*(e>0);patch=np.maximum(patch,k);a,b=stitches(d,np.where(k,e,9),q,.006);out_=np.maximum(out_,a);row=np.maximum(row,b)
    hem=(foot<.034)*1.;c=c*(1-.10*np.maximum(patch,hem*.8))[:,None];c=c*(1-.25*row*(1-out_))[:,None];c=mix(c,hexc(thread),out_*.85);return c,h+np.maximum(patch,hem)*5e-4-row*3.5e-4+out_*3.5e-4
def nylon(d):
    c,r,h,f=cloth_(d,'#b04c22','#cf7a48','#4a1d0d');y=d.L[:,1];mud=step(d.vol(.03,707,oct=3)+2.0*step(y,.16,.0),1.7,3.0);c,h=seams(d,c,h,'#d9ad82');c=mix(c,hexc('#5c4632'),mud*.45);return out(c,r+.15*mud,0*r,h)
def lining(d):c,r,h,f=cloth_(d,'#53321f','#744a30','#1b0f08');c,h=seams(d,c,h,'#a07a55');return out(c,r-.08,0*r,h*.8)
def sheet(d):
    f=d.vol(.08,711,oct=4);c=np.broadcast_to(hexc('#46322a'),(d.n,3))*(1+.12*f)[:,None];cr=step(np.abs(d.vol(.03,712,oct=3)),.05,.0);c=mix(c,hexc('#7b6152'),cr*.45);m=step(d.vol(.025,713,oct=3),.7,2.);c=mix(c,hexc('#6b5a44'),m*.4);c=mix(c,hexc('#150d0a'),step(1-d.ao,.35,.95)*.5);return out(c*.86,.72+.07*f+.10*m,0*f,cr*2.5e-4+f*4e-4)
def bed(d):
    f=d.vol(.10,721,oct=3);c=np.broadcast_to(hexc('#5b6876'),(d.n,3))*(1+.07*f)[:,None];wv=weave(d);c=c*(1+.04*d.vol(.0018,724))[:,None];x=d.L[:,0]+.02;v=step(np.abs((x/.55*4+.5)%1-.5),.10,.0);c=c*(1-.16*v)[:,None];c=mix(c,hexc('#8494a6'),step(d.vol(.02,722,oct=3),.6,2.)*.35);c=mix(c,hexc('#141a22'),step(1-d.ao,.3,.95)*.5);pk=np.abs(d.vol(.018,723,(1,1,.35),oct=2));return out(c,.66+.05*f,0*f,pk*4e-4*(.3+v)+f*2e-4)
def pole(d):
    c,r,m,h=steel(d,'#b0b1b0',.34,.6);p=step(d.vol(.006,731,oct=2),1.4,2.2);c=mix(c,hexc('#7c7a74'),p*.6);return out(c,r+.2*p,m-.3*p,h)
def rope(d):q=d.M;s=(q[:,1]/.0060+q[:,0]/.0188)%1;t=(q[:,1]/.0060-q[:,0]/.0188)%1;k=np.sin(pi*s)*np.sin(pi*t);f=d.vol(.02,732,oct=2);c=mix(hexc('#8f8069'),hexc('#d9cdb4'),np.clip(.35+.6*np.abs(k)+.1*f,0,1));return out(grime(c,d,.4),.9+0*k,0*k,np.abs(k)*7e-4)
def wood(d):c,r,m,h=wood_(d,'#b88a5c','#7a5230','#d6b184',1,.25,.0021,.2);return out(c,r-.30,m,h*.4)
def peg(d):c,r,m,h=steel(d,'#9a9c9b',.32,.9);y=d.P[:,1];s=step(y,.025,-.005);c=mix(c,hexc('#4d3c2b'),s*.7);return out(c,r+.4*s,m-.7*s,h)
def elastic(d):q=d.M;k=np.sin(q[:,1]/.0022*pi+np.sin(q[:,0]/.0050*2*pi));return out(np.broadcast_to(hexc('#1d1e22'),(d.n,3))*(1+.25*k)[:,None],.8+0*k,0*k,k*1.5e-4)
def zip(d):
    tape=(np.abs(d.N[:,2])>.5)*(d.M[:,1]<0)*0;f=d.vol(.006,741,oct=2);c,r,m,h=steel(d,'#b4b3ae',.34,.9);return out(c,r+.04*f,m*.9,h)
def tape(d):q=d.M;k=np.sin(q[:,1]/.0011*pi)*np.sin(q[:,0]/.0011*pi);return out(grime(np.broadcast_to(hexc('#b89c74'),(d.n,3))*(1+.12*k)[:,None],d,.5),.85+0*k,0*k,k*6e-5)
def yellow(d):
    x,y,z=d.L.T;c,r,m,h=enamel(d,'#c99a1c','#dbb654','#8f7430',wear=.7,rough=.34,rust=0,chip=.004,thick=2e-5);s=np.clip(scratches(d,.12,900,70,5,.04),0,1);c=mix(c,hexc('#7a5c1c'),s*.55);g=step(d.vol(.01,742,oct=3)+.6*(1-d.ao),1.0,2.2);c=mix(c,hexc('#4c3b1c'),g*.55);return out(c,r+.2*g+.1*s,0*r,h-s*2e-5)
def black(d):c,r,m,h=rubber_(d,'#202022',.44);return out(c,r,m,h)
def bowl(d):x,y,z=d.L.T;return out(np.broadcast_to(np.array([1.,.92,.72]),(d.n,3)),np.full(d.n,.14),np.ones(d.n)*.6,2e-4*np.cos(np.arctan2(x,y)*40))
