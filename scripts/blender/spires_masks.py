"""Porcelain singers and the two crescent attendants. Run through spires.py.
Local +Z faces the viewer. The singers are normalised to a one-metre head,
the attendants to the pivot at the base of their skull. Pigment stores the
fired glaze colours, including occlusion in the carved recesses and pleats.
"""
from math import sin, cos, exp, pi, tau, sqrt
from random import Random
from emerge_hall import Clay, dye, bell


def mix(a, b, t):
    return a+(b-a)*t


def curve(y, rows):
    i = 1
    while i < len(rows)-1 and y > rows[i][0]:
        i += 1
    low, high = rows[i-1:i+1]
    a, d = rows[max(0, i-2)], rows[min(len(rows)-1, i+1)]
    span = high[0]-low[0]
    t = min(1., max(0., (y-low[0])/span))
    def ramp(j):
        m0 = (high[j]-a[j])/(high[0]-a[0])*span
        m1 = (d[j]-low[j])/(d[0]-low[0])*span
        return mix(low[j], high[j], t*t*(3-2*t))+t*(1-t)*((1-t)*m0-t*m1)
    return tuple(ramp(j) for j in range(1,len(low)))


def porcelain(index):
    # The silhouette is carved as a continuous, closed face with an angular
    # cheek ledge, temple, bridge, philtrum, nostrils, eye sockets and chin.
    name, tint, width, ridge, eyes, mouth, opening, smile, lipstick = [
        ('Reverie','f5bc99',1.14,.36,0.,.122,.016,.024,'a93238'),
        ('Astonishment','f09a61',.96,.29,.057,.127,.053,-.028,'bc3725'),
        ('Canticle','fcbabb',.89,.38,.069,.102,.083,-.012,'cd372e'),
        ('Delight','ffab66',1.04,.23,.076,.143,.044,.051,'b83222'),
        ('Repose','eeb4da',1.12,.345,.034,.101,.017,-.014,'86465b')
    ][index]
    clay=Clay()
    glaze=dye(tint)
    ink, ivory, wine = dye('280f16'), dye('fffbf6'), dye(lipstick)
    stations=[
        (-.5,.008,.01,.018),(-.484,.117,.088,.028),(-.438,.176,.139,.04),
        (-.374,.194,.154,.04),(-.242,.209,.167,.024),(-.113,.223,.181,.009),
        (-.048,.251,.192,.007),(.034,.252,.161,.013),(.18,.239,.176,.011),
        (ridge,.233,.158,.008),(.451,.125,.095,.012),(.5,.004,.006,.02)]
    def sculpture(x,y):
        ax=abs(x)
        socket=bell((ax-.113)/.091)*bell((y-.102)/.086)
        cheek=bell((ax-.14)/.092)*bell((y+.03)/.079)
        dimples=bell((ax-.145)/.031)*bell((y+.212)/.062)
        bridge=bell(x/(.029+.019*bell((y+.044)/.066)))*bell((y-.024)/.178)
        tip=bell((y+.038)/.037)*bell(x/.042)
        base=bell((ax-.039)/.023)*bell((y+.054)/.031)
        arch=bell((y-.188-.034*bell((ax-.111)/.079))/.043)*bell((ax-.12)/.095)
        chin=bell((y+.388)/.066)*bell(x/.124)
        height=.096*bridge+.034*tip+.041*base+.016*cheek-.032*socket+.024*arch+.009*chin-.016*dimples
        shade=.94-.33*socket-.17*dimples-.19*bell((y+.079)/.017)*bell(x/.086)
        return height,shade
    def face(y,a):
        w,d,z=curve(y,stations)
        x=w*sin(a)
        displacement,ao=sculpture(x,y)
        front=max(0.,cos(a))
        return x,y,z+d*cos(a)+front*displacement,glaze*(ao*(.79+.21*front))
    def at(x,y):
        w,d,z=curve(y,stations)
        return z+(d+sculpture(x,y)[0])*sqrt(max(0,1-(x/w)**2))
    clay.surface([i/58-.5 for i in range(59)],56,face)

    # Recessed mouth with a turned lip. The same loops are animated as a
    # vowel in the browser, even on the two almost closed mouths.
    def lips(r,a):
        x=mouth*r*cos(a)
        y=-.214+opening*r*sin(a)+smile*(x/mouth)**2
        y+=.009*bell((abs(x)-.037)/.022)*max(0.,sin(a))*r
        z=at(x,y)+.006+.026*bell((r-.988)/.236)+.008*(1.-r)
        color=ink if r<.79 else wine
        if r>1.17: color=wine.lerp(glaze,min(1.,(r-1.17)*4.))
        return x,y,z,color*min(1.,.51+.50*r)
    clay.surface([.002,.31,.52,.686,.747,.807,.918,1.,1.09,1.176,1.29,1.42],36,lips,True,True)
    for s in (-1,1):
        cx=.111*s
        cy=.098
        x=.037*s
        clay.bead(x,-.067,at(x,-.067)+.002,.022,.012,.008,ink,6,12)
        # Eye whites follow the oval socket. Lid rims and brows are thin
        # swept cords with fully modelled ends and differing expressions.
        if eyes:
            def sclera(r,a):
                x=cx+.073*r*cos(a)
                y=cy+eyes*r*sin(a)
                z=at(x,y)+.006+.047*(1-r*r)
                return x,y,z,ivory*(.95-.4*r*r)
            clay.surface([.001,.274,.51,.725,.886,.98,1.04],28,sclera,True,True)
            pupil=.035 if eyes>.05 else .023
            iris=at(cx,cy)+.051
            clay.bead(cx,cy,iris,.041,pupil+.006,.015,dye('65373a'),8,16)
            clay.bead(cx,cy,iris+.013,.033,pupil,.011,ink,8,16)
            clay.bead(cx-.012,cy+.013,iris+.023,.009,.009,.004,ivory,6,8)
        for brow in [True,False]:
            arc=[]
            for j in range(15):
                f=j/14
                x=s*(.038+.147*f)
                if brow:
                    slope=[-.017,.018,.012,-.013,.039][index]
                    y=.224+slope*(.5-f)+[.021,.048,.041,.046,.017][index]*sin(f*pi)
                else:
                    y=cy+(eyes if eyes else -.023)*sqrt(max(0.,1-(2*f-1)**2))
                arc.append((x,y,at(x,y)+(.007 if brow else .01),.001+(.009 if brow else .006)*sin(pi*f)**.48,.9))
            clay.limb(arc,ink,6,(0,1,0))
    clay.v=[(x*width,z,y) for x,z,y in clay.v]
    # The singing mask bears a tiny Wedgwood-blue solar relief.
    if index==2:
        blue=dye('93abe3')
        clay.bead(0,.395,.153,.127,.123,.082,blue,14,24)
        clay.bead(0,.398,.235,.018,.031,.014,blue)
        for s in (-1,1):clay.bead(.049*s,.42,.23,.021,.011,.007,blue*.32,7,10)
        clay.bead(0,.353,.229,.026,.008,.006,blue*.39,6,12)
        clay.spin([(.486,.031,.032,0,.134,blue*.58),(.531,.029,.03,0,.134,blue),(.641,.002,.003,0,.128,blue)])
    clay.finish(name)


