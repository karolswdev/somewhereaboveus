# Tileable and small textures for the car, made from nothing (numpy, scipy, PIL). python textures.py <out dir>
# (One picture is not made here: grain_n.png, the vinyl's grain, is Poly Haven's brown_leather_nor_gl_1k.jpg at 512, CC0.)
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from scipy import ndimage as nd
out=sys.argv[1];rng=np.random.default_rng(7);pi=np.pi
import os
if not os.path.exists(out+'/grain_n.png'):raise SystemExit('put brown_leather_nor_gl_1k.jpg, at 512 pixels, in '+out+'/grain_n.png')
def save(n,a,**k):Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{out}/{n}.png')
def normal(h,px,strength=1.):
    """h in metres, px metres a pixel; tile-safe; +y up the picture (GL)."""
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*px)*strength;gy=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*px)*strength
    n=np.stack([-gx,gy,np.ones_like(h)],2);n/=np.linalg.norm(n,axis=2)[...,None];return n*.5+.5
def noise(n,s,seed=0):
    r=np.random.default_rng(seed).standard_normal((n,n));f=nd.gaussian_filter(r,s,mode='wrap');return f/f.std()
def beads(n,px,count,rmin,rmax,h,seed,ex=2.2,gap=1.15,stretch=1.):
    """Water beads that do not touch: caps with a soft foot."""
    g=np.random.default_rng(seed);own=np.zeros((n,n));put=[]
    R=np.sort(rmin+(rmax-rmin)*g.random(count)**ex)[::-1];grid={}
    for r in R:
        for _ in range(12):
            x,y=g.random(2)*n*px;ok=True;c=.012;i,j=int(x/c),int(y/c);m=int(n*px/c)
            for a in range(-1,2):
                for b in range(-1,2):
                    for(X,Y,Q)in grid.get(((i+a)%m,(j+b)%m),()):
                        dx=abs(X-x);dy=abs(Y-y);dx=min(dx,n*px-dx);dy=min(dy,n*px-dy)
                        if dx*dx+dy*dy<((Q+r)*gap)**2:ok=False;break
            if ok:grid.setdefault((i%m,j%m),[]).append((x,y,r));put.append((x,y,r));break
    for x,y,r in put:
        k=int(np.ceil(r*1.5*stretch/px))+1;cx,cy=int(x/px),int(y/px);a=np.arange(-k,k+1);yy,xx=np.meshgrid(a,a,indexing='ij')
        wob=1+.13*np.sin(np.arctan2(yy,xx)*2+g.random()*6)+.07*np.sin(np.arctan2(yy,xx)*3+g.random()*6)
        d=np.hypot((xx+cx-x/px)*px,(yy+cy-y/px)*px/stretch)/(r*wob);cap=np.where(d<1,np.sqrt(np.maximum(1-d*d*.92,0))-.283,0)*r*h
        iy,ix=(yy+cy)%n,(xx+cx)%n;own[iy,ix]=np.maximum(own[iy,ix],np.maximum(cap,0))
    return own
def runs(n,px,count,seed,w=(.0012,.003),h=.0006):
    """Threads of water that wander down the tile and close on themselves."""
    g=np.random.default_rng(seed);H=np.zeros((n,n));y=np.arange(n);X=np.arange(n)[None]
    for _ in range(count):
        x=g.random()*n;p=sum(g.normal()*n*.030/(k**1.2)*np.sin(2*pi*k*y/n+g.random()*6.3) for k in range(1,9));ww=(w[0]+(w[1]-w[0])*g.random()**2)/px
        br=.55+.45*np.sin(2*pi*g.integers(1,4)*y/n+g.random()*6.3)+.35*np.sin(2*pi*g.integers(4,11)*y/n+g.random()*6);ww=ww*np.clip(.5+.6*br,.15,1.5)
        d=np.abs((X-(x+p)[:,None]+n/2)%n-n/2)/ww[:,None];H=np.maximum(H,np.where(d<1,np.sqrt(np.maximum(1-d*d,0)),0)*h*np.clip(br,0,1.2)[:,None])
    return H
