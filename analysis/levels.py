from PIL import Image
import numpy as np
import json,sys
def sample(im):
 x=np.asarray(Image.open(im).resize((256,144)))
 y=x@[.2126,.7152,.0722]
 return np.round(np.percentile(y,[5,50,95])).astype(int).tolist()+np.round(x.mean(axis=(0,1))).astype(int).tolist()
report=[]
for z in json.load(open('specs/world_architecture.json'))['zones']:
 k=z['id']
 ref={'mall':'59','pool':'13a','gallery':'35','ritual':'31','forest':'44','pyramids':'10b','canal':'51','villa':'53','park':'10a','organ':'40','procession':'38'}.get(k,z['frames'][0])
 a=sample(('analysis/'+ref.replace('/','/frames/') if '/' in ref else 'analysis/frames/'+ref)+'.jpg')
 b=sample('analysis/qa/'+sys.argv[1]+'/'+k+'.jpg')
 print(k,ref,a,b)
 report.append(dict(id=k,reference=ref,source=a,chrome=b))
json.dump(dict(columns=['p5','p50','p95','meanR','meanG','meanB'],rows=report),open('analysis/qa/'+sys.argv[1]+'/levels.json','w'),indent=2)
