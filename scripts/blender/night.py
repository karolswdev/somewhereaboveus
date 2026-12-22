"""Blender -b --factory-startup --python-exit-code 1 --python scripts/blender/night.py"""
from pathlib import Path
import sys
from math import sin, cos, pi, radians
import bpy
from mathutils import Euler, Vector
sys.path.insert(0, str(Path(__file__).parent))
import vestments as tailor
from vestments import scene, fade, bell

base = Path(__file__).resolve().parents[2]
exports = []
scene.frame_end = 144
scene.tool_settings.use_keyframe_insert_auto = False
for frame, label in [(1,'Rest'),(28,'Listen'),(56,'Offer'),(82,'Follow'),(114,'Bow'),(144,'Rest')]:
    scene.timeline_markers.new(label,frame=frame)

def link(name, data):
    ob = bpy.data.objects.new(name, data)
    scene.collection.objects.link(ob)
    return ob

def dress(name, small):
    # Draft the mantle, then sew separate belled sleeves, turned cuffs and
    # a fluted shoulder cape with a rolled edge onto the same cloth mesh.
    tailor.robe(name+' cloth', .5 if small else 2.1, .14 if small else .52)
    ob, dye = tailor.garments[-1]
    mesh = ob.data
    verts, faces = [v.co.copy() for v in mesh.vertices], [p.vertices[:] for p in mesh.polygons]
    if small:
        for v in verts:
            v.x *= 1+.17*fade(v.z,1.36,1.55)
    sleeves = {}
    def sew(rows, count, shape, sleeve=0):
        for i,row in enumerate(rows):
            k = len(verts)
            for j in range(count):
                x,y,z,d = shape(row,j*2*pi/count)
                if sleeve:
                    sleeves[len(verts)] = (sleeve,row[0])
                verts.append(Vector((x,y,z)))
                dye.append(d)
                if i:
                    a,b = k+j,k+(j+1)%count
                    faces.append((a-count,b-count,b,a))
    def collar(row,a):
        t, lip, shade = row
        wave = sin(14*a+.56*t)
        r = .158 + t*(.247 if small else .219) + lip + .012*t*wave
        # Clear the bulk of the folded yoke underneath the capelet.
        r += (.048 if small else .074)*bell((t-.34)/.305)
        drop = (.26 if small else .37)+.067*cos(2*a+.4)+.035*cos(7*a)
        return -r*sin(a),.009-r*.79*cos(a),1.451-t*drop+.013*sin(3*a),shade
    sew([(0,0,.4),(.16,.025,.78),(.33,.031,1),(.48,.021,.84),(.7,.018,.95),
         (.87,.016,.79),(.95,.021,.66),(.975,.023,1),(1,.017,1),(1,.004,.5),(.92,-.008,.19)],64,collar)
    for sign in (-1,1):
        def sleeve(row,a):
            t,r,d = row
            r *= (.90 if small else .94)*(1+.098*cos(a*7+t))
            return (sign*(.234+.11*t-.041*t*t)+r*sin(a),
                    -.031-.13*t+r*cos(a),1.307-.5*t-.041*t*cos(a),d)
        sew([(0,.027,.41),(.14,.091,.75),(.34,.096,.93),(.58,.095,.85),(.82,.119,1),
             (.94,.131,.69),(.96,.135,1),(1,.137,1),(1,.122,.37),(.91,.108,.04),
             (.76,.075,0),(.71,.001,0)],28,sleeve,sign)
    mesh.clear_geometry()
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    tailor.bake(ob,dye)
    return ob, sleeves