# --- the car's wet: beads on enamel (0.32 m a tile)
n=1024;px=.32/n
b=beads(n,px,1500,.0005,.0042,.62,1,ex=3.2,gap=1.35);b=nd.gaussian_filter(b,.7,mode='wrap')
peel=noise(n,9,3)*2.2e-6
save('paint_n',normal(b+peel,px,.5))
m=np.clip(b/.0006,0,1);save('paint_r',np.stack([np.zeros_like(m),.20-.13*m,np.zeros_like(m)],2))
# --- glass: beads, runs and a sheet of water (0.55 m a tile)
px=.55/n;g=np.maximum(beads(n,px,3000,.0006,.0032,.7,5,stretch=1.2),np.maximum(runs(n,px,34,6),runs(n,px,9,9,w=(.004,.011),h=.0011)))
sheet=nd.gaussian_filter(np.random.default_rng(4).standard_normal((n,n)),(46,5),mode='wrap');sheet=sheet/sheet.std()*.00016
hgt=nd.gaussian_filter(g,.7,mode='wrap')+sheet;save('glass_n',normal(hgt,px,.8))
lap=np.clip(-nd.gaussian_laplace(hgt,1.6,mode='wrap')/.00005,0,1);mk=np.clip(g/.0007,0,1);a=.11+.07*mk+.34*lap*mk+.05*np.clip(sheet/.0003,-1,1)
c=np.stack([.62+.3*mk,.68+.27*mk,.70+.26*mk],2);save('glass_c',np.dstack([c,np.clip(a,.07,.72)]))
# --- lamps: flutes (headlamp 0.08 m a tile), ribs (small lamps 0.024 m)
n=512;y,x=np.mgrid[0:n,0:n]/n
fl=np.abs(np.sin(pi*x*10))**.8*.0019;wide=np.where((y%.5)<.25,1,.65);step=.0007*(np.abs((y*2)%1-.5)<.018);save('lens_n',normal(nd.gaussian_filter(fl*wide-step,1,mode='wrap'),.08/n,.8))
n=256;y,x=np.mgrid[0:n,0:n]/n
rb=np.abs(np.sin(pi*x*8))**.7*.00042+.00030*np.abs(np.sin(pi*y*4))**.7;save('rib_n',normal(nd.gaussian_filter(rb,.8,mode='wrap'),.024/n,.9))
# coloured lenses: each little prism is deep at its edges and bright in the middle
cx=np.abs(np.sin(pi*x*8))**.6;cy=np.abs(np.sin(pi*y*4))**.6;q=.42+.58*cx*cy;blot=1+.10*noise(n,40,71)
save('amber_c',np.stack([.90*q**.55*blot,.47*q**1.0*blot,.03*q],2));save('red_c',np.stack([.62*q**.7*blot,.020*q,.022*q],2))
# --- tweed (0.072 m a tile, twelve threads of 3 mm each way, two by two)
n=512;T=24;pal=np.array([[.55,.42,.28],[.42,.31,.21],[.66,.55,.40],[.36,.29,.23],[.60,.47,.31],[.50,.40,.30]])
g=np.random.default_rng(12);wc=pal[g.integers(0,6,T)];wf=pal[g.integers(0,6,T)];yy,xx=np.mgrid[0:n,0:n]
wob=noise(n,6,21)*1.6;wo2=noise(n,6,22)*1.6;fx=((xx+wob)*T/n)%T;fy=((yy+wo2)*T/n)%T;ix=fx.astype(int)%T;iy=fy.astype(int)%T
over=((ix//2+iy//2)%2)==0;px_=np.sin(pi*(fx%1));py_=np.sin(pi*(fy%1));along=np.where(over,np.sin(pi*((fy%2)/2)),np.sin(pi*((fx%2)/2)));cross=np.where(over,px_,py_)
h=cross**.6*(.35+.65*along);col=np.where(over[...,None],wc[ix],wf[iy]);fib=noise(n,(1.1),23)*.5+noise(n,2.4,24)*.5
col=col*(.45+.62*h[...,None])*(1+.13*fib[...,None]);lum=col.mean(2,keepdims=True);save('cloth_c',(lum+(col-lum)*.72)*1.24);save('cloth_n',normal((h+.10*fib)*.00055,.072/n,.8))
# --- headlining, pierced (0.048 m a tile)
n=256;y,x=np.mgrid[0:n,0:n]/n;d=np.full((n,n),9.)
for i in range(6):
    for j in range(6):
        cx,cy=(i+.5+(j%2)*.0)/6,(j+.5)/6;d=np.minimum(d,np.hypot((x-cx+.5)%1-.5,(y-cy+.5)%1-.5))
hole=np.clip((.022-d)/.006+.5,0,1);gr=noise(n,1.2,31)*.02;save('head_c',(np.array([.80,.765,.675])*(1-.72*hole[...,None])+gr[...,None]));save('head_n',normal(-hole*.0006+noise(n,1.6,32)*.00002,.048/n,1))
# --- carpet
n=256;c=noise(n,.9,41)*.09+noise(n,3,42)*.05;save('carpet_c',np.array([.215,.165,.125])*(1+c[...,None]*2.2));save('carpet_n',normal(noise(n,1.,41)*.0004,.12/n,1))
# --- tyre: half the way round (1024) by from bead to bead (512)
W,H=1024,512;hh=np.zeros((H,W));v=(np.arange(H)+.5)/H;u=(np.arange(W)+.5)/W
half=[(.1865,.0600),(.1935,.0690),(.1995,.0718),(.2015,.0738),(.2045,.0728),(.222,.0790),(.240,.0808),(.2425,.0822),(.2455,.0808),(.258,.0780),(.2700,.0715),(.2800,.0635),(.2862,.0540),(.2885,.0400),(.2900,.0120)]
prof=np.array([(.20,-.0715),(.240,-.0808),(.2700,-.0715),(.2862,-.0540)]+[(r,-a) for r,a in half[13:]]+half[::-1]);w=np.r_[0,np.cumsum(np.linalg.norm(np.diff(prof,axis=0),axis=1))];w/=w[-1]
vv=1-v;r_=np.interp(vv,w,prof[:,0]);x_=np.interp(vv,w,prof[:,1]);uu=np.broadcast_to(u,(H,W))
tread=(r_>.2855)[:,None]*(np.abs(x_)<.056)[:,None]
for g_ in(-.0375,-.0125,.0125,.0375):hh-=np.clip((.0026-np.abs(x_-g_))/.0008+.5,0,1)[:,None]*.004
# blocks: slanted sipes on the ribs, wider notches on the shoulders
ph=(uu*28+np.sign(x_)[:,None]*x_[:,None]*22)%1;sh=(np.abs(x_)>.041)[:,None]
hh-=tread*np.where(sh,(np.abs(ph-.5)<.085)*.0030,(np.abs(((uu*56+x_[:,None]*30)%1)-.5)<.05)*.0015)
hh+=((np.abs(r_-.2485)<.0010)|(np.abs(r_-.2155)<.0007)|(np.abs(r_-.263)<.0006))[:,None]*.0005*(x_>0)[:,None]
fine=(np.abs(r_-.256)<.0055)[:,None]*(x_>0)[:,None];hh+=fine*.00025*(np.sin(uu*2*pi*200)>0)
tx=Image.new('L',(W,60),0);dr=ImageDraw.Draw(tx);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf',26);dr.text((60,12),'155 SR 13',255,f);dr.text((400,12),'TUBELESS',255,f);dr.text((720,12),'STEEL RADIAL',255,f)
ta=np.asarray(tx.rotate(180))/255.;row=int(np.argmin(np.abs(r_-.2305)+(x_<0)*1.));hh[row-30:row+30]=np.maximum(hh[row-30:row+30],ta*.0006)
save('tyre_n',normal(nd.gaussian_filter(hh,.7)+noise(1024,1,51)[:H]*.00001,.0008,.8))
al=np.full((H,W),.040);al=al+.0012*noise(1024,8,52)[:H];al=np.where(tread,al+.018,al);wet=np.clip(noise(1024,14,53)[:H],-1,1)
save('tyre_c',np.stack([al*1.03,al,al*.98],2)**(1/2.2));
# --- instruments
W,H=512,256;im=Image.new('RGB',(W,H),(14,14,15));d=ImageDraw.Draw(im);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed.ttf',17);cream=(226,218,190)
for k in(0,1):
    c=(128+256*k,128);n_=16 if k==0 else 14
    for i in range(n_*2+1):
        a=np.radians(225-270*i/(n_*2));q=np.array([np.cos(a),-np.sin(a)]);l=20 if i%4==0 else 13 if i%2==0 else 8;p0=c+q*108;p1=c+q*(108-l);d.line([*p0,*p1],cream,3 if i%4==0 else 2)
        if i%4==0:t=str(i//2*10 if k==0 else i//4*10);b=d.textbbox((0,0),t,f);pp=c+q*74;d.text((pp[0]-(b[2]-b[0])/2,pp[1]-(b[3]-b[1])/2-3),t,cream,f)
    if k==0:d.rectangle([c[0]-34,c[1]+38,c[0]+34,c[1]+58],(4,4,4),(90,86,76));d.text((c[0]-28,c[1]+38),'48 207',cream,f)
    else:
        for j,cc in enumerate(((60,18,14),(20,44,20),(64,44,10))):d.ellipse([c[0]-34+26*j,c[1]+40,c[0]-20+26*j,c[1]+54],cc)
im.save(out+'/gauge_c.png')
W,H=256,64;im=Image.new('RGB',(W,H),(44,36,24));d=ImageDraw.Draw(im);d.line([12,32,244,32],(214,196,140),2)
for i in range(24):d.line([14+i*10,32,14+i*10,32-(12 if i%4==0 else 6)],(214,196,140),2)
d.rectangle([150,8,153,56],(200,60,30));im.save(out+'/gauge2_c.png')
# --- plate
W,H=768,166;im=Image.new('RGB',(W,H),(214,208,190));d=ImageDraw.Draw(im);f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf',118);t='LRV 417';b=d.textbbox((0,0),t,f)
d.rounded_rectangle([7,7,W-8,H-8],14,None,(30,30,32),4);d.text(((W-b[2]+b[0])/2-b[0],(H-b[3]+b[1])/2-b[1]),t,(26,26,28),f)
a=np.asarray(im).astype(float)/255;k=noise(1024,5,61)[:H,:W]*.02+noise(1024,40,62)[:H,:W]*.02;dirt=np.linspace(0,.10,H)[:,None];a=a*(1+k-dirt)[...,None];save('plate_c',a)
