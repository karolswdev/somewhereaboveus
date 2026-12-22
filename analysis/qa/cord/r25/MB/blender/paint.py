# python paint.py <thing> : every texel knows where it lies in its board, its clay or its cloth; what it is made of is worked out there.
import sys,json,os,time,numpy as np,importlib
from PIL import Image
from scipy import ndimage as nd
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here);thing=sys.argv[1];work=f'{here}/work/{thing}'
def raster(uv,at,S):
    """Barycentric fill, a texel and a half past the edge."""
    n=at.shape[2];O=np.zeros((S,S,n),np.float32);M=np.full((S,S),-1,np.int32);D=np.full((S,S),-9.,np.float32)
    for q,(t,q3) in enumerate(zip(uv*S,at)):
        lo=np.maximum(np.floor(t.min(0)-1.5).astype(int),0);hi=np.minimum(np.ceil(t.max(0)+1.5).astype(int),S)
        if (hi<=lo).any():continue
        a,b,c=t;d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9:continue
        X=np.arange(lo[0],hi[0])+.5;Y=(np.arange(lo[1],hi[1])+.5)[:,None]
        u=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d;v=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d;w=1-u-v
        # How far inside, in texels: a neighbour's skirt never covers what is truly there.
        h=[abs(d)/max(np.hypot(*e),1e-9) for e in(b-c,c-a,a-b)];ins=np.minimum(np.minimum(np.minimum(u*h[0],v*h[1]),w*h[2]),0.);s=(slice(lo[1],hi[1]),slice(lo[0],hi[0]));k=(ins>-1.6)&(ins>D[s])
        if not k.any():continue
        O[s][k]=(u[...,None]*q3[0]+v[...,None]*q3[1]+w[...,None]*q3[2])[k];M[s][k]=q;D[s][k]=ins[k]
    return O,M
def main():
    import mats;t0=time.time();sc=importlib.import_module(thing);PT={**mats.M,**getattr(sc,'PAINT',{})}
    for a in sorted({p.atlas for p in sc.parts}):
        S=getattr(sc,'SIZE',{}).get(a,2048);z=np.load(f'{work}/a{a}.npz');info=json.load(open(f'{work}/a{a}.json'));tri=z['tri'];vi=z['idx'][tri];key=f'{work}/r{a}.npz'
        at=np.concatenate([z['L'],z['V'],z['N']],1)[vi]
        O,T=raster(z['uv'][tri],at,S);own=np.where(T>=0,z['own'][vi[:,0]][np.maximum(T,0)],-1);print('raster',a,'%.0f'%(time.time()-t0),flush=True)
        rd=lambda n:np.asarray(Image.open(f'{work}/{n}{a}.png').convert('L'))[::-1].astype(np.float32)/255.
        ao=nd.gaussian_filter(rd('ao'),.8);ed=rd('edge');C=np.zeros((S,S,3),np.float32);R=np.full((S,S),.6,np.float32);Mt=np.zeros((S,S),np.float32);H=np.zeros((S,S),np.float32);PX=np.full((S,S),1.,np.float32)
        by={}
        for i,p in enumerate(info):by.setdefault((p['mat'],json.dumps(p['opt'],sort_keys=True)),[]).append(i)
        for (m,o),ids in by.items():
            lut=np.zeros(len(info)+1,bool);lut[ids]=True;k=lut[own];
            if not k.any():continue
            q=O[k];sd=np.array([p['seed'] for p in info]+[0])[own[k]];dn=np.array([p['dens'] for p in info]+[1.])[own[k]]
            # (On the floor it is not the paint that is dark: the shadow there is the room's to lay.)
            f=np.clip(1-q[:,5]/.07,0,1)*getattr(sc,'GROUND',True);ao[k]=ao[k]+(1-ao[k])*.62*f
            c=mats.Ctx(q[:,:3],q[:,3:6],q[:,6:9],ao[k],ed[k],sd,1/(float(z['k'])*S*np.median(dn)));r=PT[m](c,**json.loads(o))
            C[k]=r[0];R[k]=r[1];Mt[k]=r[2];H[k]=r[3];PX[k]=1/(float(z['k'])*S*dn);print(' ',m,o[:50],int(k.sum()),'px %.2fmm'%(c.px*1000),'%.0f'%(time.time()-t0),flush=True)
        # Outside the charts: whatever is nearest.
        miss=own<0;ix=nd.distance_transform_edt(miss,return_distances=False,return_indices=True);C,R,Mt,H,ao=(x[tuple(ix)] for x in(C,R,Mt,H,ao))
        gx=(np.roll(H,-1,1)-np.roll(H,1,1))/(2*PX);gy=(np.roll(H,-1,0)-np.roll(H,1,0))/(2*PX)
        # (No slope across a seam between two charts.)
        jump=(own!=np.roll(own,1,1))|(own!=np.roll(own,-1,1))|(own!=np.roll(own,1,0))|(own!=np.roll(own,-1,0));gx[jump]=0;gy[jump]=0
        g=np.stack([-gx,-gy,np.ones_like(H)],2);g/=np.linalg.norm(g,axis=2)[...,None]
        sv=lambda n,x:Image.fromarray((np.clip(x,0,1)*255+.5).astype(np.uint8)[::-1]).save(f'{work}/{n}{a}.png')
        sv('col',C);sv('nor',g*.5+.5);sv('orm',np.stack([ao**.9,R,Mt],2));print('saved',a,'%.0f'%(time.time()-t0),flush=True)
if __name__=='__main__':main()
