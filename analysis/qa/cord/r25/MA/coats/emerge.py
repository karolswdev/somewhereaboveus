from common import *
from PIL import ImageDraw
SHEETS=dict(shell=dict(size=2048,mats=['orange','cream','page','leafs'],norm=1.),frame=dict(size=2048,mats=['grey','cup','black','steel'],norm=1.))
def moulded(d,base,pale,dark,ink=0):
    """Pebbled polypropylene, polished where people have sat, dragged about by its edges for twenty years."""
    x,y,z=d.L.T;f=d.vol(.09,901,oct=3);c=np.broadcast_to(hexc(base),(d.n,3))*(1+.035*f)[:,None];a,e=d.cells(.0026,91);seat=np.exp(-(((x)/.13)**2+((z-.03)/.13)**2))*step(d.N[:,1],.5,.9);peb=np.sqrt(np.clip(e,0,.7))*(1-.65*seat);c=c*(.92+.11*peb)[:,None]
    s=np.clip(scratches(d,.40,1200,150,21,.08)*1.3,0,1)*step(d.vol(.07,902),-1.2,.4);c=mix(c,hexc(pale),s*.55);ed=d.edge(60,220)*step(d.vol(.012,903,oct=2),-.3,1.1);c=mix(c,hexc(pale),ed*.30);g=step(d.vol(.03,904,oct=4)+1.0*(1-d.ao),1.5,3.0);c=mix(c,hexc(dark),g*.26)
    if ink:q=np.clip(scratches(d,.62,1400,26,33,.07)*1.5,0,1)*(z<-.12)*(x>.0)*(d.N[:,2]>.3);c=mix(c,hexc('#3c4f7c'),q*.75)
    return out(c,.44-.14*seat+.03*f+.12*s+.15*g,0*f,peb*1.3e-4-s*2e-5+f*2e-5)
def orange(d):return moulded(d,'#b84a17','#e39a6a','#4a2410')
def cream(d):return moulded(d,'#b9a57e','#ddd0b2','#6e5c40',1)
_m=None
def score(w=1680,h=2240):
    """Eight staves of nothing in particular, engraved: 8 dots a millimetre."""
    ims=[]
    for pg in(0,1):
        g=np.random.default_rng(70+pg);k=2;im=Image.new('L',(w*k,h*k),0);d=ImageDraw.Draw(im);u=8*k;L=lambda *a,**q:d.line([v*u for v in a],**q)
        for r in range(8):
            y=20+r*32.2;x0,x1=(16 if r else 24)+0,196
            for i in range(5):L(x0,y+i*1.85,x1,y+i*1.85,fill=150,width=k)
            for x in [x0,x1]:L(x,y,x,y+7.4,fill=200,width=k+1)
            # a clef
            cx=x0+5;t=np.linspace(0,1,40);pts=[((cx+1.9*np.sin(q*2*pi*1.45+.4)*(1-.35*q))*u,(y+8.8-11.4*q)*u) for q in t];d.line(pts,fill=235,width=3*k);L(cx+.2,y-2.2,cx+.8,y+9.6,fill=235,width=2*k);d.ellipse([(cx-.9)*u,(y+8.9)*u,(cx+.7)*u,(y+10.4)*u],fill=235)
            if r==0:
                for j in(0,1):d.line([((cx+5.2)*u,(y+j*3.7+.2)*u),((cx+7.0)*u,(y+j*3.7+1.6)*u),((cx+5.2)*u,(y+j*3.7+3.3)*u)],fill=230,width=3*k)
            x=x0+13;p=g.integers(1,8);bars=4;bw=(x1-x)/bars
            for b in range(bars):
                bx=x+b*bw
                if b:L(bx-2,y,bx-2,y+7.4,fill=200,width=k+1)
                q=bx+1.5;end=x+(b+1)*bw-5
                while q<end:
                    n=int(g.choice([1,2,4,4,4]));sp=(4.1 if n==4 else 5.4 if n==2 else 7.5)
                    if q+n*sp>end+3:n=1
                    if n==1 and g.random()<.22:d.line([(q*u,(y+1.6)*u),((q+1.4)*u,(y+3.2)*u),((q+.2)*u,(y+4.4)*u),((q+1.5)*u,(y+6)*u)],fill=235,width=3*k);q+=sp;continue
                    ps=[];
                    for i in range(n):p=int(np.clip(p+g.integers(-2,3),-1,9));ps.append(p)
                    up=np.mean(ps)<4;hy=[y+7.4-pp*.925 for pp in ps];st=[(q+i*sp+(1.15 if up else -1.15)) for i in range(n)];top=(min(hy)-6.4) if up else (max(hy)+6.4);sl=(hy[-1]-hy[0])*.25
                    for i in range(n):
                        cx_=q+i*sp;e=[((cx_+1.32*np.cos(a)*np.cos(-.35)-.88*np.sin(a)*np.sin(-.35))*u,(hy[i]+1.32*np.cos(a)*np.sin(-.35)+.88*np.sin(a)*np.cos(-.35))*u) for a in np.linspace(0,6.28,18)]
                        if n==1 and g.random()<.3:d.line(e+[e[0]],fill=235,width=3*k)
                        else:d.polygon(e,fill=240)
                        te=top+sl*(i/max(n-1,1)) if n>1 else (hy[i]-6.4 if up else hy[i]+6.4);L(st[i],hy[i],st[i],te,fill=220,width=k+1)
                        if ps[i]<=-1:L(cx_-2,hy[i],cx_+2,hy[i],fill=170,width=k+1)
                        if g.random()<.08:d.text(((cx_-3.2)*u,(hy[i]-1.6)*u),'#',fill=220)
                    if n>1:
                        for j in range(1 if n==2 else int(g.integers(1,3))):o=j*1.7*(1 if up else -1);d.polygon([(st[0]*u,(top+o)*u),(st[-1]*u,(top+sl+o)*u),(st[-1]*u,(top+sl+o+.95*(1 if up else -1))*u),(st[0]*u,(top+o+.95*(1 if up else -1))*u)],fill=235)
                    if n==4 and g.random()<.35:a=np.linspace(0,1,14);o=(1 if up else -1);d.line([((q+(n-1)*sp*v)*u,((max(hy) if up else min(hy))+o*(2.2+1.8*np.sin(pi*v)))*u) for v in a],fill=200,width=k+1)
                    q+=n*sp+1.6
        ims.append(np.asarray(im.resize((w,h),Image.LANCZOS),np.float32)/255)
    return ims
