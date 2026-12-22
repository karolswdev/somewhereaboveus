# The board by the door: an overcoat with its scarf, a quilted jacket, a parka, nothing, a waterproof. The wall is y 0.
import os
from kit import *
from coat import Coat,soft,GIRTH
import shoe
here=os.path.dirname(os.path.abspath(__file__));ld=lambda n:np.load(f'{here}/wardrobe_{n}.npy').astype(float)
SIZE={0:2048,1:2048,2:1024};EDGE=.004;QUALITY=77;REACH=.4
TOP=1.612;WX=lambda i:(i-2)*.48
P_=Set()
# --- the board and its five hooks
YB=-.024
P_+=bar('varnished',(-1.10,YB/2,1.70),(1.10,YB/2,1.70),.0235,.120,.0045,up=(0,0,1),end=.004,name='board',dens=1.1,atlas=1,opt=dict(light='#cf8f49',dark='#a8642f',ring=.0024,contrast=.55,far=[.05,.12],feet=0,rough=.32,K=[[-.63,.012,.0085],[-.17,.020,.0055],[.26,-.022,.0095],[.70,.018,.0070],[.93,-.030,.0045],[-.98,-.018,.005]],bare='#d8a868'))
IR=dict(tone='#3a3633',rough=.52,tarnish=.7,scratch=.4)
def disc(mat,pr,at,n,seg=16,up=(0,0,1),**k):
    z=unit(A(*n));x=unit(np.cross(A(*up),z));return lay(turn(mat,pr,seg,**k),(at,x,np.cross(z,x),z))
for x in(-1.02,0.24*0-.24,1.02):P_+=disc('steel',[(.0078,-.0006),(.0080,.0008),(.0066,.0024),(.0035,.0034),(0,.0036)],(x,YB,1.70),(0,-1,0),18,name='bscrew',atlas=1,opt=dict(tone='#948a7c',rough=.38,tarnish=.7))
def hook(x):
    g=Set();K=dict(name='hook',atlas=1,opt=dict());t=np.arange(20)/20*2*pi;o=np.c_[.0185*np.cos(t)*(1+.10*np.cos(2*t)),.043*np.sin(t)];g+=slab('iron',o,0,.0055,.0024,.0002,seg=3,**K).rot('x',pi/2).move(0,0,0)
    up_=spline([(0,-.003,-.004),(0,-.020,-.006),(0,-.044,.004),(0,-.070,.026),(0,-.090,.054),(0,-.100,.080),(0,-.1025,.093)],28);r=curve([0,.12,.5,.93,1],[.0125,.0098,.0082,.0068,.0074]);g+=tube('iron',up_,lambda u:float(r(u)),9,**K);g+=ball('iron',(0,-.1030,.100),.0118,14,9,**K)
    lo=spline([(0,-.003,-.018),(0,-.014,-.036),(0,-.032,-.050),(0,-.052,-.047),(0,-.063,-.032),(0,-.0655,-.018)],20);r2=curve([0,.15,.6,.93,1],[.0120,.0090,.0076,.0066,.0072]);g+=tube('iron',lo,lambda u:float(r2(u)),9,**K);g+=ball('iron',(0,-.0660,-.012),.0098,12,8,**K)
    for z in(.031,-.031):g+=disc('screwtop',[(.0046,-.0004),(.0044,.0008),(.0026,.0016),(0,.0018)],(0,-.0056,z),(0,-1,0),12,name='hscrew',atlas=1)
    return g.move(x,YB,1.70)
for i in range(5):P_+=hook(WX(i))
# --- a coat
def tapeloop(col):
    p=spline([(-.016,-.0330,TOP+.004),(-.012,-.0400,TOP+.028),(-.004,-.0560,TOP+.0455),(.004,-.0560,TOP+.0455),(.012,-.0400,TOP+.028),(.016,-.0330,TOP+.004)],18);return loft('fabric',p,rrect(.0018,.0085,.0008,1),up=(0,.4,1) if 0 else (0,1,.2),end=0,caps=(0,0),name='loop',opt=dict(kind='tape'))
