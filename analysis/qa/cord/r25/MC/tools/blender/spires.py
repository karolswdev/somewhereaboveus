# The driver's place, cut out of the approved car: its own dashboard, wheel, screen and wipers (O/blender, untouched),
# on a floor pan sawn off behind the handbrake, at the height of whoever stands in it. After spires/concept.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from paint import *
start();ZZ=(0,0,1)
CAR=os.path.join(here,'car');sys.dont_write_bytecode=True;sys.path.insert(0,CAR)
import interior as carparts
K=1.22;OFF=A3([.335*K,.14,-1.704])      # the car's own size in Silver Pools; its wheel at x 0, y 1.2, z -.6
# frame of everything below: x right, y up, z back, in the car's metres; set down at the end
def rust(s,d):
    q=s.noise(44,detail=9,rough=.74);a=s.ramp(s.noise(6,detail=3),.46,.62);v=s.m('MULTIPLY',s.ramp(q,.640,.655),a);d['col']=s.mix(v,d['col'],lin('#8a6a4c'));d['rough']=s.lerp(v,d['rough'],.8);e=s.m('MULTIPLY',s.ramp(q,.675,.69),a);d['col']=s.mix(e,d['col'],lin('#5b3320'));d['height']=s.m('ADD',d['height'],s.m('MULTIPLY',v,-.0003))
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);f=s.m('MULTIPLY',s.ramp(p.outputs[2],.35,.62,.55,0),s.ramp(s.noise(9,detail=6),.35,.7));d['col']=s.mix(f,d['col'],lin('#4d4a44'))
surface('enamel','#49708f',rough=.27,mottle=.05,mscale=5,chips=('#ad8761',1.25,.009),dirt=('#23282c',.7,.022),scratch=('#8fa9bf',.35),bump=[(260,.00003)],hook=rust)
surface('cut','#c2331f',rough=.42,mottle=.10,mscale=22,edge=('#7b6f66',.5,.0025,.4,.7),dirt=('#4a140c',.5,.01),bump=[(160,.0002)])
def loop(s,d):
    f=s.noise(260,detail=3,rough=.7);d['col']=s.scale(d['col'],s.ramp(f,.25,.7,.30,1.65));d['height']=s.m('MULTIPLY',f,.0042);p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);x,y=p.outputs[0],p.outputs[1]
    # where the heels rest
    dx=s.m('DIVIDE',s.m('SUBTRACT',x,.02),.30);dy=s.m('DIVIDE',s.m('SUBTRACT',y,.86),.17);r=s.m('ADD',s.m('MULTIPLY',dx,dx),s.m('MULTIPLY',dy,dy));w=s.m('MULTIPLY',s.ramp(r,.1,1.1,1,0),s.ramp(s.noise(16,detail=6),.32,.60));d['col']=s.mix(s.m('MULTIPLY',w,.55),d['col'],lin('#8b7460'));d['rough']=s.lerp(w,d['rough'],.8);g=s.ramp(s.noise(4,detail=5),.45,.72);d['col']=s.mix(s.m('MULTIPLY',g,.35),d['col'],lin('#3a281c'))
