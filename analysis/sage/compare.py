"""Pair the two Chrome renders at matched camera positions."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).parent
out=Image.new('RGB',(1696,1166),'#110e18')
d=ImageDraw.Draw(out)
def font(size,bold=False):
    return ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial'+(' Bold' if bold else '')+'.ttf',size)
for x,folder,title in [(32,'before','Before'),(864,'after','Revised')]:
    d.text((x,25),title,font=font(29,True),fill='#fdf1dd')
    for y,name in [(83,'sage-face'),(612,'sage')]:
        im=Image.open(root/folder/(name+'.jpg'))
        out.paste(im.resize((800,500),Image.Resampling.LANCZOS),(x,y))
d.text((32,1130),'STAR-HALO SAGE     /     OVOID TERRACE',font=font(17,True),fill='#dcb7b3')
d.text((1662,1130),'Chrome     ·     1970s Print',font=font(17),fill='#dcb7b3',anchor='ra')
out.save(root/'comparison.jpg',quality=96)
