"""Render original spoken cuts locally. See docs/story-presentation.md for inputs."""
from pathlib import Path
import subprocess, re, os, numpy as np
from kokoro_onnx import Kokoro
base=Path(__file__).resolve().parents[2]
src=base/'src/story'
output=base/'public/tape'
output.mkdir(exist_ok=True)
model=Path(os.environ['KOKORO_DIR'])
k=Kokoro(str(model/'kokoro-v1.0.onnx'),str(model/'voices-v1.0.bin'))
style=sum(k.get_voice_style('af_'+n)*w for n,w in [('bella',.73),('sky',.15),('heart',.12)])
book=(src/'book.ts').read_text()
strings=lambda s:re.findall(r"'([^'\n]+)'",s)
lines=strings(book.split('const leader=[')[1].split(']')[0])
for row in book.split("  entry('")[1:]:
    parts=strings("'"+row.split('),\n')[0].split('\n]')[0])
    assert len(parts)==6,parts
    lines+=parts[2:5]
assert len(lines)==107
lines+=[strings(book.split('export const morning=')[1])[0]]
endings=strings((src/'choices.ts').read_text().split('later:[')[-1].split(']')[0])
assert len(endings)==2
lines+=endings
# One three-cut strip per witness. The last question belongs to the operator.
voices=['bm_george','af_nicole','bf_lily','am_echo','bf_isabella']
for q,r in re.findall(r"question:'([^']+)',\s+answers:.*?replies:\[([^\]]+)\]",(src/'choices.ts').read_text(),re.S)[:5]:
    lines+=[q]+[reply.strip('“”') for reply in strings(r)]
assert len(lines)==125
lines+=strings(book.split('export const sides=[')[1].split(']')[0])
assert len(lines)==127
reverse=(src/'other-ear.ts').read_text()
lines+=strings(reverse.split('export const otherEar=[')[1].split(']')[0])
lines+=strings(reverse.split('export const splice=')[1])
assert len(lines)==134
# The same knock changes distance across the tape. A faint pre-echo
# in the suite arrives on the previous turn of the reel.
def room_sound(a,i,sr,rng):
    if i==21:
        n=int(.63*sr)
        return np.pad(a,(n,0))+.16*np.pad(a,(0,n))
    if i in (0,1,2,72,73,102):
        tail={0:1.55,1:1.04,2:1.25,72:1.3,73:1.1,102:1.8}[i]
        t=np.arange(int(tail*sr))/sr
        sound=rng.normal(0,.00115,len(t))
        if i==0:
            # Swell of the sea through the atrium.
            air=np.convolve(rng.normal(size=len(t)),np.hanning(42)/21,mode='same')
            sound+=.075*air*np.sin(np.pi*t/tail)**1.5
        if i!=1:
            for start,strength in [(.22,.094),(.36,.028),(.65,.069),(.78,.017)]:
                u=np.maximum(0,t-start)
                sound+=strength*np.exp(-17*u)*(np.sin(2*np.pi*372*u)+.37*np.sin(2*np.pi*614*u))
        return np.concatenate((a,sound))
    return a

for i,text in enumerate(lines):
    out=output/f'{i:03}.mp3'
    if out.exists() and not os.getenv('RERENDER'): continue
    selection=os.getenv('CUTS','')
    if selection and str(i) not in selection.split(','): continue
    rng=np.random.default_rng(i)
    if 110<=i<125:
        name=voices[(i-110)//3]
        a,sr=k.create(text,voice=name,speed=.89,lang='en-gb' if name[0]=='b' else 'en-us')
        # A trace of the reflection arrives through the wall first.
        offset=int(sr*.19)
        echo=np.pad(a,(offset,int(.42*sr)))
        echo[:len(a)]+=.12*a
        for delay,attenuation in [(.084,.27),(.153,.16),(.206,.12),(.335,.064)]:
            j=offset+int(delay*sr)
            echo[j:j+len(a)]+=a*attenuation
        a=echo*.79
    else:
        a,sr=k.create(text.replace('…','...'),voice=style,speed=(.968 if i>=127 else .876)+rng.uniform(-.026,.018),lang='en-us')
        if i>=127:
            # Running sound from the projection booth, with a repeating
            # claw and a soft flutter as the perforations cross the gate.
            a=np.pad(a,(int(.48*sr),int(.63*sr)))
            t=np.arange(len(a))/sr
            gate=(t*24+.07*np.sin(t*7))%1
            a+=.008*np.sin(2*np.pi*144*t)+.023*rng.normal(size=len(t))*np.exp(-gate*9)
    # Worn capstan, the small leader before the voice, a contact and spool noise.
    t=np.arange(len(a))/sr
    x=t+.00056*np.sin(t*5)+.00003*np.sin(t*42)
    a=np.interp(x,t,a)
    a=np.pad(a,(int(.16*sr),int(.24*sr)))
    a+=rng.normal(0,.00115,len(a))
    click=rng.normal(0,.027,640)*np.exp(-np.arange(640)/110)
    a[360:1000]+=click
    a=room_sound(a,i,sr,rng)
    a[:200]*=np.linspace(0,1,200)
    a[-3100:]*=np.linspace(1,0,3100)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-af','highpass=f=148,lowpass=f=4500,acompressor=threshold=0.11:ratio=2:attack=8:release=90,asetrate=23250,aresample=24000','-b:a','64k',str(out)],input=a.astype('<f4').tobytes(),check=True)
    print(out.stem,round(len(a)/sr,1),text[:36],flush=True)
