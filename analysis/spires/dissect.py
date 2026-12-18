"""Measure the 24p portrait transfer at native cadence. Run from repository root."""
import subprocess as sp,json
from pathlib import Path
import numpy as np
from scipy.signal import find_peaks
from PIL import Image,ImageDraw
from fractions import Fraction
out=Path('analysis/spires'); frames=out/'frames'
frames.mkdir(exist_ok=True,parents=True)
src='inputs/spires.webm'
probe=sp.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',src])
(out/'probe.json').write_bytes(probe)
fps=float(Fraction(json.loads(probe)['streams'][0]['avg_frame_rate']))
cmd=['ffmpeg','-v','error','-y','-i',src,'-an']
if not (frames/'051.jpg').exists():
 sp.run(cmd+['-vf','fps=1:start_time=0','-q:v','1','-start_number','0',str(frames/'%03d.jpg')],check=True)
raw=sp.check_output(cmd+['-vf','scale=108:192:flags=area','-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-'])
v=np.frombuffer(raw,np.uint8).reshape(-1,192,108,3)
d=np.abs(np.diff(v.astype('i2'),axis=0)).mean(axis=(1,2,3))
auto=(find_peaks(d,height=40,distance=11)[0]+1).tolist()
soft=[round(t*fps) for t in (9.67,36.64,45.68)]
cuts=[0]+sorted(auto+soft)+[len(v)]
labels=[
 ('spires','Seated rider on tangerine flume','Coral and lime edge light in violet night'),
 ('spires','Steep diving helix through skyscrapers','Glossy orange between green flutes, gold windows and blue cloud banks'),
 ('cloud','Mountain lookout and skyline','Moonlit distant cloud sea, amber reflection'),
 ('masks','Receding overhead orange oculi','Orange light on runner, lavender sky between arches'),
 ('masks','Orange shroud and moon mask','Porcelain white in cool shade'),
 ('spires','Waterfall monoliths, solar orbs, spire finials','Lavender luminous spray, salmon cloud base, navy sky'),
 ('masks','Crescent sentinel and needle','Incandescent gold crown against pale mist'),
 ('masks','Veiled attendant','Cool rim and warm face'),
 ('spires','Obsidian cloud walkers','Nearly black silhouettes over soft pink vapor, golden verticals'),
 ('masks','Singing ceramic fountain','Hard cool reflections on water and glaze'),
 ('masks','Robed runners in shallow water','Magenta, orange and yellow-green hems in white spray'),
 ('masks','Moon and crescent-crown mask','Amber backlight and cool moon'),
 ('spires','Cloud canyon and saucer pilot','Plum towers against backlit rose banks'),
 ('apex','Ecstatic sage and plasma crown','Violet spark spill on velvet and porcelain'),
 ('apex','Ceremonial circle on mirrored cylinder','Backlit blue glass rim, warm high-rise windows'),
 ('apex','Suspended sphere inside A-frame','Lavender-pink spill and cloud whiteout')]
assert len(labels)==len(cuts)-1,(auto,soft)
def hexcol(rgb):return '#%02x%02x%02x'%tuple(np.round(rgb).astype(int))
def stats(im):
 q=im.quantize(10)
 pal=q.getpalette()
 x=np.asarray(im)
 y=x@[.2126,.7152,.0722]
 return dict(palette=[(hexcol(pal[i*3:i*3+3]),round(n/y.size,5)) for n,i in sorted(q.getcolors(),reverse=True)],luma=np.round(np.percentile(y,[5,50,95]),2).tolist(),highlight=hexcol(np.median(x[y>=np.percentile(y,99)],axis=0)))
shots=[]
for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
 mid=(a+b)//2
 realm,motif,light=labels[i]
 shots.append(dict(frame=mid,start=round(a/fps,3),end=round(b/fps,3),kind='opening' if not a else 'dissolve estimate' if a in soft else 'cut',delta=round(d[a-1],2) if a else 0,image=f'cut{i:02}.jpg',realm=realm,motif=motif,lighting=light,**stats(Image.fromarray(v[mid]))))
(out/'cuts.json').write_text(json.dumps(shots,indent=2))
samples={f'{i:03d}':stats(Image.open(frames/f'{i:03d}.jpg').resize((216,384))) for i in range(52)}
pixels=v[[round(t*fps) for t in [1.4,4,5,6.6,7.6,16.9,24.8,26.6,37.4]]].reshape(-1,3)
h,s,l=np.asarray(Image.fromarray(pixels[None]).convert('HSV'))[0].T.astype(float)
h*=360/255
neon={name:hexcol(np.median(pixels[(h>a)&(h<b)&(s>85)&(l>148)],axis=0)) for name,a,b in [('coral',0,18),('amber',24,52),('chartreuse',70,130),('cyan',165,207),('violet',258,297),('magenta',298,335)]}
clouds={f'{t}s':hexcol(np.median(v[round(t*fps),y:y+18,x:x+12].reshape(-1,3),axis=0)) for t,x,y in [(2.5,26,38),(16.8,35,162),(24.5,67,148),(37.5,56,145),(50.5,61,163)]}
manifest=dict(source=src,rate=fps,frames=len(v),method='Mean absolute RGB change above 40 at 108 × 192 with three visually identified dissolves. Midpoint of each interval and each second saved at 2160 × 3840. Palette and fraction by median cut. BT.709 luma percentiles 5, 50 and 95. Neon directions measured by median of saturated bright hue bands in skyline shots. Cloud patches sampled by hand.',neon=neon,clouds=clouds,cuts=shots,samples=samples)
Path('specs/spires_manifest.json').write_text(json.dumps(manifest,indent=2))
print(len(shots),len(v),neon,clouds,flush=True)
sp.run(cmd+['-vf','select='+'+'.join('eq(n\\,'+str(s['frame'])+')' for s in shots),'-fps_mode','passthrough','-q:v','1','-start_number','0',str(frames/'cut%02d.jpg')],check=True)
sheet=Image.new('RGB',(960,4*454),'#150e27');draw=ImageDraw.Draw(sheet)
for i,s in enumerate(shots):
 x=i%4*240;y=i//4*454
 sheet.paste(Image.open(frames/s['image']).resize((240,427)),(x,y))
 draw.text((x+4,y+429),str(s['start'])+' s    '+s['realm'])
sheet.save(out/'cuts.jpg',quality=94)
