import sys,numpy as np
from an import *
from scipy.signal import butter,sosfilt
# the story channel's note band against the room's bed, both as the master shaper sees them (bed carries an extra 1/3)
for room in sys.argv[1:]:
  for t in ['old-full','backwards','printed','felt']:
    for lo,hi in [(130,1000)]:
        o=[]
        for s in ['tape','bed']:
            m,x,r=load(f'cap/{t}-{room}',s);x=x/(1 if s=='tape' else 3);h=sosfilt(butter(3,[lo,hi],'band',fs=r,output='sos'),x.mean(1))
            o.append(' '.join('%4.0f'%db(rms(h[int(z*r):int((z+.3)*r)])) for z in np.arange(.4,5,.3)))
        print(room,t.ljust(10),'tape',o[0]);print(' '*len(room),t.ljust(10),'bed ',o[1])
