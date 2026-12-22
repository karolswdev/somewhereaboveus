# A two-man ridge tent (builder: src/cord/leaks/three.ts, pyramids): its door to +z, the left half of it rolled back and tied, the right half
# zipped down; pegged out all round; an airbed in it, and the torch somebody put down to work the zip, still on.
from forge import *
SHEETS=dict(cloth=dict(size=2048,mats=['nylon']),inner=dict(size=2048,mats=['lining','sheet','bed']),gear=dict(size=1024,mats=['pole','rope','wood','peg','elastic','zip','tape','yellow','black','bowl']),lens=dict(size=64,mats=['lens'],plain=True))
REACH=.45;GROUND=0.;SAMPLES=300
S=(-1,1);L,W,H=1.05,.70,1.05;PEG=(-1.05,-.35,.35,1.05)
def ridge(z):return H-.085*(1-(z/L)**2)
def pull(P,A,to,amp,n,reach,ph=0.):
    """Creases that run out from a point where the cloth is held, fading as they go; along the cloth's own face."""
    q=P-A;r=np.linalg.norm(q,axis=-1);t=np.asarray(to,float)-A;t=t/np.linalg.norm(t);return q,r,t
def creases(uv,anchors):
    """How far the cloth stands off its own plane: each anchor (u,v, direction, amplitude, how many, reach) in metres on the panel."""
    h=0
    for u,v,a,amp,n,reach,ph in anchors:
        x,y=uv[...,0]-u,uv[...,1]-v;r=np.hypot(x,y);th=np.arctan2(y,x)-a;th=(th+pi)%(2*pi)-pi;h=h+amp*np.cos(n*th+ph+.7*np.sin(r*9+ph))*np.exp(-r/reach)*(1-np.exp(-(r/.05)**2))*np.exp(-(th/1.25)**4)
    return h
def pair(G,out,mat='nylon',back='lining',gap=.0065,dens=1.,inner=.7):
    """Two skins of one cloth, the proofed side in."""
    a=facing(tidy(cloth(mat,G,sharp=80,dens=dens)),out);du=np.gradient(G,axis=0);dv=np.gradient(G,axis=1);N=np.cross(du,dv);N/=np.linalg.norm(N,axis=2)[...,None]+1e-12;c=G.reshape(-1,3).mean(0);o,s=(out if isinstance(out,tuple) and len(out)==2 and not np.isscalar(out[0]) else (out,1));k=np.sign((N*(np.asarray(o,float)-G)).sum()*s)
    i,j=[np.unique(np.r_[0:n:2,n-1]) for n in G.shape[:2]];b=tidy(cloth(back,(G-N*k*gap)[i][:,j],sharp=80,dens=dens*inner));b=facing(b,(np.asarray(o,float),-s));return Heap([a,b])
def side(s):
    nz,nv=85,34;z=np.linspace(-L,L,nz);v=np.linspace(0,1,nv)**.92;Z,V_=np.meshgrid(z,v,indexing='ij');top=ridge(Z)
    # The hem hangs in shallow arches between its pegs.
    d=np.min([np.abs(Z-p) for p in PEG],0);arch=np.clip(d/.35,0,1);sc=np.sin(arch*pi/2)**1.3;hy=.022+.030*sc;hx=W-.022*sc
    X=hx*(1-V_)+.0*V_;Y=hy*(1-V_)+top*V_;slant=np.hypot(hx,top-hy);uv=np.stack([Z,V_*slant],-1)
    belly=-.034*np.sin(pi*V_)**1.1*(1-.45*(Z/L)**2);an=[(p,0,pi/2,.0150,7,.28,p*3) for p in PEG]+[(-L,1.20,-.62,.0250,8,.80,1.),(L,1.20,pi+.62,.0250,8,.80,2.)]
    h=belly+creases(uv,an)*np.clip(np.minimum(V_*9,1),0,1)*np.clip((1-V_)*9,0,1)*np.clip((L-np.abs(Z))*12,0.15,1)+.0045*np.sin(Z*8.3+V_*6+1)*np.sin(V_*pi)+.0024*np.sin(Z*17+V_*9)*np.sin(V_*pi)+.0014*np.sin(Z*41-V_*23)*np.sin(V_*pi)
    n=V(H,W,0)/np.hypot(H,W);G=np.stack([s*(X+n[0]*h),Y+n[1]*h,Z],-1);return pair(G,(np.array([0,.3,0.]),-1))
