# Surfaces: each is a small procedural (texture, tone, wear on the edges, dirt in the corners, grain), baked in finish().
import bpy,os,math,sys
import numpy as np
from mk import *
SURF={};BASE={}
def lin(h):
    if not isinstance(h,str):return tuple(h)
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)];return tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in c)
_img={}
def image(name,data=False):
    if name not in _img:
        im=bpy.data.images.load(os.path.join(TEX,name));im.colorspace_settings.name='Non-Color' if data else 'sRGB'
        a=np.empty(im.size[0]*im.size[1]*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(-1,4)[::97,:3]
        if not data:a=np.where(a>.04045,((a+.055)/1.055)**2.4,a/12.92)
        _img[name]=(im,a.mean(0))
    return _img[name]
class S:
    """Socket arithmetic on a node tree."""
    def __init__(s,nt):s.nt=nt;s.geo=nt.nodes.new('ShaderNodeNewGeometry');s._uv={}
    def n(s,t,**k):
        x=s.nt.nodes.new('ShaderNode'+t)
        for a,b in k.items():setattr(x,a,b)
        return x
    def link(s,a,b):
        if isinstance(a,bpy.types.NodeSocket):s.nt.links.new(a,b)
        elif isinstance(a,(tuple,list)) and b.type=='RGBA':b.default_value=(*a[:3],1)
        else:b.default_value=a
    def m(s,op,a,b=0.,c=None,clamp=False):
        x=s.n('Math',operation=op,use_clamp=clamp);s.link(a,x.inputs[0]);s.link(b,x.inputs[1])
        if c is not None:s.link(c,x.inputs[2])
        return x.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        x=s.n('Mix',data_type='RGBA',blend_type=mode,clamp_result=False);s.link(f,x.inputs[0]);s.link(a,x.inputs[6]);s.link(b,x.inputs[7]);return x.outputs[2]
    def lerp(s,f,a,b):
        x=s.n('Mix',data_type='FLOAT');s.link(f,x.inputs[0]);s.link(a,x.inputs[2]);s.link(b,x.inputs[3]);return x.outputs[0]
    def ramp(s,v,a,b,lo=0.,hi=1.):
        x=s.n('MapRange',interpolation_type='SMOOTHSTEP');s.link(v,x.inputs[0]);s.link(a,x.inputs[1]);s.link(b,x.inputs[2]);s.link(lo,x.inputs[3]);s.link(hi,x.inputs[4]);return x.outputs[0]
    def scale(s,c,k):
        x=s.n('VectorMath',operation='SCALE');s.link(c,x.inputs[0]);s.link(k,x.inputs[3]);return x.outputs[0]
    def pos(s,sc=(1,1,1)):
        x=s.n('VectorMath',operation='MULTIPLY');s.link(s.geo.outputs['Position'],x.inputs[0]);x.inputs[1].default_value=sc;return x.outputs[0]
    def uv(s,sc=(1,1),rot=0,off=(0,0)):
        u=s.n('UVMap');u.uv_map='tile';x=s.n('Mapping');s.link(u.outputs[0],x.inputs[0]);x.inputs[3].default_value=(sc[0],sc[1],1);x.inputs[2].default_value=(0,0,rot);x.inputs[1].default_value=(*off,0);return x.outputs[0]
    def noise(s,sc,at=None,detail=4,rough=.55,stretch=(1,1,1),dist=0):
        x=s.n('TexNoise');s.link(at if at is not None else s.pos(stretch),x.inputs['Vector']);x.inputs['Scale'].default_value=sc;x.inputs['Detail'].default_value=detail;x.inputs['Roughness'].default_value=rough;x.inputs['Distortion'].default_value=dist;return x.outputs[0]
    def tex(s,name,at,data=False):
        x=s.n('TexImage');x.image=image(name,data)[0];s.link(at,x.inputs[0]);return x.outputs[0]
    def edge(s,r,samples=8):
        """1 on a worn arris, 0 on a flat. Convex and concave alike: the corners are taken away by near()."""
        b=s.n('Bevel',samples=samples);b.inputs[0].default_value=r;d=s.n('VectorMath',operation='DOT_PRODUCT');s.link(b.outputs[0],d.inputs[0]);s.link(s.geo.outputs['True Normal'],d.inputs[1]);return s.m('SUBTRACT',1,d.outputs['Value'])
    def near(s,dist,samples=8,inside=False):
        a=s.n('AmbientOcclusion',samples=samples,inside=inside,only_local=False);a.inputs['Distance'].default_value=dist;return s.m('SUBTRACT',1,a.outputs['AO'])
def surface(name,base,tex=None,size=1.8,turn=False,keep=.6,k=1.,rough=.5,rtex=.5,metal=0.,nor=1.,mottle=.10,mscale=5.,edge=None,dirt=None,bump=None,fleck=None,brushed=0,hook=None,dust=None,scratch=None,grain=None,chips=None):
    """base: colour the texture's mean is brought to. edge: (colour, amount 0..1, radius, roughness, metal). dirt: (colour, amount, distance).
    bump: [(noise scale, depth in metres, stretch)]. hook(s, d): last word; d has col, rough, metal, height, normal."""
    def build(nt):
        s=S(nt);d={'col':lin(base),'rough':rough,'metal':metal,'height':None,'normal':None};uv=None
        if tex:
            uv=s.uv((1/size,1/size),pi/2 if turn else 0);im,mean=image(f'{tex}_diff.jpg');c=s.tex(f'{tex}_diff.jpg',uv);r=s.n('VectorMath',operation='DIVIDE');s.link(c,r.inputs[0]);r.inputs[1].default_value=mean;r=r.outputs[0]
            bw=s.n('RGBToBW');s.link(r,bw.inputs[0]);g=bw.outputs[0];r=s.mix(keep,s.n('CombineXYZ').outputs[0],r) if False else r
            gg=s.n('CombineXYZ');[s.link(g,gg.inputs[i]) for i in range(3)];r=s.mix(keep,gg.outputs[0],r)
            if k!=1:
                p=s.n('VectorMath',operation='POWER') if False else s.n('Gamma');s.link(r,p.inputs[0]);p.inputs[1].default_value=k;r=p.outputs[0]
            d['col']=s.mix(1,r,lin(base),'MULTIPLY')
            a=image(f'{tex}_arm.jpg',True)[1][1];sp=s.n('SeparateColor');s.link(s.tex(f'{tex}_arm.jpg',uv,True),sp.inputs[0]);d['rough']=s.m('ADD',rough,s.m('MULTIPLY',s.m('SUBTRACT',sp.outputs[1],float(a)),rtex),clamp=True)
            if nor:q=s.n('NormalMap',uv_map='tile');s.link(s.tex(f'{tex}_nor.jpg',uv,True),q.inputs[1]);q.inputs[0].default_value=nor;d['normal']=q.outputs[0]
        if mottle:
            w=s.ramp(s.noise(mscale,detail=5),.25,.75,1-mottle,1+mottle);d['col']=s.scale(d['col'],w);d['rough']=s.m('ADD',d['rough'],s.ramp(s.noise(mscale*2.3,detail=5),.3,.7,-mottle*.7,mottle*.7),clamp=True)
        if grain:                        # (colour, amount): open pores along the wood, short and dark, thicker in bands
            q=s.noise(1.,at=s.uv((26,620)),detail=3,rough=.6);b_=s.noise(1.,at=s.uv((2.2,38)),detail=4,rough=.6);f=s.m('MULTIPLY',s.ramp(q,.50,.66),s.ramp(b_,.34,.66,.25,1));f=s.m('MULTIPLY',f,grain[1]);d['col']=s.mix(f,d['col'],lin(grain[0]));d['rough']=s.m('ADD',d['rough'],s.m('MULTIPLY',f,.16));d['col']=s.scale(d['col'],s.ramp(b_,.25,.75,.84,1.14));d['height']=s.m('MULTIPLY',f,-.00022)
        if brushed:
            h=s.noise(1.,at=s.uv((30,2200)),detail=2);d['rough']=s.m('ADD',d['rough'],s.ramp(h,.3,.7,-brushed,brushed),clamp=True);d['col']=s.scale(d['col'],s.ramp(h,.3,.7,1-brushed*.5,1+brushed*.5))
        if dirt:
            f=s.m('MULTIPLY',s.ramp(s.near(dirt[2]),.12,.75),s.ramp(s.noise(38,detail=5),.25,.6,.45,1));f=s.m('MULTIPLY',f,dirt[1]);d['col']=s.mix(f,d['col'],lin(dirt[0]));d['rough']=s.lerp(f,d['rough'],.85)
        if edge:
            co,am,er,ro,me=edge;e=s.edge(er);nz=s.noise(55,detail=6,rough=.65);f=s.ramp(s.m('ADD',s.m('MULTIPLY',e,2.4),s.m('MULTIPLY',s.m('SUBTRACT',nz,.5),2.2)),1.05-am*.95,1.25-am*.95);f=s.m('MULTIPLY',f,s.ramp(e,.015,.06));d['wear']=f
            d['col']=s.mix(f,d['col'],s.scale(lin(co),s.ramp(nz,.3,.7,.75,1.2)));d['rough']=s.lerp(f,d['rough'],ro);d['metal']=s.lerp(f,d['metal'],me)
        if chips:                        # (colour, amount, reach): paint gone in flakes along an arris, with a dark lip
            e=s.edge(chips[2],16);nz=s.noise(34,detail=9,rough=.72);v=s.m('ADD',s.m('MULTIPLY',s.ramp(e,.004,.16),.42*chips[1]),nz);on=s.ramp(e,.004,.05,.0,1);f=s.m('MULTIPLY',s.ramp(v,.665,.68),on);lip=s.m('MULTIPLY',s.ramp(v,.648,.665),on);d['col']=s.mix(s.m('MULTIPLY',lip,.6),d['col'],lin('#4b3a2c'));d['col']=s.mix(f,d['col'],s.scale(lin(chips[0]),s.ramp(nz,.4,.8,.7,1.2)));d['rough']=s.lerp(f,d['rough'],.8);h=s.m('MULTIPLY',lip,-.00035);d['height']=h if d['height'] is None else s.m('ADD',d['height'],h)
        if fleck:                       # (colour, scale, density 0..1)
            z=s.n('TexVoronoi',feature='F1');s.link(s.pos(),z.inputs[0]);z.inputs['Scale'].default_value=fleck[1];c=s.n('SeparateColor');s.link(z.outputs['Color'],c.inputs[0]);f=s.m('MULTIPLY',s.ramp(z.outputs['Distance'],.18,.30,1,0),s.m('LESS_THAN',c.outputs[0],fleck[2]));f=s.m('MULTIPLY',f,s.m('MULTIPLY',s.ramp(c.outputs[1],0,1,.25,1),fleck[3] if len(fleck)>3 else 1.));d['col']=s.mix(f,d['col'],lin(fleck[0]))
        if scratch:                      # (colour, amount): fine lines every way, as a hand and a sleeve leave them
            for j,(rx,ry,rz,am_) in enumerate(((.3,.2,.5,1.),(1.1,.4,2.0,.8),(.5,1.3,-.7,.8),(.1,-.3,1.2,.7))):
                r_=s.n('VectorRotate',rotation_type='EULER_XYZ');s.link(s.geo.outputs['Position'],r_.inputs[0]);r_.inputs['Rotation'].default_value=(rx,ry,rz);v_=s.n('VectorMath',operation='MULTIPLY');s.link(r_.outputs[0],v_.inputs[0]);v_.inputs[1].default_value=(7,330,330)
                q=s.noise(1.,at=v_.outputs[0],detail=1,rough=.4);f=s.m('MULTIPLY',s.ramp(q,.755,.80),s.ramp(s.noise(6+j,detail=3),.50,.64));f=s.m('MULTIPLY',f,scratch[1]*am_);d['col']=s.mix(f,d['col'],lin(scratch[0]));d['rough']=s.m('ADD',d['rough'],s.m('MULTIPLY',f,.12))
        if dust:                         # (colour, amount): it settles on what looks up
            z=s.n('SeparateXYZ');s.link(s.geo.outputs['Normal'],z.inputs[0]);f=s.m('MULTIPLY',s.ramp(z.outputs[2],.35,.95),s.ramp(s.noise(18,detail=7,rough=.7),.30,.70,.35,1));f=s.m('MULTIPLY',f,dust[1]);d['col']=s.mix(f,d['col'],lin(dust[0]));d['rough']=s.lerp(f,d['rough'],.85)
        hs=[]
        for b in bump or []:
            hs.append(s.m('MULTIPLY',s.noise(b[0],detail=4,stretch=b[2] if len(b)>2 else (1,1,1)),b[1]))
        if edge and edge[1]>0 and len(edge)>4 and not edge[4]:hs.append(s.m('MULTIPLY',d['wear'],-.0002))
        for x in hs:d['height']=x if d['height'] is None else s.m('ADD',d['height'],x)
        if hook:hook(s,d)
        if d['height'] is not None:
            b=s.n('Bump');b.inputs['Strength'].default_value=1;b.inputs['Distance'].default_value=1;s.link(d['height'],b.inputs['Height'])
            if d['normal']:s.link(d['normal'],b.inputs['Normal'])
            d['normal']=b.outputs[0]
        return s,d
    SURF[name]=build;BASE[name]=(lin(base),rough,metal);return name
def make(name):
    if 'geo' in sys.argv:
        m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];c,ro,me=BASE[name];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=ro;b.inputs['Metallic'].default_value=me;return m,None,None
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();s,d=SURF[name](nt);out=nt.nodes.new('ShaderNodeOutputMaterial');em=nt.nodes.new('ShaderNodeEmission');pb=nt.nodes.new('ShaderNodeBsdfPrincipled')
    if d['normal']:nt.links.new(d['normal'],pb.inputs['Normal'])
    t=nt.nodes.new('ShaderNodeTexImage');t.name='BAKE'
    def show(what):
        if what in('nor','ao'):nt.links.new(pb.outputs[0],out.inputs[0]);return
        for l in list(em.inputs[0].links):nt.links.remove(l)
        s.link(d[what] if not isinstance(d[what],float) and not isinstance(d[what],int) else (d[what],)*3,em.inputs[0]);nt.links.new(em.outputs[0],out.inputs[0])
    return m,show,t