def rig(name, small):
    cloth, sleeves = dress(name,small)
    skeleton = bpy.data.armatures.new(name)
    actor = link(name+' rig',skeleton)
    actor.show_in_front = True
    skeleton.display_type = 'BBONE'
    bpy.context.view_layer.objects.active = actor
    bpy.ops.object.mode_set(mode='EDIT')
    def joint(label, head, tail, parent=None):
        b = skeleton.edit_bones.new(label)
        b.head,b.tail = head,tail
        if parent:
            b.parent = skeleton.edit_bones[parent]
        b.bbone_x = b.bbone_z = .023
    joint('Root',(0,0,.06),(0,0,.73))
    joint('Spine',(0,0,.73),(0,0,1.29),'Root')
    joint('Hood',(0,0,1.385),(0,-.01,1.783),'Spine')
    for s, side in [(-1,'.R'),(1,'.L')]:
        elbow = (.295*s,-.09,1.055)
        joint('Shoulder'+side,(.214*s,0,1.31),elbow,'Spine')
        joint('Cuff'+side,elbow,(.304*s,-.16,.81),'Shoulder'+side)
        joint('Drape'+side,(.301*s,-.133,.94),(.304*s,-.16,.81),'Cuff'+side)
    joint('Ticket',(.304,-.16,.81),(.304,-.16,.77),'Cuff.L')
    bpy.ops.object.mode_set(mode='OBJECT')
    groups = {b.name:cloth.vertex_groups.new(name=b.name) for b in skeleton.bones}
    for v in cloth.data.vertices:
        x,y,h = v.co
        torso = 1 if v.index in sleeves else fade(h,.19,1.05)
        head = fade(h,1.322,1.493)
        sign,t = sleeves.get(v.index,(1 if x>0 else -1,0))
        side = '.L' if sign>0 else '.R'
        arm = fade(t,0,.2) if v.index in sleeves else .32*fade(abs(x),.15,.42)*bell((h-1.08)/.235)
        wrist = fade(t,.35,.67)
        drape = fade(t,.66,.97)*(.41+.53*fade(y,-.29,-.06))
        weights = {'Root':1-torso, 'Spine':torso*(1-head)*(1-arm),'Hood':torso*head,
                   'Shoulder'+side:torso*(1-head)*arm*(1-wrist),'Cuff'+side:arm*wrist*(1-drape),
                   'Drape'+side:arm*wrist*drape}
        for key,value in weights.items():
            if value>0:
                groups[key].add([v.index],value,'REPLACE')
    cloth.parent = actor
    deform = cloth.modifiers.new('Under the cloth','ARMATURE')
    deform.object = actor
    deform.use_deform_preserve_volume = True
    # Angles in the character's rest frame. Positive pitch drops the chin.
    from performance import take
    poses = take(small)
    for f,settings in sorted(poses.items()):
        for b in actor.pose.bones:
            if b.name.startswith('Drape'):
                continue
            q = b.bone.matrix_local.to_quaternion()
            rot = Euler(tuple(map(radians,settings.get(b.name,(0,0,0))))).to_quaternion()
            b.rotation_quaternion = q.inverted() @ rot @ q
            b.keyframe_insert(data_path='rotation_quaternion',frame=f,group=b.name)
    # A heavy lining lags behind the lifted forearm. Solve the two
    # hems separately so neither the hook nor the elbow inherits the drag.
    for side in ['.L','.R']:
        drape=actor.pose.bones['Drape'+side]
        basis=drape.bone.matrix_local.to_quaternion()
        drag=velocity=last_pitch=0
        for f in range(1,145):
            scene.frame_set(f)
            arm=actor.pose.bones['Cuff'+side]
            pitch=(arm.matrix.to_quaternion() @ arm.bone.matrix_local.to_quaternion().inverted()).to_euler().x
            speed=pitch-last_pitch
            last_pitch=pitch
            velocity += .155*(-.105*pitch-drag) - .55*velocity - .22*speed
            drag += velocity
            drape.rotation_quaternion=basis.inverted() @ Euler((drag,0,0)).to_quaternion() @ basis
            drape.keyframe_insert(data_path='rotation_quaternion',frame=f,group=drape.name)
    scene.frame_set(1)
    cloth.name=name
    exports.extend([actor, cloth])

rig('Listener',True)
rig('Mantle',False)

# Instrument drawings use x right, y up and z out toward the listener.
# Batch by finish and rotating shaft, leaving the shaft axes at local zero.
from collections import defaultdict
pieces = defaultdict(list)

def finish(label, x,y,z,bevel):
    ob = bpy.context.object
    ob.location = (x,-z,y)
    if bevel:
        m = ob.modifiers.new('Rolled edge','BEVEL')
        m.width,m.segments = bevel,3 if bevel >= .008 else 1
        m.harden_normals = True
        bpy.ops.object.modifier_apply(modifier=m.name)
    pieces[label].append(ob)
    return ob

def box(label,x,y,z,w,h,d,r=0,a=0):
    bpy.ops.mesh.primitive_cube_add(size=1)
    ob = bpy.context.object
    ob.scale = (w,d,h)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    finish(label,x,y,z,r).rotation_euler.y = -a