def gable(z,x0,x1,sg,nu=30,nv=34,seed=0.,open_=False):
    """A wall at one end between two of its uprights, x0 to x1 at the foot, both run to the peak."""
    u=np.linspace(0,1,nu);v=np.linspace(0,1,nv)**.94;U,V_=np.meshgrid(u,v,indexing='ij');pk=.012 if x0*x1==0 or x0>0 else 0;a=x0*(1-V_)+np.sign(x0)*.0*V_+(pk*np.sign(x1))*(x0>=0)*V_;b=x1*(1-V_)+(.016 if x1>0 else -.016)*V_;X=a+(b-a)*U;hy=.020+.016*np.sin(pi*U);Y=hy*(1-V_)+(H-.004)*V_
    uv=np.stack([X,Y],-1);an=[(x1,0,pi/2+.6*np.sign(x1),.0100,6,.32,seed),(0,H,-pi/2,.0120,9,.50,seed+1)]+([(x0,0,pi/2-.6,.0070,6,.30,seed+2)] if x0<0 else [(x0,0,pi/2-.5,.0040,5,.25,seed+3)])
    h=creases(uv,an)*np.clip((1-V_)*8,0,1)*np.clip(V_*10,0.2,1)*np.clip(U*7,.12,1)*np.clip((1-U)*9,.1,1)-.016*np.sin(pi*V_)*np.sin(pi*U)+.0018*np.sin(X*31+Y*13)*np.sin(pi*U);return np.stack([X,Y,z+sg*h],-1)