def regalia(second):
    # Elliptical sections sweep up through both horns, tapering to a cusp.
    # Hollow space above the forehead separates the needle from the crescent.
    c=Clay()
    amber=dye('ff9229' if second else 'ff8521')
    def quarter(f):
        a=(1.41 if second else 1.33)*pi*f
        r=(.507 if second else .559)
        return r*sin(a),.366-r*cos(a)
    for side in (-1,1):
        def moon(v,a):
            t=1-v if side<0 else v
            f=t*(.66 if second else .679)
            x,y=quarter(f)
            angle=f*pi*(1.41 if second else 1.33)
            radius=.003+.174*cos(t*1.568)**.87
            x+=cos(a)*radius*sin(angle)
            y-=cos(a)*radius*cos(angle)
            z=-.154+.69*radius*sin(a)
            if second:
                x,y=x*1.064,y*.953
            else:
                x,y=x-.051*y,y+.071*x
            return side*x,y,z,amber*(.839+.135*sin(a)+.025*cos(2*a))
        c.surface([i/41 for i in range(42)],20,moon,reverse=True)
    c.spin([(h,r,r,0,z,amber*a) for h,r,z,a in (
        (.168,.056,.031,.69),(.211,.075,.031,.94),(.266,.065,.028,1),
        (.75,.037,.024,1),(1.054,.003,.006,1))],28)
    if second:c.bead(0,.224,-.019,.282,.25,.23,amber,16,36)
    c.finish('CrescentGold' if second else 'CrescentFlame')


