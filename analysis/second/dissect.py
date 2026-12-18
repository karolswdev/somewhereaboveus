"""Run from the project root. Video frames use the zero-based midpoint of each second."""
from pathlib import Path
from subprocess import check_output,run
import json,numpy as np
from scipy.signal import find_peaks
from PIL import Image,ImageDraw
p=Path(__file__).parent
ref='inputs/second.webm'
probe=check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',ref])
(p/'probe.json').write_bytes(probe)
fps=6025/251
(p/'frames').mkdir(exist_ok=True)
if not (p/'frames/119.jpg').exists():
 run(['ffmpeg','-loglevel','error','-y','-i',ref,'-an','-vf','fps=1:start_time=0,scale=648:1152','-q:v','2','-start_number','0',str(p/'frames/%03d.jpg')],check=True)
raw=check_output(['ffmpeg','-loglevel','error','-i',ref,'-an','-vf','scale=72:128:flags=area','-pix_fmt','rgb24','-f','rawvideo','-'])
v=np.frombuffer(raw,np.uint8).reshape(-1,128,72,3)
delta=np.abs(np.diff(v.astype('int16'),axis=0)).mean(axis=(1,2,3))
peaks=find_peaks(delta,height=13,prominence=9,distance=11)[0]+1
cuts=[0]+peaks.tolist()+[len(v)]
shots=[]
def describe(a):
    y=a@np.array([.2126,.7152,.0722])
    saturation=np.ptp(a,axis=-1)
    swatch=Image.fromarray(a).quantize(colors=6,method=Image.Quantize.MEDIANCUT)
    rgb=swatch.getpalette()
    cols=[('#%02x%02x%02x'%tuple(rgb[k*3:k*3+3]),round(n/a.shape[0]/a.shape[1],3)) for n,k in sorted(swatch.getcolors(),reverse=True)]
    return dict(palette=cols,luma_percentiles_1_10_50_90_99=np.percentile(y,[1,10,50,90,99]).round(2).tolist(),mean_chroma_range=round(float(saturation.mean()),2),black_fraction=round(float((y<12).mean()),4),hot_fraction=round(float((y>221).mean()),4),edge_to_center=round(float(y[:,[0,-1]].mean()/max(1,y[:,24:48].mean())),3))
for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
    mid=(a+b)//2
    shots.append(dict(start=round(a/fps,3),end=round(b/fps,3),index=mid,delta=round(float(delta[a-1]),3) if a else 0,**describe(v[mid])))
(p/'cuts.json').write_text(json.dumps(shots,indent=2))
(p/'optics.json').write_text(json.dumps({f'{s:03}':describe(v[round((s+.5)*fps)]) for s in range(120)},indent=2))
for filename,samples in [('cuts',[(str(d['start']),v[d['index']]) for d in shots]),('timeline',[(str(t),v[round((t+.5)*fps)])for t in range(120)])]:
    width=126;height=224;cols=10
    sheet=Image.new('RGB',(cols*width,((len(samples)+cols-1)//cols)*(height+21)),'#100d16')
    draw=ImageDraw.Draw(sheet)
    for i,(label,im) in enumerate(samples):
        x=i%cols*width;y=i//cols*(height+21)
        sheet.paste(Image.fromarray(im).resize((width,height)),(x,y));draw.text((x+5,y+height+3),label+' s')
    sheet.save(p/(filename+'.jpg'),quality=94)
print(len(v),len(shots),[d['start'] for d in shots])
