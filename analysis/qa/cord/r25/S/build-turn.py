# Cuts the turn sounds from the recordings. Nothing is generated: only cutting, turning round, slowing, filtering and fading.
import soundfile as sf,numpy as np,subprocess,os,json
from scipy.signal import butter,sosfiltfilt,resample_poly
SR=48000;out='turn';os.makedirs(out,exist_ok=True)
def rd(p,slow=1):
    y,r=sf.read(p);y=np.stack([y,y],1) if y.ndim==1 else y[:,:2]
    y=resample_poly(y,SR*slow,r,axis=0);return y
def lp(y,f,n=2):return sosfiltfilt(butter(n,f,'low',fs=SR,output='sos'),y,axis=0)
def hp(y,f,n=2):return sosfiltfilt(butter(n,f,'high',fs=SR,output='sos'),y,axis=0)
def onset(y):
    m=np.abs(y).max(1);return int(np.argmax(m>m.max()*.12))
def f0(y,lo,hi):
    n=SR*2;s=np.abs(np.fft.rfft(y[:n].mean(1)*np.hanning(min(n,len(y))),SR*8));f=np.fft.rfftfreq(SR*8,1/SR);k=(f>lo)&(f<hi);return float(f[k][s[k].argmax()])
def narrow(y,w=.35):
    m=y.mean(1,keepdims=True);return m+w*(y-m)
def fade(y,a,b):
    y=y.copy();i=int(a*SR);o=int(b*SR);y[:i]*=np.sin(np.linspace(0,np.pi/2,i))[:,None]**2;y[-o:]*=np.cos(np.linspace(0,np.pi/2,o))[:,None]**2;return y
def save(y,name,peak):
    # The notes to one loudness (their loudest second), the knocks to one peak.
    if name[0] in 'bp':
        m=np.sqrt(np.convolve((y**2).mean(1),np.ones(SR)/SR,'same').max());y=y*(10**(-20/20)/m)
    else:y=y*(10**(peak/20)/np.abs(y).max())
    sf.write(f'{out}/{name}.wav',y,SR,subtype='PCM_24')
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'{out}/{name}.wav','-c:a','libopus','-b:a','96k','-vbr','on',f'{out}/{name}.ogg'],check=True)
    print(name,'%.2fs'%(len(y)/SR),'rms',round(20*np.log10(np.sqrt((y**2).mean())),1),os.path.getsize(f'{out}/{name}.ogg'))
V='src/vcsl/';meta={}
SW=.62 # seconds the turned note takes to come up: the tear is .52
def unstruck(y,cut,hold):
    """The note played backwards up to just after its hammer, and then on, forwards: it is never struck."""
    a=onset(y)+int(.1*SR);n=int(SW*SR);x=int(.03*SR)
    # Turned at a crest, where the wave stands still, and the two crossed over 60 ms round it: no seam.
    m=y.mean(1);w=slice(a,a+int(.012*SR));a+=int(np.argmax(np.abs(m[w])))
    back=y[a-x:a+n][::-1];fw=y[a-x:a+int(hold*SR)]
    g=np.ones(len(back));g[:n]=np.linspace(0,1,n)**1.6;back=back*g[:,None]
    r=(.5-.5*np.cos(np.linspace(0,np.pi,2*x)))[:,None]
    return np.concatenate([back[:n-x],back[n-x:n+x]*(1-r)+fw[:2*x]*r,fw[2*x:]])
for n,nm in zip(['F2','G2','A2','B2','C#3','D#3'],range(6)):
    y=narrow(lp(hp(rd(f'{V}Sustains__Player_vl1_rr1_{n}.wav'),90),1900,2))
    z=fade(lp(unstruck(y,0,2.6),1900,2),.12,1.5);f=f0(y,160,330);meta[f'back{nm}']=f;save(z,f'back{nm}',-9)
for n,nm in zip(['C3','D3','E3','F#3','G#3','A#3'],range(6)):
    y=rd(f'{V}HandChimes__sus_{n}_r01_main.wav',2) # half speed
    y=narrow(lp(hp(y,70),1300,2));a=max(0,onset(y)-int(.004*SR));y=y[a:a+int(3.2*SR)]
    lag=int(.56*SR);z=np.zeros((lag+len(y)+int(.0*SR),2))
    soft=lp(y,520,2);env=np.sin(np.minimum(1,np.arange(len(y))/(.11*SR))*np.pi/2)[:,None]**2
    z[lag:]+=y*env;z[:len(y)]+=soft*env*.17*np.linspace(1,1,len(y))[:,None]; tail=soft[:len(z)-2*lag]*.11;z[2*lag:2*lag+len(tail)]+=tail
    f=f0(y,115,250);meta[f'print{nm}']=f;save(fade(z,.02,1.7),f'print{nm}',-9)
k=rd('src/clunk.wav',2);k=lp(k[:int(.86*SR)],900,3)
for i,(on) in enumerate(['On__Player_PedOn_002','On__Player_PedOn_001','On__Player_PedOn_000']):
    p=rd(V+on+'.wav');a=max(0,onset(p)-int(.03*SR));p=lp(hp(p[a:a+int(1.7*SR)],55),1500,2);p/=np.abs(p).max()
    kk=k/np.abs(k).max();z=p.copy();z[:len(kk)]+=.4*kk
    save(fade(z,.006,1.1),f'felt{i}',-7)
for i,on in enumerate(['Off__Player_PedOff_000','Off__Player_PedOff_002']):
    p=rd(V+on+'.wav');a=max(0,onset(p)-int(.03*SR));p=lp(hp(p[a:a+int(1.1*SR)],55),1100,2);save(fade(p,.006,.7),f'fall{i}',-12)
json.dump(meta,open('turn/pitch.json','w'),indent=1);print(meta)
