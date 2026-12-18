from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile
import json

root = Path(__file__).parent
rows={}
for name in ['before','room']:
    if name == 'room' and (root/'room.pcm').exists():
        pcm=np.fromfile(root/'room.pcm', dtype='<i2')
        wavfile.write(root/'room.wav',48000,pcm)
    else:
        _,pcm=wavfile.read(root/f'{name}.wav')
    rate=48000
    y=pcm[rate*3:].astype(float)/32768
    f,p=signal.welch(y,rate,nperseg=rate*4)
    line=sum(p[np.abs(f-hz)<=1].sum() for hz in [60,120,180])/p.sum()
    below=p[f<500].sum()/p.sum()
    rows[name]={'rms_dBFS':round(float(20*np.log10(y.std())),2),
      'percent_power_within_1Hz_of_mains_harmonics':round(float(100*line),2),
      'percent_power_below_500Hz':round(float(100*below),2),
      'peak':round(float(np.max(abs(y))),4)}
print(rows)
assert rows['room']['percent_power_within_1Hz_of_mains_harmonics']<10
(root/'spectrum.json').write_text(json.dumps(rows,indent=2))