surface('carpet','#6f4c34',rough=.97,mottle=.12,mscale=9,dirt=('#1d130c',.12,.015),hook=loop)
surface('dash','#593a2c',tex='brown_leather',size=.16,keep=.1,k=.6,rough=.46,rtex=.3,nor=1.3,mottle=.07,mscale=6,edge=('#8c6450',.5,.004,.4,0),dirt=('#20130d',.8,.012),scratch=('#8c6d5c',.4),dust=('#9b8c7c',.16))
surface('plastic','#1f1f20',tex='brown_leather',size=.08,keep=.1,k=.5,rough=.40,rtex=.2,nor=.5,mottle=.10,mscale=20,edge=('#5e5a56',.65,.002,.24,0),dirt=('#6a6258',.30,.008),dust=('#8d8577',.10))
surface('rim_','#1c1b1b',rough=.36,mottle=.16,mscale=26,edge=('#6b4a34',.45,.004,.3,0),bump=[(180,.00012)],scratch=('#75695c',.5))
surface('chrome','#c9c9c7',rough=.14,metal=1.,mottle=.10,mscale=30,dirt=('#3b352f',.8,.006),scratch=('#7f7a73',.4))
surface('steel','#948c82',rough=.40,metal=1.,mottle=.25,mscale=36,dirt=('#3a2a1c',.9,.012),scratch=('#d0c8bc',.5))
surface('rubber','#19191a',rough=.62,mottle=.14,mscale=20,dirt=('#6f675b',.4,.008),edge=('#7f7a72',.45,.0025,.35,0))
surface('under','#0c0b0b',rough=.92);surface('lining','#a2937a',tex='brown_leather',size=.2,keep=.1,rough=.65,nor=.5,mottle=.06)
surface('pale','#cfc3a2',rough=.35,mottle=.08);surface('needle','#d8641c',rough=.4)
surface('mirror','#c9cfd2',rough=.04,metal=1.,mottle=.02)
def dialface(tex_):
    def f(s,d):
        u=s.n('UVMap');u.uv_map='tile';t=s.n('TexImage');t.image=bpy.data.images.load(os.path.join(TEX,tex_));s.link(u.outputs[0],t.inputs[0]);d['col']=t.outputs[0];d['rough']=.22
    return f
if 'geo' in sys.argv:surface('gauge','#222222');surface('gauge2','#3a3026')
else:surface('gauge','#222222',mottle=0,hook=dialface('gauge_c.png'));surface('gauge2','#2a2723',mottle=0,hook=dialface('gauge2_c.png'))
surface('stand','#7a2a1c',rough=.5,mottle=.12,mscale=9,chips=('#6d6760',1.1,.004),dirt=('#1c1210',.8,.02),bump=[(90,.0003)],scratch=('#a59a8c',.5))
# ------------------------------------------------------------------ out of the car
MAT=dict(paint='enamel',dash='dash',plastic='plastic',chrome='chrome',rubber='rubber',under='under',lining='lining',carpet='carpet',steel='steel',pale='pale',mirror='mirror',gauge='gauge',gauge2='gauge2',glass='glass')
NEW=('wheel_rim','pedal','handbrake','handbrake_button')
want=('scuttle','slot','screen','pillar','header','dash','hood','dial','needle','vent','stack','radio','tray','glove','wheel_rim','spoke','boss','column','stalk','pedal','gaiter','lever','knob','handbrake','mirror_foot_in','mirror_arm','mirror_case','mirror_in','wiper')
skip=('dash_shelf','dash_end','header','dash_low','mirror_foot','mirror_foot_r','mirror_stalk','mirror_stalk_r','mirror_head','mirror_head_r','mirror_glass','mirror_glass_r','pedal_arm','gaiter','gaiter_base','lever','knob')
atlas('a');node('');seen={}
for q in carparts.parts:
    if q.name in skip or q.name in NEW or not q.name.startswith(want) or q.name.startswith('knob') and q.v[:,1].mean()>1.3:continue
    v=np.c_[-q.v[:,0],q.v[:,2],q.v[:,1]];m=MAT[q.mat]
    if q.name=='needle':m='needle'
    if q.name in('wheel_rim','spoke','boss'):m='rim_'
    if q.mat=='glass':u=q.uv[np.concatenate([np.array(f) for f in q.f])]/.55
    elif q.mat in('gauge','gauge2'):u=q.uv[np.concatenate([np.array(f) for f in q.f])]
    else:u=boxuv(v,q.f,0)
    p=Part(m,v,q.f,u,q.sharp if q.n is None else 40,dens=2.2 if q.name.startswith(('dial','radio','vent')) else .25 if q.mat=='under' else 1.);p.auv=boxuv(v,q.f,0,True)
    if q.mat in('gauge','gauge2','glass'):p.off=np.zeros(2)
    seen[q.name]=seen.get(q.name,0)+1
