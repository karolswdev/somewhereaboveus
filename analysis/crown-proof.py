"""Assemble paired captures and publish only the 26 in-game thumbnails.

Capture the unmodified worktree with CROWN_ROOT=/path/to/main node analysis/crown.mjs before
and the feature worktree with node analysis/crown.mjs after. Run this file with Pillow.
"""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path('analysis/qa/crown')
zones = json.loads(Path('specs/world_architecture.json').read_text())['zones']
names = {z['id']: z['title'] for z in zones}
sections = [
    ('Arrival', 'mall vitrine mezzanine harmonic'),
    ('After hours', 'arcade lobby suite wardrobe'),
    ('The procession', 'procession curtain organ cathedral'),
    ('Reflections', 'ritual pool gallery'),
    ('The high water', 'valley reservoir citadel gorge'),
    ('Strange weather', 'bubbles spores desert park'),
    ('Night music', 'pyramids forest temple'),
    ('Above the clouds', 'canal villa cloud'),
]
details = {'mall':'Skymall  /  Arrival', 'vitrine':'The prism astrolabe',
           'mezzanine':'The upper gallery', 'harmonic':'The awakened floor disc'}

def font(face, size):
    try:
        return ImageFont.truetype('/System/Library/Fonts/Supplemental/'+face+'.ttf', size)
    except OSError:
        return ImageFont.load_default(size=size)

body, heading = font('Arial', 22), font('Georgia', 41)
paper, gold = '#ffedda', '#e4a77b'
for number, (title, items) in enumerate(sections, 1):
    keys = items.split()
    sheet = Image.new('RGB', (2016, 166+608*len(keys)), '#120f1b')
    draw = ImageDraw.Draw(sheet)
    draw.text((40, 20), f'{number:02d}   {title}', paper, heading)
    draw.text((1976, 38), 'S O M E W H E R E   A B O V E     /     C R O W N', gold, body, anchor='ra')
    draw.line((40, 91, 1976, 91), '#675046')
    for column, state in enumerate(['before','after']):
        left = 40+976*column
        draw.text((left, 107), state.upper(), gold, body)
        for row, key in enumerate(keys):
            y = 148+608*row
            image = Image.open(root/state/(key+'.jpg'))
            assert image.size == (1280,720)
            sheet.paste(image.resize((960,540),Image.Resampling.LANCZOS),(left,y))
            if column == 0:
                draw.text((left,y+552),details.get(key,names.get(key)),paper,body)
            elif key in names:
                image.resize((416,234), Image.Resampling.LANCZOS).save(
                    Path('public/atlas')/(key+'.webp'), quality=90)
    sheet.save(root/f'{number:02d}-{keys[0]}.webp', quality=89, method=5)

def extras(filename, title, rows):
    sheet = Image.new('RGB',(2016,128+608*len(rows)),'#120f1b')
    draw = ImageDraw.Draw(sheet)
    draw.text((40,20),title,paper,heading)
    draw.line((40,91,1976,91),'#675046')
    for row, pair in enumerate(rows):
        for col, (file,label) in enumerate(pair):
            left, y = 40+col*976, 120+row*608
            img = Image.open(root/'after'/(file+'.jpg'))
            sheet.paste(img.resize((960,540),Image.Resampling.LANCZOS),(left,y))
            draw.text((left,y+552),label,paper,body)
    sheet.save(root/filename,quality=89,method=5)

echoes = ['ritual','spores','bubbles','desert','gorge','temple']
extras('09-resonance.webp','09   Dream Resonance   /   E',
       [[(k+'-echo',names[k]) for k in echoes[i:i+2]] for i in range(0,6,2)])
labels = ['The pyramid diorama','The floating vestment','The prism astrolabe','The porcelain mask',
          'The twilight world','The silver cascade','The spires maquette','The crimson beam']
extras('10-vitrines.webp','10   Skymall   /   The eight vitrines',
       [[('case'+str(i),labels[i]) for i in [j,j+1]] for j in range(0,8,2)])
