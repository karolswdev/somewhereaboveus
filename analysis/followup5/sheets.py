"""Lay out unaltered Chrome captures, in the order referenced in README."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
root=Path(__file__).parent

def sheet(name,cols,paths,w=560):
    h=w*9//16
    gutter=12
    panel=Image.new('RGB',(cols*(w+gutter)+gutter,((len(paths)+cols-1)//cols)*(h+gutter)+gutter),'#130f1b')
    for i,path in enumerate(paths):
        source=Image.open(root/(path+'.jpg')).convert('RGB')
        source.thumbnail((w,h),Image.Resampling.LANCZOS)
        panel.paste(source,(gutter+i%cols*(w+gutter),gutter+i//cols*(h+gutter)))
    panel.save(root/(name+'.jpg'),quality=94)

sheet('before-after',2,['geology/'+id+'-'+when for id in ('desert','citadel','gorge','cloud') for when in ('before','after')]+['../qa/fourth/bubbles','../qa/fifth/bubbles'],680)
sheet('close',2,['geology/'+name for name in ['desert-cleft','desert-sage','citadel-basin','citadel-bank','gorge-robes','gorge-bank','cloud-rotunda','cloud-shrubs']],620)
sheet('thresholds',3,['optics/'+id+'-'+d for id in ('valley','mall') for d in ('6','3','1.2')])
sheet('sills',2,['optics/'+id+'-'+d for id in ('bubbles','canal','gorge','pyramids') for d in ('4','1.8')])
sheet('flight',2,['flight/'+n for n in ('mall-glass','mall-top','ritual-top','valley-middle','pyramids-middle','pyramids-top')],720)
sheet('resonance',3,['response/'+n for n in ('hood-0','hood-2','hood-3','wave-0','wave-2','wave-3','buds-0','buds-1','buds-3')])
sheet('monoliths',2,['response/'+id+'-'+phase for id in ('temple','pyramids','ritual','organ') for phase in ('still','answer')])
sheet('traces',2,['response/'+n for n in ('mall-trail','cathedral-trail','lobby-trail','procession-trail','curtain-trail','curtain-faded')])
sheet('water',3,['rides/'+n for n in ('gallery-approach','gallery-veil-3','gallery-behind','pool-splash-2','pool-splash-5','pool-splash-7','gallery-splash-2','gallery-splash-5','gallery-splash-7')])
sheet('coaster',3,['rides/park-'+n for n in ('station','hint','ride-01','ride-04','ride-05','ride-07','ride-09','ride-13','ride-14','ride-18','ride-19','return')])
sheet('discs',2,['rides/mall-'+x+'-'+z+'-'+phase for x in ('-3.1','3.1') for z in ('8','20') for phase in ('before','on')])
sheet('all-doors',5,['doors/'+p.stem for p in sorted((root/'doors').glob('*.jpg'))],380)
