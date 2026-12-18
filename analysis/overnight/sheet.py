# Contact sheets of a sweep folder: one 3x2 sheet per realm.
#   .venv/bin/python analysis/overnight/sheet.py <folder> [id ...]
import sys,glob,os
from PIL import Image
folder='analysis/qa/overnight/'+sys.argv[1]
ids=sorted({os.path.basename(f).rsplit('-',1)[0] for f in glob.glob(folder+'/*-*.jpg')})
if len(sys.argv)>2: ids=[i for i in ids if i in sys.argv[2:]]
os.makedirs(folder+'/sheets',exist_ok=True)
for i in ids:
    fs=[f for k in ['back','up','mid','mid2','high','down'] for f in [f'{folder}/{i}-{k}.jpg'] if os.path.exists(f)]
    if not fs: continue
    W,H=640,360
    s=Image.new('RGB',(W*3,H*2))
    for n,f in enumerate(fs): s.paste(Image.open(f).resize((W,H),Image.LANCZOS),(n%3*W,n//3*H))
    s.save(f'{folder}/sheets/{i}.jpg',quality=80)
print(len(ids),'sheets')
