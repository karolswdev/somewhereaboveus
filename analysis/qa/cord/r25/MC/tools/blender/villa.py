# The packed case by the door, a mackintosh thrown over it; after villa/concept. No wheels, no pulled-out handle: it is 1978.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from paint import *
start();rn=np.random.default_rng(5)
def pebble(s,d):
    z=s.n('TexVoronoi',feature='SMOOTH_F1');s.link(s.pos(),z.inputs[0]);z.inputs['Scale'].default_value=520;h=s.m('MULTIPLY',z.outputs['Distance'],-.00042);d['height']=h if d['height'] is None else s.m('ADD',d['height'],h)
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);y=p.outputs[2]      # knocked about low down
    q=s.noise(60,detail=9,rough=.72,stretch=(1,1,.6));v=s.m('ADD',q,s.ramp(y,.02,.10,.055,-.03));f=s.ramp(v,.675,.69);d['col']=s.mix(f,d['col'],lin('#b89c76'));d['rough']=s.lerp(f,d['rough'],.8);d['height']=s.m('ADD',d['height'],s.m('MULTIPLY',f,-.0003))
    d['col']=s.mix(s.m('MULTIPLY',s.ramp(y,.02,.12,.35,0),s.ramp(s.noise(14,detail=5),.35,.65)),d['col'],lin('#5b5348'))
surface('shell','#496473',rough=.44,mottle=.07,mscale=6,chips=('#b89c76',1.0,.012),scratch=('#a9b2b0',.8),dirt=('#1c2226',.6,.015),hook=pebble,dust=('#8f9490',.08))
def crackle(s,d):
    z=s.n('TexVoronoi',feature='DISTANCE_TO_EDGE');s.link(s.pos(),z.inputs[0]);z.inputs['Scale'].default_value=210;f=s.ramp(z.outputs[0],.0,.10,1,0);f=s.m('MULTIPLY',f,s.ramp(s.noise(30,detail=3),.40,.62));d['col']=s.mix(s.m('MULTIPLY',f,.45),d['col'],lin('#a8623a'));d['height']=s.m('MULTIPLY',f,-.00022) if d['height'] is None else s.m('ADD',d['height'],s.m('MULTIPLY',f,-.00022))
L=dict(tex='brown_leather',size=.55,keep=.35,k=1.1,rough=.46,rtex=.4,nor=.8,mottle=.16,mscale=22,edge=('#ae7045',.8,.0022,.6,0),dirt=('#27120a',.85,.010))
surface('hide','#6f3d27',hook=crackle,**L)
surface('strap','#6b3a25',hook=also(crackle,stitched((.0033,.0312),.0052,'#d2a16b',.0013)),**L)
surface('grip','#66351f',hook=also(crackle,stitched((.012,.036),.0052,'#d2a16b',.0013)),**{**L,'rough':.34})
surface('nickel','#b9b0a3',rough=.30,metal=1.,mottle=.08,mscale=50,dirt=('#4a3d30',.55,.005),scratch=('#6f665a',.6),bump=[(90,.0001)])
surface('brass','#94703f',rough=.38,metal=1.,mottle=.25,mscale=70,dirt=('#2f1f10',.85,.006))
surface('dark','#1d1a18',rough=.7)
def twill(s,d):
    a,b=tileuv(s);h=s.m('SINE',s.m('MULTIPLY',s.m('ADD',a,s.m('MULTIPLY',b,.9)),2*pi/.0019));d['height']=s.m('MULTIPLY',h,.00010) if d['height'] is None else s.m('ADD',d['height'],s.m('MULTIPLY',h,.00010));d['col']=s.scale(d['col'],s.ramp(h,-1,1,.95,1.04))
    g=s.ramp(s.noise(3.2,detail=6,rough=.6),.52,.75);d['col']=s.mix(s.m('MULTIPLY',g,.20),d['col'],lin('#8f7a5c'))