def disc(label,x,y,z,r,d,b=0,n=40):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d,rotation=(pi/2,0,0))
    finish(label,x,y,z,b)

def plate(label,paths,depth,z,edge):
    # Closed, opposite-winding paths make real apertures through the plate.
    cv = bpy.data.curves.new(label,'CURVE')
    cv.dimensions='2D'
    cv.fill_mode='BOTH'
    cv.extrude=depth/2
    cv.bevel_depth=edge
    cv.bevel_resolution=1
    for path in paths:
        s=cv.splines.new('POLY')
        s.points.add(len(path)-1)
        for p,(x,y) in zip(s.points,path):
            p.co=(x,y,0,1)
        s.use_cyclic_u=True
    ob=link(label+' plate',cv)
    ob.rotation_euler.x=pi/2
    ob.location.y=-z
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    pieces[label].append(ob)

circle = lambda r:[(r*cos(j*pi/40),r*sin(j*pi/40)) for j in range(80)]
box('Wood',0,0,0,.796,.478,.181,.019)
box('Black',0,0,.079,.752,.466,.044,.014)
box('Enamel',0,0,.095,.738,.452,.024,.01)
box('Black',0,-.165,.108,.721,.107,.013,.005)
for side in [-1,1]:
    box('Gilt',side*.378,0,.092,.008,.445,.012,.003)
    x=side*.183
    disc('Black',x,.054,.11,.153,.008,.002,72)
    disc('Gilt',x,.054,.116,.147,.009,.002,72)
    disc('Black',x,.054,.122,.142,.007,0,72)
    disc('Oxide',x,.054,.135,.123 if side<0 else .088,.023,0,64)
    for y in [-.203,.202]:
        disc('Chrome',side*.348,y,.116,.006,.007,0,12)
        box('Black',side*.348,y,.12,.008,.0017,.001,0,side*.73)
    for y in [-.168,-.078]:
        x=side*(.292 if y<-.1 else .043)
        disc('Chrome',x,y,.127,.039 if y<-.1 else .023,.039,.003)
        disc('Black',x,y,.15,.032 if y<-.1 else .016,.017,.002)
        box('Enamel',x,y+.01,.159,.003,.014,.002)
    box('Chrome',side*.119,-.163,.117,.103,.071,.016,.005)
    box('Backlight',side*.119,-.163,.128,.09,.055,.009,.004)
    for j in range(-5,6):
        a=j*.152
        box('Black',side*.119-.047*sin(a),-.19+.047*cos(a),.133,.0017,.009 if j%2 else .006,.002,0,a)
    # From tangent to capstan, behind the head cover.
    dx=.046 if side<0 else .092
    box('Oxide',side*(.14-dx/2),-.074+dx/4,.136,.112,.003,.013,0,side*.39)
    box('Gilt',side*.219,-.164,.132,.033,.065,.037,.005)
    box('Enamel',side*.219,-.159,.155,.029,.048,.028,.004)
for j in range(9):
    box('Black',0,.199-j*.01,.109,.068-.003*j,.004,.004,.001)
box('Black',0,-.056,.135,.051,.056,.049,.006)
box('Gilt',0,-.056,.16,.041,.046,.006,.002)
disc('Ruby',0,-.16,.121,.023,.02,.004)
box('Needle',0,.024,0,.0027,.051,.002)
disc('Needle',0,0,0,.005,.003,0,12)
holes=[]
for i in range(3):
    a=2*pi*i/3
    path=[]
    for j in range(40):
        b=2*pi*j/40
        th=a+.71*cos(b)
        r=.086+.031*sin(b)
        path.append((r*cos(th),r*sin(th)))
    holes.append(path)
plate('Spool',[circle(.139),*holes],.003,0,.0016)
plate('Lip',[circle(.138),circle(.131)[::-1]],.001,.0035,.0006)
disc('Core',0,0,.006,.039,.009,.002)
disc('Lip',0,0,.013,.024,.01,.002)
for j in range(3):
    a=2*pi*j/3
    box('Core',.012*cos(a),.012*sin(a),.019,.015,.004,.003,0,a)

