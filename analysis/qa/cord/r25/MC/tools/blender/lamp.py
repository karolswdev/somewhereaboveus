# The jointed desk lamp: the tall one's, and the visitor's. After concepts/room (desk, details).
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from paint import *
start()
steel='#8c8174'
surface('black','#29292c',rough=.42,mottle=.16,mscale=9,edge=('#8f8778',.80,.0022,.38,.9),dirt=('#5a5348',.55,.03),bump=[(420,.00006),(30,.00012)],dust=('#8d8577',.16),scratch=('#6d675f',.22))
surface('steel','#a39a8c',rough=.30,metal=1.,mottle=.12,brushed=.10,dirt=('#3a3128',.7,.012))
surface('brass','#b08a48',rough=.34,metal=1.,mottle=.2,mscale=30,dirt=('#3b2a14',.8,.01))
surface('inside','#d9d2c2',rough=.45,mottle=.08,mscale=12,dirt=('#7a6544',.65,.05),bump=[(300,.00005)])
surface('bakelite','#2a1c14',rough=.38,mottle=.15,bump=[(200,.00004)])
surface('flex','#1b1b1c',rough=.55,mottle=.1,dirt=('#57504a',.4,.02),bump=[(700,.00005)])
surface('pit','#050505',rough=.9)
surface('felt','#2b3a2c',rough=.95,bump=[(900,.0002)])
# where it bends: foot, elbow, head
foot=A3([0,.066,.012]);elbow=A3([0,.402,.158]);head=A3([0,.585,-.112])
# the foot: a heavy spun disc, stepped, on felt
lathe('black',[(.0838,.0028),(.0850,.0048),(.0850,.0135),(.0843,.0165),(.0815,.0190),(.0745,.0215),(.060,.0232),(.024,.0243),(.0195,.0252),(.0185,.0268),(.0165,.0276),(0,.0276)],72,sharp=28)
lathe('black',[(0,.003),(.0838,.0028)],72,flip=False,dens=.2);lathe('felt',[(0,.0002),(.0785,.0002),(.0792,.0030)],48,dens=.15)
lathe('black',[(.0135,.025),(.0135,.0285),(.0105,.029),(.0098,.0335),(.0098,.050),(.0118,.0525),(.0118,.056),(.0,.057)],36,at=(0,0,.012),sharp=30)
lathe('steel',[(.0145,.0265),(.0145,.0288),(.0125,.0297),(.0,.0297)],36,at=(0,0,.012),sharp=30)
# rocker switch in the foot, and where the flex comes in
box('bakelite',(.0,.0243,.056),(.022,.006,.013),.0018,3,rot=('x',.10));box('bakelite',(.0,.0274,.0555),(.0125,.005,.0085),.0016,3,rot=('x',.22))
lathe('bakelite',[(0,0),(.0052,0),(.0052,.004),(.0040,.0055),(.0040,.012),(.0033,.013),(0,.013)],20,at=(0,.0100,.0835),ax='z')
def bolt(c,x,r=.0046):
    """A pivot's screw, seen on the side x: washer, domed head, slot."""
    s=1 if x>0 else -1;c=A3([c[0]+x,c[1],c[2]]);ax='x' if s>0 else '-x'
    lathe('steel',[(0,0),(r*1.55,0),(r*1.55,.0011),(r*1.35,.0014),(0,.0014)],28,c,ax,sharp=30)
    lathe('steel',[(r*.99,.0012),(r*1.02,.0026),(r*.86,.0040),(r*.5,.0048),(0,.0050)],28,c,ax,sharp=40)
    box('bakelite',c+[s*.0049,0,0],(.0008,r*1.5,r*.24),.0001,1,rot=('x',.7 if s>0 else -.35),dens=.3)
