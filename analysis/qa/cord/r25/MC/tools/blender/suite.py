# The corridor clock, after suite/concept. Life size is 0.320 across; the thing is hung at 2.434 times that, as before.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from paint import *
start();K=2.4338
def aged(s,d):
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);x,z=p.outputs[0],p.outputs[2];r=s.m('SQRT',s.m('ADD',s.m('MULTIPLY',x,x),s.m('MULTIPLY',z,z)))
    f=s.m('MULTIPLY',s.ramp(r,.17,.335),s.ramp(s.noise(5,detail=5),.25,.75,.35,1));d['col']=s.mix(s.m('MULTIPLY',f,.42),d['col'],lin('#c39d62'))      # smoke, thickest at the rim
    g=s.ramp(s.noise(4.4,detail=6,rough=.62),.56,.74);d['col']=s.mix(s.m('MULTIPLY',g,.30),d['col'],lin('#c9a873'))
def nicks(s,d):
    q=s.noise(16,detail=8,rough=.72);a=s.ramp(s.noise(3.3,detail=2),.50,.62);f=s.m('MULTIPLY',s.ramp(q,.655,.67),a);d['col']=s.mix(s.m('MULTIPLY',f,.85),d['col'],lin('#5a3d22'));d['height']=s.m('ADD',d['height'],s.m('MULTIPLY',f,-.0006))
    z=s.n('SeparateXYZ');s.link(s.geo.outputs['Normal'],z.inputs[0]);p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);u=s.ramp(z.outputs[2],.2,.95);d['col']=s.mix(s.m('MULTIPLY',u,.34),d['col'],lin('#a88f66'));d['rough']=s.lerp(s.m('MULTIPLY',u,.7),d['rough'],.8)
surface('bakelite','#dcb981',rough=.30,mottle=.07,mscale=6,fleck=('#8a6232',150,.09,.75),bump=[(60,.00025),(7,.0010)],dirt=('#4e3318',.85,.012),scratch=('#8c6636',.55),hook=nicks)
surface('face','#ecd8ae',rough=.78,mottle=.035,mscale=5,fleck=('#b98d55',150,.05,.55),bump=[(260,.00006)],dirt=('#6b5232',.65,.05),hook=aged)
surface('spacer','#a08c68',rough=.6,mottle=.1,mscale=9,dirt=('#3a2a16',.8,.03))
def lathed(s,d):
    p=s.n('SeparateXYZ');s.link(s.geo.outputs['Position'],p.inputs[0]);x,z=p.outputs[0],p.outputs[2];r=s.m('SQRT',s.m('ADD',s.m('MULTIPLY',x,x),s.m('MULTIPLY',z,z)));c=s.n('CombineXYZ');s.link(s.m('MULTIPLY',r,900),c.inputs[0]);h=s.noise(1.,at=c.outputs[0],detail=2);d['rough']=s.m('ADD',d['rough'],s.ramp(h,.3,.7,-.12,.12));d['col']=s.scale(d['col'],s.ramp(h,.3,.7,.86,1.1))
surface('alu','#cbc7be',rough=.30,metal=1.,mottle=.10,mscale=20,dirt=('#4b3d2b',.85,.010),hook=lathed,scratch=('#6d675d',.4))
surface('nickel','#c0b5a2',rough=.28,metal=1.,mottle=.25,mscale=60,dirt=('#3a2a18',.8,.008),hook=lathed)
surface('brass','#96713f',rough=.35,metal=1.,mottle=.2,mscale=60)
surface('ink','#1f1e1d',rough=.62,mottle=.10,mscale=30)
surface('black','#1b1a19',rough=.36,mottle=.10,mscale=20,edge=('#6d6860',.30,.0012,.4,.6),dust=('#8c8272',.10))
surface('red','#7d221b',rough=.34,mottle=.12,mscale=40)
surface('back','#c9b591',rough=.55,mottle=.08,dirt=('#4a3820',.8,.05));surface('brown','#47301f',rough=.55,mottle=.1,bump=[(300,.0003)]);surface('steel','#8e785e',rough=.42,metal=1.,mottle=.3,mscale=70)
H=lambda pr,m,n=96,**k:lathe(m,pr,n,ax='z',**k)
node('wall_clock')
# the case: from the seam forward, over the shoulder, to the lip that holds the bezel; and the ring behind the seam
sh=spline([(.1600,.030),(.1597,.0355),(.1575,.0410),(.1535,.0447),(.1485,.0462)],5)
H([(.1596,.0061),(.1600,.0066),(.1601,.020),*sh,(.1440,.0466),(.1405,.0464),(.1385,.045)],'bakelite',128,sharp=40)
H([(.1580,.0063),(.1596,.0061)],'bakelite',128,dens=.3);H([(.1530,.0004),(.1575,.0000),(.1594,.0010),(.1601,.0028),(.1600,.0052),(.1594,.0058),(.1578,.0060)],'bakelite',128,sharp=40)
H([(.150,.0006),(.1530,.0004)][::-1],'bakelite',96,dens=.3)
# bezel: turned, with a bead and a hollow
H([(.1420,.0455),(.1425,.0480),(.1422,.0490),(.1412,.0496),(.1400,.0497),(.1385,.0493),(.1375,.0492),(.1366,.0486),(.1362,.0474),(.1362,.0440)],'alu',128,sharp=32)
H([(.1368,.0445),(.1345,.0440),(.1342,.0425),(.1342,.0345)],'spacer',128,sharp=40)
H([(.1360,.0340),(.0044,.0340)],'face',128);H([(.0044,.0340),(.0044,.030)],'ink',24,dens=.4)
def bar(a,r0,r1,w):p=box('ink',(0,(r0+r1)/2,.0342),(w,r1-r0,.0006),.0001,1);p.rot('z',-a);return p
for i in range(12):bar(i*pi/6,*((.078,.126,.0085) if i%3==0 else (.088,.109,.0055)))
for i in range(60):
    if i%15:a=i*pi/30;H([(.00155,.0340),(.0015,.0344),(0,.0344)],'ink',12,sharp=30).move(.122*sin(a),.122*cos(a),0)
