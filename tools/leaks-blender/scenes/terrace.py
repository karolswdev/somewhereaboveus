# Breakfast (leaks/three.ts terrace): a kitchen table 74 cm square laid for two, a farmhouse chair at
# each side (x=+.53 facing -x; x=-.60,z=+.04 left out and askew), each place: mat, plate, egg in its cup,
# cup and saucer with the spoon. Chair seats are where pull.ts sits the visitor: keep them.
BUDGET = 26000
MAXTEX = 256
TEX = {'kitchen_wood_diff': 512, 'arm': 128, 'rough_linen': 128}

def build(L):
    pi = L.pi
    oak = L.texture('kitchen_wood', tile=.9)
    # The table: a solid top with eased edges, four square legs, four aprons.
    L.box(oak, 0, .727, 0, .74, .026, .74, bevel=.004, name='top')
    for sx in (-1, 1):
        for sz in (-1, 1):
            L.box(oak, sx*.32, .357, sz*.32, .05, .714, .05, bevel=.003, name='leg')
        L.box(oak, 0, .67, sx*.32, .59, .08, .022, bevel=.002, name='apron')
        L.box(oak, sx*.32, .67, 0, .022, .08, .59, bevel=.002, name='apron')
    china = L.plain('china', (.93, .92, .89), rough=.12)
    steel = L.plain('steel', (.8, .8, .8), rough=.25, metal=1)
    shell = L.plain('eggshell', (.80, .62, .45), rough=.55)
    mat = L.texture('rough_linen', tile=.25, tint=(.55, .68, .72))
    chair = L.model('painted_wooden_chair_01')
    tea = L.model('tea_set_01')
    L.keep_only(tea, ['tea_set_01_cup_small_01', 'tea_set_01_saucer_circular_04'])
    for s in (1, -1):
        ch = chair if s > 0 else L.copy(chair)
        L.place(ch, s*(.48 if s > 0 else .55), 0, 0 if s > 0 else .04, yaw=-s*pi/2 + (0 if s > 0 else .14), s=.94)
        # A place, in the frame of the chair that faces it: -z is toward the middle of the table.
        yaw = -s*pi/2
        import math
        def at(x, z):
            c, n = math.cos(yaw), math.sin(yaw)
            return x*c + z*n, -x*n + z*c
        px, pz = at(0, -.2)
        L.box(mat, px, .7415, pz, .4, .003, .29, yaw=yaw, name='placemat')
        px, pz = at(-.02, -.215)
        L.lathe(china, px, .743, pz, [[0, 0], [.066, 0], [.108, .013], [.11, .018], [.104, .017], [.066, .006], [0, .006]], n=40, name='plate')
        px, pz = at(-.15, -.09)
        L.lathe(china, px, .743, pz, [[0, 0], [.021, 0], [.021, .004], [.009, .012], [.009, .02], [.023, .034], [.025, .05], [.022, .05], [.019, .037], [0, .031]], n=28, name='eggcup')
        egg = L.lathe(shell, px, .743+.03, pz, [[0, 0], [.012, .003], [.019, .012], [.021, .024], [.019, .037], [.013, .048], [0, .053]], n=24, name='egg')
        # Cup and saucer from the tea set, the spoon on the saucer.
        ts = tea if s > 0 else L.copy(tea)
        # cup centred over (0.154, 0.049) in the set's own frame; saucer at (0.153, -0.188): move each to the place.
        cx, cz = at(.14, -.1)
        for o in ts.children_recursive:
            if o.type != 'MESH':
                continue
            a, b = L.bounds([o])
            mx, mz = (a.x+b.x)/2, (a.z+b.z)/2
            o.location.x += cx - mx
            o.location.y -= cz - mz  # three z -> -blender y
            if 'cup' in o.name and s > 0:
                o.location.z += .012
        ts.location.z = .741
        sx, sz = at(.145, -.153)
        L.box(steel, sx, .758, sz, .085, .003, .007, yaw=yaw+.2, name='spoon')
