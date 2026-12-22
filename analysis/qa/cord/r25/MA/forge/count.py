import sys;sys.path.insert(0,sys.argv[-2])
import importlib;m=importlib.import_module(sys.argv[-1]);from collections import Counter
c=Counter();n=Counter()
for p in m.parts():k=(p.mat,p.tris());c[k]+=p.tris();n[k]+=1
for k,v in c.most_common(34):print(v,k,'x',n[k],end=' | ')
