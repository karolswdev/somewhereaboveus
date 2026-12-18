"""Refresh the Realm Atlas thumbnails from the Crown stills.
  python analysis/crown/atlas.py [id ...]     (default: every still in after/)
Reads analysis/qa/crown/after/<id>.jpg and writes public/atlas/<id>.webp.
"""
import json, sys
from pathlib import Path
from PIL import Image
zones=[z['id'] for z in json.load(open('specs/world_architecture.json'))['zones']]
src,out=Path('analysis/qa/crown/after'),Path('public/atlas')
for zone in sys.argv[1:] or zones:
    still=src/(zone+'.jpg')
    if zone in zones and still.exists():
        Image.open(still).convert('RGB').resize((416,234),Image.Resampling.LANCZOS).save(out/(zone+'.webp'),quality=88)
        print('atlas',zone)
