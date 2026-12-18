import numpy as np,json
from PIL import Image
from pathlib import Path
p=Path('analysis')
frames=sorted((p/'frames').glob('*.jpg'))
extras=sorted({k for z in json.load(open('specs/world_architecture.json'))['zones'] for k in z['frames'] if '/' in k})
frames.extend(p/src/'frames'/(k+'.jpg') for src,k in (label.split('/') for label in extras))
pal={}
hist=[]
for f in frames:
 portrait=f.parent.parent.name in ['second','spires']
 im=Image.open(f).resize((144,256) if portrait else (256,144))
 x=np.asarray(im).astype(float); y=x@[.2126,.7152,.0722]
 def hx(c):return '#%02x%02x%02x'%tuple(c.round().astype(int))
 def sample(x):return hx(np.median(x.reshape(-1,3),axis=0))
 lum=np.percentile(y,[1,5,50,95,99])
 q=im.quantize(8)
 colors=[hx(np.array(q.getpalette()[i*3:i*3+3])) for n,i in sorted(q.getcolors(),reverse=True)]
 pal[('' if f.parent==p/'frames' else f.parent.parent.name+'/')+f.stem]=dict(ceilingOrSkyBand=sample(x[4:44,49:95] if portrait else x[2:25,88:168]),shadow=sample(x[y<=lum[1]]),highlight=sample(x[y>=lum[-1]]),dominant=colors)
 if f.parent==p/'frames':hist.append(lum)
json.dump(pal,open(p/'colors.json','w'),indent=2)
print('percentiles',np.mean(hist,axis=0),np.median(hist,axis=0))
for z in json.load(open('specs/world_architecture.json'))['zones']:
 print(z['id'],*pal[z['frames'][0]].values())
from scipy.ndimage import gaussian_filter
for f in ['05','13a','43','54','59','61']:
 x=np.asarray(Image.open(p/'frames'/(f+'.jpg'))).astype('f')
 y=x[20:-20:2,20:-20:2]@np.array([.2126,.7152,.0722])
 blur=gaussian_filter(y,1)
 flat=(np.hypot(*np.gradient(blur))<2)&(y>32)
 print(f,'flat RMS residual/255',np.std((y-blur)[flat]),'extreme gradient',np.percentile(np.abs(np.diff(y)),99.95),'median saturation',np.median(x.max(axis=2)-x.min(axis=2)))
