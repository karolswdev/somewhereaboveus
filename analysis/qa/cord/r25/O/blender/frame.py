# Where the car stands in Silver Pools, and at the size it was to whoever sat in the back (docs/story-bible.md, 14).
import bpy
SCALE=1.22;NOSE=1.25   # the leading edge of the bonnet, metres in front of the thing's own origin (five.ts, gallery)
def apply(objs):
    r=bpy.data.objects.new('car',None);bpy.context.scene.collection.objects.link(r);r.scale=(SCALE,)*3;r.location=(0,-NOSE+.62*SCALE,0)
    for o in objs:o.parent=r
    return r
