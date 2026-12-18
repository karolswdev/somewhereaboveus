"""Resample whole frames into labeled comparisons. No crops or colour changes."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps
import json
root=Path(__file__).parent
out=root/'sheets'
out.mkdir(exist_ok=True)
def font(px):
    try:return ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf',px)
    except OSError:return ImageFont.truetype('DejaVuSans.ttf',px)
def layout(name,title,subtitle,views,n=2,w=688,ratio=9/16,paired=False):
    gap=18
    h=round(w*ratio)
    step=h+52
    extra=24 if paired else 0
    page=Image.new('RGB',(n*(w+gap)+gap+extra,124+step*((len(views)+n-1)//n)),'#100d19')
    d=ImageDraw.Draw(page)
    d.text((gap,19),title,fill='#ffdeb5',font=font(36))
    d.text((gap,72),subtitle,fill='#c9bed7',font=font(21))
    for j,(im,label) in enumerate(views):
        x=gap+j%n*(w+gap)+(extra if j%n>=2 else 0)
        y=119+j//n*step
        tile=ImageOps.contain(Image.open(root/im),(w,h),Image.Resampling.LANCZOS)
        assert abs(tile.width-w)<=1 and abs(tile.height-h)<=1,im
        page.paste(tile,(x,y))
        d.text((x+1,y+h+9),label,fill='#e39f96' if paired and j%2==0 else '#fdece5',font=font(18 if w>=360 else 16))
    page.save(out/(name+'.jpg'),quality=94,subsampling=0)
def pairs(name,folder,title,rows):
    views=[]
    for f,stem,label in rows:
        views.extend([(f'frames/{f:03d}.jpg',f'Film    /    00:{f:02d}.5'),(folder+'/'+stem+'.jpg',label)])
    layout(name,title,'Each pair shows the source on the left and live Chrome on the right.    /    Worn VHS',views,4,384,16/9,True)
pairs('spires','city','Neon Waterfall Spires',[
    (16,'017','Twin solar crowns'),(18,'016','Waterfalls through the mist'),
    (24,'024','Cloud promenade'),(26,'025','Obsidian walkers'),
    (37,'037','Flight between towers'),(38,'038','The seated pilot')])
pairs('chute','drop','Vertigo Sky-Chute',[
    (1,'01','1.3 s    /    Crest'),(3,'03','3.5 s    /    First fall'),
    (5,'04','4.4 s    /    Overlook'),(6,'05','5.3 s    /    Tower pass'),
    (7,'06','6.2 s    /    Cloud layer'),(8,'07','7.5 s    /    Banking')])
pairs('masks','masks','Fountain of Masks & Orange-Oculi Arcade',[
    (12,'012','The arcade'),(20,'020','Crescent headdress'),
    (28,'028','Ceramic chorus'),(29,'029b','Jets and glazed masks'),
    (32,'032','Splash-runners'),(34,'034','Sentinel with needle crown')])
pairs('apex','apex','A-Frame Cloud Gate & Penthouse Observatory',[
    (40,'040','Sage in the coral pod'),(41,'041','Plasma and sparks'),
    (42,'042','Pilgrims on the mirrored plinth'),(44,'044','Rotating prism'),
    (46,'046','A-frame and runway'),(50,'050','Cloud procession')])
data=json.load(open(root/'ride/audit.json'))
shots=[('ride/'+f'{i+1:02d}.jpg',f"{s['t']:.2f} s") for i,s in enumerate(data['shots'])]
shots.extend([('ride/landing.jpg','Strafe after landing'),('ride/hint.jpg','Crest cue'),('ride/flight.jpg','Independent flight at 55 m')])
layout('ride','Eighteen seconds through the skyline','Keyboard run with the normal camera    /    Frame times from the ride clock    /    Return lift and free flight below',shots,3,548)
layout('fountain','The harmonic fountain','From approach to resonance    /    Chrome, 1280 × 720',[
    ('masks/approach.jpg','Near the water'),('masks/answer1.jpg','First response to E'),
    ('masks/answer2.jpg','Counterpoint'),('masks/bow.jpg','The sentinel bows'),
    ('apex/before-key.jpg','Sage at rest'),('apex/after-key.jpg','Orb response to E')])
layout('gate','Above the cloud gate','E beneath the pendant    /    Transfer to the Disc    /    Walking through the gate lands on the bridge',[
    ('gate/'+k+'.jpg',label) for k,label in [('e-approach','On foot'),('e-1','Rise'),('e-2','The suspended sun'),
    ('e-3','Peak'),('e-4','Double exposure'),('e-5','Dissolve'),('e-disc','Free flight'),('walk','Grounded arrival')]])
layout('doors','One hundred and fourteen thresholds','Live destination images at 1.3 metres from each doorway',
    [(p,p.stem.replace('-','  →  ')) for p in sorted((root/'doors').glob('*.jpg'))],6,296)
