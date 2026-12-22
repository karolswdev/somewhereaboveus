# The room below, after concepts/room, in the places disc.ts keeps: window left of the middle, desk right, door far left.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from paint import *
start()
R_=lambda x0,y0,x1,y1,z:[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]]
up,ZZ=(0,1,0),(0,0,1)
# ------------------------------------------------------------------ surfaces
def floor_hook(s,d):
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);x,y=p.outputs[0],p.outputs[1]
    # nails: two to a board over every joist
    a=s.m('SUBTRACT',s.m('FRACT',s.m('DIVIDE',s.m('ADD',s.m('ADD',x,10.13),s.m('MULTIPLY',s.noise(1.,at=s.pos((.4,7.93,1)),detail=0),.06)),.52)),.5);a=s.m('MULTIPLY',a,.52);v=s.m('MULTIPLY',s.m('FRACT',s.m('DIVIDE',s.m('ADD',y,10*.126),.126)),.126);b=s.m('SUBTRACT',s.m('ABSOLUTE',s.m('SUBTRACT',v,.063)),.036)
    r=s.m('SQRT',s.m('ADD',s.m('MULTIPLY',a,a),s.m('MULTIPLY',b,b)));keep_=s.m('GREATER_THAN',s.noise(1.,at=s.pos((5.77,24.,1)),detail=0),.47);f=s.m('MULTIPLY',s.ramp(r,.0030,.0044,1,0),keep_);d['col']=s.mix(f,d['col'],lin('#2a2320'));halo=s.m('MULTIPLY',s.ramp(r,.0035,.009,.40,0),keep_);d['col']=s.mix(halo,d['col'],lin('#241a15'));d['height']=s.m('ADD',d['height'],s.m('MULTIPLY',f,-.0008));d['rough']=s.lerp(f,d['rough'],.45)
    # walked on: paler and smoother where people come and go; darker where nobody does
    w=s.ramp(s.noise(1.15,detail=3),.40,.66);d['col']=s.mix(s.m('MULTIPLY',w,.42),d['col'],s.scale(d['col'],1.55));d['rough']=s.m('SUBTRACT',d['rough'],s.m('MULTIPLY',w,.10))
    g=s.ramp(s.noise(3.1,detail=6,rough=.7),.52,.72);d['col']=s.scale(d['col'],s.lerp(g,1.,.72))
    sc=s.noise(9,detail=2,stretch=(1,18,1));sc=s.ramp(sc,.735,.76);d['col']=s.mix(s.m('MULTIPLY',sc,.35),d['col'],lin('#a98662'))
def tone(lo,hi,seed=0):
    """Every board its own tone: picked by where its uv was set down."""
    return lambda s,d:None
surface('boards','#4e3723','walnut_veneer',.62,turn=True,keep=.6,k=2.2,rough=.38,rtex=.9,nor=1.4,mottle=.16,mscale=4,dirt=('#1a120e',.95,.02),bump=[(55,.0004,(.25,7,1))],hook=floor_hook,grain=('#1b0f08',.75))
def ring(s,d):
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);x,y,z=p.outputs
    dx,dy=s.m('SUBTRACT',x,1.50),s.m('SUBTRACT',y,1.312);r=s.m('SQRT',s.m('ADD',s.m('MULTIPLY',dx,dx),s.m('MULTIPLY',dy,dy)));f=s.m('MULTIPLY',s.ramp(s.m('ABSOLUTE',s.m('SUBTRACT',r,.0415)),.0012,.0042,1,0),s.ramp(s.noise(24,detail=3),.30,.52,.0,.85));f=s.m('MULTIPLY',f,s.m('GREATER_THAN',z,.745));d['col']=s.mix(f,d['col'],lin('#3a1d0c'))
    # where forearms rub, the varnish is thin
    g=s.m('MULTIPLY',s.ramp(y,1.20,1.36,1,0),s.ramp(s.noise(6,detail=5),.42,.66));d['col']=s.mix(s.m('MULTIPLY',g,.45),d['col'],lin('#b98256'));d['rough']=s.m('ADD',d['rough'],s.m('MULTIPLY',g,.12))
