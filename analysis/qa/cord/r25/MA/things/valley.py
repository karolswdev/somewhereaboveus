# The request stop (builder: src/cord/leaks/two.ts, valley). The pole is the origin; the flag stands off it toward the road, turned
# half a radian; the bench is behind it to the left, its feet let well into ground that is not level.
from forge import *
SHEETS=dict(stop=dict(size=2048,mats=['zinc','sign','case','paper','bolt']),bench=dict(size=2048,mats=['wood','green','coach']),glass=dict(size=256,mats=['glass'],plain=True,alpha=True,tile=.22))
REACH=.25;GROUND=0.
S=(-1,1);r=.038
def strap(y,out,half,t=.0030,w=.030):
    """A band round the pole whose two ends come together and pinch a plate that lies along +x. out: how far the ears go."""
    a=np.linspace(np.radians(24),np.radians(336),30);R=r+t/2+.0004;ring=[(R*np.cos(x),R*np.sin(x)) for x in a];e=.0034+t/2
    p=[(out,e),(r+.030,e),(r+.013,e+.001)]+ring+[(r+.013,-e-.001),(r+.030,-e),(out,-e)]
    q=spline([(x,0,z) for x,z in p],64);return sweep('zinc',q+V(0,y,0),rect(t,w,.0008,1),up=(0,1,0),step=None,sharp=50).set(half=half) if 0 else sweep('zinc',q+V(0,y,0),rect(t,w,.0008,1),up=(0,1,0),step=None,sharp=50)
def bolted(mat,x,y,z0,z1,head,nut):
    H=Heap();H.add(washer(mat,.0125,.0018,(x,y,z1),(0,0,1)),hexnut(mat,.0090,.0062,(x,y,z1+.0018),(0,0,1),0,.2),washer(mat,.0125,.0018,(x,y,z0),(0,0,-1)),hexnut(mat,.0090,.0070,(x,y,z0-.0018),(0,0,-1),.0055,.5));return H