print('from the car:',' '.join(f'{a}:{b}' for a,b in seen.items()))
# ------------------------------------------------------------------ pan, tunnel, sills; everything behind is sawn off
Zr,Zf=1.545,.405;L_=Zr-Zf
def off2(p,d):t=np.gradient(p,axis=0);t/=np.linalg.norm(t,axis=1)[:,None];return p+np.c_[-t[:,1],t[:,0]]*d
half=[(.655,.268),(.60,.262),(.42,.262),(.40,.268),(.24,.268),(.175,.290),(.132,.345),(.100,.388),(.050,.402)]
line=np.array([(-x,y) for x,y in half]+[(x,y) for x,y in half[::-1]]);line=spline(line,3)
def sheet(mat,p,t,z0,z1,**k):o=np.vstack([p,off2(p,t)[::-1]]);q=prism(mat,o,z1-z0,0,1,at=(0,0,(z0+z1)/2),grain=2,sharp=45,**k);return q
sheet('enamel',line,-.005,Zf,Zr,dens=.6);sheet('cut',np.vstack([line]),-.0062,Zr-.002,Zr+.0022)
cl=off2(line,.0115)+0;cl=cl[(np.abs(cl[:,0])<.648)];sheet('carpet',cl,-.0095,Zf+.05,Zr-.006,dens=1.3)
for s in(-1,1):
    x=s*.690;w,h=.072,.118;y=.285
    prism('enamel',rnd([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],.012,4),L_-.03,0,1,at=(x,y,(Zf+Zr)/2-.015),grain=2,holes=[rnd([[-w/2+.006,-h/2+.006],[w/2-.006,-h/2+.006],[w/2-.006,h/2-.006],[-w/2+.006,h/2-.006]],.008,3)],sharp=45,dens=1.)
    prism('cut',rnd([[-w/2-.0008,-h/2-.0008],[w/2+.0008,-h/2-.0008],[w/2+.0008,h/2+.0008],[-w/2-.0008,h/2+.0008]],.0125,4),.0045,.0006,1,at=(x,y,Zr-.031),holes=[rnd([[-w/2+.0052,-h/2+.0052],[w/2-.0052,-h/2+.0052],[w/2-.0052,h/2-.0052],[-w/2+.0052,h/2-.0052]],.008,3)])
    for i,z in enumerate((.72,.92,1.18,1.44)):
        r=(.013,.013,.0165,.010)[i];lathe('under',[(r,.0004),(0,.0004)],22,(x+s*w/2,y+.006,z),'x' if s>0 else '-x',dens=.6);lathe('enamel',[(r+.0045,0),(r+.0040,.0014),(r+.0010,.0014),(r,.0002)],22,(x+s*w/2,y+.006,z),'x' if s>0 else '-x',sharp=40)
    for z in np.arange(.70,1.5,.125):lathe('steel',[(.0052,0),(.0050,.0012),(.0030,.0022),(0,.0024)],10,(x-s*.012,y+h/2,z))
    # the step the door shut on: a rubber strip and its bright edge
    sweep('rubber',rnd([[0,-.006],[.010,-.004],[.013,.000],[.010,.004],[0,.006]],.002,2),[[x-s*.026,y+h/2-.001,.62],[x-s*.026,y+h/2-.001,1.0],[x-s*.026,y+h/2-.001,Zr-.04]],(0,1,0),sharp=60)
# cross member under the pan, sawn through too
for z in(.80,1.36):prism('enamel',rnd([[-.655,.218],[.655,.218],[.655,.264],[-.655,.264]],.008,2),.095,.008,3,at=(0,0,z),dens=.4)
# toe board and bulkhead: the same carpet carried up the inside in one piece, steel outside
fh=lambda x:np.interp(x,cl[:,0],cl[:,1]);P=np.zeros((57,24,3))
for i,x in enumerate(np.linspace(-.646,.646,57)):
    f0=fh(x)
    for j,t in enumerate(np.linspace(0,1,24)):
        z=np.interp(t,[0,.10,.30,.50,1],[.700,.640,.530,.462,.442]);up_=np.interp(t,[0,.10,.30,.50,1],[0,.008,.080,.240,.605]);y=.281+up_;y=y if y>f0+.0006 else f0+.0006+up_*.25;P[i,j]=[x,max(y,f0+.0006+up_*.3),z]