surface('desktop','#7f4f2b','teak_veneer',.80,keep=.7,k=1.7,rough=.40,rtex=.5,nor=1,mottle=.14,mscale=5,edge=('#c99a6c',.95,.007,.6,0),dirt=('#2c170c',.8,.02),bump=[(90,.00018,(.3,5,3))],hook=ring,grain=('#2c1408',.70),scratch=('#c79a6c',.35),dust=('#a59684',.06))
surface('apron','#603a1f','teak_veneer',.75,keep=.7,k=1.7,rough=.48,rtex=.5,mottle=.14,mscale=6,edge=('#b98353',.76,.005,.62,0),dirt=('#1f1008',.8,.05),grain=('#210e05',.7))
surface('honey','#8b5427','teak_veneer',.62,keep=.7,k=1.6,rough=.34,rtex=.4,mottle=.15,mscale=9,edge=('#cf9c66',.60,.0035,.55,0),dirt=('#2f1709',.9,.022),grain=('#33170a',.62))
surface('ivory','#cdbea7',rough=.46,mottle=.07,mscale=8,edge=('#7d5f45',.80,.005,.75,0),dirt=('#6b5b48',.38,.014),bump=[(40,.0003,(1,1,1)),(260,.00006)],chips=('#8b6a4b',1.0,.007))
def scuffs(s,d):
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);z=p.outputs[2]
    f=s.m('MULTIPLY',s.ramp(z,.02,.34,1,0),s.ramp(s.noise(16,detail=6,stretch=(1,.35,1.6)),.50,.70));d['col']=s.mix(s.m('MULTIPLY',f,.55),d['col'],lin('#5e5449'));q=s.m('MULTIPLY',s.ramp(s.noise(3.2,detail=6,stretch=(1,3,.4)),.55,.8),.22);d['col']=s.mix(q,d['col'],lin('#8f7f6d'))
surface('door','#b3a493',rough=.50,mottle=.05,mscale=5,edge=('#7d6450',.55,.004,.75,0),dirt=('#5e5142',.8,.03),bump=[(70,.00025,(1,1,.25)),(300,.00005)],hook=scuffs,chips=('#80634a',.75,.006))
surface('steel','#8f887d',rough=.34,metal=1.,mottle=.15,mscale=30,brushed=.12,dirt=('#332a22',.8,.008))
surface('hinge','#4a4038',rough=.45,metal=.9,mottle=.2,mscale=40,edge=('#93836c',.5,.0012,.4,1.),dirt=('#1d1612',.8,.006))
surface('brass','#a57f42',rough=.32,metal=1.,mottle=.22,mscale=40,edge=('#d8b878',.55,.0014,.22,1.),dirt=('#2e200f',.85,.010))
surface('alloy','#a19e9a',rough=.36,metal=.92,mottle=.05,brushed=.10,scratch=('#7d7a76',.3),bump=[(2600,.000012)],dirt=('#55504a',.5,.004))
surface('black','#17171a',rough=.42,mottle=.10,dirt=('#3a3734',.25,.01))
surface('keys','#202024',rough=.50,mottle=.10,mscale=60,edge=('#4b4b4e',.3,.0006,.35,0),bump=[(1500,.00002)])
surface('pad','#aeaba7',rough=.30,metal=.85,mottle=.05)
surface('paper','#e2dacd',rough=.86,mottle=.035,mscale=7,bump=[(9,.0008),(500,.00003)],dirt=('#a8987f',.3,.02))
surface('flex','#1d1c1e',rough=.48,mottle=.1,dirt=('#4a443e',.3,.01))
def glaze(s,d):
    d['rough']=s.m('ADD',d['rough'],0.)
surface('stoneware','#c0a283',rough=.36,mottle=.10,mscale=22,fleck=('#5b4230',420,.35),edge=('#8d6a4a',.5,.003,.4,0),bump=[(120,.00018)],hook=glaze)
surface('coffee','#26130b',rough=.08,mottle=.05,dirt=('#57331c',.9,.004))
def knit(s,d):
    # stockinette: columns of small v's; k1p1 rib at the hem, the cuff and along the button band
    u=s.n('UVMap');u.uv_map='tile';p=s.n('SeparateXYZ');s.link(u.outputs[0],p.inputs[0]);a,b=p.outputs[0],p.outputs[1];w=.0062
    c=s.m('FRACT',s.m('DIVIDE',a,w));t=s.m('ABSOLUTE',s.m('SUBTRACT',c,.5));v=s.m('SINE',s.m('MULTIPLY',s.m('ADD',s.m('DIVIDE',b,.0052),s.m('MULTIPLY',t,1.7)),2*pi));h=s.m('ADD',s.m('MULTIPLY',s.m('SINE',s.m('MULTIPLY',t,2*pi)),.75),s.m('MULTIPLY',v,.33))
    d['height']=s.m('MULTIPLY',h,.00085);d['col']=s.scale(d['col'],s.ramp(h,-.3,1.,.72,1.12));fz=s.noise(900,detail=3);d['col']=s.scale(d['col'],s.ramp(fz,.3,.7,.86,1.16))
surface('wool','#a39c95',rough=.95,mottle=.05,mscale=26,hook=knit)
def ribs(s,d):
    u=s.n('UVMap');u.uv_map='tile';p=s.n('SeparateXYZ');s.link(u.outputs[0],p.inputs[0]);h=s.m('SINE',s.m('MULTIPLY',p.outputs[0],2*pi/.0085));d['height']=s.m('MULTIPLY',h,.0011);d['col']=s.scale(d['col'],s.ramp(h,-1,.6,.60,1.1));fz=s.noise(900,detail=3);d['col']=s.scale(d['col'],s.ramp(fz,.3,.7,.86,1.16))
