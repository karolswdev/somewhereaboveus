# Folding chairs hired for a wedding: two of them, a little differently knocked about, set down eight times; and the satin on
# the two that stand on the aisle (six.ts, cathedral). A chair faces -y (the game's +z of its own frame).
from kit import *
import os
here=os.path.dirname(os.path.abspath(__file__))
APART={0:[1]};SIZE={0:2048,1:1024};EDGE=.004;QUALITY=88;REACH=.35
PT=dict(paint='#e8d6b5',under='#b27d4a',feet=1.1,chips=1.25,rough=.36,brush=.7,grime=1.);BK=lambda z:-.2+.5*z
def chair(var,seed):
    c=Set();P=lambda **k:dict(PT,**k)
    for s in(-1,1):
        z=np.r_[0,.10,.25,.40,.55,.68,.76,.82,.865,.892];y=BK(z)+.010*smooth(z,.60,.892);c+=loft('painted',np.c_[np.full(10,s*.198),y,z],lambda i,u:rrect(.023,.036-.004*smooth(u,.85,1),.0065,2),up=(0,1,0),end=.009,seg=3,name='post',opt=P())
        c+=loft('painted',np.c_[np.full(4,s*.1665),[.262,.120,-.020,-.150],[0,.145,.288,.421]],rrect(.022,.034,.0060,3),up=(0,1,0),end=.007,name='leg',opt=P())
        # Seat rails, the bracket each leg turns on, the bolt they cross at.
        c+=bar('painted',(s*.176,-.186,.4335),(s*.176,.176,.4335),.022,.024,.005,name='siderail',opt=P(feet=0))
        c+=slab('steel',round_poly([(-.017,-.016),(.017,-.016),(.017,.012),(-.017,.012)],.005,3),0,.0016,.0004,seg=1,name='bracket',opt=dict(tone='#978d7d',rough=.45,tarnish=.8)).rot('y',pi/2).rot('x',pi/2*0).move(s*.1540-(.0016 if s>0 else 0),-.150,.412)
        zc=.3085;yc=BK(zc);dome=[(.0088,-.0002),(.0090,.0012),(.0074,.0036),(.0042,.0052),(0,.0057)];K=dict(tone='#948977',rough=.38,tarnish=.8)
        for x,d in((s*.2097,s),(s*.1553,-s)):c+=lay(turn('steel',dome,16,name='bolt',opt=K),((x,yc,zc),(0,1,0),(0,0,d),(d,0,0)) if d>0 else ((x,yc,zc),(0,1,0),(0,0,-1) if 0 else (0,0,-1),(-1,0,0)))
        c+=lay(turn('steel',[(.0075,-.0058),(.0075,.0058)],14,out=None,name='spacer',opt=K),((s*.1820,yc,zc),(0,1,0),(0,0,1),(1,0,0)))
        # The cord that ties the cushion on: round the post, and a small bow gone limp.
        r=np.random.default_rng(seed+s);y0=BK(.452);cd=lambda pts,n_=16:tube('vinyl',pts,.0022,4,n=int(n_*.7),name='tie',opt=dict(cord=1))
        c+=cd([(s*.165,.150,.462),(s*.186,y0+.0215,.458),(s*.2135,y0+.018,.456),(s*.2150,y0-.004,.455),(s*.2125,y0-.0215,.454),(s*.186,y0-.0225,.455),(s*.166,y0-.012,.459)],26)
        k=A(s*.2170,y0-.004,.455);c+=ball('vinyl',tuple(k),.0042,10,7,name='tie',opt=dict(cord=1))
        for q in(-1,1):
            j=r.normal(size=4)*.004;c+=cd([k,k+A(s*.007,q*.010,.004),k+A(s*.010,q*.025+j[0],-.004),k+A(s*.007,q*.031,-.015+j[1]),k+A(s*.004,q*.020,-.012),k],18)+cd([k,k+A(s*.005,q*.007,-.006),k+A(s*.007+j[2]*.4,q*.013,-.024),k+A(s*.004,q*.017+j[3],-.044)],10)
    t=np.linspace(-1,1,9)
    for z,h,d,b in((.795,.090,.015,.026),(.704,.034,.013,.022)):
        pth=np.stack([t*.1885,BK(z)+b*(1-t*t)-.006*0,np.full(9,z)],1);c+=loft('painted',pth,lambda i,u:rrect(d,h-.010*(0 if h<.05 else (abs(u-.5)*2)**6),.0045,2),up=(0,.447,.894),end=.0005,name='back',dens=1.15,opt=P(feet=0))
    c+=bar('painted',(-.187,BK(.098),.098),(.187,BK(.098),.098),.016,.029,.004,up=(0,.4,1),end=.0005,name='stretcher',opt=P(feet=0))+bar('painted',(-.156,.158,.1065),(.156,.158,.1065),.016,.028,.004,up=(0,-.6,1),end=.0005,name='stretcher',opt=P(feet=0))
    c+=bar('painted',(-.187,-.176,.4335),(.187,-.176,.4335),.032,.024,.007,name='front',dens=1.2,opt=P(feet=0,chips=1.3))+bar('painted',(-.165,.166,.4335),(.165,.166,.4335),.030,.024,.004,end=.0005,name='rear',opt=P(feet=0))
    for i in range(7):y=-.138+i*.0445;c+=loft('painted',[(-.166,y,.4385),(.166,y,.4385)],rrect(.0418,.012,.003,1),end=0,name='slat',dens=.6,opt=P(feet=0))
    # The cushion: sat in, its cover creased from the middle to the corners.
    w,d=.348,.340;o=round_poly([(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)],.036,6);o=np.vstack([np.linspace(o[i],o[(i+1)%len(o)],max(1,int(np.ceil(np.linalg.norm(o[(i+1)%len(o)]-o[i])/.035))),endpoint=False) for i in range(len(o))]);rows=[]
    for a,z in((.020,0),(.006,.0015),(.0005,.0065),(0,.0120),(.0012,.0180),(.006,.0238),(.016,.0282)):rows.append(np.c_[inset(o,a),np.full(len(o),z)])
    b=inset(o,.016)
    for k in(.84,.66,.46,.24,0):
        q=b*k;e=np.abs(q)/A(w/2,d/2);zz=.0282+.0050*(1-np.max(e,1)**2)-.0062*np.exp(-((np.abs(q[:,0])-.070)/.060)**2-((q[:,1]-.02)/.085)**2)+.0011*noise3(np.c_[q,q[:,:1]*0+seed],.05,seed);rows.append(np.c_[q,zz])
    R=np.array(rows);cu=grid('vinyl',R,True,loc=R,kind='turn',name='pad',dens=1.25,opt=dict(w=w,d=d))+cap('vinyl',R[0],(0,0,-1),R[0],name='pad',dens=.2)
    for z in(.0065,.0215):cu+=tube('vinyl',np.c_[inset(o,-.0004 if z<.01 else .0026),np.full(len(o),z)][list(range(len(o)))+[0]],.0025,5,cap_=False,name='piping',opt=dict(cord=1))
    c+=cu.move(0,-.005,.4460);c.rot('z',0)
    for p in c:p.var=var
    return c
