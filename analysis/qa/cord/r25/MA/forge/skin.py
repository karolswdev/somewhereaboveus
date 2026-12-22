# Paints a thing's sheets at true size and closes the file. python skin.py <thing> <work dir> <out.glb> [scale]
# Every dot knows where it is on the thing (P as it stands, L as it was built), which way it faces (N), how sharp the edge is
# that it lies on (C, one over metres), how shut in it is (ao) and its place on its own unfolded chart (M, metres).
import sys,os,json,struct,io,time,importlib.util
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
pi=np.pi
hexc=lambda s:np.array([int(s[i:i+2],16)/255 for i in(1,3,5)],np.float32)
def step(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def mix(a,b,t):
    a,b,t=np.asarray(a),np.asarray(b),np.asarray(t)
    if t.ndim==1 and (a.shape[-1:]==(3,) or b.shape[-1:]==(3,)):t=t[:,None]
    return a*(1-t)+b*t
_a,_b2=.61,.83;SKEW=(np.array([[np.cos(_a),-np.sin(_a),0],[np.sin(_a),np.cos(_a),0],[0,0,1]])@np.array([[1,0,0],[0,np.cos(_b2),-np.sin(_b2)],[0,np.sin(_b2),np.cos(_b2)]])).astype(np.float32)
_g={}
def grid(seed,n=64):
    if (seed,n) not in _g:g=nd.gaussian_filter(np.random.default_rng(seed).standard_normal((n,n,n)),.85,mode='wrap');_g[seed,n]=(g/g.std()).astype(np.float32)
    return _g[seed,n]
def tile2(n,s,seed):f=nd.gaussian_filter(np.random.default_rng(seed).standard_normal((n,n)),s,mode='wrap');return (f/f.std()).astype(np.float32)
_b={}
def beads(count=1300,rmin=.0005,rmax=.0036,h=.55,seed=1,n=1024,size=.32,ex=3.,gap=1.3):
    """Drops that do not touch, on a square of `size` metres that repeats: their height."""
    k=(count,rmin,rmax,h,seed,n,size,ex)
    if k in _b:return _b[k]
    px=size/n;g=np.random.default_rng(seed);own=np.zeros((n,n),np.float32);cell={};c=max(.012,rmax*2.7);m=int(size/c);c=size/m
    for r in np.sort(rmin+(rmax-rmin)*g.random(count)**ex)[::-1]:
        for _ in range(12):
            x,y=g.random(2)*size;i,j=int(x/c)%m,int(y/c)%m;ok=True
            for a in(-1,0,1):
                for b in(-1,0,1):
                    for X,Y,Q in cell.get(((i+a)%m,(j+b)%m),()):
                        dx=abs(X-x);dy=abs(Y-y);dx=min(dx,size-dx);dy=min(dy,size-dy)
                        if dx*dx+dy*dy<((Q+r)*gap)**2:ok=False
            if ok:
                cell.setdefault((i,j),[]).append((x,y,r));q=int(np.ceil(r*1.5/px))+1;cx,cy=int(x/px),int(y/px);a=np.arange(-q,q+1);yy,xx=np.meshgrid(a,a,indexing='ij')
                w=1+.13*np.sin(np.arctan2(yy,xx)*2+g.random()*6)+.07*np.sin(np.arctan2(yy,xx)*3+g.random()*6);d=np.hypot((xx+cx-x/px)*px,(yy+cy-y/px)*px)/(r*w)
                cap=np.where(d<1,np.sqrt(np.maximum(1-d*d*.92,0))-.283,0)*r*h;iy,ix=(yy+cy)%n,(xx+cx)%n;own[iy,ix]=np.maximum(own[iy,ix],np.maximum(cap,0));break
    _b[k]=(own,size);return _b[k]
class Dots:
    def __init__(s,**k):s.__dict__.update(k);s.n=len(s.P)
    def vol(s,size,seed=1,ax=(1,1,1),of=None,oct=1):
        """Noise in the thing's own space (so it runs over seams), about 0, about 1 wide. size: metres."""
        q=(s.L if of is None else of);o=0;w=0
        # (Askew to the thing's own square faces, or its lattice shows on them.)
        if ax[0]==ax[1]==ax[2]:q=q@SKEW
        for i in range(oct):
            z=size/2.03**i;c=np.stack([q[:,k]/z*ax[k] for k in range(3)]);o=o+nd.map_coordinates(grid(seed+i),c%64,order=1,mode='grid-wrap')*.5**i;w+=.25**i
        return (o/w**.5).astype(np.float32)
    def flat(s,tile,size,turn=0.,by=None):
        """A repeating picture laid on the charts."""
        q=(s.M if by is None else by)/size;c,k=np.cos(turn),np.sin(turn);n=tile.shape[0];return nd.map_coordinates(tile,np.stack([(q[:,0]*k+q[:,1]*c)*n,(q[:,0]*c-q[:,1]*k)*n]),order=1,mode='grid-wrap')
    def cells(s,size,seed=3,by=None):
        """Voronoi in space: the cell's own number (0..1), and how near its edge (0 at it)."""
        n=26;g=np.random.default_rng(seed+500);t=cKDTree((np.stack(np.meshgrid(*[np.arange(n)]*3,indexing='ij'),-1).reshape(-1,3)+g.random((n**3,3)))%n,boxsize=n)
        d,i=t.query(np.asarray((s.L if by is None else by)/size,np.float64)%n%n,k=2,workers=-1);return g.random(n**3)[i[:,0]].astype(np.float32),(d[:,1]-d[:,0]).astype(np.float32)
    def edge(s,a=90.,b=260.):return step(s.C,a,b)
    def crease(s):return step(-s.C,20,160)
    def wet(s,amount=1.,**k):
        """Drops standing on it, more where it faces the sky: their height, and where they are."""
        t,z=beads(**k);h=s.flat(t,z)*step(s.N[:,1],-.75,.2)*(s.vol(.06,77)>-.6-amount);return h,step(h,.00004,.0003)
def raster(z,sh,size,cache):
    # One file a sheet, written over whenever the thing has been built again.
    f,stamp=cache;f=f+'-raster.npz'
    if os.path.exists(f):
        q=np.load(f)
        if int(q['stamp'])==stamp and q['I'].shape[0]==size:return {k:q[k] for k in q}
    U,T,K,P=z[sh+'/U'],z[sh+'/T'],z[sh+'/K'],z[sh+'/P'];uv=np.c_[U[:,0],1-U[:,1]]*size;I=np.full((size,size),-1,np.int32);W=np.zeros((size,size,3),np.float32);solid=np.zeros((size,size),bool);t=uv[T]
    det=(t[:,1,1]-t[:,2,1])*(t[:,0,0]-t[:,2,0])+(t[:,2,0]-t[:,1,0])*(t[:,0,1]-t[:,2,1]);p=P[T];A3=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1);mm=np.sqrt(A3/np.maximum(np.abs(det),1e-9))
    for grow in(0,1):
        lo=np.maximum(np.floor(t.min(1)-3*grow).astype(int),0);hi=np.minimum(np.ceil(t.max(1)+3*grow).astype(int)+1,size)
        L=np.linalg.norm(np.roll(t,-1,1)-np.roll(t,1,1),axis=2) # the side facing each corner
        for i in np.flatnonzero(np.abs(det)>1e-7):
            (x0,y0),(x1,y1)=lo[i],hi[i]
            if x1<=x0 or y1<=y0:continue
            s=(slice(y0,y1),slice(x0,x1));free=~solid[s] if grow==0 else I[s]<0
            if not free.any():continue
            a,b,c=t[i];X=np.arange(x0,x1)+.5;Y=(np.arange(y0,y1)+.5)[:,None];d=det[i];u=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d;v=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d;w=1-u-v
            e=(-2.4 if grow else -1e-4)*L[i]/abs(d) if grow else (-1e-4,)*3;k=free&(u>=e[0])&(v>=e[1])&(w>=e[2])
            if k.any():I[s][k]=i;W[s][k]=np.stack(np.broadcast_arrays(u,v,w),2)[k];solid[s]|=k
    q=dict(I=I,W=W,mm=mm.astype(np.float32),solid=solid);np.savez(f,stamp=stamp,**q);return q
