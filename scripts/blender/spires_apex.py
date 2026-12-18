"""The ecstatic astronomer. Sculpt in metres around the nape, elbow and seated pivots.
Use the same cranial profile and laid locks as the elder on the Terrace, but lift
the cheek muscles, crease the eyes and build an open oral cavity for the laugh.
"""
from math import *
from random import Random
from mathutils import Vector
from emerge_forest import Casting

rnd=Random(1003)


def color(h):
    return Vector(tuple((x/255)**2.2 for x in bytes.fromhex(h)))
def ease(x):
    x=min(1,max(0,x))
    return x*x*(3-2*x)
def bell(x):
    return exp(-x*x)
def lerp(rows,y):
    i=1
    while i<len(rows)-1 and y>rows[i][0]: i+=1
    a,b=rows[i-1:i+1]
    f=(y-a[0])/(b[0]-a[0])
    return tuple(x+(z-x)*f for x,z in zip(a[1:],b[1:]))

class Sculpt:
    def __init__(self):
        self.vertices=[]
        self.colors=[]
        self.faces=[]
    def spin(self,rows,n,fn,sealed=False,reverse=False):
        first=len(self.vertices)
        for i,v in enumerate(rows):
            k=len(self.vertices)
            for j in range(n):
                x,y,z,c=fn(v,tau*j/n)
                self.vertices.append((x,-z,y))
                self.colors.append(c)
                if i:
                    a,b=k+j,k+(j+1)%n
                    q=(a-n,b-n,b,a)
                    self.faces.append(q[::-1] if reverse else q)
        if sealed:
            self.faces.extend([tuple(range(first,first+n))[::-1],tuple(range(k,k+n))])
    def oval(self,p,r,c,m=10,n=16,slant=0):
        def fn(u,a):
            x,y,z=r[0]*sin(a)*cos(u),r[1]*sin(u),r[2]*cos(a)*cos(u)
            return p[0]+x*cos(slant)-y*sin(slant),p[1]+y*cos(slant)+x*sin(slant),p[2]+z,c
        self.spin([(i/m-.5)*3.135 for i in range(m+1)],n,fn)
    def finish(self,name,ao=.09):
        cast=Casting()
        cast.p,cast.c,cast.f=self.vertices,self.colors,self.faces
        return cast.bake('Apex'+name,ao)

def panel(mesh,nu,nv,fn,reverse=False):
    """Sample an open patch. Keep the edges available for cuffs and lids."""
    for i in range(nv+1):
        for j in range(nu+1):
            x,y,z,c=fn(j/nu,i/nv)
            k=len(mesh.vertices)
            mesh.vertices.append((x,-z,y))
            mesh.colors.append(c)
            if i and j:
                q=(k-nu-2,k-nu-1,k,k-1)
                mesh.faces.append(q[::-1] if reverse else q)

def lock(mesh,path,n=15,sides=6):
    """Sweep a tapering, elliptical lock perpendicular to its centre line."""
    def sample(t,a):
        x,y,z,r,c=path(t)
        x1,y1,*_=path(min(1,t+.002) if t<.998 else t-.002)
        alpha=atan2(y1-y,x1-x)+(pi if t>=.998 else 0)
        return x-r*sin(alpha)*sin(a),y+r*cos(alpha)*sin(a),z+r*.64*cos(a),c*(.87+.13*cos(a))
    mesh.spin([i/n for i in range(n+1)],sides,sample)