surface('wool_rib','#a09992',rough=.95,mottle=.08,mscale=26,hook=ribs)
surface('horn','#6a4429',rough=.30,mottle=.35,mscale=140)
# ------------------------------------------------------------------ the boards
atlas('floor');rng2=np.random.default_rng(11);W=.126
for i in range(43):
    z1=-2.42+0+W*i;z1=round((z1+10*W)/W)*W-10*W;x=-3.8-rng2.random()*1.2
    while x<3.6:
        l=1.5+rng2.random()*1.6;g=.0012+.0016*rng2.random();x1=x+l
        if x1>-3.7:
            a,b=max(x,-3.75),min(x1,3.6);h=.0008*rng2.normal();t=.0005*rng2.normal();c=.0016;cu=.0009*rng2.random()
            n=max(2,int((b-a)/.4));X=np.r_[a+g*.6,a+g*.6+c,np.linspace(a+g+c,b-g-c,n+1)[1:-1],b-g*.6-c,b-g*.6];S=[(z1+g,-.012),(z1+g,h-c),(z1+g+c,h),(z1+W/2,h-cu),(z1+W-g-c,h+t),(z1+W-g,h+t-c),(z1+W-g,-.012)]
            P=np.array([[[xx,(yy-(c if k in(0,len(X)-1) and 0<m<6 else 0)),zz] for m,(zz,yy) in enumerate(S)] for k,xx in enumerate(X)])
            grid('boards',P,sharp=60,flip=True)
        x=x1
atlas('b')
# ------------------------------------------------------------------ the window
x0,x1,y0,y1=-1.9,-.6,.95,2.2;zw=-2.
node('window')
# the frame: rebated, its inner arris run with a small bead
fr=rnd([[-.050,.070],[-.050,.004],[-.012,.004],[-.012,-.010],[.018,-.010],[.018,.000],[.030,.0045],[.044,.0045],[.050,.012],[.050,.070]],[.002,.002,.001,.002,.003,.002,.004,.004,.004,.004],2)
sweep('ivory',fr,R_(x0,y0,x1,y1,zw),ZZ,closed=True)
# architrave round it, standing proud
ar=rnd([[.050,.020],[.058,.022],[.066,.030],[.066,.052],[.060,.058],[.060,.086],[.056,.092],[.050,.092]],.003,2)
sweep('ivory',ar,[[x0,.884,zw],[x0,y1,zw],[x1,y1,zw],[x1,.884,zw]],ZZ,flip=False)
prism('ivory',rnd([[-.80,-.075],[.80,-.075],[.80,.105],[-.80,.105]],.010,3),.034,.006,3,at=(0,0,0)).rot('x',pi/2).move((x0+x1)/2,.868,-1.945)
sweep('ivory',rnd([[0,0],[.016,.004],[.020,.026],[.012,.040],[.012,.052],[0,.052]],.003,2),[[x0-.05,.851,-1.950],[x1+.05,.851,-1.950]],ZZ,caps=True)
for x in(x0-.052,x1+.052):box('ivory',(x,.84,-1.90),(.020,.03,.045),.003,2)
for x,s in((x0+.05,1),(x1-.05,-1)):
    for y in(1.12,2.03):lathe('hinge',[(.0,-.034),(.0050,-.034),(.0055,-.030),(.0055,.030),(.0050,.034),(.0028,.037),(0,.038)],14,(x0+.004 if s>0 else x1-.004,y,zw+.047))
def sash_(a,b,right):
    c,d=y0+.004,y1-.004;s_=rnd([[-.020,.0],[-.020,-.042],[-.006,-.042],[.002,-.034],[.010,-.034],[.020,-.024],[.020,.0]],[.002,.002,.001,.001,.003,.004,.003],2)
    sweep('ivory',s_,R_(a+.004,c,b-.004,d,zw),ZZ,closed=True)
    # the pane, at the wall's own plane
    g=[[a+.044,c+.040,zw],[b-.044,c+.040,zw],[b-.044,d-.040,zw],[a+.044,d-.040,zw]];atlas('b');grid('glass',np.array([[g[0],g[3]],[g[1],g[2]]]),sharp=180)
