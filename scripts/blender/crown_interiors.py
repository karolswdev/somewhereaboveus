"""Private-interior kit -> public/models/crown_interiors.glb

  /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender/crown_interiors.py

Castings for the Spectrum Arcade, Lunar Rotunda, Solarium and Vestments.
All are white so the scenes can tint each instance; stone and brass parts
are separate castings.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown_clay import *  # noqa: E402,F401


def column():
    """Fluted colonnade pier for the arcade: 4.54 m to the mezzanine beam."""
    def flutes(a, r, y):
        k = smooth(.5, .62, y)*(1-smooth(3.6, 3.72, y))
        g = smooth(.1, .92, .5-.5*cos(20*a))
        return -.02*k*g, 1-.42*k*g
    stone = Clay()
    stone.lathe([(.47, 0, .7), (.47, .1, .95), (.43, .13, .9), (.445, .2, 1), (.41, .26, .8), (.375, .29, .75),
                 (.39, .35, 1), (.36, .4, .8), (.325, .44, .8), (.322, .5, .92), (.318, .62, 1), (.3, 2.2, 1),
                 (.272, 3.6, .96), (.268, 3.72, .86), (.268, 3.8, .74)], 80, relief=flutes, sharp=60)
    stone.lathe([(.268, 3.9, .66), (.285, 3.96, .74), (.34, 4.06, .86), (.43, 4.2, .96), (.5, 4.3, 1), (.52, 4.36, 1)], 48, sharp=60)
    stone.lathe([(.52, 4.36, .9), (.56, 4.36, .7), (.56, 4.54, 1)], 48, sharp=20)
    stone.finish('ArcadeColumn')
    brass = Clay()
    brass.lathe([(.268, 3.8, .7), (.3, 3.82, 1), (.3, 3.88, 1), (.268, 3.9, .7)], 48, sharp=70)
    brass.lathe([(.36, .4, .7), (.385, .41, 1), (.385, .44, 1), (.36, .45, .7)], 48, sharp=70)
    brass.lathe([(.5, 4.3, .6), (.545, 4.31, 1), (.545, 4.355, 1), (.52, 4.36, .7)], 48, sharp=70)
    brass.finish('ArcadeColumnBrass')


def vault_point(u):
    return 6*sin(u), 6.55+3.83*cos(u)


def vault_rib():
    """Dark-brass arch rib following the arcade's barrel vault, in room metres."""
    c = Clay()
    n = 64
    path = []
    for i in range(n+1):
        u = (i/n-.5)*pi
        x, y = vault_point(u)
        nx, ny = sin(u)/6, cos(u)/3.83
        k = hypot(nx, ny)
        path.append((x, y, -nx/k, -ny/k))
    section = [(-.02, -.1, .55), (.1, -.1, .8), (.1, -.055, .6), (.21, -.055, .95), (.24, -.03, 1), (.24, .03, 1),
               (.21, .055, .95), (.1, .055, .6), (.1, .1, .8), (-.02, .1, .55)]
    for run in runs(section, 30):
        c.grid(len(run), len(path), lambda i, j, run=run:
               (path[j][0]+path[j][2]*run[i][0], path[j][1]+path[j][3]*run[i][0], run[i][1], run[i][2]))
    # Springing blocks where the rib meets the mezzanine.
    for s in (-1, 1):
        c.box(s*5.93, 6.5, 0, .3, .34, .3, .9)
    c.finish('VaultRib')


def pendant():
    """Ribbed alabaster globe in a brass cage. Unit radius 0.5, hung from y=0."""
    globe = Clay()
    def ribs(a, r, y):
        g = .5-.5*cos(16*a)
        return .012*g*(r/.5), .82+.18*g
    globe.lathe([(.5*cos(t), -.75+.46*sin(t), .9+.1*sin(t)) for t in [(i/20-.5)*pi*.985 for i in range(21)]], 64, relief=ribs, sharp=80)
    globe.finish('PendantGlobe')
    brass = Clay()
    brass.lathe([(.016, 0, .8), (.016, -.2, .8), (.05, -.22, 1), (.06, -.26, 1), (.19, -.29, .9), (.22, -.33, 1),
                 (.2, -.36, .7), (.14, -.37, .6)], 24, sharp=50)
    brass.lathe([(.12, -1.16, .7), (.17, -1.18, 1), (.15, -1.22, .9), (.07, -1.27, .9), (.05, -1.33, 1),
                 (.025, -1.38, 1), (.03, -1.42, 1), (0, -1.46, .9)], 24, sharp=50)
    for k in range(8):
        a = tau*k/8+pi/16
        brass.tube([(.517*cos(t)*sin(a), -.75+.476*sin(t), .517*cos(t)*cos(a)) for t in
                    [(i/16-.5)*pi*.94 for i in range(17)]], .011, 5)
    brass.lathe([(.5, -.765, .7), (.528, -.765, 1), (.528, -.735, 1), (.5, -.735, .7)], 48, sharp=70)
    brass.finish('PendantBrass')