class G_:pass
def garment(n,L,sl,mat,atlas,quilt=0.,rows=None):
    """Body and sleeves out of the hung cloth: outside, turned hems, the dark inside."""
    g=Set();P=ld(n);nu,nv=P.shape[:2]
    def fine(P,k):
        if k==P.shape[0]:return P
        t=np.linspace(0,P.shape[0]-1,k);a=np.minimum(t.astype(int),P.shape[0]-2);f=(t-a)[:,None,None];Q=P[a]*(1-f)+P[a+1]*f;return soft(Q,1)
    def quilted(P,L,girth,seed,start=.0,full=1.,rib=.034):
        s=np.linspace(0,L,P.shape[0]);C=Coat(P,L);b=np.abs(np.sin(pi*(s-start)/quilt))[:,None];y=np.arange(P.shape[1])/P.shape[1]*girth;near=np.exp(-(np.abs(((s-start)/quilt+.5)%1-.5)*quilt/.016)**1.3)[:,None];pk=np.sin(y[None]*2*pi/.030+3*np.sin(y[None]*21+np.floor((s-start)/quilt)[:,None]*2.1+seed))
        return P+C.N*((.0140)*b**.60*(1+.16*noise3(P.reshape(-1,3),.09,seed).reshape(P.shape[:2]))*full*(1-smooth(s,L-rib-.02,L-rib))[:,None]+.0014*pk*near*(b>.12)-.003)[...,None]
    if quilt:P=quilted(fine(P,76),L,GIRTH,3)
    B=Coat(P,L);nu=P.shape[0];s=np.linspace(0,L,nu)
    def skin(P,N,s,girth,name,tag,half):
        # From the middle of the back round by the front: two charts, the back's the coarser.
        nv=P.shape[1];j=np.arange(-nv//2,nv//2+1);Q=P[:,j%nv];M=N[:,j%nv];y=j/nv*girth;L_=np.stack(np.broadcast_arrays(s[:,None],y[None],0.*y[None]),-1);r=Set();q=nv//4;sd=40+hash_(n+tag)
        for a,b,d in(((0,q,half),(q,3*q,1.),(3*q,nv,half)) if half<1 else ((0,nv,1.),)):
            z=slice(a,b+1);r+=grid(mat,Q[:,z],False,loc=L_[:,z],N=M[:,z],uv=L_[:,z,:2],name=name,dens=d,seed=sd,atlas=atlas,opt=dict(part=tag))
        # The hem: turned under, and what can be seen up inside.
        k=5 if tag=='body' else 6;t=.0035;I=Q[-k:]-M[-k:]*t;Li=L_[-k:];r+=grid('inside',I[::-1],False,loc=Li[::-1],N=-M[-k:][::-1],uv=Li[::-1][...,:2],name=name+'in',dens=.45,seed=sd,atlas=atlas,opt=dict(kind=mat))
        E=np.array([Q[-1],Q[-1]-M[-1]*t*.5+unit(Q[-1]-Q[-2])*t*.5,Q[-1]-M[-1]*t]);Le=np.array([L_[-1]]*3);r+=grid(mat,E,False,loc=Le,out=np.tile(unit(Q[-1]-Q[-2]),(3,1,1)),name=name+'hem',seed=sd,atlas=atlas,opt=dict(part='rim'))
        c=I[0].mean(0);r+=cap('inside',I[0][:-1],unit(Q[-1]-Q[-3]).mean(0),name=name+'dark',dens=.15,atlas=atlas,opt=dict(kind='dark'));return r
    g+=skin(B.P,B.N,s,GIRTH,'coat','body',.6)
    for nm,sg in(('l',-1),('r',1)):
        S_=ld(f'{n}_{nm}');S_[4:]=soft(S_,3,False,0)[4:]
        if quilt:S_=quilted(fine(S_,52),sl,.40,5+sg,.03,.60,.040)
        # The head of the sleeve goes in under the shoulder.
        C=Coat(S_,sl)
        # There the one cloth runs over into the other.
        k=12;m=S_.shape[1];T_=S_[:k].reshape(-1,3);BP=P.reshape(-1,3);BN=B.N.reshape(-1,3);row=np.repeat(np.arange(k),m)
        def near(X):
            D=np.linalg.norm(X[:,None]-BP[None],axis=2);w=np.exp(-(D/.014)**2)+1e-9*(D==D.min(1,keepdims=True));w/=w.sum(1,keepdims=True);n=unit(w@BN);return ((X-w@BP)*n).sum(1),n,D.min(1)
        for _ in range(3):
            hh,n_,d_=near(T_);want=np.interp(row,[0,1,2,3,5,8],[-.022,-.014,-.004,.0045,.008,.012]);T_=T_+n_*(np.where(row<=3,np.clip(want-hh,-.05,.05),np.minimum(want-hh,0)*(1-smooth(row,4,9))))[:,None]
            Q=T_.reshape(k,m,3);Q[1:7]=soft(Q,2,True,1)[1:7];Q[2:9]=soft(Q,1,False,0)[2:9];T_=Q.reshape(-1,3)
        S_=S_.copy();S_[:k]=T_.reshape(k,m,3);C=Coat(S_,sl);hh,n_,d_=near(T_);w=(1-smooth(hh,.002,.016))*(1-smooth(row,3,7))*.8;N_=C.N.copy();N_[:k]=unit(N_[:k].reshape(-1,3)*(1-w[:,None])+n_*w[:,None]).reshape(k,m,3);C.N=N_;g+=skin(C.P,C.N,np.linspace(0,sl,S_.shape[0]),.36,'sleeve','sleeve'+nm,1.)
    r=G_();r.g=g;r.B=B;r.mat=mat;r.atlas=atlas;r.L=L;return r
def hash_(t):return sum(ord(c)*(i+3) for i,c in enumerate(t))%997
def patch(r,d,x,off,t,nu,nv,name,mat=None,dens=1.,smoothk=2,**o):
    """A piece laid on the coat: d(U,V) down, x(U,V) round, off(U,V) proud of it."""
    def f(U,V):
        p,n=r.B.at(d(U,V),x(U,V),off(U,V) if callable(off) else np.full(U.shape,off));return soft(soft(p,smoothk,False,0),smoothk,False,1)
    return sheet(mat or r.mat,f,nu,nv,t,None,edge=1,name=name,dens=dens,atlas=r.atlas,opt=dict(part=name,**o))
def button(r,d,x,rad=.0125,off=.010,mat='horn',**o):
    p,n=r.B.at(np.array([d]),np.array([x]),np.array([off]));n=unit(n[0]*A(1,1,.3)+A(0,-.4,0))
    pr=[(rad*.97,-.0016),(rad,.0004),(rad*.93,.0022),(rad*.78,.0026),(rad*.66,.0014),(0,.0012)] if mat=='horn' else [(rad*1.0,-.0016),(rad*1.02,.0002),(rad*.86,.0020),(rad*.45,.0028),(0,.0029)]
    return disc(mat,pr,p[0],n,18,name='button',atlas=r.atlas,dens=1.4,opt=o)
def collar(r,open_,stand,fall,puff=0.,m=50,off=.011):
    """Up out of the neck and turned over. open_: how far round from the front it begins (m)."""
    x=np.linspace(open_,GIRTH-open_,m);p0,n0=r.B.at(np.full(m,.004),x,.001);c=p0.mean(0);rd=unit((p0-c)*A(1,1,0));up=A(0,0,1);f_=fall if callable(fall) else (lambda x:np.full(m,fall));fl=f_(np.minimum(x,GIRTH-x));rows=[]
    a,_=r.B.at(fl*.45,x,off+.004);b,_=r.B.at(fl,x,off)
    for i in range(m):
        k=[p0[i]-rd[i]*.002,p0[i]+up*stand*.55,p0[i]+up*stand*.95+rd[i]*.003,p0[i]+up*stand*.98+rd[i]*.011,p0[i]+up*stand*.55+rd[i]*.018,a[i],b[i]];rows.append(spline(k,14))
    G=np.array(rows);G=soft(G,2,False,0);return sheet(r.mat,lambda U,V:G,m-1,13,.0042,None,edge=1,name='collar',dens=1.,atlas=r.atlas,opt=dict(part='collar'))
def over_(r,x):return smooth(np.abs(x),0,.01)
# 1. The overcoat: heavy wool, lapels, three horn buttons, flaps; a scarf put round it.
def overcoat():
    r=garment('overcoat',1.03,.60,'wool',0);g=r.g;x0=.030
    g+=patch(r,lambda U,V:.355+U*(1.027-.355),lambda U,V:x0-V*.075,lambda U,V:.0050+.0012*np.sin(U*9)*(V<.2),.0040,40,5,'front',dens=1.)
    V0=lambda d:np.clip((.36-d)*.23,0,None)+.004
    for s in(-1,1):
        wd=lambda U:np.interp(U,[0,.10,.5,1],[.072,.078,.045,.006]);g+=patch(r,lambda U,V:.098+U*.262+V*(.012-.03*(1-U)),lambda U,V:s*(V0(.098+U*.262)+V*wd(U))+(x0-.006)*smooth(U,.55,1),lambda U,V:.0085+.0055*np.exp(-(V/.16)**2)+.0025*V*(1-U)+(.003 if s<0 else 0),.0040,22,7,'lapel')
        g+=patch(r,lambda U,V:.560+U*.052+.010*V*s*0,lambda U,V:s*(.085+V*.140)+.0*U,lambda U,V:.0060+.0030*U,.0040,5,12,'flap');
    g+=collar(r,.060,.034,lambda x:np.interp(x,[0,.08,.2,.53],[.100,.095,.070,.062]))
    for d in(.375,.500,.625):g+=button(r,d,x0-.026,.0135,.0125)
    # The scarf: round the back of the neck and down.
    m=40;x=np.linspace(.062,GIRTH-.060,m);p0,_=r.B.at(np.full(m,.006),x,.016);c=p0.mean(0);rd=unit((p0-c)*A(1,1,0));rows=[]
    lift=np.interp(np.minimum(x,GIRTH-x),[.060,.11,.18,.30,.53],[-.006,.010,.032,.040,.036])
    for i in range(m):
        q=p0[i]+A(0,0,1)*lift[i]*.55+rd[i]*.010;t=np.arange(16)/16*2*pi;w=1+.10*np.sin(3*t+i*.25)+.06*np.sin(5*t-i*.4);k_=.62+.38*smooth(min(i,m-1-i)/m,0,.16);rows.append(q+rd[i]*(.0150*k_*np.cos(t)*w)[:,None]+A(0,0,1)*(.025*np.sin(t)*w)[:,None])
    R=np.array(rows);R[...,1]=np.minimum(R[...,1],-.018);sl=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p0,axis=0),axis=1))];K=dict(atlas=0,opt=dict());g+=grid('knit',R,True,loc=np.stack([np.broadcast_to(sl[:,None],(m,16)),np.broadcast_to(np.arange(16)/16*.14,(m,16)),0*R[...,0]],-1),name='scarfneck',**K)
    for nm in('sl','sr'):
        F=ld('scarf_'+nm);F=soft(F,1,False,0);g+=sheet('knit',lambda U,V:F,F.shape[0]-1,F.shape[1]-1,.0085,None,edge=2,name='scarf',dens=1.15,**K);rn=np.random.default_rng(len(nm)+ord(nm[1]));e=F[-1]
        for k in range(11):
            u=(k+.5)/11*(F.shape[1]-1);a=int(u);q=e[a]*(1-(u-a))+e[min(a+1,F.shape[1]-1)]*(u-a);l=rn.uniform(.046,.060);j=rn.normal(size=4)*.0035;g+=tube('knit',spline([q+A(0,0,.004),q+A(j[0]*.3,-.001,-.012),q+A(j[1]*.8,j[2]*.4,-l*.6),q+A(j[1]*1.3,j[3]*.5,-l)],7),lambda v:.0030+.0016*np.exp(-((v-.22)/.09)**2)-.0006*(v>.95),5,name='fringe',dens=.6,atlas=0,opt=dict(yarn=1))
    return g+tapeloop(0).set(atlas=0)