P=relax(P,3,.45);P[:,0,1]=[fh(x)+.0004 for x in P[:,0,0]];p=grid('carpet',P,sharp=180,dens=1.2)
if vnorm(p)[:,2].mean()<0:p.flip()
fw=rnd([[-.722,.232],[.722,.232],[.722,.86],[.66,.905],[-.66,.905],[-.722,.86]],[.02,.02,.05,.06,.06,.05],4);prism('enamel',fw,.010,.003,2,at=(0,0,.402),dens=.7)
for x,y,w,h in((-.42,.62,.44,.32),(.42,.62,.44,.32),(0,.60,.26,.36),(-.42,.345,.44,.13),(.42,.345,.44,.13)):
    q=rnd([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],.03,4);prism('enamel',q,.010,.0045,3,at=(x,y,.3940),dens=.6)
    lathe('rubber',[(.022,0),(.021,.003),(.012,.0045),(0,.0045)],20,(x+w*.22,y+h*.1,.3905),'-z',dens=.6)
for x in(-.42,.42):
    for y in(.555,.62,.685):sweep('enamel',[(0,-.013),(.0065,-.008),(.0065,.008),(0,.013)],[[x-.17,y,.3925],[x+.17,y,.3925]],(0,0,-1),sharp=60,dens=.6)
for k in range(30):
    t=k/30*2*pi;x,y=max(-.700,min(.700,1.0*math.cos(t)*.95)),.57+max(-.315,min(.315,.45*math.sin(t)));lathe('steel',[(0,0),(.0075,0),(.0075,.0045),(.006,.0055),(0,.0055)],6,(x,y,.397),'-z',sharp=20,dens=.5)
tube('steel',[[-.335,.735,.40],[-.335,.690,.30],[-.335,.660,.235]],.0105,14)
lathe('rubber',[(.050,0),(.048,.010),(.034,.018),(.030,.034),(.020,.036),(.018,.05)],24,(-.335,.735,.392),'-z',sharp=50)
# the door posts: a hollow pillar each side from the sill to the foot of the screen, with its hinge leaves
post=rnd([[.392,.232],[.660,.232],[.655,.350],[.600,.385],[.575,.48],[.566,.62],[.572,.78],[.590,.868],[.560,.905],[.470,.915],[.405,.885],[.392,.80]],[.012,.012,.03,.05,.08,.1,.08,.03,.03,.03,.04,.03],4)
for s in(-1,1):
    p=prism('enamel',np.c_[-post[:,0],post[:,1]][::-1],.064,.0040,2,grain=1);p.rot('y',pi/2);p.move(s*.7215,0,0)
    o=rnd([[.43,.44],[.535,.44],[.530,.70],[.545,.80],[.43,.80]],.022,4);p=prism('enamel',np.c_[-o[:,0],o[:,1]][::-1],.008,.0035,3,grain=1);p.rot('y',pi/2);p.move(s*.7520,0,0)
    for y in(.46,.735):
        p=prism('steel',rnd([[-.030,-.026],[.030,-.026],[.030,.026],[-.030,.026]],.006,3),.007,.0015,2);p.rot('y',pi/2);p.move(s*.716,y,.5715+.006);p.rot('y',s*0);
        lathe('steel',[(0,-.030),(.0085,-.030),(.0092,-.027),(.0092,.027),(.0085,.030),(0,.030)],18,(s*.735,y,.586),dens=1.2)
        for t in(-1,1):lathe('steel',[(0,0),(.0082,0),(.0082,.0055),(.0070,.0068),(0,.0068)],6,(s*.7205,y+t*.0145,.560),'x' if s>0 else '-x',sharp=20)
    # the screen pillar's inner edge, where the door's frame closed on it: a channel and its rubber
    ln=spline([[s*.716,.880,.560],[s*.700,.955,.590],[s*.645,1.110,.700],[s*.588,1.255,.815],[s*.556,1.318,.880]],4)
    sweep('enamel',rnd([[-.020,-.014],[.020,-.014],[.020,.014],[-.020,.014]],.0055,3),ln,(0,.6,.8),sharp=50)
    sweep('rubber',rnd([[.0,-.005],[.009,-.004],[.012,0],[.009,.004],[0,.005]],.002,2),ln+[0,.0115,.0155],(0,.6,.8),sharp=60)
