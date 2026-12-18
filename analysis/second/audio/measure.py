"""Measure the Opus stream directly. No samples are shipped or used by the game."""
from pathlib import Path
import subprocess as sp
import csv, json
import numpy as np
from scipy import signal

here=Path(__file__).parent
src='inputs/second.webm'
def run(*cmd): return sp.check_output(cmd)
(here/'probe.json').write_bytes(run('ffprobe','-v','error','-select_streams','a','-show_streams','-show_format','-of','json',src))
stereo=np.frombuffer(run('ffmpeg','-v','error','-i',src,'-map','0:a:0','-f','f32le','-'),'<f4').reshape(-1,2)
r=48000
mid=stereo.mean(axis=1)
side=(stereo[:,0]-stereo[:,1])/2
rms=lambda x:np.sqrt(np.mean(np.square(x,dtype=float)))
db=lambda n:float(np.round(20*np.log10(float(max(1e-10,n))),3))
def stats(begin,end):
    s=slice(int(begin*r),int(end*r))
    f,p=signal.welch(mid[s],r,nperseg=8192)
    return dict(start=begin,end=end,peak_dBFS=db(np.max(abs(stereo[s]))),rms_dBFS=db(rms(stereo[s])),
        side_rel_mid_dB=db(rms(side[s])/rms(mid[s])),LR=round(float(np.corrcoef(stereo[s].T)[0,1]),4),
        energy_below_Hz_95pct=int(f[np.searchsorted(np.cumsum(p),.95*p.sum())]),
        band_energy_pct=[round(float(p[(f>=lo)&(f<hi)].sum()/p.sum()*100),2)
                for lo,hi in zip(bands,bands[1:])])
