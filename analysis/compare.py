import json,sys
from PIL import Image,ImageDraw,ImageOps
from pathlib import Path
out=Path('analysis/qa')/sys.argv[1]
zones=json.load(open('specs/world_architecture.json'))['zones']
for start in range(0,len(zones),8):
 im=Image.new('RGB',(1408,216*min(4,(len(zones)-start+1)//2)),'#111118')
 for j,z in enumerate(zones[start:start+8]):
  ref={'mall':'59','pool':'13a','gallery':'35','ritual':'31','forest':'44','pyramids':'10b','canal':'51','villa':'53','park':'10a','procession':'38','organ':'40'}.get(z['id'],z['frames'][0])
  x=j%2*704;y=j//2*216
  for i,f in enumerate([('analysis/'+ref.replace('/','/frames/') if '/' in ref else 'analysis/frames/'+ref)+'.jpg',out/(z['id']+'.jpg')]):
   if Path(f).exists():im.paste(ImageOps.pad(Image.open(f),(352,198),color="#111118"),(x+352*i,y))
  ImageDraw.Draw(im).text((x+4,y+198),ref+'   '+z['id'])
 im.save(out/('sheet'+str(start)+'.jpg'),quality=94)