C_=dict(rough=.88,mottle=.05,mscale=7,dirt=('#7d6646',.22,.02),bump=[(35,.0009),(110,.0002)])
surface('mac','#bfa582',hook=twill,**C_)
def hemmed(*lines):return also(twill,stitched(lines,.0042,'#d9c4a2',.0010,depth=.00025))
surface('collar','#bfa582',hook=hemmed(.0055,.0095),**C_);surface('cuffed','#bfa582',hook=hemmed(.0045,.029,.033),**C_)
surface('beltcloth','#bca17d',hook=hemmed(.0045,.0085,.0405,.0445),**C_)
surface('placket','#c0a683',hook=hemmed(.004,.066),**C_)
surface('lining','#7d6a4f',rough=.6,mottle=.08,mscale=10)
surface('horn','#5b3c28',rough=.28,mottle=.5,mscale=160);surface('resin','#432c22',rough=.30,mottle=.45,mscale=70,edge=('#7a5a44',.4,.002,.3,0))
# ------------------------------------------------------------------ the case
node('case');W,H,D,y0=.460,.647,.270,.013;cy=y0+H/2;r=.032
body=cushion('shell',(0,cy,0),(W,H,D),r,(10,14,6),6)
rr=lambda w,h,rad,k=8:rnd([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],rad,k)
def ringxy(e,k=8):p=rr(W+2*e,H+2*e,r+e,k);return np.c_[p[:,0],p[:,1]+cy,0*p[:,0]]
def ringxz(e,y,k=8):p=rr(W+2*e,D+2*e,r+e,k);return np.c_[p[:,0],0*p[:,0]+y,-p[:,1]]
for s in(-1,1):sweep('nickel',[(s*.0012,-.001),(s*.0112,-.001),(s*.0112,.0012),(s*.0098,.0026),(s*.0075,.0030),(s*.0062,.0024),(s*.0049,.0030),(s*.0026,.0026),(s*.0012,.0012)],ringxy(0),(0,0,1),closed=True,sharp=40)
sweep('dark',[(-.0016,-.002),(.0016,-.002),(.0016,.0008),(-.0016,.0008)],ringxy(0),(0,0,1),closed=True,dens=.4)
h=A3([W,H,D])/2-r
def sdf(p):q=np.abs(p-[0,cy,0])-h;return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def hit(o,d,t):
    a=np.zeros(d.shape[:-1]);b=a+.4
    for _ in range(40):m=(a+b)/2;f=sdf(o+d*m[...,None])>t;b=np.where(f,m,b);a=np.where(f,a,m)
    return o+d*b[...,None]
def nrm(p):e=1e-4;return (lambda g:g/np.linalg.norm(g,axis=-1,keepdims=True))(np.stack([sdf(p+np.eye(3)[i]*e)-sdf(p-np.eye(3)[i]*e) for i in range(3)],-1))
for sx in(-1,1):
    for sy in(-1,1):
        for sz in(-1,1):
            sg=A3([sx,sy,sz]);o=A3([0,cy,0])+sg*(A3([W,H,D])/2-.052);n=sg/3**.5;e1=A3([sx,0,0]);e1=e1-n*(e1@n);e1/=np.linalg.norm(e1);e2=np.cross(n,e1)
            th=np.linspace(0,2*pi,49)[:-1];mx=1.02+.20*np.cos(3*(th-pi));V_=np.r_[0,.12,.28,.45,.62,.78,.90,.96,.985,1.];lift=np.r_[0,0,0,0,0,0,0,.0006,.0003,-.0024]
            P=np.stack([hit(o,(np.cos(mx*v)[:,None]*n+np.sin(mx*v)[:,None]*(np.cos(th)[:,None]*e1+np.sin(th)[:,None]*e2)),.0025+l) for v,l in zip(V_,lift)],1)
            p=grid('hide',P,cu=True,sharp=60,flip=True,dens=2.);
            c=np.mean((vnorm(p)*(p.v-o)).sum(1))
            if c<0:p.f=[q[::-1] for q in p.f];p.uv=np.vstack([p.uv[a:b][::-1] for a,b in spans(p)])
            for t0 in(pi/3,pi,5*pi/3):
                for dt in(-.44,-.15,.15,.44):
                    t=t0+dt;m=(1.02+.20*math.cos(3*(t-pi)))*.86;q=hit(o,(math.cos(m)*n+math.sin(m)*(math.cos(t)*e1+math.sin(t)*e2))[None],.0025)[0];lathe('brass',[(.0046,-.0004),(.0045,.0006),(.0036,.0015),(.0018,.0020),(0,.0021)],10,q,nrm(q[None])[0],sharp=50,dens=2.5)
