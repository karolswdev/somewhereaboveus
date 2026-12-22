import numpy as np,json,sys
import matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
from scipy.signal import spectrogram,welch,butter,sosfilt
def load(p,s):
    m=json.load(open(p+'.json'));x=np.fromfile(f'{p}.{s}.f32',np.float32).reshape(-1,2);off=m['ctx0']-m['first'];n=int(max(off,0)*m['rate']);return m,x[n:],m['rate']
db=lambda v:20*np.log10(max(v,1e-9))
def rms(x):return float(np.sqrt(np.mean(x**2)))
def spec(ax,x,r,t):
    f,tt,s=spectrogram(x.mean(1),r,nperseg=2048,noverlap=1536);ax.pcolormesh(tt,f,10*np.log10(s+1e-14),vmin=-110,vmax=-40,cmap='magma',shading='auto');ax.set_yscale('symlog',linthresh=200);ax.set_ylim(40,16000);ax.set_title(t,fontsize=8)
if __name__=='__main__':
    rooms=sys.argv[2:];d=sys.argv[1]
    for room in rooms:
        rows=[('full master','old-full','master'),('story channel only (tape)','old-full','tape'),('bed: room+score+base resonance, dipped','old-full','bed'),('base only (no story audio)','old-nostory','master'),('story without resonance','old-noring','master')]
        fig,ax=plt.subplots(len(rows),1,figsize=(15,15),sharex=True)
        for a,(t,tag,s) in zip(ax,rows):
            m,x,r=load(f'{d}/{tag}-{room}',s);spec(a,x,r,room+' · '+t)
            q=[db(rms(x[int(z*r):int((z+.1)*r)])) for z in np.arange(0,20,.1)]
            print(room,t.ljust(42),'pre %.1f'%np.median(q[:9]),' t+.1..+4:',' '.join('%.0f'%v for v in q[10:50:2]))
        plt.tight_layout();plt.savefig(f'old-{room}.png',dpi=70);plt.close()