H([(.0040,.0335),(.0040,.0364),(.0026,.0366),(.0026,.0388),(.0012,.0390),(.0012,.0420)],'brass',28,sharp=30)
# the glass: a shallow watch-glass, its edge under the bezel
node('wall_clock_glass');R=(.1372**2+.0125**2)/(2*.0125);pr=[(r,.0472+math.sqrt(R*R-r*r)-(R-.0125)) for r in np.linspace(.1368,0,15)];H(pr,'glass',72,sharp=180)
# the hands, all at noon; the room turns them
def hand(nm,m,out,z,t,bev=.0003):
    node('wall_clock_'+nm+'_hand');p=prism(m,out,t,bev,2,at=(0,0,z),grain=1);p.v[:,2]+=.0006*np.exp(-(p.v[:,0]/.0016)**2)*(p.v[:,2]>z) if False else 0;return p
def blade(l,w0,w1,tail,hub):
    c=[(hub*sin(a),hub*cos(a)) for a in np.linspace(pi*.75,pi*1.25,9)] if not tail else [(w0/2,-tail),(-w0/2,-tail)]
    s_=math.sqrt(max(hub*hub-(w0/2)**2,0));L=[(-hub*sin(a),hub*cos(a)) for a in np.linspace(pi*.98,math.asin(min(1,w0/2/hub)),9)];Rr=[(-x,y) for x,y in L[::-1]]
    return [(w1/2,l),*Rr,*L,(-w1/2,l)][::-1]
hand('hours','black',blade(.074,.0110,.0068,0,.0068),.0370,.0008);hand('minute','black',blade(.117,.0062,.0030,0,.0060),.0391,.0007)
o=[(.0004,.121),(.00085,.0),(.00085,-.0165)];o+=[(.0042*sin(a),-.0205+.0042*cos(a)) for a in np.linspace(.22,2*pi-.22,20)];o+=[(-.00085,-.0165),(-.00085,0),(-.0004,.121)];hand('second','red',o[::-1],.0411,.0006,.00015)
H([(.0080,.0414),(.0081,.0424),(.0078,.0434),(.0066,.0440),(.0016,.0444)],'nickel',48,sharp=30);H([(.0012,.0442),(.0011,.0450),(.0006,.0453),(0,.0453)],'brass',16)
# behind, for whoever looks round the edge of it
node('wall_clock');H([(.155,.0052),(0,.0052)][::-1],'back',64,dens=.25,flip=False)
for a in(pi/4,3*pi/4,5*pi/4,7*pi/4):lathe('steel',[(0,0),(.0055,0),(.0052,.0018),(0,.002)][::1],16,(.132*sin(a),.132*cos(a),.0052),'-z',dens=.5)
box('brown',(0,0,.0045),(.080,.072,.004),.0015,2,dens=.3)
for p in parts:p.v=p.v*K;p.uv=p.uv*K
def glass(m):
    b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.80,.86,.84,1);b.inputs['Alpha'].default_value=.07;b.inputs['Roughness'].default_value=.06;m.surface_render_method='BLENDED';m.use_backface_culling=True
hs=tuple(f'wall_clock_{n}_hand' for n in('hours','minute','second'))
finish(sys.argv[sys.argv.index('--')+1],own={'glass':glass},hideao=[hs],aodist=.12,ground=False)