node('sash_left');sash_(x0,-1.25,False)
box('ivory',(-1.250,1.575,zw+.024),(.030,1.236,.010),.003,3)
node('sash');sash_(-1.25,x1,True)
# the fastener on the meeting stile, its lever down; a stay along the bottom rail, two holes in it
fx=-1.224;o=rnd([[-.0135,-.036],[.0135,-.036],[.0135,.036],[-.0135,.036]],.013,6);prism('brass',o,.0055,.0016,2,grain=1).move(fx,1.60,zw+.0225)
for y in(1.572,1.628):lathe('steel',[(.0032,0),(.0036,.0012),(.002,.0020),(0,.0022)],12,(fx,y,zw+.0252),'z')
lathe('brass',[(.0105,0),(.0105,.006),(.0085,.009),(.0085,.018),(.0095,.020),(.0095,.027),(.006,.031),(0,.032)],24,(fx,1.60,zw+.025),'z')
tube('brass',[[fx,1.605,zw+.047],[fx,1.588,zw+.0485],[fx,1.565,zw+.050],[fx,1.530,zw+.054],[fx,1.500,zw+.0555],[fx,1.485,zw+.0555]],lambda t:.0052+.0034*smooth(t,.35,.9),14,4)
tube('brass',[[-1.14,.972,zw+.030],[-.95,.972,zw+.030],[-.70,.972,zw+.030]],.0045,8);box('brass',(-1.10,.972,zw+.026),(.05,.016,.006),.002,2)
for x in(-1.0,-.86):lathe('brass',[(0,-.010),(.0055,-.010),(.0055,.004),(.003,.007),(0,.007)],12,(x,.974,zw+.030))
# ------------------------------------------------------------------ the blind, for whoever has no window
node('blind_roll');lathe('linen_',[(0,-.668),(.0235,-.668),(.0240,-.660),(.0240,.660),(.0235,.668),(0,.668)],28,(-1.25,2.245,-1.925),'x').set(mat='ivory2')
for s in(-1,1):
    lathe('steel',[(0,0),(.0285,0),(.0285,.006),(.026,.009),(.010,.010),(.006,.020),(0,.020)],28,(-1.25+s*.668,2.245,-1.925),'x' if s>0 else '-x',sharp=30)
    box('ivory',(-1.25+s*.692,2.243,-1.928),(.006,.060,.050),.002,2);box('ivory',(-1.25+s*.692,2.243,-1.950),(.030,.060,.006),.002,2)
surface('ivory2','#a38b72','rough_linen',.35,keep=.4,k=1.6,rough=.9,nor=1.4,mottle=.06)
node('blind_bar');box('ivory2',(-1.25,.9565,-1.925),(1.340,.026,.0085),.004,3)
tube('flex',[[-1.25,.945,-1.922],[-1.25,.905,-1.922]],.0016,8);lathe('horn',[(0,-.022),(.005,-.022),(.0075,-.016),(.0065,.0),(.0035,.008),(0,.009)],16,(-1.25,.897,-1.922))
node('blind_cloth');U=np.linspace(-1.92,-.58,23);V=np.linspace(.960,2.22,15);P=np.array([[[x,y,-1.925+.0022*math.sin(x*9)*math.sin((y-.96)/1.26*pi)] for y in V] for x in U]);grid('blind',P,sharp=180)
# ------------------------------------------------------------------ the door, shut
node('door');xd=-2.7;za,zb=-.71,.11
box('door',(xd-.0225,.012+1.009,(za+zb)/2),(.044,2.018,zb-za-.004),.0025,3,grain=1)
jb=rnd([[-.075,.002],[.012,.002],[.012,.012],[.022,.014],[.026,.022],[.026,.056],[.020,.066],[.012,.070],[-.075,.070]],[.001,.002,.002,.004,.004,.006,.004,.004,.002],3)
sweep('door',jb,[[xd,0,zb],[xd,2.035,zb],[xd,2.035,za],[xd,0,za]],(1,0,0))
for y in(.24,1.80):
    box('hinge',(xd+.0005,y,zb+.001),(.004,.100,.020),.0008,1)
    for k in range(5):lathe('hinge',[(.0,0),(.0062,0),(.0066,.0008),(.0066,.0184),(.0062,.0192),(0,.0192)],16,(xd+.0055,y-.050+.0202*k,zb+.001))
    lathe('hinge',[(.0062,0),(.0066,.003),(.004,.007),(0,.008)],14,(xd+.0055,y+.051,zb+.001))
