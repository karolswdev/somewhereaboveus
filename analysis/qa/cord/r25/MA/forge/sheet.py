# sheet.py <out> <cols> <width> images...
import sys
from PIL import Image
o,c,w,*f=sys.argv[1:];c=int(c);w=int(w);im=[Image.open(x).convert('RGB') for x in f];im=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in im];rows=[im[k:k+c] for k in range(0,len(im),c)];H=[max(i.height for i in r) for r in rows];s=Image.new('RGB',(w*c,sum(H)));y=0
for r,h in zip(rows,H):
    for k,i in enumerate(r):s.paste(i,(k*w,y))
    y+=h
s.save(o,quality=92)
