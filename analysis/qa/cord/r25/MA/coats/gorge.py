from streets import *
SHEETS=dict(ground=dict(size=2048,mats=['flag'],norm=1.,qn=76,qo=84),edge=dict(size=2048,mats=['kerb','soil'],norm=1.,qn=76,qo=84),post=dict(size=2048,mats=['iron','wool','grass','moss','leaf','brass']),
 glass=dict(material=dict(pbrMetallicRoughness=dict(baseColorFactor=[1,1,1,1],metallicFactor=0,roughnessFactor=.12),alphaMode='BLEND',doubleSided=True),maps=dict(baseColorTexture=lambda:pane()),q=90))
def pane(n=512):f=tile2(n,40,3)*.5+tile2(n,9,4)*.35+tile2(n,1.5,5)*.2;y=np.mgrid[0:n,0:n][0]/n;a=np.clip(.32+.12*f+.05*np.cos(2*pi*y),.08,.5);return np.asarray(np.clip(np.dstack([.66+.05*f,.69+.05*f,.70+.05*f,a]),0,1)*255,np.uint8)
_fl=flag
def flag(d):
    # Hairlines that have run on from the break into the two halves, and the break's own crumbled lip.
    o=_fl(d);x,y,z=d.P.T;k=(np.abs(x)<.45)&(z>-.6)&(d.N[:,1]>.5);w=.006*d.vol(.02,331)+.003*d.vol(.006,332);cr=np.zeros(d.n)
    for a,b in(((.045,-.18),(.20,-.235)),((.20,-.235),(.445,-.21)),((.02,-.33),(-.13,-.30)),((-.13,-.30),(-.27,-.375)),((-.27,-.375),(-.30,-.60)),((-.01,-.44),(.10,-.50)),((.10,-.50),(.13,-.60))):
        a,b=np.array(a),np.array(b);q=np.stack([x+w,z+w*.7],1)-a;e=b-a;t=np.clip((q@e)/(e@e),0,1);cr=np.maximum(cr,step(np.hypot(*(q-t[:,None]*e).T),.0024,.0008))
    cr=cr*k*step(d.vol(.05,333),-1.3,-.4);o['c']=mix(o['c'],hexc('#241f19'),cr*.8);o['h']=o['h']-cr*1.4e-3;lx=np.interp(-z,[.01,.18,.31,.43,.5965],[.085,.034,.012,-.020,-.040]);lip=k*step(np.abs(x-lx)+.006*d.vol(.012,334,oct=2),.040,.018);o['c']=mix(o['c'],hexc('#5a5146'),lip*.45);o['h']=o['h']-lip*np.clip(d.vol(.007,335,oct=2),0,2)*1.2e-3;return o
def iron(d):
    # Painted every few years since it was put up: runs, brush marks, blisters, and iron where it has let go.
    c,r,m,h=enamel(d,'#343d39','#58625d','#7a5a40',wear=1.35,rough=.38,zone=.20,rust=2.0,chip=.008,thick=2.6e-4);y=d.P[:,1];b=d.vol(.010,321,oct=3);h=h+b*1.1e-4+d.vol(.0035,322,(1,.2,1))*2.5e-5;st=step(d.vol(.006,323,(1,.05,1),oct=2)+.7*(1-d.ao),1.7,2.7);c=mix(c,hexc('#7a4a28'),st*.34);al=step(d.vol(.03,324,oct=3)-1.2*(y-.10)*3.2,.2,1.2)*step(y,.55,.12);c=mix(c,hexc('#5c6a35'),al*.55);return out(c,np.clip(r+.08*b+.2*al,.2,1),m,h)
def wool(d):
    # Stocking stitch: columns of little vees along the hand; the cuff in ribs.
    x,y,z=d.L.T;cuff=step(-z,.046,.050);w=.0034;p=.0026;u=(x/w)%1;s=np.abs(u-.5)*2;v=(z/p+s*.85)%1;st=np.sin(pi*v)**.6*(1-np.abs(2*s-1)**3*.8);rib=.5+.5*np.cos(x/.0062*2*pi);k=st*(1-cuff)+cuff*(.35*st+.65*rib);f=d.vol(.02,325,oct=3);fz=d.vol(.0007,326,oct=2)
    c=mix(hexc('#541317'),hexc('#a53434'),np.clip(.18+.72*k+.08*fz+.08*f,0,1));damp=step(z+.02*f,.055,.105)+.5*step(d.vol(.03,327,oct=2),.3,1.4);c=mix(c,c*.52,np.clip(damp,0,1));pill=step(d.vol(.0022,328),2.0,2.6);c=mix(c,hexc('#c9615a'),pill*.5);c=c*(1-.5*step(1-d.ao,.4,.95))[:,None]
    return out(c,.97-.12*np.clip(damp,0,1),0*f,k*9e-4+fz*7e-5+pill*2e-4)
def brass(d):f=d.vol(.01,329,oct=3);return out(grime(np.broadcast_to(hexc('#8a6f42'),(d.n,3))*(1+.15*f)[:,None],d,.6),.45+.1*f,.8+0*f,0*f)
