"""Contact sheets for the Crown pass.
  python analysis/crown/sheet.py grid <folder> <out.jpg> [name ...]
  python analysis/crown/sheet.py pair <name> [<name> ...]   -> analysis/qa/crown/sheets/<name>.jpg
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
root=Path('analysis/qa/crown')
def tag(im,text):
    d=ImageDraw.Draw(im);d.rectangle((0,0,9+7*len(text),20),fill=(12,8,18));d.text((5,4),text,fill=(255,236,200))
def grid(folder,out,names,cols=4,w=640):
    files=[root/folder/(n+'.jpg') for n in names] if names else sorted((root/folder).glob('*.jpg'))
    h=w*9//16;rows=-(-len(files)//cols)
    sheet=Image.new('RGB',(cols*w,rows*h),(10,6,14))
    for i,f in enumerate(files):
        im=Image.open(f).convert('RGB').resize((w,h),Image.Resampling.LANCZOS);tag(im,f.stem)
        sheet.paste(im,((i%cols)*w,(i//cols)*h))
    sheet.save(out,quality=90)
def pair(name):
    a,b=(Image.open(root/k/(name+'.jpg')).convert('RGB') for k in ('before','after'))
    w,h=a.size;sheet=Image.new('RGB',(w*2+12,h),(10,6,14))
    tag(a,name+' · before');tag(b,name+' · after')
    sheet.paste(a,(0,0));sheet.paste(b,(w+12,0))
    (root/'sheets').mkdir(exist_ok=True);sheet.save(root/'sheets'/(name+'.jpg'),quality=92)
if sys.argv[1]=='grid':grid(sys.argv[2],sys.argv[3],sys.argv[4:])
else:
    for n in sys.argv[2:]:pair(n)