A_=chair('A',1);B_=chair('B',5).move(3,0,0)
# --- the sash: round the back of the chair, drawn in to a knot behind it, a bow and two ends
def satin():
    g=Set();K=dict(atlas=1);n=A(0,.894,-.447);u_=A(0,.447,.894);C=A(0,BK(.752),.752)
    # Round the posts and rails: x across, t behind (+) or before (-).
    sec=[(-.2145,.0),(-.2100,-.0215),(-.190,-.0260),(-.10,-.0140),(0,-.0070),(.10,-.0140),(.190,-.0260),(.2100,-.0215),(.2145,.0),(.2100,.0225),(.192,.0280),(.12,.0325),(.05,.0345),(0,.0350),(-.05,.0345),(-.12,.0325),(-.192,.0280),(-.2100,.0225),(-.2145,.0)];p=spline(sec,112)[:-1];m=len(p);nv=21;v=np.linspace(-1,1,nv);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    beh=(p[:,1]>.0);wx=np.abs(p[:,0]);H=np.where(beh,np.interp(wx,[0,.012,.05,.12,.19,.2145],[.015,.017,.029,.046,.0560,.0570]),.0570);dz=np.where(beh,-.004,-.012*(1-(wx/.2145)**2));T=np.gradient(p,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];N2=np.c_[T[:,1],-T[:,0]];N2*=np.sign((N2*(p-A(0,.004))).sum())
    P=np.zeros((m,nv,3));L=np.zeros((m,nv,3))
    for i in range(m):
        # As much cloth everywhere: where the band is narrow it stands in deeper folds.
        k=2.1;f=(1.9-H[i]/.057*.9);a=.0012+.0024*f;ph=1.5*np.sin(s[i]*6.5)+.6*np.sin(s[i]*17+1);w=a*(.72*(1+np.sin(v*pi*k+ph+.9*np.sin(v*3+s[i]*7)))+.42*(1+np.sin(v*pi*4.3+2.*np.sin(s[i]*5+v*2)))*np.clip(.5+.7*np.sin(s[i]*11+v*2.),0,1))*(1-.55*np.abs(v)**6);h=v*H[i]+dz[i]+.0022*np.sin(s[i]*17+v*2)
        P[i]=C+A(1,0,0)*p[i,0]+n*p[i,1]+(A(1,0,0)*N2[i,0]+n*N2[i,1])*(w[:,None]+.0005)+u_*h[:,None];L[i]=np.c_[np.full(nv,s[i]),v*.075,np.zeros(nv)]
    G=gridn(P,True,False);out=(P-C);out=out-u_*(out@u_)[...,None];G=G if (G*out).sum()>0 else -G;Pc=np.concatenate([P,P[:1]]);Gc=np.concatenate([G,G[:1]]);Lc=np.concatenate([L,L[:1]+A(s[-1]+.003,0,0)]);uv=Lc[...,:2]
    for a,b in((0,m//3),(m//3,2*m//3),(2*m//3,m)):
        q=slice(a,b+1);g+=grid('satin',Pc[q],False,loc=Lc[q],N=Gc[q],uv=uv[q],name='band',seed=900,**K);g+=grid('satin',Pc[q]-Gc[q]*.0009,False,loc=Lc[q],N=-Gc[q],uv=uv[q],name='bandin',dens=.35,seed=900,**K)
    for nm,l in(('earl',.40),('earr',.38),('taill',.285),('tailr',.36)):
        F=np.load(f'{here}/cathedral_{nm}.npy').astype(float);g+=sheet('satin',lambda U,V:F,F.shape[0]-1,F.shape[1]-1,.0011,None,edge=0,name=nm,dens=1.1,opt=dict(hem=1),**K)
    # The knot: a turn of the same cloth over all of it.
    ko=C+n*.060-u_*.008;t=np.arange(26)/26*2*pi;rows=[]
    for i,y in enumerate(np.linspace(-1,1,20)):
        r=.0325*(1-.97*np.abs(y)**4.2);w=.0019*np.sin(y*9+1.2*np.sin(t+.6)+.4)+.0008*np.sin(y*17+2*np.cos(t));rr=r+w;sk=.0045*np.cos(t);rows.append(ko+A(1,0,0)*(np.cos(t)*rr*.92+.003*y)[:,None]+n*(np.sin(t)*rr*.86)[:,None]+u_*(y*.0310+sk*.8)[:,None])
    R=np.array(rows);g+=grid('satin',R,True,loc=np.stack([np.broadcast_to(np.linspace(-.02,.02,20)[:,None],(20,26)),np.broadcast_to(t*.02,(20,26)),np.zeros((20,26))],-1),name='knot',dens=1.3,**K);return g
SA=satin();SA=SA.move(0,0,0)
for p in SA:p.var='S'
# In the bake the satin is on chair A.
parts=Set(A_+B_+SA);lean=.2;pl=[]
for s in(-1,1):
    for i in range(4):pl.append((s*(1.08+.56*i*np.cos(lean)),.56*i*np.sin(lean)-.03*np.sin(i*1.7+s*2),pi+s*lean+.06*np.sin(i*2.3+s),i,s))
INST={'A':((0,0),[q[:3] for q in pl if (q[3]+(q[4]>0))%2==0]),'B':((3,0),[q[:3] for q in pl if (q[3]+(q[4]>0))%2]),'S':((0,0),[q[:3] for q in pl if q[3]==0])}
def satin_(c,hem=0):
    from mats import fbm,noise,st,hx,mix,full
    n=fbm(c.L,.05,801,3);f=noise(c.L,(.012,max(c.px,.0006),1),802);col=hx('#efd2a6')*(1+.02*n+.012*f)[:,None];cav=1-st(c.ao,.08,.75);col=col*(1-.34*cav[:,None]*np.array([.92,1,1.08],np.float32));h=.000012*f+.00025*fbm(c.L,.018,803,3)
    if hem:
        w=np.abs(c.L[:,1]).max();d=w-np.abs(c.L[:,1]);l=st(-np.abs(d-.006),-.0009,-.0002);col=col*(1-.10*l)[:,None];h=h-.00015*l
    return col.astype(np.float32),np.clip(.27+.03*n+.04*f+.18*cav,.2,.8).astype(np.float32),full(c,0),h.astype(np.float32)
def vinyl(c,cord=0,w=.348,d=.34):
    from mats import fbm,noise,cells,st,hx,mix,full
    n=fbm(c.P,.05,811,3);dd,ww=cells(c.L,.0021,812);g=st(dd,.25,.6);col=hx('#3a3739')*(1+.07*n-.05*g)[:,None];r=.44+.06*n+.05*g;h=-.00005*g
    if not cord:
        # Creases, fine and many, where it gives.
        q=c.L+.006*np.stack([noise(c.L,.02,1),noise(c.L,.02,2),0*n],1);a=np.arctan2(q[:,1],q[:,0]);cr=st(-np.abs(noise(np.stack([a*.10,np.hypot(q[:,0],q[:,1]),0*a],1).astype(np.float32),(.0055,.06,1),813)),-.13,0)*st(np.hypot(q[:,0],q[:,1]),.05,.13)*st(fbm(c.L,.04,814,2),-.2,.8);h=h-.00025*cr;e=st(c.edge+.15*n,.14,.5)+.35*st(n,.4,1.5);col=mix(col,hx('#6a6562'),np.clip(.35*e+.15*cr,0,1));r=r+.10*e
    dust=st(c.N[:,2],.6,1)*st(n,-.2,1.6);col=mix(col,hx('#8a8177'),.12*dust);col=col*(1-.45*(1-st(c.ao,.08,.6)))[:,None];return col.astype(np.float32),np.clip(r+.12*dust,.2,.9).astype(np.float32),full(c,0),h.astype(np.float32)
PAINT=dict(satin=satin_,vinyl=vinyl)
