from streets import *
stoved=enamel
SHEETS=dict(ground=dict(size=2048,mats=['kerb','flag','soil','moss','grass','leaf'],qn=76,qo=86),steel=dict(size=2048,mats=['zinc','alu','enamel','drum','brass','plinth','liner','paper','lid','gasket'],norm=1.),
 bowl=dict(material=dict(pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],metallicFactor=0,roughnessFactor=.12),alphaMode='BLEND',emissiveFactor=[1.,.55,.20],normalTexture=dict(index=0)),maps=dict(baseColorTexture=lambda:ribs()[0],normalTexture=lambda:ribs()[1],emissiveTexture=lambda:ribs()[2]),q=90),
 lamp=dict(material=dict(pbrMetallicRoughness=dict(baseColorFactor=[1,.8,.5,1],metallicFactor=0,roughnessFactor=.4),emissiveFactor=[1.,.62,.24],extensions=dict(KHR_materials_emissive_strength=dict(emissiveStrength=2.5)))))
def ribs(n=256):
    y,x=np.mgrid[0:n,0:n]/n;s=np.sin(2*pi*x*7);c=np.dstack([.92+.08*s,.86+.08*s,.74+.1*s,.46+.24*s]);v=np.stack([.6*np.cos(2*pi*x*7),0*s,np.ones_like(s)],2);v/=np.linalg.norm(v,axis=2)[...,None];e=(.10+.16*np.clip(s,0,1)**2)[...,None]*np.ones(3);u=lambda a:np.asarray(np.clip(a,0,1)*255,np.uint8);return u(c),u(v*.5+.5),u(e)
_k,_f=kerb,flag
def kerb(d):return _k(d,.16)
def flag(d):return puddled(d,_f(d,.18))
def puddled(d,o):w=.8*step(d.vol(.16,401,oct=3)+.25*d.vol(.03,402),.5,1.4)*(d.N[:,1]>.8);o['r']=o['r']*(1-w)+.16*w;o['c']=o['c']*(1-.36*w)[:,None];o['h']=o['h']*(1-.75*w);return o
def zinc(d):c,r,m,h=zinc_(d,.011);y=d.P[:,1];mud=step(y+.06*d.vol(.05,403,oct=2),.42,.10);c=mix(c,hexc('#5a5444'),mud*.6);r=r+.2*mud;m=m*(1-.6*mud);return out(c,r,m,h)
def alu(d):f=d.vol(.02,404,oct=3);c=np.broadcast_to(hexc('#7d8286'),(d.n,3))*(1+.08*f)[:,None];g=step(d.vol(.012,405,oct=3)+.9*(1-d.ao)+.3*step(d.N[:,1],.2,1),.8,1.9);c=mix(c,hexc('#4f5148'),g*.55);return out(c,.55+.1*f+.2*g,.55-.4*g,d.vol(.0018,406)*2.5e-5+f*3e-5)
def drum(d):
    y=d.P[:,1]-.11;zone=1.0*step(y,.17,.095)+1.1*step(np.abs(y-.900),.016,.004)+.10;c,r,m,h=stoved(d,'#143a2f','#3c6153','#935433',wear=1.05,rough=.20,zone=zone,rust=1.5,chip=.009,thick=1.4e-4);b=(np.abs(y-.672)<.0155);cy,ry,my,hy=stoved(d,'#b98d2f','#cfae62','#5a4a2a',wear=.9,rough=.30,zone=.1,chip=.006);c=np.where(b[:,None],cy,c);r=np.where(b,ry,r)
    run=step(d.vol(.010,407,(1,.05,1),oct=2),1.0,2.2)*step(y,.9,.75);c=mix(c,hexc('#5d6f62'),run*.22);bird=step(d.vol(.018,408,(1,.4,1))+.6*d.vol(.09,409),2.35,2.5)*(y>.88);c=mix(c,hexc('#cfcfc4'),bird*.8);r=r+.4*bird;return rain(d,out(c,r,m,h+bird*2e-4),-.2,count=800,rmax=.0030,h=.32,seed=31)
def plinth(d):c,r,m,h=rubber_(d,'#201f21',.7);return out(c,r,m,h)
def liner(d):f=d.vol(.02,410,oct=3);w=np.abs(d.vol(.014,411,oct=3));return out(np.broadcast_to(hexc('#141416'),(d.n,3))*(1+.2*f)[:,None],.26+.05*f,0*f,w*1.6e-3)
def paper(d):
    y=d.L[:,1];f=d.vol(.006,412,oct=3);c=np.broadcast_to(hexc('#b98d6a'),(d.n,3))*(1+.05*f+.05*d.vol(.0010,413))[:,None];st=step(d.vol(.014,414,oct=2),1.0,1.6);c=mix(c,hexc('#7a5334'),st*.45);return out(grime(c,d,.35),.85-.2*st,0*f,f*2e-5)
def lid(d):f=d.vol(.01,415);c=np.broadcast_to(hexc('#dcdad2'),(d.n,3))*(1+.02*f)[:,None];c=mix(c,hexc('#a08d74'),step(d.vol(.008,416,oct=2),1.1,1.9)*.35);return out(grime(c,d,.4),.36+.05*f,0*f,0*f)
def enamel(d):f=d.vol(.03,417);return out(grime(np.broadcast_to(hexc('#d8d2c2'),(d.n,3))*(1+.03*f)[:,None],d,.3),.35+0*f,0*f,0*f)
def gasket(d):return out(np.broadcast_to(hexc('#101011'),(d.n,3)),np.full(d.n,.7),np.zeros(d.n),np.zeros(d.n))
def brass(d):c,r,m,h=steel(d,'#a8863f',.30,.8);return out(c,r,m,h)
