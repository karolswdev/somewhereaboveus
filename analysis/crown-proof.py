"""Assemble the Crown proof sheets and refresh the Atlas thumbnails.

  node analysis/crown.mjs after            (and `before`, from the original commit)
  python analysis/crown-proof.py

Reads analysis/qa/crown/{before,after}/*.jpg, writes analysis/qa/crown/NN-name.webp
and public/atlas/<id>.webp for the 26 original rooms. Needs Pillow.
"""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path('analysis/qa/crown')
zones = json.loads(Path('specs/world_architecture.json').read_text())['zones']
names = {z['id']: z['title'] for z in zones}
pairs = [
    ('mall', 'Arrival', 'mall mall-vitrine mall-mezzanine mall-disc'),
    ('arcade', 'After hours', 'arcade lobby suite wardrobe'),
    ('procession', 'The procession', 'procession curtain organ cathedral'),
    ('ritual', 'Reflections', 'ritual pool gallery'),
    ('valley', 'The high water', 'valley reservoir citadel gorge'),
    ('bubbles', 'Strange weather', 'bubbles spores desert park'),
    ('pyramids', 'Night music', 'pyramids forest temple'),
    ('canal', 'Above the clouds', 'canal villa cloud'),
]
grids = [
    ('resonance', 'Dream Resonance', 2, {
        'gorge-bow': 'Violet Rift · the moonbow spans water and portal',
        'desert-answer': 'Ochre Basin · the mirage sun',
        'temple-e': 'Chromatic Spires · auroral curtains',
        'ritual-answer': 'The Anointing · the golden floor halo',
        'bubbles-answer': 'Bubble Causeway · the iridescent wave',
        'spores-answer': 'Spore Metropolis · the bioluminescent swell'}),
    ('vitrines', 'The eight vitrines', 2, {
        'mall-atrium-vitrines': 'From mid-atrium, west',
        'mall-atrium-vitrines-right': 'From mid-atrium, east',
        'mall-vitrines-left': 'Porcelain mask and its golden halo',
        'mall-vitrines-right': 'Crimson Beam monolith · Spires maquette',
        'mall-vitrines-far': 'Twin Sun and Moon · Silver Cascade',
        'mall-vitrines-far-right': 'The four rose Pyramids',
        'mall-vitrine': 'Twin Sun and Moon at the glass',
        'mall-near': 'Indigo Vestment at the glass'}),
    ('memory', 'What Skymall remembers', 2, {
        'mall-convergence': 'Twin-Disc Harmonic Convergence',
        'mall-convergence-floor': 'Gold and rose cross the terrazzo',
        'mall-disc-seen': 'One disc awake · cobalt veil, golden core',
        'mall-constellation': 'Constellation of Memory in the sky-vault',
        'mall-witness': 'The witness on the far balcony',
        'mall-breath': 'The Arrival Breath'}),
    ('moments', 'Living moments', 2, {
        'arcade-sweep': 'Spectrum Arcade · the Prismatic Choir Sweep',
        'arcade-sweep-stair': 'The sweep reaches the rear stair',
        'organ-filaments': 'Prism Chapel · Starlight Filaments',
        'organ-note': 'Prism Chapel · halo rings at pitch',
        'pyramids-beams': 'Sea of Pyramids · the apex beams converge',
        'pyramids-beams-wide': 'The convergence from the meadow',
        'cloud-ribbons': 'City Above Clouds · rose-gold ribbons',
        'valley-threshold': 'A Magnetic Threshold'}),
    ('exteriors', 'Four exteriors mended', 2, {
        'canal-mid': 'Canal District · lit windows',
        'reservoir-outfall': 'Cascade Gardens · riveted bronze collars',
        'citadel-towers': 'Vesper Falls · alabaster urn braziers',
        'cloud-sea': 'City Above Clouds · layered cloud banks'}),
]
details = {'mall': 'Skymall  /  Arrival', 'mall-vitrine': 'A vitrine at the glass',
           'mall-mezzanine': 'The upper gallery', 'mall-disc': 'The awakened floor disc'}

def font(face, size):
    try:
        return ImageFont.truetype('/System/Library/Fonts/Supplemental/' + face + '.ttf', size)
    except OSError:
        return ImageFont.load_default(size=size)

body, heading = font('Arial', 22), font('Georgia', 41)
paper, gold, ink, rule = '#ffedda', '#e4a77b', '#120f1b', '#675046'

def still(folder, key, size):
    path = root / folder / (key + '.jpg')
    if not path.exists():
        raise SystemExit('missing ' + str(path))
    return Image.open(path).convert('RGB').resize(size, Image.Resampling.LANCZOS)

def page(number, title, height):
    sheet = Image.new('RGB', (2016, height), ink)
    draw = ImageDraw.Draw(sheet)
    draw.text((40, 20), f'{number:02d}   {title}', paper, heading)
    draw.text((1976, 38), 'S O M E W H E R E   A B O V E     /     C R O W N', gold, body, anchor='ra')
    draw.line((40, 91, 1976, 91), rule)
    return sheet, draw

number = 0
for slug, title, items in pairs:
    number += 1
    keys = items.split()
    sheet, draw = page(number, title, 166 + 608 * len(keys))
    draw.text((40, 106), 'cf66fd6  ·  before', gold, body)
    draw.text((1028, 106), 'Crown  ·  after', gold, body)
    for row, key in enumerate(keys):
        y = 146 + 608 * row
        sheet.paste(still('before', key, (948, 533)), (40, y))
        sheet.paste(still('after', key, (948, 533)), (1028, y))
        draw.text((40, y + 543), details.get(key) or names[key], paper, body)
    sheet.save(root / f'{number:02d}-{slug}.webp', quality=86, method=6)
    print('sheet', number, slug)
for slug, title, cols, shots in grids:
    number += 1
    keys = list(shots)
    rows = -(-len(keys) // cols)
    sheet, draw = page(number, title, 126 + 608 * rows)
    for i, key in enumerate(keys):
        x, y = 40 + 988 * (i % cols), 106 + 608 * (i // cols)
        sheet.paste(still('after', key, (948, 533)), (x, y))
        draw.text((x, y + 543), shots[key], paper, body)
    sheet.save(root / f'{number:02d}-{slug}.webp', quality=86, method=6)
    print('sheet', number, slug)

# The Atlas shows the 26 original rooms as they now stand.
original = [k for _, _, items in pairs for k in items.split() if k in names]
assert len(original) == 26, len(original)
for key in original:
    still('after', key, (416, 234)).save(Path('public/atlas') / (key + '.webp'), quality=88, method=6)
print('atlas', len(original))
