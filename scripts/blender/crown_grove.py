"""Grove kit: Moonrise Villa, Canal District, Luminous Grove -> public/models/crown_grove.glb

  /Applications/Blender.app/Contents/MacOS/Blender -b -P scripts/blender/crown_grove.py

White castings in finished-room metres; scenes tint each instance.
"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from crown_clay import *  # noqa: E402,F401


def cornice():
    """One metre of crown moulding with five dentils. +X faces outward and
    the run lies along Z, so an eave is a row of these."""
    c = Clay()
    profile = [(0, 0, .6), (.035, 0, .7), (.035, .045, .9)]
    profile += [(x, y, .72+.28*smooth(.05, .19, y)) for x, y, _ in arc(.035, .185, .14, -90, -8, 7)[1:]]
    profile += [(.2, .185, .95), (.2, .25, 1), (.225, .25, .8), (.225, .3, 1), (0, .3, 1)]
    c.sweep(profile, -.5, .5, 1)
    for i in range(5):
        c.box(.05, -.035, -.4+i*.2, .07, .07, .1, .85, bottom=.5)
    c.box(.012, -.035, 0, .024, .07, 1., .5)
    c.finish('Cornice')


def chimney_cap():
    """Stepped cap for a slab chimney; unit half-footprint, scaled per stack."""
    c = Clay()
    q = sqrt(2)
    steps = [(1., 0, .6), (1.1, 0, .7), (1.1, .32, 1), (1.22, .32, .7), (1.22, .62, 1), (1.34, .62, .7),
             (1.34, .86, 1), (1.16, 1., .95), (.0, 1., .9)]
    c.lathe([(r*q, y, s) for r, y, s in steps], 4, a0=pi/4, a1=pi/4+tau, sharp=1)
    c.finish('ChimneyCap', smooth=False)


def column():
    """Slender fluted chamber column, 2.75 m."""
    c = Clay()
    def flutes(a, r, y):
        k = smooth(.34, .46, y)*(1-smooth(2.36, 2.46, y))
        g = .5-.5*cos(14*a)
        return -.014*k*g, 1-.4*k*g
    c.lathe([(.23, 0, .7), (.23, .08, 1), (.19, .11, .85), (.2, .17, 1), (.17, .24, .8), (.142, .3, .9),
             (.134, 1.3, 1), (.124, 2.42, .95), (.15, 2.48, .8), (.15, 2.53, 1), (.13, 2.56, .75),
             (.19, 2.66, .9), (.22, 2.69, 1), (.22, 2.75, 1), (0, 2.75, .8)], 42, relief=flutes, sharp=46)
    c.finish('ChamberColumn')


def chandelier():
    """Brass ring with six rising arms and candle cups. Hangs from y=0."""
    c = Clay()
    c.tube([(0, 0, 0), (0, -.62, 0)], .014, 6)
    c.ball(0, -.66, 0, .06, .075, .06, 1, 6, 10)
    c.lathe([(.42+.022*cos(b), -.78+.022*sin(b), .8+.2*sin(b)) for b in [tau*i/8 for i in range(9)]], 48, sharp=80)
    c.lathe([(.2+.014*cos(b), -.7+.014*sin(b), .8+.2*sin(b)) for b in [tau*i/8 for i in range(9)]], 32, sharp=80)
    for k in range(6):
        a = tau*k/6
        s, co = sin(a), cos(a)
        c.tube([(r*s, y, r*co) for r, y in ((.04, -.68), (.16, -.74), (.3, -.83), (.42, -.8), (.5, -.7), (.52, -.6))], .012, 6)
        c.lathe([(.0, -.6, .7), (.05, -.6, .8), (.062, -.57, 1), (.04, -.55, .9), (.0, -.55, .8)], 10, cx=.52*s, cz=.52*co, sharp=50)
        c.tube([(.2*s, -.7, .2*co), (.42*s, -.78, .42*co)], .008, 5)
    c.ball(0, -.9, 0, .035, .06, .035, 1, 6, 8)
    c.finish('Chandelier')


def fanlight():
    """Glazing bars for a 3.54 x 2.93 m arched opening, origin at the sill."""
    c = Clay()
    r, spring = 1.77, 1.16
    bar = .024
    rim = [(-r, 0, 0), (-r, spring, 0)]+[(r*cos(pi-pi*i/28), spring+r*sin(pi*i/28), 0) for i in range(1, 28)]+[(r, spring, 0), (r, 0, 0)]
    c.tube(rim, .034, 6, basis=(0, 0, 1))
    c.tube([(-r, spring, 0), (r, spring, 0)], bar*1.2, 6, basis=(0, 0, 1))
    for x in (-1.18, -.59, 0, .59, 1.18):
        c.tube([(x, 0, 0), (x, spring, 0)], bar, 6, basis=(0, 0, 1))
    for k in range(1, 6):
        a = pi*k/6
        c.tube([(.46*cos(a), spring+.46*sin(a), 0), (r*cos(a), spring+r*sin(a), 0)], bar, 6, basis=(0, 0, 1))
    for rr in (.46, 1.12):
        c.tube([(rr*cos(pi*i/20), spring+rr*sin(pi*i/20), 0) for i in range(21)], bar, 6, basis=(0, 0, 1))
    c.tube([(-r, .1, 0), (r, .1, 0)], bar*1.5, 6, basis=(0, 0, 1))
    c.finish('Fanlight')


def lantern():
    """Ribbed cage, cap and finial around a 0.19 m lamp globe at the origin."""
    c = Clay()
    for k in range(8):
        a = tau*k/8
        c.tube([(.212*cos(t)*sin(a), .212*sin(t), .212*cos(t)*cos(a), .009) for t in
                [(-.42+.92*i/8)*pi for i in range(9)]], .009, 5)
    c.lathe([(.0, .31, 1), (.03, .3, 1), (.07, .24, .9), (.15, .2, .8), (.17, .185, .7), (.11, .18, .6)], 20, sharp=50)
    c.ball(0, .335, 0, .022, .035, .022, 1, 5, 8)
    c.lathe([(.125, -.2, .7), (.14, -.19, 1), (.14, -.15, 1), (.1, -.14, .7)], 20, sharp=50)
    c.lathe([(.215+.008*cos(b), .008*sin(b), .9) for b in [tau*i/6 for i in range(7)]], 28, sharp=80)
    c.finish('LanternCage')


def sconce():
    """Shallow ribbed shade for the canal pendants and the villa terrace."""
    c = Clay()
    def ribs(a, r, y):
        g = .5-.5*cos(16*a)
        return -.006*g*smooth(.02, .06, r), 1-.3*g
    c.lathe([(.02, .18, .8), (.035, .17, 1), (.05, .1, .9), (.12, .05, 1), (.22, 0, 1), (.235, -.012, .8), (.21, -.006, .6)],
            32, relief=ribs, sharp=50)
    c.tube([(0, .18, 0), (0, .5, 0)], .01, 5)
    c.finish('Shade')


begin()
cornice()
chimney_cap()
column()
chandelier()
fanlight()
lantern()
sconce()
export('crown_grove.glb')