# 2. The quilted jacket.
def puffer():
    r=garment('puffer',.70,.57,'nylon',0,quilt=.088);g=r.g
    g+=patch(r,lambda U,V:.012+U*.684,lambda U,V:(V-.5)*.030,.0050,.0022,90,4,'zipband',smoothk=3)
    g+=patch(r,lambda U,V:.012+U*.684,lambda U,V:(V-.5)*.0085,.0072,.0022,90,2,'zip',mat='zipper',dens=2.,smoothk=3)
    # A collar that stands, filled like the rest, a little open.
    m=56;x=np.linspace(.012,GIRTH-.012,m);p0,_=r.B.at(np.full(m,.010),x,-.004);c=p0.mean(0);rd=unit((p0-c)*A(1,1,0));rows=[];rn=np.random.default_rng(4);opn=np.exp(-(np.minimum(x,GIRTH-x)/.075)**2)
    for i in range(m):
        q=p0[i];o=rd[i];h=.064-.008*opn[i];tl=.016*opn[i];w=.0016*np.sin(i*1.9)+.0010*np.sin(i*3.3+1);k=[(-.006,-.004),(.010+w,.010),(.014,.026),(.0085+w,.038),(.013+tl,.052),(.0105+tl,h-.002),(.001+tl,h+.003),(-.007+tl,h-.006),(-.010+tl*.6,h*.55),(-.010,.004)];rows.append(spline([q+o*a+A(0,0,b) for a,b in k],26))
    R=np.array(rows);R[...,1]=np.minimum(R[...,1],-.0165);L_=np.stack([np.broadcast_to(np.linspace(0,.15,26)[None],R.shape[:2]),np.broadcast_to(x[:,None]*.42,R.shape[:2]),0*R[...,0]],-1);g+=grid('nylon',R,False,loc=L_,uv=L_[...,:2],out=(R-R.mean(1,keepdims=True)),name='stand',atlas=0,opt=dict(part='stand'))
    for i,s in((0,-1),(-1,1)):g+=cap('nylon',R[i],(-s*0+ (1 if i==0 else -1)*0+0,-1,0),L_[i],name='stand',atlas=0,opt=dict(part='rim'))
    p,n=r.B.at(np.array([.050]),np.array([0.]),np.array([.0095]));g+=slab('steel',round_poly([(-.0045,0),(.0045,0),(.0035,-.026),(-.0035,-.026)],.0025,3),0,.0022,.0007,seg=1,name='pull',atlas=0,dens=1.5,opt=dict(tone='#a38a5f',rough=.34)).rot('x',pi/2).move(p[0][0],p[0][1]+.001,p[0][2]+.004)
    return g+tapeloop(1).set(atlas=0)
