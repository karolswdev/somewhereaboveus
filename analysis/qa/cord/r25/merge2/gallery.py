#!/usr/bin/env python3
"""gallery.jpg and gallery-phone.mp4 out of the clips, which are given their names in the order of the night.  gallery.py <objects dir> <work dir>   (Pillow, ffmpeg)"""
import subprocess as sp,sys,os
from PIL import Image,ImageDraw,ImageFont
O,W=sys.argv[1:];os.makedirs(W,exist_ok=True)
T=[('mall','The Skymall','mop, bucket and floor sign'),('emerge','Emergence','school chairs and music stand'),('sanctum','Forest Sanctum','garden fence and mower'),('arcade','Spectrum Arcade','platform bench'),
('lobby','','luggage trolley and desk'),('suite','','wall clock, the real time'),('wardrobe','Vestments','the coats'),('shoes','Vestments','the shoes, always there'),
('procession','Processional Way','kitchen table'),('curtain','','the bed as it was left'),('organ','','pew'),('cathedral','','wedding chairs'),('pool','','lane rope'),('gallery','Silver Pools','the car, already approved'),
('valley','','bus stop'),('citadel','Vesper Falls','bicycle'),('gorge','','pavement, lamp post, glove'),('pyramids','Sea of Pyramids','tent and torch'),('forest','','bin and street lamp'),('temple','','birthday table'),
('canal','','wet street and bin'),('villa','','packed case'),('cloud','City Above Clouds','aeroplane seats'),('spires','Neon Spires',"driver's place"),('masks','Fountain of Masks','telephone'),('apex','A-Frame Observatory','desk lamp'),
('terrace','Ovoid Terrace','breakfast table'),('disc','World Disc','the room below')]
import json
names=json.load(open(sys.argv[1]+'/../../merge2/rooms.json'))
F='/System/Library/Fonts/Supplemental/Arial.ttf'
f=ImageFont.truetype(F,24)
def text(t):return (names.get({'shoes':'wardrobe'}.get(t[0],t[0])) or t[1])+' · '+t[2]
S='mop chairs fence bench trolley clock coats shoes kitchen-table bed pew wedding-chairs lane-rope car bus-stop bicycle pavement tent litter-bin birthday street suitcase aeroplane-seats driving-seat telephone lamp breakfast-table room-below'.split()
clip={t[0]:f'{O}/{i+1:02}-{S[i]}-{t[0]}.mp4' for i,t in enumerate(T)}
for k,v in clip.items():
    if os.path.exists(f'{O}/{k}.mp4'):os.replace(f'{O}/{k}.mp4',v)
tw,th,c=800,450,4;rows=-(-len(T)//c);sheet=Image.new('RGB',(c*(tw+8)+8,rows*(th+48)+8),'#141414');d=ImageDraw.Draw(sheet)
for i,t in enumerate(T):
    at={'shoes':7,'disc':9.6}.get(t[0],8.9);p=f'{W}/{t[0]}.png'
    sp.run(['ffmpeg','-y','-v','error','-ss',str(at),'-i',clip[t[0]],'-frames:v','1',p],check=True)
    x,y=8+i%c*(tw+8),8+i//c*(th+48);sheet.paste(Image.open(p).convert('RGB').resize((tw,th),Image.LANCZOS),(x,y));d.text((x+4,y+th+8),text(t),fill='#ddd',font=f)
sheet.save(f'{O}/gallery.jpg',quality=88)
D=8.6;parts=[]
for t in T:
    l=Image.new('RGBA',(854,480));dl=ImageDraw.Draw(l);g=ImageFont.truetype(F,20);s=text(t);w=dl.textlength(s,font=g);dl.rounded_rectangle((14,440,30+w,470),6,fill=(0,0,0,150));dl.text((22,444),s,fill='#eee',font=g);l.save(f'{W}/l.png')
    st=.3
    o=f'{W}/{t[0]}.cut.mp4'
    sp.run(['ffmpeg','-y','-v','error','-ss',str(st),'-t',str(D),'-i',clip[t[0]],'-i',f'{W}/l.png','-filter_complex',f'[0:v]scale=854:480,fps=30,setsar=1[v];[v][1:v]overlay,format=yuv420p[o];[0:a]aresample=48000,aformat=channel_layouts=stereo,apad,atrim=0:{D},afade=in:d=0.1,afade=out:st={D-.25}:d=0.25[s]','-map','[o]','-map','[s]','-t',str(D),'-c:v','libx264','-crf','14','-preset','veryfast','-c:a','aac','-b:a','192k',o],check=True);parts.append(o)
open(f'{W}/list.txt','w').write(''.join(f"file '{p}'\n" for p in parts))
for n in (1,2):sp.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',f'{W}/list.txt','-c:v','libx264','-b:v','790k','-preset','slow','-pass',str(n),'-passlogfile',f'{W}/pass',*(['-an','-f','null','/dev/null'] if n==1 else ['-c:a','aac','-b:a','96k','-movflags','+faststart',f'{O}/gallery-phone.mp4'])],check=True)
print(os.path.getsize(f'{O}/gallery-phone.mp4')/1e6,'MB',len(T))