def knuckle(c,R,t):
    """Two cheeks and the hub between them."""
    for s in(-1,1):
        lathe('black',[(0,0),(R*.90,0),(R,.0012),(R,t-.0014),(R*.93,t),(R*.62,t),(R*.58,t-.0006),(0,t-.0006)],44,(c[0]+s*.0052,c[1],c[2]),'x' if s>0 else '-x',sharp=30);bolt(c,s*(.0052+t-.0006))
    lathe('steel',[(R*.55,-.0056),(R*.55,.0056)],28,c,'x')
def pair(a,b,off,r):
    """Two rods in one plane, a link either side of the line a-b."""
    a,b=A3(a),A3(b);d=(b-a)/np.linalg.norm(b-a);n=np.cross([1,0,0],d)
    for s in(-1,1):
        p,q=a+n*s*off,b+n*s*off;turned('black',p,q,[(0,r*.9),(.004,r),(.996,r),(1,r*.9)],18)
        for e,w in((p,1),(q,-1)):turned('steel',e+d*w*.016,e+d*w*.0205,[(0,r*1.18),(.12,r*1.32),(.88,r*1.32),(1,r*1.18)],18)
knuckle(foot,.0165,.0062);knuckle(elbow,.0190,.0066);knuckle(head,.0165,.0062)
pair(foot,elbow,.0098,.0048);pair(elbow,head,.0098,.0046)
# lugs the rods end in
for a,b in((foot,elbow),(elbow,foot),(elbow,head),(head,elbow)):
    d=(b-a)/np.linalg.norm(b-a);n=np.cross([1,0,0],d);o=rnd([[-.008,-.0125],[.020,-.0148],[.020,.0148],[-.008,.0125]],.004)
    p=prism('black',o,.0098,.0012,2);p.basis(a,d,n,np.cross(d,n))
box('black',(0,.060,.012),(.0100,.020,.018),.003,3)
# the head hangs from its knuckle on a short neck; the shade looks down and forward
tilt=.50;ax=A3([0,-math.cos(tilt),-math.sin(tilt)]);side=np.cross(ax,[1,0,0]);cap=head+A3([0,.004,-.046])
turned('black',head,cap,[(0,.0062),(.35,.0062),(.4,.0078),(.62,.0078),(.66,.0060),(1,.0060)],22)
def shade(prof,mat,n=72,**k):return lathe(mat,prof,n,cap,ax,**k)
# profile: (radius, along the axis toward the mouth); the lathe's height runs from the crown to the mouth, so it is seen flipped
bell=spline([(.0274,.0340),(.0300,.0365),(.0390,.0420),(.0500,.0520),(.0600,.0650),(.0675,.0800),(.0725,.0965),(.0752,.1140)],3);crown=spline([(0,-.0385),(.0085,-.0382),(.0150,-.0365),(.0205,-.0325),(.0240,-.0265),(.0254,-.0195)],3)
out=[(0,-.0385),(.0085,-.0382),(.0150,-.0365),(.0205,-.0325),(.0240,-.0265),(.0254,-.0195),(.0256,.0240),(.0275,.0252),(.0282,.0272),(.0282,.0322),(.0274,.0340),(.0300,.0365),(.0390,.0420),(.0500,.0520),(.0600,.0650),(.0675,.0800),(.0725,.0965),(.0752,.1140),(.0768,.1180),(.0778,.1195),(.0782,.1212),(.0774,.1228),(.0758,.1232),(.0748,.1222)]
out=[*crown,(.0256,.0240),(.0275,.0252),(.0282,.0272),(.0282,.0322),*bell,(.0756,.1160),(.0772,.1172),(.0786,.1190),(.0790,.1212),(.0782,.1232),(.0764,.1240),(.0748,.1230)]
shade(out,'black',sharp=30)
shade([(.0748,.1222),(.0742,.1140),(.0713,.0968),(.0663,.0805),(.0588,.0658),(.0490,.0532),(.0382,.0435),(.0250,.0365),(.0205,.0300),(.0200,.0),(0,.0)],'inside',sharp=40)
shade([(.0130,.000),(.0130,.034),(.0145,.0345),(.0145,.040),(.0115,.0405),(.0,.0405)],'bakelite',32,sharp=30)
shade([(.0118,.038),(.0118,.047),(.0,.047)],'brass',28)
# the bulb
g=[(.0,.0)];gl=[(.0128,.046),(.0132,.050),(.0165,.060),(.0225,.071),(.0268,.081),(.0282,.0905),(.0268,.1000),(.0222,.1085),(.0150,.1140),(.0070,.1163),(0,.1167)]
bulb=shade(gl,'bulb_light',36,sharp=180)
# cooling slots round the crown, the collar's screws, and the turn switch on top
for i in range(14):
    a=i/14*2*pi;d=cos(a)*A3([1,0,0])+sin(a)*side;p=box('pit',(0,0,0),(.0026,.012,.0010),.0004,2,dens=.3);p.basis(cap+ax*(-.0065)+d*.02552,np.cross(ax,d),ax,d)