def paint(z,sh,size,mats,fns,work,name,log):
    q=raster(z,sh,size,(f'{work}/{name}-{sh}',int(os.path.getmtime(work+'/'+name+'.npz')*1000)));I,W=q['I'],q['W'];on=I>=0;i=I[on];w=W[on];T=z[sh+'/T'][i];g=lambda k:np.einsum('ij,ij...->i...',w,z[sh+'/'+k][T]).astype(np.float32)
    N=g('N');N/=np.linalg.norm(N,axis=1)[:,None]+1e-9;f=f'{work}/{name}-{sh}-ao.png';ao=np.ones((size,size),np.float32)
    if os.path.exists(f) and os.path.getmtime(f)>os.path.getmtime(f'{work}/{name}.npz')-30:
        a=np.asarray(Image.open(f).convert('L').resize((size,size),Image.LANCZOS),np.float32)/255;a=nd.median_filter(a,3);k=nd.gaussian_filter(on.astype(np.float32),.8)+1e-6;ao=nd.gaussian_filter(a*on,.8)/k
    else:print('  (no occlusion for',sh,'yet)')
    D=dict(P=g('P'),L=g('L'),N=N,C=np.einsum('ij,ij->i',w,z[sh+'/C'][T]),M=g('M'),S=np.einsum('ij,ij->i',w,z[sh+'/S'][T]),ao=ao[on],mm=q['mm'][i],pid=z[sh+'/K'][i,1]);mt=z[sh+'/K'][i,0]
    c=np.full((len(i),3),.5,np.float32);r=np.full(len(i),.5,np.float32);m=np.zeros(len(i),np.float32);h=np.zeros(len(i),np.float32);occ=D['ao'].copy()
    for j,n in enumerate(mats):
        k=mt==j
        if not k.any():continue
        t0=time.time();o=fns[n](Dots(**{a:b[k] for a,b in D.items()}));c[k]=o['c'];r[k]=o.get('r',.5);m[k]=o.get('m',0);h[k]=o.get('h',0)
        if 'ao' in o:occ[k]=o['ao']
        log.append(f'{n} {time.time()-t0:.1f}s')
    H=np.zeros((size,size),np.float32);H[on]=h;Z=np.ones((size,size),np.float32);Z[on]=np.maximum(D['mm'],1e-6);G=[]
    for ax in(1,0):
        a,b=np.roll(H,-1,ax),np.roll(H,1,ax);oa,ob=np.roll(on,-1,ax),np.roll(on,1,ax);a=np.where(oa,a,H);b=np.where(ob,b,H);G.append((a-b)/(np.maximum(oa*1.+ob*1.,1)*Z))
    n=np.stack([-G[0],G[1],np.ones_like(H)],2);n/=np.linalg.norm(n,axis=2)[...,None];n[~on]=(0,0,1)
    fill=nd.distance_transform_edt(~on,return_distances=False,return_indices=True)
    im=lambda a:np.asarray(np.clip(a,0,1)*255+.5,np.uint8)[fill[0],fill[1]]
    C3=np.zeros((size,size,3),np.float32);C3[on]=c;O=np.zeros((size,size,3),np.float32);O[on]=np.stack([occ,r,m],1);return im(C3),im(O),im(n*.5+.5),float(on.mean())
