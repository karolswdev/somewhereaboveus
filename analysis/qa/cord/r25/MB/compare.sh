#!/bin/zsh
# compare.sh <thing> <out.jpg> <concept dir> <views dir> names... : concept beside model, view for view
exec ${PY:-python3} - "$@" <<'P'
import sys,os
from PIL import Image
t,o,c,v,*n=sys.argv[1:];s=Image.new('RGB',(2000,9000),(20,20,20));y=0
for k in n:
    a=Image.open(f'{c}/{k}.png').convert('RGB');b=Image.open(f'{v}/{k}.jpg').convert('RGB');h=round(a.height*1000/a.width);s.paste(a.resize((1000,h),Image.LANCZOS),(0,y));q=b.height*1000/b.width
    b=b.resize((round(1000*max(1,h/q)),round(max(q,h))),Image.LANCZOS);x=(b.width-1000)//2;z=(b.height-h)//2;s.paste(b.crop((x,z,x+1000,z+h)),(1000,y));y+=h
s.crop((0,0,2000,y)).save(o,quality=91)
P