def elder():
    # Coordinates are relative to the pivot at the nape. Flatten the plane
    # across the brow, then break it into the temples and high cheekbones.
    flesh=color('eea782')
    warm=color('d87453')
    umber=color('4b252a')
    dusk=color('543747')
    hair=color('4b4143')
    profile=[(.045,.037,.17),(.069,.063,.193),(.108,.076,.19),
             (.15,.086,.188),(.169,.087,.19),(.188,.085,.189),
             (.205,.086,.193),(.229,.087,.19),(.253,.081,.179),(.28,.067,.145)]
    face=Sculpt()
    def relief(x,y):
        u=abs(x)
        rx,front=lerp(profile,y)
        z=.084+(front-.084)*max(0,1-(u/rx)**2)**.36
        bone=bell((u-.048)/.023)*bell((y-.163)/.013)
        cheek=bell((u-.048)/.015)*bell((y-.13)/.02)
        orbit=bell((u-.034)/.023)*bell((y-.179)/.012)
        brow=bell((u-.031)/.031)*bell((y-.198-.004*sin(u*61-1.25))/.0095)
        z+=.014*bone+.002*cheek-.014*orbit+.011*brow
        # The glabella, nasal root, convex dorsum, tip, alae and columella.
        bridge=bell(x/(.0128+.004*ease((y-.164)/.039)))
        z+=bridge*(.032*bell((y-.164)/.039)+.003*bell((y-.199)/.014))
        z+=.018*bell(x/.013)*bell((y-.146)/.011)
        wing=bell((u-.014)/.006)*bell((y-.14)/.006)
        nares=bell((u-.009)/.0048)*bell((y-.138-.18*u)/.0027)
        z+=.014*wing-.004*nares+.005*bell(x/.004)*bell((y-.136)/.006)
        z+=.011*bell(x/.03)*bell((y-.117)/.015)
        # Lower eyelid, tear trough and the descending nasolabial fold.
        bag=bell((u-.035)/.021)
        under=.162+.007*((u-.038)/.024)**2
        trough=bag*bell((y-under)/.0019)
        z+=bag*.004*bell((y-under-.004)/.005)-.0018*trough
        fold=bell((u-.022+.58*(y-.138))/.0022)*bell((y-.127)/.018)
        z-=.0023*fold
        # Two short frown lines and fine crow's feet in the temples.
        crease=bell((u-.004-.16*(y-.197)-.0006*sin(y*370))/.00155)*bell((y-.207)/.012)
        for i in range(3):
            yp=.216+.007*i-.0037*(u/.05)**2+.0008*sin(x*146+i*.73)+.00035*sin(x*376)
            crease+=.58*bell((y-yp)/.0013)*bell(x/.044)
            crease+=.36*bell((y-.178+(u-.051)*(.39-.26*i))/.001)*bell((u-.061)/.01)
        z-=.00165*crease
        z+=.001*bell((u-.036)/.023)*bell((y-.154)/.002)
        tint=flesh.lerp(warm,min(1,.46*bone+.46*wing+.3*bridge))
        tint=tint.lerp(dusk,min(.96,.75*orbit+.16*bag*bell((y-.166)/.014)))
        shade=.48*crease+.34*fold+.36*trough+.92*nares+.31*bell(x/.015)*bell((y-.135)/.003)
        shade+=.65*ease((u-.055)/.033)+.53*ease((y-.213)/.038)
        shade+=.29*bell((y-.19)/.005)*bag+.34*ease((.14-y)/.019)
        # Embed the brow and sideburn shadow in the flesh before growing hair.
        b=(u-.008)/.056
        ridge=.196+.008*sin(b*2.7)-.006*b**3
        if 0<b<1:
            density=bell((y-ridge)/(.0054*sin(pi*b**.703)**.62))
            tint=tint.lerp(hair*.37,min(.99,1.34*density))
        shade+=.24*bell((y-.184)/.008)*bag
        beardline=.082+.061*ease((u-.021)/.031)+.034*ease((u-.044)/.043)
        mottled=.001*(sin(x*3460+y*251)+sin(x*795-y*530))
        stubble=ease((beardline-y+.009+mottled)/.018)
        tint=tint.lerp(color('473b40'),stubble)
        return z,tint*max(.07,1-shade)
    def skull(u,v):
        y=.045+.235*v
        x=lerp(profile,y)[0]*sin((u-.5)*pi)
        z,c=relief(x,y)
        return x,y,z,c
    panel(face,84,81,skull)
    eyes=face
    brows=face
    for s in (-1,1):
        # The lid margins, whites and irises share the same curved cornea.
        # This makes the narrowed eye continuous through a three-quarter view.
        def eye(t):
            x=.016+.034*t
            h=sin(pi*t)**.76
            line=.1779+.0036*h-.0004*t+.00038*s
            up=line+.001*h
            low=line-.0013*h
            z=.1792-.0084*t+.010*h
            return x,h,up,low,z
        def cornea(t,f):
            x,h,up,low,z=eye(t)
            y=low+(up-low)*f
            depth=z+.0011*sin(pi*f)*h
            clr=color('45221a')*(.25+.54*h)*(.35+.65*bell((f-.37)/.4))
            return s*x,y,depth,clr
        panel(eyes,38,10,cornea,s==-1)
        for top in (True,False):
            def lid(t,f):
                x,h,up,low,z=eye(t)
                edge=up if top else low
                y=edge+(1 if top else -1)*f*(.003+.007*h)
                base,tint=relief(s*x,y)
                d=z+.0008+(.0023 if top else .0016)*sin(pi*f*1.65)*h
                shade=(.53*bell(f/.115)+.32*bell((f-.54)/.106)) if top else .21*bell((f-.54)/.1)
                c=flesh.lerp(umber,.58 if top else .31)*(1-shade)
                k=ease((f-.09)/.85)
                return s*x,y,d*(1-k)+(base-.001)*k,c.lerp(tint,k)
            panel(face,32,12,lid,(s<0)==top)
        # Taper the ends into the eye corners and lay real hairs over the brow.
        def lash(t):
            x,h,up,low,z=eye(t)
            return s*x,up-.0001,z+.0011,.00118*h,hair*.36
        lock(brows,lash,23)
        for j in range(38):
            a=.85*rnd.random()
            off=rnd.uniform(-.0043,.0043)
            span=min(1-a,rnd.uniform(.09,.26))
            tint=color(rnd.choice(['503e3a','392c2b','766360','978581','4f4040']))
            def strand(t):
                b=a+t*span
                u=.008+.056*b
                f=sin(pi*b**.703)**.62
                y=.196+.008*sin(b*2.7)-.006*b**3+f*(off+.0029*sin(t*2.8-1.2))
                return s*u,y,relief(u,y)[0]+.0007,.00046*(1-t**2),tint
            lock(brows,strand,4,3)
        # Shadow under the wings of the nose.
        face.oval((s*.0105,.1396,.272),(.004,.00162,.0028),umber*.24,7,13,s*.31)
    # The upper row of teeth follows a curved gum. The cavity turns
    # towards the upturned corners of the mouth at either side.
    def mouth(u,v):
        t=2*u-1
        half=.021*(1-t*t)**.68
        depth=.208-.020*t*t
        y=.102+.012*t*t+(2*v-1)*half
        lip=bell((v-.055)/.086)+bell((v-.945)/.083)
        c=color('270e18').lerp(color('bf675a'),lip)
        return .037*t,y,depth+.0038*lip,c
    panel(face,36,26,mouth)
    for i in range(-4,4):
        t=(i+.5)*.216
        face.oval((t*.037,.115+.002*t*t,.208-.020*t*t),(.00435,.0049,.0026),color('fff6e3')*(1-.39*t*t),6,10,.08*t)
    face.oval((0,.09,.207),(.018,.0047,.004),color('a03843'),8,14)
    for s in (-1,1):
        face.oval((s*.084,.157,.081),(.016,.036,.021),warm,10,12,-.17*s)
        face.oval((s*.089,.157,.096),(.008,.025,.01),flesh,10,12,-.19*s)
    face.oval((0,.154,.052),(.087,.131,.109),hair,18,26)
    face.oval((0,.046,.048),(.068,.101,.079),warm)
    mane(relief,face)
    face.finish('Face',.024)
    cap=Casting()
    cap.spin('5646a7',[(.093,.218),(.11,.222),(.114,.23),(.114,.267),(.111,.274),(.1,.278),(.01,.278)],(0,0,.066),48,0,(1,1,1.21))
    for h in (.225,.27):
        cap.spin('e79947',[(.113,h),(.116,h+.001),(.116,h+.004),(.113,h+.005)],(0,0,.066),48,0,(1,1,1.21))
    cap.bake('ApexCap')