zl=za+.065;yl=1.04
lathe('steel',[(0,0),(.0265,0),(.0265,.005),(.0250,.008),(.0225,.0095),(.0120,.0100),(.0105,.012),(.0100,.030),(0,.030)],40,(xd,yl,zl),'x',sharp=30)
tube('steel',[[xd+.024,yl,zl],[xd+.040,yl,zl+.002],[xd+.049,yl,zl+.014],[xd+.051,yl,zl+.030],[xd+.051,yl-.001,zl+.070],[xd+.050,yl-.002,zl+.118]],lambda t:.0092-.0012*t,18,6)
lathe('steel',[(0,0),(.0165,0),(.0165,.003),(.0150,.0045),(0,.0045)],32,(xd,yl-.105,zl),'x',sharp=30);box('black',(xd+.0046,yl-.108,zl),(.0008,.014,.0035),.0003,1);lathe('black',[(0,0),(.0038,0),(.0038,.0008),(0,.0008)],14,(xd+.0043,yl-.101,zl),'x')
box('hinge',(xd-.02,1.02,za+.0015),(.024,.15,.003),.001,1)
# ------------------------------------------------------------------ the desk
atlas('a');node('desk');cx,cz=1.1,-1.6;LX,LZ,top=1.56,.77,.751
bw=[.128,.131,.126,.129,.127,.129];z=cz-LZ/2
for i,w in enumerate(bw):
    y=.0004*((-1)**i);p=box('desktop',(cx+.0006*((-1)**i),top-.0175+y*.5,z+w/2),(LX,.035,w-.0010),.0022 if 0<i<5 else .0060,4,grain=0,dens=1.6);z+=w
    if i in(0,5):p.map(lambda v,e=(-1 if i==0 else 1):np.c_[v[:,:2],v[:,2]-e*.012*smooth(np.abs(v[:,0]-cx),LX/2-.02,LX/2)*(1 if True else 0)*(np.sign(v[:,2]-cz)==e)*(np.abs(v[:,2]-cz)>LZ/2-.02)])
for sx in(-1,1):
    for sz in(-1,1):box('apron',(cx+sx*(LX/2-.062),(top-.035)/2,cz+sz*(LZ/2-.062)),(.065,top-.035,.065),.005,3,grain=1,taper=.90)
    box('apron',(cx+sx*(LX/2-.058),top-.035-.0425,cz),(.021,.085,LZ-.19),.0025,2,grain=2)
for sz in(-1,1):box('apron',(cx,top-.035-.0475,cz+sz*(LZ/2-.054)),(LX-.19,.095,.026),.0025,2,grain=0)
box('apron',(cx,top-.047,cz),(.04,.022,LZ-.2),.002,1,grain=2,dens=.3)
# ------------------------------------------------------------------ the laptop, left on
node('laptop');lx,ly,lz=1.1,top,-1.700;LW,LD=.42,.285
with Group() as lap:
    kz,kw=.020,.352;well=lambda x,z0,z1,q:rnd([[-x,z0],[x,z0],[x,z1],[-x,z1]],q,3)
    b=prism('alloy',rnd([[-LW/2,0],[LW/2,0],[LW/2,LD],[-LW/2,LD]],[.006,.006,.016,.016],6),.0145,.0012,2,dens=2.2,holes=[well(kw/2+.003,kz-.001,kz+.118,.004),well(.0698,.1617,.2543,.003)]);b.rot('x',-pi/2);b.v[:,2]*=-1;b.flip();b.move(0,.0092,0)
    box('black',(0,.0095,kz+.0585),(kw+.016,.008,.130),.0003,1,dens=2);box('alloy',(0,.0030,LD/2),(LW-.02,.002,LD-.02),.0005,1,dens=.2)
    rows=[(.0095,14,None),(.0175,14,'last'),(.0175,14,'first'),(.0175,13,'both'),(.0175,12,'both'),(.0175,0,None)];zz=kz+.0015;gap=.0026
    for h,n,wide in rows:
        if n:
            u=[1.]*n
            if wide=='last':u[-1]=1.55
            if wide=='first':u[0]=1.55
            if wide=='both':u[0]=1.9 if n==13 else 2.35;u[-1]=1.9 if n==13 else 2.35
        else:u=[1,1,1,1.25,5.6,1.25,1,1,1,1]
        s_=(kw-gap*(len(u)-1))/sum(u);x=-kw/2
        for q in u:box('keys',(x+q*s_/2,.01585,zz+h/2),(q*s_,.0046,h),.0009,2,dens=5);x+=q*s_+gap
        zz+=h+gap
    box('pad',(0,.0125,.208),(.138,.0070,.091),.0006,2,dens=2)
    box('black',(0,.0145,.2845),(.052,.004,.0016),.0007,1);
    for s in(-1,1):
        box('black',(s*.196,.0166,.078),(.012,.0004,.110),.0001,1,dens=2)
        for zf in(.03,.255):lathe('black',[(0,0),(.007,0),(.007,.0022),(0,.0022)],16,(s*.17,0,zf),dens=.4)
    lathe('black',[(0,-.150),(.0068,-.150),(.0068,.150),(0,.150)],20,(0,.0155,.002),'x')
    box('black',(-LW/2-.0002,.009,.030),(.0008,.0045,.013),.0002,1);box('black',(-LW/2-.0002,.009,.055),(.0008,.0045,.012),.0002,1)
    tilt=math.radians(16)
    with Group() as lid:
        p=prism('alloy',rnd([[-LW/2,0],[LW/2,0],[LW/2,.272],[-LW/2,.272]],[.004,.004,.014,.014],6),.0060,.0018,3,at=(0,0,-.003),dens=1.6)
        prism('black',rnd([[-LW/2+.0022,.002],[LW/2-.0022,.002],[LW/2-.0022,.2698],[-LW/2+.0022,.2698]],[.003,.003,.012,.012],5),.0050,.0006,2,at=(0,0,.0020),dens=1.4,holes=[rnd([[-.2003,.0132],[.2003,.0132],[.2003,.2638],[-.2003,.2638]],.0015,2)])
        lathe('keys',[(0,0),(.0022,0),(.0022,.0002),(0,.0002)],12,(0,.2667,.0044),'z')
    lid.rot('x',-tilt).move(0,.0165,-.004)
