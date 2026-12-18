"""Fixed regions of matched 1280 × 720 frames. All output is in 8-bit display levels."""
from PIL import Image
import numpy as np
from pathlib import Path
import json
base=Path(__file__).parent
records={}
for phase in ['before','after']:
 def pix(name):
  return np.array(Image.open(base/phase/(name+'.png')))[:,:,:3].astype(float)
 def y(name):return pix(name)@[.2126,.7152,.0722]
 portal=y('threshold-clean')[:,520:760].mean(axis=1)
 slope=np.abs(np.diff(portal))
 record=records[phase]={
   'largestAdjacentRowChangeAtJoin':float(slope[414:490].max()),
   'rowOfLargestChange':int(slope[414:490].argmax()+414),
   'sunRGB':pix('cloud-sky')[340:380,620:660].mean(axis=(0,1)).tolist()
 }
 for id in ['villa','pyramids']:
  a=y(id+'-sky')
  record[id]={'disc':float(a[340:380,632:657].mean()),'beside':float(a[340:380,780:805].mean())}
 for id in ['valley','valley-vhs','valley-clean']:
  a=y(id)[12:131,437:521]
  record[id+'SkyMeanAdjacentRowChange']=float(np.mean(abs(np.diff(a,axis=0))))
(base/'pixels.json').write_text(json.dumps(records,indent=2))