def gpu():
    import subprocess;open(os.path.join(here,'..','work','borrowed'),'w').close()
    if subprocess.run([os.path.expanduser('~/.local/bin/qwen4'),'pause'],stdout=subprocess.DEVNULL).returncode:raise SystemExit('the GPU could not be borrowed')
    s=bpy.context.scene;s.render.engine='CYCLES';p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices()
    for d in p.devices:d.use=d.type=='OPTIX'
    s.cycles.device='GPU'
    if not any(d.use for d in p.devices):raise SystemExit('no GPU: refusing to bake on the CPU')
def grouped(name='glTF Material Output'):
    g=bpy.data.node_groups.get(name) or bpy.data.node_groups.new(name,'ShaderNodeTree')
    if not len(g.interface.items_tree):g.interface.new_socket('Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
    return g
toB=lambda v:np.c_[v[:,0],-v[:,2],v[:,1]]
def finish(out,sizes={},origins={},own={},hideao=(),aodist=.5,ground=True,copies={},margin=.0016,q=86,extras={},parents={},local=(),aofloor=.0,cull=False):
    """own: material name -> function(material) that makes a plain exported surface with 'tile' uv (glass, floor...).
    hideao: groups of node names each baked with the others out of the way. copies: node -> list of 4x4 (game frame)."""
    s=bpy.context.scene;coll=s.collection;draft='draft' in sys.argv;objs=[];mats={}
    for p in parts:
        if not (np.isfinite(p.v).all() and np.isfinite(p.uv).all()):raise SystemExit(f'a point of {p.mat} in {p.node} is nowhere')
    groups={}
    for p in parts:groups.setdefault((p.node,p.atlas if p.mat not in own else '*'+p.mat),[]).append(p)
    for (nd,at),ps in groups.items():
        G=origins.get(nd,(0,0,0));GM=None if np.ndim(G)==1 else A3(G);org=A3(G) if GM is None else GM[:3,3];V=[];F=[];LN=[];T=[];A=[];mi=[];names=sorted({p.mat for p in ps});k=0
        for p in ps:
            v=toB(p.v-org if GM is None else p.v);m=bpy.data.meshes.new('t');m.from_pydata(v.tolist(),[],p.f);m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool));m.set_sharp_from_angle(angle=math.radians(p.sharp))
            o=bpy.data.objects.new('t',m);coll.objects.link(o)
            if p.sharp<170 and p.flat:w=o.modifiers.new('w','WEIGHTED_NORMAL');w.keep_sharp=True;w.weight=60
            e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data;a=np.empty(len(e.loops)*3,np.float32);e.corner_normals.foreach_get('vector',a);LN.append(a.reshape(-1,3).copy())
            bpy.data.objects.remove(o);bpy.data.meshes.remove(m)
            V.append(v);F+=[tuple(i+k for i in g) for g in p.f];k+=len(v);T.append(p.uv+p.off);A.append((p.uv if p.auv is None else p.auv)*p.dens**.5);mi+=[names.index(p.mat)]*len(p.f)
        nm=(nd or 'body')+('' if at=='a' else '_'+at.strip('*'));m=bpy.data.meshes.new(nm);m.from_pydata(np.vstack(V).tolist(),[],F);m.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
        m.uv_layers.new(name='atlas').data.foreach_set('uv',np.vstack(A).astype(np.float32).ravel());m.uv_layers.new(name='tile').data.foreach_set('uv',np.vstack(T).astype(np.float32).ravel());m.normals_split_custom_set(np.vstack(LN).tolist())
        o=bpy.data.objects.new(nm,m);coll.objects.link(o);o.location=toB(org[None])[0]
        if GM is not None:C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)));o.matrix_world=C@Matrix(GM.tolist())@C.inverted()
        o['nd']=nd;o['at']=at
        for n in names:
            if at[0]=='*':
                mt=bpy.data.materials.get(n)
                if not mt:mt=bpy.data.materials.new(n);mt.use_nodes=True;own[n](mt)
                m.materials.append(mt);m.uv_layers.remove(m.uv_layers['atlas'])
            else:
                if n not in mats:mats[n]=make(n)
                m.materials.append(mats[n][0])
        m.polygons.foreach_set('material_index',mi);objs.append(o)
        for a,b in extras.get(nd,{}).items():o[a]=b
    dup=[]
    for o in list(objs):
        for M in copies.get(o['nd'],[]):
            c=bpy.data.objects.new(o.name+'_copy',o.data);coll.objects.link(c);C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)));c.matrix_world=C@Matrix(M)@C.inverted()@o.matrix_world;dup.append(c)
    def only(sel):
        bpy.ops.object.select_all(action='DESELECT')
        for o in sel:o.select_set(True)
        bpy.context.view_layer.objects.active=sel[0]
    ats=sorted({o['at'] for o in objs if o['at'][0]!='*'}) if 'geo' not in sys.argv else []
    for at in ats:
        sel=[o for o in objs if o['at']==at];only(sel)
        for o in sel:o.data.uv_layers.active_index=0
        bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,margin=margin,margin_method='FRACTION',shape_method='CONVEX' if not draft else 'AABB');bpy.ops.object.mode_set(mode='OBJECT')
    if ats:gpu()
    s.world=bpy.data.worlds.new('w');s.world.light_settings.distance=aodist;s.render.bake.margin=6;s.render.bake.use_clear=False;s.cycles.use_denoising=False
    if ground is not False:
        GY=0. if ground is True else ground;g=bpy.data.meshes.new('g');g.from_pydata([(-9,-9,GY),(9,-9,GY),(9,9,GY),(-9,9,GY)],[],[(0,1,2,3)]);go=bpy.data.objects.new('g',g);coll.objects.link(go)
    for o in objs:
        if o['at'][0]=='*' and any(w in o['at'] for w in('glass','screen')):o.hide_render=True
    for at in ats:
        size=sizes.get(at,2048)//(2 if draft else 1);sel=[o for o in objs if o['at']==at];im={}
        for ch in('col','nor','rough','metal','ao'):
            i=bpy.data.images.new(f'{at}_{ch}',size,size,alpha=False,float_buffer=ch=='nor');im[ch]=i
            if ch!='col':i.colorspace_settings.name='Non-Color'
            i.generated_color={'nor':(.5,.5,1,1),'ao':(1,1,1,1),'metal':(0,0,0,1),'rough':(.75,.75,.75,1)}.get(ch,(.3,.27,.23,1))
            for m,show,t in mats.values():show(ch);t.image=i;m.node_tree.nodes.active=t
            s.cycles.samples={'ao':64 if draft else 256,'nor':8}.get(ch,8 if draft else 32)
            for g in ([[o for o in sel if o['nd'] in h] for h in hideao]+[[o for o in sel if not any(o['nd'] in h for h in hideao)]] ):
                if not g:continue
                for o in objs:o.hide_render=o['at'][0]=='*' and any(w in o['at'] for w in('glass','screen'))
                only(g)
                if hideao:
                    for o in objs:
                        if o['at'][0]!='*' or 'floor' in o['at'] or 'blind' in o['at']:o.hide_render=any(o['nd'] in h for h in hideao) and o not in g
                bpy.ops.object.bake(type={'nor':'NORMAL','ao':'AO'}.get(ch,'EMIT'))
        px=lambda i:(lambda a:(i.pixels.foreach_get(a),a)[1])(np.empty(size*size*4,np.float32)).reshape(-1,4)
        R,M,O=px(im['rough']),px(im['metal']),px(im['ao']);orm=np.ones_like(R);orm[:,0]=aofloor+(1-aofloor)*O[:,0];orm[:,1]=np.clip(R[:,0],.04,1);orm[:,2]=M[:,0];oi=bpy.data.images.new(f'{at}_orm',size,size);oi.colorspace_settings.name='Non-Color';oi.pixels.foreach_set(orm.ravel())
        n8=bpy.data.images.new(f'{at}_normal',size,size);n8.colorspace_settings.name='Non-Color';n8.pixels.foreach_set(px(im['nor']).ravel())
        for i,nm in((im['col'],'c'),(n8,'n'),(oi,'o')):i.filepath_raw=os.path.join(here,'..','work',f'{os.path.basename(out)}-{at}-{nm}.png');i.file_format='PNG';i.save()
        m=bpy.data.materials.new('surface' if at=='a' else at);m.use_nodes=True;m.use_backface_culling=cull;nt=m.node_tree;b=nt.nodes.get('Principled BSDF');u=nt.nodes.new('ShaderNodeUVMap');u.uv_map='atlas'
        def T(i):x=nt.nodes.new('ShaderNodeTexImage');x.image=i;nt.links.new(u.outputs[0],x.inputs[0]);return x.outputs[0]
        nt.links.new(T(im['col']),b.inputs['Base Color']);sp=nt.nodes.new('ShaderNodeSeparateColor');nt.links.new(T(oi),sp.inputs[0]);nt.links.new(sp.outputs[1],b.inputs['Roughness']);nt.links.new(sp.outputs[2],b.inputs['Metallic'])
        nm=nt.nodes.new('ShaderNodeNormalMap');nm.uv_map='atlas';nt.links.new(T(n8),nm.inputs[1]);nt.links.new(nm.outputs[0],b.inputs['Normal']);gg=nt.nodes.new('ShaderNodeGroup');gg.node_tree=grouped();nt.links.new(sp.outputs[0],gg.inputs[0])
        for o in sel:o.data.materials.clear();o.data.materials.append(m);o.data.polygons.foreach_set('material_index',np.zeros(len(o.data.polygons),int));o.data.uv_layers.remove(o.data.uv_layers['tile'])
    if ground is not False:bpy.data.objects.remove(go)
    tr=0
    # one empty for every named node; its pieces hang from it under their own names
    byn={}
    for o in objs:byn.setdefault(o['nd'],[]).append(o)
    for nd,os_ in byn.items():
        if nd and len(os_)>1:
            e=bpy.data.objects.new(nd+'_',None);coll.objects.link(e);e.location=os_[0].location
            for o in os_:o.location=(0,0,0);o.parent=e;
            if not any(o.name==nd for o in os_):e.name=nd
            else:
                x=[o for o in os_ if o.name==nd][0];x.name=nd+'_body';e.name=nd
        elif nd:os_[0].name=nd
    for nd,up in parents.items():
        e=bpy.data.objects.get(up)
        if not e:e=bpy.data.objects.new(up,None);coll.objects.link(e)
        bpy.data.objects[nd].parent=e
    for o in objs+dup:
        o.data.calc_loop_triangles();n=len(o.data.loop_triangles);tr+=n
        for a in('nd','at'):
            if a in o:del o[a]
        o.hide_render=False
    for o in objs:print('%-26s %6d'%(o.name,len(o.data.loop_triangles)))
    print('TRIS',tr);bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_yup=True,export_apply=False,export_image_format='WEBP',export_image_quality=q,export_tangents=False,export_materials='EXPORT',export_extras=True,export_animations=False,export_cameras=False,export_lights=False)
    print('WROTE',out,round(os.path.getsize(out)/1e6,2),'MB')