def bigpocket(r,s,d0,x0,w,h):
    g=patch(r,lambda U,V:d0+.012+U*(h-.012),lambda U,V:s*(x0+V*w),lambda U,V:.0040+.0125*(np.sin(np.clip(U*1.08,0,1)*pi)**.45)*(np.sin(V*pi)**.40),.0030,11,10,'pocket',smoothk=1);return g+patch(r,lambda U,V:d0+U*(.050+.016*(1-np.abs(2*V-1))),lambda U,V:s*(x0-.004+V*(w+.008)),lambda U,V:.0125+.0050*np.sin(V*pi)**.5,.0030,6,12,'flap',smoothk=1)+button(r,d0+.046,s*(x0+w/2),.0072,.0215,'stud')
# 3. The parka.
def parka():
    r=garment('parka',.87,.58,'cotton',1);g=r.g;x0=.026
    g+=patch(r,lambda U,V:.075+U*.791,lambda U,V:x0-V*.056,.0052,.0032,40,5,'placket')
    for d in(.255,.345,.535,.640,.745,.835):g+=button(r,d,0,.0078,.0088,'stud')
    # The cord at the waist, tied.
    m=70;x=np.linspace(.022,GIRTH-.022,m);p,_=r.B.at(np.full(m,.440),x,.0040);g+=tube('cord_',soft(p,2,False,0),.0026,6,name='cord',atlas=1,dens=.8);a=r.B.at(np.array([.440]),np.array([.0]),np.array([.0135]))[0][0]
    g+=ball('cord_',tuple(a),.0056,10,7,name='cord',atlas=1)
    for s in(-1,1):
        g+=tube('cord_',spline([r.B.at(np.array([.440]),np.array([s*.022]),np.array([.004]))[0][0],a+A(s*.006,-.001,.001),a],6),.0026,6,name='cord',atlas=1)+tube('cord_',spline([a,a+A(s*.016,-.006,.008),a+A(s*.034,-.006,.001),a+A(s*.030,-.004,-.012),a+A(s*.012,-.003,-.008),a],14),.0024,6,name='cord',atlas=1)+tube('cord_',spline([a,a+A(s*.010,-.005,-.010),a+A(s*.018,-.003,-.045),a+A(s*.020,.0,-.082-.012*s)],12),lambda u:.0024+.0012*(u>.88),6,name='cord',atlas=1)
        g+=bigpocket(r,s,.500,.062,.150,.180)
    return g+hoodof(r,'parka')+tapeloop(2).set(atlas=1)