def tent():
    A=Heap()
    for s in S:A.add(side(s))
    A.add(pair(gable(-L,-W,W,-1,46,34,.5),(np.array([0,.4,0.]),-1)));door=gable(L,.014,W,1,30,38,2.);A.add(pair(door,(np.array([0,.4,0.]),-1)))
    # Bound seams: the ridge, the four slopes at the ends, and the hems.
    zz=np.linspace(-L,L,40);A.add(tube('nylon',np.c_[0*zz,ridge(zz)+.002,zz],.0058,8,step=None))
    for s in S:
        for z in S:A.add(tube('nylon',[(s*(W+.001),.022,z*(L+.001)),(s*W*.5,.022+(H-.022)*.5,z*(L+.002)),(s*.004,H,z*(L+.001))],.0042,7,smooth_=16))
        z=np.linspace(-L,L,61);d=np.min([np.abs(z-p) for p in PEG],0);sc=np.sin(np.clip(d/.35,0,1)*pi/2)**1.3;A.add(tube('nylon',np.c_[s*(W-.022*sc),.022+.030*sc,z],.0032,6,step=None))
    # The zip: a tape down the door's own edge, its teeth, the slider parked at the top.
    e=door[0];t=np.linspace(0,1,36);ln=np.stack([np.interp(t,np.linspace(0,1,len(e)),e[:,k]) for k in range(3)],1);n=len(ln);tp=np.stack([np.c_[ln[:,0]+dx,ln[:,1],ln[:,2]+.0030+dz] for dx,dz in((-.013,-.001),(-.006,.0008),(.006,.0012),(.014,.0004))],0);A.add(facing(cloth('tape',tp),(np.array([0,.5,9.]),1)))
    L_=np.linalg.norm(ln[-1]-ln[0]);k=int(L_*.93/.0072);tooth=None
    for i in range(k):
        q=ln[0]+(ln[-1]-ln[0])*(i+.5)/k*.93;q=V(*[np.interp((i+.5)/k*.93,t,ln[:,j]) for j in range(3)]);p=plate('zip',rect(.0075,.0036),.0026,back=False);p.move(q[0]-.0125,q[1],q[2]+.0062)
        if tooth is None:tooth=p
        else:p.src=tooth
        A.add(p)
    q=V(*[np.interp(.945,t,ln[:,j]) for j in range(3)])+V(-.011,0,.007);A.add(rbox('zip',(.015,.026,.009),.003,2,at=q));pl=plate('zip',rnd([(-.006,0),(.006,0),(.0085,-.036),(-.0085,-.036)],.004,3),.0018,holes=[rnd([(-.0035,-.017),(.0035,-.017),(.0048,-.031),(-.0048,-.031)],.002,2)],bev=.0005,seg=1);A.add(pl.turn('x',-.12).move(*(q+V(0,-.010,.0062))))
    # The other half, gathered back along its own seam: the cloth in deep pleats, pinched at the tie, spilling open under it.
    nt,ns=44,41;T=np.linspace(0,1,nt);sg=np.linspace(0,1,ns);wd=pchip([0,.12,.30,.47,.50,.53,.66,.85,1],[.006,.030,.050,.034,.030,.034,.085,.150,.185]);am=pchip([0,.15,.35,.47,.50,.53,.70,1],[.002,.012,.017,.012,.010,.013,.022,.026])
    seam=lambda t:V(-(.004+(W-.004)*t),H-(H-.030)*t,L+.012);inn=unit(V(H,-W*.0,0))*1.
    def flap(a0,a1,off,ph,w0=1.,dy=0.):
        G=np.zeros((nt,ns,3))
        for i,t in enumerate(T):
            c=seam(t);w=wd(t)*w0;A_=am(t);d=unit(V(.86,.50*(1-t)-.10*t,0));x=a0+(a1-a0)*sg;xx=x+.075*np.sin(6.1*x+ph*3+2.1*t)+.03*np.sin(14*x-3*t);pl=A_*((.75+.45*np.sin(4.3*x+ph))*np.sin(2*pi*3.1*xx+ph+.8*t)+.30*np.sin(2*pi*7.3*xx+ph*2+t));G[i]=c+d*(x*w)[:,None]+np.c_[A_*.45*np.cos(2*pi*3.6*x+ph),0*x+(-.030*x*smooth(t,.6,1)),off+pl+A_]+V(0,dy*smooth(t,.8,1)*1.,0);G[i,:,1]=np.maximum(G[i,:,1],.014)
        return G
    F=flap(-.10,.80,.004,.4);A.add(pair(F,(np.array([-.35,.5,9.]),1),gap=.003));F2=flap(.42,1.18,-.012,2.1,1.06,-.02);A.add(pair(F2,(np.array([-.35,.5,9.]),1),mat='lining',back='nylon',gap=.003))
    c=seam(.5)+unit(V(.86,.25,0))*.011;ax=unit(seam(.52)-seam(.48));R=np.stack([unit(np.cross(ax,V(0,0,1))),ax,V(0,0,1)],1);a=np.arange(28)/28*2*pi;ring=np.c_[.030*np.cos(a),0*a+.004*np.sin(a*2),.028*np.sin(a)]@R.T+c+V(0,0,.010);A.add(sweep('nylon',ring,rect(.0022,.020,.0008,1),closed=True,up=ax,step=None,sharp=50));kn=c+V(.026,-.004,.036);A.add(rbox('nylon',(.022,.019,.014),.006,2,at=kn).turn('z',-.4,kn))
    for p in([(0,0,0),(.020,-.012,.010),(.036,-.032,.006),(.047,-.056,-.002)],[(0,0,0),(.004,-.030,.012),(.006,-.075,.010),(.012,-.122,.004)]):A.add(sweep('nylon',spline([kn+V(*q) for q in p],12),rect(.0020,.019,.0006,1),up=(.35,.2,1),step=None,sharp=50).bend(lambda v:v) if 0 else sweep('nylon',spline([kn+V(*q) for q in p],12),rect(.019,.0020,.0006,1),up=(0,.15,1),step=None,sharp=50))
    # Groundsheet: a shallow tray with its edges turned up.
    x=np.r_[-W+.006,-W+.010,-W+.022,np.linspace(-W+.10,W-.10,15),W-.022,W-.010,W-.006];z=np.r_[-L+.012,-L+.016,-L+.03,np.linspace(-L+.12,L-.12,19),L-.030,L-.008,L-.004];Xg,Zg=np.meshgrid(x,z,indexing='ij');e=np.minimum(W-.006-np.abs(Xg),np.where(Zg>0,L-.004-Zg,Zg+L-.012));y=.010+.052*np.clip(1-e/.016,0,1)+.0030*np.sin(Xg*19+Zg*7)*np.sin(Zg*13)*(e>.02)+.006*np.sin(Xg*23+1)*np.clip(1-e/.016,0,1);A.add(facing(cloth('sheet',np.stack([Xg,y,Zg],-1),sharp=75),(np.array([0,9.,0]),1)))
    fx=np.linspace(-W+.004,W-.004,50);A.add(facing(cloth('sheet',np.array([[(a,h_,L+.0035+.0035*np.sin(a*27+h_*50)+.002*np.sin(a*61)) for h_ in np.array([-.25,.25,.6,.95,1.])*(.020+.034*smooth(-a,-.03,.06)+.004*np.sin(a*23+1))] for a in fx]),sharp=75),(np.array([0,.03,9.]),1)))
    for s in S:
        zz=np.linspace(-L,L,50);A.add(facing(cloth('sheet',np.array([[(s*(W-.010+.003*np.sin(b*21)),h_,b) for h_ in(-.012,.020,.058)] for b in zz])),(np.array([s*9.,.03,0]),1)))
    return A