bands=[0,125,250,500,1000,2000,4000,8000,24001]
end=len(mid)/r
report=dict(seconds=end,bands_Hz=bands,stereo=[stats(*pair) for pair in [(0,end),(0,14),(14,87.84),(87.84,end)]])
# Interpolated narrow peaks, one-second Hann window stepped at 250 ms.
notes='C C# D Eb E F F# G Ab A Bb B'.split()
name=lambda n: notes[n%12]+str(n//12-1)
x=signal.resample_poly(mid,1,6)
rows=[]
for j in range((len(x)-8000)//2000+1):
    y=x[j*2000:j*2000+8000]*np.hanning(8000)
    z=np.abs(np.fft.rfft(y,n=32000))/2000
    k=signal.find_peaks(z,distance=14)[0]
    k=k[(k>120)&(k<7200)]
    for rank,m in enumerate(k[np.argsort(-z[k])[:10]]):
        a,b,c=np.log(z[m-1:m+2])
        f=(m+.5*(a-c)/(a-2*b+c))/4
        midi=69+12*np.log2(f/440)
        rows.append((j*.25+.5,rank+1,name(round(midi)),round(f,3),round((midi-round(midi))*100,2),db(z[m])))
with (here/'peaks.csv').open('w') as stream:
    writer=csv.writer(stream)
    writer.writerow(['center_sec','rank','note','frequency_Hz','cents','dBFS'])
    writer.writerows(rows)
for lo,hi in [(0,13.8),(19,87.8),(87.8,121)]:
    group=[p for p in rows if lo<=p[0]<hi and p[1]<=6]
    weight=lambda x:10**(x[5]/20)
    # Circular average so the ±50c seam cannot pull sharper notes flat.
    v=sum(np.exp(2j*np.pi*p[4]/100)*weight(p) for p in group)/sum(map(weight,group))
    report.setdefault('pitches',[]).append(dict(start=lo,end=min(hi,end),
      cents=round(float(np.angle(v)*50/np.pi),2),concentration=round(float(abs(v)),3),
      peaks_Hz={n:round(float(np.median([p[3] for p in group if p[2]==n])),2)
          for n in sorted(set(p[2] for p in group),key=lambda n:-sum(weight(p) for p in group if p[2]==n))[:10]}))
# Observe the bass independently from the bright attacks of the last section.
f,t,z=signal.stft(mid[int(r*87.84):],r,nperseg=3072,noverlap=2832)
for lo,hi in [(20,100),(2800,8000)]:
    y=np.linalg.norm(abs(z[(f>lo)&(f<=hi)]),axis=0)
    y-=y.mean()
    c=signal.correlate(y,y)[len(y)-1:]
    c/=c[0]
    k=signal.find_peaks(c,distance=12)[0]
    k=k[k>28]
    report.setdefault('periods',[]).append(dict(band=[lo,hi],lag_sec_and_correlation=[
        [float(i/200),round(float(c[i]),3)] for i in k[np.argsort(-c[k])[:12]]]))
    if lo==2800:
        l=next(i for i in k if 2.8<i/200<2.9)
        report['bpm_4beats_per_bar']=round(float(4*60/(l/200)),2)
(here/'measurements.json').write_text(json.dumps(report,indent=2)+'\n')
print(report)

# Plot a frequency-time map and energy envelopes from generated data.
from PIL import Image,ImageDraw,ImageFont
canvas=Image.new('RGB',(1740,1020),'#10172b')
d=ImageDraw.Draw(canvas)
def label(x,y,text,size=22,color='#b5c8e0',face='Arial',anchor='la'):
    font=Path('/System/Library/Fonts/Supplemental')/(face+'.ttf')
    try: font=ImageFont.truetype(str(font),size)
    except OSError: font=ImageFont.load_default(size)
    d.text((x,y),text,font=font,fill=color,anchor=anchor)
def tx(time): return 142+int(time/end*1536)
white='#fff4de'
orange='#ffb68f'
label(64,46,'The sound of the second film',51,white,'Georgia')
label(1677,58,'120.512 s   /   48 kHz   /   Opus stereo',25,'#b3cfcd','Arial','ra')
label(66,126,'01     TONAL RIDGES',20,orange,'Arial Bold')
label(325,125,'Cmaj9 opening',23,white)
label(632,125,'E and F alternate beneath the voices',23,white)
label(tx(87.84)+20,125,'Drums enter',23,white)
f0,t0,s=signal.stft(x,8000,nperseg=6000,noverlap=5510)
height=402
freqs=np.geomspace(1600,33,height)
m=np.array([np.interp(freqs,f0,np.abs(col)) for col in s.T]).T
p=np.clip((20*np.log10(1e-8+m)+68)/46,0,1)
pal=np.array([[17,24,46],[34,40,78],[72,70,119],[180,102,128],[255,168,122],[255,236,190]])
pixels=np.stack([np.interp(p,np.linspace(0,1,len(pal)),col) for col in pal.T],axis=-1).astype('uint8')
canvas.paste(Image.fromarray(pixels).resize((1536,height)),(142,178))
for freq in [44,84,168,334,672,1344]:
    ypos=178+np.argmin(abs(freqs-freq))
    label(122,ypos,str(freq),19,anchor='rm')
    d.line([(129,ypos),(140,ypos)],fill='#6485a6')
label(39,194,'Hz',17)
for n in range(0,121,10):
    xx=tx(n)
    label(xx,603,str(n)+'s',18,anchor='mm')
for time in (14,87.84):
    xx=tx(time)
    for yy in range(166,580,9):
        d.line([(xx,yy),(xx,yy+4)],fill=white)
label(66,660,'02     DRUM ENVELOPES',20,orange,'Arial Bold')
label(1677,661,'Four beats per 2.855 s bar     /     84.06 BPM',23,white,anchor='ra')
for idx,(lo,hi) in enumerate([(20,100),(2800,8000)]):
    yy=810+110*idx
    label(122,yy-39,['Low','High'][idx],20,anchor='rm')
    v=np.linalg.norm(abs(z[(f>lo)&(f<=hi)]),axis=0)
    v/=max(v)
    for i in range(1536):
        a,b=int(i*len(v)/1536),int((i+1)*len(v)/1536)
        d.line([(142+i,yy),(142+i,yy-int(83*max(v[a:b])))],fill=[orange,'#9cc6cd'][idx])
for i in range(12):
    xx=142+int(1536*(2.855*i)/(end-87.84))
    d.line([(xx,716),(xx,930)],fill='#5a6179')
    label(xx,958,f'{87.84+2.855*i:.2f}',17,anchor='mm')
canvas.save(here/'spectra.png')