for sx in(-1,1):
    for sz in(-1,1):lathe('nickel',[(0,0),(.0105,0),(.0135,.0025),(.0143,.006),(.0135,.0098),(.0110,.0118),(.0085,.0138),(.0085,.020)],28,(sx*.178,0,sz*.098))
# two straps, right round; the tongue end runs on under its keeper
sw=.0345
for y in(.200,.470):
    sec=[(-sw/2,.0002),(sw/2,.0002),(sw/2,.0022),(sw/2-.0012,.0032),(-sw/2+.0012,.0032),(-sw/2,.0022)][::1];path=ringxz(0,y)
    p=sweep('strap',[(a,b) for a,b in sec],path,(0,1,0),closed=True,sharp=50,dens=2.6);p.off=np.zeros(2);p.auv=p.uv.copy()
    # its face must carry the stitches: v is laid from the face's own edge
    lens=np.linalg.norm(np.diff(np.vstack([sec,sec[:1]]),axis=0),axis=1);start_=lens[:3].sum();tot=lens.sum()
    v=p.uv[:,1];p.uv=np.c_[p.uv[:,0],np.where(np.ptp([0,1]),np.abs(v-start_-0.0)*1.,v)]
    bx,zf=.140,D/2+.0032
    q=cushion('strap',(bx-.004,y,zf+.0016),(.118,.0335,.0030),.0012,(12,3,1),2,lambda v,u:np.c_[v[:,0],v[:,1]*(1-.55*smooth(v[:,0],.044,.059)),v[:,2]+.0008*np.sin(u[:,0]*3)],dens=2.6);q.off=np.zeros(2);q.uv=np.c_[q.uv[:,0],q.uv[:,1]+sw/2]
    fr=rr(.052,.047,.009,5);tube('nickel',np.c_[bx-.012+fr[:,0],y+fr[:,1],np.full(len(fr),zf+.0044)],.0035,12,closed=True,dens=2)
    tube('nickel',[[bx-.0335,y,zf+.0055],[bx-.028,y,zf+.0072],[bx-.008,y,zf+.0062],[bx+.0120,y,zf+.0055]],.0021,8,3,dens=2)
    k=rr(.0085,.0395,.003,3);sweep('hide',[(-.008,0),(.008,0),(.008,.0016),(-.008,.0016)],np.c_[np.full(len(k),bx+.030),y+k[:,1],zf-.001+k[:,0]+.0015],(1,0,0),closed=True,sharp=50,dens=2.5)
    for i in range(-3,4):
        if i not in(-1,0):x=bx-.012+i*.022;z=zf+(.0032 if i>-2 else .0002);lathe('dark',[(.0027,0),(.0022,.0002),(0,.0001)],12,(x,y,z),'z',dens=1.5)
# latches and grip on the right, hinges on the left
def plate(m,c,w,h,t,rad,**k):p=prism(m,rr(w,h,rad,4),t,.0008,2,**k);p.rot('y',pi/2).move(*c);return p
X=W/2
for y in(.130,.545):
    for s in(-1,1):
        plate('nickel',(X+.0035,y,s*.0245),.040,.044,.0035,.006,dens=2)
        for t in(-1,1):lathe('nickel',[(.0040,0),(.0038,.0012),(.0024,.0022),(0,.0025)],14,(X+.0050,y+t*.0165,s*.0375),'x',sharp=50,dens=2)
    p=cushion('nickel',(X+.0088,y,.002),(.0070,.0225,.064),.0030,(1,2,4),3,dens=2.4)
    lathe('nickel',[(0,0),(.0073,0),(.0073,.0010),(.0064,.0016),(0,.0018)],24,(X+.0118,y,.0225),'x',sharp=40,dens=2)
    for t in(-1,1):lathe('nickel',[(0,-.0085),(.0042,-.0085),(.0042,.0085),(0,.0085)],14,(X+.0062,y+t*.0165,0),'y',dens=1.5)
    for s in(-1,1):plate('nickel',(-X-.0032,y,s*.018),.032,.060,.0028,.004,dens=.8);[lathe('nickel',[(.0034,0),(.0030,.0012),(0,.0018)],12,(-X-.0046,y+t*.020,s*.0235),'-x',dens=.8) for t in(-1,1)]
    for i in range(5):lathe('nickel',[(0,.0),(.0050,0),(.0050,.0115),(0,.0115)],16,(-X-.0058,y-.030+i*.0121,0),dens=.8)