def arch_path(half, spring, base=0., n=28):
    pts = [(-half, base, -1, 0), (-half, spring, -1, 0)]
    for i in range(1, n):
        a = pi-pi*i/n
        pts.append((half*cos(a), spring+half*sin(a), cos(a), sin(a)))
    return pts+[(half, spring, 1, 0), (half, base, 1, 0)]


def blind_arch():
    """Shallow blind arch facing +Z: architrave, splayed reveal and a back
    panel whose shading deepens toward the crown."""
    half, spring, depth = 1.3, 2.9, .42
    bay, top = 2.0, 4.58
    path = arch_path(half, spring)
    c = Clay()
    # The wall face of one 4 m bay, pierced by the arch.
    def wall(i, j):
        x, y, nx, ny = path[j]
        ox, oy = x+nx*.24, y+ny*.24
        if ny <= 1e-6:
            ex, ey = (bay if x > 0 else -bay), y
        else:
            t = min(bay/max(1e-6, abs(nx)), (top-spring)/ny)
            ex, ey = nx*t, spring+ny*t
        k = i/3
        px, py = mix(ox, ex, k), mix(oy, ey, k)
        return px, py, 0, .7+.12*smooth(0, 4.5, py)-.1*(1-k)
    c.grid(4, len(path), wall)
    section = [(.24, -.02, .6), (.24, .07, .95), (.18, .07, .8), (.16, .11, 1), (.06, .11, 1), (.04, .05, .7),
               (0, .05, .9), (0, 0, .8), (-.07, -depth, .42)]
    for run in runs(section, 30):
        c.grid(len(run), len(path), lambda i, j, run=run:
               (path[j][0]+path[j][2]*run[i][0], path[j][1]+path[j][3]*run[i][0], run[i][1], run[i][2]))
    inner = half-.07
    def back(i, j):
        x = inner*(j/12*2-1)
        top = spring+sqrt(max(0, inner*inner-x*x))
        y = mix(0, top, i/10)
        return x, y, -depth, .34+.3*smooth(4.4, .4, y)-.1*abs(x)/inner
    c.grid(11, 13, back)
    c.box(0, .11, .05, 2*bay, .22, .1, .92)
    c.finish('BlindArch')


def round_reveal():
    """Deep bevelled oculus surround. Unit lens radius; +Y is the room side,
    and the lens sits at y = -0.42."""
    c = Clay()
    c.lathe([(1.36, 0, .7), (1.36, .07, .95), (1.3, .11, 1), (1.22, .11, 1), (1.19, .07, .8), (1.15, .07, .9),
             (1.13, .03, .8), (1.04, -.34, .5), (1.04, -.37, .7), (1.0, -.37, .8), (1.0, -.42, .5)], 72, sharp=32)
    c.finish('RoundReveal')


def baluster():
    """Brass filigree baluster, 0.9 m: a turned stem between two scrolls."""
    c = Clay()
    c.lathe([(.03, 0, .8), (.03, .03, 1), (.014, .05, .9), (.014, .2, .9), (.026, .22, 1), (.026, .25, 1), (.012, .27, .9),
             (.012, .63, .9), (.026, .65, 1), (.026, .68, 1), (.014, .7, .9), (.014, .86, .9), (.028, .88, 1), (.028, .9, .9)], 10, sharp=50)
    for s in (-1, 1):
        pts = []
        for i in range(27):
            t = i/26
            a = t*4.4
            r = .115*(1-.72*t)
            pts.append((s*(.02+.105-r*cos(a)), .455+s*r*sin(a)*1.25, 0, .0085-.003*t))
        c.tube(pts, .008, 5, basis=(0, 0, 1))
        pts = []
        for i in range(17):
            t = i/16
            a = t*3.6
            r = .07*(1-.7*t)
            pts.append((s*(.018+.064-r*cos(a)), .455-s*(.13+r*sin(a)), 0, .0075-.003*t))
        c.tube(pts, .007, 5, basis=(0, 0, 1))
    c.finish('Baluster')
    n = Clay()
    n.lathe([(.17, 0, .7), (.17, .1, 1), (.14, .13, .9), (.15, .2, 1), (.12, .25, .8), (.09, .3, .85), (.1, .62, 1),
             (.115, .8, 1), (.09, .98, .9), (.12, 1.02, 1), (.14, 1.06, 1), (.14, 1.11, 1), (.0, 1.11, .9)], 28, sharp=45)
    n.finish('Newel')


