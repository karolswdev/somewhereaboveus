# blender -b -P run.py -- <thing> bake : parts -> charts packed on atlases -> occlusion and edges, on the GPU
import sys,os,time
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here);name,stage=sys.argv[sys.argv.index('--')+1:][:2]
import bpy,numpy as np,importlib
T0=time.time();work=f'{here}/work/{name}';os.makedirs(work,exist_ok=True)
sc=importlib.import_module(name);parts=sc.parts;SIZE=getattr(sc,'SIZE',{});atl=sorted({p.atlas for p in parts})
bpy.ops.wm.read_factory_settings(use_empty=True);coll=bpy.context.scene.collection
def obj(a):
    ps=[p for p in parts if p.atlas==a];V=np.vstack([p.v for p in ps]);F=[];k=0
    for p in ps:F+=[tuple(i+k for i in q) for q in p.f];k+=len(p.v)
    m=bpy.data.meshes.new(f'{name}{a}');m.from_pydata(V.tolist(),[],F)
    if m.validate(clean_customdata=False) or len(m.polygons)!=len(F):print('Error: bad faces in atlas',a,len(F)-len(m.polygons))
    idx=np.empty(len(m.loops),int);m.loops.foreach_get('vertex_index',idx);m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool))
    N=np.vstack([p.n for p in ps]);U=np.vstack([p.uv*p.dens for p in ps]);m.uv_layers.new(name='UVMap').data.foreach_set('uv',U[idx].ravel());m.normals_split_custom_set(N[idx].tolist())
    o=bpy.data.objects.new(m.name,m);coll.objects.link(o);return o,ps,idx,V,N
objs={a:obj(a) for a in atl};tot=0;bad=0
for a,(o,ps,*_) in objs.items():
    o.data.calc_loop_triangles();n=len(o.data.loop_triangles);tot+=n;c={}
    for p in ps:c[p.name]=c.get(p.name,0)+p.tris()
    # Every face must look the way its normals do.
    fn=np.empty(len(o.data.polygons)*3);o.data.polygons.foreach_get('normal',fn);cn=np.array([np.mean([o.data.corner_normals[l].vector[:] for l in q.loop_indices],0) for q in o.data.polygons]);w=(fn.reshape(-1,3)*cn).sum(1)<-.05
    if w.any():
        e=np.cumsum([len(p.f) for p in ps]);b=np.searchsorted(e,np.nonzero(w)[0],'right');print('WRONGWAY',{ps[i].name:int((b==i).sum()) for i in set(b)})
    print('ATLAS',a,'tris',n,sorted(c.items(),key=lambda x:-x[1])[:14])
print('TRIS',tot)
if stage!='export':
    al=np.vstack([p.v for p in parts]);print('BOX',al.min(0).round(3),al.max(0).round(3))
def uvs(o):
    u=np.empty(len(o.data.loops)*2);o.data.uv_layers[0].data.foreach_get('uv',u);return u.reshape(-1,2)
def area(o):
    o.data.calc_loop_triangles();t=np.empty(len(o.data.loop_triangles)*3,int);o.data.loop_triangles.foreach_get('loops',t);u=uvs(o)[t.reshape(-1,3)];return np.abs(np.cross(u[:,1]-u[:,0],u[:,2]-u[:,0])).sum()/2