zg=-.062
for y in(.247,.425):
    plate('nickel',(X+.0022,y,zg),.040,.044,.0036,.004,dens=2);s=1 if y>.33 else -1
    for t in(-1,1):lathe('nickel',[(.0042,0),(.0040,.0012),(.0024,.0024),(0,.0027)],14,(X+.0038,y+s*.0125,zg+t*.0105),'x',sharp=50,dens=2)
    k=rr(.0125,.031,.0055,4);tube('brass',np.c_[X+.0085+k[:,0],np.full(len(k),y-s*.012),zg+k[:,1]],.0023,8,closed=True,dens=2)
gp=spline([[X+.012,.256,zg],[X+.022,.263,zg],[X+.034,.280,zg],[X+.040,.310,zg],[X+.0415,.336,zg],[X+.040,.362,zg],[X+.034,.392,zg],[X+.022,.409,zg],[X+.012,.416,zg]],4)
def gsec(t):f=1-.35*(1-smooth(t,0,.14))-.35*smooth(t,.86,1);return circle(.0165*f,18,.0085*f)
t_,N_,B_=frames(gp,ref=(0,0,1));P=np.array([c+np.outer(q[:,0],n)+np.outer(q[:,1],b) for c,n,b,q in zip(gp,N_,B_,[gsec(t) for t in np.linspace(0,1,len(gp))])]);p=grid('grip',P,cv=True,flip=True,sharp=60,caps=(1,1),dens=2.6);p.off=np.zeros(2)
case=list(parts)
# ------------------------------------------------------------------ the mackintosh
atlas('coat');node('coat');top=y0+H
hard=[Part('dark',body.v,body.f,body.uv,add=False)]
# the body of it, folded in four on the lid: each fold a soft flat roll of doubled cloth that sags over the edge of the case
from mathutils.noise import noise as N3
def ns3(v,s_,seed):return np.array([N3(Vector((q[0]*s_[0]+seed*7.3,q[1]*s_[1]+seed*3.1,q[2]*s_[2]+seed*1.7))) for q in v])
layers=[];ytop=top
for i,(wx,wz,th,ox,oz,yaw) in enumerate(((.474,.290,.030,.002,.000,.00),(.455,.304,.022,.016,.004,.03),(.488,.284,.034,-.004,.006,-.03),(.436,.298,.026,.018,-.004,.02))):
    y=ytop+th/2-(.0015,.0075,.0090,.0080)[i]
    def shp(v,u,i=i,th=th,ox=ox,oz=oz,y=y):
        w=v.copy();x,yy,z=v.T;f=.5+.5*np.sign(yy)
        # creases run in from the folded edges; the cloth between them is full
        n1=ns3(v,(9,2,16),i+1);n2=ns3(v,(26,4,9),i+5);cr=np.abs(ns3(v,(12,1,5),i+9));edge=smooth(np.abs(x),.12,.24)
        w[:,1]=yy*(1.+.5*n1+.30*n2)-.010*np.exp(-(cr/.05)**2)*np.sign(yy)*(.35+.65*edge)*(np.abs(yy)>th*.2)
        w[:,0]+=.012*ns3(v,(1,30,14),i+2)*edge*np.sign(x);w[:,2]+=.008*ns3(v,(13,30,1),i+3)*smooth(np.abs(z),.08,.14)*np.sign(z)
        w[:,1]-=.55*np.maximum(0,np.abs(w[:,0]+ox)-.196)**1.25*(1+.3*i);w[:,1]-=.5*np.maximum(0,np.abs(w[:,2]+oz)-.108)**1.3
        return w
    p=cushion('mac',(ox,y,oz),(wx,th,wz),th*.49,(34,1,20),4,shp,grain=0,rot=('y',yaw),dens=(.35,.5,.6,1.)[i]);layers.append(p);ytop=max(ytop,y+th/2-.004)
