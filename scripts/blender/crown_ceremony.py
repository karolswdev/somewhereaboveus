"""Ceremonial kit -> public/models/crown_ceremony.glb

  /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender/crown_ceremony.py

Castings for the Processional Way, The Star Drapes, Prism Chapel and the
Red Basilica. All are white so a scene can tint each instance.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown_clay import *  # noqa: E402,F401


def coffered_arch():
    """Processional arch: 6.41 m opening, 6.54 m to the crown, 0.56 m thick
    and 0.8 m deep, with sunk coffers along the intrados, a moulded
    archivolt on both faces, imposts at the springing and stepped plinths."""
    r, spring, thick, half = 3.205, 3.335, .56, .4
    path = []          # x, y, nx, ny, arclength
    s = 0.
    for i in range(9):
        y = spring*i/8
        path.append((-r, y, -1, 0, y))
    s = spring
    n = 52
    for i in range(1, n):
        a = pi-pi*i/n
        path.append((r*cos(a), spring+r*sin(a), cos(a), sin(a), s+r*pi*i/n))
    s += r*pi
    for i in range(9):
        y = spring*(1-i/8)
        path.append((r, y, 1, 0, s+spring-y))
    total = s+spring
    c = Clay()

    def panel(length):
        """1 inside a coffer, 0 on the stiles between them."""
        if length < .78 or length > total-.78:
            return 0.
        cells = round((total-1.56)/.66)
        u = (length-.78)/((total-1.56)/cells)
        f = u-int(u)
        return smooth(.1, .2, f)*(1-smooth(.8, .9, f))

    def intrados(i, j):
        x, y, nx, ny, length = path[j]
        d = -half+2*half*i/12
        k = panel(length)*smooth(.3, .2, abs(d))
        return x+nx*.075*k, y+ny*.075*k, d, 1-.5*k
    c.grid(13, len(path), intrados)
    face = [(0, .36, .7), (.045, .4, 1), (.15, .4, 1), (.17, .365, .7), (.39, .365, .86), (.41, .4, 1), (.56, .4, 1)]
    for side in (1, -1):
        for run in runs(face, 25):
            c.grid(len(run), len(path), lambda i, j, run=run, side=side:
                   (path[j][0]+path[j][2]*run[i][0], path[j][1]+path[j][3]*run[i][0], side*run[i][1],
                    run[i][2]*(.92 if side < 0 else 1)))
    c.grid(2, len(path), lambda i, j: (path[j][0]+path[j][2]*thick, path[j][1]+path[j][3]*thick, -half+2*half*i, .8))
    for sx in (-1, 1):
        x = sx*(r+thick/2)
        c.box(x, .27, 0, thick+.2, .54, 2*half+.2, .92, top=1)
        c.box(x, .59, 0, thick+.11, .1, 2*half+.11, .8, top=.95)
        c.box(x, spring-.11, 0, thick+.16, .16, 2*half+.16, .95, top=1)
        c.box(x, spring+.01, 0, thick+.08, .08, 2*half+.08, .8, top=.9)
        c.box(x, spring-.23, 0, thick+.07, .07, 2*half+.07, .75)
    c.finish('CofferedArch')


def columns():
    """Basilica column, 14 m: attic base, twenty flutes with entasis and a
    bell capital under a stepped abacus. SlimColumn is its 7 m cousin."""
    def build(name, h, r, flutes, n, rows):
        c = Clay()
        def relief(a, rad, y):
            k = smooth(.085*h, .1*h, y)*(1-smooth(.905*h, .922*h, y))
            g = smooth(.08, .9, .5-.5*cos(flutes*a))
            return -.07*r*k*g, 1-.45*k*g
        base = [(1.42, 0, .7), (1.42, .02, 1), (1.36, .022, .8), (1.36, .036, .6)]
        base += [(1.22+.11*cos(t), .044+.011*sin(t)*0+.008*(1+sin(t)), .75+.25*cos(t)) for t in [(-1+2*i/6)*pi/2 for i in range(7)]]
        base += [(1.17, .062, .55), (1.13, .068, .7)]
        base += [(1.12+.07*cos(t), .074+.006*(1+sin(t)), .75+.25*cos(t)) for t in [(-1+2*i/6)*pi/2 for i in range(7)]]
        base += [(1.06, .088, .6), (1.0, .094, .9)]
        shaft = [(1.0-.11*((i/rows)**1.6), .094+(.905-.094)*i/rows, .95+.05*sin(pi*i/rows)) for i in range(rows+1)]
        cap = [(.89, .922, .7), (.93, .926, 1), (.93, .934, 1), (.89, .938, .65), (.9, .944, .7), (.96, .956, .85),
               (1.1, .968, .95), (1.3, .976, 1), (1.36, .978, 1), (1.36, .982, .7), (1.44, .982, .75), (1.44, .993, 1),
               (1.5, .993, .75), (1.5, 1., 1), (0, 1., .9)]
        profile = [(q*r, y*h, k) for q, y, k in base+shaft+cap]
        c.lathe(profile, n, relief=relief, sharp=42)
        c.finish(name)
    build('FlutedColumn', 14., .68, 20, 60, 12)
    build('SlimColumn', 7., .3, 12, 36, 5)


VAULT_HALF, VAULT_RISE = 5.35, 3.75


def vault_height(x, z):
    """Pointed nave vault, with lunettes rising between the columns."""
    R, c = 6.2, .85
    u = min(abs(x), VAULT_HALF)
    y = VAULT_RISE*sqrt(max(0., R*R-(u+c)**2))/6.14
    side = smooth(2.3, VAULT_HALF, u)
    lunette = 1.7*sqrt(max(0., 1-(z/3.)**2))
    return max(y, side*lunette*(1-.25*(1-side)))


def vault():
    """One 6 m bay of ribbed nave vault springing from y = 0."""
    web = Clay()
    def fn(i, j):
        x = -VAULT_HALF+2*VAULT_HALF*j/28
        z = -3+6*i/14
        y = vault_height(x, z)
        diag = min(abs(abs(x)/VAULT_HALF-abs(z)/3.), 1.)
        shade = .5+.5*smooth(0., .5, diag)
        return x, y, z, shade*(.62+.38*smooth(0, VAULT_RISE, y))
    web.grid(15, 29, fn)
    web.finish('VaultWeb')
    ribs = Clay()
    lift = .04
    def along(points, radius):
        ribs.tube([(x, vault_height(x, z)-lift, z, radius) for x, z in points], radius, 8, basis=(0, 0, 1))
    along([(-VAULT_HALF+2*VAULT_HALF*i/28, -3) for i in range(29)], .2)
    for s in (-1, 1):
        along([(s*VAULT_HALF*(1-2*i/30), -3+6*i/30) for i in range(31)], .13)
        along([(s*(VAULT_HALF-.03), -3+6*i/20) for i in range(21)], .11)
    ribs.tube([(0, vault_height(0, z)-lift, z, .1) for z in [-3+6*i/8 for i in range(9)]], .1, 8, basis=(1, 0, 0))
    ribs.ball(0, vault_height(0, 0)-.16, 0, .36, .2, .36, 1, 8, 16)
    ribs.ball(0, vault_height(0, 0)-.3, 0, .16, .1, .16, 1, 6, 12)
    ribs.finish('VaultRibs')


def swag():
    """Six metres of swagged velvet valance with pleated tails."""
    c = Clay()
    def fn(i, j):
        u, v = j/120, i/9
        scallop = abs(sin(3*pi*u))
        drop = .28+1.05*scallop**.8
        pleat = cos(tau*27*u+2.2*sin(tau*3*u))
        x = (u-.5)*6
        y = -v*drop+.05*sin(pi*v)*pleat
        z = .1+.3*sin(pi*v)*scallop+.07*pleat*(.4+.6*v)
        return x, y, z, (.55+.45*(.5+.5*pleat))*(1-.32*v*(1-scallop))
    c.grid(10, 121, fn)
    for s in (-1, 1):
        def tail(i, j, s=s):
            u, v = j/16, i/8
            pleat = cos(tau*4*u)
            return s*(2.98-.42*u*(1-.5*v)), -v*(2.3-1.2*u), .12+.11*pleat*(1-.3*v), .62+.38*(.5+.5*pleat)
        c.grid(9, 17, tail)
    c.tube([(-3.15, .02, .1), (3.15, .02, .1)], .05, 8)
    for s in (-1, 1):
        c.ball(s*3.2, .02, .1, .1, .1, .1, 1, 6, 10)
    c.finish('Swag')


def oculus_frame():
    """Deep circular architectural niche around a glass disc of radius 1.
    Authored about +Y; scenes turn it to face into the room."""
    c = Clay()
    c.lathe([(1.5, -.44, .5), (1.52, 0, .7), (1.52, .07, .95), (1.4, .07, 1), (1.37, .13, 1), (1.24, .13, 1), (1.21, .06, .7),
             (1.12, .06, .9), (1.1, .02, .8), (1.06, .0, .85), (1.03, -.2, .6), (1.0, -.42, .42), (.96, -.44, .5)],
            72, sharp=30)
    # Eight small keyed blocks break the outer ring like a compass rose.
    for k in range(8):
        a = tau*k/8
        block = Clay()
        block.box(0, .11, 1.31, .16 if k % 2 else .22, .09, .3, 1)
        c.merge(block, yaw=a)
    c.finish('OculusFrame')


def cypress():
    c = Clay()
    h = 4.7
    def relief(a, r, y):
        if y < .5:
            return 0, 1
        lump = sin(7*a+y*9.1)*sin(3*a-y*5.3)+.55*sin(13*a+y*17.)+.4*sin(5*a+y*31.)
        return .075*r/.3*lump*.33, .62+.2*lump+.18*sin(11*a+y*23.)
    profile = [(.07, 0, .5), (.07, .42, .55), (.2, .5, .6)]
    for i in range(1, 30):
        t = i/30
        profile.append((.47*(t**.42)*((1-t)**.72)*1.55+.012, .5+(h-.5)*t, .78+.3*t))
    profile.append((.004, h, 1.1))
    c.lathe(profile, 30, relief=relief, sharp=80)
    c.finish('Cypress')
    u = Clay()
    def flutes(a, r, y):
        k = smooth(.34, .42, y)*(1-smooth(.82, .9, y))
        g = .5-.5*cos(18*a)
        return -.03*k*g, 1-.42*k*g
    u.lathe([(.36, 0, .7), (.36, .06, 1), (.3, .09, .8), (.2, .14, .7), (.17, .24, .75), (.22, .31, .85), (.42, .4, .95),
             (.58, .56, 1), (.62, .74, 1), (.58, .88, .95), (.54, .93, .8), (.6, .97, .95), (.66, 1.0, 1), (.66, 1.05, 1),
             (.58, 1.05, .7), (.54, .98, .45), (0, .98, .35)], 54, relief=flutes, sharp=46)
    u.finish('FlutedUrn')


def censer():
    """Pierced brass censer hung from three short chains. The origin is the
    chain ring, so it swings naturally when a scene rotates it."""
    c = Clay()
    def bands(a, r, y):
        slots = smooth(.55, .9, cos(12*a))*bell((y+.76)/.05)+smooth(.55, .9, cos(12*a+pi/12*6))*bell((y+.96)/.05)
        return -.012*slots, 1-.75*slots
    c.lathe([(.0, -1.33, .6), (.035, -1.31, .9), (.05, -1.26, 1), (.03, -1.22, .7), (.1, -1.19, .85), (.22, -1.12, .95),
             (.31, -1.0, 1), (.345, -.87, 1), (.36, -.86, 1), (.36, -.835, 1), (.345, -.825, .8), (.31, -.72, 1),
             (.22, -.62, .95), (.12, -.56, .85), (.07, -.5, .8), (.09, -.46, 1), (.05, -.42, .8), (.0, -.38, .9)],
            48, relief=bands, sharp=50)
    for k in range(3):
        a = tau*k/3
        c.tube([(.33*sin(a)*(1-t)**.8, -.84+.84*t, .33*cos(a)*(1-t)**.8) for t in [i/6 for i in range(7)]], .012, 5)
        c.ball(.33*sin(a), -.84, .33*cos(a), .03)
    c.lathe([(.05+.018*cos(t), .03+.018*sin(t), .8+.2*cos(t)) for t in [tau*i/8 for i in range(9)]], 20, sharp=90)
    c.finish('Censer')


def keystone():
    """Chamfered keystone for the crown of a CofferedArch (origin at the
    crown of the intrados, y = 0), proud of both faces, with a sunk panel."""
    c = Clay()
    def outline(k, y0=-.16, y1=.74):
        b, t, ch = .21*k, .37*k, .05
        return [(-b+ch, y0, .7), (b-ch, y0, .7), (b, y0+ch, .85), (t, y1-ch, 1), (t-ch, y1, 1), (-t+ch, y1, 1),
                (-t, y1-ch, 1), (-b, y0+ch, .85), (-b+ch, y0, .7)]
    body = outline(1.)
    c.sweep(body, -.44, .44, 1, sharp=20)
    for s in (-1, 1):
        inner = outline(.74, -.1, .66)
        # chamfer from the body edge in to the proud face
        c.grid(2, len(body), lambda i, j, s=s: (mix(body[j][0], inner[j][0], i), mix(body[j][1], inner[j][1], i),
                                                 s*(.44+.05*i), mix(.8, 1., i)*body[j][2]))
        c.fan([(x, y, s*.49) for x, y, _ in inner[:-1]], .96)
        c.ball(0, .3, s*.49, .075, .075, .03, 1, 5, 10)
    c.finish('ArchKeystone')


def drape():
    """Tall billowing velvet: 10 m high and 3 m wide, pinch-gathered on its
    rod at y = 10, then falling full, its few broad folds bellying forward
    and sweeping aside toward the hem as if a slow draught held it. Faces +Z."""
    c = Clay()
    rows, cols = 32, 75
    def fn(i, j):
        v = i/(rows-1)            # 0 hem .. 1 rod
        u = j/(cols-1)-.5
        d = 1-v
        gather = smooth(.8, 1., v)
        spread = mix(1.04, .68, gather)
        # Many tight pleats at the heading relax into a few broad folds.
        n = mix(3.6, 7.5, v**1.5)
        phase = tau*(n*(u+.03)+.16*sin(5.3*u+1.7)+.3*d*sin(2.1*u+2.6*d))
        fold = cos(phase)+.28*cos(1.7*phase+1.1+2.4*d)
        depth = mix(.085, .2, smooth(0., .85, d))*(1+.32*sin(3.7*u+1.))
        belly = sin(pi*min(1., d*1.18)**.9)*(.55+.45*cos(pi*u*.85))
        x = u*3.*spread+.42*d*d*(1+.3*sin(2.*u))+.04*sin(phase)*d
        z = depth*fold+.46*belly+.26*d*d*sin(2.6*u+.5)
        y = v*10+.05*fold*max(0., .16-v)/.16
        header = 1-.34*bell((v-.982)/.012)
        hem = 1-.35*bell(v/.014)
        cavity = .5+.5*smooth(-1.15, .85, fold)
        return x, y, z, cavity*header*hem*(.78+.22*v)*(.9+.1*belly)
    c.grid(rows, cols, fn)
    c.finish('Drape')

begin()
coffered_arch()
columns()
vault()
swag()
oculus_frame()
cypress()
censer()
keystone()
drape()
# These wear only vertex-lit stone, brass and cloth, which never read a UV.
export('crown_ceremony.glb', plain='FlutedColumn SlimColumn CofferedArch OculusFrame FlutedUrn VaultRibs Swag Censer Drape'.split())