# the front of the roof, sawn off behind the mirror, its lining with it
Zc=.990
for nm,m in(('roof','enamel'),('headlining','lining')):
    q=[x for x in carparts.parts if x.name==nm][0];bm=bmesh.new();vs=[bm.verts.new((-x,z,u)) for x,u,z in q.v]
    for f in q.f:
        try:bm.faces.new([vs[i] for i in f])
        except ValueError:pass
    bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,Zc),plane_no=(0,0,1),clear_outer=True);bm.verts.ensure_lookup_table();bm.verts.index_update()
    v=np.array([tuple(x.co) for x in bm.verts]);f=[[x.index for x in g.verts] for g in bm.faces];bm.free();p=Part(m,v,f,boxuv(v,f,0),50);p.auv=boxuv(v,f,0,True)
    e=v[np.abs(v[:,2]-Zc)<1e-5];e=e[np.argsort(e[:,0])]
    if nm=='roof':top_=e
    else:low_=e
X=np.linspace(-.542,.542,23);yt=np.array([top_[np.abs(top_[:,0]-x)<.05][:,1].max() for x in X]);yb=np.interp(X,low_[:,0],low_[:,1])
yt=np.convolve(np.r_[yt[0],yt,yt[-1]],[.25,.5,.25],'valid')
for m,z0,z1,g,a,b in(('cut',Zc-.004,Zc+.0022,.0006,0,.0040),('cut',Zc-.004,Zc+.0022,.0,1,.0040),('under',Zc-.020,Zc-.012,-.002,0,None)):
    V=[];F=[]
    for i,x in enumerate(X):
        hi=yt[i]+g if a==0 else yb[i]+.0020;lo_=hi-b if b else yb[i]
        V+=[(x,hi,z0),(x,hi,z1),(x,lo_,z1),(x,lo_,z0)]
    for i in range(len(X)-1):
        for k in range(4):F.append((i*4+k,i*4+(k+1)%4,(i+1)*4+(k+1)%4,(i+1)*4+k))
    F+=[(0,1,2,3),tuple(4*(len(X)-1)+k for k in(3,2,1,0))];p=Part(m,V,F,boxuv(A3(V),F,0),30);p.auv=boxuv(A3(V),F,0,True)
    if (vnorm(p)[1::4,2]).mean()<0:p.flip()
for s in(-1,1):
    ln=[[s*.560,1.318,.885],[s*.557,1.326,.93],[s*.553,1.330,Zc-.001]];sweep('enamel',rnd([[-.012,-.010],[.012,-.010],[.012,.010],[-.012,.010]],.005,3),ln,(0,1,0),sharp=50)
# pedals hung from their box under the dash: two square pads, and the long one
for x,kind in((-.445,0),(-.335,0),(-.215,1)):
    py=.405 if not kind else .400;pz=.640 if not kind else .628
    arm=spline([[x+.012,.640,.545],[x+.012,.560,.552],[x+.008,.480,.590],[x,py+.030,pz-.016],[x,py,pz-.010]],5);sweep('steel',rnd([[-.0035,-.0095],[.0035,-.0095],[.0035,.0095],[-.0035,.0095]],.0015,1),arm,(0,.25,1),sharp=40)
    w,h=(.058,.052) if not kind else (.040,.112)
    with Group() as pd:
        prism('rubber',rnd([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]],.008,4),.012,.003,3,dens=1.8)
        if not kind:
            for k in range(6):box('rubber',(0,-h/2+.0078+k*.0073,.0066),(w*.80,.0032,.0040),.0012,2,dens=1.8)
        else:
            for k in range(4):box('rubber',(-.0117+k*.0078,0,.0066),(.0032,h*.84,.0040),.0012,2,dens=1.8)
    pd.rot('x',-.45).move(x,py,pz)
