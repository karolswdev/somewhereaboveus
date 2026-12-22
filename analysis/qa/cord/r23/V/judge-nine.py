"""Hear each treated take twice over: what whisper writes, and how much likelier the approved words are than the same words
with the consonant at stake lost ("you have eaten.", "you miss"): log-odds, above 0 the consonant is there.
python (with openai-whisper) judge-nine.py file.ogg...   (the file name begins with the line's id)"""
import sys,json,whisper,torch
from pathlib import Path
from whisper.tokenizer import get_tokenizer
m=whisper.load_model('large-v3-turbo',device='cpu');tk=get_tokenizer(m.is_multilingual,num_languages=m.num_languages,language='en',task='transcribe')
P={'sky':("You didn't look at the sky today.",["You did look at the sky today.","You looked at the sky today."]),
'eaten':("You haven't eaten.",["You have eaten.","You've eaten.","You hadn't eaten."]),
'window':("There's no window near you.",["There's a window near you.","There's window near you."]),
'cold':("It's not cold where you are.",["It's cold where you are.","It's a cold where you are."]),
'next':("There's nobody in the next room.",["There's somebody in the next room."]),
'off':("You're not putting anything off.",["You're putting anything off.","You're not putting nothing off."]),
'laugh':("You didn't laugh out loud this week.",["You did laugh out loud this week.","You laughed out loud this week."]),
'face':("There's no face you'd miss.",["There's no face you miss.","There's no face you missed.","There's no face to miss."]),
'hear':("Nobody's expecting to hear from you.",["Nobody expecting to hear from you.","Somebody's expecting to hear from you."])}
@torch.no_grad()
def lp(enc,t):
    ids=list(tk.sot_sequence_including_notimestamps);body=tk.encode(' '+t)+[tk.eot];x=torch.tensor([ids+body])
    q=m.decoder(x[:,:-1],enc).log_softmax(-1)[0]
    return sum(q[len(ids)-1+i,b].item() for i,b in enumerate(body))
for f in sys.argv[1:]:
    k=Path(f).name.split('.')[0];good,bad=P[k]
    mel=whisper.log_mel_spectrogram(whisper.pad_or_trim(whisper.load_audio(f)),m.dims.n_mels)
    r=whisper.decode(m,mel,whisper.DecodingOptions(language='en',beam_size=5,without_timestamps=True,fp16=False))
    enc=m.encoder(mel[None]);g=lp(enc,good);odds=[round(g-lp(enc,b),1) for b in bad]
    print(json.dumps(dict(id=Path(f).stem,heard=r.text,odds=min(odds),each=odds)),flush=True)