def attendant(second):
    clay=Clay()
    ivory=dye('ffecce' if second else 'fff2ef')
    black=dye('180e22')
    silk=dye('25152c')
    def face(t,a):
        x=.239*cos(t)*sin(a)*(1+.119*sin(t))
        y=.315*sin(t)
        ax=abs(x)
        z=.202*cos(t)*cos(a)+.033+.11*bell((y+.314)/.081)
        front=max(0.,cos(a))
        bridge=.067*bell(x/.026)*bell(y/.149)
        tip=.036*bell((y+.042)/.028)*bell(x/.044)
        socket=bell((ax-.103)/.077)*bell((y-.03)/.064)
        z+=front*(bridge+tip-.031*socket+.008*bell((y+.232)/.043))
        mask=second and -.069+.015*bell(x/.06)<y<.218 and front>.12
        if mask:z+=.009
        c=silk if mask else ivory
        return x,y,z,c*((.93-.29*socket-.3*bell((y+.066)/.017)*bell(x/.057))*(.44+.56*front))
    clay.surface([(i/38-.5)*3.14 for i in range(39)],54,face)
    for side in (-1,1):
        def eyes(r,a):
            x=.099*side+(.084 if second else .074)*r*cos(a)
            y=.029+(.034 if second else .047)*r*sin(a)+.013*side*(x-.099*side)/.079
            z=.249-1.11*x*x+.014*(1-r*r)+.051*bell(x/.023)
            return x,y,z,black
        clay.surface([.001,.4,.7,.98,1.04],24,eyes,True,True)
        if second:
            clay.bead(.104*side,.026,.219,.091,.087,.018,dye('ae84bf'),12,22)
            clay.bead(.104*side,.027,.259,.041,.018,.007,dye('eddbbd'),8,16)
            clay.bead(.104*side,.027,.266,.021,.017,.007,black,8,12)
        clay.bead(.023*side,-.06,.298,.012,.006,.005,black,6,10)
    def lips(r,a):
        x=(.076 if second else .093)*r*cos(a)
        y=-.153+(.035 if second else .017)*r*sin(a)+.012*(x/.099)**2
        y+=.006*bell((abs(x)-.023)/.015)*max(0.,sin(a))
        z=.244-1.024*x*x+.011*bell((r-.82)/.33)
        return x,y,z,black if not second or r<.54 else dye('c4311f')
    clay.surface([.001,.48,.56,.77,1.0,1.14],32,lips,True,True)
    if not second:
        for i in range(29):
            x=(i/28-.5)*.381
            y=.096+.089*(1.-bell(x/.052))-.037*(x/.19)**2
            clay.bead(x,y,.244-1.64*x*x-.495*y*y,.014,.014,.011,dye('efae58'),5,8)
        clay.bead(0,.145,.236,.026,.043,.022,dye('1cb7ba'))
    clay.finish('VioletVeil' if second else 'AlabasterVeil')

    # A halo of ink curls and an accordion-pleated ankle-length garment.
    rng=Random(941)
    curls=Clay()
    curls.bead(0,.01,-.062,.297,.347,.213,black,17,28)
    for j in range(2):
        for i in range(46):
            a=tau*i/46+.071*j
            if second and cos(a)>.23:continue
            r=.262+.035*j+.025*rng.random()
            rad=.036+.037*rng.random()
            curls.bead(sin(a)*r*(1.18 if second else 1),cos(a)*r*1.13,-.084+.139*j,rad,rad*1.11,rad,black*rng.uniform(.63,1.36),4,8)
    curls.finish('SilkRuff' if second else 'JetRuff')
    cloth=Clay()
    costume=dye('28172e' if second else 'f96b37')
    def outfit(h,a):
        w,d=curve(h,[(0,.683,.471),(.127,.598,.438),(.85,.473,.331),
                     (1.48,.517,.342),(1.712,.502,.297),(1.82,.423,.244),
                     (1.908,.206,.177),(2.12,.139,.128)])
        f=.024*cos(a*22+h*.43)+.013*sin(a*37-h*1.37)+.012*sin(a*9+h*3.1)
        if h>1.9:f*=.27
        color=black if h>1.9 else costume
        if second and h<1.9 and abs(abs(a-pi)-2.69)<.135:color=dye('ff7957')
        ao=min(1.,.69+f*7.1)*(.5+.5*min(1.,h/.111))
        collar=min(1.,max(0.,(h-1.92)/.093))
        return (w+f)*sin(a),h+.024*bell(h/.042)*cos(a*9),(d+f)*cos(a)-.052*collar,color*ao
    cloth.surface([0,.045,.093,.162,.29,.44,.67,.91,1.14,1.32,1.46,1.66,1.71,1.76,1.802,1.849,1.884,1.902,1.976,2.013],136,outfit)
    for side in (-1,1):
        palm = .238 if second else .137 if side<0 else .599
        hand = 1.18 if second else 1.894 if side<0 else 2.03
        cloth.limb([(.35*side,1.743,-.017,.122,.81),(.456*side,1.68,.016,.147,1),
                    (.511*side,1.53,.129,.135,.89),(.537*side,1.411,.251,.121,.81),
                    (.513*side,1.338,.314,.117,.75),(.488*side,1.329,.371,.097,.96)],costume,18)
        cloth.limb([(.496*side,1.332,.351,.087,.5),(.478*side,1.348,.39,.093,.86),
                    ((.24+.5*palm)*side,(hand+1.32)*.5,.412,.082,.95),
                    (palm*side,hand-.076,.375,.047,.74),
                    (palm*side,hand-.038,.355,.043,.82)],black,14)
        cloth.bead(palm*side,hand,.335,.059,.089,.033,black,10,16)
        for i in range(4):
            q=(i-1.5)*.026
            x=palm*side+q
            length=.092+.048*(1-abs(q)/.05)
            flick=.028 if second else .077 if side<0 else .004
            cloth.limb([(x,hand+.037,.34,.014,.61),
                        (x+.011,hand+.078,.322,.016,.87),
                        (x+flick+q*.17,hand+length,.291,.013,1),
                        (x+flick+q*.24,hand+length+.024,.269,.006,.86)],black,8)
        cloth.limb([(palm*side,hand-.02,.34,.022,.7),((palm-.058)*side,hand+.021,.358,.02,1),
                    ((palm-.073)*side,hand+.067,.337,.014,.9)],black,9)
    cloth.finish('ObsidianStole' if second else 'CoralStole')


def build():
    for index in range(5):porcelain(index)
    for variant in (False,True):
        regalia(variant)
        attendant(variant)
