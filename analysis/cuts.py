import numpy as np
from PIL import Image,ImageDraw
from pathlib import Path
import subprocess as sp,json,sys
p=Path(__file__).parent
n=(p/'samples.rgb').stat().st_size//(144*256*3)
x=np.memmap(p/'samples.rgb',mode='r',dtype='uint8',shape=(n,144,256,3))
d=np.abs(np.diff(x[:,::3,::3].astype('f'),axis=0)).mean((1,2,3))
s=[0]+[int(i+1) for i in np.where(d>28)[0] if d[i]==max(d[max(0,i-5):i+6])]
print(n,len(s),[(i/4,round(float(d[i-1]))) for i in s])
s+=[n]
def grid(ids,file,cols=6):
 im=Image.new('RGB',(256*cols,162*((len(ids)+cols-1)//cols)));dr=ImageDraw.Draw(im)
 for j,i in enumerate(ids):
  a,b=(j%cols)*256,(j//cols)*162
  im.paste(Image.fromarray(x[i]),(a,b));dr.text((a+2,b+144),f'{j+1}     {i/4:.2f}s')
 im.save(p/(file+'.jpg'),quality=92)
grid([(a+b)//2 for a,b in zip(s,s[1:])],'cuts')
grid(range(2,n,16),'timeline')
if len(sys.argv)>1:
 ids=[(a+b)//2 for a,b in zip(s,s[1:])]
 (p/'cuts.json').write_text(json.dumps([dict(start=a/4,end=b/4,frame=i/4) for a,b,i in zip(s,s[1:],ids)],indent=2))
 for j,i in enumerate(ids):
  sp.run(['ffmpeg','-loglevel','error','-y','-ss',str(i/4),'-i','inputs/World-Input.webm','-frames:v','1','-q:v','2',str(p/'frames'/f'{j+1:02}.jpg')],check=True)
