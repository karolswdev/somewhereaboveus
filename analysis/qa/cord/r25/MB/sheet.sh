#!/bin/zsh
# sheet.sh <out> <cols> imgs...
exec ${PY:-python3} - "$@" <<'P'
import sys
from PIL import Image
o,c,*f=sys.argv[1:];c=int(c);im=[Image.open(x).convert('RGB') for x in f];w=1000 if c>1 else 1800
im=[i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) for i in im];h=max(i.height for i in im);s=Image.new('RGB',(w*c,h*(-(-len(im)//c))))
for k,i in enumerate(im):s.paste(i,(k%c*w,k//c*h))
s.save(o,quality=92)
P