def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def picture(tex,base,px=1024,keep=.6,data=None):
    """A tiling Poly Haven picture brought to a colour, for the surfaces that keep their own material."""
    im,mean=image(f'{tex}_diff.jpg');im=im.copy();im.scale(2048,2048);a=np.empty(im.size[0]*im.size[1]*4,np.float32);im.pixels.foreach_get(a);a=a.reshape(im.size[1],im.size[0],4)[...,:3];k=im.size[0]//px
    a=a.reshape(px,k,px,k,3).mean((1,3));a=np.where(a>.04045,((a+.055)/1.055)**2.4,a/12.92)/mean;g=a.mean(-1,keepdims=True);a=(g+(a-g)*keep)*np.array(lin(base));a=np.where(a>.0031308,1.055*np.maximum(a,1e-6)**(1/2.4)-.055,a*12.92)
    o=bpy.data.images.new(tex+'_c',px,px);o.pixels.foreach_set(np.dstack([np.clip(a,0,1),np.ones((px,px,1))]).astype(np.float32).ravel());o.pack();return o
def tiled(m,tex,base,size,px=512,rough=.8,keep=.6,double=False,nor=1.):
    """An exported surface with its own tiling pictures on the 'tile' uv."""
    nt=m.node_tree;b=nt.nodes['Principled BSDF'];u=nt.nodes.new('ShaderNodeUVMap');u.uv_map='tile';mp=nt.nodes.new('ShaderNodeMapping');mp.inputs[3].default_value=(1/size,1/size,1);nt.links.new(u.outputs[0],mp.inputs[0])
    def T(i):x=nt.nodes.new('ShaderNodeTexImage');x.image=i;nt.links.new(mp.outputs[0],x.inputs[0]);return x.outputs[0]
    nt.links.new(T(picture(tex,base,px,keep)),b.inputs['Base Color']);b.inputs['Roughness'].default_value=rough
    if nor:
        n=image(f'{tex}_nor.jpg',True)[0].copy();n.scale(px,px);n.pack();q=nt.nodes.new('ShaderNodeNormalMap');q.uv_map='tile';q.inputs[0].default_value=nor;nt.links.new(T(n),q.inputs[1]);nt.links.new(q.outputs[0],b.inputs['Normal'])
    m.use_backface_culling=not double
