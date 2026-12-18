"""Pitch-time maps of the isolated room recordings, after the Chrome pass."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
import json,subprocess
from scipy import signal
here=Path(__file__).parent
audit=json.loads((here/'audit.json').read_text())
canvas=Image.new('RGB',(1480,990),'#0c1222')
draw=ImageDraw.Draw(canvas)
def label(x,y,txt,size=21,color='#bac5dd',face='Arial',anchor='la'):
    path=Path('/System/Library/Fonts/Supplemental')/(face+'.ttf')
    try: font=ImageFont.truetype(str(path),size)
    except OSError: font=ImageFont.load_default(size)
    draw.text((x,y),txt,font=font,fill=color,anchor=anchor)
def spectrum(file,y,top,limits,seconds):
    data=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(here/file),'-ar','12000','-ac','2','-f','f32le','-']),'<f4').reshape(-1,2)
    f,t,z=signal.stft(data.T,12000,nperseg=1536,noverlap=1496)
    p=np.linalg.norm(abs(z),axis=0)
    p=p[f<=top,:][:,t<=seconds]
    p=np.flipud(p)
    pixels=np.clip((20*np.log10(1e-10+p/np.max(p))+57)/54,0,1)
    colors=np.array([[19,26,45],[28,38,72],[63,73,125],[143,94,144],[249,148,121],[255,243,210]])
    rgb=np.stack([np.interp(pixels,np.linspace(0,1,len(colors)),col) for col in colors.T],axis=-1).astype('uint8')
    canvas.paste(Image.fromarray(rgb).resize((1250,298)),(155,y))
    for hz in limits: label(136,y+298-int(hz/top*298),str(hz)+' Hz',17,anchor='rm')
    for s in np.linspace(0,seconds,11): label(155+int(1250*s/seconds),y+324,f'{s:.2f} s',17,anchor='mm')
label(74,38,'The chute and the fountain',49,'#fff4e1','Georgia')
label(75,132,'01    VERTIGO SKY-CHUTE',21,'#ffb68f','Arial Bold')
label(1405,132,'The upper band follows the slide. The lower whistle follows the air.',20,anchor='ra')
spectrum('chute.mp3',176,4600,[0,1000,2000,3000,4000],21.5)
label(75,565,'02    MASK CHIMES',21,'#8ed7d3','Arial Bold')
label(1405,565,'The five voices enter a sixteenth note apart at 76.43 BPM.',20,anchor='ra')
spectrum('chimes.mp3',612,1340,[0,300,600,900,1200],1.6)
for i,note in enumerate(audit['notes']):
    x=155+1250*(.05+i*.19625+.052)/1.6
    y=612+298-int(note['measured']/1340*298)
    label(x,y-20,f"{note['measured']:.1f}",17,'#fff4e1',anchor='mm')
canvas.save(here/'foley.png')
