#!/bin/zsh
# concept beside model, view for view
cd ${0:h}; S=${WORK:-/tmp/car};O=$S/v
SIZE=1536x1024 node shoot.mjs $O 'f=model.glb&exp=.85&wipe=0&floor=%23737270&bg=%23a9a9a6' hero:2.15,1.22,2.55:.10,.60,-.52:42 
SIZE=1536x1024 node shoot.mjs $O 'f=model.glb&exp=.85&wipe=0&floor=%23808080' threequarter-back:2.75,1.12,-4.55:.02,.60,-1.45:33
SIZE=1902x827 node shoot.mjs $O 'f=model.glb&exp=.85&wipe=0&hide=none' side:9,.77,-1.21:0,.77,-1.21:20:.845
SIZE=1402x1122 node shoot.mjs $O 'f=model.glb&exp=.85&wipe=0' front:0,.715,9:0,.715,0:20:.776 back:0,.715,-12:0,.715,0:20:.77
SIZE=1536x1024 node shoot.mjs $O 'f=model.glb&exp=1.05&bg=%23c4c8cc' interior-back-seat:0,1.22,-2.12:0,.95,-.7:52
${PY:-python3} - <<'P'
import os
from PIL import Image
S=os.environ.get('WORK','/tmp/car')+'/v/';C='concepts/car/'
s=Image.new('RGB',(2000,4200),(20,20,20));y=0
for n in('hero','threequarter-back','side','front','back','interior-back-seat'):
    a=Image.open(C+n+'.png').convert('RGB');b=Image.open(S+n+'.png').convert('RGB');h=round(a.height*1000/a.width);s.paste(a.resize((1000,h)),(0,y));s.paste(b.resize((1000,round(b.height*1000/b.width))),(1000,y));y+=h
s.crop((0,0,2000,y)).save('compare.jpg',quality=92)
P