def hoodof(r,n):
    H=ld(n+'_hood');C=Coat(H,1.);m=H.shape[1];j=np.arange(m+1)%m;u=np.linspace(0,1,H.shape[0]);G=gridn(H,False,True);out=H-H.mean((0,1));k=9
    # Which side of the cloth is out: away from the middle of the roll at each place round it.
    mid=H[4:22].mean(0,keepdims=True);sgn=np.sign(((H-mid)[4:20]*G[4:20]).sum());G=G*sgn;L_=np.stack(np.broadcast_arrays(u[:,None]*.42,np.arange(m+1)[None]/m*.62,0.),-1);g=Set();cut=28
    g+=grid(r.mat,H[:cut+1][:,j],False,loc=L_[:cut+1],N=G[:cut+1][:,j],uv=L_[:cut+1,:,:2],name='hood',atlas=1,opt=dict(part='hood'));g+=grid('inside',H[cut:][:,j],False,loc=L_[cut:],N=G[cut:][:,j],uv=L_[cut:,:,:2],name='hoodin',atlas=1,dens=.8,opt=dict(kind=r.mat));g+=cap('inside',H[-1],(0,-.2,1),name='hooddark',dens=.3,atlas=1,opt=dict(kind='dark'));return g
# 5. The waterproof.
def mac():
    r=garment('mac',.78,.55,'rubbered',1);g=r.g;x0=.036
    g+=patch(r,lambda U,V:.080+U*.696,lambda U,V:x0-V*.070,.0056,.0030,36,5,'placket')
    for d in(.265,.385,.505,.625,.725):g+=button(r,d,.004,.0080,.0092,'stud',tone='#a59a86')
    g+=patch(r,lambda U,V:.150+U*.066,lambda U,V:-.066+V*.140,lambda U,V:.0100+.002*np.sin(V*pi),.0030,7,12,'throat')
    for x in(-.044,.052):g+=button(r,.188,x,.0080,.0140,'stud',tone='#a59a86')
    for s in(-1,1):g+=patch(r,lambda U,V:.440+U*.160,lambda U,V:s*(.078+V*.135),lambda U,V:.0036+.0050*np.sin(V*pi)**.5*np.sin(np.clip(U*1.05,0,1)*pi)**.5,.0028,10,9,'pocket',smoothk=1)+patch(r,lambda U,V:.432+U*.046,lambda U,V:s*(.074+V*.143),lambda U,V:.0090+.003*U,.0028,4,10,'flap',smoothk=1)
    return g+hoodof(r,'mac')+tapeloop(4).set(atlas=1)
