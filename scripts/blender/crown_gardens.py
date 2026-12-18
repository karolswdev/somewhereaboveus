"""Crown kit for the open-air realms -> public/models/crown_gardens.glb

  /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender/crown_gardens.py

Evapopark's carnival pavilions and marquee arch, the City Above Clouds'
rotundas, terraces and clipped gardens, its cumulus, and the gilded apex of
the Sea of Pyramids. Castings are white so each instance takes its own hue.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown_clay import *  # noqa: E402,F401


def tower(clay, rows, fx=6, fz=6, per=4, rc=.05):
    """Stack rounded-rectangle rings. rows: runs of (y, hx, hz, flute, shade),
    with the flute depth in metres. Faces keep their flute count as they step in."""
    faces = [((1, 0), (0, 1)), ((0, 1), (-1, 0)), ((-1, 0), (0, -1)), ((0, -1), (1, 0))]
    template = []
    for (nx, nz), (tx, tz) in faces:
        fl = fz if nx else fx
        m = fl*per
        for i in range(m+1):
            template.append(('f', nx, nz, tx, tz, -1+2*i/m, fl))
        a0 = atan2(nz, nx)
        for k in (1, 2, 3):
            template.append(('c', nx, nz, tx, tz, a0+k*pi/8, 0))

    def point(entry, y, hx, hz, depth, shade):
        kind, nx, nz, tx, tz, u, fl = entry
        hn, ht = (hx, hz) if nx else (hz, hx)
        if kind == 'f':
            g = smooth(.1, .92, .5-.5*cos(tau*fl*(u+1)/2)) if depth else 0.
            k = hn-depth*g
            return nx*k+tx*(ht-rc)*u, y, nz*k+tz*(ht-rc)*u, shade*(1-.46*g)
        cx, cz = nx*(hn-rc)+tx*(ht-rc), nz*(hn-rc)+tz*(ht-rc)
        return cx+rc*cos(u), y, cz+rc*sin(u), shade

    for run in rows:
        clay.grid(len(run), len(template), lambda i, j, run=run: point(template[j], *run[i]), loop=True)


def square(rows):
    return [[(y, h, h, f, s) for y, h, f, s in run] for run in rows]


# ---------------------------------------------------------------- Evapopark

def pavilion():
    """Fluted carnival pavilion: a 6.1 m hall under four fluted setbacks."""
    stone = Clay()
    rows = [
        [(0, 3.2, 0, .62), (.42, 3.2, 0, .95)], [(.42, 3.2, 0, 1), (.5, 3.1, 0, .92)],
        [(.5, 3.05, 0, .8), (.62, 3.05, 0, .93), (3.24, 3.05, 0, 1)],
    ]
    for y in (3.24, 3.44, 3.64):
        rows.append([(y, 3.05, 0, .74), (y+.035, 3.115, 0, 1), (y+.125, 3.115, 0, 1), (y+.16, 3.05, 0, .74)])
    rows += [
        [(3.8, 3.05, 0, .8), (3.9, 3.05, .11, .95), (4.46, 3.05, .11, 1), (4.56, 3.05, 0, .86)],
        [(4.56, 3.05, 0, .6), (4.62, 3.2, 0, .86), (4.68, 3.3, 0, 1)], [(4.68, 3.3, 0, 1), (4.84, 3.3, 0, .95)],
        [(4.84, 3.3, 0, 1), (4.84, 2.5, 0, .72)],
    ]
    for y0, y1, half, top in ((4.84, 6.02, 2.5, 1.9), (6.2, 7.08, 1.9, 1.35), (7.26, 7.98, 1.35, .9)):
        rows += [
            [(y0, half, 0, .7), (y0+.09, half, .085, .92), (y1-.1, half, .085, 1), (y1, half, 0, .88)],
            [(y1, half, 0, .6), (y1+.05, half+.1, 0, .88), (y1+.09, half+.15, 0, 1)],
            [(y1+.09, half+.15, 0, 1), (y1+.18, half+.15, 0, .95)], [(y1+.18, half+.15, 0, 1), (y1+.18, top, 0, .72)],
        ]
    rows += [[(8.16, .9, 0, .7), (8.24, .9, .06, .92), (8.5, .9, .06, 1), (8.56, .9, 0, .9)],
             [(8.56, .9, 0, 1), (8.56, .3, 0, .8)]]
    tower(stone, square(rows))
    stone.finish('Pavilion')

    brass = Clay()
    trims = []
    for y, half in ((4.84, 3.31), (6.2, 2.66), (7.26, 2.06), (8.16, 1.51), (3.8, 3.07), (.5, 3.12)):
        trims += [[(y-.012, half-.02, 0, .6), (y, half+.035, 0, 1), (y+.06, half+.035, 0, 1), (y+.072, half-.02, 0, .7)]]
    tower(brass, square(trims), fx=1, fz=1, per=2)
    # Stacked discs under a needle, the park's own lightning rod.
    profile = [(.42, 8.56, .7), (.42, 8.68, 1), (.3, 8.68, .7), (.3, 8.84, 1), (.19, 8.84, .7), (.19, 9.04, 1),
               (.1, 9.1, .8), (.075, 9.5, 1), (.05, 10.3, 1), (.012, 11.2, .9)]
    brass.lathe(profile, 20)
    brass.ball(0, 9.62, 0, .2, .2, .2, 1, 8, 14)
    for k in range(4):
        a = k*pi/2+pi/4
        brass.box(.26*cos(a), 9.1, .26*sin(a), .04, .62, .04, .9)
    brass.finish('PavilionBrass')

    # A tall round-headed pane, lit from within and warmest at the sill.
    pane = Clay()
    pts = [(-.4, 0, 0, 1.), (.4, 0, 0, 1.), (.4, 2., 0, .86)]
    for i in range(1, 12):
        a = pi*i/12
        pts.append((.4*cos(a), 2.+.4*sin(a), 0, .78))
    pts.append((-.4, 2., 0, .86))
    pane.fan(pts)
    pane.finish('PavilionWindow', smooth=False)

    frame = Clay()
    path = [(-.43, 0, .02), (-.43, 2., .02)]+[(.43*cos(pi-pi*i/12), 2.+.43*sin(pi*i/12), .02) for i in range(1, 12)]
    path += [(.43, 2., .02), (.43, 0, .02)]
    frame.tube(path, .035, 6, 1, basis=(0, 0, 1))
    frame.box(0, 1., .02, .03, 2., .03, .9)
    for y in (.66, 1.33, 2.):
        frame.box(0, y, .02, .84, .03, .03, .9)
    for i in range(1, 6):
        a = pi*i/6
        frame.tube([(0, 2., .02), (.4*cos(a), 2.+.4*sin(a), .02)], .012, 4, .9)
    frame.box(0, -.04, .05, 1.02, .08, .14, 1)
    frame.finish('PavilionWindowFrame')


def marquee():
    """Sunburst arch over the park sign. Origin on the ground under its crown."""
    arch = Clay()
    outer = lambda t: (5.02*cos(t), 6.1+2.62*sin(t))
    inner = lambda t: (4.56*cos(t), 6.1+2.1*sin(t))
    n = 56
    for curve, r in ((outer, .075), (inner, .06)):
        for dz in (-.11, .11):
            arch.tube([(*curve(pi*i/n), dz) for i in range(n+1)], r, 8, 1, basis=(0, 0, 1))
    for i in range(n):
        a, b = pi*i/n, pi*(i+1)/n
        p, q = (outer(a), inner(b)) if i % 2 else (inner(a), outer(b))
        arch.tube([(p[0], p[1], 0), (q[0], q[1], 0)], .024, 5, .82)
    # Rays fan from a half-sun resting on the sign.
    hub = [(.62*cos(pi*i/16), 5.36+.62*sin(pi*i/16), 0) for i in range(17)]
    front = Clay()
    front.fan([(x, y, .1) for x, y, _ in hub], 1)
    front.fan([(x, y, -.1) for x, y, _ in reversed(hub)], .9)
    arch.merge(front)
    arch.grid(2, 17, lambda i, j: (hub[j][0], hub[j][1], .1-.2*i, .8))
    for i in range(1, 12):
        a = pi*i/12
        x, y = inner(a)
        long = i % 2 == 0
        k = 1 if long else .7
        hx, hy = .62*cos(a), 5.36+.62*sin(a)
        ex, ey = hx+(x-hx)*k, hy+(y-hy)*k
        arch.tube([(hx, hy, 0, .06 if long else .04), (ex, ey, 0, .018)], .05, 6, 1 if long else .85)
    arch.finish('MarqueeArch')


def pilaster():
    """Fluted wall pier with a stepped Deco cap, 0.9 m wide and 3.3 m tall."""
    c = Clay()
    rows = [
        [(0, .5, .26, 0, .6), (.3, .5, .26, 0, .95)], [(.3, .5, .26, 0, 1), (.36, .45, .22, 0, .9)],
        [(.36, .42, .19, 0, .82), (.46, .42, .19, .045, .94), (2.66, .42, .19, .045, 1), (2.76, .42, .19, 0, .9)],
        [(2.76, .42, .19, 0, .6), (2.82, .5, .26, 0, 1)], [(2.82, .5, .26, 0, 1), (2.94, .5, .26, 0, .95)],
        [(2.94, .5, .26, 0, 1), (2.94, .38, .2, 0, .75)], [(2.94, .38, .2, 0, .9), (3.1, .38, .2, 0, 1)],
        [(3.1, .38, .2, 0, 1), (3.1, .24, .14, 0, .75)], [(3.1, .24, .14, 0, .9), (3.3, .24, .14, 0, 1)],
        [(3.3, .24, .14, 0, 1), (3.3, .02, .02, 0, .85)],
    ]
    tower(c, rows, fx=4, fz=1, per=4, rc=.03)
    c.finish('Pilaster')


# ------------------------------------------------------- City Above Clouds

def rotunda():
    """Colonnaded drum, 3.9 m in radius at the steps and 8.9 m to the lantern."""
    stone = Clay()
    def dome(d):
        return 3.22-2.5*d, 5.86+2.05*(1-(1-d)**2.1)
    profile = [(4.02, 0, .6), (4.02, .15, .95), (3.86, .15, 1), (3.86, .3, .95), (3.7, .3, 1), (3.7, .45, .95),
               (2.86, .45, .78)]
    stone.lathe(profile, 48)
    # Entablature, attic and ribbed shell.
    upper = [(2.86, 4.42, .5), (3.72, 4.42, .62), (3.72, 4.56, .95), (3.66, 4.6, .9), (3.66, 4.94, 1), (3.72, 4.98, .9),
             (3.9, 5.06, 1), (3.98, 5.1, 1), (3.98, 5.2, .96), (3.4, 5.2, .74), (3.4, 5.3, .9), (3.4, 5.72, 1),
             (3.5, 5.76, .9), (3.5, 5.86, 1), (3.22, 5.86, .76)]
    def frieze(a, r, y):
        if 4.6 <= y <= 4.94 and r > 3.6:
            g = .5-.5*cos(48*a)
            return -.05*g, 1-.4*g
        if 5.3 <= y <= 5.72 and r > 3.3:
            g = smooth(.55, .9, .5+.5*cos(16*a))
            return .05*g, .82+.18*g
        return 0., 1.
    stone.lathe(upper, 96, relief=frieze)
    shell = [(*dome(i/12), .8+.2*smooth(0, .5, i/12)) for i in range(13)]
    def ribs(a, r, y):
        g = (.5+.5*cos(16*a))**6
        return .06*g, .8+.2*g
    stone.lathe(shell, 96, relief=ribs)
    stone.lathe([(.72, 7.91, .9), (.78, 7.96, 1), (.78, 8.08, 1), (.6, 8.08, .8)], 32)
    # Sixteen fluted columns stand clear of the glass.
    col = Clay()
    shaft = [(.3, .45, .8), (.3, .53, 1), (.26, .56, .85), (.25, .64, 1), (.21, .68, .86)]
    shaft += [(.2-.022*smooth(.7, 4.1, y), y, 1) for y in (.72, 2.4, 4.0)]
    shaft += [(.19, 4.08, .86), (.23, 4.14, 1), (.23, 4.22, .96), (.29, 4.26, 1), (.31, 4.34, 1), (.31, 4.42, .95)]
    def flutes(a, r, y):
        if .7 < y < 4.05:
            g = .5+.5*cos(6*a)
            return -.016*g, 1-.34*g
        return 0., 1.
    col.lathe(shaft, 12, relief=flutes, sharp=80)
    for i in range(16):
        a = tau*(i+.5)/16
        stone.merge(col, 3.42*sin(a), 0, 3.42*cos(a))
    stone.finish('Rotunda')

    glass = Clay()
    panes = [(2.9, .45, .55), (2.9, .58, 1), (2.9, 1.66, .97), (2.9, 1.7, .25), (2.9, 1.76, .25), (2.9, 1.8, .93),
             (2.9, 2.96, .88), (2.9, 3., .25), (2.9, 3.06, .25), (2.9, 3.1, .82), (2.9, 4.24, .7), (2.9, 4.42, .4)]
    def mullions(a, r, y):
        g = (.5+.5*cos(32*a))**10
        return .0, 1-.78*g
    glass.lathe(panes, 128, relief=mullions, sharp=5)
    glass.finish('RotundaGlass')

    brass = Clay()
    for y, r in ((5.2, 3.99), (5.86, 3.51), (4.56, 3.73), (.45, 3.71)):
        brass.lathe([(r-.02, y-.01, .6), (r+.035, y, 1), (r+.035, y+.055, 1), (r-.02, y+.065, .7)], 64)
    for i in range(16):
        a = tau*i/16
        path = []
        for j in range(10):
            r, y = dome(j/9*.99)
            path.append(((r+.07)*sin(a), y+.012, (r+.07)*cos(a)))
        brass.tube(path, .034, 4, 1)
    # Lantern cage and spire.
    brass.lathe([(.8, 8.08, .7), (.84, 8.1, 1), (.84, 8.18, 1), (.64, 8.18, .7)], 32)
    for i in range(8):
        a = tau*i/8
        brass.tube([(.66*sin(a), 8.18, .66*cos(a)), (.66*sin(a), 9.02, .66*cos(a))], .032, 5, 1)
    brass.lathe([(.6, 9.0, .6), (.8, 9.02, 1), (.8, 9.1, 1), (.7, 9.12, .9), (.52, 9.3, 1), (.26, 9.46, 1), (.1, 9.54, .9),
                 (.06, 9.9, 1), (.13, 9.98, 1), (.13, 10.06, 1), (.04, 10.14, .9), (.012, 11., .9)], 24)
    brass.finish('RotundaBrass')

    lantern = Clay()
    lantern.lathe([(.6, 8.18, .8), (.6, 8.6, 1), (.6, 9.02, .9)], 24)
    lantern.finish('RotundaLantern')


def leafy(a, y, k=1.):
    """Clipped-foliage relief shared by the garden castings."""
    n = sin(a*7+y*9)*sin(a*3-y*13)+.5*sin(a*17+y*23)+.3*sin(a*29-y*7)
    return .5+.5*clamp(n*.6*k, -1, 1)


def gardens():
    # Italian cypress: a 5 m flame with spiralling shadowed furrows.
    c = Clay()
    prof = []
    for i in range(27):
        t = i/26
        r = .58*(smooth(0, .16, t)**.8)*(1-t**1.7)**.62+.012
        prof.append((r, .34+4.7*t, .56+.44*smooth(0, .8, t)))
    def furrow(a, r, y):
        g = leafy(a+y*1.2, y*.6)
        return r*(.3*g-.16), .52+.48*g
    c.lathe([(.07, 0, .5), (.06, .4, .62)], 8)
    c.lathe(prof, 18, relief=furrow, sharp=80)
    c.finish('Cypress')

    def clipped(clay, x, y, z, rx, ry, m=10, n=16, k=1.):
        def fn(i, j):
            t = (i/m-.5)*pi
            a = tau*j/n
            g = leafy(a+x*3, sin(t)*1.4+y, k)
            r = 1+.09*(g-.5)
            return x+rx*r*cos(t)*sin(a), y+ry*r*sin(t), z+rx*r*cos(t)*cos(a), (.5+.5*g)*(.62+.38*smooth(-1, .6, sin(t)))
        clay.grid(m+1, n, fn, loop=True)

    c = Clay()
    c.lathe([(.07, 0, .5), (.05, .5, .6), (.04, 2.2, .6)], 8)
    clipped(c, 0, .78, 0, .5, .44)
    clipped(c, 0, 1.5, 0, .36, .31)
    clipped(c, 0, 2.06, 0, .23, .21, 8, 12)
    c.finish('TopiaryTiers')

    c = Clay()
    prof = [(.62*(1-i/24)**.9+.01, .3+2.3*i/24, .6+.4*i/24) for i in range(25)]
    def groove(a, r, y):
        g = .5+.5*cos(a-y*8.2)
        g = smooth(.15, .7, g)
        return r*(.34*g-.3), (.42+.58*g)*(.8+.2*leafy(a, y))
    c.lathe([(.08, 0, .5), (.06, .34, .6)], 8)
    c.lathe(prof, 28, relief=groove, sharp=80)
    c.finish('TopiarySpiral')

    c = Clay()
    clipped(c, 0, .42, 0, .5, .44, 10, 18)
    c.finish('TopiaryBall')

    # Two metres of clipped hedge, soft-shouldered, running along Z.
    c = Clay()
    prof = [(-.3, 0, .45), (-.31, .34, .78)]+[(.31*cos(pi-pi*i/8)*(1 if i in (0, 8) else .97), .34+.24*sin(pi*i/8), 1) for i in range(1, 8)]
    prof += [(.31, .34, .78), (.3, 0, .45)]
    def shag(x, y, z):
        g = leafy(z*2.3+x*4, y*1.6)
        return .03*(g-.5), .03*(g-.5), .6+.4*g
    c.sweep(prof, -1, 1, 14, sharp=80, relief=shag)
    for z, order in ((1, 1), (-1, -1)):
        c.fan([(x, y, z) for x, y, _ in prof[::order]], .7)
    c.finish('Hedge')

    # Retaining wall: battered rose stone under a bullnose coping. +X is the face.
    c = Clay()
    prof = [(.0, 0, .6), (.035, .06, .9), (.02, .1, .82), (.0, .8, 1), (.0, .86, .7), (.06, .88, .95)]
    prof += arc(.06, .94, .06, -90, 90, 6)[1:]
    prof += [(-.24, 1., 1), (-.24, .94, .8)]
    def panels(x, y, z):
        g = smooth(.42, .5, abs((z % 1.)-.5))
        return (-.018*(1-g) if .14 < y < .78 else 0), 0, 1-.16*(1-g)*(1 if .14 < y < .78 else 0)
    c.sweep(prof, -1, 1, 16, relief=panels)
    c.finish('TerraceWall')

    # Balustrade, two metres along Z: bottle balusters under a moulded rail.
    c = Clay()
    bal = [(.07, .1, .8), (.075, .14, 1), (.045, .18, .85), (.085, .3, 1), (.09, .38, 1), (.05, .56, .95), (.04, .66, .9),
           (.065, .7, 1), (.065, .74, .95)]
    for i in range(6):
        c.lathe(bal, 8, cz=-1+(i+.5)/3)
    c.box(0, .05, 0, .22, .1, 2, 1)
    rail = [(-.11, .74, .6), (-.13, .78, .9), (-.13, .82, 1), (-.08, .87, 1), (.08, .87, 1), (.13, .82, 1), (.13, .78, .9), (.11, .74, .6)]
    c.sweep(rail, -1, 1, 1)
    c.finish('Balustrade')

    # Garden urn on a square die.
    c = Clay()
    c.box(0, .2, 0, .5, .4, .5, 1)
    c.box(0, .43, 0, .58, .06, .58, 1)
    urn = [(.2, .46, .7), (.22, .5, 1), (.1, .56, .8), (.08, .68, .9), (.13, .72, 1), (.3, .86, 1), (.4, 1.08, 1), (.42, 1.22, 1),
           (.36, 1.3, .9), (.33, 1.34, .9), (.44, 1.42, 1), (.46, 1.46, 1), (.4, 1.47, .8), (.3, 1.4, .5)]
    def gadroon(a, r, y):
        if .72 < y < 1.1:
            g = .5+.5*cos(12*a)
            return .025*g, .8+.2*g
        return 0., 1.
    c.lathe(urn, 24, relief=gadroon)
    c.finish('Urn')


def cumulus(name, seed, flat=.0):
    """A billowing head of cloud, two units wide, lit from above."""
    lobes = []
    s = seed
    for i in range(9):
        s = (s*1664525+1013904223) % 4294967296
        a = tau*s/4294967296
        s = (s*1664525+1013904223) % 4294967296
        e = .15+.75*s/4294967296
        s = (s*1664525+1013904223) % 4294967296
        lobes.append((cos(a)*cos(e), sin(e), sin(a)*cos(e), .25+.3*s/4294967296))
    c = Clay()
    m, n = 20, 30
    def fn(i, j):
        t = (i/m-.5)*pi
        a = tau*j/n
        dx, dy, dz = cos(t)*sin(a), sin(t), cos(t)*cos(a)
        r, crease = 1., 0.
        for lx, ly, lz, k in lobes:
            d = max(0., dx*lx+dy*ly+dz*lz)
            r += k*d**5
            crease = max(crease, d**5)
        y = dy*r*(.62 if dy > 0 else .22+flat)
        return dx*r, y+.2, dz*r, (.5+.5*smooth(-.4, .7, dy))*(.72+.28*crease)
    c.grid(m+1, n, fn, loop=True)
    c.finish(name)


# ------------------------------------------------------------ Sea of Pyramids

def apex():
    """Gilded finial: a stepped collar, a mirror sphere and a needle."""
    c = Clay()
    c.lathe([(.26, -.12, .6), (.22, 0, 1), (.2, .02, .8), (.16, .1, 1), (.14, .12, .8), (.1, .22, 1), (.07, .26, .9)], 4, a0=pi/4, a1=tau+pi/4, sharp=1)
    c.ball(0, .52, 0, .29, .29, .29, 1, 18, 28)
    c.lathe([(.05, .8, .9), (.03, .86, 1), (.008, 1.4, 1)], 10)
    c.finish('ApexFinial')


begin()
pavilion()
marquee()
pilaster()
rotunda()
gardens()
cumulus('CumulusA', 7)
cumulus('CumulusB', 91, .1)
apex()
# These wear only vertex-lit stone, brass and cloth, which never read a UV.
export('crown_gardens.glb', plain='Rotunda RotundaBrass Pavilion PavilionBrass MarqueeArch Pilaster'.split())
