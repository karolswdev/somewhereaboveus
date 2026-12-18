"""Decode the film once at reduced resolution for boundaries and colour statistics.
The reference JPEGs retain the native raster. Run from the repository root."""
from pathlib import Path
import numpy as np, json,subprocess as sp
from scipy.signal import find_peaks
from PIL import Image,ImageDraw
from fractions import Fraction
out=Path('analysis/emerge')
src='inputs/EMERGE.webm'
frames=out/'frames'
frames.mkdir(exist_ok=True,parents=True)
probe=sp.check_output(['ffprobe','-v','error','-show_format','-show_streams','-of','json',src])
(out/'probe.json').write_bytes(probe)
fps=float(Fraction(json.loads(probe)['streams'][0]['avg_frame_rate']))
def decode(vf,pattern):
    sp.run(['ffmpeg','-loglevel','error','-y','-i',src,'-an','-vf',vf,'-fps_mode','passthrough','-q:v','1','-start_number','0',str(frames/pattern)],check=True)
if not (frames/'193.jpg').exists():decode('fps=1:start_time=0','%03d.jpg')
themes=[
(0,'cloud','Hazy peach towers, dark ridges and a low orange sun','Daybreak behind clouds'),
(12,'emerge','Robes around a divided ceremonial circle, heavy folds','Blue moon in an arched opening, grazing amber pools on a reflective floor'),
(17,'emerge','Processional aisle and seated assembly','Cold clerestories against orange velvet'),
(24,'emerge','Porcelain witness, coral cone and gold annulus','Violet fill between red and ochre curtains'),
(31,'emerge','Carved wooden gallery with a row of masks','Moonlit arch above orange and lilac cloth'),
(41,'emerge','Crimson vault and floating golden lights','Incandescent gold under raspberry plaster'),
(48,'emerge','Balcony faces beneath the moon','Lateral rose light, deep eye sockets'),
(57,'emerge','Curtain canyon and ritual apparatus','Slashed blue and red side light'),
(65,'ascendancy','Overlaid silhouettes, crystal orbs and stars','Violet and amber optical superimposition'),
(84,'sanctum','Orange craft and tunnel procession','Moon through blue fog, warm rims against moss'),
(94,'sanctum','Staff bearer, masked sentinels, tall pines','Cobalt sky behind the silhouettes'),
(103,'sanctum','Mushroom pavilions, fluted columns and glowing oculi','Amber rings under cool stone caps'),
(112,'sanctum','Radial canopy beams and pyramid forms','Crimson point above steep triangular shafts'),
(119,'sanctum','Seated figure in a recessed pyramid shrine','Soft twilight through the trunks'),
(126,'sanctum','Midnight clearing, initiates in a circle','Warm spots on a nearly black ground'),
(132,'sanctum','Crimson shafts in a pine nave','Rose flare through the branches'),
(137,'valley','Pool, curved cutting and pointed horizon','Clear sun beneath a blue sky'),
(148,'reservoir','Sunlit city weir, pink monoliths and blue pools','Bright waterfall edges, long shadows'),
(165,'valley','Gesturing masked figure and columned oculus','High daylight and a solar flare'),
(178,'cloud','Tower city emerging out of mist','Peach light against a dark blue horizon'),
(185,'emerge','Return to the witness and veils','Overlapping rose and cobalt exposures'),
(191,'titles','EMERGE','White type against blue')]
def stats(im):
    x=np.array(im,dtype=float);y=x@[.2126,.7152,.0722]
    q=im.quantize(8)
    def hexv(c):return '#%02x%02x%02x'%tuple(np.round(c).astype(int))
    def band(mask):return hexv(np.median(x[mask],axis=0))
    pal=q.getpalette()
    hues=[(hexv(pal[k*3:k*3+3]),round(n/y.size,5)) for n,k in sorted(q.getcolors(),reverse=True)]
    p=np.percentile(y,[5,50,95,99])
    return dict(palette=hues,shadow=band(y<=p[0]),highlight=band(y>=p[3]),luma_p05_50_95_99=p.round(2).tolist(),ceiling=hexv(np.median(x[:16],axis=(0,1))))
def spec(t):
    _,room,form,light=next(r for r in reversed(themes) if r[0]<=t)
    return dict(realm=room,motif=form,lighting=light)
samples={}
for i in range(194):
    key=f'{i:03}'
    samples[key]=dict(**spec(i+.5),**stats(Image.open(frames/(key+'.jpg')).resize((256,144))))
data=dict(source=src,rate=fps,method='NNN.jpg samples the midpoint of each second at full resolution. Palette codes and fractions use median cut at 256 by 144. Luma uses BT.709 RGB weights. Motif and light labels describe the surrounding sequence.',samples=samples)
manifest=Path('specs/emerge_manifest.json')
v=np.frombuffer(sp.check_output(['ffmpeg','-loglevel','error','-i',src,'-an','-vf','scale=128:72:flags=area,settb=1/24,setpts=N','-enc_time_base','filter','-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-']),np.uint8).reshape(-1,72,128,3)
d=np.abs(np.diff(v.astype('i2'),axis=0)).mean(axis=(1,2,3))
cuts=[0]+(find_peaks(d,height=13,prominence=9,distance=11)[0]+1).tolist()+[len(v)]
# Use presentation timestamps for irregular VP9 spacing, including repeated frames.
pts=[float(t) for t in sp.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','frame=best_effort_timestamp_time','-of','csv=p=0',src],text=True).splitlines()]
assert len(pts)==len(v)
pts.append(float(json.loads(probe)['format']['duration']))
shots=[]
for i,(a,b) in enumerate(zip(cuts,cuts[1:])):
    mid=(a+b)//2
    shots.append(dict(frame=mid,start=pts[a],end=pts[b],timestamp=pts[mid],delta=round(d[a-1],3) if a else 0,image=f'cut{i:03}.jpg',**spec(pts[mid]),**stats(Image.fromarray(v[mid]))))
(out/'cuts.json').write_text(json.dumps(shots,indent=2))
data.update(cuts=shots,cutMethod='Mean absolute RGB change at 128 by 72, peak height 13, prominence 9, spacing 11 frames. Each cut JPEG is the midpoint frame.')
manifest.write_text(json.dumps(data,indent=2))
print(len(shots),len(v),flush=True)
sheet=Image.new('RGB',(1260,140*((len(shots)+5)//6)),'#100d16')
draw=ImageDraw.Draw(sheet)
for i,s in enumerate(shots):
    x=i%6*210;y=i//6*140
    sheet.paste(Image.fromarray(v[s['frame']]).resize((210,118)),(x,y))
    draw.text((x+4,y+119),str(i)+'    '+str(s['start'])+' s')
sheet.save(out/'cuts.jpg',quality=94)
decode('select='+'+'.join('eq(n\\,'+str(s['frame'])+')' for s in shots),'cut%03d.jpg')