for i,f in((0,overcoat),(1,puffer),(2,parka),(4,mac)):P_+=f().move(WX(i),0,0)
# --- and under the empty hook, toes to the wall
for s,(dx,dy,yaw) in((1,(-.075,-.20,pi/2+.07)),(-1,(.070,-.215,pi/2-.10))):P_+=shoe.shoe(s,3+s,atlas=2,lod=1).rot('z',yaw).move(WX(3)+dx,dy,0)
parts=P_
def common(c):
    import mats;return mats
def stitch(c,d,on=1.,p=.0042):
    from mats import st
    e=st(-np.abs(d),-.0009,-.0002)*on;return e,st(-np.abs(np.abs(d)-.0055),-.0008,-.0003)*on
def sew(c,part,L=.8,back=True):
    """Where the seams of a coat run, by the piece."""
    s,y=c.L[:,0],c.L[:,1];z=np.zeros(c.n,np.float32);o=[]
    if part=='body':
        o+=[(np.abs(y)-GIRTH/2*.985,1.),(np.abs(np.abs(y)-.262),1.)]
        o+=[(s-(s.max()-.030),.8)]
    elif part.startswith('sleeve'):o+=[(np.abs(np.abs(y)-.178),.8),(s-(s.max()-.042),.8)]
    return o
def wool(c,part=''):
    from mats import fbm,noise,cells,st,hx,mix,full
    n=fbm(c.P,.05,901,3);t=max(.0014,c.px*1.3);a=noise(c.P,t,902);b=noise(c.P,t*1.7,903);k=noise(c.P,(.006,.006,.012),904);col=hx('#3d3836')*(1+.10*n+.16*a+.12*b)[:,None];col=mix(col,hx('#8d8378'),.55*st(a*b+.25*a,1.1,2.4));col=mix(col,hx('#6d4d38'),.30*st(noise(c.P,t*1.2,905),1.6,2.5));h=.00022*a+.00016*b+.0002*k
    for d,w in sew(c,part):e,_=stitch(c,d);col=col*(1-.40*e*w)[:,None];h=h-.0006*e*w
    if part=='body':
        # Inside the lapels: its lining, dark and smooth.
        v=st(-np.abs(c.L[:,1]-.006)+np.clip((.36-c.L[:,0])*.23,0,None)+.010,0,.004)*(c.L[:,0]<.36);col=mix(col,hx('#2a2422')*(1+.04*n)[:,None],v);h=h*(1-v)
    if part in('flap','lapel','collar','front'):w=st(c.edge,.10,.5);col=mix(col,hx('#5a524c'),.25*w)
    col=col*(1-.50*(1-st(c.ao,.08,.6)))[:,None];return np.clip(col,0,1).astype(np.float32),full(c,.97),full(c,0),h.astype(np.float32)
def knit(c,yarn=0):
    from mats import fbm,noise,st,hx,mix,full
    n=fbm(c.P,.04,911,3);g=noise(c.L,max(c.px*1.2,.0009),912);base=hx('#bf8a22')*(1+.07*n+.08*g)[:,None]
    if yarn:tw=np.sin(c.L[:,0]*1500+np.arctan2(c.L[:,2],c.L[:,1]));return (base*(1+.12*tw)[:,None]*(1-.4*(1-st(c.ao,.05,.6)))[:,None]).astype(np.float32),full(c,.97),full(c,0),(.0002*tw).astype(np.float32)
    # Two and two rib: columns of little V stitches, every other pair sunk.
    w=.0068;u=c.L[:,1]/w;f=u-np.floor(u);rb=np.sin(f*np.pi)**.6;d=(np.floor(u)%2==0);sk=np.abs(f-.5)*1.3;v=c.L[:,0]/.0058+sk;vs=np.abs((v%1)-.5)*2;h=.0016*rb*np.where(d,1.,.45)+.0007*rb*(1-vs**2);col=base*(.62+.30*rb*np.where(d,1.,.72)+.14*(1-vs))[:,None];col=mix(col,hx('#e0b356'),.14*st(g+n,1.2,2.4));col=col*(1-.50*(1-st(c.ao,.06,.6)))[:,None];return np.clip(col,0,1).astype(np.float32),full(c,.97),full(c,0),h.astype(np.float32)
