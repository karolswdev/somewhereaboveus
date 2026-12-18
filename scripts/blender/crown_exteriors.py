"""Crown kit -> public/models/crown_exteriors.glb

Castings for the bathhouses (Water Slides, Silver Pools) and the three
waterfall landscapes (Valley of Spires, Floodgate Reservoir, Sunset Citadel).

  /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender/crown_exteriors.py
"""
import sys
from math import floor
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown_clay import *  # noqa: E402,F401


# ------------------------------------------------------------------ helpers

def hsh(i, j, k=0.):
    n = sin(i*127.1+j*311.7+k*74.7)*43758.5453
    return n-floor(n)


def vnoise(x, y, k=0.):
    i, j = floor(x), floor(y)
    u, v = x-i, y-j
    u, v = u*u*(3-2*u), v*v*(3-2*v)
    return mix(mix(hsh(i, j, k), hsh(i+1, j, k), u), mix(hsh(i, j+1, k), hsh(i+1, j+1, k), u), v)


def fbm(x, y, k=0., octaves=4):
    s, a = 0., .5
    for n in range(octaves):
        s += a*vnoise(x, y, k+n*7.)
        x, y, a = x*2.03, y*2.03, a*.5
    return s


def ridged(x, y, k=0., octaves=4):
    s, a = 0., .5
    for n in range(octaves):
        s += a*(1-abs(2*vnoise(x, y, k+n*5.)-1))
        x, y, a = x*2.1, y*2.1, a*.5
    return s


def cmix(a, b, t):
    t = clamp(t)
    return (mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t))


def spin(c, profile, n=32, relief=None, color=None, a0=0., a1=tau, cx=0., cz=0., sharp=38.):
    """Lathe with per-point hue: relief(a, r, y) -> (dr, k); color(a, r, y) -> rgb."""
    closed = abs(a1-a0-tau) < 1e-6
    for run in runs(profile, sharp):
        def fn(i, j, run=run):
            r, y, shade = run[i]
            a = a0+(a1-a0)*j/(n if closed else n-1)
            base = color(a, r, y) if color else c.color
            if relief:
                dr, k = relief(a, r, y)
                r, shade = r+dr, shade*k
            return cx+r*sin(a), y, cz+r*cos(a), tint(base, shade)
        c.grid(len(run), n, fn, loop=closed)


def ringz(c, profile, n=48, relief=None):
    """Spin (radius, z, shade) about the Z axis, for round portals."""
    for run in runs(profile):
        def fn(i, j, run=run):
            r, z, shade = run[i]
            a = tau*j/n
            if relief:
                dr, dz, k = relief(a, r, z)
                r, z, shade = r+dr, z+dz, shade*k
            return r*sin(a), r*cos(a), z, shade
        c.grid(len(run), n, fn, loop=True)


def archpath(r, spring, base=0., n=24, seg=.25):
    """Jamb, semicircle, jamb: (x, y, outward x, outward y)."""
    pts = []
    k = max(1, int((spring-base)/seg))
    for i in range(k):
        pts.append((-r, mix(base, spring, i/k), -1., 0.))
    for i in range(n+1):
        a = pi-pi*i/n
        pts.append((r*cos(a), spring+r*sin(a), cos(a), sin(a)))
    for i in range(1, k+1):
        pts.append((r, mix(spring, base, i/k), 1., 0.))
    return pts


def archivolt(c, path, profile, shadefn=None):
    """Carry an (outward, z, shade) moulding around an arch path."""
    for run in runs(profile):
        def fn(i, j, run=run):
            x, y, nx, ny = path[i]
            o, z, shade = run[j]
            k = shadefn(i) if shadefn else 1.
            return x+nx*o, y+ny*o, z, shade*k
        c.grid(len(path), len(run), fn)


def quad(c, pts, shade):
    k = len(c.v)
    for i, p in enumerate(pts):
        c._put(p[0], p[1], p[2], shade, (0, 1, 1, 0)[i], (0, 0, 1, 1)[i])
    c.f.append((k, k+1, k+2, k+3))


def lights(c, slots, lift=.0):
    """Curved panes set into window slits: (angle, y, half angle, half height, radius)."""
    for a, y, da, dy, r in slots:
        def fn(i, j, a=a, y=y, da=da, dy=dy, r=r):
            u, v = j/3, i/4
            b = a+(u*2-1)*da
            return (r+lift)*sin(b), y+(v*2-1)*dy, (r+lift)*cos(b), .55+.45*sin(pi*v)
        c.grid(5, 4, fn)