def airbed():
    nx,nz=65,30;w,l=1.10,1.80;x=np.linspace(-1,1,nx);z=np.sin(np.linspace(-pi/2,pi/2,nz));X,Z=np.meshgrid(x,z,indexing='ij');end=np.clip(1-np.abs(Z)**6,0,1)**.5*np.clip(1-np.abs(X)**14,0,1)**.5;rib=np.abs(np.cos(X*pi*4))**.62;fade=smooth(1-np.abs(Z),.0,.14);top=end*(.050+.022*(rib*fade+.55*(1-fade)));pk=.0026*np.sin(X*pi*8+1)*np.cos(Z*40)*np.exp(-((1-np.abs(Z))/.12)**2)
    cr=np.clip(1-.05*(1-np.abs(X)**6)*(np.abs(Z)>.9),0,1);A=Heap()
    for s in(1,-1):G=np.stack([X*w/2,.074+s*(top*(1 if s>0 else .92)+pk),Z*l/2*cr],-1);A.add(facing(tidy(cloth('bed',G,sharp=80,dens=1. if s>0 else .35)),(np.array([0,s*9.,0]),1)))
    o=np.array([(a*w/2*1.004,.074,b*l/2*1.003) for a,b in [(np.sign(np.cos(t))*abs(np.cos(t))**.09,np.sign(np.sin(t))*abs(np.sin(t))**.09) for t in np.linspace(0,2*pi,121)[:-1]]]);A.add(sweep('bed',o,rect(.016,.0022,.0007,1),closed=True,up=(0,1,0),step=None));A.add(lathe('black',[(.014,0),(.014,.006),(.010,.009),(.010,.016),(.0,.017)],16,(.42,.128,.74)));return A.move(-.02,0,-.075).turn('y',.012)
def hook(p,lean,up=.055):
    """A bent wire peg at p, leaning away from what pulls it."""
    l=unit(np.asarray(lean,float));a=V(0,1,0)*.94+l*.34;a=unit(a);q=np.asarray(p,float);pts=[q-a*.10,q+a*up*.55,q+a*up,q+a*(up+.010)-l*.006,q+a*(up+.013)-l*.018,q+a*(up+.003)-l*.026,q+a*(up-.010)-l*.024];return tube('peg',pts,.0031,8,smooth_=20,caps='round')