def mane(relief,beard):
    steel=color('321f25')
    ash=color('6e4230')
    def flow(a,t):
        side=abs(sin(a))
        x=.086*sin(a)
        u=abs(x)
        top=.078+.065*ease((u-.021)/.028)+.034*ease((u-.046)/.04)
        top+=.0015*sin(a*22)+.0014*sin(a*43)
        bottom=-.054+.075*side**2.5+.009*sin(a*7)**2+.004*sin(a*14.5)
        y=top*(1-t)+bottom*t
        crest=.0036*sin(a*21+2.7*t+1.23*sin(a*5+10*t))+.0021*cos(a*41-4*t+.66*cos(a*7-10*t))
        x=x*(1+.17*sin(t*3.4)+.036*t)+t*.004*sin(12*t+6*a)+crest*.42*ease(t/.18)
        d=relief(.084*sin(a),top)[0]
        thick=.105+(.118+.009*sin(pi*t)+crest)*max(0,cos(a))**.81-.024*t**3
        z=d-.0004+(thick-d+.0004)*ease(t/.36)
        c=steel.lerp(ash,.16+.55*t+.15*sin(a*7))
        c*=.81+crest*46+.09*sin(a*78+7*t)-.44*ease((.23-t)/.23)-.22*side
        return x,y,z,c
    panel(beard,82,23,lambda u,t:flow((u-.5)*pi,t),True)
    for i in range(84):
        a=rnd.uniform(-1.5,1.5)
        height=rnd.uniform(.003,.041)
        span=rnd.uniform(.08,.27)
        tint=steel*rnd.uniform(.39,1)
        def roots(t):
            f=-height+t*(height+span)
            x,y,z,c=flow(a+.043*t*sin(a*56),f)
            if f<0:z=relief(x,y)[0]
            return x,y,z+.0008,.00087*sin(pi*t)**.68,tint
        lock(beard,roots,5,3)
    # Silver curls break up the jaw and taper into a fork at the chin.
    for j in range(72):
        a=(j/72-.5)*3.065
        start=rnd.uniform(.07,.59)
        end=rnd.uniform(.82,1.078)
        phase=rnd.random()*tau
        width=rnd.uniform(.001,.0035)
        tint=rnd.uniform(.64,1.32)
        def curl(t):
            f=start+t*(end-start)
            x,y,z,c=flow(a+.026*sin(9*f+phase),f)
            r=width*sin(t*pi)**.65
            return x,y,z+.0017*sin(phase+12*f)+.001,r,c*tint
        lock(beard,curl,10,4)
    for s in (-1,1):
        for j in range(33):
            v=rnd.random()
            trunc=rnd.uniform(.69,1.11)
            phase=rnd.random()*tau
            tint=steel.lerp(ash,rnd.random()*.6)*rnd.uniform(.55,1.16)
            def whisker(t):
                f=t*trunc
                x=-.0013+(.041+.019*v)*f**.86
                y=.121+.013*v-.014*f**1.6+.004*sin(pi*f)+.0014*sin(6*t+phase)
                z=.209+.011*sin(pi*f)-.019*f**2+.003*sin(pi*v)+.002*sin(8*t+phase)+.001*ease((.16-f)/.16)
                return s*x,y,z,.0019*(1-t**2),tint
            lock(beard,whisker,10,4)