box('under',(-.325,.655,.545),(.29,.05,.06),.006,2,dens=.4);tube('steel',[[-.47,.640,.545],[-.18,.640,.545]],.0075,12)
# the wheel's rim, as the car's own but rounder, with grips for the fingers
wc_,tl_=A3([-.335,.868,.905]),.47;a=np.linspace(0,2*pi,97)[:-1];rim=np.array([[.186*math.cos(t),-.186*math.sin(t)*-1,0] for t in a]);p=tube('rim_',rim,[.0122+.0007*max(0,math.cos(24*t))*(1 if math.sin(t)<.2 else 0) for t in a],14,closed=True,sharp=180,dens=1.4);p.rot('x',-tl_).move(*wc_)
# the scuttle's inner lip, up to the foot of the glass, and the bed of rubber the glass sits in
xs_=np.linspace(-.640,.640,33);P=[]
for x in xs_:
    zb_=carparts.ws(x,.925);P.append([[x,.895,zb_+.055],[x,.912,zb_+.030],[x,.922,zb_+.004],[x,.920,zb_-.020],[x,.905,zb_-.030]])
p=grid('enamel',np.array(P),sharp=60)
if vnorm(p)[:,1].mean()<0:p.flip()
tube('rubber',[[x,.9245,carparts.ws(x,.925)+.001] for x in xs_],.0085,10,sharp=180)
# the gaiter: four folds of rubber, narrowing to a collar; a short lever and its ball
fo=[];r0,y0=.050,.4215
for i in range(4):
    r=r0-.0095*i;y=y0+.0165*i;fo+=[(r-.0075,y),(r,y+.0045),(r+.0008,y+.0080),(r-.0012,y+.0115),(r-.0085,y+.0150)]
fo+=[(.0125,y0+.0680),(.0118,y0+.0760),(.0098,y0+.0790)];g_=lathe('rubber',spline(fo,2),30,(0,0,.985),sharp=180,dens=1.6)
tube('steel',spline([[0,.485,.985],[0,.545,.979],[0,.592,.968]],6),.0062,14);a_=np.linspace(-1.25,pi/2,16);lathe('rim_',[(.0090,-.0265),(.0100,-.0235)]+[(.0235*math.cos(t),.0235*math.sin(t)) for t in a_[1:]],32,(0,.612,.963),A3([0,.98,-.18]),sharp=180,dens=1.6)
# the lever's flange, and the brake in its cast housing
prism('plastic',rnd([[-.062,-.070],[.062,-.070],[.062,.070],[-.062,.070]],.012,4),.007,.002,2).rot('x',-pi/2).move(0,.4175,.985)
for sx in(-1,1):
    for sz in(-1,1):lathe('steel',[(.0052,0),(.0048,.0014),(.0026,.0022),(0,.0024)],14,(sx*.050,.4205,.985+sz*.058),dens=2)
prism('steel',rnd([[-.030,-.080],[.030,-.080],[.030,.080],[-.030,.080]],.010,3),.006,.0015,2).rot('x',-pi/2).move(0,.4175,1.400)
for sx in(-1,1):
    for z in(1.335,1.465):lathe('steel',[(0,0),(.0065,0),(.0065,.0045),(.0052,.0055),(0,.0055)],6,(sx*.021,.4205,z),sharp=20,dens=2)
    o=rnd([[-.052,.0],[.052,.0],[.040,.024],[.012,.044],[-.012,.044],[-.040,.020]],[.004,.004,.012,.012,.012,.012],4);p=prism('steel',np.c_[-o[:,0],o[:,1]][::-1],.0055,.0015,2);p.rot('y',pi/2);p.move(sx*.0165,.420,1.405)
