# python glb.py <thing> geo|final : the GLB itself. geo: plain colours, no bake. final: the atlases painted by paint.py.
import sys,os,json,struct,io,numpy as np,importlib
import mapbox_earcut as ear
from PIL import Image
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here);name,stage=sys.argv[1:3];out=sys.argv[3];work=f'{here}/work/{name}'
sc=importlib.import_module(name);parts=sc.parts
def tris(p):
    T=[]
    for q in p.f:
        if len(q)==3:T.append(q)
        elif len(q)==4:
            # Along the shorter way over: a bent quad folds where cloth would.
            a,b,c,d=(p.v[i] for i in q);T+=[(q[0],q[1],q[2]),(q[0],q[2],q[3])] if np.linalg.norm(a-c)<=np.linalg.norm(b-d) else [(q[1],q[2],q[3]),(q[1],q[3],q[0])]
        else:
            P=p.v[list(q)];n=p.n[list(q)].mean(0);n/=np.linalg.norm(n);x=np.cross(n,[0,0,1] if abs(n[2])<.9 else [1,0,0]);x/=np.linalg.norm(x);y=np.cross(n,x);Q=np.c_[P@x,P@y].astype(np.float64);t=ear.triangulate_float64(Q,np.array([len(Q)],np.uint32)).reshape(-1,3)
            for a,b,c in t:
                w=(Q[b][0]-Q[a][0])*(Q[c][1]-Q[a][1])-(Q[b][1]-Q[a][1])*(Q[c][0]-Q[a][0])
                if abs(w)>1e-14:T.append((q[a],q[b],q[c]) if w>0 else (q[a],q[c],q[b]))
    return np.array(T)
buf=bytearray();views=[];acc=[]
def view(b,target=None):
    while len(buf)%4:buf.append(0)
    views.append({'buffer':0,'byteOffset':len(buf),'byteLength':len(b),**({'target':target} if target else {})});buf.extend(b);return len(views)-1
def put(a,ty,ct,target,mm=False):
    d={'bufferView':view(a.tobytes(),target),'componentType':ct,'count':len(a) if a.ndim>1 else a.size,'type':ty}
    if mm:d['min']=a.min(0).tolist();d['max']=a.max(0).tolist()
    acc.append(d);return len(acc)-1
G=dict(asset={'version':'2.0','generator':'silver cord'},scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],materials=[],textures=[],images=[],samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}]);ext=set();tot=0;cnt={}
def tex(im,q,lossless=False):
    b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6);G['images'].append({'bufferView':view(b.getvalue()),'mimeType':'image/webp'});G['textures'].append({'sampler':0,'extensions':{'EXT_texture_webp':{'source':len(G['images'])-1}}});ext.add('EXT_texture_webp');return {'index':len(G['textures'])-1}