# Each station's six-light meter has a rolled valance, cornice and
# brass fanlights. The six panes are lit independently by the game.
box('Case',0,.142,0,1.08,.28,.286,.034)
box('Rim',0,.277,0,1.119,.038,.315,.014)
box('Rim',0,.025,0,1.097,.037,.31,.012)
for j in range(6):
    x=(j-2.5)*.165
    box('Rim',x,.137,.134,.141,.184,.023,.009)
    box('Rim',x,.17,.156,.13,.009,.011,.002)
    box('Rim',x,.108,.156,.008,.13,.011,.002)
    for s in (-1,1):
        box('Rim',x+s*.023,.194,.156,.006,.067,.009,.001,s*.79)
        disc('Rim',x+s*.075,.235,.141,.006,.01,0,10)
for j in range(25):
    box('Vent',.038*(j-12),.296,-.019,.014,.004,.129,.001)
# The two listeners have the same pair of collapsible monitoring phones.
# Build at the child's rest coordinates. Bind the joined shells and yokes
# rigidly to Hood so that the grille stays circular through a turn.
def bow(label,points,r):
    curve=bpy.data.curves.new('Spring','CURVE')
    curve.dimensions='3D'
    curve.bevel_depth=r
    curve.bevel_resolution=1
    curve.use_fill_caps=True
    line=curve.splines.new('POLY')
    line.points.add(len(points)-1)
    for p,(x,h,z) in zip(line.points,points):
        p.co=(x,-z,h,1)
    ob=link('Wire',curve)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    bpy.ops.object.convert(target='MESH')
    pieces[label].append(ob)

for side in [-1,1]:
    def ear(label,x,r,d,bevel,h=1.626,z=.036,n=32):
        bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d,rotation=(0,pi/2,0))
        finish('Monitor '+label,side*x,h,z,bevel)
    ear('felt',.171,.108,.059,.013)
    ear('brass',.204,.107,.016,.004)
    ear('shell',.222,.096,.033,.007)
    ear('brass',.241,.077,.009,.002)
    ear('felt',.246,.065,.008,.001)
    # The perforated back is a reduced copy of the reel on the counter.
    for j in range(3):
        a=j*2*pi/3
        ear('brass',.251,.021,.005,0,1.626+.038*cos(a),.036+.038*sin(a),14)
    ear('ruby',.255,.012,.007,.002,n=14)
    box('Monitor brass',side*.196,1.749,.036,.023,.099,.034,.004)
    box('Monitor shell',side*.196,1.793,.036,.031,.023,.061,.005)
    for z in [-.062,.134]:
        ear('brass',.217,.013,.028,.002,z=z,n=12)
    bow('Monitor brass',[(side*.215,1.626+.122*sin(pi*j/22),.036+.111*cos(pi*j/22)) for j in range(23)],.006)
for z in [.015,.057]:
    bow('Monitor brass',[(.197*cos(pi*j/36),1.777+.117*sin(pi*j/36),z) for j in range(37)],.005)
for z in [.021,.036,.051]:
    bow('Monitor felt',[(.169*cos(pi*j/36),1.734+.132*sin(pi*j/36),z) for j in range(37)],.012)

for label,parts in pieces.items():
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    if len(parts)>1:
        bpy.ops.object.join()
    ob=parts[0]
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    ob.name=label
    exports.append(ob)
bpy.ops.object.select_all(action='DESELECT')
for ob in exports:
    ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(base/'public/models/night.glb'), export_format='GLB',
    use_selection=True, export_materials='NONE',export_vertex_color='ACTIVE',
    export_active_vertex_color_when_no_material=True,export_morph=True,export_morph_normal=False,
    export_texcoords=False, export_skins=True, export_animations=True,
    export_animation_mode='SCENE',export_frame_range=True,export_force_sampling=True)

# Keep the source scene editable with the two live armatures and preview
# the transport on the same timeline. The game drives it from the audio.
for ob in exports:
    if ob.type=='ARMATURE':
        small=ob.name.startswith('Listener')
        ob.location.x = -.99 if small else .99
        ob.scale = (.81,.73,.73) if small else (1,1,1)
        continue
    if ob.name.startswith('Monitor '):
        ob.parent=bpy.data.objects['Listener rig']
        bind=ob.modifiers.new('Fitted to hood','ARMATURE')
        bind.object=ob.parent
        ob.vertex_groups.new(name='Hood').add(list(range(len(ob.data.vertices))),1,'REPLACE')
        continue
    if ob.name in ('Listener','Mantle'):
        continue
    if ob.name in ('Needle','Spool','Core','Lip'):
        needle=ob.name=='Needle'
        for side in (-1,1):
            part=ob.copy()
            scene.collection.objects.link(part)
            part.location=(side*(.119 if needle else .183),-.136 if needle else -.151,.96+(-.19 if needle else .054))
            for f in range(1,145,3):
                part.rotation_euler.y=(.43*sin(f*.42+side) if needle else f*(.04 if side<0 else .056))
                part.keyframe_insert(data_path='rotation_euler',frame=f)
        bpy.data.objects.remove(ob,do_unlink=True)
    else:
        ob.location.z=.425 if ob.name in ('Vent','Rim','Case') else .96
