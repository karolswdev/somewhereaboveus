"""Arrange original decoded film frames and unretouched Chrome captures."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps
import json
root=Path(__file__).parent
out=root/'sheets'
out.mkdir(exist_ok=True)
fontdir=Path('/System/Library/Fonts/Supplemental')
def font(px):
    try:return ImageFont.truetype(str(fontdir/'Arial.ttf'),px)
    except OSError:return ImageFont.truetype('DejaVuSans.ttf',px)
def layout(name,title,subtitle,views,n=2,w=688,ratio=9/16):
    gap=18
    h=round(w*ratio)
    step=h+49
    page=Image.new('RGB',(n*(w+gap)+gap,124+step*((len(views)+n-1)//n)),'#100d19')
    d=ImageDraw.Draw(page)
    d.text((gap,19),title,fill='#ffdeb5',font=font(36))
    d.text((gap,72),subtitle,fill='#c9bed7',font=font(21))
    for j,(im,label) in enumerate(views):
        x=gap+j%n*(w+gap)
        y=119+j//n*step
        page.paste(ImageOps.contain(Image.open(root/im),(w,h),Image.Resampling.LANCZOS),(x,y))
        d.text((x+1,y+h+7),label,fill='#fdece5',font=font(19 if w>405 else 16))
    page.save(out/(name+'.jpg'),quality=94,subsampling=0)
for scene,title,rows in [
 ('hall','Hall of Emergence',[(12,'The silent assembly'),(18,'Split ceremonial disc'),(33,'Upper gallery beneath the moon'),(45,'Porcelain witness'),(185,'Light through the clerestory'),(190,'Three lights in the vault')]),
 ('forest','Forest Sanctum of Crimson Beams',[(106,'Fluted pavilions and ember oculi'),(86,'The silent craft'),(89,'Procession from the rock tunnel'),(121,'Niche in the pyramid'),(128,'Midnight circle'),(134,'Crimson shafts in the pine canopy')]),
 ('weir','Cascade Gardens',[(159,'Monolith and spillway on the opposite bank')])]:
    pairs=[]
    for f,caption in rows:
        key=f'{f:03d}.jpg'
        pairs.extend([('frames/'+key,f'{f//60:02d}:{f%60:02d}.5   /   EMERGE'),(scene+'/'+key,caption)])
    layout(scene,title,'Film frames on the left    /    Live Chrome on the right    /    Worn VHS',pairs)
arc=json.load(open(root/'ascent/audit.json'))
shots=[('ascent/00.jpg','E at the centre of the split disc')]
for i,row in enumerate(arc['stills']):
    name='Hall' if row['id']=='emerge' else 'Disc'
    shots.append((f'ascent/{i+1:02}.jpg',f"{row['t']:.2f} s    /    {name}    /    {row['speed']:.2f}×    /    y {row['xyz'][1]:.1f} m"))
shots.extend([('ascent/12.jpg','After handoff    /    Strafe right'),('ascent/anoint.jpg','The Anointing    /    L and rise'),('ascent/whisper.jpg','Later visit    /    Once per session')])
layout('ascent','Ascendancy','Continuous keyboard run through the first thirteen views    /    Alternate trigger and intertitle below',shots,3,548)
layout('optics','Analog Deck','Same position in Skymall    /    Chrome at 1280 × 720',[
 ('optics/title.jpg','Opening intertitle'),('optics/vhs.jpg','Worn VHS    /    default'),('optics/print.jpg','1970s Print'),('optics/clean.jpg','Clean')])
gates=sorted((root/'doors').glob('*.jpg'))
layout('gates','One hundred thresholds','Destination exposures at 1.3 metres    /    Measured in live Chrome',[(p,p.stem.replace('-','  →  ')) for p in gates],5,316)