from colours import PLAIN
ALPHA=getattr(sc,'ALPHA',{});SHEEN=getattr(sc,'SHEEN',{});Q=getattr(sc,'QUALITY',88)
allv=np.vstack([p.v for p in parts]);print('BOX',allv.min(0).round(3),allv.max(0).round(3))
INST=getattr(sc,'INST',{});mat_of={}
for a,var in sorted({(p.atlas,getattr(p,'var','')) for p in parts}):
    ps=[p for p in parts if p.atlas==a and getattr(p,'var','')==var];own_=np.concatenate([np.full(len(p.v),getattr(p,'var','')==var) for p in parts if p.atlas==a]);V=np.vstack([p.v for p in ps]);N=np.vstack([p.n for p in ps]);T=[];k=0
    for p in ps:
        t=tris(p);w=(np.cross(p.v[t[:,1]]-p.v[t[:,0]],p.v[t[:,2]]-p.v[t[:,0]])*p.n[t].mean(1)).sum(1);bad=(w<0)&(np.abs(w)>1e-10)
        if bad.sum()>2:print('WRONGWAY',p.name,int(bad.sum()),'of',len(t))
        T.append(t+k);k+=len(p.v);cnt[p.name]=cnt.get(p.name,0)+len(t)
    T=np.vstack(T);tot+=len(T);y=lambda q:np.c_[q[:,0],q[:,2],-q[:,1]].astype(np.float32);at={'POSITION':put(y(V),'VEC3',5126,34962,True),'NORMAL':put(y(np.where(np.linalg.norm(N,axis=1)[:,None]>1e-6,N/np.maximum(np.linalg.norm(N,axis=1)[:,None],1e-9),[[0,0,1]])),'VEC3',5126,34962)}
    if stage=='final':
        z=np.load(f'{work}/a{a}.npz');u=z['vuv'].astype(np.float32)[own_];at['TEXCOORD_0']=put(np.c_[u[:,0],1-u[:,1]].astype(np.float32),'VEC2',5126,34962)
        if a in mat_of:pass
        op=lambda n:Image.open(f'{work}/{n}{a}.png');orm=tex(op('orm').convert('RGB'),Q-4) if a not in mat_of else 0
        m=None if a in mat_of else {'name':f'{name}{a}','pbrMetallicRoughness':{'baseColorTexture':tex(op('col'),Q),'metallicRoughnessTexture':orm},'normalTexture':tex(op('nor').convert('RGB'),Q),'occlusionTexture':orm}
        if m and a in SHEEN:m['extensions']={'KHR_materials_sheen':SHEEN[a]};ext.add('KHR_materials_sheen')
        if m and a in ALPHA:m['alphaMode']='BLEND';m['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,ALPHA[a]]
    else:
        l=lambda c:[((x+.055)/1.055)**2.4 for x in c];at['COLOR_0']=put(np.vstack([np.tile([*l(PLAIN.get(p.mat,(.6,.6,.6)))],(len(p.v),1)) for p in ps]).astype(np.float32),'VEC3',5126,34962);m={'name':f'{name}{a}','pbrMetallicRoughness':{'roughnessFactor':.5,'metallicFactor':0}}
        if a in ALPHA:m['alphaMode']='BLEND';m['pbrMetallicRoughness']['baseColorFactor']=[1,1,1,ALPHA[a]]
    ix=put(T.astype(np.uint32).ravel(),'SCALAR',5125,34963)
    if a not in mat_of:G['materials'].append(m);mat_of[a]=len(G['materials'])-1
    G['meshes'].append({'name':f'{name}{a}','primitives':[{'attributes':at,'indices':ix,'material':mat_of[a]}]});
    # (Offset in the bake, then where each stands: x, y, turn about the upright, in Blender's axes.)
    off,at_=INST.get(var,((0,0),[(0,0,0)]));tot+=len(T)*(len(at_)-1)
    for X,Y,r in at_:
        c,s_=np.cos(r),np.sin(r);x=X-(c*off[0]-s_*off[1]);y_=Y-(s_*off[0]+c*off[1]);n={'name':f'{name}{a}{var}','mesh':len(G['meshes'])-1}
        if (x,y_,r)!=(0,0,0):n['translation']=[float(x),0.,float(-y_)];n['rotation']=[0.,float(np.sin(r/2)),0.,float(np.cos(r/2))]
        G['nodes'].append(n);G['scenes'][0]['nodes'].append(len(G['nodes'])-1)
while len(buf)%4:buf.append(0)
G.update(accessors=acc,bufferViews=views,buffers=[{'byteLength':len(buf)}])
if ext:G['extensionsUsed']=sorted(ext);
if 'EXT_texture_webp' in ext:G['extensionsRequired']=['EXT_texture_webp']
for k in('textures','images'):
    if not G[k]:del G[k]
j=json.dumps(G,separators=(',',':')).encode();j+=b' '*(-len(j)%4);open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
print('TRIS',tot,'MB %.2f'%(os.path.getsize(out)/1e6),sorted(cnt.items(),key=lambda x:-x[1])[:12])
