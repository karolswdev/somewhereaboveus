# The porter's trolley with one case on it, and the desk with the book and the bell; after lobby/concept.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from luggage import *
start()
def spots(s,d):
    q=s.noise(60,detail=8,rough=.7);a=s.ramp(s.noise(6,detail=3),.42,.64);f=s.m('MULTIPLY',s.ramp(q,.60,.64),a);d['col']=s.mix(s.m('MULTIPLY',f,.7),d['col'],lin('#5b3f1c'));d['rough']=s.lerp(f,d['rough'],.62)
    g=s.ramp(s.noise(3.5,detail=5,stretch=(1,1,.5)),.5,.75);d['col']=s.mix(s.m('MULTIPLY',g,.35),d['col'],lin('#9a7233'));d['rough']=s.m('ADD',d['rough'],s.m('MULTIPLY',g,.10))
def pits(s,d):
    q=s.noise(85,detail=8,rough=.7);a=s.ramp(s.noise(7,detail=3),.50,.66);f=s.m('MULTIPLY',s.ramp(q,.62,.65),a);d['col']=s.mix(s.m('MULTIPLY',f,.8),d['col'],lin('#4d3517'));d['rough']=s.lerp(f,d['rough'],.65);d['height']=s.m('ADD',d['height'],s.m('MULTIPLY',f,-.0003))
surface('brass','#cda24f',rough=.17,metal=1.,mottle=.07,mscale=12,dirt=('#4a3415',.85,.012),scratch=('#8f6c33',.35),hook=spots)
surface('rim','#c09a50',rough=.32,metal=1.,mottle=.09,mscale=26,brushed=.08,edge=('#e6c581',.7,.004,.2,1.),dirt=('#4a3415',.8,.012),scratch=('#6d4f22',.8),bump=[(60,.00025)],hook=lambda s,d:pits(s,d))
surface('fork','#b7b0a4',rough=.40,metal=.95,mottle=.25,mscale=30,edge=('#c9c2b4',.5,.002,.3,1.),dirt=('#2c2620',.9,.02),bump=[(200,.0001)])
surface('rubber','#272421',rough=.80,mottle=.14,mscale=20,dust=('#7d7466',.25),dirt=('#6b6254',.4,.01),bump=[(150,.0002)],scratch=('#5a554d',.5))
def nap(s,d):
    w=s.ramp(s.noise(5,detail=4),.42,.66);d['col']=s.mix(s.m('MULTIPLY',w,.5),d['col'],lin('#9a4c4d'));f=s.noise(420,detail=2);d['col']=s.scale(d['col'],s.ramp(f,.25,.75,.62,1.28));d['height']=s.m('ADD',d['height'],s.m('MULTIPLY',f,.0011))
surface('pile','#6b2631',rough=.95,mottle=.10,mscale=14,bump=[(30,.0008)],dirt=('#2b0f13',.6,.03),hook=nap)
def cracked(s,d):
    z=s.n('TexVoronoi',feature='DISTANCE_TO_EDGE');s.link(s.pos(),z.inputs[0]);z.inputs['Scale'].default_value=75;f=s.m('MULTIPLY',s.ramp(z.outputs[0],.0,.05,1,0),s.ramp(s.noise(9,detail=4),.48,.68));d['col']=s.mix(s.m('MULTIPLY',f,.55),d['col'],lin('#6b3613'));g=s.ramp(s.noise(4,detail=6,rough=.65),.50,.74);d['col']=s.mix(s.m('MULTIPLY',g,.38),d['col'],lin('#7a4119'))