def at(M,ps):
    """Parts drawn about a thing's own foot, set down: M 4x4."""
    M=A3(M)
    for p in ps:p.v=p.v@M[:3,:3].T+M[:3,3]
def place(x,y,z,yaw=0):M=np.eye(4);M[:3,:3]=axm('y',yaw);M[:3,3]=(x,y,z);return M
def tileuv(s):
    u=s.n('UVMap');u.uv_map='tile';p=s.n('SeparateXYZ');s.link(u.outputs[0],p.inputs[0]);return p.outputs[0],p.outputs[1]
def stitched(lines,pitch=.005,colour='#d2a16b',w=.0011,along=0,depth=.0004,puck=.0):
    """Rows of thread at the given places across the strip (tile uv, so the part's own offset must be 0)."""
    def f(s,d):
        a=tileuv(s);u,v=a[along],a[1-along];m=None
        for q in lines:
            t=s.ramp(s.m('ABSOLUTE',s.m('SUBTRACT',v,q)),w*.45,w*.75,1,0);m=t if m is None else s.m('MAXIMUM',m,t)
        g=s.m('ABSOLUTE',s.m('SUBTRACT',s.m('FRACT',s.m('DIVIDE',u,pitch)),.5));t=s.m('MULTIPLY',m,s.ramp(g,.32,.40,1,0));hole=s.m('MULTIPLY',m,s.ramp(g,.32,.40,0,1))
        d['col']=s.mix(t,d['col'],lin(colour));d['col']=s.mix(s.m('MULTIPLY',hole,.6),d['col'],lin('#1a100a'));d['metal']=s.lerp(t,d['metal'],0.);h=s.m('ADD',s.m('MULTIPLY',t,depth),s.m('MULTIPLY',hole,-depth));d['height']=h if d['height'] is None else s.m('ADD',d['height'],h)
    return f
