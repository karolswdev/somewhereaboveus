"""python analysis/audio.py from project root, after extracting PCM stereo."""
from scipy import signal, fft
from scipy.io import wavfile
from PIL import Image,ImageDraw
import numpy as np
from pathlib import Path
import csv
path=Path(__file__).parent
Fs, x = wavfile.read(path/'audio.wav')
x = x.astype('float32') / 32768
Fs //= 6
y=signal.resample_poly(x.mean(axis=1),1,6)
h=80 # 10ms
n=1024
f=fft.rfftfreq(n,1/Fs)
a=np.abs(fft.rfft(np.lib.stride_tricks.sliding_window_view(y,n)[::h]*np.hanning(n).astype('float32'),axis=-1))
flux=np.maximum(0,np.diff(np.sqrt(a),axis=0)).sum(axis=1)
np.save(path/'audio-flux.npy',flux)
note_names='C C# D Eb E F F# G Ab A Bb B'.split()
name=lambda n: note_names[n%12]+str(n//12-1)
def analyze(t,d):
    s=flux[int(t*100):int((t+d)*100)]
    s=s-np.mean(s); r=signal.correlate(s,s)[len(s)-1:]
    peaks=signal.find_peaks(r)[0]
    peaks=peaks[peaks>10]
    p=peaks[np.argsort(-r[peaks])][:6]; print(t,np.round(np.std(s),2),list(zip(p.tolist(),(100*r[p]/r[0]).astype(int).tolist())))
for t in range(0,420,15): analyze(t,15)
for t,d in [(0,67),(68,53),(120,60),(180,65),(240,190)]: analyze(t,d)
ns=round(Fs*0.30)
nfft=2**13
w=fft.rfftfreq(nfft,1/Fs)
window=np.hanning(ns)
rows=[]; times=[]; notes=[]; amps=[]
for i in range(0,len(y)-ns,h*5):
    t=(i+ns//2)/Fs
    spectrum=np.abs(fft.rfft(y[i:i+ns]*window,n=nfft))/(ns*.25)
    p=signal.find_peaks(spectrum)[0]
    p=p[(w[p] > 28) & (w[p] < 2100)]
    p=p[np.argsort(-spectrum[p])][:40]
    freq=w[p]
    level=20*np.log10(1e-10+spectrum[p])
    midi=69+12*np.log2(freq/440)
    index=midi.round().astype(int)
    names=[name(j) for j in index]; notes.extend(midi); amps.extend(spectrum[p])
    chroma = np.zeros(12)
    np.add.at(chroma, index%12, spectrum[p])
    bass=next((k for j,k in enumerate(names) if freq[j]<160 and level[j]>-39),'')
    times.append(t)
    rows.append([t,bass]+[f'{k} {hz:.1f} {db:.1f}' for hz,k,db in zip(freq[:8],names[:8],level[:8])]+list(np.round(chroma,4)))
with open(path/'audio-pitch.csv','w') as stream:
    writer=csv.writer(stream)
    writer.writerow(['seconds','bass']+[f'peak{i+1} (pitch Hz dBFS)' for i in range(8)]+note_names)
    writer.writerows(rows)
notes=np.array(notes)
print('cents',np.angle(np.average(np.exp(2j*np.pi*notes),weights=amps))*100/(np.pi*2))
# Re-bin measured peaks with section tuning for legible chroma.
def cents(t):
    if (67.2<=t<107.65 or 324.95<=t<365.4):return -31
    if (107.65<=t<257.77 or 365.4<=t<407):return 55
    return 17
chroma=np.zeros((len(times),12))
for i,t in enumerate(times):
    indices=np.round(notes[40*i:40*i+40] - cents(t)/100).astype(int)%12
    np.add.at(chroma[i],indices,amps[40*i:40*i+40])
np.savetxt(path/'audio-chroma.csv',np.c_[times,chroma],fmt='%.5f',delimiter=',',header='seconds,'+','.join(note_names))
im=Image.new('RGB',(1530,700),'#14202a')
draw=ImageDraw.Draw(im)
for block in range(3):
    off=block*222
    for j in range(12):
        draw.text((8,off+24+j*15),note_names[11-j])
    for t in range(block*144,block*144+144,5):
        draw.text((28+10*(t-block*144),off+6),str(t),fill='#b5ccdb')
    seg=chroma[block*2880:(block+1)*2880]
    for i,c in enumerate(seg[::2]):
        for j,k in enumerate(c[::-1]):
            v=min(1,(k/.217)**.65)
            x0=28+i; y0=off+24+j*15
            draw.line((x0,y0,x0,y0+12),fill=(int(15+240*v),int(30+150*v),int(40+44*v)))
im.save(path/'audio-chroma.png')
for a,b in [(0,15),(16,60),(67,87),(87,107),(108,128),(129,171),(172,193),(194,235),(237,256),(63,67)]:
    z=x[a*48000:b*48000]
    hz,p=signal.welch(z.mean(axis=1),48000,nperseg=8192)
    bands=[0,125,500,2000,8000,24000]
    print(a,b,'RMS',20*np.log10(np.std(z)),'rho',np.corrcoef(z.T)[0,1],'bands',np.round(np.histogram(hz,bins=bands,weights=p)[0]*100/sum(p),2))
for a in [62,237,254]:
    print('tail',a,np.round(20*np.log10(np.std(x[a*48000:(a+5)*48000].reshape(10,-1),axis=1)),2))
# Localize percussion transients to choose kick offsets and pitch curves.
s=x[128*48000:136*48000].mean(axis=-1)
for lo,hi in [(20,100),(240,340),(1200,2300),(3000,6000),(6200,14000)]:
    f=signal.sosfilt(signal.butter(4,[lo,hi],btype='bandpass',fs=48000,output='sos'),s)
    z=np.std(f.reshape(-1,480),axis=-1)
    pk=signal.find_peaks(z,distance=14,prominence=np.max(z)*.04)[0]
    print(lo,hi,[(round(128+int(t)/100,2),int(20*np.log10(z[t]))) for t in pk])
for start in (129.322,129.99,130.732,131.333):
    for i in [0,.025,.05,.1,.15,.25]:
        n=int((start+i)*48000)
        s=x[n:n+3600].mean(axis=-1)
        db=20*np.log10(abs(np.fft.rfft(s*np.hanning(len(s)),48000))/900+1e-8)
        pk=signal.find_peaks(db)[0]
        pk=pk[np.argsort(-db[pk])][:6]
        print(start+i,list(zip(pk.tolist(),db[pk].astype(int).tolist())))
