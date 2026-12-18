"""Lay out unretouched Chrome captures and decoded film samples."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json
base=Path(__file__).parent
out=base/'sheets'
out.mkdir(exist_ok=True)
ink='#f9ebdf'
accent='#e8a79a'
font=lambda sz,bold=False:ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial'+(' Bold' if bold else '')+'.ttf',sz)
def plate(title,sub,w,h):
    im=Image.new('RGB',(w,h),'#100e17')
    d=ImageDraw.Draw(im)
    d.text((32,24),title,fill=ink,font=font(33,True))
    d.text((32,72),sub,fill=accent,font=font(21))
    return im,d
def photo(im,path,x,y,w,h):
    source=Image.open(base/(path+'.jpg'))
    source.thumbnail((w,h),Image.Resampling.LANCZOS)
    im.paste(source,(x+(w-source.width)//2,y+(h-source.height)//2))
def compare(name,title,pairs,cols=2,w=360):
    h=w*16//9
    dx=2*w+38
    dy=h+75
    im,d=plate(title,'Left    /    second.webm                                     Right    /    Chrome     ·     1970s Print',dx*cols+32,128+dy*((len(pairs)+cols-1)//cols))
    for j,(t,label,path) in enumerate(pairs):
        x,y=32+j%cols*dx,118+j//cols*dy
        photo(im,'../second/frames/'+t,x,y,w,h)
        photo(im,path,x+w+6,y,w,h)
        d.text((x,y+h+12),f'{int(t)//60}:{int(t)%60:02}',font=font(22,True),fill=accent)
        d.text((x+85,y+h+12),label,font=font(22),fill=ink)
    im.save(out/(name+'.jpg'),quality=94)
def grid(name,title,sub,rows,cols=3,w=534):
    h=w*9//16
    dx=w+16
    dy=h+58
    im,d=plate(title,sub,dx*cols+48,126+dy*((len(rows)+cols-1)//cols))
    for j,(path,label) in enumerate(rows):
        x,y=32+j%cols*dx,118+j//cols*dy
        photo(im,path,x,y,w,h)
        d.text((x,y+h+10),label,font=font(20),fill=ink)
    im.save(out/(name+'.jpg'),quality=94)
places=[('087','Ovoid Terrace','terrace/087'),('089','Oval arcade','views/terrace-089'),('091','Tiled canal','terrace/091'),('119','Celestial World Disc','views/disc-119')]
beings=[('045','Star-Mantle Guide','views/terrace-mantle'),('005','Star-Halo Sage','terrace/sage'),('107','Coffered Cypress Maze','views/maze-107'),('110','Dome galleries','views/maze-110')]
compare('realms','Skymall    /    From the terrace to the stars',places)
compare('celestial','Skymall    /    The visitors and the labyrinth',beings)
compare('comparison','Skymall    /    The second film',places+beings,2,288)
views=json.loads((base/'robes/audit.json').read_text())['views']
hoods=[]
for angle,label in [('', 'Three-quarter view'),('-grazing','Grazing view')]:
    for k,fig in [('standing','Standing'),('stride','Walking'),('train','Trailing')]:
        hood=k+angle
        hoods.append(('robes/'+hood,f"{fig}    /    {views[hood]['nearestLip']*100:.1f} cm"))
grid('hoods','The cowl    /    Rolled oval rim','Distances to the nearest sampled lip vertex    ·    4,616 triangles per robe',hoods)
grid('eyes','The hidden faces    /    Light and occlusion','5 of 103 figures    ·    One blink in Processional Way and a second encounter in Skymall',[
('robes/eyes-'+n,lab) for n,lab in [('medium','Processional Way'),('slip','Occlusion behind the lip'),('resonance','Dream Resonance'),('open','Open'),('closing','Closing'),('blink','Closed'),('reopen','Open again'),('stride','A walking pilgrim in Skymall')]],4,432)
grid('water','The Bathers    /    One immersion','Chrome    ·    The camera stays in place during the dip. Times follow the world clock.',[('bathers/start','Pool arrival'),('bathers/above','Independent wakes')]+[('bathers/dip-'+t,t+' s    /    '+label) for t,label in [('3.7','Glide'),('5.3','Descent'),('6.65','Shoulders submerged'),('7.8','Residual rings'),('8.85','Breaking the surface'),('9.12','Rising droplets'),('9.45','Spreading foam'),('9.8','Wake'),('10.55','Wet cloth'),('12','Buoyancy')]],3)
grid('flight','Lucid Levitation    /    The Celestial World Disc','Chrome    ·    Walk the causeway or leave it with L. Descend below the rim with Q.',[(p,l) for p,l in [('views/disc-lookout','Approach'),('travel/departure','Departure with L'),('travel/orbit','Passing the ocean planet'),('views/disc-underside','Underside'),('views/disc-above','Over the rim'),('views/disc-surface','Meadow')]])
grid('routes','Dream Drift    /    Three continuous paths','Chrome    ·    Frames at one fifth intervals along each spline',[('travel/'+scene+'-drift-'+str(i),label+'    /    '+str(i*20)+'%') for scene,label in [('terrace','Terrace'),('disc','Disc'),('maze','Maze')] for i in range(1,5)],4,430)
grid('mirages','Mirages    /    Fourteen new thresholds','Chrome    ·    Each portal viewed from 1.3 m away', [('doors/'+a+'-'+b,a.title()+'   →   '+b.title()) for x,y in [('cloud','terrace'),('mall','terrace'),('gallery','terrace'),('terrace','disc'),('curtain','disc'),('disc','maze'),('maze','mall')] for a,b in [(x,y),(y,x)]],4,392)
grid('gestures','Dream Resonance    /    The two visitors','Chrome    ·    The sage bows. The guide answers with light.',[('robes/'+n,k) for n,k in [('sage','Watching'),('sage-bow','Bow'),('guide-orbit','In orbit'),('guide-song','Luminous response')]],2,688)