def creases(c,s,seed,strength):
    from mats import noise,st
    r=0
    for i,a in enumerate((.3,1.2,2.2)):
        M=np.array([[np.cos(a),np.sin(a),0],[-np.sin(a),np.cos(a),0],[0,0,1]],np.float32);r=r+st(-np.abs(noise(c.L@M+.0*i,(s*2.4,s,9.),seed+i)),-.16,0)*st(noise(c.L,(s*3,s*3,9.),seed+7+i),-.3,1.)
    return r*strength
def nylon(c,part=''):
    from mats import fbm,noise,st,hx,mix,full
    n=fbm(c.P,.05,921,3);col=hx('#3f5b92')*(1+.05*n)[:,None];cr=creases(c,.013,922,1.);h=.00055*cr+.0009*fbm(c.L,.022,928,3)+.00001*noise(c.L,c.px*1.2,929);s=c.L[:,0]
    if part=='body' or part.startswith('sleeve'):
        q=.088;st0=0. if part=='body' else .03;d=(((s-st0)/q+.5)%1-.5)*q;e=st(-np.abs(d),-.0016,-.0003);t=st(-np.abs(d),-.0008,-.0003)*(np.sin(c.L[:,1]/.0032*2*np.pi)>-.3);col=col*(1-.42*e)[:,None];col=mix(col,hx('#2c4270'),.7*t);h=h-.0009*e;m=s.max()
        # Gathered on elastic at the hem and the wrists.
        b=st(s,m-.036,m-.032);col=mix(col,hx('#2f4676')*(1+.10*np.sin(c.L[:,1]/.0050*2*np.pi))[:,None],.75*b);h=h+b*.0007*np.sin(c.L[:,1]/.0050*2*np.pi)
    if part=='stand':e=st(-np.abs(s-.043),-.0016,-.0003);col=col*(1-.40*e)[:,None];h=h-.0008*e
    lt=st(c.edge+.2*n,.15,.6);col=mix(col,hx('#8093b4'),.22*lt+.14*st(cr,.7,1.8));col=mix(col,hx('#5b5f66'),.16*st(fbm(c.P,.03,923,3),.8,1.8));col=col*(1-.50*(1-st(c.ao,.08,.62)))[:,None];return np.clip(col,0,1).astype(np.float32),np.clip(.54+.05*n+.08*st(cr,.5,1.5),.2,.9).astype(np.float32),full(c,0),h.astype(np.float32)
def cotton(c,part=''):
    from mats import fbm,noise,st,hx,mix,full
    n=fbm(c.P,.05,931,3);t=max(.0011,c.px*1.9);tw=np.sin((c.L[:,0]+c.L[:,1])/t*2*np.pi*.7);g=noise(c.L,.0010,932);col=hx('#6c6644')*(1+.06*n+.045*tw+.05*g)[:,None];cr=creases(c,.018,933,1.);h=.00005*tw+.00045*cr+.0004*fbm(c.L,.02,934,3);S_=[]
    for d,w in sew(c,part):S_.append((d,w))
    s,y=c.L[:,0],c.L[:,1]
    if part=='body':S_+=[(s-.150,(np.abs(y)>.30)*1.),(s-.425,1.),(s-.455,1.)];pu=np.exp(-((s-.44)/.035)**2)*np.sin(y/.0125*2*np.pi+2*np.sin(y*40));h=h+.0010*pu;col=col*(1+.08*pu)[:,None]
    for d,w in S_:e,q=stitch(c,d);q=q*(np.sin((s+y)/.0030*2*np.pi)>-.3);col=col*(1-.34*e*w)[:,None];col=mix(col,hx('#8d8560'),.45*q*w);h=h-.0006*e*w-.00015*q*w
    w=st(c.edge+.15*n,.12,.5);col=mix(col,hx('#a39a70'),.42*w+.20*st(cr,.6,1.8));col=mix(col,hx('#4b4630'),.22*st(-n,.5,1.7));col=col*(1-.50*(1-st(c.ao,.08,.62)))[:,None]
    if part in('flap','pocket','placket','collar','hood'):pass
    return np.clip(col,0,1).astype(np.float32),full(c,.94),full(c,0),h.astype(np.float32)
