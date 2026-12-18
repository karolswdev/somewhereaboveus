"""Compare every opening still with its Atlas thumbnail, by mean AND by peak.

  PORT=5193 node analysis/crown/shots.mjs ovn        # writes analysis/qa/crown/ovn/<id>.jpg
  .venv/bin/python analysis/overnight/atlas-drift.py

A room has drifted from its thumbnail when the peak is well above grain
(about 12 of 255 after a 2 px blur), even if the mean is tiny: a small hot
highlight barely moves the mean. Refresh with --refresh <id> ...
"""
import glob,os,sys
from PIL import Image,ImageChops,ImageStat,ImageFilter
if '--refresh' in sys.argv:
    for i in sys.argv[sys.argv.index('--refresh')+1:]:
        Image.open(f'analysis/qa/crown/ovn/{i}.jpg').convert('RGB').resize((416,234),Image.LANCZOS).save(f'public/atlas/{i}.webp','WEBP',quality=88,method=6)
        print('refreshed',i)
rows=[]
for p in sorted(glob.glob('analysis/qa/crown/ovn/*.jpg')):
    i=os.path.basename(p)[:-4];t=f'public/atlas/{i}.webp'
    if not os.path.exists(t):continue
    a=Image.open(p).convert('RGB').resize((416,234),Image.LANCZOS).filter(ImageFilter.GaussianBlur(2))
    b=Image.open(t).convert('RGB').filter(ImageFilter.GaussianBlur(2))
    d=ImageChops.difference(a,b)
    rows.append((max(e[1] for e in d.getextrema()),sum(ImageStat.Stat(d).mean)/3,i))
for peak,mean,i in sorted(rows,reverse=True):
    print(f'{i:11s} peak {peak:3d}  mean {mean:.2f}{"   DRIFTED" if peak>12 else ""}')