surface('tan','#ab6229',tex='brown_leather',size=.42,keep=.3,k=.9,rough=.40,rtex=.5,nor=.38,mottle=.12,mscale=6,edge=('#d69a5c',.75,.006,.6,0),dirt=('#3d1c09',.8,.025),scratch=('#d8a368',1.),hook=cracked)
L=dict(tex='brown_leather',size=.5,keep=.3,k=1.,rough=.42,rtex=.4,nor=.7,mottle=.14,mscale=22,edge=('#9c5f3c',.75,.0022,.6,0),dirt=('#1d0c06',.85,.008))
surface('strap','#54291a',hook=stitched((.0033,.0327),.0050,'#cc9965',.0012),**L);surface('hide','#5b2c1b',**L);surface('caps','#6b3420',**L)
W_=dict(k=1.5,keep=.6,rough=.42,rtex=.5,mottle=.12,mscale=6,edge=('#c49059',.85,.005,.6,0),dirt=('#341a0a',.8,.02),scratch=('#c89a66',.3))
surface('oak','#97592a',tex='oak_veneer_01',size=1.1,turn=True,grain=('#5a3016',.55),**W_)
surface('oaklow','#97592a',tex='oak_veneer_01',size=1.1,turn=True,grain=('#4b260f',.85),chips=('#c9a072',.8,.008),**{**W_,'mottle':.15})
def gilt(s,d):
    p=s.n('SeparateXYZ');q=s.n('UVMap');q.uv_map='tile';s.link(q.outputs[0],p.inputs[0]);x,y=s.m('ABSOLUTE',p.outputs[0]),s.m('ABSOLUTE',p.outputs[1]);f=None
    for e in(.012,.015):
        a=s.ramp(s.m('ABSOLUTE',s.m('SUBTRACT',s.m('MAXIMUM',s.m('SUBTRACT',x,.45),s.m('SUBTRACT',y,.23)),-e)),.0004,.0008,1,0);f=a if f is None else s.m('MAXIMUM',f,a)
    f=s.m('MULTIPLY',f,s.ramp(s.noise(30,detail=4),.35,.6,.25,1));d['col']=s.mix(f,d['col'],lin('#b08a45'));d['metal']=s.m('MULTIPLY',f,.8);d['rough']=s.lerp(f,d['rough'],.35)
surface('inlay','#3d2722',tex='brown_leather',size=.5,keep=.2,rough=.44,rtex=.4,nor=.6,mottle=.16,mscale=5,scratch=('#6d4a3e',.6),dust=('#8d7d6c',.10),hook=gilt)
def ruled(s,d):
    a,b=tileuv(s);t=s.m('ABSOLUTE',s.m('SUBTRACT',s.m('FRACT',s.m('DIVIDE',b,.0105)),.5));f=s.ramp(t,.455,.475,0,1);d['col']=s.mix(s.m('MULTIPLY',f,.55),d['col'],lin('#8c9aa6'))
    for q in(.026,.205):f=s.ramp(s.m('ABSOLUTE',s.m('SUBTRACT',a,q)),.0005,.0009,1,0);d['col']=s.mix(s.m('MULTIPLY',f,.6),d['col'],lin('#c0776f'))
    f=s.ramp(a,.0,.035,.45,0);d['col']=s.mix(f,d['col'],lin('#a5895f'))