def rope(pts,r=.0030,n=None):return tube('rope',pts,r,7,step=.05 if n is None else None,smooth_=n or 0)
def lines():
    A=Heap()
    for z in S:
        # Pole, then the guy: once round the tip, down through its slider, round the peg and back.
        A.add(tube('pole',[(-.011*(z>0),-.01,z*(L-.020)),(-.002*(z>0),H+.055,z*(L-.010))],.0110,18,caps=('flat','round'),step=.3));tip=V(-.002*(z>0),H+.022,z*(L-.010));pg=V(0,.032,z*(L+.985));d=unit(pg-tip);D=np.linalg.norm(pg-tip);sl=tip+d*(D-.27);nrm=unit(np.cross(d,V(1,0,0)));nrm=nrm if nrm[1]>0 else -nrm
        a=np.linspace(0,2*pi,22);A.add(rope(np.c_[.0142*np.cos(a),tip[1]+.0025*np.sin(a/2),tip[2]+.0142*np.sin(a)],n=26));A.add(rope([tip+V(.006,0,z*.0125),sl-d*.020+nrm*.001,sl-d*.018-nrm*.004]));wv=V(.0065,0,0)
        A.add(rope([sl-d*.020-nrm*.005,sl+d*.02-nrm*.0052+wv*.3,pg-d*.02+wv,pg+wv*.9,pg+d*.008,pg-wv*.9,pg-d*.02-wv,sl+d*.045-wv*.4+nrm*.005,sl+d*.022+nrm*.004],n=46));A.add(rope([sl+d*.022+nrm*.004,sl+d*.021-nrm*.006,sl+d*.024-nrm*.010],n=6),rbox('rope',(.011,.010,.009),.0045,2,at=sl+d*.023-nrm*.010))
        o=np.array([(.0155*np.sign(np.cos(t))*abs(np.cos(t))**.7,.0385*np.sign(np.sin(t))*abs(np.sin(t))**.8) for t in np.arange(28)/28*2*pi]);w=plate('wood',o,.0075,holes=[circle(.0042,10)+V(0,.021),circle(.0042,10)-V(0,.021)],bev=.0018,seg=2,dens=1.6);w.v[:,2]+=.00375;w.v0=w.v.copy();A.add(w.xf(np.stack([unit(np.cross(-d,nrm)),-d,nrm],1),sl));A.add(hook(pg-V(0,.045,0),(0,0,z)))
        for s in S:pass
    for s in S:
        for z in PEG:
            lean=V(s,0,.35*np.sign(z)*(abs(z)>1));h=V(s*(W-.004),.024,z);p=V(s*(W+.082),.030,z+.02*np.sign(z)*(abs(z)>1));sd=V(0,0,.006);A.add(tube('elastic',[h+sd,h+(p-h)*.5+sd*.8,p+sd*.5,p+V(s*.004,.002,0),p-sd*.5,h+(p-h)*.5-sd*.8,h-sd],.0024,6,smooth_=20));A.add(hook(p-V(0,.048,0),lean))
    return A
def torch():
    T=Heap();q=lambda m,pr,n=30,**k:T.add(lathe(m,pr,n,(0,0,0),(0,0,1),**k))
    q('yellow',[(.0135,-.0005),(.0165,.0005),(.0175,.003),(.0175,.022),(.0168,.0232),(.0168,.0255),(.0182,.0268),(.0182,.110),(.0195,.118),(.0225,.126),(.0225,.129)],sharp=35);k=36;x=T[-1].v
    for i in range(18):a=i/18*2*pi;T.add(rbox('yellow',(.0016,.0010,.017),.0004,1,at=(.0177*np.cos(a),.0177*np.sin(a),.0125)).turn('z',0))
    q('yellow',[(0,.0005),(.0135,-.0005)][::-1] if 0 else [(0,-.0005),(.0140,-.0005)]);T[-1]=facing(T[-1],(np.array([0,0,-9.]),1))
    q('black',[(.0225,.1245),(.0290,.1250),(.0302,.1270),(.0306,.1540),(.0322,.1560),(.0325,.1790),(.0312,.1810),(.0282,.1812),(.0276,.1795),(.0272,.1750)],36,sharp=40)
    for i in range(12):a=i/12*2*pi;p=rbox('black',(.0085,.0022,.019),.0008,1,at=(0,.0322,.1680));T.add(p.turn('z',a))
    q('bowl',[(.0272,.1755),(.0235,.1640),(.0150,.1560),(.0060,.1530),(0,.1528)],30,sharp=80);T[-1]=facing(T[-1],(np.array([0,0,9.]),1));q('lens',[(.0277,.1772),(0,.1788)],30);T[-1]=facing(T[-1],(np.array([0,0,9.]),1))
    T.add(rbox('black',(.0125,.0050,.030),.0020,2,at=(0,.0190,.085)),rbox('black',(.0085,.0050,.0100),.0020,2,at=(0,.0222,.081)));return T.mark().turn('x',.052).move(0,.0285,0).turn('y',-1.13).move(.30,.004,L+.42)
def parts():return tent()+airbed()+lines()+torch()
