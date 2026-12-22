import sys;sys.path.insert(0,sys.argv[sys.argv.index('--')+1])
import build
from collections import Counter
c=Counter()
for p in build.parts:c[p.mat+' '+p.name.replace('_r','')]+=p.tris()
for k,v in c.most_common(60):print(v,k,end=' | ')