surface('page','#e9dcc2',rough=.85,mottle=.045,mscale=8,bump=[(12,.0006)],hook=ruled)
def leaves(s,d):
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);c=s.n('CombineXYZ');s.link(s.m('MULTIPLY',p.outputs[2],1900),c.inputs[2]);s.link(s.m('MULTIPLY',p.outputs[0],8),c.inputs[0]);s.link(s.m('MULTIPLY',p.outputs[1],8),c.inputs[1]);h=s.noise(1.,at=c.outputs[0],detail=2);d['col']=s.scale(d['col'],s.ramp(h,.3,.7,.62,1.12));d['height']=s.m('MULTIPLY',h,.0005)
surface('edges','#c4a678',rough=.9,mottle=.08,hook=leaves)
surface('cover','#432a20',tex='brown_leather',size=.4,keep=.2,rough=.55,nor=.6,mottle=.12,edge=('#8a6448',.8,.003,.7,0))
surface('mahog','#4a2417',tex='wood_table_worn',size=.6,keep=.4,rough=.24,rtex=.3,nor=.3,mottle=.12,edge=('#80482c',.6,.003,.4,0),dirt=('#1a0b06',.85,.008))
surface('dark','#0f0d0c',rough=.8)
# ================================================================== the trolley, about its own middle
with Group() as tro:
    LX,LZ,yt=1.10,.62,.27;path=rr(LX-.020,LZ-.020,.056,7);ring=np.c_[path[:,0],np.full(len(path),yt-.030),-path[:,1]]
    sweep('rim',rnd([[-.0290,-.010],[.0275,-.010],[.0275,.0125],[-.0290,.0125]],[.004,.004,.0125,.0125],6),ring,(0,1,0),closed=True,sharp=50,dens=1.4)
    p=prism('pile',rr(LX-.040,LZ-.040,.050,6),.012,.004,2,dens=1.);p.rot('x',-pi/2).move(0,yt-.0075,0)
    p=prism('dark',rr(LX-.03,LZ-.03,.05,4),.012,0,1,dens=.12);p.rot('x',-pi/2).move(0,yt-.045,0)
    for i,(sx,sz,a) in enumerate(((-1,1,.5),(1,1,-.35),(-1,-1,.9),(1,-1,-.2))):
        with Group() as c:
            lathe('fork',[(0,.190),(.030,.190),(.046,.194),(.0625,.198),(.0625,.2105),(0,.2105)],32,sharp=30)
            for t in((.036,.036),(-.036,.036),(.036,-.036),(-.036,-.036)):lathe('fork',[(.0055,.192),(.0055,.196),(0,.1965)][::1],6,(t[0],-.0055,t[1]),sharp=20)
            lathe('fork',[(.026,.176),(.030,.180),(.030,.192)],28,dens=.5)
            ox=-.030
            for s in(-1,1):
                o=rnd([[-.040,.184],[.030,.184],[.030,.172],[ox+.021,.080],[ox+.010,.066],[ox-.010,.066],[ox-.021,.080],[-.040,.160]],[.002,.002,.012,.016,.014,.014,.016,.012],3);prism('fork',o,.0048,.0012,2,at=(0,0,s*.0310))
                lathe('fork',[(0,0),(.0115,0),(.0115,.002),(.0095,.0025),(.0095,.0085),(.0082,.0095),(0,.0095)],6,(ox,.0825,s*.0334),'z' if s>0 else '-z',sharp=30)
            box('fork',(-.005,.182,0),(.070,.0045,.066),.001,1)
            lathe('rubber',[(.0475,-.0180),(.0700,-.0205),(.0770,-.0200),(.0812,-.0165),(.0825,-.0100),(.0825,.0100),(.0812,.0165),(.0770,.0200),(.0700,.0205),(.0475,.0180)],44,(ox,.0825,0),'z',sharp=40)
            for s in(-1,1):lathe('fork',[(0,.0215),(.013,.0215),(.0150,.0200),(.0170,.0120),(.0380,.0085),(.0430,.0110),(.0455,.0180),(.0480,.0185),(.0480,.0150)][::-1],36,(ox,.0825,0),'z' if s>0 else '-z',sharp=35,dens=.8)
        c.rot('y',a).move(sx*(LX/2-.095),0,sz*(LZ/2-.095))
    for sx in(-1,1):
        x=sx*.49;pz=.25;R=.25;hoop=[[x,yt-.004,pz]]+[[x,y,pz] for y in(.5,.8,1.1,1.45)]+[[x,1.45+R*math.sin(a),R*math.cos(a)] for a in np.linspace(0,pi,30)[1:-1]]+[[x,y,-pz] for y in(1.45,1.1,.8,.5)]+[[x,yt-.004,-pz]]
        tube('brass',hoop,.0245,26,ends='flat')
        for sz in(-1,1):lathe('brass',[(.0400,0),(.0400,.0035),(.0380,.0060),(.0330,.0085),(.0300,.0120),(.0290,.0190),(.0265,.0215),(.0240,.0215)],40,(x,yt-.0010,sz*pz),sharp=30);[lathe('fork',[(.0034,0),(.0030,.0010),(0,.0016)],10,(x+.0345*math.cos(a),yt+.0050,sz*pz+.0345*math.sin(a)),dens=1.5) for a in(.8,.8+2*pi/3,.8+4*pi/3)]
        lathe('brass',[(.0255,-.004),(.0262,-.002),(.0262,.004),(.0190,.0065),(.0150,.012),(.0150,.017),(.0185,.0195),(.0190,.0225)],32,(x,1.7215,0),sharp=30)
        a=np.linspace(-1.03,pi/2,22);lathe('brass',[(.0365*math.cos(t),.0365*math.sin(t)) for t in a],44,(x,1.7215+.0535,0),sharp=180)
        lathe('brass',[(.0195,-.004),(.0290,-.002),(.0300,.002),(.0300,.007),(.0262,.010),(.0255,.016),(.0262,.026),(.0285,.029),(.0285,.034),(.0262,.037),(.0195,.038)],32,(x-sx*.021,1.700,0),'-x' if sx>0 else 'x',sharp=30)
    tube('brass',[[x,1.700,0] for x in np.linspace(-.49,.49,9)],.0190,26,ends='flat')
    # ------------------------------ the case
    with Group() as cs:
        c=Case(.70,.520,.215,.0045,.030);cushion('tan',(0,c.cy,0),(c.W,c.H,c.D),c.r,(12,9,4),5,lambda v,u:v+np.c_[0*v[:,0],0*v[:,0],np.sign(v[:,2])*(np.abs(v[:,2])>.09)*.004*np.exp(-((v[:,0]/.24)**2+(v[:,1]/.17)**2))],dens=1.6)
        q=rr(c.W,c.H,c.r,7);sm=np.c_[q[:,0],q[:,1]+c.cy,0*q[:,0]];sweep('dark',[(-.0010,-.002),(.0010,-.002),(.0010,.0006),(-.0010,.0006)],sm,ZZ:=(0,0,1),closed=True,dens=.4)
        for s in(-1,1):sweep('hide',circle(.0024,8),np.c_[q[:,0]*1.0,q[:,1]+c.cy,np.full(len(q),s*.0042)],ZZ,closed=True,sharp=180)
        c.caps('caps','brass',.050,1.0,.16,.0028)
        for sx in(-1,1):
            x0=sx*.155;q=rr(c.D+.0088,c.H+.0006,c.r+.003,7);loop=np.c_[np.full(len(q),x0),q[:,1]+c.cy,q[:,0]];w=.036
            p=sweep('strap',[(-w/2,.0002),(w/2,.0002),(w/2,.0022),(w/2-.0012,.0032),(-w/2+.0012,.0032),(-w/2,.0022)],loop,(1,0,0),closed=True,sharp=50,dens=2);p.off=np.zeros(2);p.auv=p.uv.copy();p.uv=np.c_[p.uv[:,0],np.abs(p.uv[:,1]-.0387)]
            zf=c.D/2+.0078;yb=.290
            o=rnd([[-.0175,.075],[-.0175,-.098],[0,-.120],[.0175,-.098],[.0175,.075]][::1],[.002,.004,.004,.004,.002],3);p=prism('strap',o,.0030,.0010,2,grain=1,at=(x0,yb-.02,zf+.0012),dens=2.2);p.off=np.zeros(2);p.uv=np.c_[p.uv[:,0],p.uv[:,1]-x0+w/2]
            k=rr(.050,.056,.009,4);tube('brass',np.c_[x0+k[:,0],yb+k[:,1],np.full(len(k),zf+.0035)],.0031,10,closed=True);tube('brass',[[x0,yb+.026,zf+.006],[x0,yb+.010,zf+.0075],[x0,yb-.028,zf+.0060]],.0022,8,3)
            k=rr(.0425,.0105,.003,3);sweep('hide',[(-.008,0),(.008,0),(.008,.0016),(-.008,.0016)],np.c_[x0+k[:,0],np.full(len(k),yb-.048),zf-.0005+k[:,1]],(0,1,0),closed=True,sharp=50,dens=1.6)
            for i in(0,1,2):lathe('dark',[(.0024,0),(.002,.0002),(0,.0001)],10,(x0,yb-.066-.018*i,zf+.0028),'z')
            # locks on the lid's edge, outside the straps
            xl=sx*.232;yl=c.cy+c.H/2;box('brass',(xl,yl+.0018,.0),(.064,.0036,.050),.0012,2,dens=1.6);box('brass',(xl,yl+.0060,.004),(.036,.0070,.030),.0022,3,dens=1.6);lathe('brass',[(0,0),(.0065,0),(.0065,.002),(.005,.003),(0,.003)],20,(xl+.006*sx,yl+.0094,.004),sharp=35)
            for t in(-1,1):lathe('brass',[(.0026,0),(.002,.0012),(0,.0015)],10,(xl+t*.026,yl+.0034,.018));
            box('brass',(sx*.082,yl+.0016,0),(.046,.0032,.034),.0010,2,dens=1.6)
            k=rr(.014,.032,.006,4);tube('brass',np.c_[np.full(len(k),sx*.082),yl+.0055+k[:,1]*.5,k[:,0]*1.6],.0026,9,closed=True)
        yl=c.cy+c.H/2;gp=spline([[-.082,yl+.012,0],[-.076,yl+.032,0],[-.055,yl+.055,0],[-.022,yl+.067,0],[.022,yl+.067,0],[.055,yl+.055,0],[.076,yl+.032,0],[.082,yl+.012,0]],4)
        t_,N_,B_=frames(gp,ref=(0,0,1));P=[]
        for i,(g,n,b) in enumerate(zip(gp,N_,B_)):t=i/(len(gp)-1);f=1-.40*(1-smooth(t,0,.15))-.40*smooth(t,.85,1);e=circle(.0150*f,16,.0095*f);P.append(g+np.outer(e[:,0],n)+np.outer(e[:,1],b))
        grid('hide',np.array(P),cv=True,flip=True,sharp=70,caps=(1,1),dens=2)
        for sx in(-1,1):box('brass',(sx*.155+.0,c.cy-c.H/2+.0005,0),(.03,.002,.03),.0005,1,dens=.1)
    cs.rot('y',-.07).move(.045,yt-.0035,.012)
