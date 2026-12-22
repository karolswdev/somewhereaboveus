"""Spectrograms of treated takes, to see the consonants: python sheet-nine.py out.png file.ogg..."""
import sys,numpy as np,matplotlib;matplotlib.use('Agg')
import matplotlib.pyplot as plt,whisper,librosa
fs=sys.argv[2:];fig,ax=plt.subplots((len(fs)+1)//2,2,figsize=(18,3.1*((len(fs)+1)//2)),squeeze=False)
for a,f in zip(ax.flat,fs):
    w=whisper.load_audio(f);d=librosa.amplitude_to_db(np.abs(librosa.stft(w,n_fft=512,win_length=200,hop_length=40)),ref=np.max)
    a.imshow(d,origin='lower',aspect='auto',extent=[0,len(w)/16000,0,8],vmin=-60,vmax=0,cmap='magma');a.set_ylim(0,6);a.set_title(f.split('/')[-1],fontsize=9);a.set_xticks(np.arange(0,len(w)/16000,.1));a.tick_params(labelsize=6)
plt.tight_layout();plt.savefig(sys.argv[1],dpi=70)