def banquette():
    """Curved 1970s velvet banquette: channelled back, rolled crown, bullnose
    seat. Arc of 2.3 m radius, 104 degrees, concave side facing +Z."""
    c = Clay()
    radius, sweep, n = 2.3, 104*pi/180, 64
    section = [(-.62, 0, .5), (-.62, .34, .9), (-.6, .4, 1), (-.54, .44, 1), (-.1, .45, .95), (-.03, .47, .8),
               (.02, .56, .85), (.1, .98, 1), (.13, 1.06, 1), (.2, 1.1, 1), (.27, 1.06, .95), (.3, .96, .85), (.3, 0, .55)]
    for run in runs(section, 50):
        def fn(i, j, run=run):
            a = (j/n-.5)*sweep
            r, y, shade = run[i]
            channel = .5-.5*cos(a*radius*tau/.34)
            back = smooth(.5, .62, y)*(1-smooth(1.0, 1.1, y))*(1 if r < .2 else 0)
            r2 = radius+r-.022*back*(1-channel)
            return r2*sin(a), y, -r2*cos(a)+radius, shade*(1-.3*back*(1-channel))
        c.grid(len(run), n+1, fn)
    for end in (-1, 1):
        a = end*sweep/2
        for part in (section[:6]+[(.3, .47, 1), (.3, 0, 1)], section[5:12]+[(.3, .47, 1)]):
            pts = [((radius+r)*sin(a), y, -(radius+r)*cos(a)+radius) for r, y, _ in part]
            c.fan(pts if end > 0 else pts[::-1], .8)
    c.finish('Banquette')


def moulding():
    """One metre of crown moulding. Wall is at x=0, ceiling at y=0; +X is the room."""
    c = Clay()
    profile = [(0, -.34, .7), (.03, -.34, .9), (.03, -.29, 1)]
    profile += arc(.03, -.19, .1, -90, 0, 6)[1:]
    profile += [(.16, -.19, .8), (.16, -.14, 1)]
    profile += [(.16+.1*(1-cos(t)), -.14+.1*sin(t), .75+.25*sin(t)) for t in [pi/2*i/6 for i in range(1, 7)]]
    profile += [(.3, -.04, .9), (.3, 0, 1), (0, 0, .6)]
    c.sweep(profile, -.5, .5, 1)
    c.finish('CrownMoulding')


def plinth():
    """Fluted travertine plinth, 1.05 m, with a brass cup for an alabaster orb."""
    def flutes(a, r, y):
        k = smooth(.2, .28, y)*(1-smooth(.84, .92, y))
        g = smooth(.1, .92, .5-.5*cos(16*a))
        return -.024*k*g, 1-.4*k*g
    c = Clay()
    c.lathe([(.44, 0, .7), (.44, .08, .95), (.4, .11, .9), (.41, .16, 1), (.37, .2, .8), (.345, .22, .8), (.34, .28, 1),
             (.325, .84, 1), (.33, .92, .85), (.36, .95, .9), (.4, .98, 1), (.41, 1.02, 1), (.39, 1.05, .95), (0, 1.05, .9)],
            64, relief=flutes, sharp=55)
    c.finish('FlutedPlinth')
    b = Clay()
    b.lathe([(.2, 1.05, .7), (.2, 1.07, 1), (.15, 1.085, .9), (.11, 1.12, .9), (.13, 1.15, 1), (.19, 1.2, 1),
             (.2, 1.215, .9), (.17, 1.2, .6), (0, 1.16, .5)], 32, sharp=50)
    b.finish('OrbCup')


begin()
plinth()
column()
vault_rib()
pendant()
blind_arch()
round_reveal()
baluster()
banquette()
moulding()
export('crown_interiors.glb')
