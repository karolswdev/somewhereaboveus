# r23 stream T: from the villa and Neon Spires stills' json: how near the drawn walk comes to the small one's middle (its
# robe is 0.45 m, and 8 cm clear), and the sharpest turning of the drawn walk over 10 cm on the plan, within 9 m.
import json,math,glob,sys
for f in sorted(glob.glob(sys.argv[1]+'/seq/*cord-behind*.json')):
    d=json.load(open(f));p=d['readings'];s=d.get('small') or [99,0,99];near=min(math.hypot(a[0]-s[0],a[2]-s[2]) for a in p)
    q=[p[-1]]
    for a in reversed(p):
        if math.hypot(a[0]-q[-1][0],a[2]-q[-1][2])>.015:q.append(a)
    l=[0]
    for a,b in zip(q,q[1:]):l.append(l[-1]+math.hypot(a[0]-b[0],a[2]-b[2]))
    h=[math.atan2(b[2]-a[2],b[0]-a[0]) for a,b in zip(q,q[1:])];w=0;at=0
    for i in range(len(h)):
        if l[i]>9:break
        t=0;j=i+1
        while j<len(h) and l[j]-l[i]<.1:
            e=h[j]-h[j-1];t+=math.atan2(math.sin(e),math.cos(e));j+=1
        if abs(t)>w:w=abs(t);at=l[i]
    print(f.split('/')[-1][:-5],'nearest the small one %.2f m'%near,'sharpest %.0f deg in 0.1 m (radius %.2f m) at %.1f m'%(math.degrees(w),.1/max(w,1e-3),at),[ (round(k['by'],2)) for k in d.get('pushes') or []])
