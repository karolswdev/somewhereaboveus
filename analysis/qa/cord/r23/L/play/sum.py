import json,sys
n=json.load(open(sys.argv[1]+'/night.json'));u=n.get('unaided',[])
print('waits',len(u),'helped',sum(x['helped'] for x in u))
for x in u:print(' ',x['room'],x['kind'],'HELPED '+json.dumps(x['why']) if x['helped'] else x['s'])
f=[s for s in n.get('said',[]) if s['framed'] or s.get('breast')]
print('said',len(n['said']),'framed',len(f),'max 3D',max(s['d3'] for s in f),'max |dy|',max(abs(s['dy']) for s in f))
for s in n['said']:print(' ',s['room'],s['k'],s['text'][:36],'age',s['age'],'framed',s['framed'],'d',s['d'],'d3',s['d3'],'dy',s['dy'],s['doing'])