C=np.vstack([p.v for p in layers])
# how high the pile stands, seen from above
def height(x,z,ps):
    best=top
    from mathutils.bvhtree import BVHTree
    for t in ps:
        h_=t.ray_cast(Vector((x,1.5,z)),Vector((0,-1,0)))
        if h_[0]:best=max(best,h_[0].y)
    return best
from mathutils.bvhtree import BVHTree
tree=lambda p:BVHTree.FromPolygons([tuple(v) for v in p.v],p.f)
trees=[tree(p) for p in layers];ht=np.array([[height(x,z,trees) for x in np.linspace(-.2,.2,9)] for z in(-.1,0,.1)]);print('PILE',ht.round(3))
# the front of it, turned over the edge: placket and buttons
def over(x0,x1,nx,z0,drop,gap,ny=30,yaw=0.):
    """A strip starting on the pile at z0, over the front, down by `drop`."""
    zf=max(D/2,C[...,2].max())+gap+.006;hs=max(height(x,z,trees) for x in np.linspace(x0,x1,5) for z in(-.05,0,.05,.1,.14))+gap;R=.035;a=zf-R-z0;l=a+R*pi/2+drop;P=[]
    for x in np.linspace(x0,x1,nx):
        row=[]
        for t in np.linspace(0,l,ny):
            if t<a:q=[x,hs,z0+t]
            elif t<a+R*pi/2:w=(t-a)/R;q=[x,hs-R+R*math.cos(w),zf-R+R*math.sin(w)]
            else:q=[x,hs-R-(t-a-R*pi/2),zf]
            row.append(q)
        P.append(row)
    return A3(P),l
def over_(x0,x1,nx,ny,z0,drop,gap):
    zf=np.quantile(C[:,2],.995)+gap;R=.034;hs=max(height(x,z,trees) for x in np.linspace(x0,x1,7) for z in(0,.05,.10))+gap;a=zf-R-z0;l=a+R*pi/2+drop;P=np.zeros((nx,ny,3));f_=lambda e,w:math.exp(-(e/w)**2)
    for i,k in enumerate(np.linspace(0,1,nx)):
        for j,t in enumerate(np.linspace(0,l,ny)):
            hh=height(x0+k*(x1-x0),z0+min(t,a-.01),trees)+gap
            if t<a:c=A3([0,hs*smooth(t/a,.3,1)+hh*(1-smooth(t/a,.3,1)),z0+t]);o=A3([0,1,0])
            elif t<a+R*pi/2:w=(t-a)/R;c=A3([0,hs-R+R*math.cos(w),zf-R+R*math.sin(w)]);o=A3([0,math.cos(w),math.sin(w)])
            else:q_=t-a-R*pi/2;c=A3([0,hs-R-q_,zf-.10*q_]);o=A3([0,0,1.])
            dn=smooth(t,a*.55,a+.10);e=k-.34
            # drawn from the button toward the right-hand fold, and hanging in two soft pipes from it
            fo=.012*f_(k-.62-.30*(t-a),.085)+.015*f_(k-.86-.22*(t-a),.075)-.004*f_(k-.74-.26*(t-a),.05)+.006*f_(k-.05,.06)
            br=.004*math.sin((t-a)*70-k*7)*smooth(k,.45,.7)*f_(t-a-.03,.07)
            P[i,j]=c+[x0+k*(x1-x0)+.030*max(0,e)*dn-.012*(1-k)*dn-.085*smooth(k,.62,1.)*smooth(t,a+.02,l)**1.3,-.020*smooth(k,.55,1.)*smooth(t,a,l)*-1.,0]+o*(fo*dn+br)
    return P,l
