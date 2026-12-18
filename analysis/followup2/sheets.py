"""Mount original Chrome captures and plot the isolated score measurements."""
import json,csv,math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
base=Path(__file__).parent
ink='#f6efdb'
muted='#c9bdcb'
amber='#f1b58b'
mint='#8ee2d2'
def face(file,sz):
 try:return ImageFont.truetype('/System/Library/Fonts/Supplemental/'+file+'.ttf',sz)
 except OSError:return ImageFont.load_default(sz)
title=face('Georgia',33)
label=face('Arial Bold',16)
small=face('Arial',15)
def canvas(w,h,heading):
 im=Image.new('RGB',(w,h),'#15111d')
 d=ImageDraw.Draw(im)
 d.text((25,19),heading,font=title,fill=ink)
 return im,d
def sheet(name,heading,cols,rows,wh):
 w,h=wh
 im,d=canvas((w+12)*len(cols)+38,122+(h+49)*len(rows),heading)
 for i,c in enumerate(cols):d.text((25+i*(w+12),76),c,font=label,fill=amber)
 for j,(k,entries) in enumerate(rows):
  y=110+j*(h+49)
  for i,spec in enumerate(entries):
   filename,crop=spec if isinstance(spec,tuple) else (spec,None)
   a=Image.open(base/(filename+'.png')).convert('RGB')
   if crop:a=a.crop((*crop,crop[0]+w,crop[1]+h))
   if a.size!=(w,h):a=a.resize((w,h),Image.Resampling.LANCZOS)
   im.paste(a,(25+(w+12)*i,y))
  d.text((25,y+h+9),k,font=small,fill=muted)
 im.save(base/(name+'.jpg'),quality=96,subsampling=0)
def pairs(name,heading,items,wh=(768,432)):
 sheet(name,heading,['Before','After'],[(k,['before/'+v,'after/'+v]) for k,v in items],wh)
pairs('desktop','Analog Deck    /    Desktop', [('Valley of Spires','deck-valley-1280'),('Skymall','deck-mall-1280')],(960,540))
sheet('phone','Analog Deck    /    Touch',['Valley before','Valley after','Skymall before','Skymall after'],[('390 × 844    /    Tap to open', [phase+'/deck-'+k+'-390' for k in ['valley','mall'] for phase in ['before','after']])],(390,844))
pairs('sky','Atmosphere    /    The lunar limb and solar disc',[(k,v+'-sky') for k,v in [('Moonrise Villa','villa'),('Sea of Pyramids','pyramids'),('City Above Clouds','cloud')]])
pairs('passage','Valley of Spires    /    0.70 m from the threshold',[('1970s Print','threshold'),('Clean Digital','threshold-clean')])
pairs('twilight','Twilight    /    Sky and mist',[('Canal District','canal-sky'),('Violet Rift','gorge-sky'),('Sea of Pyramids','pyramids'),('Silver Pools','gallery')])
sheet('presets','Transfer    /    Fixed time and viewpoint',['1970s Print','Worn VHS','Clean'],[(k,['after/'+v+m for m in ['','-vhs','-clean']]) for k,v in [('Valley of Spires','valley'),('Skymall','mall')]],(624,351))
sheet('texture','Transfer    /    Native pixel crops',['Previous Print','Revised Print','Worn VHS','Clean'],[(k,[(folder+v+suffix,xy) for folder,suffix in [('before/',''),('after/',''),('after/','-vhs'),('after/','-clean')]]) for k,v,xy in [('Valley sky','valley',(110,6)),('Skymall oculus','mall',(436,46)),('Pilgrims','valley',(287,337))]],(406,214))
report=json.loads((base/'music.json').read_text())
if 'all' not in report:quit()
data=[(float(d['audioTime']),float(d['musicPeak'])) for d in csv.DictReader(open(base/'peaks.csv')) if float(d['audioTime'])>=2]
im,d=canvas(1500,895,'Music continuity    /    Isolated stereo peaks')
d.text((26,72),'Every point covers 100 ms. Vertical bands mark live transitions. The dotted line marks the 0.005 acceptance threshold.',font=small,fill=muted)
def chart(top,start,stop,series,live=False):
 x=lambda t:110+1345*(t-start)/(stop-start)
 y=lambda p:top-93*math.log10(max(.001,p))
 if live:
  for row in report['travel']:
   d.rectangle((x(row['start']),top,x(row['arrived']),top+279),fill='#483341' if row['kind']=='atlas' else '#243c42')
 for val in [1,.1,.01,.005,.001]:
  d.text((88,y(val)),str(val),anchor='rm',font=small,fill=amber if val==.005 else muted)
  if val==.005:
   for i in range(110,1455,12):d.line((i,y(val),i+6,y(val)),fill=amber,width=2)
  else:d.line((110,y(val),1455,y(val)),fill='#453747')
 for t in (range(10,int(stop)+1,10) if live else range(59,71)):
  d.text((x(t),top+300),str(t)+' s',font=small,fill=muted,anchor='mm')
 for rows,col in series:
  d.line([(x(t),y(p)) for t,p in rows],fill=col,width=2 if live else 3)
d.text((110,117),'LIVE     /     Atlas and physical gates',font=label,fill=mint)
chart(153,2,data[-1][0],[(data,mint)],True)
d.text((110,515),'OFFLINE     /     First section change',font=label,fill=ink)
series=[]
for i,(phase,col) in enumerate([('before',amber),('after',mint)]):
 d.text((1150+i*126,515),phase.upper(),font=label,fill=col)
 series.append(([(d['t'],d['peak']) for d in json.loads((base/(phase+'-bridge.json')).read_text())],col))
chart(555,59,70,series)
im.save(base/'music.png')
