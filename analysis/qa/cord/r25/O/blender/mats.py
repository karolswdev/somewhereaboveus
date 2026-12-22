import bpy,os
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)];return [((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c]
BASE=dict( # colour, metal, rough
 paint=('#3a6a99',0,.18),chrome=('#d6d8d8',1,.10),plastic=('#202022',0,.50),tyre=('#1b1b1c',0,.82),steel=('#a9adb0',.75,.34),rubber=('#111112',0,.50),
 cloth=('#8d7556',0,.95),vinyl=('#96693a',0,.48),dash=('#4a3327',0,.55),headliner=('#c9c1ae',0,.95),carpet=('#4a3a2c',0,1),
 amber=('#d9650a',0,.10),red=('#8e0a0c',0,.10),clear=('#c9cdcf',.3,.12),lens=('#dfe6ea',0,.04),reflector=('#f4f5f5',1,.14),glass=('#8fa3a6',0,.03),
 lining=('#a89c84',0,.65),headliner2=('#b8aa8a',0,.70),gauge2=('#2a2723',0,.30),plate=('#d8d2c2',0,.45),under=('#0a0a0b',0,.95),mirror=('#dfe4e6',1,.02),gauge=('#ffffff',0,.30),pale=('#d2c8ac',0,.4))
# What one unit of the tiling UVs is, in metres; 1 where they are already laid out.
TILE=dict(reflector=.08,paint=.32,glass=.55,lens=.08,amber=.024,red=.024,clear=.024,cloth=.044,vinyl=.22,dash=.16,headliner=.048,headliner2=.22,lining=.22,carpet=.12,plastic=.16)
NORMAL=dict(reflector=('lens_n',1),paint=('paint_n',.8),glass=('glass_n',1),lens=('lens_n',1),amber=('rib_n',1),red=('rib_n',1),clear=('rib_n',1),cloth=('cloth_n',1),vinyl=('grain_n',.7),dash=('grain_n',1),lining=('grain_n',.6),headliner2=('grain_n',.6),headliner=('head_n',1),carpet=('carpet_n',1),tyre=('tyre_n',1.5))
COLOR=dict(amber=('amber_c','tile'),red=('red_c','tile'),paint=('paint_c','atlas'),glass=('glass_c','tile'),cloth=('cloth_c','tile'),headliner=('head_c','tile'),carpet=('carpet_c','tile'),tyre=('tyre_c','tile'),gauge=('gauge_c','tile'),gauge2=('gauge2_c','tile'),plate=('plate_c','tile'))
MISC={'plastic','cloth','vinyl','dash','headliner','carpet','tyre','steel','under','rubber','lining','headliner2'}
SIZE=dict(paint_ao=1024,misc_ao=1024,paint_r=512)
def materials(here,flags):
    M={};tex=os.path.join(here,'tex');have=lambda n:os.path.exists(f'{tex}/{n}.png')
    og=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree');og.interface.new_socket('Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
    cache={}
    def img(n,data):
        if n not in cache:
            i=bpy.data.images.load(f'{tex}/{n}.png');k=SIZE.get(n);
            if k and 'final' in flags:i.scale(k,k)
            i.colorspace_settings.name='Non-Color' if data else 'sRGB';cache[n]=i
        return cache[n]
    for k,(c,m,r) in BASE.items():
        a=bpy.data.materials.new(k);a.use_nodes=True;t=a.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*lin(c),1);b.inputs['Metallic'].default_value=m;b.inputs['Roughness'].default_value=r
        a.use_backface_culling=True;M[k]=a
        def tx(n,uv,data):
            u=t.nodes.new('ShaderNodeUVMap');u.uv_map=uv;q=t.nodes.new('ShaderNodeTexImage');q.image=img(n,data);t.links.new(u.outputs[0],q.inputs[0]);return q
        if 'plain' not in flags:
            if k in COLOR and have(COLOR[k][0]):
                q=tx(*COLOR[k],False);t.links.new(q.outputs[0],b.inputs['Base Color'])
                if k=='glass':t.links.new(q.outputs[1],b.inputs['Alpha'])
            if k in NORMAL and have(NORMAL[k][0]):
                q=tx(NORMAL[k][0],'tile',True);nm=t.nodes.new('ShaderNodeNormalMap');nm.uv_map='tile';nm.inputs['Strength'].default_value=NORMAL[k][1];t.links.new(q.outputs[0],nm.inputs['Color']);t.links.new(nm.outputs[0],b.inputs['Normal'])
            if k=='paint' and have('paint_r'):
                q=tx('paint_r','tile',True);s=t.nodes.new('ShaderNodeSeparateColor');t.links.new(q.outputs[0],s.inputs[0]);t.links.new(s.outputs[1],b.inputs['Roughness'])
            ao='paint_ao' if k=='paint' else 'misc_ao' if k in MISC else None
            if ao and have(ao):
                q=tx(ao,'atlas',True);g=t.nodes.new('ShaderNodeGroup');g.node_tree=og;s=t.nodes.new('ShaderNodeSeparateColor');t.links.new(q.outputs[0],s.inputs[0]);t.links.new(s.outputs[0],g.inputs[0])
        if k in('glass','lens'):
            if k=='lens' or 'plain' in flags:b.inputs['Alpha'].default_value=.10 if k=='lens' else .22
            a.surface_render_method='BLENDED';a.use_backface_culling=False
    return M