F,l=over_(-.095,.175,44,36,-.055,.135,.0045)
nx,ny=F.shape[:2];uvf=np.stack(np.meshgrid(np.linspace(0,.275,nx),l-np.linspace(0,l,ny),indexing='ij'),-1);p=grid('cuffed',F,uv=uvf,sharp=180);p.off=np.zeros(2);thicken(p,.0022,.5)
i0,i1=8,20;n=vnorm(Part('mac',F.reshape(-1,3),[(a*ny+b,(a+1)*ny+b,(a+1)*ny+b+1,a*ny+b+1) for a in range(nx-1) for b in range(ny-1)],np.zeros((1,2)),add=False)).reshape(nx,ny,3);sg=1 if n[:,-5:].mean((0,1))[2]>0 else -1;n*=sg
Q=F[i0:i1+1]+n[i0:i1+1]*.0030;uvq=np.stack(np.meshgrid(np.linspace(0,.070,i1-i0+1),np.linspace(0,l,ny),indexing='ij'),-1)[...,::-1];p=grid('placket',Q,uv=uvq,sharp=180,flip=sg<0,dens=2.2);p.off=np.zeros(2);thicken(p,.0026,.5)
def button(o,n,up,R=.0128):
    n=A3(n)/np.linalg.norm(n);b=np.cross(up,n);b/=np.linalg.norm(b);t=np.cross(n,b)
    with Group() as g:
        lathe('horn',[(R*.80,.0),(R,.0008),(R*1.0,.0026),(R*.90,.0036),(R*.78,.0034),(R*.68,.0024),(0,.0023)],28,sharp=60,dens=4)
        for q in range(4):lathe('dark',[(.0014,.0024),(0,.0026)],8,(.0030*math.cos(q*pi/2+pi/4),.0,.0030*math.sin(q*pi/2+pi/4)),dens=2)
        tube('brass',[[-.002,.0026,-.002],[0,.0034,0],[.002,.0026,.002]],.0006,5,3).set(mat='thread');tube('brass',[[-.002,.0026,.002],[0,.0036,0],[.002,.0026,-.002]],.0006,5,3).set(mat='thread')
    g.basis(A3(o)+n*.0004,b,n,t)
    # its hole, worked round with thread
    tube('thread',[A3(o)+b*R*.95+n*.0006,A3(o)+b*(R+.014)+n*.0006],.0011,6,dens=3)