# Editable lighting study. Game embroidery and film are applied by the
# renderer, so the native scene keeps the garment's construction visible.
palette={
    'Monitor felt':(.015,.006,.02),'Monitor shell':(.072,.048,.125),
    'Monitor ruby':(.93,.04,.015),'Monitor brass':(.84,.47,.13),
    'Listener':(.115,.19,.54), 'Mantle':(.23,.042,.098),
    'Wood':(.23,.053,.027), 'Black':(.013,.009,.019), 'Oxide':(.095,.023,.011),
    'Chrome':(.65,.59,.46), 'Enamel':(.64,.56,.395), 'Backlight':(1,.62,.23),
    'Ruby':(1,.033,.004), 'Needle':(.015,.006,.003),
    'Core':(.031,.017,.024), 'Spool':(.58,.51,.4),
    'Case':(.029,.023,.051), 'Vent':(.005,.007,.012)
}
for ob in list(scene.objects):
    if ob.type!='MESH' or any(m is not None for m in ob.data.materials):
        continue
    ob.data.materials.clear()
    part=ob.name.split('.')[0]
    m=bpy.data.materials.new(part)
    m.diffuse_color=(*palette.get(part,(.94,.52,.14)),1)
    if m.node_tree is None:
        m.use_nodes=True
    nodes=m.node_tree.nodes
    bsdf=nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=m.diffuse_color
    if part in ('Rim','Spool','Lip','Chrome','Gilt'):
        bsdf.inputs['Metallic'].default_value=.59
        bsdf.inputs['Roughness'].default_value=.34
    if part in ('Listener','Mantle','Backlight','Ruby'):
        if part in ('Listener','Mantle'):
            color=nodes.new('ShaderNodeVertexColor')
            color.layer_name='Crease'
            color.location=(-660,250)
            dye=nodes.new('ShaderNodeMixRGB')
            dye.blend_type='MULTIPLY'
            dye.inputs[0].default_value=1
            dye.inputs[1].default_value=m.diffuse_color
            dye.location=(-390,260)
            m.node_tree.links.new(color.outputs[0],dye.inputs[2])
            m.node_tree.links.new(dye.outputs[0],bsdf.inputs['Base Color'])
            bsdf.inputs['Roughness'].default_value=.79
        else:
            bsdf.inputs['Emission Color'].default_value=m.diffuse_color
            bsdf.inputs['Emission Strength'].default_value=1.6
    ob.data.materials.append(m)
centre=Vector((0,0,.91))
def aim(ob,at):
    ob.location=at
    ob.rotation_euler=(centre-ob.location).to_track_quat('-Z','Y').to_euler()
for label,pos,rgb,power in [
    ('Shop window',(-2,-3,3),(1,.77,.52),155),
    ('Skylight',(2,-1,2),(.46,.61,1),66),
    ('Gallery',(0,1.5,2.4),(.85,.66,1),154)]:
    lamp=bpy.data.lights.new(label,'AREA')
    lamp.energy=power
    lamp.color=rgb
    lamp.size=2.2
    aim(link(label,lamp),pos)
scene.world=bpy.data.worlds.new('After closing')
if scene.world.node_tree is None:
    scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.013,.009,.032,1)
scene.camera=link('Wardrobe camera',bpy.data.cameras.new('Fittings'))
aim(scene.camera,(.43,-6,1.57))
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=3.47
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.render.resolution_x=1024
scene.render.resolution_y=664
scene.render.resolution_percentage=100
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.region_3d.view_location=centre
            view.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
            view.region_3d.view_distance=3.1
            view.shading.color_type='MATERIAL'
            view.overlay.show_relationship_lines=False
scene.frame_set(56)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=bpy.data.objects['Listener rig']
bpy.context.object.select_set(True)
qa=base/'analysis/qa/story'
qa.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(qa/'night-shift.blend'),compress=True)