def rubbered(c,part=''):
    from mats import fbm,noise,st,hx,mix,full
    n=fbm(c.P,.05,941,3);cr=creases(c,.026,942,1.);c2=creases(c,.011,952,1.);col=hx('#a23327')*(1+.07*n)[:,None];h=.0008*cr+.00030*c2+.0007*fbm(c.L,.03,943,3)+.000015*noise(c.L,.0012,944);s,y=c.L[:,0],c.L[:,1]
    for d,w in sew(c,part):e,q=stitch(c,d);q=q*(np.sin((s+y)/.0034*2*np.pi)>-.3);col=col*(1-.40*e*w)[:,None];col=mix(col,hx('#7d241b'),.5*q*w);h=h-.0006*e*w
    # Cracked and rubbed chalky along its creases.
    col=mix(col,hx('#c98068'),np.clip(.30*st(cr,.7,1.9)+.16*st(c2,.8,2.)+.35*st(c.edge+.15*n,.14,.55),0,.6));col=mix(col,hx('#6b1f18'),.28*st(-n,.4,1.6));col=col*(1-.50*(1-st(c.ao,.08,.62)))[:,None];return np.clip(col,0,1).astype(np.float32),np.clip(.50+.07*n+.14*st(cr,.6,1.8),.2,.9).astype(np.float32),full(c,0),h.astype(np.float32)
def inside(c,kind='dark'):
    from mats import fbm,st,hx,full
    k=dict(dark='#0d0b0a',wool='#2a2422',nylon='#26365c',cotton='#4a4530',rubbered='#6f2a21')[kind];n=fbm(c.P,.03,951,2);return (hx(k)*(1+.08*n)[:,None]*(1-.6*(1-st(c.ao,.05,.6)))[:,None]).astype(np.float32),full(c,.85),full(c,0),(.0003*n).astype(np.float32)
def fabric(c,kind='tape'):
    from mats import noise,fbm,hx,full
    n=noise(c.L,.0012,961);return (hx('#a08a64')*(1+.10*n)[:,None]).astype(np.float32),full(c,.9),full(c,0),(.0001*n).astype(np.float32)
def horn(c):
    from mats import fbm,noise,st,hx,mix,full
    x,y=c.L[:,0],c.L[:,1];n=fbm(c.P,.008,971,4);col=mix(hx('#7a4d2c')*np.ones((c.n,3),np.float32),hx('#2f1b10'),st(n,-.5,1.));q=0
    for a in range(4):q=np.maximum(q,st(-np.hypot(x-.0032*np.cos(a*np.pi/2+.78),y-.0032*np.sin(a*np.pi/2+.78)),-.0014,-.0009))
    return (col*(1-.8*q)[:,None]).astype(np.float32),full(c,.30)+.06*n,full(c,0),(-.0006*q).astype(np.float32)
def stud(c,tone='#a0865a'):
    from mats import steel,st,hx,mix
    col,r,m,h=steel(c,tone,.34,.6,.9);R=np.hypot(c.L[:,0],c.L[:,1]);g=st(-np.abs(R-.0052),-.0006,-.0002);return (col*(1-.35*g)[:,None]).astype(np.float32),r+.1*g,m,h-.0002*g
def zipper(c,part=''):
    from mats import st,hx,mix,full
    s,y=c.L[:,0],c.L[:,1];t=(s/.0036)%1;sd=np.where(y>0,t,(t+.5)%1);T_=st(np.abs(sd-.5),.0,.0)*0+(np.abs(sd-.5)<.28)*(np.abs(y)<.0030);col=np.where((T_>0)[:,None],hx('#b0935f'),hx('#1d2944'));return col.astype(np.float32),np.where(T_>0,.36,.9).astype(np.float32),(T_*.95).astype(np.float32),(.0006*T_).astype(np.float32)
def cord_(c):
    from mats import noise,hx,full
    s=c.L[:,0];b=np.sin(s/.0032*np.pi+np.arctan2(c.L[:,2],c.L[:,1])*2);return (hx('#a08c66')*(1+.14*b)[:,None]).astype(np.float32),full(c,.92),full(c,0),(.00025*b).astype(np.float32)
def iron(c):
    from mats import fbm,noise,cells,st,hx,mix,full
    n=fbm(c.P,.012,981,3);g=noise(c.L,max(.0011,c.px),982);col=hx('#262422')*(1+.10*n+.10*g)[:,None];e=st(c.edge+.12*n,.10,.5);w=np.maximum(.5*e,.8*st(c.P[:,2],1.795,1.808)*st(n,-1,.6));col=mix(col,hx('#77706a'),w*.7);return col.astype(np.float32),np.clip(.52+.05*g-.14*w,.2,.9).astype(np.float32),(.25+.65*w).astype(np.float32),(.00010*g).astype(np.float32)
def screwtop(c):
    from mats import st,hx,full
    s=st(-np.abs(c.L[:,1]),-.0009,-.0005);return (hx('#5c544c')*(1-.7*s)[:,None]).astype(np.float32),full(c,.5),full(c,.7)*(1-s),(-.0006*s).astype(np.float32)
PAINT=dict(shoe.PAINT,wool=wool,knit=knit,nylon=nylon,cotton=cotton,rubbered=rubbered,inside=inside,fabric=fabric,horn=horn,stud=stud,zipper=zipper,cord_=cord_,iron=iron,screwtop=screwtop)
