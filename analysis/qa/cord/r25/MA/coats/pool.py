from common import *
SHEETS=dict(float=dict(size=2048,mats=['red','ivory'],qc=88),steel=dict(size=1024,mats=['cable','iron'],norm=1.))
def poly(d,base,rub,dark,specks):
    """Blown polythene, sun-bleached: chalky where it stands proud, crazed, scuffed on the tiles, its mould line running lengthwise."""
    x,y,z=d.L.T;X=x-np.round(x/.9)*.9;Y=y-np.round(y/3)*3;rr=np.hypot(X,z);k=(x/.9).round()
    f=d.vol(.035,1,oct=3);c=np.broadcast_to(hexc(base),(d.n,3))*(1+.05*f+.03*np.sin(k*2.4))[:,None]
    bleach=np.clip(.30+.30*np.sin(np.arctan2(z,X)+k*1.7)+.22*f,0,1)*step(d.ao,.35,.9);c=mix(c,hexc(rub),bleach*.22)
    hi=step(rr,.0552,.0576);c=mix(c,hexc(rub),np.clip(d.edge(60,330)*.55*step(d.vol(.006,2,oct=2),-1.2,.8),0,1));far=k%10>5.5;yy=np.abs((Y+.0295)%.0118-.0059);fg=far*(np.abs(Y)<.0295)*(rr>.05)*step(yy,.0017,.0006);groove=np.maximum(step(rr,.0572,.0556)*(np.abs(Y)<.030)*(~far),fg);c=mix(c,hexc(dark),groove*.50)
    a,e=d.cells(.0042,41);craze=step(e,.075,.0)*step(d.vol(.016,3,oct=2),-1.3,.6);c=mix(c,hexc(rub),craze*.26)
    s1=np.zeros(d.n)
    for i,(ax,t) in enumerate((((1,.07,.6),2.35),((.5,1.,.06),2.45),((.09,.6,1.),2.4))):s1=np.maximum(s1,step(d.vol(.0017,5+i,ax)+.45*d.vol(.03,9+i),t,t+.35))
    c=mix(c,hexc(rub)*.55+.45,s1*.55*hi);u=np.arctan2(z,X);seam=np.minimum(np.abs(np.sin(u))*rr,9);sm=step(seam,.00055,.0002);side=step(seam,.0016,.0006)
    gr=step(1-d.ao,.35,.95);c=mix(c,hexc(dark)*.55,gr*.55)
    sp=step(d.vol(.0019,20)+.25*d.vol(.02,21)+.5*groove,2.35-.35*specks,2.7-.3*specks);c=mix(c,hexc('#8a5a2a'),sp*.9*specks);c=mix(c,hexc(dark)*.8,sm*.4)
    wet=step(d.vol(.045,22,oct=2)-.9*step(rr,.03,.057)*0,.2,.9)*.95;c=c*(1-.18*wet)[:,None];r=.50+.10*bleach+.10*craze+.12*s1-.40*wet+.1*gr;h=d.vol(.0022,23)*4e-6+sm*1.1e-4-craze*1.5e-5-s1*2.2e-5+f*4e-5-fg*1.6e-3
    return out(c,r,0*r,h)
def red(d):return poly(d,'#9d2c2a','#cf7f70','#6d1d1e',.10)
def ivory(d):return poly(d,'#d6c6a4','#ece2ca','#94815f',1.)
def cable(d):
    # Steel strands seen through a clear jacket: what is laid in the picture is the lay of them.
    c,r,m,h=steel_(d,'#9aa0a2',.26,.5) if 0 else steel(d,'#9aa0a2',.26,.5);u=d.M;s=(u[:,1]/.0105+u[:,0]/.0098)%1;g=np.abs(s-.5)*2;c=c*(.55+.45*np.sqrt(np.clip(1-g*g,0,1)))[:,None];return out(c,.20+.05*g,m*.85,h+np.sqrt(np.clip(1-g*g,0,1))*7e-4)
def iron(d):
    c,r,m,h=steel(d,'#8f9190',.34,.8);b=step(d.vol(.010,31,oct=3),.4,1.8)*.5;c=mix(c,hexc('#6c6a64'),b);return rain(d,out(c,r+.12*b,m-.2*b,h),-.2,count=700,seed=14,rmax=.0022,h=.4)