tro.rot('y',.5).move(-.74,0,0)
# ================================================================== the desk
atlas('desk');node('desk')
with Group() as dk:
    H=.770;box('oak',(0,H-.013,0),(1.0,.026,.56),.007,4,grain=0,dens=1.1)
    # the lipping round the leather is mitred: four strips let into the top
    p=box('inlay',(0,0,0),(.900,.0030,.460),.0008,1,dens=1.4);p.off=np.zeros(2);p.move(0,H+.0002,0)
    for sx in(-1,1):
        for sz in(-1,1):
            bm=bmesh.new();L_=[(.060,H-.026),(.060,H-.165),(.036,0)];rings=[[bm.verts.new((a*w/2,y,b*w/2)) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))] for w,y in L_]
            for a,b in zip(rings,rings[1:]):
                for i in range(4):bm.faces.new((a[i],a[(i+1)%4],b[(i+1)%4],b[i]))
            bm.faces.new(rings[0]);bm.faces.new(rings[-1][::-1]);bevel(bm,.0022,2);p=solid('oaklow',bm,1);p.move(sx*.427,0,sz*.207)
        box('oak',(sx*.442,H-.026-.066,0),(.022,.132,.360),.0015,2,grain=2)
    box('oak',(0,H-.092,-.222),(.800,.132,.022),.0015,2,grain=0,dens=.7)
    yd=H-.026-.066
    box('oak',(0,yd+.0555,.220),(.800,.021,.022),.0012,2,grain=0);box('oak',(0,yd-.0555,.220),(.800,.021,.022),.0012,2,grain=0)
    for s in(-1,1):box('oak',(s*.3515,yd,.220),(.097,.0905,.022),.0012,2,grain=0)
    box('oak',(0,yd,.2195),(.602,.0875,.022),.0022,2,grain=0,dens=1.3);box('dark',(0,yd,.205),(.62,.10,.006),.0005,1,dens=.2)
    box('oak',(0,yd-.03,0),(.58,.012,.40),.001,1,dens=.12)
    lathe('brass',[(0,0),(.0180,0),(.0180,.0016),(.0160,.0030),(.0080,.0036),(.0062,.0060),(.0060,.0120),(.0090,.0150),(.0150,.0180),(.0166,.0225),(.0155,.0270),(.0110,.0300),(.0050,.0312),(0,.0314)],36,(0,yd,.2305),'z',sharp=32,dens=2)
    # the book, open for a name
    with Group() as bk:
        for s in(-1,1):
            box('cover',(s*.138,.0022,0),(.252,.0044,.352),.0014,2,dens=1.4)
            U=np.r_[0,.004,.010,.018,.030,.046,.068,.095,.125,.155,.185,.215,.242];hy=.0052+.0215*(1-np.exp(-U/.014))-.0040*(U/.242)**2;Zs=np.linspace(-.169,.169,14)
            wav=lambda u,z:.0008*math.sin(z*21+u*20)*smooth(u,.05,.2)
            P=np.array([[[s*(.002+u),h_+wav(u,z),z] for z in Zs] for u,h_ in zip(U,hy)]);uv=np.array([[[u if s>0 else .242-u if False else u,.169-z] for z in Zs] for u in U]);p=grid('page',P,uv=uv,sharp=180,flip=s>0,dens=2.2);p.off=np.zeros(2)
            if vnorm(p)[:,1].mean()<0:p.f=[g[::-1] for g in p.f];p.uv=np.vstack([p.uv[a:b][::-1] for a,b in spans(p)])
            e=np.array([[P[-1,j],[s*(.2425+.0035),.0046,Zs[j]]] for j in range(14)]);q=grid('edges',e,sharp=180,dens=1.5)
            if vnorm(q)[:,0].mean()*s<0:q.f=[g[::-1] for g in q.f];q.uv=np.vstack([q.uv[a:b][::-1] for a,b in spans(q)])
            for jz,sz in((0,-1),(-1,1)):
                e=np.array([[P[i,jz],[P[i,jz,0]*(1.014 if i>8 else 1),.0044,P[i,jz,2]]] for i in range(len(U))]);q=grid('edges',e,sharp=180,dens=1.5)
                if vnorm(q)[:,2].mean()*sz<0:q.f=[g[::-1] for g in q.f];q.uv=np.vstack([q.uv[a:b][::-1] for a,b in spans(q)])
        sweep('cover',rnd([[-.013,.0006],[.013,.0006],[.012,.0040],[0,.0068],[-.012,.0040]],.0008,2),[[0,0,-.176],[0,0,.176]],(1,0,0))
        # one leaf lifting
        P=np.array([[[.003+u*.97,.0052+.0215*(1-math.exp(-u/.014))+.0010+.0060*(u/.242)**2.2*(.35+.65*(z+.169)/.338),z*.998] for z in Zs] for u in U]);uv=np.array([[[u,.169-z] for z in Zs] for u in U]);p=grid('page',P,uv=uv,sharp=180,dens=2.);p.off=np.zeros(2)
        if vnorm(p)[:,1].mean()<0:p.f=[g[::-1] for g in p.f];p.uv=np.vstack([p.uv[a:b][::-1] for a,b in spans(p)])
        thicken(p,.0002,.5)
    bk.rot('y',.10).move(-.115,H+.0017,.012)
    # the bell
    with Group() as bl:
        lathe('mahog',[(0,0),(.073,0),(.075,.002),(.075,.008),(.0725,.0110),(.0690,.0120),(.0685,.0160),(.0655,.0200),(.0600,.0215),(.0590,.0250),(.0560,.0300),(.0520,.0330),(.0505,.0370),(.0470,.0400),(0,.0400)],56,sharp=30,dens=1.6)
        lathe('dark',[(.020,.040),(.020,.050),(0,.050)],20,dens=.4)
        a=np.linspace(.10,pi/2,16);dome=[(.0600,.0475),(.0608,.0490),(.0600,.0508),(.0580,.0520)]+[(.0565*math.cos(t)**.92,.0515+.055*math.sin(t)) for t in a[:-1]]+[(.009,.1068),(.0085,.1090),(.0,.1090)]
        lathe('brass',dome,56,sharp=35,dens=2);lathe('brass',[(.0560,.0500),(.0600,.0475)],56,dens=.6)
        lathe('brass',[(.0070,.108),(.0070,.1135),(.0046,.1145),(.0046,.1300),(.0075,.1320),(.0145,.1335),(.0152,.1355),(.0140,.1385),(.0080,.1402),(0,.1406)],32,sharp=35,dens=2)
    bl.move(.315,H+.0015,.055)
dk.rot('y',-.25).move(.92,0,.1)
finish(sys.argv[sys.argv.index('--')+1],sizes={'a':2048,'desk':1536},aodist=.22,q=80)