tube('steel',[[-.024,.450,1.405],[.024,.450,1.405]],.0060,12)
tube('steel',spline([[0,.448,1.415],[0,.462,1.375],[0,.484,1.320],[0,.500,1.285]],5),.0085,12)
g=spline([[0,.492,1.302],[0,.508,1.262],[0,.528,1.205],[0,.538,1.172]],7);tube('plastic',g,[.0150,.0152,.0142,.0150,.0140,.0149,.0139,.0148,.0138,.0147,.0138,.0146,.0137,.0145,.0137,.0144,.0137,.0143,.0138,.0142,.0140,.0138][:len(g)],16,dens=1.6)
lathe('chrome',[(.0072,0),(.0072,.013),(.0060,.0155),(0,.016)],18,(0,.539,1.170),A3([0,.30,-1.]),sharp=40,dens=1.6)
# four stands under it, as a garage would
yg=-.14/K
def stand(x,z,yaw):
    with Group() as g:
        H=.219-yg
        for a in range(3):
            t=a*2*pi/3+.5;f=A3([.105*math.sin(t),0,.105*math.cos(t)]);u=A3([.018*math.sin(t),H*.62,.018*math.cos(t)]);d=u-f;p=sweep('stand',rnd([[-.017,-.0035],[.017,-.0035],[.017,.0035],[-.017,.0035]],.001,1),[f,u],np.cross(d,[0,1,0]),sharp=40);box('stand',f+[0,.0025,0],(.036,.005,.036),.001,1)
            t2=t+2*pi/3;a_=f*.62+u*.38;b_=A3([.105*math.sin(t2),0,.105*math.cos(t2)])*.62+A3([.018*math.sin(t2),H*.62,.018*math.cos(t2)])*.38;tube('stand',[a_,b_],.0038,8)
        lathe('stand',[(.0155,H*.45),(.0155,H*.66),(.0190,H*.665),(.0190,H*.70),(.0130,H*.70)],20,sharp=30);lathe('steel',[(.0125,H*.45),(.0125,H-.014),(0,H-.014)],18)
        for k in range(3):lathe('under',[(.0042,.0003),(0,.0003)],10,(0,H*(.74+.075*k),.0125),'z',dens=.4)
        tube('steel',[[-.034,H*.682,0],[.030,H*.682,0]],.0048,10);tube('steel',[[.030,H*.682,0],[.040,H*.67,0],[.042,H*.60,0]],.0022,7,4)
        p=prism('stand',rnd([[-.034,.012],[-.030,-.004],[.030,-.004],[.034,.012],[.026,.012],[.022,.005],[-.022,.005],[-.026,.012]],.002,2),.060,.001,1,at=(0,H-.012,0))
    g.rot('y',yaw).move(x,yg,z)
for x,z,a in((-.50,.80,.2),(.50,.80,1.1),(-.50,1.36,.7),(.50,1.36,-.3)):stand(x,z,a)
for p in parts:p.v=p.v*K+OFF;p.uv=p.uv*(1 if p.mat in('gauge','gauge2','glass') else K);p.auv=None if p.auv is None else p.auv*K
def wet(m):
    m.surface_render_method='BLENDED';m.use_backface_culling=False;nt=m.node_tree;b=nt.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.03;b.inputs['Base Color'].default_value=(.27,.36,.38,1)
    if 'geo' in sys.argv:b.inputs['Alpha'].default_value=.2;return
    u=nt.nodes.new('ShaderNodeUVMap');u.uv_map='tile'
    def T(n,data):
        x=nt.nodes.new('ShaderNodeTexImage');x.image=bpy.data.images.load(os.path.join(TEX,n));x.image.scale(768,768);x.image.pack();x.image.colorspace_settings.name='Non-Color' if data else 'sRGB';nt.links.new(u.outputs[0],x.inputs[0]);return x
    c=T('glass_c.png',False);nt.links.new(c.outputs[0],b.inputs['Base Color']);nt.links.new(c.outputs[1],b.inputs['Alpha']);n=nt.nodes.new('ShaderNodeNormalMap');n.uv_map='tile';nt.links.new(T('glass_n.png',True).outputs[0],n.inputs[1]);nt.links.new(n.outputs[0],b.inputs['Normal'])
finish(sys.argv[sys.argv.index('--')+1],sizes={'a':2048},own={'glass':wet},aodist=.30,q=80)
