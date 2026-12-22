"""film.py VID OUT: every take, labelled, with the game's own sound (the master before the volume), as one mp4."""
import json,sys,os,subprocess,numpy as np,soundfile as sf
from PIL import Image,ImageDraw,ImageFont
vid,out=sys.argv[1:3];F='/System/Library/Fonts/Supplemental/Arial Bold.ttf';big,small=ImageFont.truetype(F,30),ImageFont.truetype(F,20)
rooms=[('curtain','Curtain hall','sound: a passing car'),('citadel','Vesper Falls','sound: a bell'),('villa','The villa','sound: a kettle')]
kinds=[('v-old','OLD (round 24)'),('v-backwards','A  "backwards": a piano note, played backwards'),('v-printed','B  "printed": a hand chime at half speed'),('v-felt','C  "felt": the piano pedal and a deck key')]
L=19.0;fps=30;parts=[]
for r,name,obj in rooms:
    for k,label in kinds:
        p=f'{vid}/{k}-{r}';m=json.load(open(p+'.json'));x=np.fromfile(p+'.master.f32',np.float32).reshape(-1,2);rate=m['rate']
        o=int(round((m['ctx0']-m['first'])*rate));x=x[o:] if o>=0 else np.concatenate([np.zeros((-o,2),np.float32),x])
        x=x[:int(L*rate)]*.75;n=int(.15*rate);w=np.linspace(0,1,n)[:,None];x[:n]*=w;x[-n:]*=w[::-1];sf.write(p+'.wav',x,rate)
        t=np.array(m['frames']);tmp=p+'-lab';os.makedirs(tmp,exist_ok=True);last=None
        for i in range(int(L*fps)):
            j=max(0,int(np.searchsorted(t,i/fps*1000,'right'))-1);im=Image.open(f'{p}/{j:04d}.jpg').convert('RGB').resize((1280,720));d=ImageDraw.Draw(im,'RGBA')
            d.rectangle((0,0,1280,64),fill=(8,5,16,190));d.text((24,14),label,font=big,fill=(255,248,233));s=f'{name} · {obj}';d.text((1256-d.textlength(s,font=small),21),s,font=small,fill=(230,214,190))
            now=i/fps
            for q in m['presses']:
                X=440+int(q/L*400);on=0<=now-q<.35;d.ellipse((X-(8 if on else 4),692-(8 if on else 4),X+(8 if on else 4),692+(8 if on else 4)),fill=(255,205,120,255) if now>=q else (255,248,233,110))
            X=440+int(now/L*400);d.line((X,680,X,704),fill=(255,248,233,200),width=2)
            im.save(f'{tmp}/{i:04d}.jpg',quality=88)
        f=p+'.mp4';subprocess.run(['ffmpeg','-v','error','-y','-framerate',str(fps),'-i',f'{tmp}/%04d.jpg','-i',p+'.wav','-c:v','libx264','-crf','30','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','224k','-t',str(L),f],check=True)
        parts.append(f)
open(vid+'/list.txt','w').write(''.join(f"file '{f}'\n" for f in parts))
subprocess.run(['ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',vid+'/list.txt','-c','copy','-movflags','+faststart',out],check=True)