lap.move(lx,ly,lz)
# the picture: its own frame, x right, y up the glass from the foot of it
scr=np.eye(4);scr[:3,:3]=axm('x',-tilt);scr[:3,3]=A3([lx,ly+.0165,lz-.004])+axm('x',-tilt)@A3([0,.0135,.0037])
node('classic_laptop_screen');grid('classic_laptop_screen',np.array([[[-.20,0,0],[-.20,.25,0]],[[.20,0,0],[.20,.25,0]]]),sharp=180);print('SCREEN',(scr@np.array([0,.125,0,1]))[:3].round(4))
# the lead: into the left edge, behind the papers, over the back
node('desk');c0=A3([lx-LW/2,ly+.009,lz+.030]);box('flex',c0-[.011,0,0],(.022,.0075,.0115),.002,2);tube('flex',[c0-[.018,0,0],c0-[.032,0,0]],.0030,8)
tube('flex',[c0-[.030,0,0],c0-[.060,.004,.002],[.735,top+.0022,-1.690],[.690,top+.0022,-1.790],[.640,top+.0022,-1.860],[.560,top+.0022,-1.905],[.500,top+.0022,-1.950],[.470,top+.001,-1.984],[.462,top-.030,-1.996],[.455,.50,-1.996],[.445,.22,-1.990],[.42,.04,-1.975],[.34,.0045,-1.95],[.18,.0045,-1.99],[.02,.0045,-2.10],[-.25,.0045,-2.2]],.0022,8,7)
# the papers
for i,(x,z,a) in enumerate(((.575,-1.475,-.16),)):
    n,m=9,12;P=np.array([[[-.105+.21*j/(n-1),0,.1485-.297*k/(m-1)] for k in range(m)] for j in range(n)]);q=P[...,0]/.105;r=P[...,2]/.1485
    P[...,1]=.0108+.012*np.clip(q*.7-r*.7-.55,0,1)**1.5+.0006*np.sin(q*2+i)*np.sin(r*3)+.0006;p=grid('paper',P,sharp=180,dens=1.2);p.rot('y',a).move(x,top,z);thicken(p,.0003,.2)
