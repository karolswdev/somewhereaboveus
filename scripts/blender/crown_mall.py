"""The Grand Nexus kit for Skymall -> public/models/skymall_crown.glb

  /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender/crown_mall.py

Castings are white unless noted, so a scene can tint each instance. Brass
and stone are separate castings because they take different materials.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown_clay import *  # noqa: E402,F401


def perimeter(hx, hz, rc, flutes=4, per=4):
    """Rounded rectangle, counter-clockwise from above: (x, z, nx, nz, u).
    u runs -1..1 across a flat face and is None on the rounded corners."""
    pts = []
    faces = [((hx, 0), (0, 1), hz-rc, (1, 0)), ((0, hz), (-1, 0), hx-rc, (0, 1)),
             ((-hx, 0), (0, -1), hz-rc, (-1, 0)), ((0, -hz), (1, 0), hx-rc, (0, -1))]
    m = flutes*per
    for (ox, oz), (tx, tz), half, (nx, nz) in faces:
        for i in range(m+1):
            u = -1+2*i/m
            pts.append((ox+tx*half*u, oz+tz*half*u, nx, nz, u))
        cx, cz = ox+tx*half-nx*rc, oz+tz*half-nz*rc
        a0 = atan2(nz, nx)
        for k in (1, 2, 3):
            a = a0+k*pi/8
            pts.append((cx+rc*cos(a), cz+rc*sin(a), cos(a), sin(a), None))
    return pts


def ringed(clay, per, rows, flutes=4):
    """Stack perimeter rings. rows: runs of (y, offset, flute, shade)."""
    for run in rows:
        def fn(i, j, run=run):
            y, off, depth, shade = run[i]
            x, z, nx, nz, u = per[j]
            g = 0.
            if u is not None and depth:
                g = smooth(.1, .92, .5-.5*cos(tau*flutes*(u+1)/2))
            k = off-.021*depth*g
            return x+nx*k, y, z+nz*k, shade*(1-.42*depth*g)
        clay.grid(len(run), len(per), fn, loop=True)


def pier():
    """Cream travertine pier, 0.68 x 0.74 m and 4 m to the mezzanine slab."""
    per = perimeter(.34, .37, .045)
    stone = Clay()
    ringed(stone, per, [
        [(0, .10, 0, .7), (.14, .10, 0, .92)],
        [(.14, .10, 0, 1), (.17, .075, 0, 1)],
        [(.17, .075, 0, .94), (.30, .05, 0, .97)],
        [(.30, .05, 0, .8), (.33, .066, 0, 1), (.365, .07, 0, 1), (.40, .05, 0, .78)],
        [(.46, .012, 0, .74), (.5, 0, 0, .9), (.56, 0, .3, .95), (.66, 0, 1, 1), (1.4, 0, 1, 1),
         (2.4, 0, 1, .98), (3.06, 0, 1, .93), (3.17, 0, .35, .86), (3.23, 0, 0, .8), (3.29, .004, 0, .7)],
        [(3.37, .004, 0, .62), (3.43, .012, 0, .7), (3.5, .04, 0, .82), (3.57, .085, 0, .93), (3.62, .112, 0, 1)],
        [(3.62, .112, 0, 1), (3.7, .112, 0, .96)],
    ])
    stone.fan([(x+nx*.1, 0, z+nz*.1) for x, z, nx, nz, _ in per], .5)
    stone.finish('Pier')
    brass = Clay()
    ringed(brass, per, [
        [(.40, .052, 0, .7), (.415, .066, 0, 1), (.445, .066, 0, 1), (.46, .052, 0, .75)],
        [(3.29, .006, 0, .7), (3.305, .03, 0, 1), (3.355, .03, 0, 1), (3.37, .006, 0, .7)],
        [(3.7, .105, 0, .55), (3.7, .14, 0, .7)], [(3.7, .14, 0, 1), (3.79, .14, 0, .95)],
        [(3.79, .14, 0, .55), (3.79, .18, 0, .7)], [(3.79, .18, 0, 1), (3.88, .18, 0, .95)],
        [(3.88, .18, 0, .55), (3.88, .23, 0, .7)], [(3.88, .23, 0, 1), (4., .23, 0, .92)],
    ])
    brass.finish('PierBrass')


def fascia():
    """Six metres of rounded terracotta mezzanine cornice. +X faces the atrium."""
    band = Clay()
    profile = [(-.27, 4.06, .5), (.16, 4.06, .56)]
    profile += arc(.16, 4.2, .14, -90, 0, 7)[1:]
    profile = [(x, y, .6+.4*smooth(4.06, 4.2, y)) if i > 1 else (x, y, s) for i, (x, y, s) in enumerate(profile)]
    profile += [(.30, 4.26, 1), (.30, 4.94, 1)]
    profile += [(x, y, .78+.22*smooth(4.95, 5.12, y)) for x, y, _ in arc(.285, 5.07, .12, -78, 90, 10)]
    profile += [(-.27, 5.19, 1)]
    band.sweep(profile, -3, 3, 2)
    band.finish('FasciaBand')
    trim = Clay()
    for y, r in ((4.315, .02), (4.885, .024)):
        trim.sweep(arc(.298, y, r, -90, 90, 6), -3, 3, 1)
    trim.box(-.02, 4.045, 0, .34, .03, 6, .9, bottom=.8)
    # A row of small pressed studs between the beads, like upholstery nails.
    for i in range(24):
        trim.ball(.3, 4.6, -2.875+i*.25, .012, .022, .022, 1, 5, 8)
    trim.finish('FasciaTrim')


def balustrade():
    """One 1.5 m bay of the upper rail: a bowed post, shoe and handrail in
    brass, with a smoked-glass panel that swells gently toward the atrium."""
    bow = lambda y: .075*sin(pi*clamp(y/1.02))
    brass = Clay()
    brass.tube([(bow(y), y, -.75, .021 if 0.08 < y < .98 else .03) for y in
                (0, .05, .09, .25, .45, .65, .85, .97, 1.0, 1.02)], .021, 10)
    brass.ball(0, 1.075, -.75, .034, .03, .034, 1, 6, 10)
    brass.box(0, .03, 0, .07, .06, 1.5, .85)
    def rail(i, j):
        a = tau*j/12
        return .052*cos(a), 1.035+.03*sin(a), -.75+1.5*i, .78+.22*sin(a)
    brass.grid(2, 12, rail, loop=True)
    brass.finish('RailBrass')
    glass = Clay()
    glass.grid(9, 2, lambda i, j: (bow(.07+.9*i/8), .07+.9*i/8, -.722+1.444*j, 1))
    glass.finish('RailGlass')


def oculus():
    """Unit-radius pressed-glass lens. Concentric beading and 24 scalloped
    petals are modelled, so highlights travel across real relief."""
    def height(r, a):
        dome = .125*(1-r*r)**.8 if r < 1 else 0
        petals = .011*abs(sin(12*a))*smooth(.34, .5, r)*(1-smooth(.86, .97, r))
        beads = .0045*cos(r*pi*14)*smooth(.1, .2, r)
        return dome+petals+beads
    glass = Clay()
    def fn(i, j):
        r = (i/33)**.86
        a = tau*j/120
        groove = abs(sin(12*a))*smooth(.34, .5, r)*(1-smooth(.86, .97, r))
        return r*sin(a), height(r, a), r*cos(a), .74+.26*groove+.05*cos(r*pi*14)
    glass.grid(34, 120, fn, loop=True)
    glass.finish('Oculus')
    ribs = Clay()
    for k in range(12):
        a = tau*k/12
        ribs.tube([(r*sin(a), height(r, a+pi/24)-.012, r*cos(a), .011+.006*bell((r-.14)/.08)+.005*bell((r-1)/.07))
                   for r in [.13+.87*i/10 for i in range(11)]], .011, 5)
    for r, t in ((.14, .02), (.36, .011), (.68, .012)):
        ribs.lathe([(r+t*cos(b), height(r, 0)-.014+t*sin(b), .8+.2*cos(b)) for b in [tau*i/6 for i in range(7)]], 60, sharp=80)
    ribs.ball(0, .1, 0, .05, .03, .05, 1, 6, 12)
    # Stepped collar that carries the lens in the soffit.
    ribs.lathe([(.985, .0, .6), (.985, -.03, .9), (1.03, -.03, .7), (1.03, -.062, 1), (1.075, -.062, .7),
                (1.075, -.098, 1), (1.13, -.098, .75), (1.13, 0, .9)], 72)
    ribs.finish('OculusRibs')


def coffer():
    """Unit coffer: three crisp tiers rising into the ceiling, open at the top."""
    c = Clay()
    q = sqrt(2)
    steps = [(1., 0, .95), (.93, 0, .86), (.93, .3, .8), (.84, .3, .7), (.84, .58, .62),
             (.75, .58, .52), (.75, .84, .45), (.68, .84, .36), (.68, 1., .3)]
    c.lathe([(r*q, y, s) for r, y, s in steps], 4, a0=pi/4, a1=pi/4+tau, sharp=1)
    c.finish('Coffer', smooth=False)


ARCH_W, ARCH_SPRING, SILL = 1.75, 1.95, .55


def arch_path(n=36):
    """Opening outline with outward normals, up the left leg and over."""
    pts = [(-ARCH_W, SILL, -1, 0), (-ARCH_W, ARCH_SPRING, -1, 0)]
    for i in range(1, n):
        a = pi-pi*i/n
        pts.append((ARCH_W*cos(a), ARCH_SPRING+ARCH_W*sin(a), cos(a), sin(a)))
    return pts+[(ARCH_W, ARCH_SPRING, 1, 0), (ARCH_W, SILL, 1, 0)]


def vitrine():
    """Recessed boutique vitrine facing +Z: brass frame and sill, a velvet
    apse behind, and a pane of glass that bows a hand's width into the mall."""
    path = arch_path()
    frame = Clay()
    section = [(0, -.02, .5), (0, .06, .85), (.05, .06, .7), (.05, .12, 1), (.11, .12, .95),
               (.11, .03, .6), (.165, .03, .9), (.165, -.1, .7)]
    for run in runs(section, 30):
        frame.grid(len(run), len(path), lambda i, j, run=run:
                   (path[j][0]+path[j][2]*run[i][0], path[j][1]+path[j][3]*run[i][0], run[i][1], run[i][2]))
    frame.box(0, SILL-.07, .04, 4.0, .05, .5, .9, top=1)
    frame.box(0, SILL-.02, .02, 3.84, .05, .4, .95, top=1)
    frame.box(0, SILL-.115, .05, 4.1, .04, .56, .7)
    frame.finish('VitrineFrame')
    niche = Clay()
    def wall(i, j):
        a = (j/24-.5)*pi
        if i <= 4:
            y, k = mix(SILL, ARCH_SPRING, i/4), 1.
        else:
            e = (i-4)/10*pi/2
            y, k = ARCH_SPRING+ARCH_W*sin(e), cos(e)
        depth = cos(a)
        shade = (.3+.7*depth**1.5)*(.55+.45*smooth(3.8, 1.2, y))
        return ARCH_W*sin(a)*k, y, -.06-1.42*depth*k, shade
    niche.grid(15, 25, wall)
    niche.fan([(ARCH_W*sin((j/24-.5)*pi), SILL, -.06-1.42*cos((j/24-.5)*pi), .5) for j in range(25)], .75)
    niche.finish('VitrineNiche')
    glass = Clay()
    def pane(i, j):
        x = ARCH_W*.985*(j/16*2-1)
        top = ARCH_SPRING+sqrt(max(0, (ARCH_W*.985)**2-x*x))
        return x, mix(SILL, top, i/10), .05+.13*(1-(x/ARCH_W)**2), 1
    glass.grid(11, 17, pane)
    glass.finish('VitrineGlass')


