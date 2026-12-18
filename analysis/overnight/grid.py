# Tile custom stills into one sheet:  .venv/bin/python analysis/overnight/grid.py <folder> [cols]
import sys,glob
from PIL import Image
d='analysis/qa/overnight/'+sys.argv[1];cols=int(sys.argv[2]) if len(sys.argv)>2 else 3
fs=sorted(glob.glob(d+'/*-c[0-9]*.jpg'),key=lambda f:int(f.rsplit('-c',1)[1][:-4]))
rows=-(-len(fs)//cols);s=Image.new('RGB',(640*cols,360*rows))
for n,f in enumerate(fs):s.paste(Image.open(f).resize((640,360),Image.LANCZOS),(n%cols*640,n//cols*360))
s.save(d+'/sheet.jpg',quality=84)