def pod():
    # The goblet base grows into a high spoon back. An uninterrupted rolled
    # return on the rim traces both arms before falling into the seat.
    c=Sculpt()
    def skin(row,a):
        r,y,k,light=row
        height=.95*ease((.15-cos(a))/1.0)-.245*ease((cos(a)-.57)/.36)
        return r*sin(a),y+k*height,.07+r*cos(a)*.86,color('eb8a92')*light
    c.spin([(.05,.022,0,.19),(.43,.025,0,.4),(.468,.048,0,.81),(.566,.37,.31,.93),(.652,.708,.897,1),
            (.664,.773,.99,1),(.666,.785,1,1),(.659,.797,1,1.12),(.626,.806,1,1.2),(.573,.797,1,1),
            (.532,.781,1,.95),(.509,.751,1,.9),(.467,.67,.67,.75),(.423,.49,0,.46),(.01,.455,0,.24)],88,skin)
    c.oval((0,.532,.078),(.486,.085,.48),color('e17c8d'),12,42)
    c.finish('Chair',.33)
    rim=Casting()
    rim.spin('ffa74b',[(.35,0),(.408,.013),(.452,.03),(.464,.048)],n=58)
    rim.spin('c35e63',[(.004,1.541),(.11,1.551),(.312,1.691),(.332,1.707),(.342,1.772),(.335,1.816),(.092,1.844)],(0,0,.067),64)
    rim.spin('ffba67',[(.334,1.716),(.341,1.717),(.343,1.728),(.34,1.73)],(0,0,.067),64)
    rim.bake('ApexTiara')