for a in(0,pi):
    d=cos(a)*A3([1,0,0]);c=cap+ax*.012+d*.0252;p=lathe('brass',[(0,0),(.0046,0),(.0046,.0012),(.0036,.0022),(0,.0026)],24,c,d,sharp=35);p=box('bakelite',(0,0,0),(.0070,.0008,.0012),.0002,1,dens=.3);p.basis(c+d*.0024,ax*.8+side*.6,d,np.cross(ax*.8+side*.6,d))
top=cap-ax*.0375
lathe('bakelite',[(0,0),(.0088,0),(.0088,.004),(.0074,.0055),(.0070,.0125),(.0060,.0140),(.0045,.0142),(.0042,.0190),(0,.0190)],28,top,-ax,sharp=30)
# the flex: out of the crown, over in a loop, in at the upper knuckle; then down the arms, clipped, to the foot
e=top-ax*.017;u=-ax
tube('flex',[e,e+u*.012,e+u*.030+A3([0,0,.004]),e+u*.047+A3([.001,0,.020]),e+u*.050+A3([.004,0,.042]),e+u*.036+A3([.009,0,.062]),head+[.0145,.050,.024],head+[.0165,.026,.012],head+[.0165,.004,.014],head+[.0125,-.010,.034]],.0026,12,8)
def along(a,b,t,x=.0095,o=.0):d=(b-a);n=np.cross([1,0,0],d/np.linalg.norm(d));return a+d*t+[x,0,0]+n*o
tube('flex',[head+[.0125,-.010,.034],along(head,elbow,.36),along(head,elbow,.70),elbow+[.0160,.012,-.030],elbow+[.0215,-.006,-.010],elbow+[.0165,-.036,-.010],along(elbow,foot,.30),along(elbow,foot,.72),A3([.0135,.075,.020]),A3([.0125,.045,.031]),A3([.010,.0235,.036])],.0026,12,9)
for a,b,t in((head,elbow,.36),(head,elbow,.70),(elbow,foot,.30),(elbow,foot,.72)):
    d=(b-a)/np.linalg.norm(b-a);n=np.cross([1,0,0],d);c=a+(b-a)*t+[.0035,0,0];o=rnd([[-.0092,-.0163],[.0092,-.0163],[.0092,.0163],[-.0092,.0163]],.0055);p=sweep('steel',[(-.0004,-.003),(.0004,-.003),(.0004,.003),(-.0004,.003)],np.c_[o,np.zeros(len(o))],np.c_[o/np.linalg.norm(o,axis=1)[:,None],np.zeros(len(o))],closed=True);p.basis(c,[1,0,0],n,np.cross([1,0,0],n))
c=cap+ax*.088;print('BULB',c.round(4),'LOOKS',ax.round(3),'TOP',max(p.v[:,1].max() for p in parts))
def light(m):b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.86,.84,.78,1);b.inputs['Roughness'].default_value=.28
finish(sys.argv[sys.argv.index('--')+1],own={'bulb_light':light},aodist=.12,cull=True)
