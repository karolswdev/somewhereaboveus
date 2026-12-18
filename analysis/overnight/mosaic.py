# One mosaic of a single view kind across all realms.
#   .venv/bin/python analysis/overnight/mosaic.py <folder> <kind>
import sys,json
from PIL import Image
d='analysis/qa/overnight/'+sys.argv[1]+'/';k=sys.argv[2]
ids=[z['id'] for z in json.load(open('specs/world_architecture.json'))['zones']]
W,H,C=384,216,5
s=Image.new('RGB',(W*C,H*(-(-len(ids)//C))))
for n,i in enumerate(ids):
    try:s.paste(Image.open(f'{d}{i}-{k}.jpg').resize((W,H),Image.LANCZOS),(n%C*W,n//C*H))
    except FileNotFoundError:pass
s.save(f'{d}mosaic-{k}.jpg',quality=84);print(', '.join(f'{n+1}:{i}' for n,i in enumerate(ids)))
