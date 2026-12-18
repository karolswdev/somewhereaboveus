"""Replot the decoded film and the rendered Auto excerpt after a Chrome run."""
from pathlib import Path
import subprocess as sp
import json
from PIL import Image,ImageDraw,ImageFont
import numpy as np
from scipy import signal
here=Path(__file__).parent
def read(path):
    return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(path),'-ar','8000','-ac','2','-f','f32le','-']),'<f4').reshape(-1,2)
wave=read(here.parent/'audio.wav')
v=read(here/'movement-V.mp3')
keys=['Voice and strings','The threshold','Bass entrance','High response','Reprise','Coda']
cuts=[0,64.5,82.65,102.28,141.54,180.8,190.615]
def db(n):return round(float(10*np.log10(max(float(n),1e-12))),3)
def stats(a):
    rows=[]
    for s,t in zip(cuts,cuts[1:]):
        x=a[int(s*8000):int(t*8000)]
        mid=x.mean(axis=1)
        side=(x[:,0]-x[:,1])/2
        f,p=signal.welch(mid,8000,nperseg=8192)
        row=dict(s=s,t=t,rms_dBFS=db(np.mean(x*x)),side_mid_dB=db(np.mean(side*side)/np.mean(mid*mid)),
            cutoff95_Hz=round(float(f[np.searchsorted(np.cumsum(p),.95*p.sum())]),1),
            low_fraction_below_125Hz=round(float(p[f<125].sum()/p.sum()),4))
        rows.append(row)
    return rows
# Both signals are resampled to 8 kHz here, so all energy ratios refer
# to 0–4 kHz. The raw source measurement uses the full 48 kHz signal.
stats_out={'film':stats(wave),'movement':stats(v)}
(here/'comparison.json').write_text(json.dumps(stats_out,indent=2)+'\n')
print(stats_out)
canvas=Image.new('RGB',(1740,1170),'#0c1222')
draw=ImageDraw.Draw(canvas)
def label(x,y,txt,size=21,color='#bac5dd',face='Arial',anchor='la'):
    path=Path('/System/Library/Fonts/Supplemental')/(face+'.ttf')
    try: font=ImageFont.truetype(str(path),size)
    except OSError: font=ImageFont.load_default(size)
    draw.text((x,y),txt,font=font,fill=color,anchor=anchor)
ivory='#fff4e1'
rose='#ffb68f'
aqua='#8ed7d3'
width=1515
height=244
def xsec(t):return 148+int(t/194*width)
label(76,45,'Emerge',58,ivory,'Georgia')
label(1662,68,'The film and the fifth movement',28,ivory,'Georgia','ra')
def spectrogram(stereo,y,name,color):
    mono=stereo.mean(axis=1)
    f,t,Z=signal.stft(mono,8000,nperseg=6400,noverlap=5600)
    grid=np.geomspace(1600,30,height)
    power=np.array([np.interp(grid,f,abs(col)) for col in Z.T]).T
    values=np.clip((20*np.log10(1e-8+power/np.max(power))+50)/49,0,1)
    colors=np.array([[19,26,45],[28,38,72],[63,73,125],[143,94,144],[249,148,121],[255,243,210]])
    px=np.stack([np.interp(values,np.linspace(0,1,len(colors)),col) for col in colors.T],axis=-1).astype('uint8')
    canvas.paste(Image.fromarray(px).resize((xsec(len(mono)/8000)-148,height)),(148,y))
    label(148,y-42,name,22,color,'Arial Bold')
    label(79,y+11,'Hz',17,anchor='rm')
    for w in [42,84,168,332,664,1328]:
        h=y+int(np.argmin(abs(grid-w)))
        label(127,h,str(w),17,anchor='rm')
        draw.line([(130,h),(145,h)],fill='#61738f')
    for w in cuts[1:-1]:
        xx=xsec(w)
        for j in range(y-3,y+height,10):
            draw.line([(xx,j),(xx,j+4)],fill=ivory)
spectrogram(wave,192,'01     FILM MIX',rose)
spectrogram(v,520,'02     MOVEMENT V',aqua)
for sec in range(0,191,10):label(xsec(sec),792,str(sec)+'s',17,anchor='mm')
label(148,847,'03     RELATIVE RMS',21,ivory,'Arial Bold')
label(1662,847,'One-second windows, referenced to each recording’s own maximum',20,'#bac5dd','Arial','ra')
for lv in [0,-5,-10,-15,-20]:
    yy=922-lv*8
    draw.line([(148,yy),(1662,yy)],fill='#26344f')
    label(129,yy,str(lv)+' dB',17,anchor='rm')
for a,color in [(wave,rose),(v,aqua)]:
    amps=np.array([db(np.mean(a[j:j+8000]**2)) for j in range(0,len(a)-8000,2000)])
    amps-=max(amps)
    draw.line([(xsec(j*.25+.5),min(1110,922-int(8*val))) for j,val in enumerate(amps)],fill=color,width=3)
for j,w in enumerate(cuts[1:-1]):
    draw.line([(xsec(w),916),(xsec(w),1110)],fill='#62718c')
    label(xsec(w),1134,f'{w:.1f} s',17,anchor='mm')
canvas.save(here/'comparison.png')
