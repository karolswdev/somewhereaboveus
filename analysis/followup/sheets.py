"""Mount unretouched Chrome captures beside the extracted frame or control."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import json
base=Path(__file__).parent
out=base/'sheets'
out.mkdir(exist_ok=True)
font=Path('/System/Library/Fonts/Supplemental')
def face(file,size):
 try:return ImageFont.truetype(str(font/(file+'.ttf')),size)
 except OSError:return ImageFont.load_default(size)
title=face('Georgia',32)
label=face('Arial Bold',16)
small=face('Arial',16)
zones={z['id']:z for z in json.load(open('specs/world_architecture.json'))['zones']}
def board(name,heading,columns,rows,w=592,crop=False):
 h=w*9//16 if not crop else 218
 pad=30;gap=10
 image=Image.new('RGB',(w*len(columns)+2*pad+(len(columns)-1)*gap,120+(h+56)*len(rows)),'#130f1b')
 d=ImageDraw.Draw(image)
 d.text((pad,21),heading,font=title,fill='#fff5dc')
 for n,head in enumerate(columns):d.text((pad+n*(w+gap),79),head,font=label,fill='#fbb496')
 for j,(row,paths) in enumerate(rows):
  y=110+j*(h+56)
  for n,path in enumerate(paths):
   if crop:
    path,(x,y0)=path
    shot=Image.open(base/path).crop((x,y0,x+w,y0+h))
   else:shot=Image.open(base/path).resize((w,h),Image.Resampling.LANCZOS)
   image.paste(shot,(pad+n*(w+gap),y))
  d.text((pad,y+h+9),row,font=small,fill='#e8dfed')
 image.save(out/(name+'.jpg'),quality=96,subsampling=0)
for name,heading,pairs in [
 ('landscape','Landscapes    /    Light and distance',[('05','valley'),('10b','pyramids'),('09','desert'),('06','reservoir')]),
 ('architecture','Architecture    /    Openings and reflected light',[('59','mall'),('13a','pool'),('35','gallery'),('53','villa')]),
 ('ceremony','Ceremony    /    Scale and atmosphere',[('01','citadel'),('60','cathedral'),('40','organ'),('38','procession')]),
 ('skyline','Silhouettes    /    Signage, lamps and skylights',[('10a','park'),('63','cloud'),('55','temple'),('54','mall')])]:
 board(name,heading,['Source frame','Previous build','Revised build   /   1970s Print'],[(f"{f}    {zones[k]['title']}",[f'../frames/{f}.jpg',f'../qa/final/{k}.jpg',f'../qa/overhaul/{k}.jpg']) for f,k in pairs])
ids=['mall','gallery','pool','temple','valley']
cols=['Clean Digital','1970s Print','Worn VHS']
modes=['digital','print','vhs']
board('optics','Analog Deck    /    Matched camera and time',cols,[(zones[k]['title'],[f'optics/{k}-{m}.jpg' for m in modes]) for k in ids])
board('grain','Transfer    /    Native pixels',cols,[(zones[k]['title'],[(f'optics/{k}-{m}.jpg',xy) for m in modes]) for k,xy in zip(ids,[(480,59),(420,36),(470,301),(25,298),(200,391)])],480,True)
board('bloom','Optical scatter    /    Same exposure and transfer',['Bloom and halation both at zero','Default bloom and halation'],[(zones[k]['title'],[f'optics/{k}-{m}.jpg' for m in ['unlit','print']]) for k in ids],736)
report=json.load(open(base/'inspection.json'))
sky=report['sky']
board('sky','Celestial bodies    /    Translation and rotation',['Initial bearing','Forward, bearing held','Yaw +12.9 degrees'],[(zones[k]['title'],[f'sky/{k}-{m}.jpg' for m in ['start','walk','turn']]) for k in sky])
for i,details in enumerate([[('threshold','Skymall vestibule'),('monolith','Valley jamb'),('pillar','Skymall pier')],[('cylinder','Round column'),('tiles','Silver Pools coping'),('terrazzo','Brass inlay and terrazzo')]]):
 board('materials'+str(i+1),'Surface inspection    /    '+str(i+1),['Clean Digital','1970s Print'],[(f"{label}    /    {report['distance'][k]['metres']:.2f} m",[f'detail/{k}-{m}.jpg' for m in ['digital','print']]) for k,label in details],768)
board('motion','Depth and movement',['View A','View B'],[
 ('Portal lining and vapor    /    Across the opening',['detail/threshold-digital.jpg','detail/threshold-reverse.jpg']),
 ('Valley pilgrims and cast shadows    /    16 seconds apart',['motion/valley-1.jpg','motion/valley-17.jpg']),
 ('Pillar shadow    /    Before and after interpolation',['pillar-before-filter.jpg','detail/pillar-digital.jpg'])],768)
rows=[
 ('05','valley','detail/greeter.jpg','detail/falls.jpg'),
 ('35','gallery','detail/flume.jpg','detail/curtain.jpg'),
 ('59','mall','detail/oculus.jpg','detail/passage.jpg'),
 ('10b','pyramids','../qa/exterior-close/pyramids-stone.jpg','../qa/exterior-close/pyramids-mist.jpg'),
 ('13a','pool','../qa/new-inside/pool-weir.jpg','../qa/new-inside/pool-robes.jpg')]
board('details','Sculpture    /    Closer views',['Source frame','Study A','Study B'],[(f"{f}    {zones[k]['title']}",[f'../frames/{f}.jpg',a,b]) for f,k,a,b in rows])
