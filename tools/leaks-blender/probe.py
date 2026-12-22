import bpy, sys, os
sys.path.insert(0, os.path.expanduser('~/dev/silver-cord-assets/leaks'))
import lib as L
ids = sys.argv[sys.argv.index('--')+1:]
for aid in ids:
    L.clear()
    r = L.model(aid)
    bpy.context.view_layer.update()
    lo, hi = L.bounds()
    print('ASSET', aid, 'three-bbox', [round(v,3) for v in lo], [round(v,3) for v in hi])
    for o in r.children_recursive:
        if o.type == 'MESH':
            a, b = L.bounds([o])
            print('  ', o.name, len(o.data.polygons), [round(v,3) for v in a], [round(v,3) for v in b], [m.name for m in o.data.materials])
