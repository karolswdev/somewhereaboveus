import sys,numpy as np,matplotlib;matplotlib.use('Agg');import matplotlib.pyplot as plt
from an import *
from scipy.signal import butter,sosfilt
d,*rooms=sys.argv[1:]
tags=['v-old','v-backwards','v-printed','v-felt'];
for room in rooms:
    fig,ax=plt.subplots(8,1,figsize=(15,22),sharex=True)
    for i,t in enumerate(tags):
        for j,s in enumerate(['master','tape']):
            m,x,r=load(f'{d}/{t}-{room}',s);spec(ax[2*i+j],x,r,f'{room} · {t} · {s}')
            h=sosfilt(butter(4,[1000,6000],'band',fs=r,output='sos'),x.mean(1));f=lambda v:' '.join('%4.0f'%db(rms(v[int(z*r):int((z+.25)*r)])) for z in np.arange(.5,6,.25))
            print(room,t.ljust(10),s.ljust(7),'all ',f(x));print(room,t.ljust(10),s.ljust(7),'1-6k',f(h))
    plt.tight_layout();plt.savefig(f'cmp-{room}.png',dpi=60);plt.close()