def robes():
    c=Sculpt()
    silk=color('de5819')
    skin=color('db845c')
    def fold(a,f,n=8):
        return (.5+.5*cos(n*a+1.29*sin(4*a+.24*f)+f*1.6+sin(a*7+f*.8)*.41))**3.8
    def cassock(f,a):
        pleat=fold(a,f,15)
        w,d=lerp([(0,.34,.23),(.23,.293,.223),(.59,.276,.19),(.813,.299,.186),(.9,.291,.162),(.96,.192,.13),(1,.083,.086)],f)
        r=.019-.024*pleat+.007*cos(a*7+f)-.02*cos(28*f)*bell((f-.28)/.18)
        return (w+r)*sin(a),.58+.698*f,(d+.79*r)*cos(a)+.045,silk*(1-.32*pleat-.3*(1-f))
    c.spin([i/35 for i in range(36)],86,cassock,True)
    # Piping at the centre seam.
    def seam(u,v):
        x,y,z,k=cassock(v,.037*(u-.5))
        return x,y,z+.003,color('ffd579')
    panel(c,3,44,seam)
    for s in (-1,1):
        # A continuous drape from the ankles over bent knees to the lap.
        def leg(f,a):
            w,z,pitch=lerp([(0,.187,.565,0),(.27,.151,.58,.02),(.52,.15,.565,.11),
                (.58,.159,.565,.29),(.641,.148,.519,1),(.719,.152,.449,1.5),(1,.173,.086,1.57)],f)
            if f<.27:y=.268+f*.895+.021*sin(a*3+1)*(1-f)**5
            else:y=.51+.563*(f-.27) if f<.58 else .683+.021*sin(10*f)
            p=fold(a,f,9)
            tuck=.033*sin(f*46+a*4)*bell((f-.84)/.14)
            r=w-.033*p+.008*sin(a*4)+tuck
            x=s*(.178+.094*sin(f*2.7))+.89*r*sin(a)
            return x,y+r*sin(pitch)*cos(a),z+r*cos(pitch)*cos(a),silk*(1-.31*p+.13*sin(f*46+a*4))
        c.spin([i/39 for i in range(40)],47,leg)
        c.oval((s*.178,.196,.565),(.071,.181,.072),color('221829'))
        c.oval((s*.219,.074,.658),(.089,.078,.181),color('211527'))
        c.oval((s*.24,.031,.718),(.098,.033,.164),color('201322'))
        def upper(f,a):
            p=fold(a,f)
            r=(.137-.027*p-.016*sin(31*f+3*a)*bell((f-.3)/.27))*sqrt(ease((1-f)*3.2))
            return s*(.382-.156*f)+r*sin(a),.802+.435*f,.148-.085*f+r*cos(a),silk*(1-.3*p)
        c.spin([i/23 for i in range(24)],36,upper)
    c.finish('Gown',.194)
    # Forearms are pivoted separately, right geometry reflected in Three.
    arm=Sculpt()
    def lower(f,a):
        p=fold(a,f)
        r=(.118-.031*f-.019*p-.009*sin(25*f+a*3))*sqrt(ease(f*5))
        return -.073*f+r*sin(a),.023*f-r*cos(a),-.081+.4*f,silk*(1-.39*p)
    arm.spin([i/24 for i in range(25)],36,lower,True)
    arm.oval((-.087,.055,.323),(.044,.045,.089),skin)
    arm.oval((-.106,.052,.39),(.059,.036,.077),skin)
    for j in range(4):
        x=-.146+.026*j
        def finger(f,a):
            r=.0129*sqrt(ease(6*(1-f)))
            return x-.045*f+r*sin(a),.066-.043*f*f-.005*j-r*cos(a),.421+(.11-.009*abs(j-1))*f,skin
        arm.spin([i/9 for i in range(10)],10,finger,True)
    arm.oval((-.161,.058,.394),(.021,.02,.05),skin)
    arm.finish('Forearm',.076)

def build():
    elder()
    robes()
    pod()