def plinth():
    c = Clay()
    def flutes(a, r, y):
        k = smooth(.1, .16, y)*(1-smooth(.46, .52, y))
        g = .5-.5*cos(16*a)
        return -.016*k*g, 1-.4*k*g
    c.lathe([(.34, 0, .7), (.34, .05, 1), (.3, .085, .9), (.27, .1, .85), (.27, .52, 1), (.3, .55, .8),
             (.33, .585, 1), (.33, .64, 1), (.0, .64, .9)], 64, relief=flutes, sharp=50)
    c.finish('Plinth')


def miniatures():
    # Pyramid: unit base, coursed faces and a recessed triangular aperture.
    c = Clay()
    q, h = .5*sqrt(2), .64
    c.lathe([(q*(1-i/12), h*i/12, .72+.28*((i+1) % 2)) for i in range(13)], 4, a0=pi/4, a1=pi/4+tau, sharp=1)
    c.finish('MiniPyramid', smooth=False)
    c = Clay()
    slope = .5/h
    y0, y1, w = .2, .36, .085
    z = lambda y: .5-slope*y+.004
    c.fan([(-w, y0, z(y0)), (w, y0, z(y0)), (0, y1, z(y1))], 1)
    c.finish('MiniAperture', smooth=False)

    # Crescent with horns that thin to nothing.
    c = Clay()
    c.tube([(.5*cos(t), .5*sin(t), 0, .17*max(.001, cos(t*.82))**.8) for t in
            [(-1+2*i/28)*1.86 for i in range(29)]], .1, 14, basis=(0, 0, 1))
    c.finish('Crescent')

    # Armillary band with engraved degree marks.
    c = Clay()
    def ticks(a, r, y):
        fine = 1-.42*smooth(.72, .92, cos(a*32))
        return 0, fine*(1-.3*smooth(.9, .98, cos(a*8)))
    c.lathe([(1., -.034, .7), (1.014, -.034, 1), (1.014, .034, 1), (1., .034, .7), (1., -.034, .55)], 96, relief=ticks, sharp=60)
    for s in (-1, 1):
        c.tube([(0, s*.99, 0), (0, s*1.09, 0)], .016, 6)
        c.ball(0, s*1.1, 0, .028)
    c.finish('ArmillaryRing')

    c = Clay()
    c.lathe([(.0, 0, .5), (.1, 0, .6), (.155, .13, .85), (.125, .74, 1), (0, 1, 1)], 6, sharp=1)
    c.finish('CrystalSpire', smooth=False)

    # Needle spires: nine slender towers sharing one stepped footing.
    c = Clay()
    sites = [(0, 0, 1.), (.17, .05, .78), (-.16, .08, .83), (.07, -.17, .7), (-.08, -.15, .64),
             (.29, -.07, .52), (-.3, -.06, .56), (.2, .2, .5), (-.2, .21, .47)]
    for x, z, hh in sites:
        r = .042+.02*hh
        c.lathe([(r*1.5, 0, .5), (r*1.5, .04*hh, .7), (r, .07*hh, .7), (r*.92, .44*hh, .85), (r*1.22, .46*hh, .9),
                 (r*1.22, .49*hh, .9), (r*.7, .52*hh, .9), (r*.56, .72*hh, 1), (r*.8, .735*hh, 1), (r*.34, .77*hh, 1),
                 (.002, hh, 1)], 8, cx=x, cz=z, sharp=50)
    c.lathe([(.46, 0, .5), (.46, .03, .8), (.4, .045, .7), (.0, .045, .6)], 32, sharp=40)
    c.finish('NeedleCluster')

    c = Clay()
    q = sqrt(2)
    c.lathe([(.0, 0, .4), (.17*q, 0, .5), (.17*q, .02, .7), (.16*q, .04, .8), (.15*q, .97, 1), (.14*q, 1., 1), (0, 1., .9)],
            4, a0=pi/4, a1=pi/4+tau, sharp=1)
    c.finish('Monolith', smooth=False)

    c = Clay()
    c.lathe([(.0, 0, .4), (.4, 0, .5), (.5, .04, .8), (.52, .075, 1), (.5, .1, 1), (.455, .1, .9), (.43, .06, .5)], 56, sharp=50)
    c.finish('Basin')


def keystone():
    c = Clay()
    front = [(-.15, 0), (.15, 0), (.23, .52), (-.23, .52)]
    for z, k in ((.2, 1), (-.2, .8)):
        c.fan([(x, y, z) for x, y in (front if z > 0 else front[::-1])], k)
    for i in range(4):
        (ax, ay), (bx, by) = front[i], front[(i+1) % 4]
        base = len(c.v)
        for x, y, z in ((ax, ay, .2), (bx, by, .2), (bx, by, -.2), (ax, ay, -.2)):
            c._put(x, y, z, .7 if i == 0 else .92, 0, 0)
        c.f.append((base, base+1, base+2, base+3))
    c.box(0, .56, 0, .52, .08, .46, 1)
    c.finish('Keystone', smooth=False)


begin()
pier()
fascia()
balustrade()
oculus()
coffer()
vitrine()
plinth()
miniatures()
keystone()
# These wear only vertex-lit stone, brass and cloth, which never read a UV.
export('skymall_crown.glb', plain='Oculus OculusRibs Pier PierBrass FasciaTrim'.split())