def parts():
    A=Heap();top=2.76
    # Pole and its pressed cap.
    A.add(tube('zinc',[(0,-.30,0),(0,top,0)],r,30,caps='none',step=.4));A.add(lathe('zinc',[(r+.0006,-.030),(r+.0034,-.0295),(r+.0036,-.006),(r+.0050,-.002),(r+.0046,.004),(r-.002,.0095),(.020,.0165),(0,.0185)],30,(0,top,0),sharp=50))
    # The flag: built along +x, then turned to stand off toward +z.
    F=Heap();x0=.070;w,h=.50,.40;cy=2.50
    def dent(v):
        x,y,z=v.T;k=np.clip((x-(x0+w-.11))/.11,0,1)*np.clip((cy-.06-y)/.14,0,1);return np.c_[x,y,z+.007*k**1.6+.0016*np.sin(x*11+y*7)]
    o=dense(rnd(rect(w,h),.018,4),.035,True);n=11;m=9
    # (A grid inside it, so that it can be bent and carry its bow.)
    c_=.018*(1-np.tan(np.linspace(pi/4,0,5)))[:-1];X=np.r_[-w/2+c_,np.linspace(-w/2+.018,w/2-.018,13),(w/2-c_)[::-1]];Y=np.r_[-h/2+c_,np.linspace(-h/2+.018,h/2-.018,10),(h/2-c_)[::-1]]
    def cell(sx,sy):
        x=X[sx];y=Y[sy];cx=np.clip(x,-w/2+.018,w/2-.018);cyy=np.clip(y,-h/2+.018,h/2-.018);d=V(x-cx,y-cyy)
        if abs(d[0])>1e-9 and abs(d[1])>1e-9:d=d/np.linalg.norm(d)*np.abs(d).max()
        return cx+d[0],cyy+d[1]
    G=np.array([[(x0+w/2+a,cy+b,.0015) for a,b in [cell(i,j) for j in range(len(Y))]] for i in range(len(X))]);F.add(cloth('sign',G,.0030,sharp=50).bend(dent))
    for y in(cy+h/2-.042,cy-h/2+.042):F.add(strap(y,x0+.058,0));F.add(bolted('bolt',x0+.034,y,-.0066,.0066,0,0))
    F.mark();F.turn('y',-pi/2+.5);A.add(F)
    # The timetable case, banded to the front of the pole a little off its middle.
    C=Heap();cw,ch,cd=.220,.360,.034;fr=.018
    sec=[(-.0,-.0),(fr,0),(fr,.0040),(.0040,.0060),(.0036,cd),(0,cd)]
    ring=rect(cw,ch);path=[(x,y,0) for x,y in rnd(ring,.004,2)]
    fs=ccw(np.array([(0,0),(0,-cd),(fr,-cd),(fr,-cd+.010),(fr-.0015,0),(fr-.003,.0010),(.003,.0010)]))
    C.add(plate('case',rnd(ring,.004,2),cd,holes=[rnd(rect(cw-2*fr,ch-2*fr),.002,1)],bev=.0016,seg=2))
    C.add(plate('case',rect(cw-.004,ch-.004),.0015).move(0,0,-cd+.0010))
    g=np.array([[(x,y,-.0150+.0022*np.sin(x*23+1)*np.sin(y*11)+.0060*smooth(x,.06,.094)*smooth(-y,.09,.17)) for y in np.linspace(-.158,.158,13)] for x in np.linspace(-.0905,.0905,9)]);C.add(cloth('paper',g))
    C.add(cloth('glass',np.array([[(x,y,-.0050) for y in(-.164,.164)] for x in(-.093,.093)])))
    for y in(-ch/2+fr/2,ch/2-fr/2):
        for x in(-cw/2+fr/2,0,cw/2-fr/2):C.add(lathe('bolt',[(.0046,0),(.0044,.0012),(.0030,.0022),(.0012,.0023),(.0010,.0012),(0,.0012)],12,(x,y,0),(0,0,1)))
    C.move(.030,1.42,r+cd+.0045)
    for y in(1.42-.125,1.42+.125):
        a=np.linspace(np.radians(-30),np.radians(210),26);R=r+.0016;p=[(.062,r+.0035)]+[(R*np.sin(t+pi/2)*1.0,-R*np.cos(t+pi/2)*-1.0) for t in a][:0]+[(R*np.cos(t),-R*np.sin(t)) for t in a]+[(-.052,r+.0035)]
        p=[(.066,r+.0030),(.044,r+.0030)]+[(R*np.cos(t),R*np.sin(t)) for t in np.radians(np.linspace(38,-218,26))]+[(-.044,r+.0030),(-.066,r+.0030)]
        C.add(sweep('zinc',np.array([(x,y,z) for x,z in p]),rect(.0026,.022,.0006,1),up=(0,1,0),step=None,sharp=50))
        for x in(-.055,.055):C.add(rivet('bolt',.0055,.0030,(x,y,r+.0018),(0,0,-1)))
    A.add(C)
    # ---- the bench: three slats and two, on two frames of angle iron with a rail along between them
    B=Heap();sy=.4050;fall=-.34;t=.0062;L=ccw(np.array([(0,0),(.052,0),(.052,t),(t+.003,t),(t,t+.003),(t,.052),(0,.052)]));L=rnd(L,[.004,.001,.001,.002,.002,.001,.001],2)
    ang=lambda a,b,up,sx=1,sy_=1:sweep('green',[a,b],L*[sx,sy_],up=up,step=.25,sharp=35)
    rng=np.random.default_rng(11);frame=Heap();lean=np.radians(13)
    for s in S:
        x=s*.525
        frame.add(ang((x,fall,.190),(x,sy-.046,.190),(0,0,-1),-s))
        frame.add(ang((x,fall,-.190),(x,sy+.010,-.190),(0,0,-1),-s))
        # The back's upright: the same bar bent over to lean, up to the last slat.
        d=V(0,np.cos(lean),-np.sin(lean));a=V(x,sy+.010,-.190);frame.add(ang(a,a+d*.400,(0,0,-1),-s))
        frame.add(ang((x,sy-.0455,.189),(x,sy-.0455,-.185),(0,-1,0),-s))
    for z,q in((.150,1),(-.150,-1)):frame.add(sweep('green',[(-.520,sy-.030,z),(.520,sy-.030,z)],L*[-q*.8,-.8],up=(0,1,0),step=.3,sharp=35))
    B.add(frame)
    def slat(w,h,k,at,tilt=0.,L_=1.2):
        f=rng.uniform(0,6.28,8)
        def wear(P,D):
            x,y,z=P.T;e=np.abs(x)/(L_/2);bow=.0016*np.cos(x*2.4+f[0])*k+.0010*np.sin(x*7+f[1]);u=D/np.linalg.norm(D,axis=1)[:,None]
            chew=.0005*(np.sin(x*31+f[2])+np.sin(x*53+f[3]))*((np.abs(D[:,1])>.2)&(np.abs(D[:,2])>.2));sag=-.0035*(1-e**2)*(at[1]<.5)
            crack=0*x;return P+u*(chew-.0008*np.sin(z*60+f[4]))[:,None]+np.c_[.0015*np.sin(z*40+f[5])*(e>.99),bow*0+sag,bow]
        p=rbox('wood',(L_+rng.uniform(-.004,.004),h,w),.0065,2,(22,2,3),f=wear,sharp=70);p.v0=p.v+V(k*2.3,k*1.1,k*.7);p.turn('x',tilt).move(*at);return p
    for i,z in enumerate((.140,0,-.140)):B.add(slat(.128,.046,i+1,(0,sy-.003,z)))
    # (Its top is the height the builder gives the seat.)
    n=V(0,np.sin(lean),np.cos(lean));d=V(0,np.cos(lean),-np.sin(lean));base=V(0,sy+.010,-.190)
    for i,u in enumerate((.165,.330)):c=base+d*u+n*.0195;B.add(slat(.115,.036,i+4,c,pi/2-lean))
    for s in S:
        x=s*.500
        for z in(.140,0,-.140):B.add(lathe('coach',[(.0165,-.0010),(.0163,.0008),(.0130,.0040),(.0070,.0060),(0,.0066)],14,(x,sy+.0195-.0,z),(0,1,0),sharp=70));B.add(washer('coach',.0120,.0018,(x,sy-.052,z),(0,-1,0)),hexnut('coach',.0092,.0070,(x,sy-.0538,z),(0,-1,0),.0060,z*9))
        for u in(.165,.330):c=base+d*u+V(x,0,0);B.add(lathe('coach',[(.0165,-.0010),(.0163,.0008),(.0130,.0040),(.0070,.0060),(0,.0066)],14,c+n*.0373,n,sharp=70));B.add(washer('coach',.0120,.0018,c-n*.0056,-n),hexnut('coach',.0092,.0070,c-n*.0074,-n,.0060,u*9))
    B.move(-1.2,-.0170,-.55);A.add(B);return A