p=box('paper',(0,0,0),(.2095,.0064,.2965),.0004,1,dens=.9);p.rot('y',.03).move(.560,top+.0033,-1.478)
# the mug
mx,mz=1.47,-1.440
lathe('stoneware',[(0,.0045),(.030,.0045),(.0315,.0015),(.0345,.0010),(.0365,.0030),(.0400,.0090),(.0438,.0180),(.0452,.0300),(.0450,.0600),(.0446,.0900),(.0448,.1000),(.0442,.1036),(.0428,.1050),(.0412,.1042),(.0402,.1010),(.0400,.0850),(.0402,.0700)],48,(mx,top,mz),sharp=60,dens=2)
lathe('coffee',[(.0406,.0828),(.0395,.0822),(0,.0822)],40,(mx,top,mz),sharp=60,dens=1.4)
h=spline([[.040,.0890,0],[.058,.0925,0],[.0725,.0830,0],[.0765,.0640,0],[.0715,.0440,0],[.0590,.0325,0],[.0415,.0290,0]],4);p=sweep('stoneware',circle(.0052,12,.0078),h,(0,0,1),sharp=180,dens=2);p.v=(p.v)@axm('y',-.35).T;p.move(mx,top,mz)
# ------------------------------------------------------------------ the chair, pushed back; nobody in it
node('chair')
with Group() as ch:
    o=rnd([[-.205,-.195],[.205,-.195],[.222,.205],[-.222,.205]],[.075,.075,.085,.085],7);s_=prism('honey',o,.034,.011,4,grain=1,dens=1.5);s_.rot('x',-pi/2);s_.v[:,2]*=-1;s_.flip();s_.move(0,.452,0)
    foot=lambda x,z:A3([x*1.36,0,z*1.34]);legs={}
    for x in(-1,1):
        for z in(-1,1):
            t=A3([x*.148,.440,z*.140]);f=A3([x*.208,0,z*.200]);legs[x,z]=(f,t);turned('honey',f,t,[(0,.0125),(.006,.0140),(.03,.0148),(.30,.0178),(.62,.0196),(.86,.0172),(1,.0140)],18)
    on=lambda k,t:legs[k][0]+(legs[k][1]-legs[k][0])*t
    st=[(0,.0088),(.06,.0092),(.5,.0122),(.94,.0092),(1,.0088)]
    for x in(-1,1):turned('honey',on((x,-1),.36),on((x,1),.36),st,14)
    turned('honey',on((-1,1),.50),on((1,1),.50),st,14);turned('honey',on((-1,-1),.46),on((1,-1),.46),st,14)
    # posts and spindles rake back into a bowed rail
    rail=lambda t:A3([t*.196,.835+.010*(1-t*t),-.262-.030*(1-t*t)])
    foot_=lambda t:A3([t*.168,.463,-.158-.012*(1-t*t)])
    for t in(-.93,.93):turned('honey',foot_(t),rail(t),[(0,.0128),(.10,.0140),(.45,.0156),(.88,.0118),(.94,.0088),(.99,.0084)],18)
    for t in(-.56,-.19,.19,.56):turned('honey',foot_(t),rail(t),[(0,.0068),(.15,.0080),(.45,.0094),(.85,.0074),(.98,.0068)],14)
    T_=np.r_[-1.13,-1.115,-1.08,np.linspace(-1.0,1.0,17),1.08,1.115,1.13];q=[.30,.62,.90]+[1.]*17+[.90,.62,.30];P=[]
    for t,w in zip(T_,q):
        c=rail(t);s=rnd([[-.0115,-.035],[.0115,-.035],[.0115,.035],[-.0115,.035]],[.008,.008,.0112,.0112],4)*[1 if w==1 else .55+.45*w,w];d=A3([0,.28,1.]);d/=np.linalg.norm(d);u_=np.cross([1,0,0],d)*-1;u_=u_*np.sign(u_[1]);P.append(c+[0,.012,0]+np.outer(s[:,0],d)+np.outer(s[:,1],u_))
    rl=grid('honey',np.array(P),cv=True,flip=False,sharp=50,caps=(1,1),dens=1.6)
    hard=[p for p in ch.__class__(parts[ch.k:])]
    # ---------------- the cardigan: thrown over the left half of the rail, gathered; simulated wool
    nu,nv=84,72;U=np.linspace(0,.42,nu);V=np.linspace(-.34,.50,nv)
    c=rail(.52);C=np.zeros((nu,nv,3));rk=(-.262+.158)/(.835-.463)
    # four soft folds that open as they fall, no two alike: where each lies across the cloth, how deep, how it leans
    fo=[(.20,1.0,.020),(.43,1.35,-.020),(.655,.95,.022),(.90,1.2,-.008)]
    for i,u in enumerate(U):
        k=u/.42
        for j,v in enumerate(V):
            R=.026;s=abs(v);a=R*pi/2;w=smooth(s,.0,.34);top_=c[1]+.047;out=v>0
            dep=0.;sl=0.
            for q,(m_,d_,l_) in enumerate(fo):
                e=(k-m_-l_*w-(.02*math.sin(s*9+q*2)*w))/.082;b_=math.exp(-e*e);dep+=d_*b_;sl+=-e*b_*d_
            am=(.0055+.050*w)*(1 if out else .40);x=c[0]+.004+(k-.5)*(.200+.060*w)+sl*.012*w+.006*w*math.sin(s*7+1)
            ln=0 if not out else .006*math.sin(k*9)+.010*math.sin(k*3.2+.6)
            if s<a:y,z=top_-.02+R*math.sin(pi/2-s/R)-.006+.006*dep,R*math.sin(s/R)
            else:y,z=top_-.026-(s-a)*(1-ln*1.),R
            o=z+.004+dep*am+.004*math.sin(k*23+s*11)*w*.35-(.010*w if out else 0)
            C[i,j]=[x,y,c[2]-o] if out else [x,y,c[2]+o-rk*max(0,s-a)*1.02]
    vv=np.r_[0,np.cumsum(np.diff(V))];uvc=np.stack(np.meshgrid(U,vv,indexing='ij'),-1)
    def cloth(P,uv,mat,**k):p=grid(mat,P,uv=uv,sharp=180,**k);return p
    hem=9;S2=lambda P:P
    n_=vnorm(Part('wool',C.reshape(-1,3),[(a*nv+b,(a+1)*nv+b,(a+1)*nv+b+1,a*nv+b+1) for a in range(nu-1) for b in range(nv-1)],np.zeros((1,2)),add=False)).reshape(nu,nv,3)
    print('cardigan faces out',n_[:, -20:].mean((0,1)).round(2))
    sg=1 if n_[:,-20:].mean((0,1))[2]<0 else -1;fl=sg<0
    D=C+n_*sg*.0012;band=4      # the button band stands a little proud, ribbed
    D[:band+1]+=n_[:band+1]*sg*.0022
    a=cloth(D[band:,hem:nv-hem],uvc[band:,hem:nv-hem],'wool',flip=fl,dens=1.5);r1=cloth(D[band:,:hem+1],uvc[band:,:hem+1],'wool_rib',flip=fl,dens=1.5);r2=cloth(D[band:,nv-hem-1:],uvc[band:,nv-hem-1:],'wool_rib',flip=fl,dens=1.5);r3=cloth(D[:band+1],uvc[:band+1][...,::-1],'wool_rib',flip=fl,dens=1.8)
    for p in(a,r1,r2,r3):thicken(p,.0050,.6)
    for j in(nv-14,nv-25,nv-36,nv-47):
        o_=D[2,j];nn=n_[2,j]*sg;t=D[2,j+1]-D[2,j-1];t/=np.linalg.norm(t);b_=np.cross(nn,t)
        with Group() as bt:
            lathe('horn',[(0,.0016),(.0068,.0016),(.0074,.0024),(.0088,.0026),(.0096,.0020),(.0098,.0008),(.0090,0)][::-1],22,sharp=60,dens=3)
            for q in range(4):lathe('black',[(.0012,.0017),(0,.0018)],6,(.0022*math.cos(q*pi/2+.78),.0002,.0022*math.sin(q*pi/2+.78)))
        for p in bt:p.basis(o_+nn*.0004,t,nn,b_)
    # one sleeve, thrown over with the rest, lying on the outside of the body
    nr,nl=26,70;ph=np.linspace(0,2*pi,nr,endpoint=False);L=.60;R=.031;xs=c[0]-.058;top_=c[1]+.044
    def over(s):          # along the sleeve: up inside, over the rail, down outside
        s=s-.16
        if s<0:return A3([0,top_-.02+s,R-rk*-s]),A3([0,0,1.])
        if s<R*pi:a=s/R;return A3([0,top_-.02+R*math.sin(a),R*math.cos(a)]),A3([0,math.sin(a),math.cos(a)])
        return A3([0,top_-.02-(s-R*pi),-R-.10*(s-R*pi)*.35]),A3([0,0,-1.])
    S=np.zeros((nr,nl,3));T_=np.linspace(0,L,nl);cuf=nl-9
    for j,t in enumerate(T_):
        q_,o_=over(t);wd=np.interp(t,[0,L*.86,L*.875,L],[.066,.046,.036,.035]);th=.0125 if j<cuf else .0135
        for i,p in enumerate(ph):
            S[i,j]=q_+[xs+.012*smooth(t,.2,L)+.007*math.sin(t*11)+wd*math.cos(p),0,c[2]]+o_*(th*(math.sin(p)*(1.+.35*math.sin(t*17+1)*(j<cuf))+1.)+.012+.024*smooth(t,.2,.45)+(.0042*math.sin(math.cos(p)*4.5+t*21)+.0035*math.sin(t*47+math.cos(p)*2.2)*smooth(t,.33,.45))*(j<cuf)*(math.sin(p)>-.3))
    uu=np.linspace(0,.25,nr+1);uvs=np.stack(np.meshgrid(uu,np.linspace(0,L,nl),indexing='ij'),-1);q=cuf
    grid('wool',S[:,:q],cu=True,uv=uvs[:,:q],sharp=180,flip=True,dens=1.4);rb=grid('wool_rib',S[:,q-1:],cu=True,uv=uvs[:,q-1:],sharp=180,flip=True,dens=1.4)
    e=S[:,-1];ce=e.mean(0);grid('wool_rib',np.stack([e,ce+(e-ce)*.84+[0,.004,0],ce+(e-ce)*.80+[0,.03,0]],1),cu=True,sharp=180,flip=True,dens=.6)
at(place(.62,0,-.45,2.53),ch)
low=min(p.v[:,1].min() for p in ch);print('chair foot',low)
I4=(0,0,0)
def glass(m):m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.02,.03,.05,1)
def screen(m):b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.02,.02,.02,1)
finish(sys.argv[sys.argv.index('--')+1],sizes={'a':2048,'b':1536,'floor':2048},own={'glass':glass,'classic_laptop_screen':screen,'blind':lambda m:tiled(m,'rough_linen','#a38b72',.35,512,.9,.4,double=True)},
 origins={'sash':(x1,1.575,zw),'sash_left':(x0,1.575,zw),'blind_bar':(-1.25,.955,-1.925),'blind_roll':(-1.25,2.245,-1.925),'classic_laptop_screen':scr},parents={'blind_bar':'blind','blind_cloth':'blind','blind_roll':'blind'},hideao=[('door',),('blind_bar','blind_roll')],aodist=.45,cull=True,ground=-.03,q=84)
