# The enamel: python paint.py <tex dir>   (positions and occlusion from bake.py)
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
d=sys.argv[1];z=np.load(d+'/paint_pos.npz');P,M=z['P'],z['M'];n=len(M);ao=np.asarray(Image.open(d+'/paint_ao.png').convert('L'))[::-1]/255.
x,u,h=P[...,0],P[...,1],P[...,2]
def vol(s,seed,ax=(1,1,1)):
    """Noise in the car's own space, so that it runs across seams. s: metres."""
    g=np.random.default_rng(seed).standard_normal((64,64,64));g=nd.gaussian_filter(g,.8,mode='wrap');g/=g.std();c=np.stack([x/s*ax[0],u/s*ax[1],h/s*ax[2]]);return nd.map_coordinates(g,c.reshape(3,-1)%64,order=1,mode='wrap').reshape(n,n).astype(np.float32)
hexc=lambda s:np.array([int(s[i:i+2],16)/255 for i in(1,3,5)])
base=hexc('#44719a');c=np.broadcast_to(base,(n,n,3)).copy()
f=.5*vol(.05,1)+.3*vol(.013,2);c*=(1+.030*f)[...,None]
# sun on the flats, dust that the wash left low down, streaks under the windows
flat=np.clip((h-.86)/.5,0,1);c=c*(1-.10*flat[...,None])+hexc('#7d9ab2')*(.10*flat[...,None])
low=np.clip((.52-h)/.28,0,1)**1.6*np.clip(.6+.35*vol(.03,3),0,1);c=c*(1-.38*low[...,None])+hexc('#4d4a44')*(.38*low[...,None])
st=np.clip(vol(.010,4,(1,1,.06)),0,3)*np.clip((h-.55)/.3,0,1)*np.clip((.92-h)/.05,0,1);c*=(1-.030*st)[...,None]
edge=np.clip(1-ao*2.6,0,1);c*=(1-.55*edge)[...,None]
# chips: along the foot of the doors, the wings behind the wheels, the lip of the tailgate
zone=np.clip(1-np.abs(h-.345)/.055,0,1)*((np.abs(x)>.6)&(u>.33)&(u<2.0))+1.0*np.clip(1-np.abs(h-.535)/.03,0,1)*((u>2.8)&(np.abs(x)<.60))+.55*np.clip((-.47-u)/.05,0,1)*np.clip(1-np.abs(h-.79)/.03,0,1)
k=vol(.0065,5)*.62+vol(.0022,6)*.38+vol(.03,7)*.75;v=k+zone*1.7-2.55
chip=np.clip(v/.10,0,1)*(zone>.02);rim=np.clip((v+.16)/.12,0,1)*(zone>.02)
c=c*(1-.55*rim[...,None])+hexc('#5a3a22')*(.55*rim[...,None]);prim=hexc('#a48d69')*(1+.10*vol(.004,8))[...,None];rust=np.clip(vol(.006,9)-.35,0,1);prim=prim*(1-rust[...,None]*.6)+hexc('#6e3f20')*(rust[...,None]*.6);c=c*(1-chip[...,None])+prim*chip[...,None]
c=np.where(M[...,None],c,base);Image.fromarray((np.clip(c,0,1)*255+.5).astype(np.uint8)[::-1]).save(d+'/paint_c.png');print('chips',float(chip[M].mean()))

# Light comes in at six windows: what is indoors is never as dark as its corners say.
m=np.asarray(Image.open(d+'/misc_ao.png').convert('L'))/255.
Image.fromarray(((.30+.70*m)*255).astype(np.uint8)).convert('RGB').save(d+'/misc_ao.png')
