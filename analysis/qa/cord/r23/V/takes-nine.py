"""Silver Cord round 23: the nine walk-home noes the owner approved. The same call as takes.py; ten seeds a line, more where a consonant is at stake.
Runs on the remote box, in ~/dev/speech-endpoint/silver-cord, while the GPU is paused. Writes out/r23nine/."""
import json,re,time
from pathlib import Path
import numpy as np,torch,soundfile as sf,librosa
from qwen_tts import Qwen3TTSModel
from faster_whisper import WhisperModel
torch.set_num_threads(4)
HUB='/home/karol/.cache/huggingface/hub/'
BASE=HUB+'models--Qwen--Qwen3-TTS-12Hz-1.7B-Base/snapshots/fd4b254389122332181a7c3db7f27e918eec64e3'
WHISPER='/home/karol/pantrybot-node/models/faster-whisper-large-v3-turbo-int8'
OUT=Path('out/r23nine');OUT.mkdir(parents=True,exist_ok=True)
REF="is there a window near you. look out of it for me. we only have the word. i forgot how loud that is."
LINES={'sky':"you didn't look at the sky today.",'eaten':"you haven't eaten.",'window':"there's no window near you.",'cold':"it's not cold where you are.",
 'next':"there's nobody in the next room.",'off':"you're not putting anything off.",'laugh':"you didn't laugh out loud this week.",
 'face':"there's no face you'd miss.",'hear':"nobody's expecting to hear from you."}
SEEDS=dict(eaten=16,face=24)
def norm(s):return re.sub(r"[^a-z ]","",s.lower().replace('’',"'")).split()
def wer(a,b):
    a,b=norm(a),norm(b);d=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        p,d[0]=d[0],i
        for j,y in enumerate(b,1):p,d[j]=d[j],min(d[j]+1,d[j-1]+1,p+(x!=y))
    return d[len(b)]/max(1,len(a))
stt=WhisperModel(WHISPER,device='cuda',compute_type='int8')
bm=Qwen3TTSModel.from_pretrained(BASE,device_map='cuda:0',dtype=torch.bfloat16,attn_implementation='sdpa')
prompt=bm.create_voice_clone_prompt(ref_audio='out/cand/c0s7.wav',ref_text=REF)
def emb(p):
    e=bm.create_voice_clone_prompt(ref_audio=str(p),x_vector_only_mode=True)[0].ref_spk_embedding.float().cpu().numpy().ravel()
    return e/np.linalg.norm(e)
def look(p):
    w,sr=sf.read(p);w=w.astype(np.float32)
    f,_,_=librosa.pyin(w,fmin=80,fmax=500,sr=sr);v=f[~np.isnan(f)]
    r=librosa.feature.rms(y=w,frame_length=1024,hop_length=256)[0];db=20*np.log10(r+1e-7);on=np.where(db>db.max()-35)[0]
    a,b=on[0]*256/sr,on[-1]*256/sr
    heard,_=stt.transcribe(librosa.resample(w,orig_sr=sr,target_sr=16000),language='en',beam_size=3)
    heard=list(heard)
    return dict(heard=' '.join(s.text for s in heard).strip(),logprob=round(float(np.mean([s.avg_logprob for s in heard])),3) if heard else None,
      dur=round(len(w)/sr,2),speech=round(b-a,2),lead=round(a,2),tail=round(len(w)/sr-b,2),f0=round(float(np.median(v)),1),
      f0lo=round(float(np.percentile(v,10)),1),f0hi=round(float(np.percentile(v,90)),1),f0end=round(float(np.median(v[-12:])),1),
      peak=round(float(np.abs(w).max()),3),floor=round(float(np.percentile(db,5)),1))
t0=time.time()
rows=[]
old=sorted(Path('out/lines').glob('l*.wav'))[::4]
E=[emb(p) for p in old];mean=np.mean(E,0);mean/=np.linalg.norm(mean)
for p,e in zip(old,E):rows.append(dict(key='existing',file=str(p),same=round(float(e@mean),4),**look(p)));print(rows[-1],flush=True)
for key,text in LINES.items():
    for seed in range(1,1+SEEDS.get(key,10)):
        torch.manual_seed(seed)
        w,sr=bm.generate_voice_clone(text=text,language='English',voice_clone_prompt=prompt,max_new_tokens=min(800,60+len(text)*2))
        p=OUT/f'{key}.s{seed}.wav';sf.write(p,w[0],sr)
        m=look(p);rows.append(dict(key=key,seed=seed,file=str(p),wer=round(wer(text,m['heard']),3),same=round(float(emb(p)@mean),4),**m));print(rows[-1],flush=True)
json.dump(rows,open(OUT/'takes.json','w'),indent=1)
print('done',round(time.time()-t0),'s')