def webp(a,q,size=None):
    i=Image.fromarray(a)
    if size and size!=i.width:i=i.resize((size,size),Image.LANCZOS)
    b=io.BytesIO();i.save(b,'WEBP',quality=q,method=6);return b.getvalue()
def main():
    name,work,out=sys.argv[1:4];scale=float(sys.argv[4]) if len(sys.argv)>4 else 1.;here=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[here,here+'/../coats']
    sp=importlib.util.spec_from_file_location('coat',f'{here}/../coats/{name}.py');coat=importlib.util.module_from_spec(sp);sp.loader.exec_module(coat)
    z=dict(np.load(f'{work}/{name}.npz'));raw=open(f'{work}/{name}.bare.glb','rb').read();n=struct.unpack('<I',raw[12:16])[0];J=json.loads(raw[20:20+n]);B=raw[28+n:]
    ty={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};nc=dict(SCALAR=1,VEC2=2,VEC3=3,VEC4=4)
    def acc(i):a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);k=nc[a['type']];return np.frombuffer(B,ty[a['componentType']],a['count']*k,o).reshape(-1,k)
    buf=bytearray();G=dict(asset=dict(version='2.0',generator='forge'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[],images=[],textures=[],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=10497,wrapT=10497)],extensionsUsed=['EXT_texture_webp','KHR_mesh_quantization'],extensionsRequired=['EXT_texture_webp','KHR_mesh_quantization'])
    def view(b,target=None,stride=None):
        while len(buf)%4:buf.append(0)
        v=dict(buffer=0,byteOffset=len(buf),byteLength=len(b));buf.extend(b)
        if target:v['target']=target
        if stride:v['byteStride']=stride
        G['bufferViews'].append(v);return len(G['bufferViews'])-1
    def attr(a,ct,kind,norm=False,target=34962,stride=None,mm=False):
        d=dict(bufferView=view(a.tobytes(),target,stride),componentType=ct,count=len(a),type=kind)
        if norm:d['normalized']=True
        if mm:d['min']=a.min(0).tolist();d['max']=a.max(0).tolist()
        G['accessors'].append(d);return len(G['accessors'])-1
    def tex(b):G['images'].append(dict(mimeType='image/webp',bufferView=view(b)));G['textures'].append(dict(sampler=0,extensions=dict(EXT_texture_webp=dict(source=len(G['images'])-1))));return len(G['textures'])-1
    tris=0;size0=0;tx=0
    for M in J['meshes']:
        for p in M['primitives']:
            sh=J['materials'][p['material']]['name'];a=p['attributes'];P=acc(a['POSITION']);N=acc(a['NORMAL']);uv=acc(a['TEXCOORD_0']);ix=acc(p['indices']).ravel();tris+=len(ix)//3
            q=dict(POSITION=attr(P,5126,'VEC3',mm=True),NORMAL=attr(np.c_[np.round(np.clip(N,-1,1)*32767),np.zeros(len(N))].astype(np.int16),5122,'VEC3',True,stride=8))
            q['TEXCOORD_0']=attr(np.round(uv*65535).astype(np.uint16),5123,'VEC2',True) if uv.min()>=0 and uv.max()<=1 else attr(uv.astype(np.float32),5126,'VEC2')
            I=attr(ix.astype(np.uint16 if len(P)<65536 else np.uint32),5123 if len(P)<65536 else 5125,'SCALAR',target=34963);b0=len(buf)
            S=coat.SHEETS[sh];log=[];mt=dict(name=f'{name}_{sh}')
            if 'material' in S:
                mt.update(json.loads(json.dumps(S['material'])))
                for k,fn in S.get('maps',{}).items():
                    t=dict(index=tex(webp(fn(),S.get('q',88))))
                    if k in('baseColorTexture','metallicRoughnessTexture'):mt.setdefault('pbrMetallicRoughness',{})[k]=t
                    else:mt[k]=t
            else:
                sz=int(S['size']*scale);c,o,nm,fill=paint(z,sh,sz,S['mats'],coat.__dict__,work,name,log);os.makedirs(work+'/tex',exist_ok=True)
                for k,i in(('c',c),('orm',o),('n',nm)):Image.fromarray(i).save(f'{work}/tex/{name}-{sh}-{k}.png')
                k=S.get('norm',1.);b=[webp(c,S.get('qc',84)),webp(o,S.get('qo',72),int(sz*S.get('orm',.5))),webp(nm,S.get('qn',82),int(sz*k))];ids=[tex(x) for x in b];log.append(f'fill {fill:.2f}, {[len(x)//1024 for x in b]} KB')
                mt.update(pbrMetallicRoughness=dict(baseColorTexture=dict(index=ids[0]),metallicRoughnessTexture=dict(index=ids[1])),occlusionTexture=dict(index=ids[1],strength=S.get('ao',.9)),normalTexture=dict(index=ids[2],scale=S.get('ns',1.)))
                if S.get('both'):mt['doubleSided']=True
                if S.get('ext'):mt['extensions']=S['ext']
            for e in mt.get('extensions',{}):
                if e not in G['extensionsUsed']:G['extensionsUsed'].append(e)
            tx+=len(buf)-b0;G['materials'].append(mt);G['meshes'].append(dict(name=sh,primitives=[dict(attributes=q,indices=I,material=len(G['materials'])-1)]));G['nodes'].append(dict(name=S.get('node',sh),mesh=len(G['meshes'])-1));G['scenes'][0]['nodes'].append(len(G['nodes'])-1);print(' ',sh,len(ix)//3,'tris',len(P),'points;',', '.join(log))
    G['nodes']+=getattr(coat,'NODES',[]);G['scenes'][0]['nodes']+=list(range(len(G['nodes'])-len(getattr(coat,'NODES',[])),len(G['nodes'])))
    if hasattr(coat,'LIGHTS'):G['extensions']=dict(KHR_lights_punctual=dict(lights=coat.LIGHTS));G['extensionsUsed'].append('KHR_lights_punctual')
    if not G['images']:
        for k in('images','textures'):G.pop(k)
    while len(buf)%4:buf.append(0)
    G['buffers']=[dict(byteLength=len(buf))];j=json.dumps(G,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    open(out,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+bytes(buf))
    print(f'{name}: {tris} tris, {len(G["meshes"])} meshes, {os.path.getsize(out)/1048576:.2f} MB ({tx/1048576:.2f} pictures)')
if __name__=='__main__':main()
