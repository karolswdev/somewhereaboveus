from PIL import Image
from pathlib import Path
import sys
out=Path('public/atlas')
out.mkdir(exist_ok=True)
for p in Path('analysis/qa/'+sys.argv[1]).glob('*.jpg'):
 if not p.name.startswith('sheet'):
  Image.open(p).resize((416,234),Image.Resampling.LANCZOS).save(out/(p.stem+'.webp'),quality=88)