def also(*fs):
    def f(s,d):
        for g in fs:g(s,d)
    return f
def drawn(name,rgb,h=None,depth=.0006,size=.1,rough=.8):
    """A tile drawn here (sRGB array, top row first) and its height, put where Poly Haven's pictures are looked for. Gives back its mean, to be used as the base."""
    n=rgb.shape[0]
    def im(nm,a,data):
        i=bpy.data.images.new(nm,a.shape[1],a.shape[0]);i.colorspace_settings.name='Non-Color' if data else 'sRGB';b=np.ones((a.shape[0],a.shape[1],4),np.float32);b[...,:3]=a[::-1];i.pixels.foreach_set(b.ravel());i.pack()
        c=a.reshape(-1,3);c=c if data else np.where(c>.04045,((c+.055)/1.055)**2.4,c/12.92);_img[nm]=(i,c.mean(0));return c.mean(0)
    m=im(name+'_diff.jpg',np.clip(rgb,0,1),False)
    h=np.zeros((n,n)) if h is None else h;px=size/n;gx=(np.roll(h,-1,1)-np.roll(h,1,1))*depth/(2*px);gy=(np.roll(h,1,0)-np.roll(h,-1,0))*depth/(2*px);N=np.stack([-gx,-gy,np.ones_like(gx)],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True);im(name+'_nor.jpg',N*.5+.5,True)
    im(name+'_arm.jpg',np.stack([np.ones_like(h),np.full_like(h,rough)-.15*(h-h.mean()),np.zeros_like(h)],-1),True);return tuple(m)
def rgb(h):return np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
