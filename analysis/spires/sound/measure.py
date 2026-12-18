"""Measure the Opus stream directly. No samples are shipped or used by the game."""
from pathlib import Path
import subprocess as sp
import csv, json
import numpy as np
from scipy import signal

here=Path(__file__).parent
src='inputs/spires.webm'
def run(*cmd): return sp.check_output(cmd)
(here/'probe.json').write_bytes(run('ffprobe','-v','error','-select_streams','a','-show_streams','-show_format','-of','json',src))
from scipy.io.wavfile import read
run('ffmpeg','-y','-v','error','-i',src,'-map','0:a:0','-acodec','pcm_s24le',str(here.parent/'audio.wav'))
r,stereo=read(here.parent/'audio.wav')
stereo=stereo.astype(float)/(2**31)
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
                for lo,hi in  zip(bands,bands[1:])])
bands=[0,125,250,500,1000,2000,4000,8000,24001]
end=len(mid)/r
cuts=[0,1.4,13.96,26.52,39.08,end]
report=dict(seconds=end,bands_Hz=bands,stereo=[stats(0,end)]+[stats(*pair) for pair in zip(cuts,cuts[1:])])
# Interpolated narrow peaks, one-second Hann window stepped at 250 ms.
notes='C C# D D# E F F# G G# A A# B'.split()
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
for lo,hi in [(0,end),*zip(cuts,cuts[1:])]:
    group=[p for p in rows if lo<=p[0]<hi and p[1]<=6]
    weight=lambda x:10**(x[5]/20)
    # Circular average so the ±50c seam cannot pull sharper notes flat.
    v=sum(np.exp(2j*np.pi*p[4]/100)*weight(p) for p in group)/sum(map(weight,group))
    report.setdefault('pitches',[]).append(dict(start=lo,end=min(hi,end),
      cents=round(float(np.angle(v)*50/np.pi),2),concentration=round(float(abs(v)),3),
      peaks_Hz={n:round(float(np.median([p[3] for p in group if p[2]==n])),2)
          for n in sorted(set(p[2] for p in group),key=lambda n:-sum(weight(p) for p in group if p[2]==n))[:10]}))
# Correct the chroma histogram for the measured tape-speed offset.
offset=report['pitches'][0]['cents']/100
chroma=[]
for j in range((len(x)-8000)//2000+1):
    y=x[j*2000:j*2000+8000]
    z=np.abs(np.fft.rfft(y*np.hanning(len(y)),n=16000))[60:3601]/2000
    f=np.arange(60,3601)/2
    p=np.mod(np.round(69+12*np.log2(f/440)-offset),12).astype(int)
    hist=np.bincount(p,z**2)
    chroma.append([j*.25+.5,db(rms(y)),*np.round(hist/hist.sum(),4)])
with (here/'chroma.csv').open('w') as stream:
    writer=csv.writer(stream)
    writer.writerow(['center_sec','mid_rms_dBFS',*notes])
    writer.writerows(chroma)
with (here/'dynamics.csv').open('w') as stream:
    writer=csv.writer(stream)
    writer.writerow(['start_sec','rms_dBFS','peak_dBFS'])
    for j in range(0,len(stereo),r//4):
        y=stereo[j:j+r//4]
        writer.writerow([j/r,db(rms(y)),db(np.max(abs(y)))])
def timing(source,y,step,minlag):
    y=y-y.mean()
    c=signal.correlate(y,y)[len(y)-1:]
    c/=c[0]
    k=signal.find_peaks(c,distance=max(1,int(.12/step)))[0]
    k=k[k>minlag/step]
    report.setdefault('periods',[]).append(dict(source=source,lag_sec_and_correlation=[
        [round(float(i*step),3),round(float(c[i]),3)] for i in k[np.argsort(-c[k])[:8]]]))
f,t,z=signal.stft(x[11200:],8000,nperseg=1536,noverlap=1496)
z=np.abs(z)
for lo,hi in [(20,108),(125,520),(500,1500),(1500,3500)]:
    timing(str(lo)+'–'+str(hi)+' Hz energy',np.linalg.norm(z[(f>lo)&(f<=hi)],axis=0),.005,.22)
flux=np.linalg.norm(np.maximum(0,np.diff(np.sqrt(z[(f>20)&(f<1500)]),axis=1)),axis=0)
timing('positive spectral flux',flux,.005,.22)
p=signal.find_peaks(flux,distance=53,prominence=np.percentile(flux,80))[0]
report['onsets_s']=np.round(t[p]+1.4,3).tolist()
# Average the two bright-band half-phrase peaks at 6.275 and 6.285 s.
step=np.mean([row['lag_sec_and_correlation'][0][0] for row in report['periods'][2:4]])/16
report['bpm']=round(30/step,3)
# Resolve dominant notes at a finer subdivision, preserving cents.
with (here/'motifs.csv').open('w') as stream:
    writer=csv.writer(stream)
    writer.writerow(['sec','phrase','eighth','lead_1','lead_2','lead_3','bass_1','bass_2','bass_3'])
    for j in range(128):
        seconds=1.41+step*j
        i=int(seconds*8000)
        y=x[i:i+2880]
        z=abs(np.fft.rfft(y*np.hanning(len(y)),n=16000))
        def peaknames(lo,hi):
            p=signal.find_peaks(z,distance=12)[0]
            p=p[(p>lo*2)&(p<hi*2)]
            p=p[np.argsort(-z[p])]
            return list(dict.fromkeys([name(round(69+12*np.log2(k/880)-offset)) for k in p]))[:3]
        writer.writerow([round(seconds,3),j//32+1,j%32,*peaknames(250,1280),*peaknames(30,249)])
for width in [1,4,12]:
    power=np.mean(stereo[:int(end*4)*12000].reshape(-1,24000)**2,axis=1)
    curve=np.convolve(power,np.ones(width*4)/(width*4),'valid')
    j=np.argmax(curve)
    report.setdefault('climax',[]).append(dict(window_s=width,begin_s=j/4,rms_dBFS=db(np.sqrt(curve[j]))))
(here/'measurements.json').write_text(json.dumps(report,indent=2)+'\n')
for row in report['stereo']:print(row['start'],row['end'],row['rms_dBFS'],row['side_rel_mid_dB'],row['energy_below_Hz_95pct'],row['band_energy_pct'])
for key in ['pitches','periods','climax']: print(report[key])