def count(c):
    return sum(len(f)-2 for f in c.f)


# -------------------------------------------------------------- bathhouses

def spa_pilaster():
    """Engaged fluted travertine pilaster with a trumpet capital, 6 m."""
    c = Clay()
    P = [(.6, 0, .8), (.6, .3, .92), (.56, .34, 1.), (.5, .37, .86)]
    P += arc(.47, .46, .08, -90, 90, 6, .98)
    P += [(.42, .56, .78), (.42, .62, 1.)]
    for i in range(1, 21):
        t = i/20
        P.append((.42-.03*t*t, .62+3.88*t, 1.))
    P += [(.41, 4.53, .8)]+arc(.4, 4.6, .05, -90, 90, 5, 1.)+[(.39, 4.68, .78)]
    for i in range(13):
        t = i/12
        P.append((.39+.47*t**2.3, 4.7+1.06*t, .86+.16*t))
    P += [(.9, 5.78, 1.), (.9, 5.93, 1.), (.84, 6., .86)]

    def relief(a, r, y):
        env = smooth(.62, .9, y)*(1-smooth(4.2, 4.5, y))
        flute = max(0., cos(a*22))**.7*env
        lobes = smooth(4.72, 5.2, y)*(1-smooth(5.6, 5.76, y))*cos(a*14)
        return -.03*flute+.022*lobes, 1-.34*flute+.08*lobes
    spin(c, P, 49, relief, a0=-pi/2, a1=pi/2)
    return c.finish('SpaPilaster'), count(c)