if stage=='bake':
    for a,(o,ps,idx,V,N) in objs.items():
        S=SIZE.get(a,2048);from pack import pack
        Q=[(p,p.isl==i) for p in ps for i in range(p.isl.max()+1)];got,k=pack([p.uv[m]*p.dens for p,m in Q],S);k/=S;U={id(p):np.zeros((len(p.v),2)) for p in ps}
        for (p,m),g in zip(Q,got):U[id(p)][m]=g
        vuv=np.vstack([U[id(p)] for p in ps]);u=vuv[idx];o.data.uv_layers[0].data.foreach_set('uv',u.ravel());print('PACK',a,'fill %.2f'%area(o),'px/m %.0f'%(k*S),len(Q),'t%.0f'%(time.time()-T0))
        o.data.calc_loop_triangles();t=np.empty(len(o.data.loop_triangles)*3,int);o.data.loop_triangles.foreach_get('loops',t);t=t.reshape(-1,3)
        L=np.vstack([p.loc for p in ps]);own=np.concatenate([np.full(len(p.v),i) for i,p in enumerate(ps)])
        np.savez(f'{work}/a{a}.npz',uv=u,tri=t,idx=idx,V=V,N=N,L=L,own=own,k=k,vuv=vuv)
        import json;json.dump([dict(mat=p.mat,name=p.name,seed=p.seed,dens=p.dens,opt=p.opt) for p in ps],open(f'{work}/a{a}.json','w'))
    s=bpy.context.scene;s.render.engine='CYCLES';pr=bpy.context.preferences.addons['cycles'].preferences;pr.compute_device_type='OPTIX';pr.get_devices()
    for d in pr.devices:d.use=d.type=='OPTIX'
    s.cycles.device='GPU';print('DEVICES',[d.name for d in pr.devices if d.use]);s.world=bpy.data.worlds.new('w');s.world.light_settings.distance=getattr(sc,'REACH',.5);s.render.bake.margin=6
    if getattr(sc,'GROUND',True):
        g=bpy.data.meshes.new('g');g.from_pydata([(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[],[(0,1,2,3)]);coll.objects.link(bpy.data.objects.new('g',g))
    mt=bpy.data.materials.new('b');mt.use_nodes=True;t=mt.node_tree;t.nodes.clear();out=t.nodes.new('ShaderNodeOutputMaterial');em=t.nodes.new('ShaderNodeEmission');bv=t.nodes.new('ShaderNodeBevel');bv.samples=8;bv.inputs[0].default_value=getattr(sc,'EDGE',.005)
    ge=t.nodes.new('ShaderNodeNewGeometry');dt=t.nodes.new('ShaderNodeVectorMath');dt.operation='DOT_PRODUCT';sb=t.nodes.new('ShaderNodeMath');sb.operation='SUBTRACT';sb.inputs[0].default_value=1;ml=t.nodes.new('ShaderNodeMath');ml.operation='MULTIPLY';ml.inputs[1].default_value=3
    t.links.new(bv.outputs[0],dt.inputs[0]);t.links.new(ge.outputs['Normal'],dt.inputs[1]);t.links.new(dt.outputs['Value'],sb.inputs[1]);t.links.new(sb.outputs[0],ml.inputs[0]);t.links.new(ml.outputs[0],em.inputs[0]);t.links.new(em.outputs[0],out.inputs[0])
    im=t.nodes.new('ShaderNodeTexImage');t.nodes.active=im
    for a,(o,*_) in objs.items():o.data.materials.append(mt)
    for a in getattr(sc,'ALPHA',{}):objs[a][0].hide_render=True   # what is looked through darkens nothing
    for a,(o,*_) in objs.items():
        for b,(o2,*_) in objs.items():o2.hide_render=b in getattr(sc,'ALPHA',{}) or b in getattr(sc,'APART',{}).get(a,[])
        o.hide_render=False;S=SIZE.get(a,2048);bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        for kind,ty,sm in(('ao','AO',300),('edge','EMIT',48)):
            i=bpy.data.images.new(kind,S,S,alpha=False,float_buffer=False);i.colorspace_settings.name='Non-Color';im.image=i;s.cycles.samples=sm;bpy.ops.object.bake(type=ty)
            i.filepath_raw=f'{work}/{kind}{a}.png';i.file_format='PNG';i.save();print('BAKED',kind,a,'t%.0f'%(time.time()-T0))
        if a in getattr(sc,'ALPHA',{}):o.hide_render=True
    sys.exit(0)
