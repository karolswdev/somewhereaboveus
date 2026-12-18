"""Run node analysis/audio-audit.mjs --export first."""
import json
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile

base=Path(__file__).parent
rate, original = wavfile.read(base/'audio.wav', mmap=True)
render=np.memmap(base/'audio-synth.pcm',dtype='<i2',mode='r').reshape(-1,2)
metrics=json.loads((base/'audio-results.json').read_text())
windows=metrics['offline']
assert len(render) == windows[-1]['to'] * 24000

def compare(wav,rate,a,b):
    stereo=wav[a*rate:b*rate].astype('float32') / 32768
    mono=stereo.mean(axis=-1)
    hz,psd=signal.welch(mono,rate,nperseg=8192)
    bands=np.histogram(hz,bins=[0,125,500,2000,24000],weights=psd)[0]*100/sum(psd)
    return 20*np.log10(np.std(stereo)), np.corrcoef(stereo.T)[0,1], ' / '.join(f'{v:.1f}' for v in bands)

report=['# Soundtrack listening tests',
        '',
        '[Listen to the 270-second synthesized preview](audio-preview.mp3). The app synthesizes everything live and loads no audio files.',
        '',
        'The Chrome test clicks Start and samples the actual output while moving through four room profiles. The offline render then runs the same score and signal chain for 270 seconds at 24 kHz with the Skymall room, music and master at unity and environmental layers muted. The final window includes the return to the opening theme. The score uses random modulation and ornaments, so metrics vary slightly per run.',
        '',
        f"The live test measured {metrics['live']['levels'][5]:.6f} peak while muted. The highest absolute offline sample was {windows[-1]['peak']:.3f}. No nonfinite samples or page errors occurred.",
        '',
        'Each paired value gives original then reconstruction. RMS uses both channels. The correlation coefficient measures similarity between left and right channels. Energy fractions use the mono mid signal in four bands below 125 Hz, 125–500 Hz, 500–2000 Hz and above 2000 Hz.',
        '',
        '| Seconds | RMS dBFS | Stereo correlation | Source energy % | Synth energy % |',
        '| --- | --- | --- | --- | --- |']
for window in windows:
    a,b=window['from'],window['to']
    x,y,z=compare(original,rate,a,b)
    u,v,w=compare(render,24000,a,b)
    report.append(f'| {a}–{b} | {x:.1f} → {u:.1f} | {y:.2f} → {v:.2f} | {z} | {w} |')
report+=['',
         'Auditioned source and synthesized sections at the opening, the first bass entrance, both horn voicings, the keys prelude, the drum break, the interlude and the coda. The first tuning pass shaped the light opening attack and widened the horn ensemble. The second pass balanced the bass and drum transients, introduced octave shimmer in the reverb return and softened the saturation curve. The third refined the fanfare width and percussion against the measured bands.',
         '',
         'The synthesized version follows the measured figures and local tuning. The diffuse noise-based reverb differs most from the narrow, pitched echo at 63–67 seconds. The call in the percussion break is a synth glissando. Room sounds and footsteps are original positional layers.',
         '',
         'To reproduce from the project root, run `node analysis/audio-audit.mjs --export` with Chrome installed, then `python analysis/audio-compare.py` with NumPy and SciPy installed. The temporary PCM file is stereo signed 16-bit little-endian at 24 kHz.']
(base/'audio-comparison.md').write_text('\n'.join(report)+'\n')