surface('thread','#a47c46',rough=.8,bump=[(900,.0002)])
for j in(ny-8,ny-19):button(Q[(i1-i0)//2,j],n[(i0+i1)//2,j],-(Q[(i1-i0)//2,min(j+1,ny-1)]-Q[(i1-i0)//2,j-1]))
fr=[None,Part('mac',F.reshape(-1,3),[(a*ny+b,(a+1)*ny+b,(a+1)*ny+b+1,a*ny+b+1) for a in range(nx-1) for b in range(ny-1)],np.zeros((1,2)),add=False)];trees.append(tree(fr[1]))
# the collar: a stand round the neck and a fall that turns over it, its two points to the front
nu,nv=61,17;th=np.linspace(-2.72,2.72,nu);P=np.zeros((nu,nv,3));cx,cz=.008,.010
ys0=max(height(cx+.07*math.sin(t),cz-.055*math.cos(t),trees) for t in th);uvc=np.zeros((nu,nv,2));zs_=float(np.quantile(C[:,2],.995))+.0045-.034;Rw=.034+.012
def lay_(q):
    """Beyond the front of the pile what lies on it turns down over the edge."""
    s=q[2]-zs_
    if s<=0:return q
    a=min(s/Rw,pi/2);rest=max(0,s-Rw*pi/2);return A3([q[0],q[1]-Rw*(1-math.cos(a))-rest,zs_+Rw*math.sin(a)])
Qo=spline([[-.086,.136],[-.113,.070],[-.127,.004],[-.098,-.078],[0,-.112],[.098,-.078],[.127,.004],[.113,.070],[.086,.136]],16);Lq=clen(Qo);Qo=np.c_[np.interp(np.linspace(0,Lq[-1],nu),Lq,Qo[:,0]),np.interp(np.linspace(0,Lq[-1],nu),Lq,Qo[:,1])]
for i,t in enumerate(th):
    e=abs(t)/2.72;d=A3([math.sin(t),0,-math.cos(t)]);o=A3([cx,0,cz])+d*A3([.074,0,.060]);st=.050*(1-.40*smooth(e,.55,1));tip=A3([cx+Qo[i,0],0,cz+Qo[i,1]]);f=np.linalg.norm(tip-o);tot=st+.014+f
    for j,v in enumerate(np.linspace(0,1,nv)):
        s_=v*tot;yb=ys0-.004;top_=o+d*(.10*st+.009)
        if s_<st:q=o+[0,yb+s_,0]+d*.10*s_
        elif s_<st+.014:w=(s_-st)/.014*pi;q=o+d*(.10*st+.0045*(1-math.cos(w)))+[0,yb+st+.0045*math.sin(w),0]
        else:k=min(1.,(s_-st-.014)/f);y=ys0+.0150+(yb+st-ys0-.0150)*(1-k)**1.8;q=top_+(tip-top_)*k+[0,y,0]
        P[i,j]=lay_(q);uvc[i,j]=[t*.075,tot-s_]
P=relax(P,2,.35);p=grid('collar',P,uv=uvc,sharp=180,dens=1.8);p.off=np.zeros(2)
nn=vnorm(p);k_=(nu//2)*nv+nv-2
if (nn[k_]@A3([0,.5,-1.]))<0:p.f=[q[::-1] for q in p.f];p.uv=np.vstack([p.uv[a:b][::-1] for a,b in spans(p)])
thicken(p,.0024,.6)
# a sleeve, let hang down the front on the left
nr,nq=40,60;Ls=.60;ph=np.linspace(0,2*pi,nr,endpoint=False);zf=max(D/2,np.quantile(C[:,2],.98),np.quantile(F[:12,:,2],.9))+.004;xs=-.150;R=.042;hs=max(height(x,z,trees) for x in(-.2,-.15,-.1) for z in(0,.05,.1))+.001;z0=-.045;a=zf-R-z0
S=np.zeros((nr,nq,3));f_=lambda e,w:np.exp(-(e/w)**2)
for j,t in enumerate(np.linspace(0,Ls,nq)):
    sink=.030*(1-smooth(t,0,.09))
    if t<a:c=A3([0,hs-sink,z0+t]);o=A3([0,1,0])
    elif t<a+R*pi/2:w=(t-a)/R;c=A3([0,hs-R+R*math.cos(w),zf-R+R*math.sin(w)]);o=A3([0,math.cos(w),math.sin(w)])
    else:q_=t-a-R*pi/2;c=A3([0,hs-R-q_,zf-.018*smooth(q_,0,.22)]);o=A3([0,0,1.])
    dn=smooth(t,a,a+.14);wx=np.interp(t,[0,.1,.25,Ls-.05,Ls],[.094,.098,.090,.066,.067]);tk=.0165-.003*dn
    for i,q in enumerate(ph):
        k=math.cos(q);up_=math.sin(q)>0
        # long soft folds falling from the shoulder, and the creases where it breaks over the edge
        fo=.0085*f_(k-.42+1.1*(t-.2),.24)+.0070*f_(k+.38+.55*(t-.2),.20)-.003*f_(k-.02+.8*(t-.2),.18)
        br=(.0055*math.sin((t-a)*95+k*2.6)*f_(t-a-.035,.075)+.0035*math.sin(t*62+k*4+1)*f_(t-a-.25,.10))
        cu=1-smooth(t,Ls-.055,Ls-.03)*.8
        S[i,j]=c+[xs+wx*(abs(k)**.86*np.sign(k))+.018*(t-a)*dn+.004*math.sin(t*16),0,0]+o*(tk*(1+math.sin(q))+((fo*dn+br)*cu if up_ else 0)*math.sin(q)**.5 if up_ else tk*(1+math.sin(q)))
uvs=np.stack(np.meshgrid(np.linspace(0,.34,nr+1),Ls-np.linspace(0,Ls,nq),indexing='ij'),-1);p=grid('cuffed',S,cu=True,uv=uvs,sharp=180);p.off=np.zeros(2)
c=S.mean(0)
if np.mean([(vnorm(p).reshape(-1,3)[i]@(p.v[i]-c[i%nq])) for i in range(0,len(p.v),7)])<0:p.f=[q[::-1] for q in p.f];p.uv=np.vstack([p.uv[a_:b_][::-1] for a_,b_ in spans(p)])
nI=vnorm(p)[:nr*nq].reshape(nr,nq,3);q=grid('lining',np.stack([S[:,-1],S[:,-1]-nI[:,-2]*.0028,S[:,-4]-nI[:,-4]*.0035,S[:,-14]-nI[:,-14]*.0035],1),cu=True,sharp=60,dens=.5)
if (vnorm(q)[2::4]*(S[:,-4]-S[:,-4].mean(0))).sum(1).mean()>0:q.f=[g[::-1] for g in q.f];q.uv=np.vstack([q.uv[a_:b_][::-1] for a_,b_ in spans(q)])
# its tab, with a button
ns=vnorm(p).reshape(nr,nq,3) if len(p.v)==nr*nq else None
j=nq-12;front=[i for i in range(nr) if ns[i,j]@A3([0,0,1])>.55 and S[i,j,2]>S[:,j,2].mean()];front.sort(key=lambda i:S[i,j,0]);print('TAB',len(front))
if len(front)>4:
    T1=A3([[S[i,j+k_]+ns[i,j+k_]*.0036 for k_ in(-3,-2,0,2,3)] for i in front]);T1=np.stack([spline(T1[:,b],3) for b in range(5)],1);m_=T1.mean(1,keepdims=True)
    for i_ in range(6):T1[i_]=m_[i_]+(T1[i_]-m_[i_])*(.10+.15*i_)          # its pointed end
    uvt=np.stack(np.meshgrid(np.linspace(0,.13,len(T1)),np.linspace(0,.049,5),indexing='ij'),-1);q=grid('beltcloth',T1,uv=uvt,sharp=180,dens=2.4);q.off=np.zeros(2)
    if vnorm(q)[:,2].mean()<0:q.flip()
    thicken(q,.0028,.5);button(T1[9].mean(0)+[0,0,.0012],[0,0,1],[0,1,0],.0105)
# the belt, slipped out of one loop
zb=D/2+.0105;yt=float(F[(i0+i1)//2,-1,1])+.045;bx=-.012;ys=np.linspace(yt,.150,44);B=np.array([[[bx+w*.0245*(1 if y>.172 else max(.06,(y-.150)/.022))+.004*math.sin(y*9),y,zb-.0050*(1-smooth(yt-y,.02,.09))+.0045*math.sin(y*13+1)*smooth(yt-y,.03,.12)+.0006*math.sin(w*5)] for w in np.linspace(-1,1,9)] for y in ys]);uvb=np.stack(np.meshgrid(yt-ys,np.linspace(0,.049,9),indexing='ij'),-1)
p=grid('beltcloth',B,uv=uvb,sharp=180,dens=2.2);p.off=np.zeros(2)
if vnorm(p)[:,2].mean()<0:p.f=[g[::-1] for g in p.f];p.uv=np.vstack([p.uv[a_:b_][::-1] for a_,b_ in spans(p)])
thicken(p,.0030,.4)
yb=.300;zq=zb+.0045*math.sin(yb*13+1);k=rr(.066,.050,.009,5);sweep('resin',rnd([[-.0035,-.0028],[.0035,-.0028],[.0035,.0028],[-.0035,.0028]],.0020,3),np.c_[bx+.002+k[:,0],yb+k[:,1],np.full(len(k),zq+.0045)],(0,0,1),closed=True,sharp=60,dens=2)
for s in(-1,1):tube('brass',[[bx+.002,yb+s*.021,zq+.0068],[bx+.002,yb+s*.012,zq+.0072],[bx+.002,yb+s*.006,zq+.0050]],.0016,7,3,dens=2)
finish(sys.argv[sys.argv.index('--')+1],sizes={'a':2048,'coat':1536},aodist=.10,q=78)
