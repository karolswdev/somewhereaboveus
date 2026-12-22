# compare.py <out.jpg> <row height> concept render [concept render ...]: side by side, view for view
import sys
from PIL import Image
o,h,*f=sys.argv[1:];h=int(h);W=1000;rows=[]
for a,b in zip(f[::2],f[1::2]):
    A,B=(Image.open(x).convert('RGB') for x in(a,b));t=round(A.height*W/A.width);A=A.resize((W,t),Image.LANCZOS)
    k=max(W/B.width,t/B.height);B=B.resize((round(B.width*k),round(B.height*k)),Image.LANCZOS);x=(B.width-W)//2;y=(B.height-t)//2;s=Image.new('RGB',(2*W,t));s.paste(A,(0,0));s.paste(B.crop((x,y,x+W,y+t)),(W,0));rows.append(s)
H=sum(r.height for r in rows);s=Image.new('RGB',(2*W,H));y=0
for r in rows:s.paste(r,(0,y));y+=r.height
if h and H>h:s=s.resize((round(2*W*h/H),h),Image.LANCZOS)
s.save(o,quality=90)
