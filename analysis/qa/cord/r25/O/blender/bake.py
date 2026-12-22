# Occlusion on the GPU, and the enamel's own colour laid out on its atlas: dust, streaks, chips where stones reach.
import bpy,os,numpy as np
def gpu():
    s=bpy.context.scene;s.render.engine='CYCLES';p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices()
    for d in p.devices:d.use=d.type=='OPTIX'
    s.cycles.device='GPU';print('DEVICES',[d.name for d in p.devices if d.use])
def run(here,objs,MISC,size=2048):
    gpu();s=bpy.context.scene;s.cycles.samples=400;s.world=bpy.data.worlds.new('w');s.world.light_settings.distance=.55;s.render.bake.margin=8;s.render.bake.use_clear=False
    os.makedirs(here+'/tex',exist_ok=True)
    for o in objs:
        mat=o.data.materials[0].name
        if mat in('glass','lens'):o.hide_render=True
    # The ground, so that the sills and the tyres know they stand on it.
    g=bpy.data.meshes.new('g');g.from_pydata([(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[],[(0,1,2,3)]);go=bpy.data.objects.new('g',g);s.collection.objects.link(go)
    for name,test in(('paint_ao',lambda m:m=='paint'),('misc_ao',lambda m:m in MISC)):
        im=bpy.data.images.new(name,size,size,alpha=False,float_buffer=False);im.colorspace_settings.name='Non-Color';im.generated_color=(1,1,1,1)
        for o in objs:
            if not test(o.data.materials[0].name):continue
            t=o.data.materials[0].node_tree;n=t.nodes.new('ShaderNodeTexImage');n.image=im;t.nodes.active=n
            bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;o.data.uv_layers.active_index=0
            bpy.ops.object.bake(type='AO');t.nodes.remove(n)
        im.filepath_raw=f'{here}/tex/{name}.png';im.file_format='PNG';im.save()
    bpy.data.objects.remove(go)
    for o in objs:o.hide_render=False
def raster(tri_uv,tri_p,size):
    P=np.zeros((size,size,3),np.float32);M=np.zeros((size,size),bool)
    for t,q in zip(tri_uv*size,tri_p):
        lo=np.floor(t.min(0)-1).astype(int);hi=np.ceil(t.max(0)+1).astype(int);lo=np.maximum(lo,0);hi=np.minimum(hi,size)
        if (hi<=lo).any():continue
        X,Y=np.meshgrid(np.arange(lo[0],hi[0])+.5,np.arange(lo[1],hi[1])+.5);a,b,c=t;d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9:continue
        u=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d;v=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d;w=1-u-v;e=-1.6/max(np.sqrt(abs(d)),1)
        k=(u>=e)&(v>=e)&(w>=e);s=(slice(lo[1],hi[1]),slice(lo[0],hi[0]));pp=u[...,None]*q[0]+v[...,None]*q[1]+w[...,None]*q[2];P[s][k]=pp[k];M[s]|=k
    return P,M
def positions(here,parts,size=2048):
    U=[];Q=[]
    for p in parts:
        if p.mat!='paint' or getattr(p,'twin',False):continue
        e=np.cumsum(p.count)
        for b,c in zip(e,p.count):
            i=p.idx[b-c:b];u=p.uv0[b-c:b]
            for k in range(1,c-1):U.append(u[[0,k,k+1]]);Q.append(p.v[i[[0,k,k+1]]])
    P,M=raster(np.array(U),np.array(Q),size);np.savez_compressed(here+'/tex/paint_pos.npz',P=P,M=M)
