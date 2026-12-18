"""Arrange unedited browser captures for review."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import json
base=Path(__file__).parent
def font(name,size):
    try:return ImageFont.truetype('/System/Library/Fonts/Supplemental/'+name+'.ttf',size)
    except OSError:return ImageFont.load_default(size)
def sheet(name,title,rows,w=558):
    n=len(rows[0][1])
    h=w*9//16
    img=Image.new('RGB',(42+(w+12)*n,84+(h+56)*len(rows)),'#16131e')
    d=ImageDraw.Draw(img)
    d.text((26,19),title,fill='#fdf5db',font=font('Georgia',32))
    for j,(label,paths) in enumerate(rows):
        y=75+j*(h+56)
        d.text((27,y),label,fill='#e8be9f',font=font('Arial Bold',16))
        for i,path in enumerate(paths):
            shot=Image.open(base/path)
            img.paste(shot.resize((w,h),Image.Resampling.LANCZOS),(27+i*(w+12),y+27))
    img.save(base/(name+'.jpg'),quality=94)
sheet('drift','Dream Drift',[(label,['drift/'+p+'.jpg' for p in paths]) for label,paths in [
    ('Mid-room start   /   Joining the route   /   On the route',['mid-room','joining','joined']),
    ('Fading   /   Uninterrupted view   /   Mouse movement',['fading','cinema','revealed']),
    ('Fading again   /   Key press   /   Back on foot',['fading-again','key','takeover'])]],488)
walks=json.load(open(base/'cloth/cloth.json'))['walks']
sheet('stride','Distance-driven stride',[
    (name+'     /     '+'    ·    '.join(f"{frame['t']:.2f} s" for frame in walks[id]),
    [f'cloth/{id}{i}.png' for i in range(6)]) for name,id in [('Skymall','mall'),('Evapopark','park'),('Valley of Spires','valley')]],312)
sheet('cloth','Vestments and draped figures',[(a,['cloth/'+b+'.png','cloth/'+c+'.png']) for a,b,c in [
    ('Hangers and cuffs   /   Open sleeves and weighted hems','shoulders','rack1'),
    ('The two racks   /   Hooded mannequins','aisle','mannequin'),
    ('Silver Pools   /   Valley of Spires','gallery','valley-still')]],624)
sheet('ritual','The Anointing',[(label+'     /     1.01 s     ·     1.34 s     ·     2.10 s',
    [f'ceremony/ritual-{id}-{i}.jpg' for i in range(3)]) for label,id in [('Circle','wide'),('Basin','close'),('Crown','crown')]],518)
sheet('water','Spillways and plunge pools',[
    (label+'     /     '+('Crest' if id!='gorge' else 'Falls')+'    ·    Impact    ·    '+detail,
    [f'water/{id}-{s}.jpg' for s in [('crest' if id!='gorge' else 'falls'),'plunge',extra]])
    for label,id,detail,extra in [
        ('Valley of Spires','valley','Terraces','terraces'),('Cascade Gardens','reservoir','Pipe outlet','pipe'),
        ('Vesper Falls','citadel','Lower tier','falls'),('The Bathers','pool','Slide','slide'),
        ('Silver Pools','gallery','Slide','slide'),('Violet Rift','gorge','Impact after 440 ms','plunge-3')]],463)
sheet('polish','Scene revisions',[(name+'     /     Earlier    ·    Current    ·    Detail',
    [f'before/{id}.jpg',f'ceremony/{id}.jpg',f'ceremony/{id}-close.jpg']) for name,id in [
        ('Bubble Causeway','bubbles'),('Lunar Rotunda','lobby'),('Canal District','canal'),('Spore Metropolis','spores')]],483)
sheet('before-after','Previous and current Chrome captures',[
    (name,[f'before/{id}.jpg',f'../qa/third/{id}.jpg']) for name,id in [
        ('Vestments','wardrobe'),('The Anointing','ritual'),('Cascade Gardens','reservoir'),('Vesper Falls','citadel')]]+
    [('Valley of Spires    /    Worn VHS',['before/valley-vhs.png','cloth/valley-vhs.png'])],568)
sheet('passes','Dream Drift passing moving figures',[(name,[f'drift/{id}{i}.jpg' for i in range(3)])
    for name,id in [('Valley of Spires','valley'),('Evapopark','park'),('The Bathers','pool')]],465)
