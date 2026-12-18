# Before/after sheet: top row before, bottom row after.
#   .venv/bin/python analysis/overnight/pair.py <out-name> <before.jpg,...> <after.jpg,...>
import sys
from PIL import Image
d='analysis/qa/overnight/'
b=sys.argv[2].split(',');a=sys.argv[3].split(',');n=max(len(a),len(b));W,H=480,270
s=Image.new('RGB',(W*n,H*2))
for row,fs in enumerate([b,a]):
    for i,f in enumerate(fs):s.paste(Image.open(d+f).resize((W,H),Image.LANCZOS),(i*W,row*H))
import os;os.makedirs(d+'shots',exist_ok=True)
s.save(d+'shots/'+sys.argv[1]+'.jpg',quality=78);print(d+'shots/'+sys.argv[1]+'.jpg')