def page(d):
    global _m
    if _m is None:_m=score()
    # In the desk's own plane: x across from the fold, v up the page.
    x,y,z=d.L.T;v=y;t=1-(v+.156)/.280;f=d.vol(.05,911,oct=3);ink=np.zeros(d.n,np.float32)
    for q in(-1,1):
        k=x*q>0;u=(x/.210+(1 if q<0 else 0));m=_m[0 if q<0 else 1];ink=np.where(k,nd.map_coordinates(m,np.stack([t*m.shape[0],u*m.shape[1]]),order=1,mode='constant'),ink)
    c=np.broadcast_to(hexc('#dccbaa'),(d.n,3))*(1+.02*f)[:,None];e=np.minimum(np.minimum(.210-np.abs(x),t*.28),(1-t)*.28);c=mix(c,hexc('#a98a5c'),step(e+.006*f,.020,.0)*.55);sp=step(d.vol(.0030,912),2.3,2.7);c=mix(c,hexc('#9a7a4c'),sp*.35);th=step(np.hypot(np.abs(x)-.195,(t-.93)*.28),.030,.008);c=mix(c,hexc('#8f7550'),th*.35);c=mix(c,hexc('#5d4a30'),step(np.abs(x),.012,.0)*.35);c=mix(c,hexc('#1f1c1a'),ink*.90);return out(c,.84+0*f,0*f,f*3e-5)
def leafs(d):f=d.vol(.04,913,oct=2);l=np.sin(d.L[:,2]/.00042*pi);return out(np.broadcast_to(hexc('#cdb88f'),(d.n,3))*(1+.05*f+.10*l*(np.abs(d.N[:,2])<.6))[:,None],.9+0*f,0*f,0*f)
def grey(d):
    y=d.L[:,1];c,r,m,h=enamel(d,'#7d7c78','#a3a29c','#7b5a3c',wear=1.05,rough=.34,zone=.30+.4*step(y,.09,.03),rust=1.2,chip=.0042,thick=5e-5);return out(c,r,m,h)
def cup(d):c,r,m,h=rubber_(d,'#1f1d1b',.66);return out(c,r,m,h)
def black(d):c,r,m,h=enamel(d,'#1f1f1f','#3d3c3a','#9a8672',wear=.80,rough=.36,zone=.10,rust=.5,chip=.0045,thick=5e-5);return out(c,r,m,h+d.vol(.0018,914)*8e-6)
steel_=steel
def steel(d):return out(*steel_(d,'#a9a8a3',.24,.7))
