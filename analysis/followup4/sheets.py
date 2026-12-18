"""Arrange actual Chrome frames in capture order."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).parent
def font(name,size):
    try:return ImageFont.truetype('/System/Library/Fonts/Supplemental/'+name+'.ttf',size)
    except OSError:return ImageFont.load_default(size)
def sheet(file,title,rows,w=470):
    n=len(rows[0][1].split())
    h=w*9//16
    img=Image.new('RGB',(42+(w+12)*n,84+(h+56)*len(rows)),'#16131e')
    d=ImageDraw.Draw(img)
    d.text((26,19),title,fill='#fdf5db',font=font('Georgia',32))
    for j,(label,paths,folder) in enumerate(rows):
        y=75+j*(h+56)
        d.text((27,y),label,fill='#e8be9f',font=font('Arial Bold',16))
        for i,path in enumerate(paths.split()):
            shot=Image.open(root/folder/(path+'.jpg'))
            img.paste(shot.resize((w,h),Image.Resampling.LANCZOS),(27+i*(w+12),y+27))
    img.save(root/(file+'.jpg'),quality=94)
sheet('contact','Passing figures and fabric',[
 ('Vestments    /    Before, brush and release','wardrobe-response-0 wardrobe-response-1 wardrobe-response-2','presence'),
 ('Valley of Spires    /    Approach, glance and release','valley-response-0 valley-response-2 valley-response-3','presence'),
 ('The Anointing    /    Hood movement inside the circle','ritual-response-0 ritual-response-2 ritual-response-3','presence'),
 ('Bubble Causeway    /    Approach, contact and rupture','bubble-before bubble-nudge bubble-pop','presence'),
 ('Prism Chapel    /    Before, key press and tower pulse','organ-before organ-chord tower-2','rides')])
sheet('water','Walking through water',[(name+'    /    At rest and after four steps',f'{id}-still {id}-0 {id}-1 {id}-2','presence')
 for name,id in [('The Bathers','pool'),('Silver Pools','gallery'),('Cascade Gardens','reservoir'),('Canal District','canal'),('Bubble Causeway','bubbles')]],390)
sheet('rides','Escalators and water slides',[
 ('Skymall    /    Right flight','mall-up-0 mall-up-1 mall-up-2 mall-up-3','rides'),
 ('Skymall    /    Left flight','mall-down-0 mall-down-1 mall-down-2 mall-down-3','rides')]+[
 (name,f'{id}-stair {id}-ride-1 {id}-ride-3 {id}-ride-5','rides') for id,name in [('pool','The Bathers'),('gallery','Silver Pools    /    Central chute'),('mint','Silver Pools    /    Mint chute'),('rose','Silver Pools    /    Rose chute')]],390)
sheet('garden','Firs, urns and the obsidian bather',[(name,f'{id}-wide {id}-{detail} {id}-{detail}-2','botanicals') for id,name,detail in [
 ('pyramids','Sea of Pyramids','fir'),('forest','Luminous Grove','fir'),('villa','Moonrise Villa','fir'),('mall','Skymall','urn'),('lobby','Lunar Rotunda','urn')]]+
 [('Evapopark','park-wide park-bather park-parade-2','botanicals')])
sheet('motion','Coaster, cloud shadows and a meteor',[(label,stem+' '+stem+'-2 '+stem+'-3 '+stem+'-4','botanicals') for label,stem in [
 ('Evapopark    /    1.90 to 3.26 seconds','park-coaster'),('Valley of Spires    /    1 to 19 seconds','valley-meadow'),('Sea of Pyramids    /    11.92 to 12.78 seconds','pyramids-meteor')]],406)
sheet('desktop','Analog Deck and Controls', [('Chrome    /    1280 × 720','selected controls-1280','gallery')],794)
