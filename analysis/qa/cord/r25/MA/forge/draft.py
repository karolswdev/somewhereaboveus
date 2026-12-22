# The same thing without Blender, for looking at while it is being made:  python draft.py <thing> <work dir>
# (n-gons are cut as fans, and there is no occlusion: the file that ships comes from assemble.py.)
import sys,os,json,struct,importlib
here=os.path.dirname(os.path.abspath(__file__));sys.path[:0]=[here,here+'/../things'];import numpy as np
from fold import fold,table
name,work=sys.argv[1:3];thing=importlib.import_module(name);sheets=fold(thing.parts(),thing.SHEETS);np.savez(f'{work}/{name}.npz',**table(sheets))
B=bytearray();G=dict(asset=dict(version='2.0'),scene=0,scenes=[dict(nodes=[])],nodes=[],meshes=[],materials=[],accessors=[],bufferViews=[])
def acc(a,ct,kind):
    G['bufferViews'].append(dict(buffer=0,byteOffset=len(B),byteLength=a.nbytes));B.extend(a.tobytes());d=dict(bufferView=len(G['bufferViews'])-1,componentType=ct,count=len(a),type=kind)
    if kind=='VEC3':d['min']=a.min(0).tolist();d['max']=a.max(0).tolist()
    G['accessors'].append(d);return len(G['accessors'])-1
for sh,(ps,own,d) in sheets.items():
    X=np.vstack([p.v[p.ix] for p in ps]);N=np.vstack([p.ln for p in ps]);U=np.vstack([p.at for p in ps])*[1,-1]+[0,1];T=[];k=0
    for p in ps:
        b=k+np.r_[0,np.cumsum(p.cnt)[:-1]]
        for s in np.unique(p.cnt):
            q=b[p.cnt==s]
            for j in range(1,s-1):T.append(np.c_[q,q+j,q+j+1])
        k+=len(p.ix)
    T=np.vstack(T);key=np.c_[np.round(X*2e6),np.round(N*2e3),np.round(U*1e5)].astype(np.int64);_,i,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);T=inv.ravel()[T]
    G['materials'].append(dict(name=sh));G['meshes'].append(dict(name=sh,primitives=[dict(attributes=dict(POSITION=acc(X[i].astype(np.float32),5126,'VEC3'),NORMAL=acc(N[i].astype(np.float32),5126,'VEC3'),TEXCOORD_0=acc(U[i].astype(np.float32),5126,'VEC2')),indices=acc(T.astype(np.uint32).ravel(),5125,'SCALAR'),material=len(G['materials'])-1)]));G['nodes'].append(dict(mesh=len(G['meshes'])-1,name=sh));G['scenes'][0]['nodes'].append(len(G['nodes'])-1)
G['buffers']=[dict(byteLength=len(B))];j=json.dumps(G).encode();j+=b' '*(-len(j)%4);open(f'{work}/{name}.bare.glb','wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(B))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(B),0x004E4942)+bytes(B))