def spa_niche():
    """Shell-headed mosaic niche with a travertine archivolt and an amphora."""
    stone, teal, gold, clay = dye('#f1dfc6'), dye('#2f9aa0'), dye('#f0b860'), dye('#e98a5a')
    c = Clay()
    r, sill, spring = .62, .9, 2.5

    def inside(i, j):
        a = (j/24-.5)*pi
        if i <= 12:
            y, rad, phi = mix(sill, spring, i/12), r, 0.
        else:
            phi = (i-12)/12*pi/2
            y, rad = spring+r*sin(phi), r*cos(phi)
        flute = cos(a*9)
        if i > 12:
            rad *= 1+.05*flute*sin(phi*2)
        v = (y-sill)/(spring+r-sill)
        hue = cmix(teal, gold, smooth(.35, .95, v))
        # Chips of the mosaic and an uplight that fades toward the shell.
        chip = .82+.3*hsh(floor(a*14), floor(y*16))
        k = (1.12-.5*v)*(chip if i <= 12 else .86+.2*flute)
        return rad*sin(a), y, -rad*cos(a)*.78, tint(hue, k)
    c.grid(25, 25, inside)
    c.fan([(r*sin((j/16-.5)*pi), sill, -r*cos((j/16-.5)*pi)*.78) for j in range(17)], tint(stone, .8))
    f = Clay(stone)
    archivolt(f, archpath(r, spring, sill, 24), [(0, -.03, .7), (0, .06, .85), (.05, .1, 1.), (.12, .1, 1.),
              (.15, .07, .88), (.2, .07, .96), (.2, 0, .8)], lambda i: 1-.07*((i//3) % 2))
    f.box(0, sill-.06, .06, 1.72, .12, .34, .98, top=1.08)
    f.box(0, sill-.2, .03, 1.5, .16, .22, .86)
    c.merge(f)
    urn = Clay(clay)
    U = [(.0, 0, .7), (.1, 0, .8), (.11, .03, 1.), (.07, .06, .8), (.09, .12, .9)]
    for i in range(9):
        t = i/8
        U.append((.09+.13*sin(pi*t)**.8*(1-.35*t), .12+.42*t, .82+.25*sin(pi*t)))
    U += [(.06, .58, .8), (.055, .68, .95), (.09, .72, 1.), (.07, .74, .7)]
    spin(urn, U, 16, lambda a, rr, y: (.008*cos(a*8)*smooth(.15, .3, y)*(1-smooth(.45, .55, y)), 1.))
    c.merge(urn, 0, sill, -.2)
    return c.finish('SpaNiche'), count(c)


def mosaic_band():
    """Two metres of glazed tesserae between brass beads; tiles end to end."""
    hues = [dye(h) for h in ('#1f8f98', '#2552b8', '#f3c15a', '#f5ead4', '#ee7f9c', '#57c9c0')]
    c = Clay(dye('#241a2c'))
    c.box(0, 0, .0, 2., .5, .02, 1.)
    s = .05
    for i in range(40):
        for j in range(8):
            wave = 3.5+2.6*sin(i*tau/20)
            d = abs(j-wave)
            if d < .7:
                hue = hues[2]
            elif d < 1.7:
                hue = hues[3]
            elif (i % 10 == 5 and j in (0, 7)) or (i % 10 == 0 and j in (3, 4) and d > 1.7):
                hue = hues[4]
            else:
                hue = hues[(i+j) % 2 if j > wave else 5*((i+j) % 2)]
            k = .78+.3*hsh(i, j, 3.)
            x, y = -1+i*s, -.2+j*s
            g = .004
            quad(c, [(x+g, y+g, .014), (x+s-g, y+g, .014), (x+s-g, y+s-g, .014), (x+g, y+s-g, .014)], tint(hue, k))
    brass = Clay(dye('#e9b566'))
    for y in (-.225, .225):
        brass.tube([(-1, y, .018), (1, y, .018)], .024, 6)
    c.merge(brass)
    return c.finish('MosaicBand', smooth=False), count(c)


def oculus_collar():
    """Stepped skylight well: hangs from a ceiling at y=0, opening radius 1."""
    ivory, skylit = dye('#f3e4cf'), dye('#aee6f4')
    c = Clay()
    P = [(1.46, .0, .7), (1.46, -.08, .96), (1.4, -.12, 1.), (1.22, -.12, .96), (1.18, -.07, .8), (1.1, -.07, .9)]
    P += [(1.1-.05+.05*cos(t*pi/6), -.07-.05*sin(t*pi/6), .9+.1*sin(t*pi/6)) for t in range(1, 6)]
    P += [(1., -.06, .95), (1., .26, .86), (.93, .26, .8), (.93, .54, .9), (.86, .54, .84), (.86, .84, 1.)]

    def relief(a, r, y):
        s = abs(cos(a*12)) if r > 1.15 and y < -.05 else 0.
        return .035*s, 1-.12*(1-s)*(1 if r > 1.15 else 0)
    spin(c, P, 64, relief, lambda a, r, y: cmix(ivory, skylit, smooth(.0, .8, y)))
    return c.finish('OculusCollar'), count(c)


def arch_reveal():
    """Beveled archivolt for a 2 m opening springing at 1.222 m (scale 2.25 = 4.5 x 5)."""
    c = Clay()
    path = archpath(1., 1.2222, 0., 36, .16)
    prof = [(0, 0, .7), (0, .035, .84), (.045, .055, 1.), (.07, .055, .96), (.09, .078, 1.), (.22, .078, 1.),
            (.25, .045, .86), (.31, .045, .94), (.31, 0, .78)]
    archivolt(c, path, prof, lambda i: 1-.09*((i//3) % 2))
    c.box(0, 2.2222+.13, .06, .16, .36, .09, 1.05)
    c.box(0, 2.2222+.33, .065, .22, .06, .1, 1.1)
    for s in (-1, 1):
        c.box(s*1.155, .09, .05, .37, .18, .1, .95)
        c.box(s*1.155, 1.2222, .05, .35, .07, .1, 1.04)
    return c.finish('ArchReveal'), count(c)


def spa_lotus():
    """Glazed lotus bud on a scalloped saucer; rides the pool where the float was."""
    c = Clay()
    P = [(.0, -.14, .6), (.9, -.14, .7), (1.02, -.02, .95), (1., .05, 1.), (.9, .08, .9), (.52, .1, .7)]
    for i in range(15):
        t = i/14
        P.append((.5+.16*sin(pi*t*.9)-.4*t**2.2, .1+.98*t, .8+.3*sin(pi*t)))
    P += arc(.0, 1.2, .12, -60, 90, 6, 1.1)

    def relief(a, r, y):
        if y < .09:
            return (.05*abs(cos(a*8)) if r > .8 else 0.), 1.
        t = clamp((y-.1)/.98)
        lobe = abs(cos(a*5+t*.5))
        return .1*(lobe-.5)*sin(pi*t)**.7, .78+.3*lobe
    spin(c, P, 50, relief)
    return c.finish('SpaLotus'), count(c)


# ------------------------------------------------------------- spire city

ROSE, IVORY, SHADOW = dye('#f2a9c4'), dye('#fff1df'), dye('#b98bb6')


def spire(c, n=16, dx=0., dz=0., scale=1., lean=1.):
    P = []
    for i in range(9):
        t = i/8
        P.append((.035+.085*(1-t)**2.4, .24*t, .86+.14*t))
    P += [(.04, .245, 1.), (.04, .26, 1.), (.033, .265, .8)]
    for i in range(1, 5):
        t = i/4
        P.append((.033-.006*t, .265+.25*t, 1.))
    P += [(.034, .52, 1.), (.034, .535, 1.), (.027, .54, .8), (.03, .56, 1.), (.03, .57, 1.), (.022, .575, .84)]
    P += [(.019, .70, 1.), (.024, .705, 1.), (.024, .715, 1.), (.015, .72, .84)]
    P += [(.004, .93, 1.), (.006, .935, 1.), (.006, .94, 1.), (.0015, .945, 1.), (.001, 1., 1.)]
    part = Clay()

    def relief(a, r, y):
        rib = cos(a*(n//2))*(1-smooth(.6, .72, y))
        return r*.17*rib, 1+.13*rib

    def hue(a, r, y):
        base = cmix(ROSE, IVORY, smooth(.02, .7, y))
        return cmix(SHADOW, base, smooth(.0, .16, y)*.85+.15)
    spin(part, [(r*lean, y, k) for r, y, k in P], n, relief, hue, sharp=38. if n > 8 else 80.)
    c.merge(part, dx, 0, dz, 0, scale)


def needle_spire():
    c = Clay()
    spire(c, 16)
    return c.finish('NeedleSpire'), count(c)


def spire_cluster():
    """One soaring needle among seven lesser ones, linked by flying bridges."""
    c = Clay()
    spire(c, 16)
    places = [(.15, .02, .74), (-.13, .07, .62), (.05, .17, .55), (-.06, -.16, .68), (.2, -.12, .43), (-.22, -.05, .38), (.1, -.21, .5), (-.17, .19, .31)]
    for i, (x, z, s) in enumerate(places):
        spire(c, 8, x, z, s, 1.15)
        # A slender arc from the lesser spire to the great one.
        y0, y1 = .3*s, .16+.1*hsh(i, 2)
        path = []
        for k in range(7):
            t = k/6
            path.append((x*(1-t), mix(y0, y1, t)+.05*sin(pi*t), z*(1-t), .007, .92))
        bridge = Clay(cmix(ROSE, IVORY, .4))
        bridge.tube(path, .007, 4)
        c.merge(bridge)
    drum = Clay()
    P = [(.25, -.02, .7), (.25, .03, .9), (.23, .04, 1.), (.21, .1, .96), (.22, .105, 1.), (.22, .115, 1.), (.12, .14, .9)]
    spin(drum, P, 32, lambda a, r, y: (.012*cos(a*16), 1-.2*max(0., cos(a*16+pi))*(1 if .04 < y < .1 else 0)),
         lambda a, r, y: cmix(SHADOW, ROSE, .55))
    c.merge(drum)
    return c.finish('SpireCluster'), count(c)


# ------------------------------------------------------------------ crags

ROCK, WARM, DEEP, MOSS, LICHEN = dye('#74606a'), dye('#e2b184'), dye('#2c2430'), dye('#5f9440'), dye('#a9b85a')


def rock_hue(x, y, z, ledge, ridge, seed=0.):
    """Painted light: warm ridges, cold crevices, moss where water would sit."""
    grain = fbm(x*1.7+seed, y*2.3+z*.9, seed)
    hue = cmix(ROCK, WARM, smooth(.42, .8, ridge)*.85)
    hue = cmix(hue, DEEP, smooth(.5, .2, ridge)*.75)
    moss = smooth(.45, .8, ledge)*smooth(.38, .62, fbm(x*.9+3, z*.9+y*.4, seed+4.))
    hue = cmix(hue, cmix(MOSS, LICHEN, grain), moss*.92)
    return tint(hue, .8+.4*grain)


def arch_crag():
    """Cliff face wrapped round the Pink Arch (gate 3.14 x 5.25 m), tall to the right."""
    c = Clay()
    n, m = 90, 22
    cy = 3.68

    def fn(j, i):
        t, s = i/n, j/m
        if t < .22:
            ang, drop = 0., (1-t/.22)
        elif t > .78:
            ang, drop = pi, (t-.78)/.22
        else:
            ang, drop = pi*(t-.22)/.56, 0.
        A, B = cos(ang), sin(ang)
        reach = mix(8.2, 2.1, smooth(.4, .86, t))*(.72+.6*ridged(t*5.3, .3, 2.))
        reach *= 1+.3*max(0., sin(t*61.))**3
        h = 2.72+reach*s**1.15
        x = h*A
        y = cy+h*B-drop*(cy+.6)
        strata = fbm(x*.18, y*1.25+.4*sin(x*.7), 9.)
        shelf = (y*.9+1.7*strata) % 1.
        ledge = smooth(.0, .16, shelf)*(1-smooth(.16, .42, shelf))
        ridge = ridged(x*.55+y*.12, y*.5+s*2., 5.)
        L = sin(pi*min(1., s*1.25))
        z = -.42-s**2.2*5.6+L*(.2+1.05*ridge+.55*ledge)
        # Splinter the skyline: the outermost rows break into teeth.
        if s > .8:
            y += (s-.8)*4.5*(ridged(t*31., 1.3, 7.)-.45)*B
            x += (s-.8)*2.5*(ridged(t*27., 4.1, 3.)-.5)*A
        x += .2*L*(vnoise(y*2.2, t*40., 1.)-.5)
        return x, y, z, rock_hue(x, y, z, ledge*smooth(.1, .5, s), ridge)
    c.grid(m+1, n+1, fn)
    return c.finish('ArchCrag', smooth=False), count(c)


def crag(name, seed, tall):
    """Free-standing splintered outcrop, 2 m wide and `tall` high before scaling."""
    c = Clay()
    n, m = 32, 17

    def fn(i, j):
        a, v = tau*j/n, i/m
        ux, uz = sin(a), cos(a)
        peak = .55+.45*ridged(ux*1.3+seed, uz*1.3, seed)
        split = 1+.5*max(0., sin(a*3+seed))**4
        y = tall*v*peak*split*.75
        body = (1-v**1.5)**.75+.03
        rough = ridged(ux*1.6+v*2.2, uz*1.6+seed, seed+2.)
        shelf = (y*1.1+1.4*fbm(ux+seed, y*.9, seed)) % 1.
        ledge = smooth(0., .16, shelf)*(1-smooth(.16, .42, shelf))
        r = body*(.62+.5*rough+.2*ledge)
        x, z = r*ux, r*uz*.72
        return x, y-.25, z, rock_hue(x*2.+seed, y, z*2., ledge, rough, seed)
    c.grid(m+1, n, fn, loop=True)
    return c.finish(name, smooth=False), count(c)


# ---------------------------------------------------------------- masonry

def course(y, x, h=.4, w=.62):
    """Ashlar joints: 0 in a joint, 1 on a block face, with a tone per stone."""
    row = floor(y/h)
    fy = (y/h) % 1.
    fx = (x/w+.5*(row % 2)) % 1.
    joint = min(smooth(.0, .09, fy), smooth(1., .93, fy), smooth(0., .07, fx), smooth(1., .94, fx))
    tone = .86+.2*hsh(row, floor(x/w+.5*(row % 2)), 1.)
    return (.5+.5*joint)*tone


def buttress():
    """Battered masonry buttress with three weathered offsets, 1.2 x 6.3 x 1.7 m."""
    c = Clay()
    side = [(1.7, 0), (1.7, .5), (1.46, .72), (1.44, 2.6), (1.02, 3.02), (1., 4.5), (.57, 4.92), (.55, 5.7), (.0, 6.3)]
    rows = []
    for (z0, y0), (z1, y1) in zip(side, side[1:]):
        k = max(1, int(hypot(z1-z0, y1-y0)/.1))
        for i in range(k):
            rows.append((mix(z0, z1, i/k), mix(y0, y1, i/k), abs(z1-z0) > .2))
    rows.append((0., 6.3, True))
    xs = [(-.6, -.07), (-.53, 0), (-.31, 0), (-.1, 0), (.1, 0), (.31, 0), (.53, 0), (.6, -.07)]

    def face(i, j):
        z, y, slope = rows[i]
        x, dz = xs[j]
        k = (1.08 if slope else course(y, x+.6))*(.9 if dz else 1.)
        return x, y, max(0., z+dz), k
    c.grid(len(rows), len(xs), face)
    for s in (-1, 1):
        def cheek(i, j, s=s):
            z, y, slope = rows[i]
            zz = max(0., z-.07)*j/3
            return s*.6, y, zz, .8*course(y, zz+3.)
        c.grid(len(rows), 4, cheek)
    return c.finish('Buttress'), count(c)


TOWER_SLITS = [(tau*k/6+o, y, .075, .44) for y, o in ((2.7, 0.), (4.0, tau/12), (5.05, 0.)) for k in range(6)]
TURRET_SLITS = [(tau*k/4+tau/8, 7.05, .16, .3) for k in range(4)]


def wrap(a):
    return (a+pi) % tau-pi


def sluice_tower():
    """Round ashlar tower: battered foot, slit windows, corbel table, battlements, turret."""
    c = Clay()
    P = [(1.34, 0, .8), (1.34, .36, .95), (1.27, .43, 1.)]
    for i in range(1, 7):
        t = i/6
        P.append((1.27-.22*(1-(1-t)**2), .43+1.17*t, 1.))
    P += arc(1.05, 1.68, .07, -90, 90, 5, 1.05)
    y = 1.8
    while y < 5.56:
        P.append((1., y, 1.))
        y += .1
    P += arc(1., 5.66, .07, -90, 90, 5, 1.05)
    for i in range(6):
        t = i/5
        P.append((1.+.24*t**1.4, 5.76+.4*t, .9+.1*t))
    P += [(1.27, 6.18, 1.), (1.27, 6.62, 1.), (1.12, 6.62, 1.05), (1.12, 6.46, .7), (.8, 6.46, .7)]
    y = 6.5
    while y < 7.62:
        P.append((.8, y, 1.))
        y += .1
    P += [(.9, 7.66, 1.), (.9, 7.78, 1.)]

    def relief(a, r, y):
        dr, k = 0., 1.
        if 1.8 <= y <= 5.56 and abs(r-1.) < .01:
            k = course(y, a*18/tau*.62, .3)
            for b, yc, da, dy in TOWER_SLITS:
                u, v = abs(wrap(a-b)), abs(y-yc)
                if u < da and v < dy:
                    dr, k = -.12, .16
                elif u < da+.07 and v < dy+.09:
                    dr, k = .025, 1.16
        elif y < 1.6:
            k = course(y, a*20/tau*.62, .36)
        elif 5.76 <= y <= 6.17:
            arch = max(0., cos(a*12))
            dr, k = -.14*(1-arch)*smooth(5.76, 5.9, y)*(1-smooth(6.08, 6.16, y)), .7+.3*arch
        elif 6.5 <= y <= 7.62 and abs(r-.8) < .01:
            k = course(y, a*14/tau*.62, .28)
            for b, yc, da, dy in TURRET_SLITS:
                u, v = abs(wrap(a-b)), y-yc
                if u < da*(1 if v < .1 else max(0., 1-((v-.1)/.2)**2)**.5) and -dy < v < dy:
                    dr, k = -.09, .16
        return dr, k
    spin(c, P, 48, relief)
    for i in range(12):
        m = Clay()
        m.box(0, 6.82, 1.195, .4, .4, .15, 1., top=1.1)
        m.box(0, 7.03, 1.195, .46, .05, .19, 1.08)
        c.merge(m, yaw=tau*i/12)
    return c.finish('SluiceTower'), count(c)


def sluice_roof():
    """Concave witch-hat roof with a ball finial and needle; sits on the turret."""
    c = Clay()
    P = [(.9, 7.78, .7), (.99, 7.76, .9), (1., 7.8, 1.)]
    for i in range(1, 13):
        t = i/12
        P.append((.97*(1-t)**1.7+.035, 7.8+1.6*t, .82+.2*t))
    P += arc(.0, 9.5, .1, -70, 90, 6, 1.1)[:-1]+[(.02, 9.6, 1.), (.004, 10.1, 1.)]
    spin(c, P, 40, lambda a, r, y: (.02*r*cos(a*20), 1+.1*cos(a*20)) if y < 9.3 else (0., 1.))
    return c.finish('SluiceRoof'), count(c)


def sluice_lights():
    c = Clay()
    lights(c, [(a, y, da*.82, dy*.94, .915) for a, y, da, dy in TOWER_SLITS])
    lights(c, [(a, y-.03, da*.7, dy*.78, .735) for a, y, da, dy in TURRET_SLITS])
    return c.finish('SluiceLights'), count(c)


def battlement():
    """Two metres of corbelled, crenellated balcony; the wall is at z=0."""
    c = Clay()
    c.box(0, .11, .42, 2., .22, .84, 1., top=1.1)
    c.box(0, -.04, .36, 2., .08, .66, .86)
    for x in (-.75, -.25, .25, .75):
        c.box(x, -.2, .2, .22, .24, .4, .9)
        c.box(x, -.4, .11, .22, .18, .22, .8)
        c.box(x, -.12, .5, .22, .1, .2, .96)
    c.box(0, .46, .76, 2., .48, .15, 1.)
    for x in (-.75, -.25, .25, .75):
        c.box(x, .9, .76, .32, .4, .15, 1.02, top=1.12)
        c.box(x, 1.12, .76, .38, .05, .2, 1.1)
        c.box(x, .9, .84, .05, .24, .01, .18)
    c.box(0, .72, .76, 2., .05, .2, 1.1)
    return c.finish('Battlement', smooth=False), count(c)


def culvert_portal():
    """Rusticated voussoir ring in an ashlar headwall; bore radius 1, axis +Z."""
    c = Clay()
    P = [(1., -.7, .3), (1., .0, .62), (1.03, .13, 1.), (1.4, .13, 1.), (1.44, .07, .88), (1.44, -.2, .8)]

    def relief(a, r, z):
        stone = floor(a/tau*14+.5)
        f = abs((a/tau*14+.5) % 1.-.5)*2
        joint = smooth(.86, 1., f)
        proud = .07*(stone % 2)*(1 if r > 1.02 and z > .05 else 0)
        return 0., proud-.03*joint*(1 if z > .05 else 0), (1-.4*joint)*(.9+.14*hsh(stone, 3))
    ringz(c, P, 84, relief)

    def wall(i, j):
        a, s = tau*j/84, i/6
        ux, uy = sin(a), cos(a)
        k = 1.78/max(abs(ux), abs(uy))
        r = mix(1.44, k, s)
        x, y = r*ux, r*uy
        return x, y, -.06, course(y+3., x+3., .42, .7)*.96
    c.grid(7, 84, wall, loop=True)
    c.box(0, 1.92, .02, 4.0, .26, .5, 1.04, top=1.12)
    c.box(0, 1.74, -.02, 3.8, .12, .32, .86)
    for s in (-1, 1):
        c.box(s*1.95, -.1, .08, .46, 3.8, .42, .94)
        c.box(s*1.95, -1.5, .2, .58, 1.1, .6, .86)
    key = Clay()
    key.box(0, 1.62, .2, .34, .62, .16, 1.12)
    c.merge(key)
    return c.finish('CulvertPortal'), count(c)


def hoop():
    """Riveted band for a pipe of radius 1, axis +Z."""
    c = Clay()
    P = [(1., -.1, .7), (1.07, -.1, .9), (1.1, -.06, 1.), (1.1, .06, 1.), (1.07, .1, .9), (1., .1, .7)]
    ringz(c, P, 72, lambda a, r, z: (.03*max(0., cos(a*24))**6*(1 if r > 1.09 else 0), 0., 1+.2*max(0., cos(a*24))**6))
    return c.finish('Hoop'), count(c)


# ---------------------------------------------------------------- citadel

DOME_SLITS = [(tau*k/12+tau/24, .27, .07, .17) for k in range(12)]


def dome():
    """Ribbed dome on an arcaded drum with a lantern and needle; radius 1."""
    c = Clay()
    P = [(1.06, 0, .8), (1.06, .06, 1.), (1., .08, .9)]
    for i in range(1, 9):
        P.append((1., .08+.42*i/8, 1.))
    P += [(1.09, .53, 1.), (1.09, .6, 1.05), (.95, .63, .82)]
    for i in range(1, 13):
        th = i/12*1.36
        P.append((.95*cos(th)+.0, .63+.9*sin(th), .86+.18*sin(th)))
    P += [(.2, 1.5, .8), (.2, 1.72, 1.), (.25, 1.74, 1.), (.25, 1.79, 1.), (.1, 1.93, .95), (.035, 1.98, 1.)]
    P += arc(.0, 2.04, .06, -50, 90, 5, 1.1)[:-1]+[(.012, 2.1, 1.), (.003, 2.62, 1.)]

    def relief(a, r, y):
        if .08 <= y <= .5 and abs(r-1.) < .01:
            pil = max(0., cos(a*12))**3
            dr, k = .035*pil, .92+.14*pil
            for b, yc, da, dy in DOME_SLITS:
                u, v = abs(wrap(a-b)), y-yc
                if u < da and -dy < v < dy:
                    dr, k = -.07, .16
            return dr, k
        if .63 < y < 1.5:
            rib = max(0., cos(a*12))**5
            return .04*rib, .92+.16*rib
        return 0., 1.
    spin(c, P, 60, relief)
    return c.finish('Dome'), count(c)


def dome_lights():
    c = Clay()
    lights(c, [(a, y, da*.8, dy*.9, .945) for a, y, da, dy in DOME_SLITS])
    return c.finish('DomeLights'), count(c)


FLUTE_SLITS = [(tau*(k+.5)/10, y, .1, .035) for y in (.2, .33, .46, .66) for k in range(0, 10, 2)]


def fluted_tower():
    """Deco setback tower with a bullet crown and needle; unit height."""
    c = Clay()
    P = [(.15, 0, .8), (.15, .035, 1.), (.122, .045, .86)]
    for i in range(1, 11):
        P.append((.12, .045+.5*i/10, 1.))
    P += [(.134, .55, 1.), (.134, .57, 1.), (.1, .58, .84)]
    for i in range(1, 6):
        P.append((.098, .58+.19*i/5, 1.))
    P += [(.108, .775, 1.), (.108, .79, 1.), (.076, .8, .84), (.072, .88, 1.)]
    for i in range(1, 8):
        th = i/7*1.4
        P.append((.072*cos(th), .88+.07*sin(th), 1.))
    P += [(.006, .955, 1.), (.0015, 1., 1.)]

    def relief(a, r, y):
        if y < .045 or y > .88 or r > .125:
            return 0., 1.
        fl = max(0., cos(a*10))**.6
        dr, k = -.014*fl, 1-.28*fl
        for b, yc, da, dy in FLUTE_SLITS:
            if abs(wrap(a-b)) < da*.9 and abs(y-yc) < dy and r > .09:
                k = .2
        return dr, k
    spin(c, P, 40, relief)
    return c.finish('FlutedTower'), count(c)


def fluted_lights():
    c = Clay()
    lights(c, [(a, y, da*.7, dy*.82, .123 if y < .55 else .101) for a, y, da, dy in FLUTE_SLITS])
    return c.finish('FlutedLights'), count(c)


def chalice():
    """Gadrooned basin on a knopped stem; unit radius and height, water at y=.955."""
    c = Clay()
    P = [(.0, 0, .6), (.52, 0, .7), (.54, .03, 1.), (.47, .07, .9), (.3, .12, .86), (.2, .2, .9), (.17, .33, 1.)]
    P += arc(.17, .4, .06, -80, 80, 5, 1.05)+[(.17, .47, .9), (.21, .55, .84)]
    for i in range(1, 11):
        t = i/10
        P.append((.21+.79*t**.62, .55+.38*t**1.5, .82+.2*t))
    P += [(1.04, .955, 1.), (1.02, 1., 1.06), (.95, 1., 1.), (.91, .94, .7), (.0, .93, .5)]

    def relief(a, r, y):
        if .56 < y < .93 and r < 1.01:
            t = (y-.55)/.38
            g = cos(a*16)
            return .04*g*sin(pi*clamp(t))**.6, .9+.14*g
        if y >= .93 and r > .93:
            return .03*abs(cos(a*8)), 1.
        return 0., 1.
    spin(c, P, 64, relief)
    return c.finish('Chalice'), count(c)


begin()
total = 0
for make in (spa_pilaster, spa_niche, mosaic_band, oculus_collar, arch_reveal, spa_lotus, needle_spire, spire_cluster,
             arch_crag, lambda: crag('CragTall', 3., 4.2), lambda: crag('CragBroad', 11., 2.4), buttress, sluice_tower,
             sluice_roof, sluice_lights, battlement, culvert_portal, hoop, dome, dome_lights, fluted_tower, fluted_lights,
             chalice):
    obj, tris = make()
    total += tris
    print(f'  {obj.name:<16}{tris:>7} tris')
print(f'  crown_exteriors {total:>7} tris')
# These wear only vertex-lit stone, brass and cloth, which never read a UV.
export('crown_exteriors.glb', plain='ArchCrag CragTall CragBroad SluiceTower SluiceRoof Dome FlutedTower SpireCluster NeedleSpire Buttress Battlement SpaPilaster OculusCollar'.split())
