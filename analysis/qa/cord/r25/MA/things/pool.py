# The lane rope. The line is the builder's own (src/cord/leaks/one.ts, pool): the last two metres ride the basin's water.
from forge import *
SHEETS=dict(float=dict(size=2048,mats=['red','ivory']),steel=dict(size=1024,mats=['cable','iron']))
REACH=.10;GROUND=None
r=.058;deck=.008+r;water=-.147+.012
PTS=[(-.06,.014,2.94),(-.02,deck,2.6),(.03,deck,1.3),(-.03,deck,0),(.02,deck,-1.1),(.1,deck,-1.8),(.27,deck+.012,-2.22),(.42,deck+.012,-2.42),(.53,water+.11,-2.55),(.62,water+.01,-2.67),(.87,water,-3),(1.42,water,-3.1),(1.82,water,-2.7),(1.87,water,-2.1),(1.57,water,-1.65)]
def shell(mat,near=True):
    """One float, blown in a two-part mould: end faces almost flat, soft shoulders, five grooves, a flared bore."""
    L=.0505;H=[(.0088,-.036),(.0092,-.0452),(.0140,-.0492),(.0340,-.0503),(.0465,-.0472),(.0535,-.0400),(.0565,-.0320)]
    for k in range(5) if near else ():
        z=(k-2)*.0118;H+=[(.0577,z-.0023),(.0552,z-.0006),(.0552,z+.0006),(.0577,z+.0023)]
    H+=[(a,-b) for a,b in H[6::-1]];return lathe(mat,H,32 if near else 18,sharp=70)
def parts():
    A=Heap();line=spline(PTS,900);s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(line,axis=0),axis=1))];L=s[-1];at=lambda u:np.array([np.interp(u,s,line[:,k]) for k in range(3)]);way=lambda u:unit(at(u+.02)-at(u-.02))
    pitch=.118;rng=np.random.default_rng(3);n=0;put=[]
    while (n+.5)*pitch<L-.3:put.append(.3+(n+.5)*pitch);n+=1
    # Three painted one by one of each colour, so that no two neighbours are scuffed alike.
    own={};
    for i,u in enumerate(put):
        red=i%6<3;near=u<3.6;key=(red,(i%3)*1+3*((i//6)%2) if near else 6+i%2);p=shell('red' if red else 'ivory',near);p.v0=p.v+V(key[1]*.9,(0 if red else 3.),0)
        if key in own:p.src=own[key]
        else:own[key]=p
        d=way(u);wet=at(u)[1]<0
        # Each has slid and turned on the cable as it liked; the hole is bigger than the cable, so on the tiles it lies a little lower.
        p.xf(to(d,rng.uniform(0,6.28))@rot('x',rng.normal()*.02),at(u)+d*rng.uniform(-.0045,.0045)+V(0,0 if wet else -.0076,0));A.add(p)
    # The cable: seven strands under a clear jacket.
    LOW=lambda u:V(0,-.0042*float(smooth(u,.30,.45))*float(smooth(at(u)[1],.0,.06)),0)
    A.add(tube('cable',np.array([at(u) for u in np.linspace(.012,.33,24)]),.0049,12,step=None))
    gaps=np.array([at(u)+LOW(u) for u in np.linspace(.33,put[-1]+.066,150)]);A.add(tube('cable',gaps,.0046,8,step=None))
    e=put[-1]+.058;d=way(e);A.add(lathe('iron',[(.006,0),(.0105,.001),(.011,.003),(.011,.015),(.0105,.017),(.006,.018),(0,.018)],18,at(e),d))
    # The near end lies on the tiles: ferrule, thimble, ring, snap hook.
    p0=at(.012);d=-way(.03);d[1]=0;d=unit(d);sd=np.cross(V(0,1,0),d);up=V(0,1,0)
    y=lambda q,h:V(q[0],h,q[2])
    f0=p0;A.add(sweep('iron',[f0-d*.004,f0,f0+d*.038,f0+d*.042],circle(1,24),scale=[(.0105,.0090),(.0140,.0115),(.0150,.0115),(.0115,.0090)],up=up,step=None,sharp=50))
    # (a frame for flat things on the deck: s across, t along the line's end)
    F=lambda s,t,h:y(f0,0)+sd*s+d*t+up*h
    eye=[(.0055,.040),(.0150,.056),(.0215,.074),(.0190,.092),(.0085,.1035),(-.0085,.1035),(-.0190,.092),(-.0215,.074),(-.0150,.056),(-.0055,.040)]
    e=spline([(a,b,0) for a,b in eye],40);A.add(tube('cable',[F(a,b,.0125) for a,b,_ in e],.0047,10,step=None))
    q=ccw(e[3:-3,:2]);q=inset(spline(q,40,True),.0052);A.add(sweep('iron',[F(a,b,.0125) for a,b in q],[(.0012,-.0066),(-.0014,-.0066),(.0000,-.0030),(.0000,.0030),(-.0014,.0066),(.0012,.0066),(.0022,.0040),(.0022,-.0040)] if 0 else [(-.0016,-.0066),(.0002,-.0066),(.0014,-.0034),(.0014,.0034),(.0002,.0066),(-.0016,.0066),(-.0008,.0030),(-.0008,-.0030)],closed=True,up=up,step=None,sharp=45))
    # The ring leans through the eye and through the hook's own small eye.
    ring=Heap([tube('iron',np.c_[.0240*np.cos(a_:=np.arange(36)/36*2*pi),.0240*np.sin(a_),0*a_],.0060,12,closed=True)]);ring.turn('x',pi/2);R=np.stack([sd,up,d],1);ring.xf(rot('x',-.42));ring.xf(R,F(.002,.1105,.0165));A.add(ring)
    W=lambda s,t,h=.0092:F(.004+s*np.cos(.35)+t*np.sin(.35),.1235-s*np.sin(.35)+t*np.cos(.35),h)
    body=[(-.0085,.0),(.0045,-.0030),(.0140,.0060),(.0175,.022),(.0290,.075),(.0250,.099),(.0060,.1160),(-.0150,.111),(-.0275,.093),(-.0270,.079)]
    A.add(tube('iron',[W(a,b) for a,b,_ in spline([(a,b,0) for a,b in body],56)],.0076,14,step=None,caps='round'))
    gate=[(-.0267,.0775),(-.0165,.022),(-.0135,.010)];A.add(tube('iron',[W(a,b) for a,b in gate],  .0066,12,caps='round',step=.03));A.add(tube('iron',[W(-.0135,.012),W(-.0110,.003),W(-.0060,-.0015)],.0056,12,step=None,caps='round',smooth_=8))
    for t in(.030,):A.add(rod('iron',W(-.0172,t,.0005),W(-.0172,t,.0145),.0026,10,caps='round'))
    A.add(tube('iron',[W(-.0110,.0035),W(.0,.0190),W(.0140,.0190)],.0036,10,smooth_=10,caps='round'))
    return A
